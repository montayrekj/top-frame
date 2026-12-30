import { useState } from 'react';
import Sheet from './Sheet';
import { IconBlur, IconClose, IconLayers, IconPlus } from './Icons';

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
  tags, // Map index → 'Similar' | 'Blurry': photos the on-device cull set aside
  onAdd, // shows an "Add more" tile at the end (setup only)
  pending = 0, // photos still being read: shown as shimmering placeholders
}) {
  const [preview, setPreview] = useState(null);
  const order = new Map((selectedIndices ?? []).map((idx, pos) => [idx, pos + 1]));
  const scoreOf = new Map((scores ?? []).map((s) => [s.index, s.score]));
  const hasResults = Boolean(selectedIndices);

  return (
    <>
      <ul className={`grid ${compact ? 'grid-compact' : ''} ${hasResults ? 'has-results' : ''}`}>
        {photos.map((photo, idx) => {
          const pos = order.get(idx);
          const score = scoreOf.get(idx);
          return (
            <li key={photo.id} className={`tile ${pos ? 'picked' : ''}`}>
              <button
                className="tile-open"
                onClick={() => setPreview(photo)}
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
                  className={`similar-tag ${tags.get(idx) === 'Blurry' ? 'is-blurry' : ''}`}
                  title={tags.get(idx) === 'Blurry' ? 'Looks blurry next to the rest of your roll' : 'A sharper look-alike represents this one'}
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

      <Sheet open={Boolean(preview)} onClose={() => setPreview(null)} labelledBy="preview-title" className="preview-sheet">
        {preview && (
          <>
            <h2 id="preview-title" className="visually-hidden">
              {preview.name}
            </h2>
            <img className="preview-img" src={preview.uri} alt={preview.name} />
            <button className="icon-btn sheet-close" onClick={() => setPreview(null)} aria-label="Close preview">
              <IconClose />
            </button>
          </>
        )}
      </Sheet>
    </>
  );
}
