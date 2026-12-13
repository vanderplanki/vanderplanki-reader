import { ArchiveType } from './archiveType';

// An archive in the database. The keys are hexadecimal strings; up to database version 4, the CAS key is in an envelope
// that isn't encrypted.
export interface ArchiveNode {

    readonly archiveId: string;
    readonly name: string;
    readonly type: ArchiveType;
    readonly archiveVersionKey: string;
    readonly casKey: { readonly body: string } | string;

}
