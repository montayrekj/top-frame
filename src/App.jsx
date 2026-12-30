import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Wordmark } from './components/Logo';
import Welcome from './components/Welcome';
import PhotoGrid from './components/PhotoGrid';
import SetupPanel from './components/SetupPanel';
import Results from './components/Results';
import ProgressSheet from './components/ProgressSheet';
import ProSheet from './components/ProSheet';
import { IconArrowRight, IconCrown, IconMoon, IconPhotos, IconPlus, IconSun } from './components/Icons';
import { useCurator } from './core/useCurator';
import { useTrial } from './core/useTrial';
import { useStoredState } from './core/useStoredState';
import { findRepeats } from './core/similarity';

const ACCEPTED_EXT = /\.(jpe?g|png|webp|heic|heif|avif|gif)$/i;
const THEME_COLOR = { dark: '#0B0B0C', light: '#FFFFFF' };

function useTheme() {
  // Light by default; the toggle opts into dark and is remembered on this device.
  const [stored, setStored] = useStoredState('topframe.theme', 'light');
  const theme = stored === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  }, [theme]);

  return [theme, () => setStored(theme === 'dark' ? 'light' : 'dark')];
}

export default function App() {
  const curator = useCurator();
  const {
    photos,
    preparing,
    prepareProgress,
    mood,
    setMood,
    targetCount,
    setTargetCount,
    maxCount,
    loading,
    progress,
    results,
    recaptioning,
    error,
    addPhotos,
    removePhoto,
    clearAll,
    analyze,
    cancel,
    newCaptions,
    startOver,
  } = curator;
  const trial = useTrial();
  const [theme, toggleTheme] = useTheme();
  const [proOpen, setProOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [picking, setPicking] = useState(false); // file picker open → files not handed over yet
  const fileInput = useRef(null);

  const pickFiles = useCallback(
    (list) => {
      const files = Array.from(list ?? []).filter((f) => f.type.startsWith('image/') || ACCEPTED_EXT.test(f.name));
      if (files.length) addPhotos(files);
    },
    [addPhotos]
  );

  const choosePhotos = () => {
    setPicking(true);
    fileInput.current?.click();
  };

  // Large picks can take a while to arrive after the picker closes (the OS copies the files).
  // Show that we're waiting rather than a dead screen; give up quietly after a minute.
  useEffect(() => {
    if (!picking) return;
    const t = setTimeout(() => setPicking(false), 60_000);
    return () => clearTimeout(t);
  }, [picking]);

  const run = async () => {
    if (!trial.canCurate) {
      setProOpen(true);
      return;
    }
    if (await analyze()) trial.recordCuration();
  };

  // Land at the top of the results.
  useEffect(() => {
    if (results) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [results]);

  // Desktop drag-and-drop anywhere on the page.
  const dropHandlers = {
    onDragOver: (e) => {
      if ([...e.dataTransfer.types].includes('Files')) {
        e.preventDefault();
        setDragging(true);
      }
    },
    onDragLeave: (e) => {
      if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget)) setDragging(false);
    },
    onDrop: (e) => {
      e.preventDefault();
      setDragging(false);
      pickFiles(e.dataTransfer.files);
    },
  };

  const hasPhotos = photos.length > 0;
  const repeats = useMemo(() => findRepeats(photos), [photos]);
  const screen = results ? 'results' : hasPhotos || preparing ? 'setup' : 'welcome';

  return (
    <div className={`app screen-${screen}`} {...dropHandlers}>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          setPicking(false);
          pickFiles(e.target.files);
          e.target.value = '';
        }}
        onCancel={() => setPicking(false)}
      />

      <header className="topbar">
        <Wordmark />
        <div className="topbar-actions">
          {trial.isPro ? null : trial.remaining > 0 ? (
            <button className="pill" onClick={() => setProOpen(true)}>
              {trial.remaining} free left
            </button>
          ) : (
            <button className="pill pill-gold" onClick={() => setProOpen(true)}>
              <IconCrown size={15} /> Go Pro
            </button>
          )}
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
          </button>
        </div>
      </header>

      <main className="main">
        {screen === 'welcome' && <Welcome />}

        {screen === 'setup' && (
          <>
            <section className="roll" aria-labelledby="roll-title">
              <div className="roll-head">
                <h1 id="roll-title" className="roll-title">
                  Your roll <span className="count-pill">{photos.length}</span>
                </h1>
                <button className="btn btn-quiet btn-sm" onClick={clearAll} disabled={!hasPhotos}>
                  Clear
                </button>
              </div>
              {prepareProgress ? (
                <div className="roll-reading" aria-live="polite">
                  <p>
                    <span className="shimmer-text">Developing photos</span> · <b>{prepareProgress.done}</b> of{' '}
                    {prepareProgress.total}
                  </p>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label="Reading photos"
                    aria-valuemin={0}
                    aria-valuemax={prepareProgress.total}
                    aria-valuenow={prepareProgress.done}
                  >
                    <div
                      className="progress-fill"
                      style={{ transform: `scaleX(${Math.max(0.02, prepareProgress.done / prepareProgress.total)})` }}
                    />
                  </div>
                </div>
              ) : (
                <p className={`roll-insight ${repeats.size ? 'has-repeats' : ''}`} aria-live="polite">
                  {repeats.size > 0
                    ? `${repeats.size} ${repeats.size === 1 ? 'looks like a repeat' : 'look like repeats'}. TopFrame keeps the best of each.`
                    : photos.length > 1
                      ? 'No obvious repeats. Nice variety.'
                      : 'Add a few more so TopFrame has real choices.'}
                </p>
              )}
              <PhotoGrid
                photos={photos}
                onRemove={removePhoto}
                repeats={repeats}
                onAdd={choosePhotos}
                pending={preparing}
              />
            </section>

            <SetupPanel
              mood={mood}
              setMood={setMood}
              targetCount={targetCount}
              setTargetCount={setTargetCount}
              maxCount={maxCount}
              photoCount={photos.length}
            />
          </>
        )}

        {screen === 'results' && (
          <Results
            results={results}
            photos={photos}
            onNewCaptions={newCaptions}
            recaptioning={recaptioning}
            onAdjust={startOver}
            onNewPost={clearAll}
          />
        )}

        {error && screen === 'results' && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}
      </main>

      {screen !== 'results' && (
        <div className="dock">
          {error && (
            <p className="alert dock-alert" role="alert">
              {error}
            </p>
          )}
          {screen === 'welcome' ? (
            <button className="btn btn-primary btn-block btn-lg" onClick={choosePhotos}>
              <IconPhotos /> Choose photos
            </button>
          ) : (
            <>
              <button
                className="btn btn-primary btn-block btn-lg"
                onClick={run}
                disabled={!hasPhotos || preparing > 0 || loading}
              >
                {preparing > 0
                  ? 'Reading your photos…'
                  : trial.canCurate
                    ? `Pick my best ${targetCount}`
                    : 'Go Pro to curate'}{' '}
                {preparing === 0 && <IconArrowRight />}
              </button>
              <p className="dock-hint dock-summary">
                {mood ? <b>{mood.length > 28 ? `${mood.slice(0, 28)}…` : mood}</b> : 'Any vibe'} · from {photos.length}{' '}
                {photos.length === 1 ? 'photo' : 'photos'}
              </p>
            </>
          )}
          {screen === 'welcome' && (
            <p className="dock-hint">
              {trial.remaining > 0
                ? `${trial.remaining} free ${trial.remaining === 1 ? 'curation' : 'curations'} left · no account needed`
                : 'Your free curations are used up'}
              <span className="hint-drag"> · or drag photos onto this page</span>
            </p>
          )}
        </div>
      )}

      {picking && (
        <p className="toast show picking" role="status">
          <span className="spinner" aria-hidden="true" /> Bringing in your photos…
        </p>
      )}

      {dragging && (
        <div className="drop-overlay" aria-hidden="true">
          <p>Drop to add photos</p>
        </div>
      )}

      <ProgressSheet progress={progress} photos={photos} onCancel={cancel} />
      <ProSheet open={proOpen} onClose={() => setProOpen(false)} trialUsedUp={!trial.canCurate} />
    </div>
  );
}
