import { checkData } from './checks';
import { Item } from './item';

export interface SnapshotInfo {

    readonly item: Item;
    readonly groupName: string;
    readonly timestamp: number;

}

const TimestampStringLength = 24;

// A snapshot is named <group>@<time>: the group is the top-level folder, the time is that of archiving it, always in
// 24 characters (e.g. Documents@2024-03-10T08:52:56.101Z)
export function snapshotInfoFromItem(item: Item) {

    checkData(item.type === 'snapshot');

    checkData(item.name.length >= (1 + 1 + TimestampStringLength));
    checkData(item.name[item.name.length - TimestampStringLength - 1] === '@');

    const groupName = item.name.substring(0, item.name.length - TimestampStringLength - 1);
    const timestampStr = item.name.substring(item.name.length - TimestampStringLength);
    const timestamp = (new Date(timestampStr)).valueOf();
    checkData(Number.isSafeInteger(timestamp));

    return { item, groupName, timestamp };

}
