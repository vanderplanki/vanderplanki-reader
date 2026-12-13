import { Interface, createInterface } from 'readline';
import { ArchiveReader } from './archiveReader';
import { CommandLineArguments } from './commandLineArguments';
import { findLatestDatabaseBackupFile, readEnvelopeFromDatabaseBackupFile } from './databaseBackupFileInfo';
import { DatabaseRootNode } from './databaseRootNode';
import { FileArchiveReader } from './fileArchiveReader';
import { JsonEnvelope, decryptJsonEnvelopeEncryptedBody } from './jsonEnvelope';
import { MailArchiveReader } from './mailArchiveReader';
import { SnapshotInfo } from './snapshotName';
import { StoreArchiveInfo } from './storeArchiveInfo';
import { StoreReader } from './storeReader';
import { writeExportProblemToConsole } from './writeExportProblemToConsole';

let interactive = false;
let rl: Interface | undefined;

// Asks until there is an answer
async function question(query: string): Promise<string> {

    if (!interactive) {
        throw new Error('Cannot ask a question in non-interactive mode.');
    }
    const questionInternal = () => new Promise<string>(resolve => rl!.question(query + ' ', resolve));
    let result: string;
    while ((result = (await questionInternal()).trim()) === '') { /* empty */ }
    return result;

}

async function select<T>(options: readonly T[], getOptionText: (option: T) => string): Promise<T> {

    for (let i = 0; i < options.length; i++) {
        console.log((i + 1).toString() + ') ' + getOptionText(options[i]));
    }
    console.log('');

    while (true) {
        const str = await question('Please choose by entering the option number:');
        const num = parseInt(str, 10);
        if (Number.isSafeInteger(num) && num >= 1 && num <= options.length) {
            return options[num - 1];
        }
    }

}

// get-snapshots lists the names of the snapshots, export (the default) writes the folders and files of one snapshot to
// the target directory
async function executeFileArchiveCommand(archiveReader: ArchiveReader, command: string | undefined, args: CommandLineArguments) {

    const fileArchiveReader = new FileArchiveReader(archiveReader);

    if (fileArchiveReader.snapshotGroups.length === 0) {
        throw new Error('The archive does not contain any snapshots.');
    }

    if (command === 'get-snapshots') {

        fileArchiveReader.snapshotGroups.forEach(snapshotGroup => snapshotGroup.snapshots.forEach(snapshotInfo => console.log(snapshotInfo.item.name)));

    } else if (command === undefined || command === 'export') {

        let snapshotInfo: SnapshotInfo | undefined;
        const argsSnapshotName = args.get('snapshot-name');
        if (argsSnapshotName !== undefined) {

            snapshotInfo = fileArchiveReader.snapshotGroups.flatMap(m => m.snapshots).find(m => m.item.name === argsSnapshotName);
            if (snapshotInfo === undefined) {
                throw new Error('Snapshot not found.');
            }

        } else if (interactive) {

            console.log('Please select the snapshot group.');
            const snapshotGroupInfo = await select(fileArchiveReader.snapshotGroups, g => g.groupName);

            console.log('Please select the snapshot.');
            snapshotInfo = await select(snapshotGroupInfo.snapshots, s => (new Date(s.timestamp)).toLocaleString());

        } else {

            throw new Error('Snapshot name not specified.');

        }

        let targetPath = args.get('target-path');
        if (targetPath === undefined) {
            if (interactive) {
                console.log('Please enter the path of the target directory. Please ensure that the target directory is empty.');
                targetPath = await question('Target Path:');
            } else {
                throw new Error('Target path not specified.');
            }
        }

        let hasProblems = false;
        fileArchiveReader.exportSnapshot(snapshotInfo, targetPath, problem => {
            hasProblems = true;
            writeExportProblemToConsole(problem);
        });
        if (hasProblems) {
            throw new Error('There were problems when trying to export (see above).');
        }

    } else {

        throw new Error('Unknown command.');

    }
}

// export (the default) writes all messages to the target directory
async function executeMailArchiveCommand(archiveReader: ArchiveReader, command: string | undefined, args: CommandLineArguments) {

    const mailArchiveReader = new MailArchiveReader(archiveReader);

    if (command === undefined || command === 'export') {

        let targetPath = args.get('target-path');
        if (targetPath === undefined) {
            if (interactive) {
                console.log('Please enter the path of the target directory. Please ensure that the target directory is empty.');
                targetPath = await question('Target Path:');
            } else {
                throw new Error('Target path not specified.');
            }
        }

        let hasProblems = false;
        mailArchiveReader.export(targetPath, problem => {
            hasProblems = true;
            writeExportProblemToConsole(problem);
        });
        if (hasProblems) {
            throw new Error('There were problems when trying to export (see above).');
        }

    } else {

        throw new Error('Unknown command.');

    }
}

export async function main() {

    // node <file> [<command> [--<name> [<value>]]...]
    const command: string | undefined = process.argv[2];
    const args = CommandLineArguments.parse(process.argv.slice(3));

    interactive = !(args.isTrue('non-interactive'));
    if (interactive) {
        rl = createInterface({
            input: process.stdin,
            output: process.stdout,
            crlfDelay: Infinity
        });
    }

    // A database file or a database backup is this program with the database in front of it, in this variable. The
    // reader on its own has none.
    let envelope: JsonEnvelope<DatabaseRootNode> | undefined = (global as any).VANDERPLANKI_INLINE_DATABASE_ENVELOPE;

    let storePath = args.get('store-path');

    if (storePath === undefined) {

        if (interactive) {
            console.log('Please enter the path of the store, i.e. the path of the directory that contains the store.txt file.');
            storePath = await question('Store Path:');
        } else {
            throw new Error('Store path is not specified.');
        }

    }

    if (envelope === undefined) {

        // The reader on its own uses the latest database backup of the archive store
        const databaseBackupFileInfo = findLatestDatabaseBackupFile(storePath);
        if (databaseBackupFileInfo === undefined) {
            throw new Error('Database backup file not found.');
        }
        envelope = readEnvelopeFromDatabaseBackupFile(databaseBackupFileInfo.path);

    }

    let recoveryKey = args.get('recovery-key');

    let db: DatabaseRootNode;
    if (envelope.body !== undefined) {

        // Not encrypted
        db = envelope.body;

    } else {

        if (recoveryKey === undefined) {
            if (interactive) {
                console.log('Please enter your recovery key.');
                recoveryKey = await question('Recovery Key:');
            } else {
                throw new Error('Recovery key is required, but it is not specified.');
            }
        }

        db = decryptJsonEnvelopeEncryptedBody(envelope, recoveryKey) as DatabaseRootNode;

    }

    const storeReader = new StoreReader(storePath, db);

    if (storeReader.archives.length === 0) {
        throw new Error('The database backup does not contain information about any archive replicas.');
    }

    let storeArchiveInfo: StoreArchiveInfo | undefined;
    const argsArchiveName = args.get('archive-name');
    const argsArchiveId = args.get('archive-id');
    if (argsArchiveName !== undefined) {
        storeArchiveInfo = storeReader.archives.find(a => a.archive.name === argsArchiveName);
        if (storeArchiveInfo === undefined) {
            throw new Error('Archive not found.');
        }
    } else if (argsArchiveId !== undefined) {
        storeArchiveInfo = storeReader.archives.find(a => a.archive.archiveId === argsArchiveId);
        if (storeArchiveInfo === undefined) {
            throw new Error('Archive not found.');
        }
    } else if (storeReader.archives.length === 1) {
        // Nothing to choose from
        storeArchiveInfo = storeReader.archives[0];
    } else if (interactive) {
        console.log('Please select the archive.');
        storeArchiveInfo = await select(storeReader.archives, a => a.archive.name);
    } else {
        throw new Error('Archive not specified.');
    }

    const archiveReader = storeReader.openArchive(storeArchiveInfo);

    switch (storeArchiveInfo.archive.type) {

        case 'fileArchive':
            await executeFileArchiveCommand(archiveReader, command, args);
            break;

        case 'mailArchive':
            await executeMailArchiveCommand(archiveReader, command, args);
            break;

        default:
            throw new Error('Unknown archive type.');
    }

}
