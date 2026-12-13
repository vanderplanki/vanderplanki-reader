// Database files, database backups and store.txt are text files that have their data as JSON between two marker lines
export function unwrapEmbeddedJson(str: string): unknown {

    const er = /(^|\n)\/\/ ===== BEGIN JSON =====\r?\n(.*)\r?\n\/\/ ===== END JSON =====((\r?\n)|$)/s.exec(str);
    if (er == null) {
        throw new Error('Unable to find embedded JSON.');
    }

    return JSON.parse(er[2]);

}
