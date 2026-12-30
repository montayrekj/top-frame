import { useEffect, useRef, useState } from 'react';
import Sheet from './Sheet';
import { PATIENCE_LINES, STATUS_WORDS } from '../core/config';

const STOPS = [
  { id: 'score', label: 'Score' },
  { id: 'select', label: 'Pick' },
  { id: 'write', label: 'Write' },
  { id: 'review', label: 'Check' },
];

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Re-renders every `ms` while `active`, returning a tick counter. */
function useTicker(ms, active) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active || reduceMotion()) return;
    const t = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms, active]);
  return tick;
}

function useRotatingWord(stage, active) {
  const words = STATUS_WORDS[stage] ?? STATUS_WORDS.score;
  const tick = useTicker(2600, active);
  const [offset] = useState(() => Math.floor(Math.random() * 8));
  return words[(tick + offset) % words.length];
}

function useElapsedSeconds(active) {
  const started = useRef(0);
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!active) return;
    started.current = Date.now();
    setSecs(0);
    const t = setInterval(() => setSecs(Math.floor((Date.now() - started.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [active]);
  return secs;
}

/** Crop marks from the TopFrame logo, framing whatever the AI is looking at. */
function CropMarks() {
  return (
    <svg className="vf-marks" viewBox="0 0 100 125" preserveAspectRatio="none" aria-hidden="true">
      <path d="M4 22V4h18M78 4h18v18M96 103v18H78M22 121H4v-18" />
    </svg>
  );
}

/** Scoring: flip through the user's own photos, one "look" at a time. */
function Viewfinder({ photos, progress, active }) {
  const tick = useTicker(520, active);
  const total = photos.length || 1;
  const base = progress?.done ?? 0;
  const photo = photos[(base + tick) % total];
  return (
    <div className="vf">
      {photo && <img key={photo.id} src={photo.thumb || photo.uri} alt="" className="vf-photo" />}
      <CropMarks key={`m-${tick}`} />
    </div>
  );
}

/** Picking: the real shortlist (top distinct candidates), ringed in gold one by one. */
function Shortlist({ photos, indices, active }) {
  const tick = useTicker(380, active);
  const shown = indices.map((i) => photos[i]).filter(Boolean);
  const lit = reduceMotion() ? shown.length : tick % (shown.length + 4);
  return (
    <div className={`vf vf-mosaic n${Math.min(shown.length, 9)}`}>
      {shown.map((p, i) => (
        <span key={p.id} className={`vf-cell ${i < lit ? 'lit' : ''}`} style={{ backgroundImage: `url(${p.thumb || p.uri})` }} />
      ))}
    </div>
  );
}

/** The roll gliding past underneath. */
function Filmstrip({ photos }) {
  const strip = photos.slice(0, 14);
  if (strip.length < 4) return null;
  return (
    <div className="filmstrip" aria-hidden="true">
      <div className="filmstrip-track" style={{ '--n': strip.length }}>
        {[...strip, ...strip].map((p, i) => (
          <img key={`${p.id}-${i}`} src={p.thumb || p.uri} alt="" />
        ))}
      </div>
    </div>
  );
}

export default function ProgressSheet({ progress, photos, onCancel }) {
  const open = progress !== null;
  const stage = progress?.stage ?? 'score';
  const word = useRotatingWord(stage, open);
  const secs = useElapsedSeconds(open);
  const pct = Math.round((progress?.fraction ?? 0) * 100);
  const shortlist = progress?.shortlist ?? [];

  // "Pick" and "Write" run in parallel; Write lights up once one of them has finished.
  const reviewing = stage === 'review';
  const reached = {
    score: true,
    select: stage === 'select' || reviewing,
    write: (stage === 'select' && progress?.done >= 1) || reviewing,
    review: reviewing,
  };

  const detail = reviewing
    ? `Double-checking your picks up close${progress?.total ? ` · ${Math.min(progress.done, progress.total)} of ${progress.total}` : ''}`
    : stage === 'score'
      ? progress?.done
        ? `Scored ${progress.done} of ${progress.total} photos`
        : `Looking at ${progress?.total ?? photos.length} photos`
      : progress?.done >= 1
        ? 'Almost there'
        : `Choosing from your top ${progress?.poolSize || shortlist.length || 'shots'} and writing captions`;

  const patience = [...PATIENCE_LINES].reverse().find(([after]) => secs >= after)?.[1];

  return (
    <Sheet open={open} onClose={onCancel} labelledBy="progress-title" className="progress-sheet">
      <h2 id="progress-title" className="visually-hidden">
        Curating your photos
      </h2>

      <div className="edit-bay">
        {(stage === 'select' || reviewing) && shortlist.length > 0 ? (
          <Shortlist photos={photos} indices={shortlist} active={open} />
        ) : (
          <Viewfinder photos={photos} progress={progress} active={open} />
        )}
        <Filmstrip photos={photos} />
      </div>

      <p className="status-word" aria-hidden="true">
        <span key={word}>{word}…</span>
      </p>
      <div
        className="progress-track progress-track-live"
        role="progressbar"
        aria-label="Curation progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="progress-fill" style={{ transform: `scaleX(${Math.max(0.03, pct / 100)})` }} />
      </div>
      <p className="progress-detail" aria-live="polite">
        {detail}
        {patience && <span className="patience"> · {patience}</span>}
      </p>
      <ol className="stops" aria-hidden="true">
        {STOPS.map((s) => (
          <li key={s.id} className={reached[s.id] ? 'on' : ''}>
            {s.label}
          </li>
        ))}
      </ol>
      <button className="btn btn-quiet btn-block" onClick={onCancel}>
        Cancel
      </button>
    </Sheet>
  );
}
