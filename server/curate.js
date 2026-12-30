// The three curation steps, each a single stateless Gemini call. The client orchestrates them
// (score batches in parallel → select → captions) so every HTTP request stays small and fast —
// well under Vercel's 4.5 MB body / function-duration limits.
import { GoogleGenAI, ApiError, ThinkingLevel, MediaResolution } from '@google/genai';
import { scoringPrompt, diversityPrompt, captionSongPrompt, reviewPrompt } from './prompts.js';
import { scoresSchema, selectionSchema, captionSongSchema, reviewSchema, REVIEW_ISSUES } from './schemas.js';

// Default: gemini-3.5-flash-lite. In benchmarks it curated ~10x faster than gemini-3.6-flash with
// comparable picks and captions, and its free tier allows 15 requests/min and 500/day (3.6 Flash:
// 5/min, 20/day — too few for one 200-photo curation). Override with GEMINI_MODEL.
// (gemini-3.5-flash itself is deprecated and auto-routes to gemini-3.6-flash.)
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const CAPTION_MODEL = process.env.GEMINI_CAPTION_MODEL || MODEL;
// Each model has its own daily quota; when the main one runs out, try this one.
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.6-flash';
const REQUEST_TIMEOUT_MS = 55_000; // fail loudly instead of hanging if Gemini stalls

// Benchmarked on gemini-3.6-flash: LOW media resolution + MINIMAL thinking scored ~7x faster than
// the defaults with near-identical rankings, and selection ran 2.5x faster than LOW thinking with
// the same picks (the client already collapses burst shots via perceptual hashes).
const FAST = { media: MediaResolution.MEDIA_RESOLUTION_LOW, thinking: ThinkingLevel.MINIMAL };
// The final pick sees at most ~40 candidates, so it can afford a closer look: at LOW resolution
// motion blur is invisible, and a blurry photo once made it to the cover slot.
const CLOSE_LOOK = { media: MediaResolution.MEDIA_RESOLUTION_MEDIUM, thinking: ThinkingLevel.LOW };
// Selection now runs at LOW: its job is variety and order. The detailed checks (faces, blur, clutter)
// moved to the review pass, which only looks at the photos about to be shown.
const SELECT = { media: MediaResolution.MEDIA_RESOLUTION_LOW, thinking: ThinkingLevel.LOW };
// Review: group shots need HIGH to see eyes; other photos with people are fine at MEDIUM.
const WEAK_OVERALL = 5; // review's "would a friend post this?" at or below this → swap it out
const REVIEW = {
  high: { media: MediaResolution.MEDIA_RESOLUTION_HIGH, thinking: ThinkingLevel.MINIMAL },
  medium: { media: MediaResolution.MEDIA_RESOLUTION_MEDIUM, thinking: ThinkingLevel.MINIMAL },
};

let client;
const getClient = () =>
  (client ??= new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { timeout: REQUEST_TIMEOUT_MS },
  }));

/** @typedef {{ name?: string, mimeType: string, data: string }} Photo  data = base64, no data: prefix */

const imagePart = (photo) => ({
  inlineData: { mimeType: photo.mimeType || 'image/jpeg', data: photo.data },
});

const RETRY_DELAYS_MS = [800, 2000, 4000];
const MAX_RATE_LIMIT_WAIT_MS = 30_000;

const isDailyQuota = (err) => err instanceof ApiError && err.status === 429 && /per ?day|PerDay/i.test(err.message);

/** Transient: Gemini overloaded (5xx) or a per-minute rate limit. A daily quota won't clear by retrying. */
const isTransient = (err) => err instanceof ApiError && (err.status >= 500 || (err.status === 429 && !isDailyQuota(err)));

/** Google's suggested wait for a rate limit ("retryDelay": "21s"), if present. */
function suggestedDelayMs(err) {
  const m = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(err?.message ?? '');
  return m ? Math.ceil(parseFloat(m[1]) * 1000) : null;
}

async function generateWithRetry(request, label) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getClient().models.generateContent(request);
    } catch (err) {
      if (isDailyQuota(err) && FALLBACK_MODEL && request.model !== FALLBACK_MODEL) {
        console.warn(`[gemini] ${label}: daily quota reached on ${request.model}, using ${FALLBACK_MODEL}`);
        return generateWithRetry({ ...request, model: FALLBACK_MODEL }, label);
      }
      if (!isTransient(err) || attempt >= RETRY_DELAYS_MS.length) throw err;
      const wait =
        err.status === 429
          ? Math.min(MAX_RATE_LIMIT_WAIT_MS, (suggestedDelayMs(err) ?? 10_000) + 250)
          : RETRY_DELAYS_MS[attempt];
      console.warn(`[gemini] ${label}: ${err.status}, retrying in ${(wait / 1000).toFixed(1)}s (${attempt + 1}/${RETRY_DELAYS_MS.length})`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}

/** One structured-output call: interleaved label/image parts + prompt → parsed JSON. */
async function ask(label, parts, prompt, schema, { media, thinking }, model = MODEL) {
  const started = Date.now();
  const response = await generateWithRetry(
    {
      model,
      contents: [{ role: 'user', parts: [...parts, { text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: schema,
        mediaResolution: media,
        thinkingConfig: { thinkingLevel: thinking },
      },
    },
    label
  );
  const usage = response.usageMetadata;
  console.log(
    `[gemini] ${label}: ${((Date.now() - started) / 1000).toFixed(1)}s, ` +
      `${usage?.promptTokenCount ?? '?'} in / ${usage?.candidatesTokenCount ?? '?'} out / ${usage?.thoughtsTokenCount ?? 0} thinking`
  );
  if (!response.text) {
    const reason = response.promptFeedback?.blockReason || response.candidates?.[0]?.finishReason;
    throw new Error(reason ? `Gemini returned no output (${reason}).` : 'Gemini returned no output.');
  }
  return JSON.parse(response.text);
}

/**
 * Score one batch. `startIndex` is the global index of photos[0], so labels stay global.
 * @returns {Promise<{index:number, score:number}[]>}
 */
export async function scoreBatch({ photos, startIndex = 0, mood = '', note = '' }) {
  const parts = photos.flatMap((photo, i) => [{ text: `[Image ${startIndex + i}]` }, imagePart(photo)]);
  const end = startIndex + photos.length;
  const raw = await ask(`score ${startIndex}–${end - 1}`, parts, scoringPrompt({ mood, note, batchStart: startIndex }), scoresSchema, FAST);

  const byIndex = new Map();
  for (const { index, score, people, scene } of raw) {
    if (Number.isInteger(index) && index >= startIndex && index < end && Number.isFinite(score)) {
      byIndex.set(index, {
        score: Math.max(0, Math.min(10, score)),
        people: Number.isInteger(people) ? Math.max(0, people) : null,
        scene: String(scene ?? '').slice(0, 120),
      });
    }
  }
  // Every photo gets a score, even if the model skipped one.
  return photos.map((_, i) => ({
    index: startIndex + i,
    score: byIndex.get(startIndex + i)?.score ?? 0,
    people: byIndex.get(startIndex + i)?.people ?? null,
    scene: byIndex.get(startIndex + i)?.scene ?? '',
  }));
}

/**
 * Pick a varied, duplicate-free set from pre-ranked candidates.
 * @param {{ candidates: { index:number, score:number, photo:Photo }[], count:number, mood?:string }} input
 * @returns {Promise<number[]>} original indices in carousel order
 */
const clockOf = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString().slice(11, 19) : null);

export async function selectDiverse({ candidates, count, mood = '', note = '', previous = [] }) {
  const parts = candidates.flatMap(({ index, score, photo, shot, takenAt, scene }) => [
    {
      text: `[original_index:${index} | score:${Number(score).toFixed(1)}${Number.isInteger(shot) ? ` | shot:${shot}` : ''}${
        clockOf(takenAt) ? ` | time:${clockOf(takenAt)}` : ''
      }${scene ? ` | scene: ${scene}` : ''}]`,
    },
    imagePart(photo),
  ]);
  const raw = await ask('select', parts, diversityPrompt({ mood, note, poolSize: candidates.length, targetCount: count, previous }), selectionSchema, SELECT);

  const valid = new Set(candidates.map((c) => c.index));
  const clean = (list) => [...new Set(list ?? [])].filter((i) => Number.isInteger(i) && valid.has(i));
  const seen = new Set();
  const moments = (raw?.moments ?? [])
    .map((group) => clean(group).filter((i) => !seen.has(i) && seen.add(i)))
    .filter((group) => group.length);
  return { selectedIndices: clean(raw?.picks).slice(0, count), moments };
}

/**
 * @returns {Promise<{ captions: {tone:string, text:string}[], songs: {title:string, artist:string, reason:string}[],
 *   draft: string }>}  draft = the user's own caption, completed and polished ('' if their note wasn't a caption)
 */
export async function writeCaptions({ photos, mood = '', note = '', scenes = [] }) {
  const parts = photos.flatMap((photo, pos) => [{ text: `[Selected Photo ${pos + 1}]` }, imagePart(photo)]);
  const { captions, songs, draft } = await ask(
    'captions',
    parts,
    captionSongPrompt({ mood, note, selectedCount: scenes.length || photos.length, scenes }),
    captionSongSchema,
    FAST,
    CAPTION_MODEL
  );
  return { captions, songs, draft: note ? draft || '' : '' };
}

/** Map SDK / parse errors to a message that's safe and useful to show the user. */
export function friendlyError(err) {
  if (err instanceof ApiError) {
    if (err.status === 400 && /api key/i.test(err.message)) {
      return 'The server’s Gemini API key is invalid. Check GEMINI_API_KEY.';
    }
    if (err.status === 401 || err.status === 403) return 'The Gemini API rejected the server’s key. Check GEMINI_API_KEY.';
    if (err.status === 404) return 'The configured Gemini model isn’t available. Check GEMINI_MODEL.';
    if (err.status === 429) {
      return /per ?day|PerDay/i.test(err.message)
        ? 'TopFrame has reached today’s AI limit. Please try again later.'
        : 'TopFrame is busy right now. Try again in a minute.';
    }
    if (err.status >= 500) return 'The AI is temporarily unavailable. Try again in a few seconds.';
    return `AI request failed (${err.status}). Try again.`;
  }
  if (err?.name === 'AbortError' || /timed? ?out/i.test(err?.message ?? '')) {
    return 'The AI took too long to respond. Try again.';
  }
  if (err instanceof SyntaxError) return 'The AI returned an unexpected response. Try again.';
  return 'Something went wrong. Try again.';
}

/**
 * Final review of photos about to be shown (larger copies). One batch at one resolution.
 * @param {{ items: { index:number, photo:Photo }[], detail?: 'high'|'medium' }} input
 * @returns {Promise<{ index:number, issues:string[] }[]>}
 */
export async function reviewPhotos({ items, detail = 'high' }) {
  const parts = items.flatMap(({ index, photo }) => [{ text: `[Photo | original_index:${index}]` }, imagePart(photo)]);
  const raw = await ask(`review ${items.length} (${detail})`, parts, reviewPrompt(), reviewSchema, REVIEW[detail] ?? REVIEW.high);
  const valid = new Set(items.map((i) => i.index));
  const allowed = new Set(REVIEW_ISSUES);
  const byIndex = new Map();
  for (const { index, issues, overall } of raw ?? []) {
    if (!valid.has(index)) continue;
    const list = [...new Set((issues ?? []).filter((x) => allowed.has(x)))];
    // The whole-photo judgement: a weak photo is swapped even when no single defect is named.
    if (Number.isFinite(overall) && overall <= WEAK_OVERALL) list.push('weak_overall');
    byIndex.set(index, { issues: list, overall: Number.isFinite(overall) ? overall : null });
  }
  // A photo the model skipped is treated as fine (never drop a pick on a missing answer).
  return items.map(({ index }) => ({ index, issues: byIndex.get(index)?.issues ?? [], overall: byIndex.get(index)?.overall ?? null }));
}
