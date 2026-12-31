# TopFrame

An Instagram post curator that uses AI vision to pick the best photos from your uploads, then generates captions and song recommendations. Ships as an installable **PWA** today; a React Native app is planned.

## What it does

1. Add photos from your camera roll
2. Pick a vibe (or describe one) and how many to post
3. AI scores every shot, drops near-duplicates and picks a varied carousel in posting order
4. Get three caption options (heartfelt / witty / poetic) and five song picks, then share straight to Instagram

The first 3 curations are free (counted on the device); after that TopFrame Pro ($9.99/month, up to 4,000 photos a month across any number of curations) is required. The Pro sheet is UI only for now: billing isn't built, so the upgrade button is disabled and says sign-up opens soon.

## Tech stack

- **Frontend** — React + Vite, installable PWA (`vite-plugin-pwa`)
- **Backend** — Node.js + Express (deployed to Vercel as a function via `api/index.js`)
- **AI** — Google Gemini Flash (`@google/genai`) with structured JSON output

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Add your Gemini API key** (get one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey))
   ```bash
   cp .env.example .env
   # edit .env and set GEMINI_API_KEY
   ```
   The model defaults to `gemini-3.5-flash-lite` (fastest in benchmarks; free tier 15 requests/min, 500/day) and falls back to `gemini-3.6-flash` when Lite's daily quota runs out. Override with `GEMINI_MODEL` / `GEMINI_FALLBACK_MODEL`; `GEMINI_CAPTION_MODEL` overrides captions only.

   > **Enable billing on the Gemini key before real use.** A curation makes about 1 request per 30 photos plus 2 (a 230-photo roll ≈ 10), and free-tier quotas are per project, shared by every user.

3. **Run**
   ```bash
   npm run dev
   ```
   Starts the API (port 3001) and Vite (port 5173): the landing page is at `/`, the curation app at `/curate/`. Vite also listens on your LAN, so you can open it on your phone at `http://<your-computer-ip>:5173`.

## Private access links (family)

Set `ACCESS_KEYS` (comma-separated) in `.env` and in Vercel's environment variables, then share `https://<your-domain>/?key=<key>` (opens the landing page) or `https://<your-domain>/curate/?key=<key>` (straight into the app). Generate a key with `npm run key`. Opening the link unlocks unlimited curations on that device; the key is removed from the address bar, and nothing in the UI mentions keys. The app re-checks the key with the server on every launch, so deleting a key from `ACCESS_KEYS` (and redeploying) revokes it everywhere.

## Installing on a phone

The service worker only registers in a production build served over HTTPS (or `localhost`), so test installs against a deployed URL:

The installed app opens straight to `/curate/` (the landing page stays at `/`). Old `/app/` links redirect there, keeping any `?key=`.

- **iPhone (Safari)** — Share → *Add to Home Screen*
- **Android (Chrome)** — menu → *Install app*

`npm run build && npm run preview` lets you check the production PWA locally.

## Project structure

The code is split so the future React Native app can reuse everything except the UI components:

```
server/              API — plain JSON, CORS on, no cookies (works for web and native clients)
  app.js             Express routes + validation
  curate.js          the three Gemini steps: score a batch, select a set, write captions
  prompts.js         prompt text
  schemas.js         JSON schemas for Gemini structured output
src/core/            platform-agnostic logic — no DOM; import as-is from React Native
  useCurator.js      all app state and actions (progress, cancel, new captions)
  curate.js          client-side pipeline: parallel scoring batches → select + captions in parallel
  similarity.js      perceptual-hash near-duplicate detection
  useTrial.js        free-trial counter
  api.js             fetch-based API client
  config.js          constants, vibes, status words, pricing
  useStoredState.js  persisted state over the storage adapter
src/platform/        platform adapters: *.web.js now, *.native.js later
  photos             resize, fingerprint and encode picked images (canvas on web)
  storage            key-value storage (localStorage on web; AsyncStorage on native)
  share              share sheet / save photos
  clipboard, env
src/components/      web UI (React DOM) — gets rewritten with RN primitives
src/landing/         marketing landing page (static HTML in /index.html + CSS + scroll script); web-only
src/tokens.css       design tokens shared by the app and the landing page
curate/index.html    the curation app's HTML entry (served at /curate/)
app/index.html       redirect from the old /app/ path
public/examples/     sample photos for the app's welcome screen (Unsplash License, see CREDITS.md)
public/landing/      sample camera roll + carousel for the landing page (same license, credited in CREDITS.md)
```

Vite resolves `src/platform/foo` to `foo.web.js`; React Native's Metro bundler resolves the same import to `foo.native.js`. Rule of thumb: if it touches `window`, `document`, `localStorage`, `navigator` or the DOM, it belongs in `platform/` or `components/`, never `core/`.

### API

The client runs the pipeline (`src/core/curate.js`) as small, stateless requests, so no request hits serverless size or time limits and the UI can show real progress. A photo is `{ name?, mimeType, data(base64) }`.

1. **On the device (free):** look-alikes collapse to their sharpest frame; clearly blurry photos are set aside.
2. **Score** (`/api/score`, parallel batches of ~30, 640px, low resolution): a 1–10 score per photo, including how people look (eyes, mouths, clutter), plus a people count.
3. **Select** (`/api/select`, one request, 2× the count up to 100 candidates; 384px when needed): the AI groups the shortlist into *moments*, then picks at most one per moment. The device enforces that (and merges back-to-back frames that look alike), topping up to the exact count from unused moments, then from the most different-looking second angles.
4. **Captions** (`/api/captions`, after the pick, in parallel with review): written from the actual carousel — every pick's scene description (from scoring) in order, plus the first 4 images — so they only mention what's in the photos.
5. **Review** (`/api/review`, only the photos about to be shown, 960px copies made from the originals on demand, ≤ 8 images per request, Flash-Lite at low temperature): for each photo the model first *describes* each main person's eyes and mouth and what's in the foreground, then answers yes/no questions and rates "would a friend post this?". The server decides from the descriptions with written rules (a head in front, mid-word/chewing/drinking, eyes shut — with exceptions for prayer, laughter, speeches and readings, guests at a ceremony), because the descriptions proved far more consistent than the yes/no answers. Each pick is compared with up to one alternate frame (its burst sibling or a same-moment shot); the app picks the frame with the fewest problems. Better-frame swaps, borderline picks (rated ≤ 7) and stand-ins all need a second independent clean look, so the "luckiest" frame can't slip through. Measured on a labelled 213-photo event roll: v1 caught 3 of 11 bad photos with 13% false alarms; the current check catches ~9–10 of 11 with ~6–11%.

Re-roll re-runs only steps 3 and 5 (new photos only), with an optional reason: toggles that relax the check ("Closed eyes are fine", "Eating & drinking are fine") and chips/free text passed to the selector. Swap and Remove on a result are free (no AI). "Select photos" replaces or removes several picks at once: each slot gets the best unused shot (new moment first), only the newcomers get the final check, and every other pick stays in place. Photos the user swapped away, replaced or removed never come back.

| Endpoint | Body | Response |
|---|---|---|
| `POST /api/score` | `{ mood, note, startIndex, photos[] }` | `{ scores: [{ index, score, people, scene }] }` |
| `POST /api/select` | `{ mood, note, count, previous?, candidates: [{ index, score, photo, shot?, takenAt? }] }` (≤ 120) | `{ selectedIndices, moments: number[][] }` |
| `POST /api/review` | `{ detail: 'high'\|'medium', items: [{ index, photo }] }` | `{ reviews: [{ index, issues[], overall }] }` |
| `POST /api/captions` | `{ mood, photos[] }` | `{ captions: [{ tone, text }], songs: [{ title, artist, reason }] }` |

Errors come back as `{ error }` with a user-readable message.

## Notes

- Accepts JPEG, PNG, WebP, AVIF, GIF and HEIC; HEIC is converted on the device (lazy-loaded `heic-to`, ~3 MB, only when the browser can't decode it)
- Photo reading/analysis runs in Web Workers (OffscreenCanvas) with a main-thread fallback
- Before any AI call, near-duplicates collapse to their sharpest frame and clearly blurry photos are set aside on the device (`src/core/cull.js`), so the AI only scores one frame per moment
- The AI sees a 640px copy of each photo (Gemini runs at low media resolution, so that's all it reads); originals stay on the device for display and sharing
- Capture time (EXIF) and the camera frame number from the file name are read on the device and sent only as `shot`/`time` hints for grouping moments
- Theme follows the system setting; the toggle overrides it and is remembered
- Regenerate the app icons from `public/favicon.svg` with `npm run icons`
- Product and design context for future design work: `PRODUCT.md`, `DESIGN.md`, `.impeccable/surfaces/`
- The landing page's founder quote is a draft: rewrite it in your own words before launch (`index.html`, "Founder note")
