// Web sharing. On phones the share sheet can hand photos straight to Instagram.
// Native equivalent: expo-sharing / react-native-share with the same exports.

async function toFile(photo, i) {
  const blob = await fetch(photo.uri).then((r) => r.blob());
  const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
  const base = (photo.name || `photo-${i + 1}`).replace(/\.[^.]+$/, '');
  return new File([blob], `${String(i + 1).padStart(2, '0')}-${base}.${ext}`, { type: blob.type || 'image/jpeg' });
}

/** True when this browser can share image files (most phones). */
export function canSharePhotos() {
  try {
    const probe = new File([new Blob(['x'], { type: 'image/jpeg' })], 'probe.jpg', { type: 'image/jpeg' });
    return Boolean(navigator.canShare?.({ files: [probe] }));
  } catch {
    return false;
  }
}

/**
 * Open the system share sheet with the photos (in carousel order).
 * @returns {Promise<'shared'|'cancelled'>}
 */
export async function sharePhotos(photos, text) {
  const files = await Promise.all(photos.map(toFile));
  try {
    await navigator.share({ files, text });
    return 'shared';
  } catch (err) {
    if (err?.name === 'AbortError') return 'cancelled';
    throw err;
  }
}

/** Download each photo (desktop fallback), numbered in carousel order. */
export async function savePhotos(photos) {
  const files = await Promise.all(photos.map(toFile));
  for (const file of files) {
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    await new Promise((r) => setTimeout(r, 150)); // browsers throttle rapid downloads
  }
}
