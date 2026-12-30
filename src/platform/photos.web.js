// Web implementation of the photo adapter. A React Native app adds photos.native.js with the
// same exports, using expo-image-manipulator (resize + base64) and the asset's file:// uri.
//
// Each Photo keeps three versions:
//   uri    — the full-quality original (object URL, no copy in memory): preview + sharing
//   thumb  — a small JPEG for grids, so a 200-photo roll doesn't decode 200 full-size images
//   upload — a 640px JPEG for the AI. Gemini runs at low media resolution, so that's all it reads.
// Plus two fingerprints for near-duplicate detection: `hash` (dHash) and `colors` (8×8 thumbnail).

const UPLOAD_MAX_DIM = 640;
const UPLOAD_QUALITY = 0.78;
const THUMB_MAX_DIM = 360;
const THUMB_QUALITY = 0.72;

/**
 * Decode a picked file. createImageBitmap decodes off the main thread and lets us free memory
 * right away (bitmap.close()); <img> is the fallback for older browsers and odd formats.
 */
async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // fall through to <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image'));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function drawScaled(source, width, height, maxDim) {
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const toBlob = (canvas, quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', quality)
  );

/** 64-bit difference hash: shrink to 9×8 grayscale, compare horizontal neighbours. */
function differenceHash(source) {
  const canvas = document.createElement('canvas');
  canvas.width = 9;
  canvas.height = 8;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, 9, 8);
  const px = ctx.getImageData(0, 0, 9, 8).data;
  const gray = (x, y) => {
    const i = (y * 9 + x) * 4;
    return px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
  };
  let hex = '';
  for (let y = 0; y < 8; y++) {
    let byte = 0;
    for (let x = 0; x < 8; x++) byte = (byte << 1) | (gray(x, y) > gray(x + 1, y) ? 1 : 0);
    hex += byte.toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * 8×8 colour thumbnail of the centre 80% (smoothed by the downscale), as 192 RGB values.
 * Far more tolerant than dHash of the small shift/zoom/exposure changes between burst frames.
 */
function colorThumb(source) {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 8;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  const side = Math.min(source.width, source.height) * 0.8;
  ctx.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, 8, 8);
  const px = ctx.getImageData(0, 0, 8, 8).data;
  const out = new Array(192);
  for (let i = 0, j = 0; i < px.length; i += 4) {
    out[j++] = px[i];
    out[j++] = px[i + 1];
    out[j++] = px[i + 2];
  }
  return out;
}

/** File → Photo { id, name, uri, thumb, width, height, hash, colors, upload: { name, mimeType, data } } */
export async function preparePhoto(file) {
  const decoded = await decode(file);
  let upload;
  try {
    // Draw the original once, at 640px; every other version derives from that small copy.
    upload = drawScaled(decoded.source, decoded.width, decoded.height, UPLOAD_MAX_DIM);
  } finally {
    decoded.release(); // free the full-size decode immediately
  }
  const thumbBlob = await toBlob(drawScaled(upload, upload.width, upload.height, THUMB_MAX_DIM), THUMB_QUALITY);
  return {
    id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    uri: URL.createObjectURL(file),
    thumb: URL.createObjectURL(thumbBlob),
    width: decoded.width,
    height: decoded.height,
    hash: differenceHash(upload),
    colors: colorThumb(upload),
    upload: { name: file.name, mimeType: 'image/jpeg', data: upload.toDataURL('image/jpeg', UPLOAD_QUALITY).split(',')[1] },
  };
}

/** Free whatever preparePhoto allocated. */
export function releasePhoto(photo) {
  for (const url of [photo?.uri, photo?.thumb]) {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
  }
}
