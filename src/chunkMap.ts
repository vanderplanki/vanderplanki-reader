import { readFileSync } from 'fs';
import { ChunkInfo } from './chunkInfo';
import { chunkKeyToString } from './chunkKey';
import { deserializeChunkMapSegment } from './chunkMapSegment';
import { decryptBuffer } from './utils';

// The chunk map of a CAS, from all of its segments: where each chunk is, by its key (see chunkKeyToString)
export function readChunkMap(mapSegmentKeys: readonly string[],
    mapSegmentPathProvider: (mapSegmentKey: string) => string,
    key: Buffer): ReadonlyMap<string, ChunkInfo> {

    const result: Map<string, ChunkInfo> = new Map();

    for (const mapSegmentKey of mapSegmentKeys) {

        const path = mapSegmentPathProvider(mapSegmentKey);

        const buffer = decryptBuffer(readFileSync(path), key);

        for (const itemInfo of deserializeChunkMapSegment(buffer)) {
            result.set(chunkKeyToString(itemInfo.key), itemInfo);
        }

    }
    return result;

}
