import { checkData } from './checks';
import { Item } from './item';
import { ordinalCompare } from './ordinalCompare';
import { SnapshotInfo, snapshotInfoFromItem } from './snapshotName';

// The snapshots of a top-level folder
export interface SnapshotGroupInfo {

    readonly groupName: string;
    readonly snapshots: readonly SnapshotInfo[]; // sorted by timestamp (old to new)

}

export function snapshotGroupsFromItems(items: readonly Item[]) {

    const snapshotGroups: SnapshotGroupInfo[] = [];

    for (const item of items) {
        checkData(item.type === 'snapshot');
        const snapshotInfo = snapshotInfoFromItem(item);
        const snapshotGroup = snapshotGroups.find(m => m.groupName === snapshotInfo.groupName);
        if (snapshotGroup !== undefined) {
            (snapshotGroup.snapshots as SnapshotInfo[]).push(snapshotInfo);
        } else {
            snapshotGroups.push({ groupName: snapshotInfo.groupName, snapshots: [snapshotInfo] });
        }
    }

    snapshotGroups.sort((a, b) => ordinalCompare(a.groupName, b.groupName));

    for (const snapshotGroup of snapshotGroups) {
        (snapshotGroup.snapshots as SnapshotInfo[]).sort((a, b) => a.timestamp - b.timestamp);
    }

    return snapshotGroups;

}
