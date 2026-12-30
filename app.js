'use strict';

const STORAGE_WORDS = 'domovoy.words';
const STORAGE_STATS = 'domovoy.stats';
const STORAGE_STARS = 'domovoy.stars';
const STORAGE_SOUND = 'domovoy.sound';
const STORAGE_STRESS_VERSION = 'domovoy.stressVersion';

const VOWELS = 'аеёиоуыэюя';

/* ---------- word data: ~125 words, categorized, with stress ---------- */
/* stress = index of the stressed vowel (0-based), cat = category id */

const WORDS_DATA = [
  // семья
  { ru: 'мама', emoji: '👩', cat: 'семья', stress: 0 },
  { ru: 'папа', emoji: '👨', cat: 'семья', stress: 0 },
  { ru: 'бабушка', emoji: '👵', cat: 'семья', stress: 0 },
  { ru: 'дедушка', emoji: '👴', cat: 'семья', stress: 0 },
  { ru: 'брат', emoji: '👦', cat: 'семья', stress: 0 },
  { ru: 'сестра', emoji: '👧', cat: 'семья', stress: 1 },
  { ru: 'сын', emoji: '🧒', cat: 'семья', stress: 0 },
  { ru: 'дочь', emoji: '👩‍🦰', cat: 'семья', stress: 0 },
  // животные
  { ru: 'кошка', emoji: '🐱', cat: 'животные', stress: 0 },
  { ru: 'собака', emoji: '🐶', cat: 'животные', stress: 1 },
  { ru: 'корова', emoji: '🐄', cat: 'животные', stress: 1 },
  { ru: 'лошадь', emoji: '🐴', cat: 'животные', stress: 0 },
  { ru: 'свинья', emoji: '🐷', cat: 'животные', stress: 1 },
  { ru: 'коза', emoji: '🐐', cat: 'животные', stress: 1 },
  { ru: 'овца', emoji: '🐑', cat: 'животные', stress: 1 },
  { ru: 'курица', emoji: '🐔', cat: 'животные', stress: 0 },
  { ru: 'петух', emoji: '🐓', cat: 'животные', stress: 1 },
  { ru: 'утка', emoji: '🦆', cat: 'животные', stress: 0 },
  { ru: 'рыбка', emoji: '🐟', cat: 'животные', stress: 0 },
  { ru: 'заяц', emoji: '🐰', cat: 'животные', stress: 0 },
  { ru: 'лиса', emoji: '🦊', cat: 'животные', stress: 1 },
  { ru: 'медведь', emoji: '🐻', cat: 'животные', stress: 1 },
  { ru: 'ёжик', emoji: '🦔', cat: 'животные', stress: 0 },
  { ru: 'белка', emoji: '🐿️', cat: 'животные', stress: 0 },
  { ru: 'мышка', emoji: '🐭', cat: 'животные', stress: 0 },
  { ru: 'слон', emoji: '🐘', cat: 'животные', stress: 0 },
  { ru: 'тигр', emoji: '🐯', cat: 'животные', stress: 0 },
  { ru: 'волк', emoji: '🐺', cat: 'животные', stress: 0 },
  { ru: 'обезьяна', emoji: '🐵', cat: 'животные', stress: 2 },
  { ru: 'попугай', emoji: '🦜', cat: 'животные', stress: 2 },
  // еда
  { ru: 'молоко', emoji: '🥛', cat: 'еда', stress: 2 },
  { ru: 'хлеб', emoji: '🍞', cat: 'еда', stress: 0 },
  { ru: 'сыр', emoji: '🧀', cat: 'еда', stress: 0 },
  { ru: 'мясо', emoji: '🍖', cat: 'еда', stress: 0 },
  { ru: 'рыба', emoji: '🐠', cat: 'еда', stress: 0 },
  { ru: 'суп', emoji: '🍜', cat: 'еда', stress: 0 },
  { ru: 'каша', emoji: '🍚', cat: 'еда', stress: 0 },
  { ru: 'яйцо', emoji: '🥚', cat: 'еда', stress: 1 },
  { ru: 'яблоко', emoji: '🍎', cat: 'еда', stress: 0 },
  { ru: 'банан', emoji: '🍌', cat: 'еда', stress: 1 },
  { ru: 'апельсин', emoji: '🍊', cat: 'еда', stress: 2 },
  { ru: 'виноград', emoji: '🍇', cat: 'еда', stress: 2 },
  { ru: 'клубника', emoji: '🍓', cat: 'еда', stress: 1 },
  { ru: 'вишня', emoji: '🍒', cat: 'еда', stress: 0 },
  { ru: 'арбуз', emoji: '🍉', cat: 'еда', stress: 1 },
  { ru: 'дыня', emoji: '🍈', cat: 'еда', stress: 0 },
  { ru: 'морковь', emoji: '🥕', cat: 'еда', stress: 1 },
  { ru: 'картошка', emoji: '🥔', cat: 'еда', stress: 1 },
  { ru: 'помидор', emoji: '🍅', cat: 'еда', stress: 2 },
  { ru: 'огурец', emoji: '🥒', cat: 'еда', stress: 2 },
  { ru: 'капуста', emoji: '🥬', cat: 'еда', stress: 1 },
  { ru: 'лук', emoji: '🧅', cat: 'еда', stress: 0 },
  { ru: 'чай', emoji: '🍵', cat: 'еда', stress: 0 },
  { ru: 'кофе', emoji: '☕', cat: 'еда', stress: 0 },
  { ru: 'сок', emoji: '🧃', cat: 'еда', stress: 0 },
  { ru: 'торт', emoji: '🎂', cat: 'еда', stress: 0 },
  { ru: 'конфета', emoji: '🍬', cat: 'еда', stress: 1 },
  { ru: 'мороженое', emoji: '🍦', cat: 'еда', stress: 1 },
  { ru: 'пельмени', emoji: '🥟', cat: 'еда', stress: 1 },
  { ru: 'блины', emoji: '🥞', cat: 'еда', stress: 1 },
  // дом
  { ru: 'дом', emoji: '🏠', cat: 'дом', stress: 0 },
  { ru: 'окно', emoji: '🪟', cat: 'дом', stress: 1 },
  { ru: 'дверь', emoji: '🚪', cat: 'дом', stress: 0 },
  { ru: 'стол', emoji: '🍽️', cat: 'дом', stress: 0 },
  { ru: 'стул', emoji: '🪑', cat: 'дом', stress: 0 },
  { ru: 'кровать', emoji: '🛏️', cat: 'дом', stress: 1 },
  { ru: 'лампа', emoji: '💡', cat: 'дом', stress: 0 },
  { ru: 'картина', emoji: '🖼️', cat: 'дом', stress: 1 },
  { ru: 'зеркало', emoji: '🪞', cat: 'дом', stress: 0 },
  { ru: 'чайник', emoji: '🫖', cat: 'дом', stress: 0 },
  { ru: 'кастрюля', emoji: '🍲', cat: 'дом', stress: 1 },
  { ru: 'тарелка', emoji: '🥣', cat: 'дом', stress: 1 },
  { ru: 'ложка', emoji: '🥄', cat: 'дом', stress: 0 },
  { ru: 'вилка', emoji: '🍴', cat: 'дом', stress: 0 },
  { ru: 'нож', emoji: '🔪', cat: 'дом', stress: 0 },
  { ru: 'книга', emoji: '📖', cat: 'дом', stress: 0 },
  { ru: 'ручка', emoji: '🖊️', cat: 'дом', stress: 0 },
  { ru: 'карандаш', emoji: '✏️', cat: 'дом', stress: 2 },
  { ru: 'тетрадь', emoji: '📓', cat: 'дом', stress: 1 },
  { ru: 'сумка', emoji: '👜', cat: 'дом', stress: 0 },
  { ru: 'ключ', emoji: '🔑', cat: 'дом', stress: 0 },
  { ru: 'лестница', emoji: '🪜', cat: 'дом', stress: 0 },
  // природа
  { ru: 'солнце', emoji: '☀️', cat: 'природа', stress: 0 },
  { ru: 'небо', emoji: '🌌', cat: 'природа', stress: 0 },
  { ru: 'звезда', emoji: '⭐', cat: 'природа', stress: 1 },
  { ru: 'луна', emoji: '🌙', cat: 'природа', stress: 1 },
  { ru: 'облако', emoji: '☁️', cat: 'природа', stress: 0 },
  { ru: 'дождь', emoji: '🌧️', cat: 'природа', stress: 0 },
  { ru: 'снег', emoji: '❄️', cat: 'природа', stress: 0 },
  { ru: 'ветер', emoji: '💨', cat: 'природа', stress: 0 },
  { ru: 'река', emoji: '🏞️', cat: 'природа', stress: 1 },
  { ru: 'море', emoji: '🌊', cat: 'природа', stress: 0 },
  { ru: 'лес', emoji: '🌲', cat: 'природа', stress: 0 },
  { ru: 'дерево', emoji: '🌳', cat: 'природа', stress: 0 },
  { ru: 'цветок', emoji: '🌸', cat: 'природа', stress: 1 },
  { ru: 'трава', emoji: '🌿', cat: 'природа', stress: 1 },
  { ru: 'лист', emoji: '🍃', cat: 'природа', stress: 0 },
  { ru: 'гора', emoji: '⛰️', cat: 'природа', stress: 1 },
  { ru: 'радуга', emoji: '🌈', cat: 'природа', stress: 0 },
  { ru: 'сад', emoji: '🌷', cat: 'природа', stress: 0 },
  // игрушки
  { ru: 'мяч', emoji: '⚽', cat: 'игрушки', stress: 0 },
  { ru: 'кукла', emoji: '🪆', cat: 'игрушки', stress: 0 },
  { ru: 'машинка', emoji: '🚗', cat: 'игрушки', stress: 1 },
  { ru: 'мишка', emoji: '🧸', cat: 'игрушки', stress: 0 },
  { ru: 'кубик', emoji: '🧱', cat: 'игрушки', stress: 0 },
  { ru: 'пирамида', emoji: '🔺', cat: 'игрушки', stress: 2 },
  { ru: 'велосипед', emoji: '🚲', cat: 'игрушки', stress: 3 },
  { ru: 'самолёт', emoji: '✈️', cat: 'игрушки', stress: 2 },
  { ru: 'поезд', emoji: '🚂', cat: 'игрушки', stress: 0 },
  { ru: 'ракета', emoji: '🚀', cat: 'игрушки', stress: 1 },
  // действия
  { ru: 'играть', emoji: '🎮', cat: 'действия', stress: 1 },
  { ru: 'читать', emoji: '📚', cat: 'действия', stress: 1 },
  { ru: 'писать', emoji: '✍️', cat: 'действия', stress: 1 },
  { ru: 'рисовать', emoji: '🎨', cat: 'действия', stress: 2 },
  { ru: 'петь', emoji: '🎤', cat: 'действия', stress: 0 },
  { ru: 'танцевать', emoji: '💃', cat: 'действия', stress: 2 },
  { ru: 'бегать', emoji: '🏃', cat: 'действия', stress: 0 },
  { ru: 'прыгать', emoji: '🤸', cat: 'действия', stress: 0 },
  { ru: 'спать', emoji: '😴', cat: 'действия', stress: 0 },
  { ru: 'пить', emoji: '🥤', cat: 'действия', stress: 0 },
  { ru: 'говорить', emoji: '🗣️', cat: 'действия', stress: 2 },
  { ru: 'слушать', emoji: '👂', cat: 'действия', stress: 0 },
  { ru: 'смотреть', emoji: '👀', cat: 'действия', stress: 1 },
  // другое
  { ru: 'хорошо', emoji: '👍', cat: 'другое', stress: 2 },
  { ru: 'спасибо', emoji: '😊', cat: 'другое', stress: 1 },
  { ru: 'пожалуйста', emoji: '🙏', cat: 'другое', stress: 1 },
  { ru: 'работа', emoji: '💼', cat: 'другое', stress: 1 },
  { ru: 'город', emoji: '🏙️', cat: 'другое', stress: 0 },
];

// Extra known words for bulk-add auto-fill (not in the default list).
const EXTRA_STRESS = {
  'девочка': 0, 'мальчик': 0, 'столы': 1, 'города': 2, 'руки': 0, 'воды': 0,
  'земли': 0, 'зимы': 0, 'земля': 1, 'гусь': 0, 'конь': 0, 'котёнок': 1,
  'щенок': 1, 'внук': 0, 'внучка': 0, 'тётя': 0, 'дядя': 0, 'друг': 0, 'подруга': 1,
};

const STRESS_DICT = Object.assign(
  {},
  ...WORDS_DATA.map(function (w) { return { [w.ru]: w.stress }; }),
  EXTRA_STRESS
);

const DEFAULT_WORDS = WORDS_DATA.map(function (w) {
  return { ru: w.ru, emoji: w.emoji, cat: w.cat, stress: w.stress };
});

// Versioned, one-time corrections for saved lists created before external
// stress validation. Only exact legacy values on built-in word records change.
// Spelling + emoji matching avoids rewriting a same-spelling custom entry.
// Records without the built-in emoji (including older/bulk-added records) are
// deliberately left unchanged for human review rather than guessed at.
const STRESS_DATA_VERSION = 1;
const LEGACY_STRESS_CORRECTIONS = {
  'петух': { from: 0, to: 1 },   // пету́х (fixed in the previous release)
  'зеркало': { from: 1, to: 0 }, // зе́ркало
  'луна': { from: 0, to: 1 },    // луна́
  'трава': { from: 0, to: 1 },   // трава́
  'читать': { from: 0, to: 1 },  // чита́ть
};

function migrateLegacyStress(list, fromVersion) {
  if (fromVersion >= STRESS_DATA_VERSION) return false;
  let changed = false;
  list.forEach(function (w) {
    const key = String(w.ru || '').toLowerCase();
    const correction = LEGACY_STRESS_CORRECTIONS[key];
    const builtIn = DEFAULT_WORDS.some(function (d) {
      return d.ru === key && d.emoji === w.emoji;
    });
    if (correction && builtIn && w.stress === correction.from) {
      w.stress = correction.to;
      changed = true;
    }
  });
  return changed;
}

const CATEGORIES = [
  { id: 'семья', icon: '👨‍👩‍👧' },
  { id: 'животные', icon: '🐾' },
  { id: 'еда', icon: '🍎' },
  { id: 'дом', icon: '🏠' },
  { id: 'природа', icon: '🌳' },
  { id: 'игрушки', icon: '🧸' },
  { id: 'действия', icon: '🏃' },
  { id: 'другое', icon: '📦' },
];

// Leitner box intervals (ms): box 1 = retry now, then growing intervals.
const BOX_INTERVALS = { 1: 0, 2: 86400000, 3: 259200000, 4: 604800000, 5: 2592000000 };

/* ---------- state ---------- */

let words = loadWords();
let stats = loadStats();
let stars = parseInt(localStorage.getItem(STORAGE_STARS) || '0', 10) || 0;
let soundOn = localStorage.getItem(STORAGE_SOUND) !== 'off';
let activeWord = null;
let pronWord = null;
let recorder = null;
let chunks = [];
let recordingUrl = null;
let isRecording = false;
let holdTimer = null;
let moodTimer = null;
let audioCtx = null;

let activeCat = 'все';
let retryQueue = [];
let stepCount = 0;
let lastServedRu = null;

let stressLevel = 'listen';
let stressList = [];
let stressAnswered = false;

/* ---------- storage ---------- */

function loadWords() {
  let list = null;
  let savedVersion = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_WORDS));
    if (Array.isArray(saved) && saved.length > 0) list = saved;
    savedVersion = parseInt(localStorage.getItem(STORAGE_STRESS_VERSION) || '0', 10) || 0;
  } catch (e) { /* fall back to defaults */ }
  const hasSavedList = !!list;
  if (!list) list = DEFAULT_WORDS.map(function (w) { return Object.assign({}, w); });
  let changed = false;
  list.forEach(function (w) {
    const plain = String(w.ru || '').replace(/\u0301/g, '');
    if (plain !== w.ru) { w.ru = plain; changed = true; }
    if (!w.cat) { w.cat = 'другое'; changed = true; }
    if (w.stress == null) {
      const key = w.ru.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(STRESS_DICT, key)) {
        w.stress = STRESS_DICT[key];
        changed = true;
      }
    }
  });
  // Only saved lists need legacy correction; fresh defaults are already current.
  if (hasSavedList && migrateLegacyStress(list, savedVersion)) changed = true;
  if (changed || (hasSavedList && savedVersion < STRESS_DATA_VERSION)) {
    try {
      if (changed) localStorage.setItem(STORAGE_WORDS, JSON.stringify(list));
      if (hasSavedList && savedVersion < STRESS_DATA_VERSION) {
        // Write the version only after the corrected list was saved successfully.
        localStorage.setItem(STORAGE_STRESS_VERSION, String(STRESS_DATA_VERSION));
      }
    } catch (e) { /* keep the old version so migration can be retried */ }
  }
  return list;
}

function saveWords() {
  localStorage.setItem(STORAGE_WORDS, JSON.stringify(words));
}

function loadStats() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_STATS)) || {};
  } catch (e) { return {}; }
}

function saveStats() {
  try { localStorage.setItem(STORAGE_STATS, JSON.stringify(stats)); } catch (e) {}
}

/* ---------- word helpers ---------- */

// Syllable splitter: port of rusyll (Python), which implements Avanesov's
// sonority-based rules for Russian phonetic syllabification.
// Source: https://pypi.org/project/rusyll/ -> rusyll.rusyll.token_to_syllables
// Invariant kept: every chip contains exactly one vowel, in order, so
// chip index == vowel index (this is what the stress index means).
// Verified word-for-word against the Python library in tests/logic.test.js.
function splitSyllables(word) {
  const token = String(word);
  if (token.includes('-')) {
    return token.split('-').filter(Boolean).flatMap(function (part) { return splitSyllables(part); });
  }
  if (token.length < 2) return [token];
  const SONANTS = 'рлмн'; // unpaired sonants (rusyll UNPAIRED_SONANTS)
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

// Curated split overrides (reviewed corrections) win over the algorithm.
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
  return chipsFor(w).map(function (chip, i) {
    return i === w.stress ? withMark(chip) : chip;
  }).join('');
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
    const n = chipsFor(w).length;
    return n >= 2 && w.stress < n;
  });
}

function catIcon(id) {
  const c = CATEGORIES.find(function (x) { return x.id === id; });
  return c ? c.icon : '📦';
}

/* ---------- categories ---------- */

function filterByCategory(list) {
  if (activeCat === 'все') return list.slice();
  return list.filter(function (w) { return (w.cat || 'другое') === activeCat; });
}

function renderCatChips(containerId) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = '';
  const present = CATEGORIES.map(function (c) { return c.id; }).filter(function (id) {
    return words.some(function (w) { return (w.cat || 'другое') === id; });
  });
  ['все'].concat(present).forEach(function (id) {
    const b = document.createElement('button');
    b.className = 'cat-chip' + (activeCat === id ? ' set' : '');
    b.textContent = (id === 'все' ? '✨' : catIcon(id)) + ' ' + id;
    b.addEventListener('click', function () {
      activeCat = id;
      sfxPop();
      onCategoryChange();
    });
    box.appendChild(b);
  });
}

function onCategoryChange() {
  renderCatChips('cat-chips-game');
  renderCatChips('cat-chips-stress');
  if (document.getElementById('screen-game').classList.contains('active')) nextPronWord();
  if (document.getElementById('screen-stress').classList.contains('active')) nextStressWord();
}

/* ---------- Leitner tracking & word selection ---------- */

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
  if (!retryQueue.some(function (x) { return x.ru === w.ru; })) {
    retryQueue.push({ ru: w.ru, emoji: w.emoji, cat: w.cat, stress: w.stress });
  }
}

function pickDueWord(list) {
  const now = Date.now();
  let pool = list.filter(function (w) { return w.ru !== lastServedRu; });
  if (!pool.length) pool = list;
  const withSt = pool.map(function (w) { return { w: w, st: stats[w.ru] || null }; });
  const due = withSt.filter(function (x) { return x.st && x.st.due <= now; })
    .sort(function (a, b) { return (a.st.box - b.st.box) || (a.st.due - b.st.due); });
  if (due.length) return due[0].w;
  const unseen = withSt.filter(function (x) { return !x.st; });
  if (unseen.length) return unseen[Math.floor(Math.random() * unseen.length)].w;
  const rest = withSt.slice().sort(function (a, b) { return a.st.due - b.st.due; });
  return rest[0].w;
}

function pickNextWord(list) {
  stepCount += 1;
  if (retryQueue.length > 0 && stepCount % 3 === 0) {
    for (let i = 0; i < retryQueue.length; i++) {
      const q = retryQueue[i];
      const real = list.find(function (x) { return x.ru === q.ru; });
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

/* ---------- UI helpers ---------- */

const SCREEN_LINES = {
  home: 'Привет! Я домовой. Выбирай игру!',
  game: 'Слушай и повторяй!',
  stress: 'Где ударение?',
  parent: 'Для родителей',
};

function show(name) {
  document.querySelectorAll('.screen').forEach(function (s) {
    s.classList.toggle('active', s.id === 'screen-' + name);
  });
  setStatus(SCREEN_LINES[name] || '');
}

function pop(el, cls) {
  const c = cls || 'pop';
  el.classList.remove(c);
  void el.offsetWidth;
  el.classList.add(c);
}

function setStatus(text) {
  const b = document.getElementById('bubble');
  b.textContent = text;
  pop(b, 'pop');
}

function setMood(name, ms) {
  const d = document.getElementById('domovoy');
  d.classList.remove('mood-happy', 'mood-sad', 'mood-listen');
  if (moodTimer) { clearTimeout(moodTimer); moodTimer = null; }
  if (name) {
    d.classList.add('mood-' + name);
    if (ms) {
      moodTimer = setTimeout(function () {
        d.classList.remove('mood-' + name);
        moodTimer = null;
      }, ms);
    }
  }
}

/* ---------- sound effects (WebAudio, no files needed) ---------- */

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, startOffset, dur, type, vol) {
  if (!soundOn) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function sfxPop() { tone(520, 0, 0.08, 'sine', 0.07); }
function sfxCorrect() { tone(660, 0, 0.12, 'sine', 0.12); tone(990, 0.1, 0.16, 'sine', 0.12); }
function sfxWrong() { tone(196, 0, 0.28, 'triangle', 0.1); }
function sfxSoft() { tone(392, 0, 0.15, 'sine', 0.08); tone(294, 0.12, 0.22, 'sine', 0.08); }
function sfxStar() { tone(880, 0, 0.1, 'sine', 0.1); tone(1175, 0.09, 0.1, 'sine', 0.1); tone(1568, 0.18, 0.22, 'sine', 0.1); }

function spawnConfetti(n) {
  const layer = document.getElementById('confetti-layer');
  const colors = ['#FFD977', '#9BC53D', '#6FB3E0', '#E86A5E', '#C0392B', '#F2EDE4', '#E8A0A0'];
  for (let i = 0; i < (n || 18); i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = (Math.random() * 100) + 'vw';
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.width = (6 + Math.random() * 8) + 'px';
    c.style.height = (8 + Math.random() * 10) + 'px';
    c.style.animationDuration = (1.1 + Math.random() * 0.9) + 's';
    c.style.animationDelay = (Math.random() * 0.2) + 's';
    layer.appendChild(c);
    setTimeout(function () { c.remove(); }, 2400);
  }
}

/* ---------- icons (references the sprite in index.html) ---------- */

function icon(id) {
  return '<svg class="icon" aria-hidden="true"><use href="#' + id + '"/></svg>';
}

/* ---------- speech (model voice) ---------- */

function speak(text, onend, rate) {
  if (!('speechSynthesis' in window)) {
    if (onend) onend();
    return;
  }
  const u = new SpeechSynthesisUtterance(String(text).replace(/\u0301/g, ''));
  u.lang = 'ru-RU';
  u.rate = rate || 0.85;
  const ruVoice = speechSynthesis.getVoices().find(function (v) {
    return v.lang && v.lang.toLowerCase().indexOf('ru') === 0;
  });
  if (ruVoice) u.voice = ruVoice;
  u.onstart = function () { setMood('listen'); };
  u.onend = function () { setMood(null); if (onend) onend(); };
  u.onerror = function () { setMood(null); if (onend) onend(); };
  speechSynthesis.speak(u);
}

/* ---------- stars (sound + confetti only, no spoken praise) ---------- */

function earnStar() {
  stars += 1;
  localStorage.setItem(STORAGE_STARS, String(stars));
  document.getElementById('starCount').textContent = stars;
  pop(document.getElementById('stars'), 'bump');
  setMood('happy', 900);
  sfxStar();
  spawnConfetti();
  setStatus('Отлично!');
}

/* ---------- judgment (human decides, app remembers) ---------- */

function judgeOk() {
  if (!activeWord) return;
  recordResult(activeWord, true);
  earnStar();
}

function judgeHard() {
  if (!activeWord) return;
  recordResult(activeWord, false);
  sfxSoft();
  setStatus('Запомним это слово. Попробуем ещё!');
}

/* ---------- pronunciation game ---------- */

function renderPronWord() {
  const w = pronWord;
  document.getElementById('word-emoji').textContent = w.emoji || '⭐';
  document.getElementById('word-ru').textContent = markedWord(w);
  pop(document.getElementById('word-card'));
  setStatus('Слушай и повторяй!');
}

function nextPronWord() {
  const list = filterByCategory(words);
  if (!list.length) {
    activeWord = null;
    pronWord = null;
    setStatus('Нет слов в этой категории.');
    return;
  }
  pronWord = pickNextWord(list);
  activeWord = pronWord;
  recordingUrl = null;
  renderPronWord();
}

function openPron() {
  show('game');
  renderCatChips('cat-chips-game');
  nextPronWord();
}

/* ---------- recording (shared by both games) ---------- */

function wireRecord(btn) {
  btn.dataset.idle = btn.innerHTML;
  btn.addEventListener('click', function () { toggleRecord(btn); });
}

async function toggleRecord(btn) {
  if (isRecording && recorder) {
    recorder.stop();
    return;
  }
  if (!window.isSecureContext) {
    setStatus('Открой страницу через localhost или https.');
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus('Микрофон недоступен в этом браузере.');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = function (e) { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = function () {
      stream.getTracks().forEach(function (t) { t.stop(); });
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      recordingUrl = URL.createObjectURL(blob);
      isRecording = false;
      btn.classList.remove('recording');
      btn.innerHTML = btn.dataset.idle;
      sfxPop();
      setStatus('Отлично! Теперь нажми «Сравни», потом оцени.');
    };
    recorder.start();
    isRecording = true;
    btn.classList.add('recording');
    btn.innerHTML = icon('i-stop') + 'Стоп';
    sfxPop();
    setStatus('Говори!');
  } catch (e) {
    const name = e && e.name ? e.name : 'Error';
    const hints = {
      NotAllowedError: 'Разреши микрофон в настройках браузера',
      NotFoundError: 'Микрофон не найден',
      NotReadableError: 'Микрофон занят другой программой',
      SecurityError: 'Открой через localhost или https',
    };
    setStatus((hints[name] || 'Нет доступа к микрофону') + ' (' + name + ')');
    console.log('getUserMedia failed:', e);
  }
}

function compare() {
  if (!activeWord) return;
  if (!recordingUrl) {
    setStatus('Сначала запиши себя!');
    return;
  }
  const url = recordingUrl;
  setStatus('Сначала я, потом ты.');
  speak(activeWord.ru, function () {
    setTimeout(function () {
      new Audio(url).play();
      setStatus('Как ты думаешь? «Получилось» или «Сложно»?');
    }, 500);
  });
}

/* ---------- stress game ---------- */

function syncStressTabs() {
  document.getElementById('tab-listen').classList.toggle('active', stressLevel === 'listen');
  document.getElementById('tab-read').classList.toggle('active', stressLevel === 'read');
}

function renderStressWord(w) {
  const chipsBox = document.getElementById('stress-chips');
  chipsBox.innerHTML = '';
  document.getElementById('stress-listen-tools').style.display = stressLevel === 'listen' ? 'flex' : 'none';
  document.getElementById('stress-read-tools').style.display = stressLevel === 'read' ? 'flex' : 'none';
  pop(document.getElementById('stress-card'));
  document.getElementById('stress-emoji').textContent = w.emoji || '⭐';
  chipsFor(w).forEach(function (chip, i) {
    const b = document.createElement('button');
    b.className = 'chip';
    b.style.animationDelay = (i * 70) + 'ms';
    if (stressLevel === 'read') {
      b.classList.add('marked');
      if (i === w.stress) {
        b.classList.add('stressed');
        b.textContent = withMark(chip);
      } else {
        b.textContent = chip;
      }
      b.disabled = true;
    } else {
      b.textContent = chip;
      b.addEventListener('click', function () { onStressChip(i, b); });
    }
    chipsBox.appendChild(b);
  });
  if (stressLevel === 'listen') {
    setStatus('Где ударение? Нажми на слог!');
    speak(w.ru);
  } else {
    setStatus('Прочитай вслух!');
  }
}

function nextStressWord() {
  stressList = filterByCategory(eligibleStressWords());
  if (!stressList.length) {
    activeWord = null;
    document.getElementById('stress-chips').innerHTML = '';
    document.getElementById('stress-emoji').textContent = '❓';
    pop(document.getElementById('stress-card'));
    setStatus('Сначала отметь ударение в словах (родительский экран).');
    return;
  }
  const w = pickNextWord(stressList);
  activeWord = w;
  stressAnswered = false;
  recordingUrl = null;
  renderStressWord(w);
}

function onStressChip(i, btn) {
  if (stressAnswered || !activeWord || stressLevel !== 'listen') return;
  if (i === activeWord.stress) {
    stressAnswered = true;
    recordResult(activeWord, true);
    btn.classList.add('correct');
    sfxCorrect();
    earnStar();
  } else {
    recordResult(activeWord, false);
    btn.classList.add('wrong');
    sfxWrong();
    setMood('sad', 800);
    setTimeout(function () { btn.classList.remove('wrong'); }, 600);
    speak(activeWord.ru, null, 0.6);
    setStatus('Слушай ещё раз!');
  }
}

function setStressLevel(level) {
  stressLevel = level;
  syncStressTabs();
  if (activeWord && stressList.some(function (x) { return x.ru === activeWord.ru; })) {
    stressAnswered = false;
    recordingUrl = null;
    renderStressWord(activeWord);
  } else {
    nextStressWord();
  }
}

function openStress() {
  show('stress');
  renderCatChips('cat-chips-stress');
  syncStressTabs();
  nextStressWord();
}

/* ---------- word management screen ---------- */

function boxOf(w) {
  const st = stats[w.ru];
  return st ? st.box : 6; // new words sort after mastered ones
}

function renderStatsSummary() {
  let mastered = 0, progress = 0, fresh = 0;
  words.forEach(function (w) {
    const st = stats[w.ru];
    if (!st) fresh += 1;
    else if (st.box >= 5) mastered += 1;
    else progress += 1;
  });
  document.getElementById('stats-summary').innerHTML =
    '<span class="st-mastered">Выучено: ' + mastered + '</span>' +
    '<span class="st-progress">В процессе: ' + progress + '</span>' +
    '<span class="st-fresh">Новых: ' + fresh + '</span>';
}

function renderWordList() {
  const ul = document.getElementById('word-list');
  ul.innerHTML = '';
  renderStatsSummary();
  const sorted = words.slice().sort(function (a, b) {
    return (boxOf(a) - boxOf(b)) || a.ru.localeCompare(b.ru);
  });
  sorted.forEach(function (w) {
    const li = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'word-row';
    const labelWrap = document.createElement('span');
    labelWrap.textContent = catIcon(w.cat) + ' ' + (w.emoji ? w.emoji + ' ' : '') + markedWord(w);
    const st = stats[w.ru];
    const dots = document.createElement('span');
    dots.className = 'dots' + (st && st.box >= 5 ? ' mastered' : '');
    dots.textContent = st ? '●'.repeat(st.box) + '○'.repeat(5 - st.box) : '○○○○○';
    dots.title = st
      ? ('Коробка ' + st.box + ' · раз: ' + st.seen + ' · верно: ' + st.ok + ' · сложно: ' + st.fail)
      : 'Новое слово';
    labelWrap.appendChild(dots);
    const del = document.createElement('button');
    del.className = 'delete';
    del.textContent = '✕';
    del.title = 'Удалить';
    del.addEventListener('click', function () {
      if (words.length <= 1) return;
      words.splice(words.indexOf(w), 1);
      saveWords();
      renderWordList();
    });
    row.appendChild(labelWrap);
    row.appendChild(del);
    li.appendChild(row);
    const chipsRow = document.createElement('div');
    chipsRow.className = 'chips-row';
    chipsFor(w).forEach(function (chip, ci) {
      const c = document.createElement('button');
      c.className = 'chip mini' + (w.stress === ci ? ' set' : '');
      c.textContent = chip;
      c.title = 'Ударение';
      c.addEventListener('click', function () {
        w.stress = (w.stress === ci ? null : ci);
        saveWords();
        renderWordList();
        sfxPop();
      });
      chipsRow.appendChild(c);
    });
    li.appendChild(chipsRow);
    ul.appendChild(li);
  });
  renderCatChips('cat-chips-game');
  renderCatChips('cat-chips-stress');
}

function fillCatSelect(sel) {
  CATEGORIES.forEach(function (c) {
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = c.icon + ' ' + c.id;
    sel.appendChild(o);
  });
}

/* ---------- wiring ---------- */

document.getElementById('btn-play').addEventListener('click', openPron);
document.getElementById('btn-stress').addEventListener('click', openStress);

document.getElementById('btn-listen').addEventListener('click', function () {
  if (activeWord) speak(activeWord.ru);
});
wireRecord(document.getElementById('btn-record'));
document.getElementById('btn-compare').addEventListener('click', compare);
document.getElementById('btn-ok').addEventListener('click', judgeOk);
document.getElementById('btn-hard').addEventListener('click', judgeHard);
document.getElementById('btn-next').addEventListener('click', nextPronWord);

document.getElementById('tab-listen').addEventListener('click', function () { setStressLevel('listen'); });
document.getElementById('tab-read').addEventListener('click', function () { setStressLevel('read'); });
document.getElementById('btn-stress-replay').addEventListener('click', function () {
  if (activeWord) speak(activeWord.ru);
});
document.getElementById('btn-stress-listen').addEventListener('click', function () {
  if (activeWord) speak(activeWord.ru);
});
wireRecord(document.getElementById('btn-stress-record'));
document.getElementById('btn-stress-compare').addEventListener('click', compare);
document.getElementById('btn-stress-ok').addEventListener('click', judgeOk);
document.getElementById('btn-stress-hard').addEventListener('click', judgeHard);
document.getElementById('btn-stress-next').addEventListener('click', nextStressWord);

document.querySelectorAll('[data-back]').forEach(function (b) {
  b.addEventListener('click', function () { show('home'); });
});

// Word-management gate: hold the button for 1.5 seconds to prevent accidental opening.
const parentBtn = document.getElementById('btn-parent');
parentBtn.addEventListener('pointerdown', function () {
  parentBtn.classList.add('holding');
  holdTimer = setTimeout(function () {
    parentBtn.classList.remove('holding');
    renderWordList();
    show('parent');
  }, 1500);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
  parentBtn.addEventListener(ev, function () {
    clearTimeout(holdTimer);
    parentBtn.classList.remove('holding');
  });
});

document.getElementById('word-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const ru = document.getElementById('input-ru').value.trim();
  if (!ru) return;
  const w = {
    ru: ru,
    emoji: document.getElementById('input-emoji').value.trim(),
    cat: document.getElementById('input-cat').value,
    stress: null,
  };
  applyDict(w);
  words.push(w);
  saveWords();
  renderWordList();
  e.target.reset();
  document.getElementById('input-ru').focus();
  sfxPop();
  setStatus('Слово добавлено!');
});

document.getElementById('bulk-add').addEventListener('click', function () {
  const ta = document.getElementById('bulk-input');
  const cat = document.getElementById('bulk-cat').value;
  const lines = ta.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  let added = 0;
  lines.forEach(function (line) {
    const ru = line.replace(/\u0301/g, '').trim();
    if (!ru) return;
    if (words.some(function (w) { return w.ru.toLowerCase() === ru.toLowerCase(); })) return;
    const w = { ru: ru, emoji: '', cat: cat, stress: null };
    applyDict(w);
    words.push(w);
    added += 1;
  });
  if (added) {
    saveWords();
    renderWordList();
    sfxPop();
  }
  ta.value = '';
  setStatus(added ? ('Добавлено слов: ' + added) : 'Нечего добавлять — слова уже есть.');
});

// Sound toggle
const soundBtn = document.getElementById('btn-sound');
function renderSoundBtn() {
  soundBtn.innerHTML = icon(soundOn ? 'i-sound' : 'i-muted');
  soundBtn.title = soundOn ? 'Выключить звук' : 'Включить звук';
  soundBtn.setAttribute('aria-label', soundBtn.title);
  soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
}
renderSoundBtn();
soundBtn.addEventListener('click', function () {
  soundOn = !soundOn;
  localStorage.setItem(STORAGE_SOUND, soundOn ? 'on' : 'off');
  renderSoundBtn();
  if (soundOn) sfxPop();
});

/* ---------- init ---------- */

fillCatSelect(document.getElementById('input-cat'));
fillCatSelect(document.getElementById('bulk-cat'));
document.getElementById('input-cat').value = 'другое';
document.getElementById('bulk-cat').value = 'другое';
renderCatChips('cat-chips-game');
renderCatChips('cat-chips-stress');
document.getElementById('starCount').textContent = stars;
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices();
  speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); };
}
