// Pixel work shared by the photo worker (OffscreenCanvas) and the main-thread fallback.
// Everything runs on a small copy, never on the full-size image.

export const UPLOAD_MAX_DIM = 640;
export const UPLOAD_QUALITY = 0.78;
export const THUMB_MAX_DIM = 360;
export const THUMB_QUALITY = 0.72;

export function makeCanvas(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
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
  return ctx.getImageData(0, 0, w, h).data;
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
 * Sharpness of the photo's sharpest region: on a ~320px grey copy split 4×4, each tile's Laplacian
 * variance normalised by its own contrast; the 2nd-best tile is returned (robust to one noisy patch).
 * Comparable between frames of the same scene (bursts); only loosely comparable across scenes.
 */
export function sharpness(source) {
  const scale = Math.min(1, 320 / Math.max(source.width, source.height));
  const w = Math.max(16, Math.round(source.width * scale));
  const h = Math.max(16, Math.round(source.height * scale));
  const px = readPixels(source, 0, 0, source.width, source.height, w, h);
  const g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
  const G = 4;
  const tw = Math.floor(w / G);
  const th = Math.floor(h / G);
  const scores = [];
  for (let ty = 0; ty < G; ty++) {
    for (let tx = 0; tx < G; tx++) {
      let ls = 0, ls2 = 0, s = 0, s2 = 0, n = 0;
      for (let y = Math.max(1, ty * th); y < Math.min(h - 1, (ty + 1) * th); y++) {
        for (let x = Math.max(1, tx * tw); x < Math.min(w - 1, (tx + 1) * tw); x++) {
          const i = y * w + x;
          const v = g[i];
          const l = g[i - 1] + g[i + 1] + g[i - w] + g[i + w] - 4 * v;
          ls += l;
          ls2 += l * l;
          s += v;
          s2 += v * v;
          n++;
        }
      }
      if (!n) continue;
      const lapVar = ls2 / n - (ls / n) ** 2;
      const intVar = s2 / n - (s / n) ** 2;
      if (intVar > 25) scores.push(lapVar / intVar); // skip flat tiles (sky, walls)
    }
  }
  scores.sort((a, b) => b - a);
  return scores.length ? scores[Math.min(1, scores.length - 1)] : 0;
}

/** Everything we derive from one decoded image (ImageBitmap or <img>). */
export async function analyse(source, width, height) {
  const upload = drawScaled(source, width, height, UPLOAD_MAX_DIM);
  const thumbBlob = await toJpegBlob(drawScaled(upload, upload.width, upload.height, THUMB_MAX_DIM), THUMB_QUALITY);
  const uploadBlob = await toJpegBlob(upload, UPLOAD_QUALITY); // re-encoding drops EXIF (GPS, camera data)
  return {
    width,
    height,
    thumbBlob,
    uploadBlob,
    hash: differenceHash(upload),
    colors: colorThumb(upload),
    sharpness: sharpness(upload),
  };
}
