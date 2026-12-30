// Web Worker: decode + analyse photos off the main thread so big picks never freeze the page.
import { analyse } from './imageOps.web.js';

self.onmessage = async ({ data: { id, blob } }) => {
  try {
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    try {
      const result = await analyse(bitmap, bitmap.width, bitmap.height);
      self.postMessage({ id, ok: true, result });
    } finally {
      bitmap.close();
    }
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
