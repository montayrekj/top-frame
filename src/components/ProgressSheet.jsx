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

// ---------- Live commentary: the AI's real results, shown as they arrive ----------

const ISSUE_LABEL = {
  eyes_closed: 'Eyes closed',
  awkward_mouth: 'Caught mid-word',
  asleep: 'Someone asleep',
  awkward_expression: 'Awkward face',
  looking_away: 'Looking away',
  messy_scene: 'Messy scene',
  cut_off: 'Head cut off',
  obstructed: 'Blocked view',
  blurry: 'Blurry',
  weak_overall: 'Not a keeper',
  better_frame: 'Better frame',
};

const sceneText = (s) => {
  const t = String(s || '').trim().replace(/\.$/, '');
  return t ? t[0].toUpperCase() + t.slice(1) : '';
};

/** Steps through `length` items one at a time; once caught up it loops over everything seen. */
function useCursor(length, active, ms) {
  const tick = useTicker(ms, active && length > 0);
  const [cursor, setCursor] = useState(0);
  useEffect(() => {
    if (tick) setCursor((c) => c + 1);
  }, [tick]);
  return length ? cursor % length : 0;
}

/** Types `text` out a letter at a time (instantly under reduced motion). */
function Typed({ text }) {
  const [n, setN] = useState(() => (reduceMotion() ? text.length : 0));
  useEffect(() => {
    if (reduceMotion()) return setN(text.length);
    setN(0);
    const t = setInterval(() => setN((k) => (k >= text.length ? k : k + 1)), 24);
    return () => clearInterval(t);
  }, [text]);
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="typing-caret" />}
    </>
  );
}

/** Scoring: each photo with its real score and what the AI saw in it. */
function ScoreReel({ photos, feed, active }) {
  const i = useCursor(feed.length, active, 1500);
  const item = feed[i];
  const photo = item && photos[item.index];
  if (!photo) return null;
  return (
    <>
      <div className="vf">
        <img key={`p-${item.index}`} src={photo.thumb || photo.uri} alt="" className="vf-photo" />
        <CropMarks key={`m-${item.index}`} />
        <span key={`s-${item.index}`} className="vf-score">
          {item.score.toFixed(1)}
        </span>
      </div>
      <p className="vf-line">
        <Typed key={item.index} text={sceneText(item.scene) || 'Taking a look'} />
      </p>
    </>
  );
}

/** Checking: each pick under a sweeping gold line, then stamped with the real verdict. */
function CheckLoupe({ photos, feed, picks, active }) {
  const i = useCursor(feed.length, active, 1600);
  const tick = useTicker(900, active && !feed.length);
  const item = feed[i];
  const index = item ? item.index : picks.length ? picks[tick % picks.length] : null;
  const photo = index !== null && photos[index];
  if (!photo) return null;
  const betterFrame = item && Number.isInteger(item.best) && item.best !== item.index;
  const issue = betterFrame ? 'better_frame' : (item?.issues?.find((x) => x !== 'weak_overall') ?? item?.issues?.[0]);
  return (
    <>
      <div className="vf">
        <img key={`p-${index}`} src={photo.thumb || photo.uri} alt="" className="vf-photo" />
        <span key={`scan-${index}`} className="vf-scan" />
        {item &&
          (issue ? (
            <span key={`v-${index}`} className="vf-stamp is-flag">
              {ISSUE_LABEL[issue] ?? 'Not a keeper'} · swapping
            </span>
          ) : (
            <span key={`v-${index}`} className="vf-stamp is-ok">
              <IconCheck size={14} /> Looks great
            </span>
          ))}
      </div>
      <p className="vf-line">
        {!item
          ? 'Looking closer at every face'
          : issue
            ? betterFrame
              ? 'A better frame of this moment. Swapping it in.'
              : `${ISSUE_LABEL[issue] ?? 'Not a keeper'}. Finding a better shot.`
            : 'Everyone looks good in this one'}
      </p>
    </>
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
  const scoreFeed = progress?.scored ?? [];
  const checkFeed = progress?.checked ?? [];
  const bestFirst = scoreFeed.length ? [...scoreFeed].sort((a, b) => b.score - a.score).slice(0, Math.max(9, top || 0)) : scoreFeed;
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

      <div className="edit-bay" aria-hidden="true">
        {reviewing ? (
          <CheckLoupe photos={photos} feed={checkFeed} picks={progress?.picks ?? shortlist} active={open} />
        ) : scoreFeed.length ? (
          // While picking (one request, nothing else to show): the best-scored shots, highest first,
          // each with its real score and what the AI saw in it.
          <ScoreReel photos={photos} feed={stage === 'select' ? bestFirst : scoreFeed} active={open} />
        ) : stage === 'select' && shortlist.length > 0 ? (
          <>
            <Shortlist photos={photos} indices={shortlist} active={open} />
            <p className="vf-line">Grouping your top {top} into moments</p>
          </>
        ) : (
          <>
            <Viewfinder photos={photos} progress={progress} active={open} />
            <p className="vf-line">Taking a first look</p>
          </>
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
