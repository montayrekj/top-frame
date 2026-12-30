// Local culling before any AI call (free, on-device). Pure JS, shared with React Native.
//
// 1. Near-duplicates: group look-alike photos (burst shots, tiny reframes); each group sends only its
//    SHARPEST frame to the AI. Sharpness is reliable here because frames in a group show the same scene.
// 2. Blur: across different scenes the sharpness number is only loosely comparable (silhouettes, skies
//    and soft portraits read low), so only the clearly blurry tail of THIS roll is set aside, and the
//    user can include it again. Nothing is dropped silently.

import { isNearDuplicate } from './similarity';

const MIN_ROLL_FOR_BLUR = 8; // too few photos to judge "relatively blurry"
const BLUR_RELATIVE = 0.35; // below 35% of the roll's median sharpness…
const BLUR_MAX_SHARE = 0.15; // …and never more than the bottom 15% of the roll

/**
 * @param {{ hash?: string, colors?: number[], sharpness?: number }[]} photos
 * @param {{ includeBlurry?: boolean }} [options]
 * @returns {{ send: number[], similar: number[], blurry: number[], groupOf: number[] }}
 *   send — indices to send to the AI (one per look-alike group, minus set-aside blurry ones)
 *   similar — indices skipped because a sharper look-alike represents them
 *   blurry — indices set aside as clearly blurry (empty when includeBlurry)
 *   groupOf — for each photo, the index of its group's representative
 */
export function cullRoll(photos, { includeBlurry = false } = {}) {
  const leaders = []; // first photo of each group (compared against, so groups don't chain)
  const members = []; // members[g] = indices in group g
  const groupOf = new Array(photos.length);

  photos.forEach((p, i) => {
    const g = leaders.findIndex((l) => isNearDuplicate(p, photos[l]));
    if (g === -1) {
      leaders.push(i);
      members.push([i]);
    } else {
      members[g].push(i);
    }
  });

  const reps = members.map((group) =>
    group.reduce((best, i) => ((photos[i].sharpness ?? 0) > (photos[best].sharpness ?? 0) ? i : best), group[0])
  );
  members.forEach((group, g) => group.forEach((i) => (groupOf[i] = reps[g])));
  const similar = members.flatMap((group, g) => group.filter((i) => i !== reps[g]));

  let blurry = [];
  if (!includeBlurry && reps.length >= MIN_ROLL_FOR_BLUR) {
    const values = reps.map((i) => photos[i].sharpness).filter((v) => Number.isFinite(v));
    if (values.length === reps.length) {
      const sorted = [...values].sort((a, b) => a - b);
      const median = sorted[sorted.length >> 1];
      const maxCount = Math.floor(reps.length * BLUR_MAX_SHARE);
      blurry = reps
        .filter((i) => photos[i].sharpness < median * BLUR_RELATIVE)
        .sort((a, b) => photos[a].sharpness - photos[b].sharpness)
        .slice(0, maxCount);
    }
  }
  const blurrySet = new Set(blurry);
  return { send: reps.filter((i) => !blurrySet.has(i)), similar, blurry, groupOf };
}
