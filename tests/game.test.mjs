// Exercise actual app handlers with a minimal DOM, storage, and bundled word files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { encodePuzzle } from '../dist/core.mjs';
import { loadDictionary } from '../dist/dictionary.mjs';

class Element {
  constructor() {
    this.value='';this.textContent='';this.hidden=false;this.open=false;this.children=[];
    const classes=new Set();
    this.classList={add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c),toggle:(c,on)=>on?classes.add(c):classes.delete(c)};
    this.style={setProperty(){}};
  }
  setAttribute() {}
  addEventListener() {}
  append(...nodes) {this.children.push(...nodes);}
  replaceChildren(...nodes) {this.children=nodes;}
}

test('game rejects unknown words without spending attempts, then accepts dictionary guesses and a custom answer', async () => {
  const nodes=new Map(), events=new Map(), storage=new Map();
  const get=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
  get('attempts').value='6';get('color-theme').value='classic';get('play').hidden=true;
  globalThis.document={getElementById:get,createElement:()=>new Element(),body:new Element(),querySelector:()=>new Element(),querySelectorAll:()=>[],addEventListener:(name,fn)=>events.set(name,fn)};
  globalThis.window={scrollTo(){},addEventListener(){}};
  const puzzle={id:'custom',word:'XQZJK',title:'Custom answer',hint:'',attempts:6,theme:'classic'};
  globalThis.location={hash:'#p='+encodePuzzle(puzzle),pathname:'/wordlestudio/',search:'',origin:'http://localhost'};
  globalThis.history={replaceState(){}};
  globalThis.localStorage={getItem:key=>storage.get(key) || null,setItem:(key,value)=>storage.set(key,value)};
  globalThis.fetch=async url=>({ok:true,text:()=>readFile(url,'utf8')});
  const realTimeout=globalThis.setTimeout;
  globalThis.setTimeout=(...args)=>realTimeout(...args).unref();
  await import('../dist/app.js');
  await loadDictionary(5);
  const key=letter=>events.get('keydown')({key:letter,target:{tagName:'DIV'},preventDefault(){}});
  const type=word=>{for(const letter of word)key(letter);};
  const flush=()=>new Promise(resolve=>setImmediate(resolve));

  type('ZZZZZ');key('Enter');await flush();
  assert.match(get('toast').textContent,/Not in the word list/);
  assert.equal(get('game-message').textContent,'1 of 6 guesses');
  assert.equal([...storage.keys()].length,0);
  assert.equal(get('game-board').children.slice(0,5).map(t=>t.textContent).join(''),'ZZZZZ');

  for(let i=0;i<5;i++)key('Backspace');
  type('CRANE');key('Enter');key('Enter');await flush();
  assert.equal(get('game-message').textContent,'2 of 6 guesses');
  assert.deepEqual(JSON.parse([...storage.values()][0]),['CRANE']);

  type('XQZJK');key('Enter');await flush();
  assert.match(get('game-message').textContent,/You found it! 2 \/ 6/);
  assert.deepEqual(JSON.parse([...storage.values()][0]),['CRANE','XQZJK']);
});
