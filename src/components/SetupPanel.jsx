import { MOOD_PRESETS, MAX_SELECT } from '../core/config';
import {
  IconCircleDot,
  IconDumbbell,
  IconFriends,
  IconGlass,
  IconMinus,
  IconMountain,
  IconMug,
  IconNight,
  IconPencil,
  IconPlane,
  IconPlus,
  IconSunset,
  IconWave,
} from './Icons';

// Web-only presentation of the shared vibe presets.
const VIBE_ICON = {
  'Golden hour': IconSunset,
  Travel: IconPlane,
  'Night out': IconNight,
  Friends: IconFriends,
  'Food & drinks': IconGlass,
  Summer: IconWave,
  Cozy: IconMug,
  Outdoors: IconMountain,
  Minimal: IconCircleDot,
  Fitness: IconDumbbell,
};

/** The carousel as a strip of slots: tap one to set how many photos to post. */
function SlotStrip({ count, max, onChange }) {
  return (
    <div className="slots" role="group" aria-label="Carousel size">
      {Array.from({ length: MAX_SELECT }, (_, i) => {
        const n = i + 1;
        const usable = n <= max;
        return (
          <button
            key={n}
            type="button"
            className={`slot ${n <= count ? 'on' : ''}`}
            onClick={() => onChange(n)}
            disabled={!usable}
            aria-label={`${n} ${n === 1 ? 'photo' : 'photos'}`}
            aria-pressed={n === count}
            style={{ '--i': i }}
          />
        );
      })}
    </div>
  );
}

export default function SetupPanel({ mood, setMood, targetCount, setTargetCount, maxCount, photoCount }) {
  const isPreset = MOOD_PRESETS.includes(mood);
  const custom = isPreset ? '' : mood;

  return (
    <div className="setup">
      <fieldset className="setup-card">
        <legend className="visually-hidden">Vibe</legend>
        <div className="card-head">
          <h2 className="card-title">What’s the vibe?</h2>
          <p className="card-hint">It shapes which shots win and how the caption sounds.</p>
        </div>
        <div className="chips" role="group" aria-label="Vibe presets">
          {MOOD_PRESETS.map((label) => {
            const Icon = VIBE_ICON[label];
            return (
              <button
                key={label}
                type="button"
                className="chip"
                aria-pressed={mood === label}
                onClick={() => setMood(mood === label ? '' : label)}
              >
                {Icon && <Icon size={17} />}
                {label}
              </button>
            );
          })}
        </div>
        <label className={`input-wrap ${custom ? 'has-value' : ''}`} htmlFor="mood-input">
          <IconPencil size={18} />
          <span className="visually-hidden">Describe the vibe in your own words</span>
          <input
            id="mood-input"
            className="input"
            type="text"
            placeholder="Or type your own vibe…"
            value={custom}
            onChange={(e) => setMood(e.target.value)}
            maxLength={200}
            enterKeyHint="done"
          />
        </label>
      </fieldset>

      <section className="setup-card" aria-labelledby="count-title">
        <div className="card-head card-head-row">
          <div>
            <h2 className="card-title" id="count-title">
              How many to post?
            </h2>
            <p className="card-hint">
              {photoCount <= targetCount
                ? 'Add more photos to give TopFrame real choices.'
                : `Up to ${MAX_SELECT} fit in one carousel.`}
            </p>
          </div>
          <div className="stepper" role="group" aria-label="Photos to post">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setTargetCount(Math.max(1, targetCount - 1))}
              disabled={targetCount <= 1}
              aria-label="Fewer photos"
            >
              <IconMinus />
            </button>
            <output className="stepper-value" aria-live="polite">
              {targetCount}
            </output>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setTargetCount(Math.min(maxCount, targetCount + 1))}
              disabled={targetCount >= maxCount}
              aria-label="More photos"
            >
              <IconPlus />
            </button>
          </div>
        </div>
        <SlotStrip count={targetCount} max={maxCount} onChange={setTargetCount} />
      </section>
    </div>
  );
}
