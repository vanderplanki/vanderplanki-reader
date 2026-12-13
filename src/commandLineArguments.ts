import { existsSync, readFileSync } from 'fs';

type InternalMap = Map<string, string>;

// The arguments after the command: --<name> <value>. A name without a value is a switch (--non-interactive). A value
// that starts with @ is read from the file of that path, e.g. to keep the recovery key out of the command line; without
// such a file, or with an empty one, the argument counts as not given.
export class CommandLineArguments {

    private readonly _map: InternalMap;

    private constructor(map: InternalMap) {
        this._map = map;
    }

    static parse(args: readonly string[]): CommandLineArguments {

        const map: InternalMap = new Map();

        let i = 0;
        while (i < args.length) {

            const arg = args[i];
            if (arg.length < 3 || !arg.startsWith('--')) {
                throw new Error('Invalid command line.');
            }

            let value: string | undefined;
            if (i === (args.length - 1) || args[i + 1].startsWith('--')) {
                value = '';
                i++;
            } else {
                const arg = args[i + 1];
                if (arg[0] === '@') {
                    const path = arg.substring(1);
                    if (existsSync(path)) {
                        const valueFromFile = readFileSync(path, 'utf8').trim();
                        if (valueFromFile !== '') {
                            value = valueFromFile;
                        }
                    }
                } else {
                    value = arg;
                }
                i += 2;
            }

            if (value !== undefined) {
                map.set(arg.substring(2), value);
            }
        }

        return new CommandLineArguments(map);

    }

    isTrue(key: string): boolean {
        const value = this._map.get(key);
        return (value === '' || value === 'true');
    }

    get(key: string): string | undefined {
        return this._map.get(key);
    }

    getRequired(key: string): string {
        const result = this.get(key);
        if (result === undefined ||
            result === '') {
            throw new Error(`Argument ${key} is required.`);
        }
        return result;
    }

}
