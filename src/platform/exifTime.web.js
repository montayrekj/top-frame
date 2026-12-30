// Capture time from a JPEG's EXIF (DateTimeOriginal + SubSecTimeOriginal), read from the first
// 256 KB of the file before the photo is re-encoded (re-encoding strips all EXIF). Used only on the
// device, to tell when shots were taken moments apart; it is never uploaded.
// Returns milliseconds (camera-local clock, only meaningful for differences) or null.

const TAG_EXIF_IFD = 0x8769;
const TAG_DATETIME_ORIGINAL = 0x9003;
const TAG_SUBSEC_ORIGINAL = 0x9291;

function readAscii(view, offset, length) {
  let s = '';
  for (let i = 0; i < length; i++) {
    const c = view.getUint8(offset + i);
    if (c === 0) break;
    s += String.fromCharCode(c);
  }
  return s;
}

function readIfd(view, tiff, ifdOffset, little) {
  const entries = new Map();
  const count = view.getUint16(tiff + ifdOffset, little);
  for (let i = 0; i < count; i++) {
    const e = tiff + ifdOffset + 2 + i * 12;
    const tag = view.getUint16(e, little);
    const type = view.getUint16(e + 2, little);
    const n = view.getUint32(e + 4, little);
    if (type === 2) {
      // ASCII: inline when ≤ 4 bytes, otherwise at an offset from the TIFF header
      const at = n <= 4 ? e + 8 : tiff + view.getUint32(e + 8, little);
      entries.set(tag, readAscii(view, at, n));
    } else if (type === 4 || type === 13) {
      entries.set(tag, view.getUint32(e + 8, little));
    }
  }
  return entries;
}

/** @param {ArrayBuffer} buffer the start of a JPEG file */
export function exifCaptureTime(buffer) {
  try {
    const view = new DataView(buffer);
    if (view.getUint16(0) !== 0xffd8) return null; // not a JPEG
    let p = 2;
    while (p + 4 < view.byteLength) {
      const marker = view.getUint16(p);
      const size = view.getUint16(p + 2);
      if (marker === 0xffe1 && readAscii(view, p + 4, 4) === 'Exif') {
        const tiff = p + 10;
        const little = view.getUint16(tiff) === 0x4949;
        const ifd0 = readIfd(view, tiff, view.getUint32(tiff + 4, little), little);
        const exifOffset = ifd0.get(TAG_EXIF_IFD);
        if (!exifOffset) return null;
        const exif = readIfd(view, tiff, exifOffset, little);
        const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(exif.get(TAG_DATETIME_ORIGINAL) ?? '');
        if (!m) return null;
        const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
        const sub = String(exif.get(TAG_SUBSEC_ORIGINAL) ?? '').replace(/\D/g, '');
        return ms + (sub ? Math.round(Number(`0.${sub}`) * 1000) : 0);
      }
      if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) break; // start of image data: no EXIF
      p += 2 + size;
    }
  } catch {
    // malformed EXIF: treat as unknown
  }
  return null;
}

/** File → capture time in ms, or null. Reads only the first 256 KB. */
export async function readCaptureTime(file) {
  try {
    return exifCaptureTime(await file.slice(0, 256 * 1024).arrayBuffer());
  } catch {
    return null;
  }
}
