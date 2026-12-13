import { deriveKey, KeyDerivation } from './keyDerivation';
import { decryptBuffer } from './utils';

// A key, encrypted with a key that is derived from a password (for the reader: the recovery key)
export interface PasswordKeyProtector extends KeyDerivation {
    readonly encryptedKey: string;
}

export function unprotectPasswordKeyProtector(passwordKeyProtector: PasswordKeyProtector, password: string): Buffer {

    const derivedKeyBuffer = deriveKey(passwordKeyProtector, password);
    const encryptedKeyBuffer = Buffer.from(passwordKeyProtector.encryptedKey, 'base64');
    return decryptBuffer(encryptedKeyBuffer, derivedKeyBuffer);

}
