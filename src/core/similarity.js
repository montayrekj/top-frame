// Near-duplicate detection on 64-bit difference hashes (dHash), stored as 16-char hex strings.
// Pure JS with no BigInt, so it runs anywhere React Native does.

const POPCOUNT = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

/** Number of differing bits between two hex hashes (0 = identical, 64 = opposite). */
export function hammingDistance(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let d = 0;
  for (let i = 0; i < a.length; i++) d += POPCOUNT[parseInt(a[i], 16) ^ parseInt(b[i], 16)];
  return d;
}

/** Mean absolute difference of two 8×8 RGB colour thumbnails (0 = identical, 255 = opposite). */
export function colorDistance(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

/**
 * Near-duplicate test on photo signatures { hash, colors }.
 * Calibrated on real burst sequences: same-burst frames vs different photos of similar scenes
 * (colour < 18, or colour < 26 with a close outline) — conservative, so distinct shots aren't merged.
 */
export function isNearDuplicate(a, b) {
  if (!a || !b) return false;
  const color = colorDistance(a.colors, b.colors);
  if (color < 18) return true;
  return color < 26 && hammingDistance(a.hash, b.hash) < 28;
}

/**
 * Looser than isNearDuplicate: probably the same scene or moment, reframed (e.g. two shots of the
 * same candle from different distances). Used only to PREFER other photos when topping up a pick,
 * never to remove anything, so a false match costs nothing.
 */
export function isSameScene(a, b) {
  if (!a || !b) return false;
  const color = colorDistance(a.colors, b.colors);
  if (color < 24) return true;
  return color < 34 && hammingDistance(a.hash, b.hash) < 36;
}

/**
 * Walk `ranked` (best first) and keep up to `limit` items, skipping any that are a
 * near-duplicate of one already kept. Items without a signature are always kept.
 */
export function takeDistinct(ranked, limit, signatureOf) {
  const kept = [];
  for (const item of ranked) {
    if (kept.length >= limit) break;
    const sig = signatureOf(item);
    if (sig && kept.some((k) => isNearDuplicate(sig, signatureOf(k)))) continue;
    kept.push(item);
  }
  return kept;
}

/**
 * Flags photos that look like a repeat of an EARLIER photo (burst shots, tiny reframes).
 * The first photo of each look-alike group is not flagged. Returns a Set of indices.
 */
export function findRepeats(signatures) {
  const repeats = new Set();
  for (let i = 1; i < signatures.length; i++) {
    for (let j = 0; j < i; j++) {
      if (isNearDuplicate(signatures[i], signatures[j])) {
        repeats.add(i);
        break;
      }
    }
  }
  return repeats;
}
