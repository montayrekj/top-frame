import { useEffect, useState } from 'react';
import storage from '../platform/storage';

// useState that persists to the platform's key-value storage.
// The storage API is async so it maps directly onto React Native's AsyncStorage.
export function useStoredState(key, initialValue) {
  const [value, setValue] = useState(() => storage.getInitial?.(key) ?? initialValue);
  const [loaded, setLoaded] = useState(Boolean(storage.getInitial));

  useEffect(() => {
    if (loaded) return;
    let cancelled = false;
    storage.getItem(key).then((stored) => {
      if (cancelled) return;
      if (stored != null) setValue(stored);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [key, loaded]);

  useEffect(() => {
    if (loaded) storage.setItem(key, value);
  }, [key, value, loaded]);

  return [value, setValue];
}
