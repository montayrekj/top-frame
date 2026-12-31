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
// The final check (faces, awkward moments, "would a friend post this?") is where a stronger model
// pays off: it only sees the photos about to be shown. If it's rate-limited, out of quota or
// unavailable, that batch goes straight to MODEL instead of waiting.
// Tested on a real roll: gemini-3.8-flash was slower (~11 s vs ~4.5 s), 2.5x the cost and no more
// consistent than Flash-Lite at this check, so the default stays on MODEL. Override to experiment.
const REVIEW_MODEL = process.env.GEMINI_REVIEW_MODEL || MODEL;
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
// Deciding from the model's own one-line note (measured on a labelled real roll): Flash-Lite's
// notes describe faces and blockers accurately and consistently, while its yes/no answers are noisy
// and ignore the written exceptions (prayer, laughter, speeches, guests at a ceremony). So the note
// decides, and a yes/no answer counts on its own only when the photo is also rated weak.
const PERSON = String.raw`(?:man|woman|person|someone|boy|girl|guest)`;
const SEEN_FROM_BACK = /\b(seen from (?:the )?(?:back|behind)|from (?:the )?(?:back|behind)|back to (?:the )?camera|'s back)\b/i;
const BLOCKER = new RegExp(
  String.raw`(?:back of (?:a |the |his |her |${PERSON}'?s )?(?:head|shoulder)|${PERSON}'?s (?:back|head|shoulder)|out[- ]of[- ]focus (?:head|shoulder|back|person))` +
    String.raw`[^.;|]{0,40}?\b(?:left|right|foreground|edge|side|covering|blocking)\b` +
    String.raw`|\b(?:covering|blocking)\b[^.;|]{0,30}\b(?:frame|view|side|foreground|right|left)\b`,
  'i'
);
const CEREMONY_CROWD = /\b(guests?|congregation|attendees|crowd)\b/i;
const BENIGN_MOUTH = /\b(laugh\w*|smil\w*|sing\w*|microphone|mic|speech|toast\w*|reading|pray\w*)\b/i;
// The ACT at the mouth (not food or drinks merely on the table): always a flag.
const MOUTH_CAUGHT = /\b(mid[- ]?(?:word|sentence|bite|chew|sip)|chewing|mouth (?:is )?full|mouth puffed|food (?:in|at) (?:his |her |their )?mouth|eating|drinking (?:from|a|the)|(?:glass|cup|fork|spoon) (?:at|to|in) (?:his |her |their )?(?:mouth|lips))\b/i;
// Vague phrasing: a flag unless the photo is about laughing, singing, a speech or a toast.
const MOUTH_VAGUE = /\b(talking|speaking|mouth (?:wide |slightly )?open)\b/i;
const EYES = /\b(eyes? (?:are |is )?(?:\w+ )?(?:closed|shut|half[- ]?(?:closed|shut))|squint\w* shut|mid[- ]?blink|blink\w*)\b/i;
const CUT_FACE = /\b(head|face)\b[^.;|]{0,25}\b(cut|cropped)\b/i;

// A speech, reading, blessing, prayer or song: talking is the moment, not a mistake.
const ACTIVITY = /\b(sing\w*|microphone|mic|speech|toast\w*|reading|paper|papers|script|lectern|podium|speaking into|bless\w*|pray\w*|perform\w*|karaoke)\b/i;
const EATING_ACT = /\b(chew\w*|mid[- ]?bite|eating|mouth (?:is )?full|food (?:in|at) (?:his |her |their )?mouth|drinking|(?:glass|cup|fork|spoon) (?:at|to|in) (?:his |her |their )?(?:mouth|lips))\b/i;
const MID_WORD = /\b(mid[- ]?(?:word|sentence))\b/i; // explicit: the unflattering moment
const TALKING = /\b(talking|speaking|mouth (?:wide |slightly )?open)\b/i; // vague
const HAPPY = /\b(laugh\w*|smil\w*|grin\w*|sing\w*)\b/i;
// A head in front is a real blocker; a shoulder or arm at the edge only if it covers a lot.
const HEAD_IN_FRONT = /\b(back of (?:[\w']+\s){0,2}head|heads? (?:in|on) the (?:left|right|foreground)|head covering)\b/i;
const COVERS_A_LOT =
  /\b(head|back|shoulder|person|someone|man|woman)\b[^;|]{0,40}\b(covering|blocking)\b|\b(covering|blocking)\b[^;|]{0,30}\b(third|half|most|large|big|much)\b|\b(large|big)\b[^;|]{0,25}\b(back|shoulder|arm|person)\b/i;
const SIDE_HEAD = /\b(left|right|foreground)\b[^;|:]{0,20}:\s*back of (?:the )?head|back of (?:the )?head[^;|]{0,20}\b(left|right|foreground)\b/i;

/**
 * Per person: eating or drinking always counts. "Mid-word" counts unless the photo is a reading,
 * speech, blessing or song. Vague "talking" also gives way to laughter around them (party chatter).
 */
function caughtMouth(mouths, all) {
  const parts = mouths.split(/[;|]/);
  const laughingOthers = parts.filter((p) => /\blaugh\w*/i.test(p)).length;
  return parts.some((part) => {
    if (EATING_ACT.test(part)) return true;
    if (HAPPY.test(part)) return false;
    if (ACTIVITY.test(all)) return false;
    if (MID_WORD.test(part)) return true;
    return TALKING.test(part) && laughingOthers < 2;
  });
}

function judge(entry) {
  // The three descriptions (eyes, mouths, foreground); older single-note answers still work.
  const eyes = String(entry.eyes ?? entry.note ?? '');
  const mouths = String(entry.mouths ?? entry.note ?? '');
  const foreground = String(entry.foreground ?? entry.note ?? '');
  const all = [eyes, mouths, foreground].join(' | ');
  const overall = Number.isFinite(entry.overall) ? entry.overall : null;
  const weak = overall !== null && overall <= 6;
  const issues = [];
  // A person seen only as the back of a head, while others' faces are visible, is in front of them.
  const eyeParts = eyes.split(/[;|]/);
  const backOfHead = eyeParts.some((p) => /\bback of (?:the |her |his )?head\b/i.test(p));
  const facesSeen = eyeParts.filter((p) => /\b(open|looking|closed|lowered|smiling|shut|down)\b/i.test(p) && !/\bback of\b/i.test(p)).length;
  if (
    !CEREMONY_CROWD.test(all) &&
    (HEAD_IN_FRONT.test(foreground) || COVERS_A_LOT.test(foreground) || SIDE_HEAD.test(eyes) || (backOfHead && facesSeen >= 1))
  ) {
    issues.push('obstructed');
  }
  // Mouth and eyes come from the descriptions only (measured: the yes/no answers added false alarms
  // and no catches the descriptions missed).
  if (caughtMouth(mouths, all)) issues.push('awkward_mouth');
  if (EYES.test(eyes) && !/\b(pray\w*|laugh\w*)\b/i.test(all)) issues.push('eyes_closed');
  if (entry.awkward_face === true) issues.push('awkward_expression');
  if (entry.cluttered === true && overall !== null && overall <= 5) issues.push('messy_scene');
  // Cut off: only when the description says a head or face is cut (measured: on its own the yes/no
  // answer flagged hand-and-candle close-ups).
  if (CUT_FACE.test(all)) issues.push('cut_off');
  if (entry.blurry === true) issues.push('blurry');
  if (overall !== null && overall <= WEAK_OVERALL) issues.push('weak_overall');
  return issues;
}

const WEAK_OVERALL = 4; // measured: ritual shots from behind sit at 5; bad photos at 5 carry a specific flag // review's "would a friend post this?" at or below this → swap it out
const REVIEW = {
  // Low temperature: the check is a set of yes/no questions, so repeatable answers matter more
  // than variety (overridable for experiments).
  high: { media: MediaResolution.MEDIA_RESOLUTION_HIGH, thinking: ThinkingLevel.MINIMAL, temperature: Number(process.env.GEMINI_REVIEW_TEMPERATURE ?? 0.2) },
  medium: { media: MediaResolution.MEDIA_RESOLUTION_MEDIUM, thinking: ThinkingLevel.MINIMAL, temperature: Number(process.env.GEMINI_REVIEW_TEMPERATURE ?? 0.2) },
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

async function generateWithRetry(request, label, quickFallback) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getClient().models.generateContent(request);
    } catch (err) {
      // A step with a cheaper stand-in doesn't wait out limits: it switches at once.
      const unavailable =
        err instanceof ApiError &&
        (err.status === 429 || err.status === 404 || err.status >= 500 || (err.status === 400 && /not supported/i.test(err.message)));
      if (quickFallback && request.model !== quickFallback && unavailable) {
        console.warn(`[gemini] ${label}: ${err.status} on ${request.model}, using ${quickFallback}`);
        return generateWithRetry({ ...request, model: quickFallback }, label);
      }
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
async function ask(label, parts, prompt, schema, { media, thinking, temperature }, model = MODEL, quickFallback) {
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
        ...(Number.isFinite(temperature) ? { temperature } : {}),
      },
    },
    label,
    quickFallback
  );
  const usage = response.usageMetadata;
  console.log(
    `[gemini] ${label} (${response.modelVersion ?? model}): ${((Date.now() - started) / 1000).toFixed(1)}s, ` +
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

export async function selectDiverse({ candidates, count, mood = '', note = '', previous = [], reason = '' }) {
  const parts = candidates.flatMap(({ index, score, photo, shot, takenAt, scene }) => [
    {
      text: `[original_index:${index} | score:${Number(score).toFixed(1)}${Number.isInteger(shot) ? ` | shot:${shot}` : ''}${
        clockOf(takenAt) ? ` | time:${clockOf(takenAt)}` : ''
      }${scene ? ` | scene: ${scene}` : ''}]`,
    },
    imagePart(photo),
  ]);
  const raw = await ask('select', parts, diversityPrompt({ mood, note, poolSize: candidates.length, targetCount: count, previous, reason }), selectionSchema, SELECT);

  const valid = new Set(candidates.map((c) => c.index));
  const clean = (list) => [...new Set(list ?? [])].filter((i) => Number.isInteger(i) && valid.has(i));
  const seen = new Set();
  const moments = (raw?.moments ?? [])
    .map((group) => clean(group).filter((i) => !seen.has(i) && seen.add(i)))
    .filter((group) => group.length);
  // picks are {index, reason} (the reason makes the model justify each slot); older shape: ints
  const pickIndices = (raw?.picks ?? []).map((p) => (typeof p === 'object' && p ? p.index : p));
  return { selectedIndices: clean(pickIndices).slice(0, count), moments };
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
export async function reviewPhotos({ items, detail = 'high', model = REVIEW_MODEL, retried = false }) {
  // Alternate frames are judged as photos in their own right; the best frame is chosen here, by
  // fewest problems then highest rating (measured: one judgement per photo is far more reliable
  // than asking the model to compare and judge at once).
  if (items.some((i) => i.alternates?.length)) {
    const flat = items.flatMap((i) => [{ index: i.index, photo: i.photo }, ...(i.alternates ?? [])]);
    const verdicts = new Map((await reviewPhotos({ items: flat, detail, model })).map((v) => [v.index, v]));
    const rank = (v) => [v.issues.length, -(v.overall ?? 0)];
    return items.map((i) => {
      const own = verdicts.get(i.index) ?? { index: i.index, issues: [], overall: null };
      let best = own;
      for (const a of i.alternates ?? []) {
        const v = verdicts.get(a.index);
        if (!v) continue;
        const [ai, ao] = rank(v);
        const [bi, bo] = rank(best);
        // switch only for a clearly better frame: fewer problems, or as clean and rated 2+ higher
        if (ai < bi || (ai === bi && ao <= bo - 2)) best = v;
      }
      return { ...best, index: i.index, best: best.index };
    });
  }
  // Positional labels (Photo 1..n), mapped back here: with arbitrary ids the model sometimes put an
  // answer under the wrong photo (measured).
  const parts = items.flatMap(({ photo }, k) => [{ text: `[Photo ${k + 1}]` }, imagePart(photo)]);
  // Non-Lite Flash models reject MINIMAL thinking; Flash-Lite is fastest and most consistent at it.
  const base = REVIEW[detail] ?? REVIEW.high;
  const settings = /lite/i.test(model) ? base : { ...base, thinking: ThinkingLevel.LOW };
  const schema = { ...reviewSchema, minItems: items.length, maxItems: items.length };
  let raw = await ask(`review ${items.length} (${detail})`, parts, reviewPrompt(), schema, settings, model, MODEL);
  const seen = new Set();
  raw = (raw ?? [])
    .map((r) => ({ ...r, index: items[(r?.photo ?? 0) - 1]?.index }))
    .filter((r) => Number.isInteger(r.index) && !seen.has(r.index) && seen.add(r.index));
  // Never wave a photo through because the model skipped it: ask again for the missing ones.
  const answered = new Set((raw ?? []).map((r) => r?.index));
  const missing = items.filter((i) => !answered.has(i.index));
  if (missing.length && missing.length < items.length && !retried) {
    const again = await reviewPhotos({ items: missing, detail, model, retried: true }).catch(() => []);
    raw = [...(raw ?? []), ...again.map((r) => ({ ...r, fromRetry: true }))];
  }
  const valid = new Set(items.map((i) => i.index));
  const allowed = new Set(REVIEW_ISSUES);
  const byIndex = new Map();
  for (const entry of raw ?? []) {
    if (entry.fromRetry) {
      byIndex.set(entry.index, entry); // already judged by the nested call
      continue;
    }
    const { index, overall } = entry;
    if (!valid.has(index)) continue;
    const list = judge(entry).filter((code) => allowed.has(code) || code === 'weak_overall');
    byIndex.set(index, {
      best: index,
      issues: [...new Set(list)],
      overall: Number.isFinite(overall) ? overall : null,
      borderline: entry.borderline === true,
      note: [entry.eyes, entry.mouths, entry.foreground].filter(Boolean).join(' | ').slice(0, 300) || String(entry.note ?? '').slice(0, 200),
    });
  }
  // A photo the model skipped is treated as fine (never drop a pick on a missing answer).
  // `issues` and `overall` describe `best` (the photo itself unless an alternate frame is better).
  return items.map(({ index }) => ({
    index,
    best: byIndex.get(index)?.best ?? index,
    issues: byIndex.get(index)?.issues ?? [],
    overall: byIndex.get(index)?.overall ?? null,
    borderline: byIndex.get(index)?.borderline ?? false,
    note: byIndex.get(index)?.note ?? '',
  }));
}
