// A database backup is named after the time it was written (UTC), down to the millisecond:
// encrypted-db-backup-2024-03-10-085256101.txt. Returns that time, or undefined for any other file name.
export function tryParseDatabaseBackupFileName(fileName: string): number | undefined {

    const er = /^encrypted-db-backup-(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})(\d{2})(\d{3})\.txt$/.exec(fileName);
    if (er === null) {
        return undefined;
    }

    const maybeResult = Date.UTC(
        parseInt(er[1], 10),
        parseInt(er[2], 10) - 1,
        parseInt(er[3], 10),
        parseInt(er[4], 10),
        parseInt(er[5], 10),
        parseInt(er[6], 10),
        parseInt(er[7], 10));

    if (!isNaN(maybeResult)) {
        return maybeResult;
    } else {
        return undefined;
    }

}
