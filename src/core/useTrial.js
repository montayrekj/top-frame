// Plan accounting, kept on the device (no accounts yet). Portable: uses the storage adapter.
//   Free: FREE_CURATIONS curations, every feature.
//   Access key (e.g. family): unlimited curations. Validated by the server on redeem and on every
//     launch, so removing the key from the server's ACCESS_KEYS revokes it everywhere.
//   Pro (billing not live yet): metered by photos — PRO_MONTHLY_PHOTOS a calendar month, any number of runs.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FREE_CURATIONS, PRO_MONTHLY_PHOTOS } from './config';
import { useStoredState } from './useStoredState';
import { createApiClient } from './api';
import { API_BASE_URL } from '../platform/env';

const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export function useTrial() {
  const api = useMemo(() => createApiClient({ baseUrl: API_BASE_URL }), []);
  const [usedRaw, setUsedRaw] = useStoredState('topframe.curationsUsed', '0');
  // "<YYYY-MM>:<photos>" — photos curated this calendar month (what Pro is metered on).
  const [monthRaw, setMonthRaw] = useStoredState('topframe.photosThisMonth', '');
  // A redeemed access key; kept only while the server still accepts it.
  const [accessKey, setAccessKey] = useStoredState('topframe.accessKey', '');

  // Re-check a stored key on launch. A network failure keeps access (offline-friendly);
  // only an explicit "not valid" from the server removes it.
  useEffect(() => {
    if (!accessKey) return;
    let cancelled = false;
    api
      .checkAccess(accessKey)
      .then(({ valid }) => {
        if (!cancelled && valid === false) setAccessKey('');
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [api, accessKey, setAccessKey]);

  /** @returns {Promise<boolean>} true when the key was accepted and saved */
  const redeemKey = useCallback(
    async (key) => {
      const k = String(key ?? '').trim();
      if (!k) return false;
      const { valid } = await api.checkAccess(k);
      if (valid) setAccessKey(k);
      return Boolean(valid);
    },
    [api, setAccessKey]
  );

  const removeKey = useCallback(() => setAccessKey(''), [setAccessKey]);

  const used = Math.max(0, parseInt(usedRaw, 10) || 0);
  const [storedMonth, storedPhotos] = String(monthRaw).split(':');
  const photosThisMonth = storedMonth === monthKey() ? Math.max(0, parseInt(storedPhotos, 10) || 0) : 0;

  const hasKey = Boolean(accessKey);
  const isPro = false; // flips on once billing exists
  const unlimited = hasKey;
  const remaining = unlimited || isPro ? Infinity : Math.max(0, FREE_CURATIONS - used);
  const photosLeft = isPro && !unlimited ? Math.max(0, PRO_MONTHLY_PHOTOS - photosThisMonth) : Infinity;

  /** Can a roll of `rollSize` photos be curated on the current plan? */
  const canCurateRoll = (rollSize) => {
    if (unlimited) return true;
    if (isPro) return rollSize <= photosLeft;
    return remaining > 0;
  };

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
    unlimited,
    accessKey,
    redeemKey,
    removeKey,
    canCurate: unlimited || (isPro ? photosLeft > 0 : remaining > 0),
    canCurateRoll,
    photosThisMonth,
    photosLeft,
    recordCuration,
  };
}
