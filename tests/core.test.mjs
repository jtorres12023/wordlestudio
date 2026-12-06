import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreGuess, validPuzzle, encodePuzzle, decodePuzzle } from '../dist/core.mjs';
test('duplicate guesses cannot claim more copies than the answer contains', () => {
  assert.deepEqual(scoreGuess('APPLE','ALLEY'), ['correct','present','absent','present','absent']);
  assert.deepEqual(scoreGuess('APPLE','PUPPY'), ['present','absent','correct','absent','absent']);
  assert.deepEqual(scoreGuess('BANANA','AAAAAA'), ['absent','correct','absent','correct','absent','correct']);
});
test('correct placements consume copies before misplaced letters', () => {
  assert.deepEqual(scoreGuess('LEVEL','LEECH'), ['correct','correct','present','absent','absent']);
  assert.deepEqual(scoreGuess('FAITH','FAITH'), Array(5).fill('correct'));
});
test('share links preserve Unicode titles and all settings', () => {
  const p = {id:'test', word:'DISCOVERY', title:'Sunday’s challenge 🌿', hint:'Something new', attempts:8, theme:'accessible'};
  assert.equal(validPuzzle(p), true);
  assert.deepEqual(decodePuzzle(encodePuzzle(p)), p);
});
test('malformed links and invalid imported settings are rejected', () => {
  const p = {id:'test',word:'APPLE',title:'Test',hint:'',attempts:6,theme:'classic'};
  for (const edit of [{word:'A B'},{word:'abCdE'},{attempts:100},{theme:'unknown'},{title:'x'.repeat(71)}]) {
    assert.equal(validPuzzle({...p,...edit}),false);
    assert.throws(() => decodePuzzle(encodePuzzle({...p,...edit})));
  }
  assert.throws(() => decodePuzzle('not a puzzle'));
});
