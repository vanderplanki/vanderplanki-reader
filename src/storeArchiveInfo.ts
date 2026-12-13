import { ArchiveNode } from './archiveNode';
import { ReplicaNode } from './replicaNode';

// An archive that an archive store has
export interface StoreArchiveInfo {

    readonly archive: ArchiveNode;
    readonly replica: ReplicaNode;

}
