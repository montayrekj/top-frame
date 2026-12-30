// Free-trial accounting, kept on the device (no accounts yet). Portable: uses the storage adapter.
import { useCallback } from 'react';
import { FREE_CURATIONS } from './config';
import { useStoredState } from './useStoredState';

export function useTrial() {
  const [usedRaw, setUsedRaw] = useStoredState('topframe.curationsUsed', '0');
  const used = Math.max(0, parseInt(usedRaw, 10) || 0);
  const isPro = false; // flips on once billing exists
  const remaining = isPro ? Infinity : Math.max(0, FREE_CURATIONS - used);

  const recordCuration = useCallback(() => {
    setUsedRaw((prev) => String((parseInt(prev, 10) || 0) + 1));
  }, [setUsedRaw]);

  return { used, remaining, isPro, canCurate: remaining > 0, recordCuration };
}
