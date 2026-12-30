// Web Worker: decode + analyse photos off the main thread so big picks never freeze the page.
//   op 'analyse' (default): everything preparePhoto needs
//   op 'detail': a larger JPEG for the final review
import { analyse, detailJpeg } from './imageOps.web.js';

self.onmessage = async ({ data: { id, blob, op = 'analyse' } }) => {
  try {
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    try {
      const result =
        op === 'detail'
          ? { blob: await detailJpeg(bitmap, bitmap.width, bitmap.height) }
          : await analyse(bitmap, bitmap.width, bitmap.height);
      self.postMessage({ id, ok: true, result });
    } finally {
      bitmap.close();
    }
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
