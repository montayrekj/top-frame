// API client. Uses only `fetch` + JSON, which behave the same in browsers and React Native.

/**
 * @param {{ baseUrl?: string }} options  '' on web (same origin); an absolute URL in a native app.
 */
export function createApiClient({ baseUrl = '' } = {}) {
  async function post(path, body, signal) {
    let response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      throw new Error('Can’t reach TopFrame right now. Check your connection and try again.');
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 413) throw new Error('That was too much to send in one go. Please try again.');
      throw new Error(data.error || `Something went wrong (${response.status}). Try again.`);
    }
    return data;
  }

  return {
    /** @returns {Promise<{ scores: {index:number, score:number}[] }>} */
    score: ({ photos, startIndex, mood, note }, signal) =>
      post('/api/score', { photos, startIndex, mood, note }, signal),
    /** @returns {Promise<{ selectedIndices: number[] }>} */
    select: ({ candidates, count, mood, note, previous, reason }, signal) =>
      post('/api/select', { candidates, count, mood, note, previous, reason }, signal),
    /** @returns {Promise<{ captions: object[], songs: object[], draft: string }>} */
    captions: ({ photos, mood, note, scenes }, signal) => post('/api/captions', { photos, mood, note, scenes }, signal),
    /** Final close look at photos about to be shown. @returns {Promise<{ reviews: {index:number, issues:string[]}[] }>} */
    review: ({ items, detail }, signal) => post('/api/review', { items, detail }, signal),
    /** Is this access key valid? @returns {Promise<{ valid: boolean }>} */
    checkAccess: (key, signal) => post('/api/access', { key }, signal),
  };
}
