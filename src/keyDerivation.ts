import { scryptSync } from 'crypto';
import { checkData } from './checks';
import { KEY_SIZE } from './constants';

export const KDF_SCRYPT = 'scrypt';

export interface KeyDerivation {
    readonly keyDerivationFunction: string;
    readonly salt: string;
    readonly keyLength: number;
    readonly cost: number;
    readonly blockSize: number;
    readonly parallelization: number;
}

export function deriveKey(keyDerivation: KeyDerivation, password: string): Buffer {

    // Only with the parameters that Vanderplanki writes
    checkData(keyDerivation.keyDerivationFunction === KDF_SCRYPT);
    checkData(keyDerivation.keyLength === KEY_SIZE);
    checkData(keyDerivation.cost === 64 * 1024);
    checkData(keyDerivation.blockSize === 8);
    checkData(keyDerivation.parallelization === 1);

    const salt = Buffer.from(keyDerivation.salt, 'base64');
    checkData(salt.length === 16);

    return scryptSync(Buffer.from(password, 'utf8'), salt, keyDerivation.keyLength, {
        N: keyDerivation.cost,
        r: keyDerivation.blockSize,
        p: keyDerivation.parallelization,

        // Node.js docs: "It is an error when (approximately) 128 * N * r > maxmem"
        // The default parameters in Node.js set maxmem to 32M where only 16M would be required per the above
        // formula, so we also multiply by 2. This avoids an exception with our own defaults.
        maxmem: 128 * keyDerivation.cost * keyDerivation.blockSize * 2
    });

}
