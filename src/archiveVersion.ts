import { BINARY_DATA_TYPE_ARCHIVE_VERSION } from './binaryDataType';
import { BinaryReader } from './binaryReader';
import { GUID_SIZE, HASH_SIZE, INT64_SIZE, UNTYPED_BLOB_KEY_SIZE } from './constants';

// The entry point of an archive: the hash of its root item list and, for each of its two CAS, the keys of the chunk map
// segments. The reader needs nothing else of it.
export interface ArchiveVersion {
    readonly rootMetaObjectHash: string;
    readonly metaObjectsMapSegmentHashes: readonly string[];
    readonly objectsMapSegmentHashes: readonly string[];
}

export function deserializeArchiveVersion(buffer: Buffer): ArchiveVersion {

    const reader = new BinaryReader(buffer);

    reader.requireSignature(BINARY_DATA_TYPE_ARCHIVE_VERSION, /*maxVersion*/ 2);

    reader.advance(GUID_SIZE); // archiveId
    reader.advance(INT64_SIZE); // created
    reader.advance(HASH_SIZE); // parentArchiveVersionHash
    const rootMetaObjectHash = reader.readHash();
    const metaObjectsMapSegmentHashes = reader.readArray(() => reader.readUntypedBlobKeyHashOnly());
    reader.advanceArray(UNTYPED_BLOB_KEY_SIZE); // metaObjectsPackKeys
    const objectsMapSegmentHashes = reader.readArray(() => reader.readUntypedBlobKeyHashOnly());
    // Not read: the pack keys of the objects and, from version 2 on, the index files

    return { rootMetaObjectHash, metaObjectsMapSegmentHashes, objectsMapSegmentHashes };

}
