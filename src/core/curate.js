// Client-side orchestration of the curation pipeline. Pure JS (no DOM), shared with React Native.
//
// Why the client drives it: each step is a small request, so uploads never hit serverless body
// limits or timeouts, scoring batches run in parallel, and the UI gets real progress.

import { takeDistinct } from './similarity';
import { mapLimit } from './async';

const SCORE_BATCH = 30; // photos per /api/score request (~2–2.5 MB at 640px); fewer requests = less quota
const SCORE_CONCURRENCY = 5; // a 230-photo roll is ~8 batches; Flash-Lite free tier allows 15 requests/min
const MAX_POOL = 40; // candidates sent to /api/select

/** How many top-scored photos to show the selector: room to drop duplicates, capped for payload size. */
export const poolSizeFor = (count, total) => Math.min(total, Math.max(count * 3, count + 5), MAX_POOL);

/**
 * @param {object} args
 * @param {ReturnType<import('./api').createApiClient>} args.api
 * @param {{ hash?: string, colors?: number[], upload: { name?: string, mimeType: string, data: string } }[]} args.photos
 * @param {string} args.mood
 * @param {number} args.count
 * @param {(p: { stage: 'score'|'select', done: number, total: number, shortlist?: number[] }) => void} [args.onProgress]
 *   `shortlist` (select stage): indices of the top distinct candidates, for the progress visual.
 * @param {AbortSignal} [args.signal]
 */
export async function curate({ api, photos, mood, count, onProgress = () => {}, signal }) {
  const uploads = photos.map((p) => p.upload);

  // 1. Score everything, a few batches at a time.
  const batches = [];
  for (let start = 0; start < uploads.length; start += SCORE_BATCH) {
    batches.push({ start, photos: uploads.slice(start, start + SCORE_BATCH) });
  }
  let scored = 0;
  onProgress({ stage: 'score', done: 0, total: uploads.length });
  const batchResults = await mapLimit(batches, SCORE_CONCURRENCY, async ({ start, photos: batch }) => {
    const { scores } = await api.score({ photos: batch, startIndex: start, mood }, signal);
    scored += batch.length;
    onProgress({ stage: 'score', done: scored, total: uploads.length });
    return scores;
  });
  const scores = batchResults.flat().sort((a, b) => a.index - b.index);

  // 2 + 3 run in parallel. Selection picks a varied, duplicate-free set; captions only need the
  //    overall vibe, so they're written from the top distinct shots instead of waiting for it.
  //    Obvious near-duplicates (burst shots) are collapsed locally via perceptual hashes first.
  const ranked = [...scores].sort((a, b) => b.score - a.score);
  const distinct = (limit) => takeDistinct(ranked, limit, (s) => photos[s.index]);
  const pool = distinct(poolSizeFor(count, ranked.length));
  const captionSet = pool.slice(0, count);

  let finished = 0;
  const tick = (result) => {
    onProgress({ stage: 'select', done: ++finished, total: 2, shortlist });
    return result;
  };
  const shortlist = pool.slice(0, 9).map((s) => s.index);
  onProgress({ stage: 'select', done: 0, total: 2, shortlist });
  const captionsTask = api.captions({ photos: captionSet.map((s) => uploads[s.index]), mood }, signal).then(tick);
  const selectTask = api
    .select({ candidates: pool.map(({ index, score }) => ({ index, score, photo: uploads[index] })), count, mood }, signal)
    .then(tick);

  let [{ selectedIndices }, { captions, songs }] = await Promise.all([selectTask, captionsTask]);
  if (!selectedIndices?.length) selectedIndices = captionSet.map((s) => s.index);

  return { selectedIndices, scores, captions, songs };
}

/** Just step 3 again — fresh captions/songs for an existing selection. */
export async function recaption({ api, photos, selectedIndices, mood, signal }) {
  return api.captions({ photos: selectedIndices.map((i) => photos[i].upload), mood }, signal);
}
