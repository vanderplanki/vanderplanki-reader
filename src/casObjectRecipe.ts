import { BINARY_DATA_TYPE_CAS_OBJECT_RECIPE } from './binaryDataType';
import { BinaryReader } from './binaryReader';
import { CasObjectRecipePart } from './casObjectRecipePart';
import { CAS_OBJECT_RECIPE_PART_TYPE_BASE64_ENCODED_FRAGMENTS, CAS_OBJECT_RECIPE_PART_TYPE_FRAGMENTS, CAS_OBJECT_RECIPE_PART_TYPE_INLINE } from './casObjectRecipePartType';
import { checkData, checkDataVersion } from './checks';

// How an object is put together, part by part, from bytes in the recipe and from fragments. Mail archives store larger
// messages like this, with their attachments decoded, so that the same attachment is stored only once.
export interface CasObjectRecipe {
    readonly parts: readonly CasObjectRecipePart[];
}

// Reads a recipe from the bytes of its chunk: the signature, the number of parts, and then the parts, each starting with
// a byte for its type
export function deserializeCasObjectRecipe(buffer: Buffer): CasObjectRecipe {

    const reader = new BinaryReader(buffer);

    reader.requireSignature(BINARY_DATA_TYPE_CAS_OBJECT_RECIPE, 1);

    const parts = reader.readArray((): CasObjectRecipePart => {

        const partType = reader.readByte();

        if (partType === CAS_OBJECT_RECIPE_PART_TYPE_INLINE) {
            // The bytes themselves, with their number before them
            const length = reader.readInt32();
            checkData(length >= 0);
            return { type: 'inline', bytes: reader.readBytes(length) };
        } else if (partType === CAS_OBJECT_RECIPE_PART_TYPE_FRAGMENTS) {
            // The hashes of the fragments
            return { type: 'fragments', fragmentHashes: reader.readArray(() => reader.readHash()) };
        } else if (partType === CAS_OBJECT_RECIPE_PART_TYPE_BASE64_ENCODED_FRAGMENTS) {
            // The length of the base64 lines, and the hashes of the fragments
            const lineLength = reader.readInt16();
            checkData(lineLength > 0);
            return { type: 'base64EncodedFragments', lineLength, fragmentHashes: reader.readArray(() => reader.readHash()) };
        } else {
            // A type that this reader doesn't know, i.e. of a later version: the object can't be put together
            checkDataVersion(false);
        }

    });

    return { parts };

}
