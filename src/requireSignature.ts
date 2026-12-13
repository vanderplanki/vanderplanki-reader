import { checkData, checkDataVersion } from './checks';

// JSON data says in its property $ what it is and in which version, e.g. "itemList@1"
export interface ObjectWithSignature {
    readonly $: string;
}

export function requireSignature(obj: ObjectWithSignature, type: string, maxSupportedVersion: number): number {

    const signature = obj.$;

    checkData(typeof signature === 'string');

    const index = signature.indexOf('@');
    checkData(index !== -1 && index < (signature.length - 1));

    const actualType = signature.substring(0, index);
    checkData(actualType === type);

    const actualVersion = parseInt(signature.substring(index + 1));
    checkData(Number.isSafeInteger(actualVersion) && actualVersion >= 1);

    checkDataVersion(actualVersion <= maxSupportedVersion);

    return actualVersion;

}
