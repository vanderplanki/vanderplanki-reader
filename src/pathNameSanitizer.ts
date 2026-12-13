// A name can come from any operating system, and so can the one that a file with this name is written on. So a name is
// made valid for all of them.

// Combines invalid file name and path chars from Windows and Unix.
const InvalidChars: string[] = ['"', '<', '>', '|', ':', '*', '?', '\\', '/'];
for (let charCode = 0; charCode < 32; charCode++) {
    InvalidChars.push(String.fromCharCode(charCode));
}

// https://docs.microsoft.com/en-us/windows/win32/fileio/naming-a-file
const ReservedNames: string[] = [
    'CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9',
    'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'
];

export function sanitizePathName(name: string): string {

    name = name.trim();

    if (name.length === 0) {
        name = '_';
    }

    if (name.endsWith('.')) {
        name += '_';
    }

    // A reserved name gets a _ in front, also with an extension (NUL.txt)
    {
        const nameUpper = name.toUpperCase();

        for (const reservedName of ReservedNames) {
            if (nameUpper.startsWith(reservedName)) {
                if (name.length > reservedName.length &&
                    name.charAt(reservedName.length).match(/[a-z0-9]/i)) {

                    // Only starts like the reserved name (CONTRACT.txt)
                    continue;
                }

                name = '_' + name;
                break;
            }
        }
    }

    let sb = '';
    for (const c of name) {
        if (InvalidChars.indexOf(c) !== -1) {
            sb += '_';
        } else {
            sb += c;
        }
    }

    return sb;

}


// Gives each name only once within a directory. Names that differ only in case count as the same, as for a file system
// that ignores case.
export class PathNameSanitizer {

    private _hashSet: Set<string>;

    constructor() {
        this._hashSet = new Set<string>();
    }

    public static create(initialNames: readonly string[]): PathNameSanitizer { // call with readdirSync(path) for example

        const result = new PathNameSanitizer();

        for (const entry of initialNames) {
            result._maybeAdd(entry); // ignore duplicates
        }

        return result;

    }

    private _maybeAdd(name: string): boolean {
        name = name.normalize('NFKC').toUpperCase();
        if (!this._hashSet.has(name)) {
            this._hashSet.add(name);
            return true;
        } else {
            return false;
        }
    }

    public createUniqueFileName(name: string): string {

        name = sanitizePathName(name);

        if (this._maybeAdd(name)) {
            return name;
        }

        let baseName: string;
        let extension: string;
        const lastDotIndex = name.lastIndexOf('.');
        if (lastDotIndex !== -1) {
            baseName = name.substring(0, lastDotIndex);
            extension = name.substring(lastDotIndex);
        } else {
            baseName = name;
            extension = '';
        }

        let index = 0;
        while (true) {

            index++; // start with 1

            name = sanitizePathName(baseName + ' (' +
                index.toString() + ')' +
                extension); // sanitize again to be safe - shouldn't make a difference though

            if (this._maybeAdd(name)) {
                return name;
            }

        }

    }

}
