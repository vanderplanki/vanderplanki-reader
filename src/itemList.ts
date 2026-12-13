import { Item } from './item';
import { ObjectWithSignature } from './requireSignature';

// What an archive, a snapshot, a folder or a mail collection contains
export interface ItemList extends ObjectWithSignature {

    readonly items: readonly Item[];

}
