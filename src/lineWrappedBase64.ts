// Base64 in lines of the given length, separated by CRLF, without a CRLF after the last line (like the base64 blocks
// of MIME messages)
//
// An example: the 6 bytes "foobar" are "Zm9vYmFy" as base64. With a line length of 4, the result is "Zm9v", CRLF, "YmFy".
export function encodeLineWrappedBase64(data: Buffer, lineLength: number): Buffer {

    // All of it as one line first, then cut into lines
    const base64 = data.toString('base64');

    const lines: string[] = [];
    for (let offset = 0; offset < base64.length; offset += lineLength) {
        lines.push(base64.substring(offset, offset + lineLength));
    }

    return Buffer.from(lines.join('\r\n'), 'ascii');

}
