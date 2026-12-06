export function scoreGuess(answer, guess) {
  const result = Array(answer.length).fill('absent');
  const remaining = {};
  for (let i = 0; i < answer.length; i++) {
    if (answer[i] === guess[i]) result[i] = 'correct';
    else remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] !== 'correct' && remaining[guess[i]] > 0) {
      result[i] = 'present';
      remaining[guess[i]]--;
    }
  }
  return result;
}
export function validPuzzle(p) {
  return p && typeof p.id === 'string' && p.id.length < 100 && typeof p.word === 'string' && /^[A-Z]{3,10}$/.test(p.word) && typeof p.title === 'string' && p.title.length <= 70 && typeof p.hint === 'string' && p.hint.length <= 160 && Number.isInteger(p.attempts) && p.attempts >= 4 && p.attempts <= 8 && ['classic','accessible'].includes(p.theme);
}
export function encodePuzzle(p) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(p)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export function decodePuzzle(value) {
  if (value.length > 4000) throw new Error('Link is too long');
  const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0))));
  if (!validPuzzle(p)) throw new Error('Invalid puzzle');
  return p;
}
