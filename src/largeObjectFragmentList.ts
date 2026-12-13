import { BINARY_DATA_TYPE_CAS_LARGE_OBJECT_FRAGMENT_LIST } from './binaryDataType';
import { BinaryReader } from './binaryReader';

// The fragments that a large object is cut into, in their order
export interface LargeObjectFragmentList {
    readonly fragmentHashes: readonly string[];
}

export function deserializeLargeObjectFragmentList(buffer: Buffer): LargeObjectFragmentList {

    const reader = new BinaryReader(buffer);

    reader.requireSignature(BINARY_DATA_TYPE_CAS_LARGE_OBJECT_FRAGMENT_LIST, 1);

    const fragmentHashes = reader.readArray(() => reader.readHash());

    return { fragmentHashes };

}
