import {scoreGuess, validPuzzle, encodePuzzle, decodePuzzle} from './core.mjs';
import {loadDictionary, isAllowedGuess} from './dictionary.mjs';
const $ = id => document.getElementById(id);
const KEY = 'wordle-studio-library-v1';
let library = [], current = null, guesses = [], typed = '', done = false, editing = null, toastTimer;
let pendingSubmission = null;
try { library = JSON.parse(localStorage.getItem(KEY) || '[]').filter(validPuzzle); } catch { library = []; }
function toast(message) { $('toast').textContent = message; $('toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 3500); }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(library)); return true; } catch { toast('Browser storage is unavailable. Export your library to keep it.'); return false; } }
function updateCount() { $('library-count').textContent = library.length; }
function show(view) {
  for (const id of ['studio','library','play']) $(id).hidden = id !== view;
  $('create-nav').classList.toggle('active', view === 'studio'); $('library-nav').classList.toggle('active', view === 'library');
  document.body.classList.toggle('accessible', view === 'play' ? current?.theme === 'accessible' : $('color-theme').value === 'accessible');
  if (view !== 'play') { document.body.classList.remove('presenting'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); history.replaceState(null,'',location.pathname + location.search); }
  if (view === 'library') renderLibrary();
}
function tile(letter = '', state = '') { const el = document.createElement('div'); el.className = `tile ${state}`; el.textContent = letter; el.setAttribute('aria-label', letter ? `${letter}${state ? ', ' + ({correct:'right spot',present:'wrong spot',absent:'not in word',filled:'not submitted'}[state] || state) : ''}` : 'Empty'); return el; }
function puzzleTitle(puzzle) {
  return puzzle.title === 'Your custom Wordle' ? '' : puzzle.title;
}
function preview() {
  const length = $('secret').value.length || 5, attempts = +$('attempts').value;
  const title = $('puzzle-title').value.trim();
  $('preview-title').textContent = title;
  $('preview-title').hidden = !title;
  $('preview-subtitle').textContent = `${length} letters · ${attempts} guesses`;
  const board = $('preview-board'); board.style.setProperty('--length',length); board.replaceChildren();
  for (let row = 0; row < attempts; row++) for (let col = 0; col < length; col++) board.append(tile(row === 0 ? ('WORDS'.padEnd(length,'?'))[col] : '', row === 0 ? ['correct','absent','present','absent','correct'][col % 5] : ''));
  document.body.classList.toggle('accessible', $('color-theme').value === 'accessible');
}
function draft() {
  $('secret').value = $('secret').value.trim().toUpperCase();
  if (!$('builder-form').reportValidity()) return null;
  return {id: editing || crypto.randomUUID(), title: $('puzzle-title').value.trim(), word: $('secret').value, attempts: +$('attempts').value, theme: $('color-theme').value, hint: $('hint').value.trim()};
}
$('builder-form').addEventListener('input', preview);
$('builder-form').addEventListener('change', preview);
$('builder-form').addEventListener('submit', e => { e.preventDefault(); const p = draft(); if (!p) return; const i = library.findIndex(x => x.id === p.id); if (i >= 0) library[i] = p; else library.unshift(p); const saved = persist(); updateCount(); editing = null; $('builder-form').reset(); $('secret').type = 'password'; $('toggle-secret').textContent = 'Show'; preview(); show('library'); if (saved) toast('Puzzle saved. Time to get guessing.'); });
$('play-draft').onclick = () => { const p = draft(); if (p) start(p); };
$('toggle-secret').onclick = () => { const hide = $('secret').type === 'text'; $('secret').type = hide ? 'password' : 'text'; $('toggle-secret').textContent = hide ? 'Show' : 'Hide'; $('toggle-secret').setAttribute('aria-label', hide ? 'Show secret word' : 'Hide secret word'); };
$('create-nav').onclick = () => show('studio'); $('library-nav').onclick = () => show('library');
document.querySelector('.brand').onclick = e => {e.preventDefault();show('studio');};
$('new-puzzle').onclick = () => {editing = null; $('builder-form').reset(); preview(); show('studio'); $('secret').focus();};
function button(label, action, className='secondary') { const b = document.createElement('button'); b.type='button'; b.textContent=label; b.className=`button ${className}`; b.onclick=action; return b; }
function renderLibrary() {
  updateCount(); $('library-summary').textContent = `${library.length} saved puzzle${library.length === 1 ? '' : 's'}`;
  const list = $('puzzle-list'); list.replaceChildren();
  if (!library.length) { const empty = document.createElement('p'); empty.className='empty card'; empty.textContent='Your next great puzzle belongs here. Create your first one to get started.'; list.append(empty); }
  for (const p of library) {
    const card = document.createElement('article'); card.className='puzzle-card card';
    const title = document.createElement('h2'); title.textContent=puzzleTitle(p) || 'Untitled puzzle';
    const desc = document.createElement('p'); desc.textContent=`${p.word.length} letters · ${p.attempts} guesses${p.hint ? ' · Hint included' : ''}`;
    const actions = document.createElement('div'); actions.className='card-actions'; actions.append(button('Play & display',() => start(p),'primary'),button('Copy link',() => share(p)));
    const minor = document.createElement('div'); minor.className='minor-actions';
    const edit=button('Edit',() => { editing=p.id; $('puzzle-title').value=puzzleTitle(p); $('secret').value=p.word; $('secret').type='password'; $('toggle-secret').textContent='Show'; $('hint').value=p.hint; $('attempts').value=p.attempts; $('color-theme').value=p.theme; preview();show('studio'); },'text-button'); edit.className='text-button';
    const del=button('Delete',() => { if (confirm(`Delete “${puzzleTitle(p) || 'Untitled puzzle'}”?`)) { library=library.filter(x => x.id !== p.id); persist();renderLibrary(); } }); del.className='text-button danger'; minor.append(edit,del);
    card.append(title,desc,actions,minor);list.append(card);
  }
}
function playKey(p) { return `wordle-studio-progress:${encodePuzzle(p)}`; }
function saveProgress() { try { localStorage.setItem(playKey(current),JSON.stringify(guesses)); } catch {} }
function start(p, fresh=false) {
  current=p; guesses=[];typed='';done=false;
  pendingSubmission = null;
  loadDictionary(p.word.length).catch(() => {}); // Warm the cache; Enter retries if needed.
  if (!fresh) try { const saved=JSON.parse(localStorage.getItem(playKey(p)) || '[]'); if (Array.isArray(saved) && saved.length <= p.attempts && saved.every(g => typeof g === 'string' && new RegExp(`^[A-Z]{${p.word.length}}$`).test(g))) { const win = saved.indexOf(p.word); guesses=win >= 0 ? saved.slice(0,win+1) : saved; } } catch {}
  done=guesses.includes(p.word) || guesses.length >= p.attempts;
  $('game-title').textContent=puzzleTitle(p); $('game-title').hidden=!puzzleTitle(p); $('game-description').textContent=`Guess the ${p.word.length}-letter word in ${p.attempts} tries.`;
  $('show-hint').hidden=!p.hint; $('game-hint').hidden=true; $('game-hint').textContent=p.hint;
  history.replaceState(null,'',`#p=${encodePuzzle(p)}`); show('play'); renderGame(); window.scrollTo({top:0,behavior:'instant'});
}
function renderGame() {
  const board=$('game-board'); board.replaceChildren();board.style.setProperty('--length',current.word.length);
  for (let row=0;row<current.attempts;row++) {const guess=guesses[row];const scores=guess?scoreGuess(current.word,guess):[];for(let col=0;col<current.word.length;col++) {const letter=guess?.[col] || (row === guesses.length ? typed[col] : '') || '';board.append(tile(letter,scores[col] || (letter?'filled':'')));}}
  const message = done ? guesses.at(-1) === current.word ? `You found it! ${guesses.length} / ${current.attempts} guesses.` : `The word was ${current.word}. A good challenge!` : `${guesses.length + 1} of ${current.attempts} guesses`;
  $('game-message').textContent=message; $('share-result').hidden=!done;
  const letterStates={}, rank={absent:1,present:2,correct:3};
  guesses.forEach(g => scoreGuess(current.word,g).forEach((state,i) => {if ((rank[state] || 0) > (rank[letterStates[g[i]]] || 0)) letterStates[g[i]]=state;}));
  $('keyboard').replaceChildren();
  for (const row of ['QWERTYUIOP','ASDFGHJKL','↵ZXCVBNM⌫']) {const div=document.createElement('div');div.className='key-row';for(const letter of row) {const b=document.createElement('button');b.type='button';b.className=`key ${letterStates[letter] || ''} ${'↵⌫'.includes(letter)?'wide':''}`;b.textContent=letter==='↵'?'ENTER':letter;b.setAttribute('aria-label',letter==='⌫'?'Backspace':letter==='↵'?'Submit guess':letter);b.disabled=done;b.onclick=() => input(letter==='↵'?'Enter':letter==='⌫'?'Backspace':letter);div.append(b);}$('keyboard').append(div);}
}
function input(key) {
  if (done || !current || $('help-dialog').open) return;
  if (key === 'Backspace') typed=typed.slice(0,-1);
  else if (key === 'Enter') { submitGuess(); return; }
  else if (/^[A-Za-z]$/.test(key) && typed.length<current.word.length) typed+=key.toUpperCase();
  else return;
  renderGame();
}
async function submitGuess() {
  if (pendingSubmission) return;
  if (typed.length !== current.word.length) { toast(`Enter ${current.word.length} letters first.`); return; }
  const submission = { puzzle: current, guess: typed, row: guesses.length };
  pendingSubmission = submission;
  try {
    // A creator's answer is always valid, including names outside the dictionary.
    const words = submission.guess === current.word ? null : await loadDictionary(current.word.length);
    // Ignore a completed lookup if the player switched puzzles or edited the row.
    if (pendingSubmission !== submission || current !== submission.puzzle || typed !== submission.guess || guesses.length !== submission.row || $('play').hidden) return;
    if (!isAllowedGuess(current.word, typed, words)) {
      toast('Not in the word list. Try another word.');
      return;
    }
    guesses.push(typed);
    done = typed === current.word || guesses.length >= current.attempts;
    typed = '';
    saveProgress();
    renderGame();
  } catch {
    if (pendingSubmission === submission && current === submission.puzzle && !$('play').hidden) {
      toast('Couldn’t load the word list. Press Enter to retry. No guess used.');
    }
  } finally {
    if (pendingSubmission === submission) pendingSubmission = null;
  }
}
document.addEventListener('keydown', e => {if ($('play').hidden || e.ctrlKey || e.metaKey || e.altKey || $('help-dialog').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;if (/^[A-Za-z]$/.test(e.key) || ['Enter','Backspace'].includes(e.key)) {if (e.key === 'Enter' && e.target.tagName === 'BUTTON' && !e.target.classList.contains('key')) return; e.preventDefault();input(e.key);}});
$('back').onclick=() => show('library');
$('restart').onclick=() => {if (!guesses.length && !typed || confirm('Clear your guesses and start this puzzle again?')) {try { localStorage.removeItem(playKey(current)); } catch {} start(current,true);}};
$('show-hint').onclick=() => { $('game-hint').hidden=!$('game-hint').hidden; $('show-hint').textContent=$('game-hint').hidden?'Need a hint?':'Hide hint'; };
async function copy(text, success) { try {await navigator.clipboard.writeText(text);toast(success);} catch {prompt('Copy this text:',text);} }
function share(p) {return copy(`${location.origin}${location.pathname}#p=${encodePuzzle(p)}`,'Play link copied.');}
$('share-play').onclick=() => share(current);
$('share-result').onclick=() => {const symbols={correct:current.theme==='accessible'?'🟦':'🟩',present:current.theme==='accessible'?'🟧':'🟨',absent:'⬜'};copy(`${puzzleTitle(current) || 'Wordle'} ${guesses.at(-1)===current.word?guesses.length:'X'}/${current.attempts}\n\n${guesses.map(g => scoreGuess(current.word,g).map(s => symbols[s]).join('')).join('\n')}\n\n${location.origin}${location.pathname}#p=${encodePuzzle(current)}`,'Spoiler-free results copied.');};
$('present').onclick=async () => {if(document.body.classList.contains('presenting')) {document.body.classList.remove('presenting');if(document.fullscreenElement) await document.exitFullscreen();} else {document.body.classList.add('presenting');try {await document.documentElement.requestFullscreen();} catch {toast('Display mode enabled. Use your browser’s full-screen control for a larger view.');}}$('present').textContent=document.body.classList.contains('presenting')?'Exit full screen':'Full screen';};
document.addEventListener('fullscreenchange',() => {if (!document.fullscreenElement) {document.body.classList.remove('presenting');$('present').textContent='Full screen';}});
$('help').onclick=() => $('help-dialog').showModal();document.querySelectorAll('.dialog-close').forEach(b => b.onclick=() => $('help-dialog').close());
$('export').onclick=() => {const url=URL.createObjectURL(new Blob([JSON.stringify(library,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='wordle-studio-puzzles.json';a.click();setTimeout(() => URL.revokeObjectURL(url),1000);};
$('import').onchange=async e => {const file=e.target.files[0];if(!file)return;try {if(file.size>1000000)throw Error();const list=JSON.parse(await file.text());if(!Array.isArray(list)||list.length>500||!list.every(validPuzzle))throw Error();for(const p of list) {const i=library.findIndex(x => x.id===p.id);if(i>=0)library[i]=p;else library.push(p);}const saved=persist();renderLibrary();if(saved)toast(`${list.length} puzzles imported.`);}catch {toast('Please choose a valid Wordle Studio library file under 1 MB.');}e.target.value='';};
function loadLink() {if(location.hash.startsWith('#p=')) {try {start(decodePuzzle(location.hash.slice(3)));}catch {show('studio');toast('That puzzle link is invalid. Try creating a new puzzle.');}}}
window.addEventListener('hashchange',loadLink);
updateCount();preview();loadLink();
