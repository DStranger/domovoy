'use strict';
// Test script for /Users/dstranger/dev/domovoy/app.js
// Extracts the real data block from app.js and tests it plus copied pure logic.
const fs = require('fs');
const src = fs.readFileSync('/Users/dstranger/dev/domovoy/app.js', 'utf8');

// --- extract pure data block (consts only, no DOM) ---
const start = src.indexOf('const VOWELS');
const end = src.indexOf('/* ---------- state ----------');
if (start < 0 || end < 0) { console.error('DATA BLOCK NOT FOUND'); process.exit(1); }
const dataCode = src.slice(start, end);
const sandbox = {};
new Function('exports', dataCode +
  '\nexports.VOWELS=VOWELS; exports.WORDS_DATA=WORDS_DATA; exports.EXTRA_STRESS=EXTRA_STRESS;' +
  'exports.STRESS_DICT=STRESS_DICT; exports.DEFAULT_WORDS=DEFAULT_WORDS;' +
  'exports.CATEGORIES=CATEGORIES; exports.BOX_INTERVALS=BOX_INTERVALS;')(sandbox);
const { VOWELS, WORDS_DATA, STRESS_DICT, DEFAULT_WORDS, CATEGORIES, BOX_INTERVALS } = sandbox;

// --- copied pure logic (mirrors app.js) ---
let stats = {};
let retryQueue = [];
let stepCount = 0;
let lastServedRu = null;
let activeCat = 'все';
let words = DEFAULT_WORDS.map(w => Object.assign({}, w));
function saveStats() {}

// Port of rusyll (Avanesov sonority rules) - mirrors app.js splitSyllables.
function splitSyllables(word) {
  const token = String(word);
  if (token.includes('-')) {
    return token.split('-').filter(Boolean).flatMap(function (part) { return splitSyllables(part); });
  }
  if (token.length < 2) return [token];
  const SONANTS = 'рлмн';
  const SIGNS = 'ьъ';
  const isVowel = function (ch) { return VOWELS.includes(ch.toLowerCase()); };
  const isSonant = function (ch) { return SONANTS.includes(ch.toLowerCase()); };
  const isSign = function (ch) { return SIGNS.includes(ch.toLowerCase()); };
  const breaks = [];
  for (let i = 0; i < token.length; i++) {
    if (isVowel(token[i])) breaks.push(i + 1);
  }
  if (breaks.length < 2) return [token];
  for (let k = 0; k < breaks.length - 1; k++) {
    const indice = breaks[k];
    const letter = (token[indice] || '').toLowerCase();
    const next = (token.slice(indice + 1, indice + 2) || '').toLowerCase();
    if (isSonant(letter) && !isVowel(next) && letter !== next &&
        !(letter === 'р' && next === 'ж') && !isSign(next)) {
      breaks[k] += 1;
    } else if (isSonant(letter) && isSign(next)) {
      breaks[k] += 2;
    } else if (letter === 'й' && !isVowel(next)) {
      breaks[k] += 1;
    }
  }
  breaks.unshift(0);
  breaks.pop();
  const chips = [];
  for (let k = 0; k < breaks.length; k++) {
    const from = breaks[k];
    const to = k + 1 < breaks.length ? breaks[k + 1] : undefined;
    chips.push(token.slice(from, to));
  }
  return chips;
}
function chipsFor(w) {
  return Array.isArray(w.split) && w.split.length ? w.split : splitSyllables(w.ru);
}
function withMark(chip) {
  for (let i = 0; i < chip.length; i++) {
    if (VOWELS.indexOf(chip[i].toLowerCase()) !== -1) {
      return chip.slice(0, i + 1) + '\u0301' + chip.slice(i + 1);
    }
  }
  return chip;
}
function markedWord(w) {
  if (w.stress == null) return w.ru;
  return splitSyllables(w.ru).map((chip, i) => (i === w.stress ? withMark(chip) : chip)).join('');
}
function applyDict(w) {
  w.ru = String(w.ru || '').replace(/\u0301/g, '').trim();
  if (w.stress == null) {
    const key = w.ru.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(STRESS_DICT, key)) w.stress = STRESS_DICT[key];
  }
  if (!w.cat) w.cat = 'другое';
}
function eligibleStressWords() {
  return words.filter(function (w) {
    if (w.stress == null) return false;
    const n = splitSyllables(w.ru).length;
    return n >= 2 && w.stress < n;
  });
}
function recordResult(w, ok) {
  const st = stats[w.ru] || { box: 1, due: 0, seen: 0, ok: 0, fail: 0 };
  st.seen += 1;
  if (ok) {
    st.ok += 1;
    st.box = Math.min(st.box + 1, 5);
    st.due = Date.now() + BOX_INTERVALS[st.box];
  } else {
    st.fail += 1;
    st.box = Math.max(st.box - 1, 1);
    st.due = Date.now();
    enqueueRetry(w);
  }
  stats[w.ru] = st;
  saveStats();
}
function enqueueRetry(w) {
  if (!retryQueue.some(x => x.ru === w.ru)) {
    retryQueue.push({ ru: w.ru, emoji: w.emoji, cat: w.cat, stress: w.stress });
  }
}
function pickDueWord(list) {
  const now = Date.now();
  let pool = list.filter(w => w.ru !== lastServedRu);
  if (!pool.length) pool = list;
  const withSt = pool.map(w => ({ w: w, st: stats[w.ru] || null }));
  const due = withSt.filter(x => x.st && x.st.due <= now)
    .sort((a, b) => (a.st.box - b.st.box) || (a.st.due - b.st.due));
  if (due.length) return due[0].w;
  const unseen = withSt.filter(x => !x.st);
  if (unseen.length) return unseen[Math.floor(Math.random() * unseen.length)].w;
  const rest = withSt.slice().sort((a, b) => a.st.due - b.st.due);
  return rest[0].w;
}
function pickNextWord(list) {
  stepCount += 1;
  if (retryQueue.length > 0 && stepCount % 3 === 0) {
    for (let i = 0; i < retryQueue.length; i++) {
      const q = retryQueue[i];
      const real = list.find(x => x.ru === q.ru);
      if (real && real.ru !== lastServedRu) {
        retryQueue.splice(i, 1);
        lastServedRu = real.ru;
        return real;
      }
    }
  }
  const w = pickDueWord(list);
  lastServedRu = w.ru;
  return w;
}
function filterByCategory(list) {
  if (activeCat === 'все') return list.slice();
  return list.filter(w => (w.cat || 'другое') === activeCat);
}
function boxOf(w) {
  const st = stats[w.ru];
  return st ? st.box : 6;
}

// --- test harness ---
let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; } else { fail++; console.log('FAIL: ' + name + (detail ? ' :: ' + detail : '')); }
}
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 2000);

// A. data validation over ALL words
check('word count >= 120', WORDS_DATA.length >= 120, 'count=' + WORDS_DATA.length);
const catIds = CATEGORIES.map(c => c.id);
let dataOk = true, dataBad = '';
const seenRu = new Set();
for (const w of WORDS_DATA) {
  const chips = splitSyllables(w.ru);
  if (w.stress == null || w.stress < 0 || w.stress >= chips.length) { dataOk = false; dataBad = w.ru + ' stress=' + w.stress + ' chips=' + chips.length; break; }
  for (const chip of chips) {
    const vc = [...chip].filter(c => VOWELS.includes(c.toLowerCase())).length;
    if (vc !== 1) { dataOk = false; dataBad = w.ru + ' chip=' + chip + ' vowels=' + vc; break; }
  }
  if (STRESS_DICT[w.ru] !== w.stress) { dataOk = false; dataBad = w.ru + ' dict mismatch'; break; }
  if (!catIds.includes(w.cat)) { dataOk = false; dataBad = w.ru + ' bad cat=' + w.cat; break; }
  if (seenRu.has(w.ru)) { dataOk = false; dataBad = 'duplicate ' + w.ru; break; }
  seenRu.add(w.ru);
}
check('all words: valid stress, one vowel per chip, dict match, valid cat, no dupes', dataOk, dataBad);

// B. markedWord samples
check('marked молоко', markedWord({ ru: 'молоко', stress: 2 }) === 'молоко\u0301');
check('marked рыба', markedWord({ ru: 'рыба', stress: 0 }) === 'ры\u0301ба');
check('marked велосипед', markedWord({ ru: 'велосипед', stress: 3 }) === 'велосипе\u0301д', markedWord({ ru: 'велосипед', stress: 3 }));
check('marked пирамида', markedWord({ ru: 'пирамида', stress: 2 }) === 'пирами\u0301да', markedWord({ ru: 'пирамида', stress: 2 }));

// C. recordResult box transitions
const wA = { ru: 'тестA', emoji: '', cat: 'другое', stress: 0 };
stats = {}; retryQueue = [];
recordResult(wA, true);
check('ok from box1 -> box2, due +1d', stats[wA.ru].box === 2 && near(stats[wA.ru].due - Date.now(), BOX_INTERVALS[2]), JSON.stringify(stats[wA.ru]));
recordResult(wA, true);
check('ok -> box3, due +3d', stats[wA.ru].box === 3 && near(stats[wA.ru].due - Date.now(), BOX_INTERVALS[3]));
recordResult(wA, false);
check('fail -> box2, due now, retry queued', stats[wA.ru].box === 2 && stats[wA.ru].due <= Date.now() + 1000 && retryQueue.some(q => q.ru === wA.ru), JSON.stringify(stats[wA.ru]));
const wB = { ru: 'тестB', emoji: '', cat: 'другое', stress: 0 };
recordResult(wB, false);
check('fail at box1 stays box1', stats[wB.ru].box === 1);
stats[wA.ru].box = 5;
recordResult(wA, true);
check('ok at box5 stays 5, due +30d', stats[wA.ru].box === 5 && near(stats[wA.ru].due - Date.now(), BOX_INTERVALS[5]));
check('enqueueRetry dedupes', (enqueueRetry(wA), enqueueRetry(wA), retryQueue.filter(q => q.ru === wA.ru).length === 1));

// D. pickDueWord ordering
const mk = ru => ({ ru: ru, emoji: '', cat: 'другое', stress: 0 });
const list = [mk('A'), mk('B'), mk('C'), mk('D')];
const past = Date.now() - 100000, future = Date.now() + 100000000;
stats = { A: { box: 1, due: past, seen: 1, ok: 0, fail: 1 }, B: { box: 3, due: past, seen: 1, ok: 1, fail: 0 }, D: { box: 2, due: future, seen: 1, ok: 1, fail: 0 } };
lastServedRu = null;
check('due-first, lowest box first -> A', pickDueWord(list).ru === 'A');
lastServedRu = 'A';
check('excludes last served -> B', pickDueWord(list).ru === 'B');
stats = {};
lastServedRu = null;
const unseenPick = pickDueWord(list);
check('no stats -> picks an unseen word', !stats[unseenPick.ru], unseenPick.ru);
stats = { A: { box: 2, due: future + 5000, seen: 1, ok: 1, fail: 0 }, B: { box: 2, due: future, seen: 1, ok: 1, fail: 0 }, C: { box: 2, due: future + 9000, seen: 1, ok: 1, fail: 0 }, D: { box: 2, due: future + 7000, seen: 1, ok: 1, fail: 0 } };
check('all future -> earliest due (B)', pickDueWord(list).ru === 'B');

// E. pickNextWord retry queue every 3rd step
stats = {}; retryQueue = []; stepCount = 2; lastServedRu = null;
enqueueRetry(mk('B'));
const picked = pickNextWord(list);
check('retry queue served on 3rd step', picked.ru === 'B' && retryQueue.length === 0, picked.ru);
stepCount = 0; retryQueue = []; lastServedRu = null;
stats = { A: { box: 1, due: past, seen: 1, ok: 0, fail: 1 } };
enqueueRetry(mk('B'));
const picked2 = pickNextWord(list);
check('non-3rd step ignores queue, serves due word', picked2.ru === 'A' && retryQueue.length === 1, picked2.ru);

// F. filterByCategory
activeCat = 'еда';
const foodOnly = filterByCategory(words);
check('filter еда -> only еда', foodOnly.length > 0 && foodOnly.every(w => w.cat === 'еда'), 'n=' + foodOnly.length);
activeCat = 'все';
check('filter все -> all', filterByCategory(words).length === words.length);

// G. boxOf
stats = {};
check('boxOf new word = 6', boxOf(mk('X')) === 6);
stats = { X: { box: 3, due: 0, seen: 1, ok: 1, fail: 0 } };
check('boxOf tracked word = box', boxOf(mk('X')) === 3);

// H. eligibleStressWords on real data
words = DEFAULT_WORDS.map(w => Object.assign({}, w));
const elig = eligibleStressWords();
check('eligible excludes single-syllable words', !elig.some(w => ['брат', 'сын', 'слон', 'суп', 'дом', 'мяч'].includes(w.ru)));
check('eligible count >= 100', elig.length >= 100, 'n=' + elig.length);
check('eligible all have stress and >=2 chips', elig.every(w => w.stress != null && splitSyllables(w.ru).length >= 2));

// I. applyDict migration
stats = {};
const wM = { ru: 'молоко\u0301' };
applyDict(wM);
check('applyDict strips mark + fills stress + cat', wM.ru === 'молоко' && wM.stress === 2 && wM.cat === 'другое', JSON.stringify(wM));
const wU = { ru: 'незнакомоеслово' };
applyDict(wU);
check('applyDict unknown word: stress null, cat другие', wU.stress == null && wU.cat === 'другое');

// --- Golden test: JS port must reproduce rusyll (Python) exactly for every word ---
const expectedSplits = JSON.parse(fs.readFileSync(__dirname + '/rusyll-expected.json', 'utf8'));
let goldenOk = true, goldenBad = '';
for (const w of WORDS_DATA) {
  const exp = expectedSplits[w.ru];
  const got = splitSyllables(w.ru);
  if (!exp || JSON.stringify(got) !== JSON.stringify(exp)) {
    goldenOk = false;
    goldenBad = w.ru + ' got=' + JSON.stringify(got) + ' expected=' + JSON.stringify(exp);
    break;
  }
}
check('golden: JS splitter matches rusyll for all ' + WORDS_DATA.length + ' words', goldenOk, goldenBad);

// --- Stress mapping invariant with the new splitter ---
let mapOk = true, mapBad = '';
for (const w of WORDS_DATA) {
  const chips = splitSyllables(w.ru);
  let count = -1, found = -1;
  chips.forEach((ch, ci) => {
    for (const c of ch) {
      if (VOWELS.includes(c.toLowerCase())) {
        count++;
        if (count === w.stress) found = ci;
      }
    }
  });
  if (found !== w.stress) { mapOk = false; mapBad = w.ru + ' stressed vowel in chip ' + found + ', expected chip ' + w.stress; break; }
}
check('stressed vowel sits in chip == stress index (all words)', mapOk, mapBad);

// --- Curated override mechanism ---
const wOverride = { ru: 'кошка', emoji: '🐱', cat: 'животные', stress: 0, split: ['кош', 'ка'] };
check('chipsFor uses curated split override', JSON.stringify(chipsFor(wOverride)) === JSON.stringify(['кош', 'ка']));
check('chipsFor falls back to algorithm without override', JSON.stringify(chipsFor({ ru: 'молоко', stress: 2 })) === JSON.stringify(splitSyllables('молоко')));

console.log('---');
console.log('PASS: ' + pass + '  FAIL: ' + fail);
process.exit(fail ? 1 : 0);
