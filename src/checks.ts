// For what the data of an intact store always fulfils
export function checkData(value: boolean): asserts value {
    if (!value) {
        throw new Error('Store is corrupt.');
    }
}

// For what a later version of Vanderplanki may have written, and this reader doesn't know
export function checkDataVersion(value: boolean): asserts value {
    if (!value) {
        throw new Error('Store has an unsupported version.');
    }
}
