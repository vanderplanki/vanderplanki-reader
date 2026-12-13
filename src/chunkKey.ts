// What a chunk is found by: its type and the hash of what it stands for (an object or a fragment)
export interface ChunkKey {
    readonly type: number;
    readonly hash: string;
}

export function chunkKeyToString(key: ChunkKey): string {
    return key.type.toString() + '/' + key.hash;
}
