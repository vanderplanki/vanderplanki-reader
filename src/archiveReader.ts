import { readFileSync } from 'fs';
import { join } from 'path';
import { ArchiveVersion, deserializeArchiveVersion } from './archiveVersion';
import { CasReader } from './casReader';
import { decryptBuffer } from './utils';

// An archive in an archive store, in the archive version that the database names for it. The blob files of the archive
// are named after the SHA-256 hashes of their contents, in directories named after the first two characters.
export class ArchiveReader {

    private readonly _archiveBasePath: string;
    private readonly _casKey: Buffer;
    public readonly archiveVersion: ArchiveVersion;
    private readonly _metaObjectsCasReader: CasReader;
    private readonly _objectsCasReader: CasReader;

    constructor(archiveBasePath: string, archiveVersionHash: string, archiveVersionKey: Buffer, casKey: Buffer) {

        this._archiveBasePath = archiveBasePath;
        this._casKey = casKey;

        const archiveVersionBlobPath = this.getBlobPath(archiveVersionHash);
        this.archiveVersion = deserializeArchiveVersion(decryptBuffer(readFileSync(archiveVersionBlobPath), archiveVersionKey));

        this._metaObjectsCasReader = new CasReader(this.archiveVersion.metaObjectsMapSegmentHashes,
            this._casKey,
            this.getBlobPath.bind(this));
        try {

            this._objectsCasReader = new CasReader(this.archiveVersion.objectsMapSegmentHashes,
                this._casKey,
                this.getBlobPath.bind(this));

        } catch (error) {
            this._metaObjectsCasReader.destroy();
            throw error;
        }

    }

    public destroy() {
        this._metaObjectsCasReader.destroy();
        this._objectsCasReader.destroy();
    }

    public getBlobPath(hash: string): string {
        return join(this._archiveBasePath, hash.substring(0, 2), hash);
    }

    // Meta objects are the item lists
    public readMetaObjectIntoMemory(objectHash: string): Buffer {

        return this._metaObjectsCasReader.readObjectIntoMemory(objectHash);

    }

    // Objects are the contents of files and emails
    public readObjectIntoMemory(objectHash: string): Buffer {

        return this._objectsCasReader.readObjectIntoMemory(objectHash);

    }

    public readObjectIntoFile(objectHash: string, path: string): void {
        this._objectsCasReader.readObjectIntoFile(objectHash, path);
    }

}
