import { babel } from '@rollup/plugin-babel';
import typescript from '@rollup/plugin-typescript';

// Vanderplanki puts the reader into every database file and database backup that it writes. So the bundle is kept
// small: a single file without empty lines and without comments, except for the license notice at its start.

// In a database file or database backup, a short notice takes the place of this one
const licenseNotice = `/*
 * Vanderplanki Reader
 * Copyright (C) Stefan Schultze Software GmbH
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, version 3.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */`;

function stripEmptyLines() {
    return {
        name: 'strip-empty-lines',
        generateBundle(options, bundle) {
            for (const file of Object.values(bundle)) {
                if (file.type === 'chunk') {
                    file.code = file.code
                        .replaceAll('\r', '') // just in case
                        .split('\n')
                        .filter(line => line.trim() !== '')
                        .join('\n');
                }
            }
        }
    };
}

export default {
    input: './src/index.ts',
    output: {
        file: './dist/vanderplanki-reader.js',
        banner: licenseNotice,

        // CommonJS: a database file is a text file (.txt), and Node.js runs a file like that as CommonJS
        format: 'cjs',
        sourcemap: false
    },
    plugins: [
        typescript(),

        // Babel is only here to remove the comments. (It also reduces the indentation to 2 spaces.) What it does is
        // all here: it reads no configuration file.
        babel({
            babelHelpers: 'bundled',
            babelrc: false,
            configFile: false,
            include: 'src/**/*.ts',
            extensions: ['.ts'],
            comments: false
        }),

        stripEmptyLines()
    ],
    external: [
        'crypto',
        'fs',
        'path',
        'readline',
        'zlib'
    ]
};
