// Vanderplanki Reader exports the contents of an archive from an archive store, without Vanderplanki.
//
// The way to the contents, each step with the keys from the one before:
// - The database, from a database file or a database backup (encrypted with the recovery key), lists the archives with
//   their keys, and which archive version each archive store has of them.
// - The archive version lists the chunk map segments of the two content addressable storages (CAS) of the archive.
// - The CAS for meta objects has the item lists (what is in the archive), the CAS for objects has the contents of the
//   files and emails.
//
// The format is described at https://www.vanderplanki.com/en/docs/reference/on-disk-format/

import { main } from './main';

main().then(
    () => {
        process.exit(0);
    },
    (reason) => {
        console.error(reason);
        process.exit(1);
    });
