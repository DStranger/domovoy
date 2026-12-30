'use strict';

const STORAGE_WORDS = 'domovoy.words';
const STORAGE_STARS = 'domovoy.stars';
const STORAGE_SOUND = 'domovoy.sound';

const VOWELS = 'аеёиоуыэюя';

// Built-in stress dictionary: plain lowercase word -> index of the stressed
// vowel (0-based). Auto-fills stress for known words; the parent can override
// any word by tapping a syllable in the parent screen.
const STRESS_DICT = {
  'мама': 0, 'папа': 0, 'кошка': 0, 'рыба': 0, 'девочка': 0, 'мальчик': 0,
  'книга': 0, 'яблоко': 0, 'солнце': 0, 'небо': 0, 'город': 0, 'стол': 0,
  'кот': 0, 'суп': 0, 'дом': 0, 'сад': 0, 'мяч': 0, 'малина': 0,
  'руки': 0, 'воды': 0, 'земли': 0, 'зимы': 0,
  'зима': 1, 'звезда': 1, 'вода': 1, 'рука': 1, 'окно': 1, 'машина': 1,
  'спасибо': 1, 'собака': 1, 'корова': 1, 'работа': 1, 'пожалуйста': 1,
  'тетрадь': 1, 'цветок': 1, 'земля': 1, 'столы': 1,
  'молоко': 2, 'хорошо': 2, 'карандаш': 2, 'города': 2,
};

const DEFAULT_WORDS = [
  { ru: 'мама', emoji: '👩', nl: 'mama', stress: 0 },
  { ru: 'папа', emoji: '👨', nl: 'papa', stress: 0 },
  { ru: 'кошка', emoji: '🐱', nl: 'kat', stress: 0 },
  { ru: 'собака', emoji: '🐶', nl: 'hond', stress: 1 },
  { ru: 'рыба', emoji: '🐟', nl: 'vis', stress: 0 },
  { ru: 'рука', emoji: '✋', nl: 'hand', stress: 1 },
  { ru: 'кот', emoji: '🐈', nl: 'kat', stress: 0 },
  { ru: 'молоко', emoji: '🥛', nl: 'melk', stress: 2 },
  { ru: 'суп', emoji: '🍲', nl: 'soep', stress: 0 },
  { ru: 'дом', emoji: '🏠', nl: 'huis', stress: 0 },
  { ru: 'вода', emoji: '💧', nl: 'water', stress: 1 },
  { ru: 'окно', emoji: '🪟', nl: 'raam', stress: 1 },
  { ru: 'машина', emoji: '🚗', nl: 'auto', stress: 1 },
  { ru: 'корова', emoji: '🐄', nl: 'koe', stress: 1 },
  { ru: 'яблоко', emoji: '🍎', nl: 'appel', stress: 0 },
  { ru: 'книга', emoji: '📖', nl: 'boek', stress: 0 },
  { ru: 'солнце', emoji: '☀️', nl: 'zon', stress: 0 },
  { ru: 'хорошо', emoji: '👍', nl: 'goed', stress: 2 },
];

let words = loadWords();
let stars = parseInt(localStorage.getItem(STORAGE_STARS) || '0', 10) || 0;
let soundOn = localStorage.getItem(STORAGE_SOUND) !== 'off';
let current = 0;
let activeWord = null;
let recorder = null;
let chunks = [];
let recordingUrl = null;
let isRecording = false;
let holdTimer = null;
let moodTimer = null;
let audioCtx = null;

let stressLevel = 'listen';
let stressList = [];
let stressPos = 0;
let stressAnswered = false;

/* ---------- word data ---------- */

function loadWords() {
  let list = null;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_WORDS));
    if (Array.isArray(saved) && saved.length > 0) list = saved;
  } catch (e) { /* fall back to defaults */ }
  if (!list) list = DEFAULT_WORDS.map(function (w) { return Object.assign({}, w); });
  let changed = false;
  list.forEach(function (w) {
    const plain = String(w.ru || '').replace(/\u0301/g, '');
    if (plain !== w.ru) { w.ru = plain; changed = true; }
    if (w.stress == null) {
      const key = w.ru.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(STRESS_DICT, key)) {
        w.stress = STRESS_DICT[key];
        changed = true;
      }
    }
  });
  if (changed) {
    try { localStorage.setItem(STORAGE_WORDS, JSON.stringify(list)); } catch (e) {}
  }
  return list;
}

function saveWords() {
  localStorage.setItem(STORAGE_WORDS, JSON.stringify(words));
}

// Split a Russian word into syllable chips. Each chip contains exactly one
// vowel, so chip index == vowel index (this is what the stress index means).
// Consonants attach to the following vowel; trailing consonants to the last chip.
function splitSyllables(word) {
  const syllables = [];
  let chip = '';
  for (const ch of String(word)) {
    chip += ch;
    if (VOWELS.indexOf(ch.toLowerCase()) !== -1) {
      syllables.push(chip);
      chip = '';
    }
  }
  if (chip) {
    if (syllables.length > 0) syllables[syllables.length - 1] += chip;
    else syllables.push(chip);
  }
  return syllables;
}

// Insert the combining stress mark after the vowel of a chip.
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
  return splitSyllables(w.ru).map(function (chip, i) {
    return i === w.stress ? withMark(chip) : chip;
  }).join('');
}

function applyDict(w) {
  w.ru = String(w.ru || '').replace(/\u0301/g, '').trim();
  if (w.stress == null) {
    const key = w.ru.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(STRESS_DICT, key)) w.stress = STRESS_DICT[key];
  }
}

function eligibleStressWords() {
  return words.filter(function (w) {
    if (w.stress == null) return false;
    const n = splitSyllables(w.ru).length;
    return n >= 2 && w.stress < n;
  });
}

/* ---------- UI helpers ---------- */

const SCREEN_LINES = {
  home: 'Привет! Я домовой. Выбирай игру! / Hoi! Kies een spel!',
  game: 'Слушай и повторяй! / Luister en herhaal!',
  stress: 'Где ударение? / Waar is de klemtoon?',
  parent: 'Для родителей / Voor ouders',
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

function currentWord() {
  return words[current % words.length];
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

function initBackground() {
  const bg = document.querySelector('.bg');
  for (let i = 0; i < 12; i++) {
    const m = document.createElement('span');
    m.className = 'mote';
    const size = 4 + Math.random() * 7;
    m.style.left = (Math.random() * 100) + 'vw';
    m.style.width = size + 'px';
    m.style.height = size + 'px';
    m.style.animationDuration = (9 + Math.random() * 10) + 's';
    m.style.animationDelay = (-Math.random() * 15) + 's';
    bg.appendChild(m);
  }
  for (let i = 0; i < 7; i++) {
    const t = document.createElement('span');
    t.className = 'twinkle';
    t.textContent = '✦';
    t.style.left = (Math.random() * 100) + 'vw';
    t.style.top = (Math.random() * 70) + 'vh';
    t.style.fontSize = (10 + Math.random() * 14) + 'px';
    t.style.animationDelay = (Math.random() * 4) + 's';
    t.style.animationDuration = (2.5 + Math.random() * 2.5) + 's';
    bg.appendChild(t);
  }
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

/* ---------- stars ---------- */

function earnStar() {
  stars += 1;
  localStorage.setItem(STORAGE_STARS, String(stars));
  document.getElementById('starCount').textContent = stars;
  pop(document.getElementById('stars'), 'bump');
  setMood('happy', 900);
  sfxStar();
  spawnConfetti();
  speak('Молодец!');
  setStatus('Молодец! ⭐ / Goed gedaan!');
}

/* ---------- pronunciation game ---------- */

function renderWord() {
  const w = currentWord();
  activeWord = w;
  recordingUrl = null;
  document.getElementById('word-emoji').textContent = w.emoji || '⭐';
  document.getElementById('word-ru').textContent = markedWord(w);
  document.getElementById('word-nl').textContent = w.nl || '';
  pop(document.getElementById('word-card'));
  setStatus('Слушай и повторяй! / Luister en herhaal!');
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
    setStatus('Открой страницу через localhost или https. / Open de pagina via localhost of https.');
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus('Микрофон недоступен в этом браузере. / Microfoon niet beschikbaar in deze browser.');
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
      setStatus('Отлично! Теперь нажми «Сравни». / Goed! Druk nu op "Vergelijk".');
    };
    recorder.start();
    isRecording = true;
    btn.classList.add('recording');
    btn.innerHTML = '⏹ Стоп<small>Stop</small>';
    sfxPop();
    setStatus('Говори! / Prat maar!');
  } catch (e) {
    const name = e && e.name ? e.name : 'Error';
    const hints = {
      NotAllowedError: 'Разреши микрофон в настройках браузера / Sta de microfoon toe in de browserinstellingen',
      NotFoundError: 'Микрофон не найден / Geen microfoon gevonden',
      NotReadableError: 'Микрофон занят другой программой / Microfoon wordt door een andere app gebruikt',
      SecurityError: 'Открой через localhost или https / Open via localhost of https',
    };
    setStatus((hints[name] || 'Нет доступа к микрофону / Geen microfoontoegang') + ' (' + name + ')');
    console.log('getUserMedia failed:', e);
  }
}

function compare() {
  if (!activeWord) return;
  if (!recordingUrl) {
    setStatus('Сначала запиши себя! / Neem eerst jezelf op!');
    return;
  }
  const url = recordingUrl;
  setStatus('Сначала я, потом ты. / Eerst ik, dan jij.');
  speak(activeWord.ru, function () {
    setTimeout(function () {
      new Audio(url).play();
      setStatus('Как ты думаешь? / Wat vind je?');
    }, 500);
  });
}

/* ---------- stress game ---------- */

function syncStressTabs() {
  document.getElementById('tab-listen').classList.toggle('active', stressLevel === 'listen');
  document.getElementById('tab-read').classList.toggle('active', stressLevel === 'read');
}

function renderStressWord() {
  stressList = eligibleStressWords();
  const chipsBox = document.getElementById('stress-chips');
  chipsBox.innerHTML = '';
  document.getElementById('stress-listen-tools').style.display = stressLevel === 'listen' ? 'flex' : 'none';
  document.getElementById('stress-read-tools').style.display = stressLevel === 'read' ? 'flex' : 'none';
  pop(document.getElementById('stress-card'));
  if (stressList.length === 0) {
    activeWord = null;
    document.getElementById('stress-emoji').textContent = '❓';
    setStatus('Сначала отметь ударение в словах (родительский экран). / Markeer eerst de klemtoon in het ouderschaps-scherm.');
    return;
  }
  const w = stressList[stressPos % stressList.length];
  activeWord = w;
  stressAnswered = false;
  recordingUrl = null;
  document.getElementById('stress-emoji').textContent = w.emoji || '⭐';
  splitSyllables(w.ru).forEach(function (chip, i) {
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
    setStatus('Где ударение? Нажми на слог! / Waar is de klemtoon? Tik op de lettergreep!');
    speak(w.ru);
  } else {
    setStatus('Прочитай вслух! / Lees hardop voor!');
  }
}

function onStressChip(i, btn) {
  if (stressAnswered || !activeWord || stressLevel !== 'listen') return;
  if (i === activeWord.stress) {
    stressAnswered = true;
    btn.classList.add('correct');
    sfxCorrect();
    earnStar();
  } else {
    btn.classList.add('wrong');
    sfxWrong();
    setMood('sad', 800);
    setTimeout(function () { btn.classList.remove('wrong'); }, 600);
    speak(activeWord.ru, null, 0.6);
    setStatus('Слушай ещё раз! / Luister nog eens!');
  }
}

function setStressLevel(level) {
  stressLevel = level;
  syncStressTabs();
  renderStressWord();
}

function openStress() {
  stressPos = 0;
  show('stress');
  setStressLevel(stressLevel);
}

function nextStressWord() {
  stressPos += 1;
  renderStressWord();
}

/* ---------- parent screen ---------- */

function renderWordList() {
  const ul = document.getElementById('word-list');
  ul.innerHTML = '';
  words.forEach(function (w, i) {
    const li = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'word-row';
    const label = document.createElement('span');
    label.textContent = (w.emoji ? w.emoji + ' ' : '') + markedWord(w) + (w.nl ? ' — ' + w.nl : '');
    const del = document.createElement('button');
    del.className = 'delete';
    del.textContent = '✕';
    del.title = 'Удалить / Verwijderen';
    del.addEventListener('click', function () {
      if (words.length <= 1) return;
      words.splice(i, 1);
      saveWords();
      renderWordList();
    });
    row.appendChild(label);
    row.appendChild(del);
    li.appendChild(row);
    const chipsRow = document.createElement('div');
    chipsRow.className = 'chips-row';
    splitSyllables(w.ru).forEach(function (chip, ci) {
      const c = document.createElement('button');
      c.className = 'chip mini' + (w.stress === ci ? ' set' : '');
      c.textContent = chip;
      c.title = 'Ударение / Klemtoon';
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
}

/* ---------- wiring ---------- */

document.getElementById('btn-play').addEventListener('click', function () {
  show('game');
  renderWord();
});
document.getElementById('btn-stress').addEventListener('click', openStress);

document.getElementById('btn-listen').addEventListener('click', function () {
  speak(currentWord().ru);
});
wireRecord(document.getElementById('btn-record'));
document.getElementById('btn-compare').addEventListener('click', compare);
document.getElementById('btn-star').addEventListener('click', earnStar);
document.getElementById('btn-next').addEventListener('click', function () {
  current = (current + 1) % words.length;
  renderWord();
});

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
document.getElementById('btn-stress-star').addEventListener('click', earnStar);
document.getElementById('btn-stress-next').addEventListener('click', nextStressWord);

document.querySelectorAll('[data-back]').forEach(function (b) {
  b.addEventListener('click', function () { show('home'); });
});

// Parent gate: hold the button for 1.5 seconds so a child can't open it by accident.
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
    nl: document.getElementById('input-nl').value.trim(),
    stress: null,
  };
  applyDict(w);
  words.push(w);
  saveWords();
  renderWordList();
  e.target.reset();
  document.getElementById('input-ru').focus();
  sfxPop();
  setStatus('Слово добавлено! / Woord toegevoegd!');
});

// Sound toggle
const soundBtn = document.getElementById('btn-sound');
soundBtn.textContent = soundOn ? '🔊' : '🔇';
soundBtn.addEventListener('click', function () {
  soundOn = !soundOn;
  localStorage.setItem(STORAGE_SOUND, soundOn ? 'on' : 'off');
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
  if (soundOn) sfxPop();
});

/* ---------- init ---------- */

initBackground();
document.getElementById('starCount').textContent = stars;
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices();
  speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); };
}
