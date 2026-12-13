import { ChunkKey } from './chunkKey';

// An entry of the chunk map: where a chunk is (offset and length are those of the encrypted chunk in its pack)
export interface ChunkInfo {
    readonly key: ChunkKey;
    readonly subType: number;
    readonly packHash: string;
    readonly offset: number;
    readonly length: number;
}
