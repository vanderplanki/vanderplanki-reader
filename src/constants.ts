// Sizes in bytes
export const GUID_SIZE = 16;
export const HASH_SIZE = 32;
export const HASH_NULL = '0'.repeat(HASH_SIZE * 2);
export const CIPHER_KEY_SIZE = 32;
export const AUTH_KEY_SIZE = 32;
export const KEY_SIZE = CIPHER_KEY_SIZE + AUTH_KEY_SIZE; // a key is a cipher key followed by an auth key
export const IV_SIZE = 16;
export const MAC_SIZE = 32;
export const INT32_SIZE = 4;
export const INT64_SIZE = 8;
export const UNTYPED_BLOB_KEY_SIZE = HASH_SIZE + INT32_SIZE; // the hash and the length of a blob file

export const MAX_SUPPORTED_DATABASE_VERSION = 7;
