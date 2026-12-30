// Client-side orchestration of the curation pipeline. Pure JS (no DOM), shared with React Native.
//
// Why the client drives it: each step is a small request, so uploads never hit serverless body
// limits or timeouts, scoring batches run in parallel, and the UI gets real progress.
// Cost: look-alikes and clearly blurry photos are culled on-device first (see cull.js), so the AI
// only scores one sharp frame per moment.

import { takeDistinct } from './similarity';
import { mapLimit } from './async';
import { cullRoll } from './cull';

const SCORE_BATCH = 30; // photos per /api/score request (~2–2.5 MB at 640px); fewer requests = less quota
const SCORE_CONCURRENCY = 5; // a 230-photo roll is ~8 batches; Flash-Lite free tier allows 15 requests/min
const MAX_POOL = 40; // candidates sent to /api/select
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
export const poolSizeFor = (count, total) => Math.min(total, Math.max(count * 3, count + 5), MAX_POOL);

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
export async function curate({ api, photos, mood, note = '', count, includeBlurry = false, onProgress = () => {}, signal }) {
  const uploads = photos.map((p) => p.upload);

  // 0. Free, on-device: one sharp frame per look-alike group; clearly blurry ones set aside.
  const { send, similar, blurry } = cullRoll(photos, { includeBlurry });

  // 1. Score what's left, a few batches at a time. The server labels photos by position in the
  //    batch list, so we map those positions back to roll indices.
  const batches = [];
  for (let start = 0; start < send.length; ) {
    const indices = fitRequest(send.slice(start, start + SCORE_BATCH), (i) => uploads[i]);
    batches.push({ start, indices });
    start += indices.length;
  }
  let scored = 0;
  onProgress({ stage: 'score', done: 0, total: send.length });
  const batchResults = await mapLimit(batches, SCORE_CONCURRENCY, async ({ start, indices }) => {
    const { scores } = await api.score(
      { photos: indices.map((i) => uploads[i]), startIndex: start, mood, note },
      signal
    );
    scored += indices.length;
    onProgress({ stage: 'score', done: scored, total: send.length });
    return scores.map((s) => ({ index: send[s.index], score: s.score }));
  });
  const scores = batchResults.flat().sort((a, b) => a.index - b.index);

  // 2 + 3 run in parallel. Selection picks a varied, duplicate-free set; captions only need the
  //    overall vibe, so they're written from the top distinct shots instead of waiting for it.
  const ranked = [...scores].sort((a, b) => b.score - a.score);
  const pool = fitRequest(
    takeDistinct(ranked, poolSizeFor(count, ranked.length), (s) => photos[s.index]),
    (s) => uploads[s.index]
  );
  const captionSet = pool.slice(0, count);
  const shortlist = pool.slice(0, 9).map((s) => s.index);

  let finished = 0;
  const tick = (result) => {
    onProgress({ stage: 'select', done: ++finished, total: 2, shortlist });
    return result;
  };
  onProgress({ stage: 'select', done: 0, total: 2, shortlist });
  const captionsTask = api
    .captions({ photos: captionSet.map((s) => uploads[s.index]), mood, note }, signal)
    .then(tick);
  const selectTask = api
    .select(
      { candidates: pool.map(({ index, score }) => ({ index, score, photo: uploads[index] })), count, mood, note },
      signal
    )
    .then(tick);

  let [{ selectedIndices }, { captions, songs, draft }] = await Promise.all([selectTask, captionsTask]);
  if (!selectedIndices?.length) selectedIndices = captionSet.map((s) => s.index);

  return { selectedIndices, scores, captions, songs, draft: draft || '', culled: { similar, blurry } };
}

/** Just step 3 again — fresh captions/songs for an existing selection. */
export async function recaption({ api, photos, selectedIndices, mood, note = '', signal }) {
  const fit = fitRequest(selectedIndices, (i) => photos[i].upload);
  return api.captions({ photos: fit.map((i) => photos[i].upload), mood, note }, signal);
}
