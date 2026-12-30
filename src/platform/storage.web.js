// Web key-value storage. Async API to match React Native's AsyncStorage
// (storage.native.js would wrap @react-native-async-storage/async-storage).
// `getInitial` is a web-only sync read so the theme doesn't flash on load.

const safe = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

const storage = {
  getInitial: (key) => safe(() => localStorage.getItem(key)),
  getItem: async (key) => safe(() => localStorage.getItem(key)),
  setItem: async (key, value) => safe(() => localStorage.setItem(key, value)),
};

export default storage;
