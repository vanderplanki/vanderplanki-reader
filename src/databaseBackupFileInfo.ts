import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { checkData } from './checks';
import { tryParseDatabaseBackupFileName } from './databaseBackupFileName';
import { DatabaseRootNode } from './databaseRootNode';
import { unwrapEmbeddedJson } from './embeddedJson';
import { JsonEnvelope } from './jsonEnvelope';
import { requireSignature } from './requireSignature';

export interface DatabaseBackupFileInfo {
    readonly path: string;
    readonly timestamp: number;
}

// Looks through all directories of the store. Vanderplanki writes the backups to db-backups/<year>-<month>.
function findDatabaseBackupFiles(basePath: string, entryFound: (dbi: DatabaseBackupFileInfo) => void) {

    for (const entry of readdirSync(basePath, { withFileTypes: true })) {

        if (entry.isFile()) {

            const timestamp = tryParseDatabaseBackupFileName(entry.name);
            if (timestamp !== undefined) {
                entryFound({
                    path: join(basePath, entry.name),
                    timestamp
                });
            }

        } else if (entry.isDirectory()) {

            findDatabaseBackupFiles(join(basePath, entry.name), entryFound);

        }

    }
}

export function findLatestDatabaseBackupFile(basePath: string): DatabaseBackupFileInfo | undefined {

    let result: DatabaseBackupFileInfo | undefined;

    findDatabaseBackupFiles(basePath, dbi => {
        if (result === undefined || result.timestamp < dbi.timestamp) {
            result = dbi;
        }
    });

    return result;

}

export function readEnvelopeFromDatabaseBackupFile(path: string): JsonEnvelope<DatabaseRootNode> {

    const envelope = unwrapEmbeddedJson(readFileSync(path, 'utf8')) as JsonEnvelope<DatabaseRootNode>;
    requireSignature(envelope, 'jsonEnvelope', 1);

    checkData(envelope.type === 'databaseBackupEnvelope');

    return envelope;

}
