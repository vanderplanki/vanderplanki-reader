import { ChunkKey } from './chunkKey';

// A chunk as read from a chunk pack, decrypted and decompressed
export interface Chunk {
    readonly key: ChunkKey;
    readonly subType: number;
    readonly contentsHash: string;
    readonly contents: Buffer;
}
