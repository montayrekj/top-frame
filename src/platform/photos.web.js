// Web implementation of the photo adapter. A React Native app adds photos.native.js with the
// same exports (expo-image-manipulator for resize/base64; the native picker already gives JPEG).
//
// Each Photo keeps:
//   uri    — full-quality image for preview + sharing (the original file, or a JPEG if it was HEIC)
//   thumb  — a small JPEG for grids
//   upload — a 640px JPEG for the AI (re-encoded, so location/camera EXIF data is stripped)
//   hash, colors — near-duplicate fingerprints;  sharpness — local blur signal
// Decoding + analysis run in Web Workers (OffscreenCanvas) when available, else on the main thread.

import { analyse } from './imageOps.web.js';

const HEIC_RE = /\.(heic|heif)$/i;
const isHeicFile = (file) => /image\/hei[cf]/i.test(file.type) || HEIC_RE.test(file.name);

// ---------- HEIC → JPEG (loaded only when a HEIC can't be decoded natively, e.g. Chrome/Firefox) ----------
let heicModule;
async function heicToJpeg(file) {
  heicModule ??= import('heic-to');
  const { heicTo } = await heicModule;
  return heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 });
}

// ---------- Worker pool ----------
// Safety first: if a worker fails to load, errors, or goes quiet (e.g. iPadOS killing it for memory),
// the pool is shut down for the session and every photo falls back to the main thread. A photo must
// never wait on a worker that will not answer.
const canUseWorkers =
  typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';
const isAppleMobile =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
const WORKER_JOB_TIMEOUT_MS = 12000;

/** How many photos to read at once. iPhone/iPad Safari has tight canvas/decode memory limits. */
export const prepareConcurrency = isAppleMobile ? 2 : 4;
let pool = null;
let poolBroken = false;
let seq = 0;
const pending = new Map(); // id -> { resolve, reject, timer }

function breakPool(reason) {
  if (poolBroken) return;
  poolBroken = true;
  pool?.forEach((w) => w.terminate());
  pool = null;
  for (const [id, job] of pending) {
    clearTimeout(job.timer);
    job.reject(new Error(reason));
    pending.delete(id);
  }
}

function getPool() {
  if (pool || poolBroken || !canUseWorkers) return pool;
  try {
    // iPhone/iPad have tight memory limits for full-size decodes: keep fewer in flight there.
    const size = isAppleMobile ? 2 : Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
    pool = Array.from({ length: size }, () => {
      const w = new Worker(new URL('./photoWorker.web.js', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }) => {
        const job = pending.get(data.id);
        if (!job) return;
        pending.delete(data.id);
        clearTimeout(job.timer);
        data.ok ? job.resolve(data.result) : job.reject(new Error(data.error));
      };
      w.onerror = (e) => {
        e?.preventDefault?.();
        breakPool('Photo worker failed');
      };
      w.onmessageerror = () => breakPool('Photo worker message failed');
      return w;
    });
  } catch {
    breakPool('Photo workers unavailable');
  }
  return pool;
}

function analyseInWorker(blob) {
  const workers = getPool();
  if (!workers) return null;
  const id = ++seq;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => breakPool('Photo worker stopped responding'), WORKER_JOB_TIMEOUT_MS);
    pending.set(id, { resolve, reject, timer });
    try {
      workers[id % workers.length].postMessage({ id, blob });
    } catch (err) {
      clearTimeout(timer);
      pending.delete(id);
      reject(err);
    }
  });
}

// ---------- Main-thread fallback ----------
async function analyseHere(blob) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
      try {
        return await analyse(bmp, bmp.width, bmp.height);
      } finally {
        bmp.close();
      }
    } catch {
      // fall through to <img>
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image'));
      el.src = url;
    });
    return await analyse(img, img.naturalWidth, img.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function analyseBlob(blob) {
  const viaWorker = analyseInWorker(blob);
  if (viaWorker) {
    try {
      return await viaWorker;
    } catch {
      // the worker couldn't decode it; let the main thread try (it has more decoders)
    }
  }
  return analyseHere(blob);
}

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** File → Photo { id, name, uri, thumb, width, height, hash, colors, sharpness, upload } */
export async function preparePhoto(file) {
  let source = file;
  let converted = false;
  let result;
  try {
    result = await analyseBlob(source);
  } catch (err) {
    if (!isHeicFile(file)) throw err;
    source = await heicToJpeg(file); // browsers without native HEIC support
    converted = true;
    result = await analyseBlob(source);
  }
  const name = converted ? file.name.replace(HEIC_RE, '.jpg') : file.name;
  return {
    id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    uri: URL.createObjectURL(source),
    thumb: URL.createObjectURL(result.thumbBlob),
    width: result.width,
    height: result.height,
    hash: result.hash,
    colors: result.colors,
    sharpness: result.sharpness,
    upload: { name, mimeType: 'image/jpeg', data: await blobToBase64(result.uploadBlob) },
    // 384px copy: lets a 50-photo pick send all its candidates in one selection request
    uploadLite: result.liteBlob
      ? { name, mimeType: 'image/jpeg', data: await blobToBase64(result.liteBlob) }
      : undefined,
  };
}

/** Free whatever preparePhoto allocated. */
export function releasePhoto(photo) {
  for (const url of [photo?.uri, photo?.thumb]) {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
  }
}
