# Vanderplanki Reader

This repository holds the source code of Vanderplanki Reader. It is an export from the repository of Vanderplanki, where the reader is developed. The tests of the reader are not part of the export. This repository takes no issues and no pull requests.

The reader is not the code that Vanderplanki itself works with. The backend of Vanderplanki is written in C# and is completely different. The reader was written to be simple, not for the best performance, the lowest memory usage or the like.

Vanderplanki Reader reads the archives of [Vanderplanki](https://www.vanderplanki.com), an archiving application for files and emails, without Vanderplanki itself. It's a small program for [Node.js](https://nodejs.org/) that needs nothing else, and it exports the contents of an archive to a folder: the files of a file archive, or the emails of an email archive.

This makes it possible to access the contents of your archives entirely without Vanderplanki, e.g. if Vanderplanki should no longer be available one day. For the same reason, Vanderplanki puts the reader into every database and every database backup that it writes: these files are JavaScript programs that Node.js can run.

The format that the reader reads is described in the documentation of Vanderplanki: [File format of the archives](https://www.vanderplanki.com/en/docs/reference/on-disk-format/).

## Using the reader

You don't need this repository to use the reader, since it comes with Vanderplanki. [Using Vanderplanki Reader](https://www.vanderplanki.com/en/docs/reference/reader/) says where to find it and what you need. In short, with Node.js 20 or later:

```sh
node vanderplanki-reader.js
```

The reader then asks for the folder of the archive store (the one with the file `store.txt`), for the recovery key if needed, for the archive and for an empty target folder.

All of this can also be given on the command line, after a command:

```sh
node vanderplanki-reader.js export --store-path /path/to/store --target-path /path/to/target
```

| Command | |
|---|---|
| `export` | Exports the emails of an email archive, or one snapshot of a file archive (a version of a top-level folder). This is the default. |
| `get-snapshots` | Lists the names of the snapshots of a file archive. |

| Option | |
|---|---|
| `--store-path <path>` | The folder of the archive store. |
| `--recovery-key <key>` | The recovery key. |
| `--archive-name <name>`<br>`--archive-id <id>` | The archive, if the archive store has more than one. |
| `--snapshot-name <name>` | The snapshot to export, as listed by `get-snapshots`. |
| `--target-path <path>` | The folder to export to. |
| `--non-interactive` | The reader ends with an error instead of asking. |

A value that starts with `@` is read from a file: `--recovery-key @recovery-key.txt`.

## Building the reader

With Node.js and [pnpm](https://pnpm.io/):

```sh
pnpm install
pnpm run build
```

This gives `dist/vanderplanki-reader.js`. `pnpm run check` checks the types.

## License

Copyright (C) Stefan Schultze Software GmbH

Vanderplanki Reader is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License, version 3, as published by the Free Software Foundation.

Vanderplanki Reader is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the [GNU General Public License](LICENSE) for more details.

## Legal notice

Stefan Schultze Software GmbH: [Legal notice](https://www.vanderplanki.com/en/legal/)
