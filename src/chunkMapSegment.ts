import { BINARY_DATA_TYPE_CHUNK_MAP_SEGMENT } from './binaryDataType';
import { BinaryReader } from './binaryReader';
import { checkData } from './checks';
import { ChunkInfo } from './chunkInfo';
import { ChunkKey } from './chunkKey';

const CHUNK_INFO_SIZE = 48;

// A chunk map segment: the chunk infos, followed by the keys of the packs that they refer to
export function deserializeChunkMapSegment(buffer: Buffer): readonly ChunkInfo[] {

    const reader = new BinaryReader(buffer);
    reader.requireSignature(BINARY_DATA_TYPE_CHUNK_MAP_SEGMENT, 1);

    const chunkMapItemsCount = reader.readInt32();

    // The chunk infos name their packs by index, so the pack keys after them (after the signature, the count and the
    // chunk infos) are read first
    const packKeysOffset = 8 + chunkMapItemsCount * CHUNK_INFO_SIZE;
    const packKeysBufferReader = new BinaryReader(buffer.subarray(packKeysOffset));
    const packHashes = packKeysBufferReader.readArray(() => packKeysBufferReader.readUntypedBlobKeyHashOnly());
    checkData((packKeysOffset + packKeysBufferReader.offset) === buffer.length); // We should have reached the end

    // Read chunk infos
    const chunkInfos: ChunkInfo[] = [];
    for (let i = 0; i < chunkMapItemsCount; i++) {

        const keyHash = reader.readHash();
        const keyType = reader.readByte();
        const key: ChunkKey = { hash: keyHash, type: keyType };

        const subType = reader.readByte();

        reader.advance(2); // Reserved

        const packIndex = reader.readInt32();
        const packHash = packHashes[packIndex];

        const offset = reader.readInt32();
        const length = reader.readInt32();

        chunkInfos.push({ key, subType, packHash, offset, length });
    }

    checkData(reader.offset === packKeysOffset);

    return chunkInfos;

}
