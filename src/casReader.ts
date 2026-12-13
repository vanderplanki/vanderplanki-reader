import { createHash } from 'crypto';
import { closeSync, openSync, writeSync } from 'fs';
import { deserializeCasObjectRecipe } from './casObjectRecipe';
import { checkData, checkDataVersion } from './checks';
import { Chunk } from './chunk';
import { ChunkInfo } from './chunkInfo';
import { ChunkKey, chunkKeyToString } from './chunkKey';
import { readChunkMap } from './chunkMap';
import { ChunkPackReader } from './chunkPackReader';
import { CHUNK_SUB_TYPE_CAS_OBJECT_FRAGMENT_NONE, CHUNK_SUB_TYPE_CAS_OBJECT_LARGE_OBJECT_FRAGMENT_LIST, CHUNK_SUB_TYPE_CAS_OBJECT_RECIPE, CHUNK_SUB_TYPE_CAS_OBJECT_SMALL_OBJECT } from './chunkSubType';
import { CHUNK_TYPE_CAS_OBJECT, CHUNK_TYPE_CAS_OBJECT_FRAGMENT } from './chunkType';
import { deserializeLargeObjectFragmentList } from './largeObjectFragmentList';
import { encodeLineWrappedBase64 } from './lineWrappedBase64';

// The chunk packs that were read last stay open, up to this number
const MAX_OPEN_PACKS_PER_CAS = 8;

// A content addressable storage (CAS): objects of any size, found by the SHA-256 hashes of their contents. An object is
// stored as one or more chunks in chunk packs, and the chunk map says where each chunk is.
export class CasReader {

    private readonly _map: ReadonlyMap<string, ChunkInfo>;
    private readonly _key: Buffer;
    private readonly _blobPathProvider: (hash: string) => string;

    private _packReaders: ChunkPackReader[];

    constructor(mapSegmentKeys: readonly string[], key: Buffer,
        blobPathProvider: (hash: string) => string) {

        this._key = key;
        this._blobPathProvider = blobPathProvider;
        this._packReaders = [];

        this._map = readChunkMap(mapSegmentKeys, blobPathProvider, key);

    }

    public destroy() {
        while (this._packReaders.length !== 0) {
            this._packReaders.pop()!.destroy();
        }
    }

    private _withPackReader(packKey: string, action: (packReader: ChunkPackReader) => void): void {

        const packReaderIndex = this._packReaders.findIndex(m => m.packKey === packKey);
        let packReader = (packReaderIndex !== -1) ? this._packReaders[packReaderIndex] : undefined;

        if (packReader !== undefined) {

            // The pack reader is already open. Move it to the end of the list if it's not already there.
            if (packReaderIndex !== (this._packReaders.length - 1)) {
                this._packReaders.splice(packReaderIndex, 1);
                this._packReaders.push(packReader);
            }

        } else {

            // The pack reader is not open yet. First close the oldest reader if necessary.
            while ((this._packReaders.length + 1) > MAX_OPEN_PACKS_PER_CAS) {
                this._packReaders.shift()!.destroy();
            }

            packReader = new ChunkPackReader(packKey, this._blobPathProvider(packKey));
            this._packReaders.push(packReader);

        }

        action(packReader);

    }

    private _readPackItem(packKey: string, offset: number, length: number): Chunk {

        let item: Chunk;
        this._withPackReader(packKey, casPackReader => {
            item = casPackReader.readChunk(offset, length, this._key);
        });
        return item!;

    }

    private _readObject(objectHash: string, appendBufferFunc: (buffer: Buffer) => void): void {

        const key: ChunkKey = { type: CHUNK_TYPE_CAS_OBJECT, hash: objectHash };
        const itemInfo = this._map.get(chunkKeyToString(key));
        checkData(itemInfo !== undefined);

        const chunk = this._readPackItem(itemInfo.packHash, itemInfo.offset, itemInfo.length);

        checkData(chunk.key.type === CHUNK_TYPE_CAS_OBJECT);
        checkData(chunk.key.hash === objectHash);
        checkData(chunk.subType === itemInfo.subType);

        if (chunk.subType === CHUNK_SUB_TYPE_CAS_OBJECT_SMALL_OBJECT) {

            // Small object: the chunk has its bytes

            checkData(chunk.contentsHash === objectHash);
            appendBufferFunc(chunk.contents);

        } else if (chunk.subType === CHUNK_SUB_TYPE_CAS_OBJECT_LARGE_OBJECT_FRAGMENT_LIST) {

            // Large object: the chunk lists the fragments that the object is cut into

            const largeObjectFragmentList = deserializeLargeObjectFragmentList(chunk.contents);

            const hash = createHash('sha256');
            try {

                for (const fragmentHash of largeObjectFragmentList.fragmentHashes) {
                    const fragment = this._readFragment(fragmentHash);
                    hash.update(fragment);
                    appendBufferFunc(fragment);
                }

                // The fragments together have to have the hash of the object
                const actualObjectHash = hash.digest('hex');
                checkData(actualObjectHash === objectHash);

            } finally {
                hash.destroy();
            }

        } else if (chunk.subType === CHUNK_SUB_TYPE_CAS_OBJECT_RECIPE) {

            // Object with a recipe: parts made of bytes in the recipe, or of fragments, either as they are or encoded as
            // base64

            const recipe = deserializeCasObjectRecipe(chunk.contents);

            const hash = createHash('sha256');
            try {

                for (const part of recipe.parts) {

                    if (part.type === 'inline') {
                        // The bytes are in the recipe
                        hash.update(part.bytes);
                        appendBufferFunc(part.bytes);
                    } else if (part.type === 'fragments') {
                        // The bytes of the fragments, as they are
                        for (const fragmentHash of part.fragmentHashes) {
                            const fragment = this._readFragment(fragmentHash);
                            hash.update(fragment);
                            appendBufferFunc(fragment);
                        }
                    } else {
                        // The bytes of the fragments, encoded as base64 text. All fragments of the part at once, as the
                        // lines go on from one fragment to the next.
                        const fragments = part.fragmentHashes.map(fragmentHash => this._readFragment(fragmentHash));
                        const encoded = encodeLineWrappedBase64(Buffer.concat(fragments), part.lineLength);
                        hash.update(encoded);
                        appendBufferFunc(encoded);
                    }

                }

                // What was put together has to have the hash of the object
                const actualObjectHash = hash.digest('hex');
                checkData(actualObjectHash === objectHash);

            } finally {
                hash.destroy();
            }

        } else {

            // A sub type that this reader doesn't know, i.e. of a later version
            checkDataVersion(false);

        }
    }

    // Reads a fragment (a chunk of its own, found by the hash of its bytes) and checks that it's the right one and
    // unchanged. Used for large objects and for the parts of recipes.
    private _readFragment(fragmentHash: string): Buffer {

        const fragmentChunkKey: ChunkKey = { type: CHUNK_TYPE_CAS_OBJECT_FRAGMENT, hash: fragmentHash };

        const fragmentChunkInfo = this._map.get(chunkKeyToString(fragmentChunkKey));
        checkData(fragmentChunkInfo !== undefined);

        const fragmentChunk = this._readPackItem(fragmentChunkInfo.packHash, fragmentChunkInfo.offset, fragmentChunkInfo.length);
        checkData(fragmentChunk.key.type === CHUNK_TYPE_CAS_OBJECT_FRAGMENT);
        checkData(fragmentChunk.key.hash === fragmentHash);
        checkData(fragmentChunk.subType === CHUNK_SUB_TYPE_CAS_OBJECT_FRAGMENT_NONE);
        checkData(fragmentChunk.contentsHash === fragmentHash);

        return fragmentChunk.contents;

    }

    public readObjectIntoMemory(objectHash: string): Buffer {

        const buffers: Buffer[] = [];
        this._readObject(objectHash, buffer => buffers.push(buffer));
        return Buffer.concat(buffers);

    }

    public readObjectIntoFile(objectHash: string, path: string): void {

        const fd = openSync(path, 'wx'); // fails if the path exists
        try {

            this._readObject(objectHash, buffer => {
                const bytesWritten = writeSync(fd, buffer);
                if (bytesWritten !== buffer.length) {
                    throw new Error('I/O error.');
                }
            });

        } finally {
            closeSync(fd);
        }

    }

}
