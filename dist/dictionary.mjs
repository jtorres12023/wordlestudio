// Fetch only the active puzzle's word length, from assets shipped with the app.
export function createDictionaryLoader(fetchWords = (...args) => fetch(...args)) {
  const cache = new Map();
  return function loadDictionary(length) {
    if (!Number.isInteger(length) || length < 3 || length > 10) {
      return Promise.reject(new Error('Unsupported word length'));
    }
    if (!cache.has(length)) {
      const request = (async () => {
        const response = await fetchWords(new URL(`./dictionaries/${length}.txt`, import.meta.url));
        if (!response.ok) throw new Error('Dictionary unavailable');
        const words = (await response.text()).trim().split(/\r?\n/);
        const pattern = new RegExp(`^[A-Z]{${length}}$`);
        if (!words.length || !words.every(word => pattern.test(word))) {
          throw new Error('Invalid dictionary');
        }
        return new Set(words);
      })().catch(error => {
        cache.delete(length); // A failed request must be retryable.
        throw error;
      });
      cache.set(length, request);
    }
    return cache.get(length);
  };
}

export const loadDictionary = createDictionaryLoader();

export function isAllowedGuess(answer, guess, dictionary) {
  return /^[A-Z]+$/.test(guess) && guess.length === answer.length &&
    (guess === answer || dictionary?.has(guess) === true);
}
