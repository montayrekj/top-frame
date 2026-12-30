// Private access links can point at the landing page too: /?key=… saves the key for this device
// (same storage the app uses) and removes it from the address bar. Nothing on the page changes.
// The app re-checks the key with the server when it opens and quietly drops it if it isn't valid.
const params = new URLSearchParams(window.location.search);
const key = params.get('key')?.trim();
if (key) {
  try {
    localStorage.setItem('topframe.accessKey', key);
  } catch {
    // storage blocked (private mode): fall back to carrying the key in the app links
    document.querySelectorAll('a[href^="/curate/"]').forEach((a) => {
      a.href = `/curate/?key=${encodeURIComponent(key)}`;
    });
  }
  params.delete('key');
  const rest = params.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`);
}
