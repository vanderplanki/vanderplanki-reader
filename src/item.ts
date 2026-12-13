import { ItemType } from './itemType';
import { Source } from './source';

// An entry of an item list, as far as the reader needs it. Which properties it has depends on its type.
export interface Item {

    readonly type: ItemType;
    readonly name: string;

    readonly source: Source | undefined;
    readonly created: string | undefined;
    readonly modified: string | undefined;
    readonly children: string | undefined; // the hash of the item list with the children (a meta object)
    readonly contents: string | undefined; // the hash of the contents of a file or of a message (an object)
    readonly mailboxFolders: (readonly (readonly string[])[]) | undefined; // the mailbox folders of a message

}
