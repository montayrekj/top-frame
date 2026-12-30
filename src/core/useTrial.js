// Plan accounting, kept on the device (no accounts yet). Portable: uses the storage adapter.
//   Free: FREE_CURATIONS curations, every feature.
//   Pro (billing not live yet): metered by photos — PRO_MONTHLY_PHOTOS a calendar month, any number of runs.
import { useCallback } from 'react';
import { FREE_CURATIONS, PRO_MONTHLY_PHOTOS } from './config';
import { useStoredState } from './useStoredState';

const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export function useTrial() {
  const [usedRaw, setUsedRaw] = useStoredState('topframe.curationsUsed', '0');
  // "<YYYY-MM>:<photos>" — photos curated this calendar month (what Pro is metered on).
  const [monthRaw, setMonthRaw] = useStoredState('topframe.photosThisMonth', '');
  const used = Math.max(0, parseInt(usedRaw, 10) || 0);
  const [storedMonth, storedPhotos] = String(monthRaw).split(':');
  const photosThisMonth = storedMonth === monthKey() ? Math.max(0, parseInt(storedPhotos, 10) || 0) : 0;

  const isPro = false; // flips on once billing exists
  const remaining = isPro ? Infinity : Math.max(0, FREE_CURATIONS - used);
  const photosLeft = isPro ? Math.max(0, PRO_MONTHLY_PHOTOS - photosThisMonth) : Infinity;

  /** Can a roll of `rollSize` photos be curated on the current plan? */
  const canCurateRoll = (rollSize) => (isPro ? rollSize <= photosLeft : remaining > 0);

  const recordCuration = useCallback(
    (rollSize = 0) => {
      setUsedRaw((prev) => String((parseInt(prev, 10) || 0) + 1));
      setMonthRaw((prev) => {
        const [m, n] = String(prev).split(':');
        const base = m === monthKey() ? parseInt(n, 10) || 0 : 0;
        return `${monthKey()}:${base + rollSize}`;
      });
    },
    [setUsedRaw, setMonthRaw]
  );

  return {
    used,
    remaining,
    isPro,
    canCurate: isPro ? photosLeft > 0 : remaining > 0,
    canCurateRoll,
    photosThisMonth,
    photosLeft,
    recordCuration,
  };
}
