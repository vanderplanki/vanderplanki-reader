import { checkData, checkDataVersion } from './checks';
import { HASH_SIZE, UNTYPED_BLOB_KEY_SIZE } from './constants';

// Reads binary data of the format: integers are little endian, and an array starts with the number of its items
// (int32)
export class BinaryReader {

    private readonly _buffer: Buffer;
    public offset: number;

    constructor(buffer: Buffer, offset: number = 0) {
        this._buffer = buffer;
        this.offset = offset;
    }

    private _ensureReadable(count: number) {
        checkData((this.offset + count) <= this._buffer.length);
    }

    public advance(count: number) {
        this._ensureReadable(count);
        this.offset += count;
    }

    public advanceArray(itemLength: number): void {
        const count = this.readInt32();
        this.advance(count * itemLength);
    }

    // Binary data starts with 1d 05, its type and its version
    public requireSignature(dataType: number, maxVersion: number): number {
        this._ensureReadable(4);
        checkData(this._buffer[this.offset] === 29);
        checkData(this._buffer[this.offset + 1] === 5);
        checkData(this._buffer[this.offset + 2] === dataType);
        const version = this._buffer[this.offset + 3];
        checkDataVersion(version <= maxVersion);
        this.offset += 4;
        return version;
    }

    public readByte(): number {
        this._ensureReadable(1);
        const result = this._buffer[this.offset];
        this.offset++;
        return result;
    }

    public readBoolean(): boolean {
        this._ensureReadable(1);
        let result: boolean;
        switch (this._buffer[this.offset]) {
            case 0:
                result = false;
                break;
            case 1:
                result = true;
                break;
            default:
                checkData(false);
        }
        this.offset++;
        return result;
    }

    public readInt16(): number {
        this._ensureReadable(2);
        const result = this._buffer.readInt16LE(this.offset);
        this.offset += 2;
        return result;
    }

    public readInt32(): number {
        this._ensureReadable(4);
        const result = this._buffer.readInt32LE(this.offset);
        this.offset += 4;
        return result;
    }

    // Fails for a value that a JavaScript number can't hold exactly
    public readInt64(): number {
        this._ensureReadable(8);
        const result = Number(this._buffer.readBigInt64LE(this.offset));
        this.offset += 8;
        checkData(Number.isSafeInteger(result));
        return result;
    }

    public readHash(): string {
        this._ensureReadable(HASH_SIZE);
        const result = this._buffer.subarray(this.offset, this.offset + HASH_SIZE).toString('hex');
        this.offset += HASH_SIZE;
        return result;
    }

    // An untyped blob key is the hash of a blob file, which is its name, followed by its length
    public readUntypedBlobKeyHashOnly(): string {
        this._ensureReadable(UNTYPED_BLOB_KEY_SIZE);
        const result = this._buffer.subarray(this.offset, this.offset + HASH_SIZE).toString('hex');
        this.offset += UNTYPED_BLOB_KEY_SIZE;
        return result;
    }

    public readBytes(count: number): Buffer {
        this._ensureReadable(count);
        const result = Buffer.alloc(count);
        this._buffer.copy(result, 0, this.offset, this.offset + count);
        this.offset += count;
        return result;
    }

    public readArray<T>(readItemFn: () => T): readonly T[] {
        const count = this.readInt32();
        const result: T[] = [];
        for (let i = 0; i < count; i++) {
            result.push(readItemFn());
        }
        return result;
    }
}
