import { existsSync, mkdirSync, readdirSync, utimesSync } from 'fs';
import { join } from 'path';
import { ArchiveReader } from './archiveReader';
import { checkData } from './checks';
import { ExportProblem } from './exportProblem';
import { ItemList } from './itemList';
import { PathNameSanitizer } from './pathNameSanitizer';
import { requireSignature } from './requireSignature';
import { SnapshotGroupInfo, snapshotGroupsFromItems } from './snapshotGroupInfo';
import { SnapshotInfo } from './snapshotName';

// A file archive: snapshots with their folders and files. A snapshot is the state of a top-level folder at the time it
// was archived.
export class FileArchiveReader {
    private readonly _archiveReader: ArchiveReader;
    public readonly snapshotGroups: readonly SnapshotGroupInfo[];

    constructor(archiveReader: ArchiveReader) {

        this._archiveReader = archiveReader;
        const rootItemList = this.readItemList(archiveReader.archiveVersion.rootMetaObjectHash);
        const fileArchive = rootItemList.items.find(m => m.type === 'fileArchive' && m.name === 'FileArchive');
        checkData(fileArchive !== undefined);
        checkData(fileArchive.children !== undefined);
        const fileArchiveItemList = this.readItemList(fileArchive.children);
        this.snapshotGroups = snapshotGroupsFromItems(fileArchiveItemList.items);

    }

    public readItemList(metaObjectHash: string): ItemList {

        const buffer = this._archiveReader.readMetaObjectIntoMemory(metaObjectHash);
        const str = buffer.toString('utf8');
        const result = JSON.parse(str) as ItemList;
        requireSignature(result, 'itemList', 1);
        return result;

    }

    public readObjectIntoFile(objectHash: string, path: string) {

        this._archiveReader.readObjectIntoFile(objectHash, path);

    }

    private _exportItemsInternal(itemListHash: string, targetPath: string,
        relativePath: string,
        reportProblem: (problem: ExportProblem) => void) {

        // A name is given only once in the target directory, also if the directory already has entries
        let pathNameSanitizer: PathNameSanitizer;
        if (existsSync(targetPath)) {
            pathNameSanitizer = PathNameSanitizer.create(readdirSync(targetPath));
        } else {
            mkdirSync(targetPath);
            pathNameSanitizer = new PathNameSanitizer();
        }

        let itemList: ItemList;
        try {
            itemList = this.readItemList(itemListHash);
        } catch (error: unknown) {
            reportProblem({ relativePath, error });
            return;
        }

        for (const item of itemList.items) {

            try {

                switch (item.type) {

                    case 'file':
                        {
                            checkData(item.contents !== undefined);
                            const path = join(targetPath, pathNameSanitizer.createUniqueFileName(item.name));
                            this.readObjectIntoFile(item.contents, path);
                            if (item.modified !== undefined) {
                                // The file gets the modification time that it had when it was archived
                                const modifiedDate = new Date(item.modified);
                                utimesSync(path, modifiedDate, modifiedDate);
                            }
                            break;
                        }

                    case 'folder':
                        {
                            checkData(item.children !== undefined);
                            this._exportItemsInternal(
                                item.children,
                                join(targetPath, pathNameSanitizer.createUniqueFileName(item.name)),
                                relativePath + '/' + item.name, // for problem reporting
                                reportProblem);
                            break;
                        }

                    default:
                        checkData(false);

                }
            } catch (error: unknown) {
                reportProblem({
                    relativePath: relativePath + '/' + item.name,
                    error
                });
            }

        }

    }

    private _exportItems(itemListHash: string, targetPath: string,
        reportProblem: (problem: ExportProblem) => void) {

        this._exportItemsInternal(itemListHash, targetPath, '/', reportProblem);
    }

    public exportSnapshot(snapshotInfo: SnapshotInfo, targetPath: string,
        reportProblem: (problem: ExportProblem) => void): void {

        checkData(snapshotInfo.item.type === 'snapshot');
        checkData(snapshotInfo.item.children !== undefined);
        this._exportItems(snapshotInfo.item.children, targetPath, reportProblem);

    }

}
