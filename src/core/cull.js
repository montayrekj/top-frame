// Local culling before any AI call (free, on-device). Pure JS, shared with React Native.
//
// 1. Near-duplicates: group look-alike photos (burst shots, tiny reframes); each group sends only its
//    SHARPEST frame to the AI. Sharpness is reliable here because frames in a group show the same scene.
// 2. Blur: sharpness is edge steepness (see imageOps), which stays high for bokeh / portrait-mode shots
//    with a crisp subject. A photo is set aside only when it is blurry in absolute terms AND clearly
//    softer than the rest of THIS roll; the user can include it again. Nothing is dropped silently.
//    Photos with too few edges to judge (sharpness NaN: fog, plain sky) are never set aside.

import { isNearDuplicate } from './similarity';

const MIN_ROLL_FOR_BLUR = 5; // too few photos to judge "relatively blurry"
const BLUR_ABSOLUTE = 0.33; // crisp edges score ≈ 0.43–0.60; out-of-focus ≈ 0.20–0.32
const BLUR_RELATIVE = 0.7; // …and below 70% of the roll's median (a whole soft roll isn't culled)
const BLUR_MAX_SHARE = 0.25; // …and never more than a quarter of the roll (rounded up)
const sharpOf = (p) => (Number.isFinite(p?.sharpness) ? p.sharpness : -1);

/**
 * @param {{ hash?: string, colors?: number[], sharpness?: number }[]} photos
 * @param {{ includeBlurry?: boolean, prefer?: Iterable<number> }} [options]
 *   prefer — indices the user chose to represent their look-alike group (beats "sharpest"), and
 *   never set aside as blurry
 * @returns {{ send: number[], similar: number[], blurry: number[], groupOf: number[], groups: number[][] }}
 *   send — indices to send to the AI (one per look-alike group, minus set-aside blurry ones)
 *   similar — indices skipped because a sharper look-alike represents them
 *   blurry — indices set aside as clearly blurry (empty when includeBlurry)
 *   groupOf — for each photo, the index of its group's representative
 *   groups — each look-alike group's indices, representative first, then roll order
 */
export function cullRoll(photos, { includeBlurry = false, prefer = [] } = {}) {
  const preferred = new Set(prefer);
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

  const reps = members.map((group) => {
    const pool = group.some((i) => preferred.has(i)) ? group.filter((i) => preferred.has(i)) : group;
    return pool.reduce((best, i) => (sharpOf(photos[i]) > sharpOf(photos[best]) ? i : best), pool[0]);
  });
  members.forEach((group, g) => group.forEach((i) => (groupOf[i] = reps[g])));
  const similar = members.flatMap((group, g) => group.filter((i) => i !== reps[g]));

  let blurry = [];
  if (!includeBlurry && reps.length >= MIN_ROLL_FOR_BLUR) {
    const judged = reps.filter((i) => Number.isFinite(photos[i].sharpness) && !preferred.has(i));
    if (judged.length >= MIN_ROLL_FOR_BLUR) {
      const sorted = judged.map((i) => photos[i].sharpness).sort((a, b) => a - b);
      const median = sorted[sorted.length >> 1];
      const cutoff = Math.min(BLUR_ABSOLUTE, median * BLUR_RELATIVE);
      const maxCount = Math.ceil(reps.length * BLUR_MAX_SHARE);
      blurry = judged
        .filter((i) => photos[i].sharpness < cutoff)
        .sort((a, b) => photos[a].sharpness - photos[b].sharpness)
        .slice(0, maxCount);
    }
  }
  const blurrySet = new Set(blurry);
  const groups = members.map((group, g) => [reps[g], ...group.filter((i) => i !== reps[g])]);
  return { send: reps.filter((i) => !blurrySet.has(i)), similar, blurry, groupOf, groups };
}
