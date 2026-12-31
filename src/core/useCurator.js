// All app state and actions, with no DOM access. A React Native screen can use this hook unchanged;
// only the `platform/*` adapters it imports need native implementations.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createApiClient } from './api';
import { curate, recaption, reroll, swapPick, replacePicks } from './curate';
import { mapLimit, withTimeout } from './async';
import { MAX_SELECT } from './config';
import { preparePhoto, releasePhoto, prepareConcurrency, prepareDetail } from '../platform/photos';
import { API_BASE_URL } from '../platform/env';

/**
 * A Photo is { id, name, uri, hash, upload } — `uri` is anything an <img>/<Image> can display
 * (a blob: URL on web, a file:// URI on native); `upload` is the small copy sent to the AI.
 *
 * progress: null | { stage: 'score'|'select', done, total, fraction }
 */

const PREPARE_CONCURRENCY = prepareConcurrency ?? 4;
const PREPARE_TIMEOUT_MS = 30_000;

// Rough share of total wall time each stage takes, for a smooth overall progress bar.
const STAGE_SPAN = { score: [0.03, 0.55], select: [0.55, 0.8], review: [0.8, 0.99] };

function toProgress(p) {
  const [from, to] = STAGE_SPAN[p.stage];
  const within = p.total ? p.done / p.total : 0;
  return { ...p, fraction: from + (to - from) * within };
}

export function useCurator() {
  const api = useMemo(() => createApiClient({ baseUrl: API_BASE_URL }), []);

  const [photos, setPhotos] = useState([]);
  const [preparing, setPreparing] = useState(0); // photos still being read/resized
  const [prepareTotal, setPrepareTotal] = useState(0); // size of the current reading run (for progress)
  const [mood, setMood] = useState(''); // preset vibe
  const [note, setNote] = useState(''); // the user's own words: a vibe, a story or a caption they've started
  const [includeBlurry, setIncludeBlurry] = useState(false); // undo for the local blur set-aside
  const [preferredIds, setPreferredIds] = useState(() => new Set()); // the user's pick within look-alike groups
  // The count the user asked for. Shown and used capped to the roll size, but never lowered by it:
  // adding photos in batches must not leave the count stuck at the size of the first batch.
  const [wantedCount, setTargetCount] = useState(10);
  const [progress, setProgress] = useState(null);
  const [results, setResults] = useState(null);
  const [recaptioning, setRecaptioning] = useState(false);
  const [rerolling, setRerolling] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  const loading = progress !== null;
  const maxCount = Math.max(1, Math.min(photos.length, MAX_SELECT));
  const targetCount = Math.min(wantedCount, maxCount);


  // A reading run is over once nothing is pending: reset the progress denominator.
  useEffect(() => {
    if (preparing === 0) setPrepareTotal(0);
  }, [preparing]);

  // Free object URLs when the hook unmounts.
  useEffect(() => () => photosRef.current.forEach(releasePhoto), []);

  /**
   * @param sources platform-specific picked items (File on web, picker asset on native)
   * Photos are read a few at a time and appear in the roll as they're ready, so a 200+ photo
   * pick shows progress immediately instead of waiting for the slowest file.
   */
  const addPhotos = useCallback(async (sources) => {
    if (!sources.length) return;
    setError('');
    setResults(null);
    setPreparing((n) => n + sources.length);
    setPrepareTotal((n) => n + sources.length);

    const failed = [];
    let buffer = [];
    const flush = () => {
      if (!buffer.length) return;
      const chunk = buffer;
      buffer = [];
      setPhotos((prev) => [...prev, ...chunk]);
    };

    await mapLimit(sources, PREPARE_CONCURRENCY, async (source) => {
      try {
        // Await first, THEN read `buffer`: `buffer.push(await …)` would bind the old array
        // before the await and drop the photo if a flush swapped buffers meanwhile.
        const photo = await withTimeout(preparePhoto(source), PREPARE_TIMEOUT_MS);
        buffer.push(photo);
        setPreparing((n) => n - 1);
      } catch {
        failed.push(source); // retried below, once the rush is over
      } finally {
        if (buffer.length >= 6) flush();
      }
    });
    flush();

    // Second chance, one at a time: most failures on big picks are a device briefly running out of
    // memory, and a quiet retry succeeds.
    const skipped = [];
    for (const source of failed) {
      await new Promise((r) => setTimeout(r, 150));
      try {
        const photo = await withTimeout(preparePhoto(source), PREPARE_TIMEOUT_MS);
        setPhotos((prev) => [...prev, photo]);
      } catch {
        skipped.push(source?.name || source?.fileName || 'a photo');
      } finally {
        setPreparing((n) => n - 1);
      }
    }

    if (skipped.length) {
      const names = skipped.slice(0, 3).join(', ') + (skipped.length > 3 ? ` and ${skipped.length - 3} more` : '');
      setError(
        `${skipped.length} ${skipped.length === 1 ? 'photo' : 'photos'} couldn’t be read and ${
          skipped.length === 1 ? 'was' : 'were'
        } skipped (${names}). Try adding ${skipped.length === 1 ? 'it' : 'them'} again on ${skipped.length === 1 ? 'its' : 'their'} own.`
      );
    }
  }, []);

  const removePhoto = useCallback((id) => {
    setPhotos((prev) => {
      const gone = prev.find((p) => p.id === id);
      if (gone) releasePhoto(gone);
      return prev.filter((p) => p.id !== id);
    });
    setResults(null);
  }, []);

  const clearAll = useCallback(() => {
    abortRef.current?.abort();
    setPhotos((prev) => {
      prev.forEach(releasePhoto);
      return [];
    });
    setResults(null);
    setError('');
  }, []);

  /** @returns {Promise<boolean>} true when a curation completed */
  const analyze = useCallback(async () => {
    if (photos.length === 0 || loading) return false;
    const controller = new AbortController();
    abortRef.current = controller;
    setError('');
    setResults(null);
    setProgress({ stage: 'score', done: 0, total: photos.length, fraction: 0.02 });
    // Requests run in parallel: once the run ends (done, failed or cancelled), late progress from a
    // request still in flight must not reopen the progress sheet.
    let ended = false;
    try {
      const result = await curate({
        api,
        photos,
        mood,
        note: note.trim(),
        includeBlurry,
        prefer: photos.flatMap((p, i) => (preferredIds.has(p.id) ? [i] : [])),
        detailOf: prepareDetail,
        count: targetCount,
        signal: controller.signal,
        onProgress: (p) => !ended && !controller.signal.aborted && setProgress(toProgress(p)),
      });
      if (controller.signal.aborted) return false;
      setResults(result);
      return true;
    } catch (err) {
      controller.abort(); // stop the other in-flight requests (no wasted AI quota)
      if (err?.name !== 'AbortError') setError(err.message);
      return false;
    } finally {
      ended = true;
      if (abortRef.current === controller) abortRef.current = null;
      setProgress(null);
    }
  }, [api, photos, mood, note, includeBlurry, preferredIds, targetCount, loading]);

  /** Make `id` the shot sent for its look-alike group (`groupIds`: every photo in that group). */
  const preferPhoto = useCallback((id, groupIds = []) => {
    setPreferredIds((prev) => {
      const next = new Set([...prev].filter((p) => !groupIds.includes(p)));
      next.add(id);
      return next;
    });
  }, []);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setProgress(null);
  }, []);

  /** A different mix from the same shortlist: one selection request, scores and captions kept.
   *  Doesn't count as a new curation. */
  const rerollPicks = useCallback(async ({ reason = '', relax = [] } = {}) => {
    if (!results || rerolling) return;
    setRerolling(true);
    setError('');
    try {
      const { selectedIndices, review, momentOf, momentCount } = await reroll({
        api,
        photos,
        results,
        count: results.selectedIndices.length,
        mood,
        note: note.trim(),
        reason: reason.trim(),
        relax,
        detailOf: prepareDetail,
      });
      setResults((prev) =>
        prev ? { ...prev, selectedIndices, review, momentOf, momentCount, relax, rerolls: (prev.rerolls ?? 0) + 1 } : prev
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setRerolling(false);
    }
  }, [api, photos, results, rerolling, mood, note]);

  /** Quick swap / remove on the results (free: no AI). */
  const swapResultPick = useCallback(
    (index) => {
      if (!results) return false;
      const next = swapPick({ photos, results, index });
      if (!next) return null;
      // a photo you swapped away doesn't come back in later swaps or replacements
      setResults((prev) =>
        prev ? { ...prev, selectedIndices: next, rejected: [...new Set([...(prev.rejected ?? []), index])] } : prev
      );
      return next[results.selectedIndices.indexOf(index)]; // the photo now in that slot
    },
    [photos, results]
  );
  const removeResultPicks = useCallback((indices) => {
    setResults((prev) => {
      if (!prev) return prev;
      const left = prev.selectedIndices.filter((i) => !indices.includes(i));
      if (!left.length) return prev; // always keep at least one
      return { ...prev, selectedIndices: left, rejected: [...new Set([...(prev.rejected ?? []), ...indices])] };
    });
  }, []);
  const removeResultPick = useCallback((index) => removeResultPicks([index]), [removeResultPicks]);

  /** Replace several picks at once (free selection; only the newcomers get the final check). */
  const replaceResultPicks = useCallback(
    async (indices) => {
      if (!results || replacing || !indices.length) return 0;
      setReplacing(true);
      setError('');
      try {
        const r = await replacePicks({ api, photos, results, indices, detailOf: prepareDetail });
        setResults((prev) => (prev ? { ...prev, selectedIndices: r.selectedIndices, rejected: r.rejected, review: r.review } : prev));
        return r.replacedCount;
      } catch (err) {
        setError(err.message);
        return 0;
      } finally {
        setReplacing(false);
      }
    },
    [api, photos, results, replacing]
  );

  /** Fresh captions & songs for the current selection, without re-scoring. */
  const newCaptions = useCallback(async () => {
    if (!results || recaptioning) return;
    setRecaptioning(true);
    setError('');
    try {
      const { captions, songs, draft } = await recaption({
        api,
        photos,
        selectedIndices: results.selectedIndices,
        scores: results.scores,
        mood,
        note: note.trim(),
      });
      setResults((r) => (r ? { ...r, captions, songs, draft: draft || '' } : r));
    } catch (err) {
      setError(err.message);
    } finally {
      setRecaptioning(false);
    }
  }, [api, photos, results, mood, note, recaptioning]);

  const startOver = useCallback(() => {
    setResults(null);
    setError('');
  }, []);

  return {
    photos,
    preparing,
    prepareProgress: prepareTotal ? { done: prepareTotal - preparing, total: prepareTotal } : null,
    mood,
    setMood,
    note,
    setNote,
    includeBlurry,
    setIncludeBlurry,
    preferredIds,
    preferPhoto,
    targetCount,
    setTargetCount,
    maxCount,
    loading,
    progress,
    results,
    recaptioning,
    error,
    dismissError: () => setError(''),
    addPhotos,
    removePhoto,
    clearAll,
    analyze,
    cancel,
    newCaptions,
    rerolling,
    rerollPicks,
    swapResultPick,
    removeResultPick,
    removeResultPicks,
    replaceResultPicks,
    replacing,
    startOver,
  };
}
