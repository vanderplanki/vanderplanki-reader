import { readFileSync } from 'fs';
import { join } from 'path';
import { ArchiveReader } from './archiveReader';
import { checkData } from './checks';
import { MAX_SUPPORTED_DATABASE_VERSION } from './constants';
import { DatabaseRootNode } from './databaseRootNode';
import { unwrapEmbeddedJson } from './embeddedJson';
import { ordinalCompare } from './ordinalCompare';
import { requireSignature } from './requireSignature';
import { StoreArchiveInfo } from './storeArchiveInfo';
import { StoreSentinel } from './storeSentinel';

// An archive store in a directory: store.txt with the ID of the store, and the blob files of each archive in
// blobs/<archive ID>. Which archives the store has comes from the database (its replicas), like their keys.
export class StoreReader {

    public readonly path: string;
    public readonly archives: StoreArchiveInfo[];

    public constructor(path: string, db: DatabaseRootNode) {

        const storeSentinel = unwrapEmbeddedJson(readFileSync(join(path, 'store.txt'), 'utf8')) as StoreSentinel;
        requireSignature(storeSentinel, 'storeSentinel', 1);

        const storeId = storeSentinel.storeId;
        checkData(storeId !== undefined);

        requireSignature(db, 'database', /*maxSupportedVersion*/ MAX_SUPPORTED_DATABASE_VERSION);

        const replicas: StoreArchiveInfo[] = [];

        for (const replica of db.replicas) {
            if (replica.storeId === storeId) {
                const archive = db.archives.find(m => m.archiveId === replica.archiveId);
                checkData(archive !== undefined);

                replicas.push({ archive, replica });
            }
        }

        replicas.sort((a, b) => ordinalCompare(a.archive.name, b.archive.name));

        this.path = path;
        this.archives = replicas;

    }

    public openArchive(storeArchiveInfo: StoreArchiveInfo): ArchiveReader {

        const archiveVersionKey = Buffer.from(storeArchiveInfo.archive.archiveVersionKey, 'hex');

        let casKeyString: string;
        if (typeof storeArchiveInfo.archive.casKey === 'string') {
            casKeyString = storeArchiveInfo.archive.casKey;
        } else {
            // Up to database version 4: an envelope that isn't encrypted
            casKeyString = storeArchiveInfo.archive.casKey.body;
        }
        checkData(casKeyString !== undefined);
        const casKey = Buffer.from(casKeyString, 'hex');

        const archiveReader = new ArchiveReader(join(this.path, 'blobs', storeArchiveInfo.archive.archiveId),
            storeArchiveInfo.replica.archiveVersionHash,
            archiveVersionKey,
            casKey);

        return archiveReader;

    }

}
