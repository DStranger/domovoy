// Test script for the ES modules in js/.
// Imports the real data and syllable modules directly instead of extracting
// them from a monolithic app.js. The Leitner selection logic below mirrors
// js/app.js, which is DOM-bound and not importable in Node.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORDS_DATA, CATEGORIES } from '../js/words.js';
import { CASE_ITEMS, caseAnswerIsCorrect } from '../js/cases.js';
import { VOWELS, splitSyllables, chipsFor, markedWord } from '../js/syllables.js';
import { stripStressMarks, normalizeSpokenText, audioMapFromManifest, audioFileFor, audioUrl } from '../js/speech.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// --- copied pure logic (mirrors js/app.js) ---
let stats = {};
let retryQueue = [];
let stepCount = 0;
let lastServedRu = null;
let activeCat = 'все';
let words = WORDS_DATA.map(w => Object.assign({}, w));
function saveStats() {}
// Leitner box intervals (ms) — mirrors js/app.js.
const BOX_INTERVALS = { 1: 0, 2: 86400000, 3: 259200000, 4: 604800000, 5: 2592000000 };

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
  if (!catIds.includes(w.cat)) { dataOk = false; dataBad = w.ru + ' bad cat=' + w.cat; break; }
  if (seenRu.has(w.ru)) { dataOk = false; dataBad = 'duplicate ' + w.ru; break; }
  seenRu.add(w.ru);
}
check('all words: valid stress, one vowel per chip, valid cat, no dupes', dataOk, dataBad);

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
words = WORDS_DATA.map(w => Object.assign({}, w));
const elig = eligibleStressWords();
check('eligible excludes single-syllable words', !elig.some(w => ['брат', 'сын', 'слон', 'суп', 'дом', 'мяч'].includes(w.ru)));
check('eligible count >= 100', elig.length >= 100, 'n=' + elig.length);
check('eligible all have stress and >=2 chips', elig.every(w => w.stress != null && splitSyllables(w.ru).length >= 2));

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

// J. Reviewed stress golden: default word list entries.
const stressGolden = JSON.parse(fs.readFileSync(path.join(__dirname, 'stress-expected.json'), 'utf8'));
const allStressEntries = [];
const stressEntryKeys = new Set();
const duplicateStressKeys = [];
function addStressEntry(ru, stress, word) {
  if (stressEntryKeys.has(ru)) duplicateStressKeys.push(ru);
  stressEntryKeys.add(ru);
  allStressEntries.push({ ru: ru, stress: stress, word: word || { ru: ru, stress: stress } });
}
WORDS_DATA.forEach(w => addStressEntry(w.ru, w.stress, w));
const goldenKeys = Object.keys(stressGolden.words);
const missingGoldenKeys = allStressEntries.filter(e => !Object.prototype.hasOwnProperty.call(stressGolden.words, e.ru)).map(e => e.ru);
const extraGoldenKeys = goldenKeys.filter(ru => !stressEntryKeys.has(ru));
check('stress golden: 129 unique app entries with exact key coverage',
  allStressEntries.length === 129 && duplicateStressKeys.length === 0 &&
  missingGoldenKeys.length === 0 && extraGoldenKeys.length === 0 && goldenKeys.length === 129,
  'entries=' + allStressEntries.length + ' duplicates=' + duplicateStressKeys.join(',') +
  ' missing=' + missingGoldenKeys.join(',') + ' extra=' + extraGoldenKeys.join(','));
const unresolvedStress = goldenKeys.filter(ru => stressGolden.words[ru].stress == null);
check('stress golden: no unresolved entries', unresolvedStress.length === 0, unresolvedStress.join(','));

function validateStressEntries(entries, golden) {
  const values = [], marks = [], mappings = [];
  entries.forEach(function (entry) {
    const expected = golden.words[entry.ru];
    if (!expected) {
      values.push(entry.ru + ': missing golden entry');
      return;
    }
    if (expected.stress == null) values.push(entry.ru + ': unresolved golden entry');
    if (entry.stress !== expected.stress) {
      values.push(entry.ru + ': app=' + entry.stress + ' golden=' + expected.stress);
    }
    const word = { ru: entry.ru, stress: entry.stress, split: entry.word.split };
    const rendered = markedWord(word);
    if (rendered !== expected.marked) {
      marks.push(entry.ru + ': rendered=' + rendered + ' golden=' + expected.marked);
    }
    const chips = chipsFor(word);
    let ordinal = -1, found = -1;
    chips.forEach(function (chip, chipIndex) {
      let chipVowels = 0;
      for (const char of chip) {
        if (VOWELS.includes(char.toLowerCase())) {
          chipVowels += 1;
          ordinal += 1;
          if (ordinal === entry.stress) found = chipIndex;
        }
      }
      if (chipVowels !== 1) mappings.push(entry.ru + ': chip=' + chip + ' vowels=' + chipVowels);
    });
    if (found !== entry.stress) {
      mappings.push(entry.ru + ': stressed vowel maps to chip ' + found + ', expected ' + entry.stress);
    }
  });
  return { values: values, marks: marks, mappings: mappings };
}
const stressValidation = validateStressEntries(allStressEntries, stressGolden);
check('stress golden: app values match all 129 reviewed values', stressValidation.values.length === 0, stressValidation.values.join('; '));
check('stress golden: rendered marks match all 129 reviewed marks', stressValidation.marks.length === 0, stressValidation.marks.join('; '));
check('stress golden: one vowel per chip and vowel ordinal maps to chip index',
  stressValidation.mappings.length === 0, stressValidation.mappings.join('; '));

// A deliberate wrong value must produce errors; otherwise the golden checks
// above could be vacuous or compared against the wrong data.
const wrongStressEntries = allStressEntries.map(function (entry) {
  return { ru: entry.ru, stress: entry.stress, word: Object.assign({}, entry.word) };
});
const wrongTrava = wrongStressEntries.find(entry => entry.ru === 'трава');
wrongTrava.stress = 0;
wrongTrava.word.stress = 0;
const wrongStressValidation = validateStressEntries(wrongStressEntries, stressGolden);
check('stress golden negative control: wrong трава is rejected',
  wrongStressValidation.values.some(e => e.includes('трава')) &&
  wrongStressValidation.marks.some(e => e.includes('трава')),
  JSON.stringify(wrongStressValidation));

// L. Case-game content: curated data invariants over the real word data.
check('case items: curated set (1..40)', CASE_ITEMS.length >= 1 && CASE_ITEMS.length <= 40, 'n=' + CASE_ITEMS.length);
const CASE_NAME_STEMS = ['винительн', 'родительн', 'творительн', 'дательн', 'предложн', 'именительн', 'падеж'];
const wordByRu = {};
WORDS_DATA.forEach(function (w) { wordByRu[w.ru] = w; });
let caseDataOk = true, caseDataBad = '';
const caseIds = new Set();
CASE_ITEMS.forEach(function (it) {
  if (!caseDataOk) return;
  if (!it.id || caseIds.has(it.id)) { caseDataOk = false; caseDataBad = 'missing/duplicate id: ' + it.id; return; }
  caseIds.add(it.id);
  if (wordByRu[it.id]) { caseDataOk = false; caseDataBad = 'id collides with a word key: ' + it.id; return; }
  if (typeof it.frame !== 'string' || it.frame.split('___').length !== 2) { caseDataOk = false; caseDataBad = it.id + ': frame needs exactly one ___ blank'; return; }
  if (!Array.isArray(it.options) || it.options.length !== 3) { caseDataOk = false; caseDataBad = it.id + ': needs exactly 3 options'; return; }
  if (new Set(it.options).size !== it.options.length) { caseDataOk = false; caseDataBad = it.id + ': duplicate options'; return; }
  if (it.options.filter(function (o) { return o === it.answer; }).length !== 1) { caseDataOk = false; caseDataBad = it.id + ': answer must appear exactly once in options'; return; }
  const lemma = wordByRu[it.lemma];
  if (!lemma || lemma.emoji !== it.emoji) { caseDataOk = false; caseDataBad = it.id + ': lemma/emoji not matching the reviewed word list'; return; }
  const childText = (it.frame + ' ' + it.options.join(' ') + ' ' + it.answer + ' ' + it.id).toLowerCase();
  if (CASE_NAME_STEMS.some(function (n) { return childText.indexOf(n) !== -1; })) { caseDataOk = false; caseDataBad = it.id + ': grammatical case name in child-facing text'; return; }
  // Script consistency: child-facing text must be pure Cyrillic — catch
  // mixed-script typos like Latin "mish" + Cyrillic "ку" (a real bug that the
  // uniqueness/answer-presence checks above cannot see).
  if (/[A-Za-z]/.test(it.frame + ' ' + it.options.join(' ') + ' ' + it.answer + ' ' + it.lemma + ' ' + it.id)) { caseDataOk = false; caseDataBad = it.id + ': Latin characters mixed into Cyrillic text (script typo)'; return; }
});
check('case items: unique neutral ids, one blank, 3 unique options, answer present once, lemma+emoji match words, no case names',
  caseDataOk, caseDataBad);

// Negative control: the Latin detector must fire on a mixed-script string and
// stay quiet on clean Cyrillic — proves the in-loop script check is not vacuous.
check('case items script check negative control: flags Latin-mixed, ignores clean Cyrillic',
  /[A-Za-z]/.test('mishку') && !/[A-Za-z]/.test('мишку'));

// Real extracted answer-checking function: accepts the answer, rejects the rest.
check('case answer check: correct form accepted for every item',
  CASE_ITEMS.every(function (it) { return caseAnswerIsCorrect(it, it.answer); }));
check('case answer check: every distractor rejected',
  CASE_ITEMS.every(function (it) {
    return it.options.every(function (o) { return o === it.answer || !caseAnswerIsCorrect(it, o); });
  }));
check('case answer check negative control: a wrong form is rejected and the right one accepted',
  !caseAnswerIsCorrect({ answer: 'кашу' }, 'каша') && caseAnswerIsCorrect({ answer: 'кашу' }, 'кашу') &&
  !caseAnswerIsCorrect(null, 'кашу'));

// M. Case progress reuses the same Leitner scheduling (integration over the
// copied selection/result logic, keyed by the frame-based item ids).
stats = {}; retryQueue = []; stepCount = 0; lastServedRu = null;
const caseWords = CASE_ITEMS.map(function (it) {
  return { ru: it.id, emoji: it.emoji, cat: 'другое', stress: null };
});
const firstCase = pickNextWord(caseWords);
check('case progress: first pick is an unseen case item', !!firstCase && !stats[firstCase.ru], firstCase && firstCase.ru);
recordResult(firstCase, false);
check('case progress: wrong answer -> box 1, due now, retry queued',
  stats[firstCase.ru].box === 1 && stats[firstCase.ru].due <= Date.now() + 1000 &&
  retryQueue.some(function (q) { return q.ru === firstCase.ru; }), JSON.stringify(stats[firstCase.ru]));
recordResult(firstCase, true);
check('case progress: correct answer -> box 2, due +1d',
  stats[firstCase.ru].box === 2 && near(stats[firstCase.ru].due - Date.now(), BOX_INTERVALS[2]),
  JSON.stringify(stats[firstCase.ru]));

// N. Speech source selection (js/speech.js): pre-generated audio when the
// manifest has the word, speechSynthesis fallback otherwise. Uses a fake
// manifest — audio/manifest.json is generated and not committed.
check('speech: stress marks stripped for lookup',
  stripStressMarks('молоко\u0301') === 'молоко' && stripStressMarks('мама') === 'мама' &&
  stripStressMarks(42) === '42');
const fakeManifest = { words: [
  { ru: 'мама', file: 'мама.wav' },
  { ru: 'петух', file: 'петух.wav' },
  { ru: 'без-файла' },
  { file: 'без-слова.wav' },
  null,
] };
const speechMap = audioMapFromManifest(fakeManifest);
check('speech: manifest maps ru -> file, malformed entries skipped',
  speechMap.get('мама') === 'мама.wav' && speechMap.get('петух') === 'петух.wav' &&
  speechMap.size === 2 && audioMapFromManifest(null).size === 0);
check('speech: known word resolves to its audio file',
  audioFileFor('мама', speechMap) === 'мама.wav');
check('speech: stress-marked word resolves after stripping',
  audioFileFor('ма\u0301ма', speechMap) === 'мама.wav');
check('speech: sentence and unknown word fall back to synthesis (null)',
  audioFileFor('Я ем суп', speechMap) === null && audioFileFor('кошка', speechMap) === null);
check('speech: no manifest loaded -> fallback (null)',
  audioFileFor('мама', null) === null);
check('speech: audio URL is relative and URL-encoded',
  audioUrl('мама.wav') === 'audio/' + encodeURIComponent('мама.wav') &&
  audioUrl('мама.wav').indexOf('audio/%D0') === 0 && audioUrl('x.wav') === 'audio/x.wav');

// O. Case-game sentence lookup: normalized keys match what the app speaks
// (frame prefixes carry a trailing space; completed sentences are full text).
check('speech: spoken text normalized (trim, collapse whitespace, strip marks)',
  normalizeSpokenText('Я ем ') === 'Я ем' && normalizeSpokenText('  Я   ем\u0301  ') === 'Я ем' &&
  normalizeSpokenText('Нет') === 'Нет');
const caseManifest = { sentences: [
  { text: 'Я ем кашу', file: 'cases/ем-каша.wav', kind: 'sentence' },
  { text: 'Я ем', file: 'cases/prefix-Я-ем.wav', kind: 'prefix' },
  { text: 'без-файла', kind: 'sentence' },
] };
const caseMap = audioMapFromManifest(caseManifest);
check('speech: manifest sentences map normalized text -> file, malformed skipped',
  caseMap.get('Я ем кашу') === 'cases/ем-каша.wav' && caseMap.get('Я ем') === 'cases/prefix-Я-ем.wav' &&
  caseMap.size === 2);
check('speech: frame prefix with trailing space resolves (as btn-case-listen speaks it)',
  audioFileFor('Я ем ', caseMap) === 'cases/prefix-Я-ем.wav');
check('speech: completed sentence resolves',
  audioFileFor('Я ем кашу', caseMap) === 'cases/ем-каша.wav');
check('speech: unrecorded sentence still falls back (null)',
  audioFileFor('Я пью воду', caseMap) === null);

// Real dump output: every text the case game speaks must be unique per key
// and non-empty (guards the manifest key space the app looks up).
import { execFileSync } from 'node:child_process';
const dumped = JSON.parse(execFileSync('node', ['tests/dump-cases.js'], { cwd: path.resolve(__dirname, '..') }).toString());
check('case dump: 32 distinct sentences, one per item',
  dumped.sentences.length === CASE_ITEMS.length &&
  new Set(dumped.sentences.map((s) => s.text)).size === dumped.sentences.length);
check('case dump: prefixes non-empty, normalized, distinct',
  dumped.prefixes.length >= 1 && dumped.prefixes.every((p) => p.text && p.text === normalizeSpokenText(p.text)) &&
  new Set(dumped.prefixes.map((p) => p.text)).size === dumped.prefixes.length);

console.log('---');
console.log('PASS: ' + pass + '  FAIL: ' + fail);
process.exit(fail ? 1 : 0);
