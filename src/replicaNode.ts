// What the database knows about an archive in an archive store: the archive version that the store has
export interface ReplicaNode {

    readonly storeId: string;
    readonly archiveId: string;
    readonly archiveVersionHash: string;

}
