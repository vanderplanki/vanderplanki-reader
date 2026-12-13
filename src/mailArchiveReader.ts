import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { ArchiveReader } from './archiveReader';
import { checkData } from './checks';
import { ExportProblem } from './exportProblem';
import { Item } from './item';
import { ItemList } from './itemList';
import { sanitizePathName } from './pathNameSanitizer';
import { requireSignature } from './requireSignature';

// An Outlook message (.msg) is a compound file, which starts with these bytes. Anything else is a MIME message (.eml).
// https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-cfb/05060311-bfce-4b12-874d-71fd4ce63aea
const OutlookMsgSignature = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

// A mail archive: messages in a tree of mail collections, which starts with where they come from (um: user mailboxes,
// journal: the journal)
export class MailArchiveReader {
    private readonly _archiveReader: ArchiveReader;
    private readonly _mailArchiveItem: Item;

    constructor(archiveReader: ArchiveReader) {

        this._archiveReader = archiveReader;
        const rootItemList = this.readItemList(archiveReader.archiveVersion.rootMetaObjectHash);
        const mailArchiveItem = rootItemList.items.find(m => m.type === 'mailArchive' && m.name === 'MailArchive');
        checkData(mailArchiveItem !== undefined);
        this._mailArchiveItem = mailArchiveItem;

    }

    public readItemList(metaObjectHash: string): ItemList {

        const buffer = this._archiveReader.readMetaObjectIntoMemory(metaObjectHash);
        const str = buffer.toString('utf8');
        const result = JSON.parse(str) as ItemList;
        requireSignature(result, 'itemList', 1);
        return result;

    }

    public exportItem(targetPath: string, item: Item, containingRelativePath: readonly string[]) {

        checkData(item.contents !== undefined);

        const buffer = this._archiveReader.readObjectIntoMemory(item.contents);

        const extension = (buffer.length >= OutlookMsgSignature.length && OutlookMsgSignature.compare(buffer, 0, OutlookMsgSignature.length) === 0) ?
            '.msg' :
            '.eml';
        const unsanitizedName = item.contents + extension;

        const unsanitizedRelativePaths: (readonly string[])[] = [];
        if (item.mailboxFolders !== undefined &&
            containingRelativePath.length === 5 && // like um/_/@/mailbox/0
            containingRelativePath[0] === 'um') {

            // A message of a user mailbox is exported to each mailbox folder that it is in:
            // um/<realm>/<mailbox>/<folder>. In the archive it's in um/<c>/<realm>/<mailbox>/<bucket>, where <c> is
            // only the first character of the realm, and a bucket is one of the collections that the messages are
            // spread over.
            checkData(item.mailboxFolders.length !== 0);
            for (const mailboxFolder of item.mailboxFolders) {
                unsanitizedRelativePaths.push([
                    containingRelativePath[0], // um
                    containingRelativePath[2], // realm
                    containingRelativePath[3], // mailbox
                    ...mailboxFolder
                ]);
            }
        } else {
            // Any other message (e.g. of the journal) is exported to its path in the archive
            unsanitizedRelativePaths.push(containingRelativePath);
        }

        for (const unsanitizedRelativePath of unsanitizedRelativePaths) {

            const basePath = join(targetPath, ...unsanitizedRelativePath.map(sanitizePathName));
            mkdirSync(basePath, { recursive: true });

            // The file is named after the hash of its contents, so a file of that name is usually the same message:
            // two entries of a directory can have the same contents (e.g. in the journal). It's the same in the export
            // of Vanderplanki. With other contents it's an error.
            const path = join(basePath, sanitizePathName(unsanitizedName));
            if (existsSync(path)) {
                if (!(readFileSync(path).equals(buffer))) {
                    throw new Error(`The file ${path} already exists, with other contents.`);
                }
            } else {
                writeFileSync(path, buffer);
            }

        }

    }

    private _exportItemsInternal(itemListHash: string, targetPath: string,
        relativePath: readonly string[],
        reportProblem: (problem: ExportProblem) => void) {

        let itemList: ItemList;
        try {
            itemList = this.readItemList(itemListHash);
        } catch (error: unknown) {
            reportProblem({ relativePath: relativePath.join('/'), error });
            return;
        }

        for (const item of itemList.items) {

            try {

                switch (item.type) {

                    case 'mailMessage':
                        {
                            this.exportItem(targetPath, item, relativePath);
                            break;
                        }

                    case 'mailCollection':
                        {
                            checkData(item.children !== undefined);
                            this._exportItemsInternal(
                                item.children,
                                targetPath,
                                [...relativePath, item.name],
                                reportProblem);
                            break;
                        }

                    case 'mailboxFolder':
                        // Only there to show the folder tree of a mailbox quickly: the messages say themselves which
                        // folders they are in
                        break;

                    default:
                        checkData(false);

                }
            } catch (error: unknown) {
                reportProblem({
                    relativePath: [...relativePath, item.name].join('/'),
                    error
                });
            }

        }

    }

    public export(targetPath: string,
        reportProblem: (problem: ExportProblem) => void): void {

        checkData(this._mailArchiveItem.children !== undefined);
        this._exportItemsInternal(this._mailArchiveItem.children, targetPath, [], reportProblem);

    }

}
