// How the object of an object chunk is stored: as it is, as a list of the fragments it's cut into, or as a recipe that
// puts it together (see CasObjectRecipe)
export const CHUNK_SUB_TYPE_CAS_OBJECT_SMALL_OBJECT = 0;
export const CHUNK_SUB_TYPE_CAS_OBJECT_LARGE_OBJECT_FRAGMENT_LIST = 1;
export const CHUNK_SUB_TYPE_CAS_OBJECT_RECIPE = 2;

// A fragment chunk is always the bytes of the fragment
export const CHUNK_SUB_TYPE_CAS_OBJECT_FRAGMENT_NONE = 0;
