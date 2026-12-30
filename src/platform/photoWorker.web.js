// Web Worker: decode + analyse photos off the main thread so big picks never freeze the page.
//   op 'analyse' (default): everything preparePhoto needs
//   op 'detail': a larger JPEG for the final review
// Jobs run ONE AT A TIME: a full-size photo decodes to ~100 MB, and an async onmessage would
// otherwise start every queued job at once (on an iPad that crashes and reloads the tab).
import { analyse, detailJpeg } from './imageOps.web.js';

let chain = Promise.resolve();

async function run({ id, blob, op = 'analyse' }) {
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
}

self.onmessage = ({ data }) => {
  chain = chain.then(() => run(data));
};
