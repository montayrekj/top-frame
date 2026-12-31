// HTTP layer. Plain JSON in/out, no cookies, CORS on — the same API serves the
// web/PWA client today and a React Native client later.
//
// Three stateless steps; the client orchestrates them (see src/core/curate.js):
//   POST /api/score     { mood, startIndex, photos[] }            → { scores: [{ index, score }] }
//   POST /api/select    { mood, count, candidates[{index,score,photo}] } → { selectedIndices }
//   POST /api/captions  { mood, photos[] }                         → { captions, songs }
// A photo is { name?, mimeType, data(base64) }.
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { scoreBatch, selectDiverse, writeCaptions, reviewPhotos, friendlyError } from './curate.js';

export const MAX_SELECT = 50; // matches the app (Instagram itself allows 20 per post)
const MAX_PHOTOS_PER_REQUEST = 120; // select may see ~100 small candidates for a 50-photo pick

const app = express();
app.use(cors());
app.use(express.json({ limit: '8mb' }));

// Privacy: photos are processed in memory and never written anywhere; make sure no browser or proxy
// caches what we send back either.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

class BadRequest extends Error {}

const isPhoto = (p) => p && typeof p.data === 'string' && p.data.length > 0;

function requirePhotos(photos, label = 'photos') {
  if (!Array.isArray(photos) || photos.length === 0) throw new BadRequest(`No ${label} sent.`);
  if (photos.length > MAX_PHOTOS_PER_REQUEST) {
    throw new BadRequest(`Send at most ${MAX_PHOTOS_PER_REQUEST} ${label} per request.`);
  }
  if (!photos.every(isPhoto)) throw new BadRequest(`One or more ${label} are missing image data.`);
}

const clampCount = (count) => Math.max(1, Math.min(parseInt(count, 10) || MAX_SELECT, MAX_SELECT));
const moodOf = (body) => String(body?.mood ?? '').slice(0, 200);
// The user's own words: a vibe, a story, or a caption they've started.
const noteOf = (body) => String(body?.note ?? '').slice(0, 600);

/** Wrap a handler with config checks and uniform error responses. */
// ---------- Access keys (e.g. family): unlimited curations ----------
// ACCESS_KEYS="key1,key2" in the server environment. Remove a key to revoke it everywhere.
const accessKeys = () =>
  (process.env.ACCESS_KEYS || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

export function isValidAccessKey(key) {
  const given = Buffer.from(String(key ?? '').trim());
  if (!given.length) return false;
  return accessKeys().some((k) => {
    const want = Buffer.from(k);
    return want.length === given.length && crypto.timingSafeEqual(want, given);
  });
}

app.post('/api/access', (req, res) => {
  res.json({ valid: isValidAccessKey(req.body?.key) });
});

const route = (handler) => async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'The server is missing its GEMINI_API_KEY.' });
  }
  try {
    res.json(await handler(req.body ?? {}));
  } catch (err) {
    if (err instanceof BadRequest) return res.status(400).json({ error: err.message });
    // Log the failure only — never request bodies (photos) or user text.
    console.error(`Error in ${req.path}: ${err?.status ?? ''} ${String(err?.message ?? err).slice(0, 300)}`);
    res.status(502).json({ error: friendlyError(err) });
  }
};

app.post(
  '/api/score',
  route(async (body) => {
    requirePhotos(body.photos);
    const startIndex = Math.max(0, parseInt(body.startIndex, 10) || 0);
    return { scores: await scoreBatch({ photos: body.photos, startIndex, mood: moodOf(body), note: noteOf(body) }) };
  })
);

app.post(
  '/api/review',
  route(async (body) => {
    const { items } = body;
    requirePhotos(items?.map?.((i) => i?.photo), 'photos');
    if (!items.every((i) => Number.isInteger(i.index))) throw new BadRequest('Each photo needs an index.');
    // Alternate frames of the same moment, for the best-frame comparison (at most 2 per photo).
    for (const it of items) {
      it.alternates = Array.isArray(it.alternates)
        ? it.alternates.filter((a) => Number.isInteger(a?.index) && isPhoto(a?.photo)).slice(0, 2)
        : [];
    }
    const detail = body.detail === 'medium' ? 'medium' : 'high';
    return { reviews: await reviewPhotos({ items, detail }) };
  })
);

app.post(
  '/api/select',
  route(async (body) => {
    const { candidates } = body;
    requirePhotos(candidates?.map?.((c) => c?.photo), 'candidates');
    if (!candidates.every((c) => Number.isInteger(c.index))) throw new BadRequest('Each candidate needs an index.');
    // A re-roll sends the previous selection so the new mix can differ from it.
    const previous = Array.isArray(body.previous)
      ? body.previous.filter((i) => Number.isInteger(i)).slice(0, MAX_PHOTOS_PER_REQUEST)
      : [];
    return selectDiverse({
      candidates: candidates.map(({ index, score, photo, shot, takenAt, scene }) => ({
        index,
        score,
        photo,
        scene: typeof scene === 'string' ? scene.slice(0, 120) : undefined,
        shot: Number.isInteger(shot) ? shot : undefined,
        takenAt: Number.isFinite(takenAt) ? takenAt : undefined,
      })),
      count: clampCount(body.count),
      mood: moodOf(body),
      note: noteOf(body),
      previous,
      // Optional: why the user is re-rolling ("more candids", "no eating shots").
      reason: String(body.reason ?? '').slice(0, 300),
    });
  })
);

app.post(
  '/api/captions',
  route(async (body) => {
    requirePhotos(body.photos);
    // What each photo in the carousel shows, in order (from scoring): captions describe the real set.
    const scenes = Array.isArray(body.scenes) ? body.scenes.slice(0, 60).map((s) => String(s ?? '').slice(0, 120)) : [];
    return writeCaptions({ photos: body.photos, mood: moodOf(body), note: noteOf(body), scenes });
  })
);

app.use((err, req, res, next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'That batch was too large to upload. Try fewer photos.' });
  }
  next(err);
});

export default app;
