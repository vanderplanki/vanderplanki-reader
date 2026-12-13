import { createDecipheriv, createHash, createHmac, timingSafeEqual } from 'crypto';
import { readSync } from 'fs';
import { checkData } from './checks';
import { AUTH_KEY_SIZE, CIPHER_KEY_SIZE, IV_SIZE, MAC_SIZE } from './constants';

// Reads exactly this number of bytes; fails if the file ends before
export function readExactSync(fd: number, position: number, length: number): Buffer {

    const buffer = Buffer.alloc(length);

    let offset = 0;
    while (offset < length) {

        const bytesRead = readSync(fd, buffer, offset, length - offset, position + offset);
        checkData(bytesRead !== 0);
        offset += bytesRead;

    }

    return buffer;

}

// Encrypted data is an IV (16 bytes), the ciphertext (AES-256-CBC) and a MAC of both (HMAC-SHA-256, 32 bytes). The key
// is a cipher key followed by an auth key. The MAC is checked before anything is decrypted.
export function decryptBuffer(buffer: Buffer, key: Buffer): Buffer {

    const iv = buffer.subarray(0, IV_SIZE);
    const ciphertext = buffer.subarray(IV_SIZE, buffer.length - MAC_SIZE);
    const authKey = key.subarray(CIPHER_KEY_SIZE, CIPHER_KEY_SIZE + AUTH_KEY_SIZE);
    const cipherKey = key.subarray(0, CIPHER_KEY_SIZE);

    const hmac = createHmac('sha256', authKey);
    try {
        hmac.update(buffer.subarray(0, buffer.length - MAC_SIZE));
        const mac = buffer.subarray(buffer.length - MAC_SIZE, buffer.length);

        // timingSafeEqual needs the same lengths; data that is too short has a shorter MAC here
        if (mac.length !== MAC_SIZE || !(timingSafeEqual(hmac.digest(), mac))) {

            // Not checkData: a wrong recovery key ends here too
            throw new Error('Decryption failed. Maybe the recovery key is wrong?');

        }
    } finally {
        hmac.destroy();
    }

    const decipher = createDecipheriv('aes-256-cbc', cipherKey, iv);
    try {
        const buffer1 = decipher.update(ciphertext);
        const buffer2 = decipher.final();
        return Buffer.concat([buffer1, buffer2]);
    } finally {
        decipher.destroy();
    }

}

export function computeHash(buffer: Buffer): string {

    const hash = createHash('sha256');
    try {
        hash.update(buffer);
        return hash.digest('hex');
    } finally {
        hash.destroy();
    }

}
