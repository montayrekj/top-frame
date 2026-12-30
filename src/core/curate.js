// Client-side orchestration of the curation pipeline. Pure JS (no DOM), shared with React Native.
//
// Why the client drives it: each step is a small request, so uploads never hit serverless body
// limits or timeouts, scoring batches run in parallel, and the UI gets real progress.
// Cost: look-alikes and clearly blurry photos are culled on-device first (see cull.js), so the AI
// only scores one sharp frame per moment.

import { takeDistinct, isSameScene, colorDistance } from './similarity';
import { mapLimit } from './async';
import { cullRoll } from './cull';

const SCORE_BATCH = 30; // photos per /api/score request (~2–2.5 MB at 640px); fewer requests = less quota
const SCORE_CONCURRENCY = 5; // a 230-photo roll is ~8 batches; Flash-Lite free tier allows 15 requests/min
const MAX_POOL = 40; // candidates sent to /api/select; big picks get ~2× their count (more moments)…
const MAX_POOL_BIG = 100; // …up to this (384px copies keep it under the upload limit)
const CAPTION_PHOTOS = 4; // captions read every pick's scene description, plus a few images for the look
// Final review: group shots (3+ people) get the high-detail look; photos without people are skipped.
const REVIEW_GROUP = 3;
const REVIEW_BATCH = 8; // photos per /api/review request (also packed by size): small = fast in parallel
const REVIEW_CONCURRENCY = 6;
const PREP_CONCURRENCY = 2; // large copies decode the originals: keep memory low on phones
// Vercel rejects request bodies over 4.5 MB (before our server sees them). Detailed camera photos can
// be 150 KB+ each even at 640px, so every request is packed by size, not just by photo count.
const MAX_REQUEST_CHARS = 3_600_000;
const sizeOf = (upload) => (upload?.data?.length || 0) + 256; // base64 + JSON/name overhead

/** Longest prefix of `items` whose uploads fit in one request (always at least one item). */
function fitRequest(items, uploadOf) {
  let total = 0;
  let n = 0;
  for (const item of items) {
    total += sizeOf(uploadOf(item));
    if (n > 0 && total > MAX_REQUEST_CHARS) break;
    n++;
  }
  return items.slice(0, n);
}

/** How many top-scored photos to show the selector: room to drop duplicates, capped for payload size. */
export const poolSizeFor = (count, total) =>
  Math.min(total, Math.max(count * 3, count + 5), Math.max(MAX_POOL, Math.min(MAX_POOL_BIG, count * 2)));

/**
 * The selection request (one AI call) + a top-up to exactly `count`. Shared by curate and reroll.
 * Top-up: if the selector returned fewer, add the best remaining candidates, preferring ones that
 * don't look like the same scene as anything already picked.
 */
async function pickFromPool({ api, photos, pool, count, mood, note, previous, signal }) {
  const sceneOf = (i) => pool.find((p) => p.index === i)?.scene;
  const uploads = photos.map((p) => p.upload);
  // One request carries every candidate: 640px copies when they fit, otherwise the 384px copies.
  const fullFit = fitRequest(pool, (s) => uploads[s.index]);
  const useLite = fullFit.length < pool.length && photos.every((p) => p.uploadLite);
  const uploadFor = (i) => (useLite ? photos[i].uploadLite : uploads[i]);
  const sent = useLite ? fitRequest(pool, (s) => uploadFor(s.index)) : fullFit;

  const { selectedIndices, moments = [] } = await api.select(
    {
      candidates: sent.map(({ index, score }) => ({
        index,
        score,
        photo: uploadFor(index),
        scene: sceneOf?.(index) || undefined,
        shot: photos[index].shot ?? undefined,
        takenAt: photos[index].takenAt ?? undefined,
      })),
      count,
      mood,
      note,
      previous,
    },
    signal
  );
  const momentOf = mergeBackToBack(photos, sent, momentMap(moments));
  const momentCount = new Set(sent.map(({ index }) => momentKey(momentOf, index))).size;
  return { selectedIndices: enforceMoments({ photos, sent, picks: selectedIndices ?? [], count, momentOf }), momentOf, momentCount };
}

/** index → moment id, from the selector's groups (a photo in no group is its own moment). */
function momentMap(moments) {
  const map = {};
  moments.forEach((group, m) => group.forEach((i) => (map[i] = m)));
  return map;
}
const momentKey = (momentOf, i) => (i in momentOf ? `m${momentOf[i]}` : `p${i}`);

/**
 * Safety net for the selector's grouping: back-to-back frames (≤ 2 apart, or ≤ 20 s apart when the
 * capture time is known) that also look alike are one moment, even if the AI split them.
 * Measured on a real 213-photo event roll: such pairs were repeats; a different shot one frame
 * apart differed clearly in colour.
 */
const BACK_TO_BACK_FRAMES = 2;
const BACK_TO_BACK_MS = 20_000;
const BACK_TO_BACK_COLOR = 48;
function mergeBackToBack(photos, sent, momentOf) {
  const map = { ...momentOf };
  let next = Math.max(-1, ...Object.values(map)) + 1;
  const ids = sent.map((s) => s.index);
  for (const i of ids) if (!(i in map)) map[i] = next++;
  const close = (a, b) => {
    const A = photos[a], B = photos[b];
    const byTime = Number.isFinite(A.takenAt) && Number.isFinite(B.takenAt) && Math.abs(A.takenAt - B.takenAt) <= BACK_TO_BACK_MS;
    const byFrame = Number.isInteger(A.shot) && Number.isInteger(B.shot) && Math.abs(A.shot - B.shot) <= BACK_TO_BACK_FRAMES;
    return (byTime || byFrame) && colorDistance(A.colors, B.colors) < BACK_TO_BACK_COLOR;
  };
  for (let x = 0; x < ids.length; x++) {
    for (let y = x + 1; y < ids.length; y++) {
      const a = ids[x], b = ids[y];
      if (map[a] !== map[b] && close(a, b)) {
        const from = map[b], to = map[a];
        for (const k of Object.keys(map)) if (map[k] === from) map[k] = to;
      }
    }
  }
  return map;
}

/**
 * Hold the set to a fair share per moment: at most ⌈count ÷ moments⌉ (1 when there are enough
 * moments). Extra shots of a moment are dropped and the set is topped up to `count` from moments
 * not yet used, best score first; only then is the share relaxed.
 */
function enforceMoments({ photos, sent, picks, count, momentOf }) {
  const moments = new Set(sent.map(({ index }) => momentKey(momentOf, index)));
  let share = Math.max(1, Math.ceil(count / Math.max(1, moments.size)));
  const used = new Map();
  const out = [];
  const take = (i) => {
    const k = momentKey(momentOf, i);
    if (out.includes(i) || (used.get(k) ?? 0) >= share) return false;
    used.set(k, (used.get(k) ?? 0) + 1);
    out.push(i);
    return true;
  };
  // How different `i` looks from what's already picked in its own moment (bigger = a new angle).
  const novelty = (i) => {
    const mates = out.filter((p) => momentKey(momentOf, p) === momentKey(momentOf, i));
    return mates.length ? Math.min(...mates.map((p) => colorDistance(photos[i].colors, photos[p].colors))) : Infinity;
  };
  // The selector's picks, within the share.
  for (const i of new Set(picks)) if (out.length < count) take(i);
  // Top up: unused moments first (best score), then second shots that look most different.
  for (const { index } of sent) {
    if (out.length >= count) break;
    if (!used.has(momentKey(momentOf, index)) && !out.some((p) => isSameScene(photos[index], photos[p]))) take(index);
  }
  while (out.length < count) {
    const rest = sent.map((s) => s.index).filter((i) => !out.includes(i));
    if (!rest.length) break;
    const ranked = rest.sort((a, b) => novelty(b) - novelty(a));
    const before = out.length;
    for (const i of ranked) if (out.length < count) take(i);
    if (out.length === before) {
      if (share >= count) break;
      share++;
    }
  }
  return out;
}

/**
 * Close-look review of `indices` (only those not already in `verdicts`). Photos with no people skip
 * the AI (nothing to blink); a photo whose large copy can't be made is treated as fine.
 * Mutates and returns `verdicts`: index → issues[] ([] = fine).
 */
async function reviewIndices({ api, photos, indices, peopleOf, detailOf, verdicts, signal, onReviewed }) {
  const todo = indices.filter((i) => !(i in verdicts));
  for (const i of todo) if (peopleOf(i) === 0) verdicts[i] = [];
  const need = todo.filter((i) => !(i in verdicts));
  if (!need.length) return verdicts;

  const prepared = await mapLimit(need, PREP_CONCURRENCY, async (i) => {
    try {
      return { index: i, photo: await detailOf(photos[i]) };
    } catch {
      verdicts[i] = [];
      return null;
    }
  });
  const items = prepared.filter(Boolean);
  const groups = { high: items.filter((it) => (peopleOf(it.index) ?? REVIEW_GROUP) >= REVIEW_GROUP), medium: [] };
  groups.medium = items.filter((it) => !groups.high.includes(it));
  const requests = [];
  for (const [detail, list] of Object.entries(groups)) {
    for (let start = 0; start < list.length; ) {
      const chunk = fitRequest(list.slice(start, start + REVIEW_BATCH), (it) => it.photo);
      requests.push({ detail, chunk });
      start += chunk.length;
    }
  }
  await mapLimit(requests, REVIEW_CONCURRENCY, async ({ detail, chunk }) => {
    try {
      const { reviews } = await api.review({ items: chunk, detail }, signal);
      for (const { index, issues } of reviews) verdicts[index] = issues ?? [];
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      for (const it of chunk) verdicts[it.index] ??= []; // review is a bonus: never fail the curation
    }
    onReviewed?.(chunk.length, chunk.map((it) => ({ index: it.index, issues: verdicts[it.index] ?? [] })));
  });
  return verdicts;
}

/**
 * Review the picks; replace flagged ones in place with clean candidates from the pool (one round).
 * A flagged pick stays only when no clean replacement exists.
 */
async function reviewAndReplace({ api, photos, pool, picks, momentOf = {}, verdicts = {}, detailOf, signal, onProgress }) {
  const peopleOf = (i) => pool.find((p) => p.index === i)?.people ?? null;
  let reviewed = 0;
  const total = picks.length;
  const report = (n, latest = []) =>
    onProgress?.({ stage: 'review', done: (reviewed += n), total: Math.max(total, reviewed), shortlist: picks.slice(0, 9), latest });
  onProgress?.({ stage: 'review', done: 0, total, shortlist: picks.slice(0, 9) });

  await reviewIndices({ api, photos, indices: picks, peopleOf, detailOf, verdicts, signal, onReviewed: report });
  const flagged = picks.filter((i) => verdicts[i]?.length);
  if (!flagged.length) return { selectedIndices: picks, verdicts, replaced: [] };

  // Candidates: best remaining shortlist photos that don't repeat a scene already kept.
  const kept = picks.filter((i) => !flagged.includes(i));
  const keptMoments = new Set(kept.map((k) => momentKey(momentOf, k)));
  const candidates = pool
    .filter(({ index }) => !picks.includes(index) && !(verdicts[index]?.length))
    .filter(({ index }) => !kept.some((k) => isSameScene(photos[index], photos[k])))
    // prefer a different moment; a flagged pick's own moment-mates are fine stand-ins for it
    .sort((a, b) => Number(keptMoments.has(momentKey(momentOf, a.index))) - Number(keptMoments.has(momentKey(momentOf, b.index))))
    .slice(0, flagged.length * 2)
    .map((p) => p.index);
  await reviewIndices({ api, photos, indices: candidates, peopleOf, detailOf, verdicts, signal, onReviewed: report });

  const clean = candidates.filter((i) => !verdicts[i]?.length);
  const next = [...picks];
  const replaced = [];
  for (const bad of flagged) {
    const slot = next.indexOf(bad);
    const others = next.filter((k) => k !== bad);
    const fits = (c) => !next.includes(c) && !others.some((k) => isSameScene(photos[c], photos[k]));
    // a stand-in from a moment not in the set, or from the flagged photo's own moment (same share)
    // Then, rather than keep a closed-eye or awkward shot: a clean second angle of the moment with
    // the fewest picks, most different-looking first.
    const picksIn = (c) => others.filter((k) => momentKey(momentOf, k) === momentKey(momentOf, c)).length;
    const angle = (c) => Math.min(Infinity, ...others.filter((k) => momentKey(momentOf, k) === momentKey(momentOf, c)).map((k) => colorDistance(photos[c].colors, photos[k].colors)));
    const sub =
      clean.find((c) => fits(c) && !others.some((k) => momentKey(momentOf, k) === momentKey(momentOf, c))) ??
      clean.find((c) => fits(c) && momentKey(momentOf, c) === momentKey(momentOf, bad)) ??
      clean.filter(fits).sort((a, b) => picksIn(a) - picksIn(b) || angle(b) - angle(a))[0];
    if (sub === undefined) continue;
    next[slot] = sub;
    replaced.push({ from: bad, to: sub, issues: verdicts[bad] });
  }
  return { selectedIndices: next, verdicts, replaced };
}

/**
 * @param {object} args
 * @param {ReturnType<import('./api').createApiClient>} args.api
 * @param {{ hash?: string, colors?: number[], sharpness?: number, upload: { name?: string, mimeType: string, data: string } }[]} args.photos
 * @param {string} args.mood   preset vibe (may be empty)
 * @param {string} [args.note] the user's own words: a vibe, a story, or a caption they've started
 * @param {number} args.count
 * @param {boolean} [args.includeBlurry] send photos the local check set aside as blurry
 * @param {(p: { stage: 'score'|'select', done: number, total: number, shortlist?: number[] }) => void} [args.onProgress]
 *   `shortlist` (select stage): indices of the top distinct candidates, for the progress visual.
 * @param {AbortSignal} [args.signal]
 * @returns {Promise<{ selectedIndices: number[], scores: {index:number, score:number}[], captions: object[],
 *   songs: object[], draft: string, culled: { similar: number[], blurry: number[] } }>}
 */
export async function curate({ api, photos, mood, note = '', count, includeBlurry = false, prefer = [], detailOf, onProgress = () => {}, signal }) {
  const uploads = photos.map((p) => p.upload);

  // 0. Free, on-device: one sharp frame per look-alike group; clearly blurry ones set aside.
  const { send, similar, blurry } = cullRoll(photos, { includeBlurry, prefer });

  // 1. Score what's left, a few batches at a time. The server labels photos by position in the
  //    batch list, so we map those positions back to roll indices.
  const batches = [];
  // Even batches (121 photos → 5 × ~25, not 4 × 30 + 1), still capped by size.
  const perBatch = Math.ceil(send.length / Math.max(1, Math.ceil(send.length / SCORE_BATCH)));
  for (let start = 0; start < send.length; ) {
    const indices = fitRequest(send.slice(start, start + perBatch), (i) => uploads[i]);
    batches.push({ start, indices });
    start += indices.length;
  }
  let scored = 0;
  // Running lists for the live waiting screen, sent with EVERY progress update (React batches
  // updates, so a list sent only once could be dropped before it's drawn).
  const live = { scored: [], checked: [] };
  onProgress({ stage: 'score', done: 0, total: send.length, scored: live.scored });
  const batchResults = await mapLimit(batches, SCORE_CONCURRENCY, async ({ start, indices }) => {
    const { scores } = await api.score(
      { photos: indices.map((i) => uploads[i]), startIndex: start, mood, note },
      signal
    );
    scored += indices.length;
    const results = scores.map((s) => ({ index: send[s.index], score: s.score, people: s.people ?? null, scene: s.scene || '' }));
    live.scored = [...live.scored, ...results];
    onProgress({ stage: 'score', done: scored, total: send.length, scored: live.scored });
    return results;
  });
  const scores = batchResults.flat().sort((a, b) => a.index - b.index);

  // 2. Selection: one request over the shortlist.
  const ranked = [...scores].sort((a, b) => b.score - a.score);
  const pool = takeDistinct(ranked, poolSizeFor(count, ranked.length), (s) => photos[s.index]);
  const shortlist = pool.slice(0, 9).map((s) => s.index);
  const flags = { picked: false, written: false };
  const report = (stage, extra = {}) =>
    onProgress({
      stage,
      ...flags,
      count,
      shortlist,
      poolSize: pool.length,
      done: 0,
      total: 1,
      scored: live.scored,
      checked: live.checked,
      ...extra,
    });
  report('select');

  // Start the large copies for the likely picks while the selector thinks (device work, no tokens).
  // Two at a time, best first: each one decodes a full-size original (~100 MB on a 24 MP photo).
  if (detailOf) {
    const likely = pool.filter((p) => p.people !== 0).slice(0, count + 4);
    mapLimit(likely, PREP_CONCURRENCY, (p) => detailOf(photos[p.index]).catch(() => {})).catch(() => {});
  }
  const { selectedIndices: chosen, momentOf, momentCount } = await pickFromPool({ api, photos, pool, count, mood, note, signal });
  flags.picked = true;
  flags.picks = chosen;

  // 3 + 4 in parallel: captions are written from the ACTUAL picks (their scene descriptions, in
  // order, plus a few images), while the final review checks those picks up close.
  const sceneOf = (i) => pool.find((p) => p.index === i)?.scene || '';
  const reviewing = { done: 0, total: chosen.length };
  const captionsTask = writeFor({ api, photos, picks: chosen, sceneOf, mood, note, signal }).then((r) => {
    flags.written = true;
    report(detailOf && api.review ? 'review' : 'select', reviewing);
    return r;
  });
  let selectedIndices = chosen;
  let review = { verdicts: {}, replaced: [] };
  if (detailOf && api.review) {
    const r = await reviewAndReplace({
      api,
      photos,
      pool,
      picks: chosen,
      momentOf,
      detailOf,
      signal,
      onProgress: (p) => {
        Object.assign(reviewing, { done: p.done, total: p.total });
        if (p.latest?.length) live.checked = [...live.checked, ...p.latest];
        report('review', { ...reviewing, shortlist: p.shortlist });
      },
    });
    selectedIndices = r.selectedIndices;
    review = { verdicts: r.verdicts, replaced: r.replaced };
  }
  const { captions, songs, draft } = await captionsTask;

  return {
    review,
    momentOf, // the selector's moment groups: re-rolls and swaps keep to one per moment
    momentCount, // distinct moments the selector saw (fewer than the count → some appear twice)
    selectedIndices,
    scores,
    captions,
    songs,
    draft: draft || '',
    culled: { similar, blurry },
    pool: pool.map(({ index, score, people, scene }) => ({ index, score, people, scene })), // kept for re-roll and swaps
  };
}

/**
 * Re-roll: a different mix from the same shortlist. One selection request; no re-scoring, and the
 * captions are kept.
 */
export async function reroll({ api, photos, results, count, mood, note = '', detailOf, signal }) {
  const pool = results.pool?.length ? results.pool : results.scores.slice().sort((a, b) => b.score - a.score);
  const { selectedIndices, momentOf, momentCount } = await pickFromPool({ api, photos, pool, count, mood, note, previous: results.selectedIndices, signal });
  if (!detailOf || !api.review) return { selectedIndices, momentOf, momentCount, review: results.review };
  // Earlier verdicts are reused, so only photos new to this mix are reviewed.
  const verdicts = { ...(results.review?.verdicts ?? {}) };
  const r = await reviewAndReplace({ api, photos, pool, picks: selectedIndices, momentOf, verdicts, detailOf, signal });
  return { selectedIndices: r.selectedIndices, momentOf, momentCount, review: { verdicts: r.verdicts, replaced: r.replaced } };
}

/**
 * Quick swap (free, no AI): replace one pick with the best remaining shortlist photo that hasn't
 * been flagged and doesn't repeat a scene already in the set.
 * @returns {number[] | null} the new selection, or null when there's nothing left to swap in
 */
export function swapPick({ photos, results, index }) {
  const picks = results.selectedIndices;
  const verdicts = results.review?.verdicts ?? {};
  const others = picks.filter((i) => i !== index);
  const momentOf = results.momentOf ?? {};
  const pool = results.pool?.length ? results.pool : [...results.scores].sort((a, b) => b.score - a.score);
  const fresh = pool.filter(({ index: c }) => !picks.includes(c) && !(verdicts[c]?.length));
  const newMoment = (c) => !others.some((k) => momentKey(momentOf, k) === momentKey(momentOf, c));
  const noLookalike = (c) => !others.some((k) => isSameScene(photos[c], photos[k]));
  const pick =
    fresh.find(({ index: c }) => verdicts[c] && newMoment(c) && noLookalike(c)) ??
    fresh.find(({ index: c }) => newMoment(c) && noLookalike(c)) ??
    fresh.find(({ index: c }) => noLookalike(c)) ??
    fresh[0];
  if (!pick) return null;
  return picks.map((i) => (i === index ? pick.index : i));
}

/** Captions for a set of picks: every pick's scene description in order, plus the first few images. */
function writeFor({ api, photos, picks, sceneOf, mood, note, signal }) {
  const fit = fitRequest(picks.slice(0, CAPTION_PHOTOS), (i) => photos[i].upload);
  const scenes = picks.map((i) => sceneOf(i)).filter(Boolean);
  return api.captions({ photos: fit.map((i) => photos[i].upload), scenes: scenes.length === picks.length ? scenes : [], mood, note }, signal);
}

/** Just the caption step again — fresh captions/songs for an existing selection. */
export async function recaption({ api, photos, selectedIndices, scores = [], mood, note = '', signal }) {
  const sceneOf = (i) => scores.find((s) => s.index === i)?.scene || '';
  return writeFor({ api, photos, picks: selectedIndices, sceneOf, mood, note, signal });
}
