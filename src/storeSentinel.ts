import { ObjectWithSignature } from './requireSignature';

// The contents of store.txt
export interface StoreSentinel extends ObjectWithSignature {
    readonly storeId: string;
}
