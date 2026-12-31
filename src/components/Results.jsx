import { useEffect, useRef, useState } from 'react';
import PhotoGrid from './PhotoGrid';
import Sheet from './Sheet';
import { IconCheck, IconClose, IconCopy, IconDownload, IconExpand, IconExternal, IconMusic, IconRefresh, IconShare } from './Icons';
import { CAPTION_TONES } from '../core/config';
import { copyText } from '../platform/clipboard';
import { canSharePhotos, savePhotos, sharePhotos } from '../platform/share';

function useFlash() {
  const [flash, setFlash] = useState('');
  const timer = useRef(null);
  const show = (msg) => {
    setFlash(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlash(''), 2200);
  };
  return [flash, show];
}

// Instagram gives every slide the cover photo's shape, within 4:5 (portrait) to 1.91:1 (landscape).
// The preview uses that frame but shows each photo whole inside it, so nothing looks cut off.
const frameRatio = (cover) => {
  const r = cover?.width && cover?.height ? cover.width / cover.height : 0.8;
  return Math.min(1.91, Math.max(0.8, r));
};

function Carousel({ picks, stale, onSwap, onRemove, altOf = (p) => p.name, selecting = false, selected = [], onToggle }) {
  const track = useRef(null);
  const [active, setActive] = useState(0);
  const [viewing, setViewing] = useState(null); // photo shown full size
  // Removing the last slide: step back so the active slide still exists.
  useEffect(() => {
    if (active > picks.length - 1) setActive(Math.max(0, picks.length - 1));
  }, [active, picks.length]);
  const onScroll = (e) => {
    const el = e.currentTarget;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  };
  const go = (i) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
    setActive(i);
  };
  return (
    <div className={`carousel ${stale ? 'is-stale' : ''}`} style={{ '--frame': frameRatio(picks[0]) }}>
      <div className="carousel-track" ref={track} onScroll={onScroll} tabIndex={0} aria-label="Your carousel, in order">
        {picks.map((photo, i) => (
          <figure className="slide" key={photo.id} aria-label={`Photo ${i + 1} of ${picks.length}`}>
            <button className="slide-open" onClick={() => setViewing(photo)} aria-label={`View photo ${i + 1} full size`}>
              <img src={photo.uri} alt={altOf(photo)} decoding="async" />
              <span className="slide-expand" aria-hidden="true">
                <IconExpand size={16} />
              </span>
            </button>
          </figure>
        ))}
      </div>
      <ol className={`pick-strip ${selecting ? 'is-selecting' : ''}`} aria-label={selecting ? 'Choose photos to replace' : 'Jump to a photo'}>
        {picks.map((photo, i) => (
          <li key={photo.id}>
            <button
              className={`pick-thumb ${!selecting && i === active ? 'active' : ''} ${selecting && selected.includes(photo) ? 'is-selected' : ''}`}
              onClick={() => (selecting ? onToggle?.(photo) : go(i))}
              aria-label={`Photo ${i + 1}`}
              aria-current={!selecting && i === active ? 'true' : undefined}
              aria-pressed={selecting ? selected.includes(photo) : undefined}
            >
              <img src={photo.thumb || photo.uri} alt="" decoding="async" />
              {selecting && (
                <span className="pick-check" aria-hidden="true">
                  {selected.includes(photo) && <IconCheck size={13} />}
                </span>
              )}
              <span className="pick-badge" style={{ '--i': i + 1 }}>
                {i + 1}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <Sheet open={Boolean(viewing)} onClose={() => setViewing(null)} labelledBy="viewing-title" className="preview-sheet">
        {viewing && (
          <>
            <h2 id="viewing-title" className="visually-hidden">
              {viewing.name}
            </h2>
            <img className="preview-img" src={viewing.uri} alt={altOf(viewing)} />
            {(onSwap || onRemove) && (
              <div className="preview-bar">
                <p>Not feeling this one?</p>
                <div className="preview-actions">
                  {onRemove && picks.length > 1 && (
                    <button
                      className="btn btn-quiet-dark"
                      onClick={() => {
                        onRemove(viewing);
                        setViewing(null);
                      }}
                    >
                      Remove
                    </button>
                  )}
                  {onSwap && (
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        // stay in the viewer on the new shot, so you can swap again or close
                        const next = onSwap(viewing);
                        if (next) setViewing(next);
                      }}
                    >
                      Swap for another
                    </button>
                  )}
                </div>
              </div>
            )}
            <button className="icon-btn sheet-close" onClick={() => setViewing(null)} aria-label="Close">
              <IconClose />
            </button>
          </>
        )}
      </Sheet>
    </div>
  );
}

const REROLL_RELAX = [
  { code: 'eyes_closed', label: 'Closed eyes are fine' },
  { code: 'awkward_mouth', label: 'Eating & drinking are fine' },
];
const REROLL_IDEAS = ['More candids', 'More group shots', 'More details & decor', 'Fewer ceremony shots'];

/** Re-roll with an optional reason: what the check may let through, and what to change in the mix. */
function RerollSheet({ open, onClose, onReroll, initialRelax = [] }) {
  const [relax, setRelax] = useState(initialRelax);
  const [ideas, setIdeas] = useState([]);
  const [text, setText] = useState('');
  useEffect(() => {
    if (open) setRelax(initialRelax);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const toggle = (list, setList, v) => setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const go = () => {
    const reason = [...ideas, text.trim()].filter(Boolean).join('. ');
    onReroll({ reason, relax });
    onClose();
    setIdeas([]);
    setText('');
  };
  return (
    <Sheet open={open} onClose={onClose} labelledBy="reroll-title" className="reroll-sheet">
      <button className="icon-btn sheet-close" onClick={onClose} aria-label="Close">
        <IconClose />
      </button>
      <h2 id="reroll-title" className="pro-title">
        Re-roll your picks
      </h2>
      <p className="pro-lede">Say what to change, or just re-roll. Your captions stay.</p>
      <fieldset className="reroll-group">
        <legend>What’s fine by you</legend>
        {REROLL_RELAX.map((r) => (
          <label key={r.code} className="switch-row">
            <input type="checkbox" checked={relax.includes(r.code)} onChange={() => toggle(relax, setRelax, r.code)} />
            <span>{r.label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="reroll-group">
        <legend>More of what</legend>
        <div className="chips reroll-chips">
          {REROLL_IDEAS.map((idea) => (
            <button key={idea} type="button" className="chip" aria-pressed={ideas.includes(idea)} onClick={() => toggle(ideas, setIdeas, idea)}>
              {idea}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="reroll-text">
        <span className="visually-hidden">Anything else</span>
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Anything else? e.g. more of the kids"
          maxLength={200}
        />
      </label>
      <button className="btn btn-primary btn-block" onClick={go}>
        <IconRefresh size={18} /> Re-roll
      </button>
    </Sheet>
  );
}

export default function Results({
  results,
  photos,
  onNewCaptions,
  recaptioning,
  onReroll,
  rerolling,
  onSwapPick,
  onRemovePick,
  onReplacePicks,
  onRemovePicks,
  replacing,
  onAdjust,
  onNewPost,
}) {
  const { selectedIndices, songs, scores, draft, culled } = results;
  // When the user's own words were a caption, their polished draft leads as "Your caption".
  const captions = draft ? [{ tone: 'yours', text: draft }, ...results.captions] : results.captions;
  const tabs = [
    ...(draft ? [{ id: 'yours', label: 'Your caption' }] : []),
    ...CAPTION_TONES.filter((t) => captions.some((c) => c.tone === t.id)),
  ];
  const cullTags = new Map([
    ...(culled?.similar ?? []).map((i) => [i, 'Similar']),
    ...(culled?.blurry ?? []).map((i) => [i, 'Blurry']),
  ]);
  const picks = selectedIndices.map((i) => photos[i]).filter(Boolean);
  const [tone, setTone] = useState(captions[0]?.tone ?? 'heartfelt');
  const [busy, setBusy] = useState(false);
  const [flash, showFlash] = useFlash();
  const [rerollOpen, setRerollOpen] = useState(false);
  // Batch replace: tap several picks, then replace or remove them together.
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState([]); // photo objects
  const stopSelecting = () => {
    setSelecting(false);
    setSelected([]);
  };
  const replaceSelected = async () => {
    const indices = selected.map((p) => photos.indexOf(p));
    const n = await onReplacePicks(indices);
    showFlash(
      n === indices.length
        ? `Replaced ${n} ${n === 1 ? 'photo' : 'photos'}`
        : n
          ? `Replaced ${n} of ${indices.length}. No more unused shots for the rest`
          : 'No unused shots left to swap in'
    );
    stopSelecting();
  };
  const removeSelected = () => {
    const indices = selected.map((p) => photos.indexOf(p));
    onRemovePicks(indices);
    showFlash(`Removed ${indices.length} ${indices.length === 1 ? 'photo' : 'photos'}`);
    stopSelecting();
  };
  const caption = captions.find((c) => c.tone === tone) ?? captions[0];
  const shareable = canSharePhotos();

  const copyCaption = async () => {
    try {
      await copyText(caption.text);
      showFlash('Caption copied');
    } catch {
      showFlash('Couldn’t copy — select the text instead');
    }
  };

  const share = async () => {
    setBusy(true);
    try {
      // Instagram ignores shared text, so put the caption on the clipboard first.
      await copyText(caption.text).catch(() => {});
      const outcome = await sharePhotos(picks, caption.text);
      if (outcome === 'shared') showFlash('Caption copied — paste it in Instagram');
    } catch {
      showFlash('Sharing didn’t work here. Try Save photos.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      await savePhotos(picks);
      showFlash(`${picks.length} photos saved in order`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="results" aria-labelledby="results-title">
      <header className="results-head">
        <h1 id="results-title" className="results-title">
          Your top {picks.length}
        </h1>
        <div className="results-subrow">
          <p className="results-sub">
            Picked from {photos.length} photos, in posting order.
            {results.review?.replaced?.length > 0 &&
              ` Swapped ${results.review.replaced.length} for a better frame or a cleaner shot (closed eyes, mid-word, clutter).`}
            {results.momentCount > 0 &&
              results.momentCount < picks.length &&
              ` Your roll has about ${results.momentCount} distinct moments, so a few appear twice from different angles.`}
          </p>
          <div className="results-links">
            {onReroll && (
              <button className="btn-link" onClick={() => setRerollOpen(true)} disabled={rerolling || replacing || selecting}>
                <IconRefresh size={16} className={rerolling ? 'spin' : ''} />
                {rerolling ? 'Re-rolling…' : 'Re-roll picks'}
              </button>
            )}
            {onReplacePicks && !selecting && (
              <button className="btn-link" onClick={() => setSelecting(true)} disabled={rerolling || replacing}>
                <IconCheck size={16} /> Select photos
              </button>
            )}
          </div>
        </div>
      </header>

      <Carousel
        key={results.rerolls ?? 0} // a re-roll starts at slide 1; swaps and removals keep your place
        picks={picks}
        stale={rerolling || replacing}
        selecting={selecting}
        selected={selected}
        onToggle={(photo) => setSelected((s) => (s.includes(photo) ? s.filter((x) => x !== photo) : [...s, photo]))}
        altOf={(photo) => scores?.find((s) => s.index === photos.indexOf(photo))?.scene || photo.name}
        onSwap={
          onSwapPick &&
          ((photo) => {
            const next = onSwapPick(photos.indexOf(photo));
            showFlash(next !== null ? 'Swapped in another shot' : 'No other shots left to swap in');
            return next !== null ? photos[next] : null;
          })
        }
        onRemove={onRemovePick && ((photo) => onRemovePick(photos.indexOf(photo)))}
      />

      {selecting && (
        <div className="select-bar" role="region" aria-label="Replace selected photos">
          <p>
            {selected.length
              ? `${selected.length} selected`
              : 'Tap the photos you want to replace'}
          </p>
          <div className="select-actions">
            <button className="btn btn-quiet" onClick={stopSelecting}>
              Cancel
            </button>
            <button
              className="btn btn-secondary"
              onClick={removeSelected}
              disabled={!selected.length || selected.length >= picks.length}
            >
              Remove
            </button>
            <button className="btn btn-primary" onClick={replaceSelected} disabled={!selected.length || replacing}>
              {replacing ? 'Replacing…' : `Replace${selected.length ? ` ${selected.length}` : ''}`}
            </button>
          </div>
        </div>
      )}

      <div className="actions">
        {shareable ? (
          <button className="btn btn-primary" onClick={share} disabled={busy}>
            <IconShare /> Share to Instagram
          </button>
        ) : (
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            <IconDownload /> Save photos
          </button>
        )}
        {shareable && (
          <button className="btn btn-secondary" onClick={save} disabled={busy}>
            <IconDownload /> Save
          </button>
        )}
      </div>

      <section className="block" aria-labelledby="caption-title">
        <div className="block-head">
          <h2 id="caption-title" className="block-title">
            Caption
          </h2>
          <button className="btn-link" onClick={onNewCaptions} disabled={recaptioning}>
            <IconRefresh size={16} className={recaptioning ? 'spin' : ''} />
            {recaptioning ? 'Writing…' : 'New captions'}
          </button>
        </div>
        <div className="segmented" role="tablist" aria-label="Caption tone">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tone === t.id}
              aria-controls="caption-panel"
              onClick={() => setTone(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className={`caption ${recaptioning ? 'is-stale' : ''}`} role="tabpanel" id="caption-panel" aria-labelledby={`tab-${tone}`}>
          <p className="caption-text">{caption?.text}</p>
          <button className="btn btn-secondary btn-sm" onClick={copyCaption}>
            <IconCopy size={16} /> Copy caption
          </button>
        </div>
      </section>

      <section className="block" aria-labelledby="songs-title">
        <h2 id="songs-title" className="block-title">
          Songs that fit
        </h2>
        <ol className={`songs ${recaptioning ? 'is-stale' : ''}`}>
          {songs.map((song) => (
            <li key={`${song.title}-${song.artist}`} className="song">
              <span className="song-icon">
                <IconMusic size={18} />
              </span>
              <div className="song-info">
                <p className="song-title">{song.title}</p>
                <p className="song-artist">{song.artist}</p>
                <p className="song-reason">{song.reason}</p>
              </div>
              <a
                className="icon-btn"
                href={`https://open.spotify.com/search/${encodeURIComponent(`${song.title} ${song.artist}`)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Find ${song.title} by ${song.artist} on Spotify`}
              >
                <IconExternal size={18} />
              </a>
            </li>
          ))}
        </ol>
      </section>

      <details className="block all-photos">
        <summary className="block-title">How every photo scored</summary>
        <PhotoGrid photos={photos} selectedIndices={selectedIndices} scores={scores} tags={cullTags} compact />
      </details>

      <div className="results-foot">
        <button className="btn btn-secondary" onClick={onAdjust}>
          Change vibe or count
        </button>
        <button className="btn btn-quiet" onClick={onNewPost}>
          Start a new post
        </button>
      </div>

      {onReroll && (
        <RerollSheet
          open={rerollOpen}
          onClose={() => setRerollOpen(false)}
          onReroll={onReroll}
          initialRelax={results.relax ?? []}
        />
      )}

      <p className={`toast ${flash ? 'show' : ''}`} role="status" aria-live="polite">
        {flash && <IconCheck size={16} />}
        {flash}
      </p>
    </section>
  );
}
