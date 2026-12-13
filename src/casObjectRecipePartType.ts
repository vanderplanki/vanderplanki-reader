// The types of recipe parts. The numbers are in the archives, so they must never change.
export const CAS_OBJECT_RECIPE_PART_TYPE_INLINE = 0; // bytes in the recipe itself
export const CAS_OBJECT_RECIPE_PART_TYPE_FRAGMENTS = 1; // the bytes of fragments, as they are
export const CAS_OBJECT_RECIPE_PART_TYPE_BASE64_ENCODED_FRAGMENTS = 2; // the bytes of fragments, encoded as base64 in lines
