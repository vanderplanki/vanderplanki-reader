import { closeSync, openSync } from 'fs';
import { gunzipSync } from 'zlib';
import { BINARY_DATA_TYPE_CHUNK } from './binaryDataType';
import { BinaryReader } from './binaryReader';
import { checkData } from './checks';
import { Chunk } from './chunk';
import { ChunkKey } from './chunkKey';
import { computeHash, decryptBuffer, readExactSync } from './utils';

// A chunk pack: a blob file with many chunks, each encrypted on its own. The chunk map says where a chunk is, so the
// header and the directory of the pack are not read.
export class ChunkPackReader {

    public readonly packKey: string;
    private _fd: number;

    constructor(packKey: string, path: string) {

        this.packKey = packKey;

        this._fd = openSync(path, 'r');

    }

    public destroy(): void {
        closeSync(this._fd);
    }

    public readChunk(offset: number, length: number, key: Buffer): Chunk {

        const entry = readExactSync(this._fd, offset, length);
        const decryptedEntry = decryptBuffer(entry, key);

        const reader = new BinaryReader(decryptedEntry);

        reader.requireSignature(BINARY_DATA_TYPE_CHUNK, 1);

        const chunkKeyHash = reader.readHash();
        const chunkKeyType = reader.readByte();
        const chunkKey: ChunkKey = { type: chunkKeyType, hash: chunkKeyHash };

        const chunkSubType = reader.readByte();

        const compressed = reader.readBoolean();
        const contentsUncompressedHashEqualsKeyHash = reader.readBoolean();

        const contentsUncompressedHash = contentsUncompressedHashEqualsKeyHash ? chunkKey.hash : reader.readHash();
        const contentsMaybeCompressedHash = compressed ? reader.readHash() : contentsUncompressedHash;
        const contentsMaybeCompressedLength = reader.readInt32();
        const contentsMaybeCompressed = reader.readBytes(contentsMaybeCompressedLength);

        // The contents are checked as they are stored, and again after decompressing them
        checkData(computeHash(contentsMaybeCompressed) === contentsMaybeCompressedHash);

        let contents: Buffer;

        if (compressed) {

            contents = gunzipSync(contentsMaybeCompressed);
            checkData(computeHash(contents) === contentsUncompressedHash);

        } else {

            contents = contentsMaybeCompressed;

        }

        return { key: chunkKey, subType: chunkSubType, contentsHash: contentsUncompressedHash, contents };

    }

}
