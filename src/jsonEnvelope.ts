import { checkData } from './checks';
import { KeyProtectors } from './keyProtectors';
import { unprotectPasswordKeyProtector } from './passwordKeyProtector';
import { ObjectWithSignature } from './requireSignature';
import { decryptBuffer } from './utils';

// What a database file or a database backup holds: the database as it is (body), or encrypted (encryptedBody). The key
// for that is in the envelope too, encrypted with a key that is derived from the recovery key.
export interface JsonEnvelope<T> extends ObjectWithSignature {

    readonly type: string | undefined;
    readonly body: T | undefined;
    readonly keyProtectors: KeyProtectors;
    readonly encryptedBody: string | undefined;

}

export function decryptJsonEnvelopeEncryptedBody<T>(envelope: JsonEnvelope<T>, recoveryKey: string): T {

    checkData(envelope.encryptedBody !== undefined);

    const keyProtector = envelope.keyProtectors.recoveryKey;
    checkData(keyProtector !== undefined);

    const keyBuffer = unprotectPasswordKeyProtector(keyProtector, recoveryKey);
    const encryptedDataBuffer = Buffer.from(envelope.encryptedBody, 'base64');
    const plaintextBuffer = decryptBuffer(encryptedDataBuffer, keyBuffer);
    const plaintextStr = plaintextBuffer.toString('utf8');
    return JSON.parse(plaintextStr) as T;

}
