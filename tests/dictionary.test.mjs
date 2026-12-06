import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createDictionaryLoader, isAllowedGuess } from '../dist/dictionary.mjs';

const fileFetch = async url => ({ok:true, text:() => readFile(url, 'utf8')});

test('bundled dictionaries cover all puzzle lengths and reject nonsense', async () => {
  const load = createDictionaryLoader(fileFetch);
  for (const word of ['CAT','TREE','CRANE','GARDEN','JOURNEY','ELEPHANT','DISCOVERY','FRIENDSHIP']) {
    const words = await load(word.length);
    assert.ok(words.has(word), word);
    assert.ok(words.size > 1000);
    assert.ok([...words].every(w => w.length === word.length));
    assert.equal(isAllowedGuess('A'.repeat(word.length), 'Z'.repeat(word.length), words), false);
  }
  const words = await load(5);
  assert.equal(words.size, 15921);
  for (const guess of ['CRANE','SLATE','ALLEY','FAITH','APPLE']) {
    assert.equal(isAllowedGuess('TRUST',guess,words), true);
  }
  assert.equal(isAllowedGuess('APPLE','TREE',words),false);
  assert.equal(isAllowedGuess('APPLE','crane',words),false);
});

test('custom answer is always allowed without a dictionary', () => {
  assert.equal(isAllowedGuess('XQZJK','XQZJK',null),true);
  assert.equal(isAllowedGuess('APPLE','XQZJK',new Set()),false);
});

test('concurrent lookups share one request per length', async () => {
  let requests=0;
  const load=createDictionaryLoader(async () => {requests++;return {ok:true,text:async () => 'APPLE\nCRANE\n'};});
  const [a,b]=await Promise.all([load(5),load(5)]);
  assert.equal(a,b);
  assert.equal(await load(5),a);
  assert.equal(requests,1);
  await assert.rejects(load(11));
  assert.equal(requests,1);
});

test('failed or corrupt dictionary fetches can be retried', async () => {
  for (const failure of ['network','http','empty','html','wrong-length']) {
    let count=0;
    const load=createDictionaryLoader(async () => {
      if (++count === 1) {
        if(failure === 'network')throw new Error('Disconnected');
        return {ok:failure !== 'http',text:async () => ({empty:'',html:'<html>not found</html>','wrong-length':'CAT'}[failure] || '')};
      }
      return {ok:true,text:async () => 'APPLE\n'};
    });
    await assert.rejects(load(5));
    assert.ok((await load(5)).has('APPLE'));
    assert.equal(count,2);
  }
});
