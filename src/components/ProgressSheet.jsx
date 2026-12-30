import { useEffect, useRef, useState } from 'react';
import Sheet from './Sheet';
import { IconCheck } from './Icons';
import { PATIENCE_LINES, STATUS_WORDS } from '../core/config';

const STEPS = [
  { id: 'score', label: 'Score' },
  { id: 'pick', label: 'Pick' },
  { id: 'write', label: 'Write' },
  { id: 'check', label: 'Check' },
];

/**
 * Where each step stands. Pick runs first; then Write (captions from the actual picks) runs in
 * parallel with Check, so both can be working at once. Fill is 0–1 for steps with a real count;
 * `working` steps without one (a single request) creep slowly until they return.
 * @returns {{ id, label, state: 'done'|'current'|'working'|'todo', fill: number }[]}
 */
function stepStates(progress) {
  const stage = progress?.stage ?? 'score';
  const ratio = progress?.total ? Math.min(1, (progress.done ?? 0) / progress.total) : 0;
  return STEPS.map((step) => {
    if (step.id === 'score') {
      return stage === 'score' ? { ...step, state: 'current', fill: ratio } : { ...step, state: 'done', fill: 1 };
    }
    if (step.id === 'check') {
      return stage === 'review' ? { ...step, state: 'current', fill: ratio } : { ...step, state: 'todo', fill: 0 };
    }
    if (stage === 'score') return { ...step, state: 'todo', fill: 0 };
    if (step.id === 'pick') {
      return progress?.picked ? { ...step, state: 'done', fill: 1 } : { ...step, state: 'working', fill: 0 };
    }
    // write: starts once the picks are in
    if (progress?.written) return { ...step, state: 'done', fill: 1 };
    return progress?.picked ? { ...step, state: 'working', fill: 0 } : { ...step, state: 'todo', fill: 0 };
  });
}

/** Four segments that fill as the work happens, labelled underneath: the bar IS the steps. */
function Steps({ progress, pct }) {
  const steps = stepStates(progress);
  const active = steps.filter((s) => s.state === 'current' || s.state === 'working');
  return (
    <div
      className="steps"
      role="progressbar"
      aria-label="Curation progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-valuetext={active.length ? `${pct}%: ${active.map((s) => s.label).join(' and ')}` : `${pct}%`}
    >
      {steps.map((s) => (
        <div key={s.id} className={`step is-${s.state}`}>
          <span className="step-bar">
            <span className="step-fill" style={{ '--fill': Math.max(s.state === 'current' ? 0.04 : 0, s.fill) }} />
          </span>
          <span className="step-label">
            {s.state === 'done' && <IconCheck size={13} />}
            {s.label}
          </span>
        </div>
      ))}
    </div>
  );
}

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

  const reviewing = stage === 'review';
  const top = progress?.poolSize || shortlist.length;
  const detail = reviewing
    ? `Checking faces up close${progress?.total ? ` · ${Math.min(progress.done, progress.total)} of ${progress.total}` : ''}${
        progress?.written ? '' : ' · writing captions'
      }`
    : stage === 'score'
      ? progress?.done
        ? `Scored ${progress.done} of ${progress.total} photos`
        : `Looking at ${progress?.total ?? photos.length} photos`
      : progress?.picked
        ? 'Picks ready · writing your captions'
        : progress?.count && top && top <= progress.count
          ? `Picking your best ${progress.count}, one per moment`
          : `Picking ${progress?.count ? `${progress.count} ` : ''}from your top ${top}, one per moment`;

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
      <Steps progress={progress} pct={pct} />
      <p className="progress-detail" aria-live="polite">
        {detail}
        {patience && <span className="patience"> · {patience}</span>}
      </p>
      <button className="btn btn-quiet btn-block" onClick={onCancel}>
        Cancel
      </button>
    </Sheet>
  );
}
