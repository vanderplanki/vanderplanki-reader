import { ArchiveNode } from './archiveNode';
import { ReplicaNode } from './replicaNode';
import { ObjectWithSignature } from './requireSignature';

// The database, as far as the reader needs it
export interface DatabaseRootNode extends ObjectWithSignature {

    readonly archives: readonly ArchiveNode[];
    readonly replicas: readonly ReplicaNode[];

}
