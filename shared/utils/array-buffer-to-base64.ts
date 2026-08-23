// RN/Hermes has no Buffer and no built-in base64 encoder for binary
// data — btoa exists but only handles single-byte-per-char strings, not
// raw bytes. Needed for writing a binary file (e.g. a PDF fetched via
// axios responseType: "arraybuffer") to local storage with
// expo-file-system/legacy's Base64 encoding option.
const CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let result = "";
  const len = bytes.length;

  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < len ? bytes[i + 1] : 0;
    const b3 = i + 2 < len ? bytes[i + 2] : 0;

    result += CHARS[b1 >> 2];
    result += CHARS[((b1 & 3) << 4) | (b2 >> 4)];
    result += i + 1 < len ? CHARS[((b2 & 15) << 2) | (b3 >> 6)] : "=";
    result += i + 2 < len ? CHARS[b3 & 63] : "=";
  }

  return result;
}
