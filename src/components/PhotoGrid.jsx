import { useState } from 'react';
import Sheet from './Sheet';
import { IconBlur, IconCheck, IconClose, IconLayers, IconPlus } from './Icons';

/**
 * The user's photos. Before results: removable tiles. After: picked photos carry their
 * carousel number (gold badge), the rest dim, and each tile shows its score.
 */
export default function PhotoGrid({
  photos,
  onRemove,
  selectedIndices,
  scores,
  compact = false,
  tags, // Map index → 'Similar' | 'Blurry' | 'Best of N': the on-device cull, shown on each tile
  displayOrder, // array of indices; look-alikes sit together. Defaults to roll order.
  lookalikes, // Map index → { group: number[], isRep }: for "Use this shot instead" in the preview
  onPrefer, // (index) => make this photo the one sent for its look-alike group
  onAdd, // shows an "Add more" tile at the end (setup only)
  pending = 0, // photos still being read: shown as shimmering placeholders
}) {
  const [preview, setPreview] = useState(null); // index into photos
  const previewPhoto = preview !== null ? (photos[preview] ?? null) : null;
  const previewGroup = preview !== null && !selectedIndices ? lookalikes?.get(preview) : null;
  const order = new Map((selectedIndices ?? []).map((idx, pos) => [idx, pos + 1]));
  const scoreOf = new Map((scores ?? []).map((s) => [s.index, s.score]));
  const hasResults = Boolean(selectedIndices);

  return (
    <>
      <ul className={`grid ${compact ? 'grid-compact' : ''} ${hasResults ? 'has-results' : ''}`}>
        {(displayOrder ?? photos.map((_, i) => i)).map((idx) => {
          const photo = photos[idx];
          if (!photo) return null;
          const pos = order.get(idx);
          const score = scoreOf.get(idx);
          return (
            <li key={photo.id} className={`tile ${pos ? 'picked' : ''}`}>
              <button
                className="tile-open"
                onClick={() => setPreview(idx)}
                aria-label={`View ${photo.name}${pos ? `, pick ${pos}` : ''}`}
              >
                <img src={photo.thumb || photo.uri} alt="" loading="lazy" decoding="async" draggable={false} />
              </button>
              {pos && (
                <span className="pick-badge" style={{ '--i': pos }}>
                  {pos}
                </span>
              )}
              {hasResults && score !== undefined && <span className="score-chip">{score.toFixed(1)}</span>}
              {tags?.has(idx) && (
                <span
                  className={`similar-tag ${tags.get(idx) === 'Blurry' ? 'is-blurry' : ''} ${
                    tags.get(idx).startsWith('Best') ? 'is-best' : ''
                  }`}
                  title={
                    tags.get(idx) === 'Blurry'
                      ? 'Looks blurry next to the rest of your roll'
                      : tags.get(idx).startsWith('Best')
                        ? 'The shot sent for this group of look-alikes'
                        : 'Another shot from this moment represents it. Tap to compare.'
                  }
                >
                  {tags.get(idx) === 'Blurry' ? <IconBlur size={12} /> : <IconLayers size={12} />} {tags.get(idx)}
                </span>
              )}
              {!hasResults && onRemove && (
                <button className="tile-remove" onClick={() => onRemove(photo.id)} aria-label={`Remove ${photo.name}`}>
                  <IconClose size={14} />
                </button>
              )}
            </li>
          );
        })}
        {Array.from({ length: Math.min(pending, 12) }, (_, i) => (
          <li key={`pending-${i}`} className="tile tile-pending" aria-hidden="true" />
        ))}
        {onAdd && (
          <li className="tile tile-add">
            <button onClick={onAdd}>
              <IconPlus size={22} />
              <span>Add more</span>
            </button>
          </li>
        )}
      </ul>

      <Sheet
        open={previewPhoto !== null}
        onClose={() => setPreview(null)}
        labelledBy="preview-title"
        className="preview-sheet"
      >
        {previewPhoto && (
          <>
            <h2 id="preview-title" className="visually-hidden">
              {previewPhoto.name}
            </h2>
            <img className="preview-img" src={previewPhoto.uri} alt={previewPhoto.name} />
            {previewGroup && (
              <div className="preview-bar">
                {previewGroup.isRep ? (
                  <p className="preview-chosen">
                    <IconCheck size={16} /> This is the shot TopFrame sends for these{' '}
                    {previewGroup.group.length} look-alikes
                  </p>
                ) : (
                  <>
                    <p>One of {previewGroup.group.length} look-alikes. Only one is sent to the AI.</p>
                    {onPrefer && (
                      <button className="btn btn-primary" onClick={() => onPrefer(preview)}>
                        Use this shot instead
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
            <button className="icon-btn sheet-close" onClick={() => setPreview(null)} aria-label="Close preview">
              <IconClose />
            </button>
          </>
        )}
      </Sheet>
    </>
  );
}
