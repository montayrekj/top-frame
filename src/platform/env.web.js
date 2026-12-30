// Web: same-origin by default. A native app would read e.g. process.env.EXPO_PUBLIC_API_BASE_URL.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';
