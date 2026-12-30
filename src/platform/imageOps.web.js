// Pixel work shared by the photo worker (OffscreenCanvas) and the main-thread fallback.
// Everything runs on a small copy, never on the full-size image.

export const UPLOAD_MAX_DIM = 640;
export const UPLOAD_QUALITY = 0.78;
// Keep each upload small enough that a full selection request (40 candidates) fits under the
// hosting limit, even for detailed camera photos. Steps down quality, then size, only when needed.
export const UPLOAD_TARGET_BYTES = 64 * 1024;
const UPLOAD_STEPS = [
  [UPLOAD_MAX_DIM, UPLOAD_QUALITY],
  [UPLOAD_MAX_DIM, 0.68],
  [560, 0.66],
  [480, 0.64],
];
export const THUMB_MAX_DIM = 360;
export const THUMB_QUALITY = 0.72;
// Smaller AI copy, used only when a large pick (20+) sends many candidates in one selection request.
export const LITE_MAX_DIM = 384;
export const LITE_QUALITY = 0.72;
// Larger copy for the final review only (faces in group shots need the pixels).
export const DETAIL_MAX_DIM = 960;
export const DETAIL_QUALITY = 0.78;

export function makeCanvas(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

/** Free a canvas's pixel memory now. iOS Safari caps total canvas memory and frees it lazily,
 *  so a 200-photo pick can otherwise run out and fail random photos. */
export function releaseCanvas(canvas) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

export function drawScaled(source, width, height, maxDim) {
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const canvas = makeCanvas(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function toJpegBlob(canvas, quality) {
  if (canvas.convertToBlob) return canvas.convertToBlob({ type: 'image/jpeg', quality });
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', quality)
  );
}

function readPixels(source, sx, sy, sw, sh, w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  releaseCanvas(c);
  return data;
}

/** 64-bit difference hash (9×8 grey, compare horizontal neighbours), as 16 hex chars. */
export function differenceHash(source) {
  const px = readPixels(source, 0, 0, source.width, source.height, 9, 8);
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

/** 8×8 colour thumbnail of the centre 80% (192 RGB values): tolerant of burst-frame shifts. */
export function colorThumb(source) {
  const side = Math.min(source.width, source.height) * 0.8;
  const px = readPixels(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 8, 8);
  const out = new Array(192);
  for (let i = 0, j = 0; i < px.length; i += 4) {
    out[j++] = px[i];
    out[j++] = px[i + 1];
    out[j++] = px[i + 2];
  }
  return out;
}

/**
 * Sharpness as EDGE STEEPNESS: for pixels on a real edge (local contrast ≥ EDGE_MIN_CONTRAST in a
 * 9×9 window), |gradient| ÷ that local contrast; returns the mean of the EDGE_TOP steepest.
 *
 * Why this and not "amount of fine detail" (Laplacian variance): blur spreads every edge, so a
 * blurry photo has no steep edges anywhere, while a portrait-mode / bokeh shot keeps a crisp subject
 * even though most of the frame is soft. Dividing by local contrast makes it independent of texture,
 * so values compare across different scenes: crisp ≈ 0.43–0.60, out of focus ≈ 0.20–0.32.
 * Returns NaN when the photo has too few edges to judge (fog, plain sky): never treat that as blurry.
 */
const EDGE_WINDOW = 9;
const EDGE_MIN_CONTRAST = 32;
const EDGE_TOP = 60;
export function sharpness(source) {
  const w = source.width;
  const h = source.height;
  const px = readPixels(source, 0, 0, w, h, w, h);
  const g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];

  // Local max/min in a window: horizontal pass, then vertical over the horizontal results.
  const r = EDGE_WINDOW >> 1;
  const rowMax = new Float32Array(w * h);
  const rowMin = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let mx = -1;
      let mn = 256;
      for (let k = Math.max(0, x - r), end = Math.min(w - 1, x + r); k <= end; k++) {
        const v = g[y * w + k];
        if (v > mx) mx = v;
        if (v < mn) mn = v;
      }
      rowMax[y * w + x] = mx;
      rowMin[y * w + x] = mn;
    }
  }

  const steep = [];
  for (let y = 1 + r; y < h - 1 - r; y++) {
    for (let x = 1; x < w - 1; x++) {
      let mx = -1;
      let mn = 256;
      for (let k = y - r; k <= y + r; k++) {
        const i = k * w + x;
        if (rowMax[i] > mx) mx = rowMax[i];
        if (rowMin[i] < mn) mn = rowMin[i];
      }
      const contrast = mx - mn;
      if (contrast < EDGE_MIN_CONTRAST) continue;
      const i = y * w + x;
      const gx = (g[i + 1] - g[i - 1]) / 2;
      const gy = (g[i + w] - g[i - w]) / 2;
      steep.push(Math.hypot(gx, gy) / contrast);
    }
  }
  if (steep.length < EDGE_TOP) return NaN;
  const sorted = Float32Array.from(steep).sort();
  let sum = 0;
  for (let k = sorted.length - EDGE_TOP; k < sorted.length; k++) sum += sorted[k];
  return sum / EDGE_TOP;
}

async function encodeUpload(upload) {
  let blob;
  for (const [dim, quality] of UPLOAD_STEPS) {
    const own = dim < Math.max(upload.width, upload.height);
    const canvas = own ? drawScaled(upload, upload.width, upload.height, dim) : upload;
    blob = await toJpegBlob(canvas, quality); // re-encoding drops EXIF (GPS, camera data)
    if (own) releaseCanvas(canvas);
    if (blob.size <= UPLOAD_TARGET_BYTES) break;
  }
  return blob;
}

/** Everything we derive from one decoded image (ImageBitmap or <img>). */
export async function analyse(source, width, height) {
  const upload = drawScaled(source, width, height, UPLOAD_MAX_DIM);
  try {
    const thumb = drawScaled(upload, upload.width, upload.height, THUMB_MAX_DIM);
    const thumbBlob = await toJpegBlob(thumb, THUMB_QUALITY);
    releaseCanvas(thumb);
    const uploadBlob = await encodeUpload(upload);
    const lite = drawScaled(upload, upload.width, upload.height, LITE_MAX_DIM);
    const liteBlob = await toJpegBlob(lite, LITE_QUALITY);
    releaseCanvas(lite);
    return {
      width,
      height,
      thumbBlob,
      uploadBlob,
      liteBlob,
      hash: differenceHash(upload),
      colors: colorThumb(upload),
      sharpness: sharpness(upload),
    };
  } finally {
    releaseCanvas(upload);
  }
}

/** A larger JPEG for the final review, made from the original only when it's needed. */
export async function detailJpeg(source, width, height) {
  const canvas = drawScaled(source, width, height, DETAIL_MAX_DIM);
  try {
    return await toJpegBlob(canvas, DETAIL_QUALITY);
  } finally {
    releaseCanvas(canvas);
  }
}
