'use strict';
// Test script for the sibling app.js.
// Extracts the real data/storage/rendering blocks and tests them plus pure logic.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

// --- extract pure data block (consts only, no DOM) ---
const start = src.indexOf('const VOWELS');
const end = src.indexOf('/* ---------- state ----------');
if (start < 0 || end < 0) { console.error('DATA BLOCK NOT FOUND'); process.exit(1); }
const dataCode = src.slice(start, end);
const sandbox = {};
new Function('exports', dataCode +
  '\nexports.VOWELS=VOWELS; exports.WORDS_DATA=WORDS_DATA; exports.EXTRA_STRESS=EXTRA_STRESS;' +
  'exports.STRESS_DICT=STRESS_DICT; exports.DEFAULT_WORDS=DEFAULT_WORDS;' +
  'exports.STRESS_DATA_VERSION=STRESS_DATA_VERSION;' +
  'exports.LEGACY_STRESS_CORRECTIONS=LEGACY_STRESS_CORRECTIONS;' +
  'exports.migrateLegacyStress=migrateLegacyStress;' +
  'exports.CATEGORIES=CATEGORIES; exports.BOX_INTERVALS=BOX_INTERVALS;')(sandbox);
const { VOWELS, WORDS_DATA, EXTRA_STRESS, STRESS_DICT, DEFAULT_WORDS, CATEGORIES, BOX_INTERVALS,
  STRESS_DATA_VERSION, LEGACY_STRESS_CORRECTIONS, migrateLegacyStress } = sandbox;

// Extract the real pure word helpers as well, so golden rendering tests do not
// merely compare two copies of the same handwritten logic.
const pureStart = src.indexOf('function splitSyllables');
const pureEnd = src.indexOf('function eligibleStressWords', pureStart);
if (pureStart < 0 || pureEnd < 0) { console.error('PURE HELPERS NOT FOUND'); process.exit(1); }
const pureSandbox = {};
new Function('exports', dataCode + '\n' + src.slice(pureStart, pureEnd) +
  '\nexports.splitSyllables=splitSyllables; exports.chipsFor=chipsFor;' +
  'exports.markedWord=markedWord;')(pureSandbox);
const appSplitSyllables = pureSandbox.splitSyllables;
const appChipsFor = pureSandbox.chipsFor;
const appMarkedWord = pureSandbox.markedWord;

// Extract the real storage function with its actual constants and data. The
// state/DOM part of app.js is intentionally excluded.
const storageStart = src.indexOf('const STORAGE_WORDS');
const storageEnd = src.indexOf('const VOWELS');
const loadStart = src.indexOf('function loadWords()');
const loadEnd = src.indexOf('\nfunction saveWords()', loadStart);
if (storageStart < 0 || storageEnd < 0 || loadStart < 0 || loadEnd < 0) {
  console.error('STORAGE BLOCK NOT FOUND'); process.exit(1);
}
const storageCode = src.slice(storageStart, storageEnd) + dataCode + src.slice(loadStart, loadEnd);
function makeLoadWordsHarness(initial, options) {
  const values = Object.assign({}, initial);
  const opts = options || {};
  const localStorage = {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null;
    },
    setItem(key, value) {
      if (key === 'domovoy.words' && opts.failWordsWrites > 0) {
        opts.failWordsWrites -= 1;
        throw new Error('simulated storage failure');
      }
      values[key] = String(value);
    },
  };
  const box = {};
  new Function('localStorage', 'exports', storageCode +
    '\nexports.loadWords=loadWords; exports.DEFAULT_WORDS=DEFAULT_WORDS;')(localStorage, box);
  return { loadWords: box.loadWords, defaults: box.DEFAULT_WORDS, values: values };
}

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
  return chipsFor(w).map((chip, i) => (i === w.stress ? withMark(chip) : chip)).join('');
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

// J. Reviewed stress golden: defaults + bulk-add dictionary entries.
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
Object.keys(EXTRA_STRESS).forEach(ru => addStressEntry(ru, EXTRA_STRESS[ru], { ru: ru, stress: EXTRA_STRESS[ru] }));
const goldenKeys = Object.keys(stressGolden.words);
const missingGoldenKeys = allStressEntries.filter(e => !Object.prototype.hasOwnProperty.call(stressGolden.words, e.ru)).map(e => e.ru);
const extraGoldenKeys = goldenKeys.filter(ru => !stressEntryKeys.has(ru));
check('stress golden: 147 unique app entries with exact key coverage',
  allStressEntries.length === 147 && duplicateStressKeys.length === 0 &&
  missingGoldenKeys.length === 0 && extraGoldenKeys.length === 0 && goldenKeys.length === 147,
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
    const rendered = appMarkedWord(word);
    if (rendered !== expected.marked) {
      marks.push(entry.ru + ': rendered=' + rendered + ' golden=' + expected.marked);
    }
    const chips = appChipsFor(word);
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
check('stress golden: app values match all 147 reviewed values', stressValidation.values.length === 0, stressValidation.values.join('; '));
check('stress golden: rendered marks match all 147 reviewed marks', stressValidation.marks.length === 0, stressValidation.marks.join('; '));
check('stress golden: one vowel per chip and vowel ordinal maps to chip index',
  stressValidation.mappings.length === 0, stressValidation.mappings.join('; '));
check('extracted app splitter agrees with the test port', WORDS_DATA.every(function (w) {
  return JSON.stringify(appSplitSyllables(w.ru)) === JSON.stringify(splitSyllables(w.ru));
}));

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

// K. Real loadWords() migration tests with mocked localStorage.
function legacyRecord(ru, stress) {
  const d = DEFAULT_WORDS.find(w => w.ru === ru);
  return { ru: d.ru, emoji: d.emoji, cat: d.cat, stress: stress };
}
const legacyRecords = Object.keys(LEGACY_STRESS_CORRECTIONS).map(function (ru) {
  return legacyRecord(ru, LEGACY_STRESS_CORRECTIONS[ru].from);
});
const legacyHarness = makeLoadWordsHarness({ 'domovoy.words': JSON.stringify(legacyRecords) });
const migratedRecords = legacyHarness.loadWords();
const legacyErrors = [];
Object.keys(LEGACY_STRESS_CORRECTIONS).forEach(function (ru) {
  const got = migratedRecords.find(w => w.ru === ru);
  const expected = LEGACY_STRESS_CORRECTIONS[ru].to;
  if (!got || got.stress !== expected) legacyErrors.push(ru + ': ' + (got && got.stress) + ' != ' + expected);
});
check('loadWords: all five legacy stress corrections migrate', legacyErrors.length === 0, legacyErrors.join('; '));
const persistedLegacy = JSON.parse(legacyHarness.values['domovoy.words'] || '[]');
check('loadWords: corrected list and version are persisted',
  legacyHarness.values['domovoy.stressVersion'] === String(STRESS_DATA_VERSION) &&
  Object.keys(LEGACY_STRESS_CORRECTIONS).every(function (ru) {
    const got = persistedLegacy.find(w => w.ru === ru);
    return got && got.stress === LEGACY_STRESS_CORRECTIONS[ru].to;
  }));

const versionedRecords = [legacyRecord('трава', 0)];
const versionedHarness = makeLoadWordsHarness({
  'domovoy.words': JSON.stringify(versionedRecords),
  'domovoy.stressVersion': String(STRESS_DATA_VERSION),
});
const versionedResult = versionedHarness.loadWords();
check('loadWords: current version prevents re-migration',
  versionedResult[0].stress === 0 && versionedHarness.values['domovoy.words'] === JSON.stringify(versionedRecords));

const fallbackHarness = makeLoadWordsHarness({
  'domovoy.words': JSON.stringify([
    { ru: 'трава', emoji: '🌿', cat: 'природа', stress: null },
    { ru: 'незнакомоеслово', emoji: '', cat: 'другое', stress: null },
  ]),
  'domovoy.stressVersion': String(STRESS_DATA_VERSION),
});
const fallbackResult = fallbackHarness.loadWords();
check('loadWords: null stress uses corrected dictionary fallback and preserves unknown words',
  fallbackResult[0].stress === 1 && fallbackResult[1].stress == null && fallbackResult[1].ru === 'незнакомоеслово');

const customRecords = [
  { ru: 'трава', emoji: '🌱', cat: 'природа', stress: 0 },
  { ru: 'луна', cat: 'природа', stress: 0 }, // no emoji: deliberately not guessed
  { ru: 'совсемновое', emoji: '', cat: 'другое', stress: 0 },
];
const customHarness = makeLoadWordsHarness({ 'domovoy.words': JSON.stringify(customRecords) });
const customResult = customHarness.loadWords();
check('loadWords: same-spelling/different-emoji and emoji-less custom records are preserved',
  customResult[0].stress === 0 && customResult[0].emoji === '🌱' &&
  customResult[1].stress === 0 && customResult[2].stress === 0 && customResult[2].ru === 'совсемновое',
  JSON.stringify(customResult));

const retryHarness = makeLoadWordsHarness(
  { 'domovoy.words': JSON.stringify([legacyRecord('трава', 0)]) },
  { failWordsWrites: 1 }
);
retryHarness.loadWords();
const afterFailedWrite = JSON.parse(retryHarness.values['domovoy.words'] || '[]');
check('loadWords: failed word-list write leaves the version unset',
  retryHarness.values['domovoy.stressVersion'] == null && afterFailedWrite[0].stress === 0);
const retriedRecords = retryHarness.loadWords();
const afterRetry = JSON.parse(retryHarness.values['domovoy.words'] || '[]');
check('loadWords: migration retry succeeds after a failed write',
  retriedRecords[0].stress === 1 && afterRetry[0].stress === 1 &&
  retryHarness.values['domovoy.stressVersion'] === String(STRESS_DATA_VERSION));

const freshHarness = makeLoadWordsHarness({});
const freshRecords = freshHarness.loadWords();
check('loadWords: fresh defaults are current and are not migrated',
  freshRecords.length === freshHarness.defaults.length && freshRecords.every(function (w, i) {
    return w.ru === freshHarness.defaults[i].ru && w.stress === freshHarness.defaults[i].stress;
  }) && !Object.prototype.hasOwnProperty.call(freshHarness.values, 'domovoy.words') &&
  !Object.prototype.hasOwnProperty.call(freshHarness.values, 'domovoy.stressVersion'));

console.log('---');
console.log('PASS: ' + pass + '  FAIL: ' + fail);
process.exit(fail ? 1 : 0);
