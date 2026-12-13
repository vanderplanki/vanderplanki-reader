// A part of a recipe: a piece of the object, and where its bytes come from.
// - inline: the bytes are in the recipe
// - fragments: the bytes of the fragments with these hashes, one after the other
// - base64EncodedFragments: the same, but encoded as base64 text in lines of the given length
export type CasObjectRecipePart =
    { readonly type: 'inline', readonly bytes: Buffer } |
    { readonly type: 'fragments', readonly fragmentHashes: readonly string[] } |
    { readonly type: 'base64EncodedFragments', readonly lineLength: number, readonly fragmentHashes: readonly string[] };
