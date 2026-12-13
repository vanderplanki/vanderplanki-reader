// Compares by UTF-16 code units, whatever the locale is
export function ordinalCompare(a: string, b: string): number {
    if (a > b) {
        return 1;
    } else if (a < b) {
        return -1;
    } else {
        return 0;
    }
}
