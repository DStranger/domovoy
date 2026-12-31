import { WORDS_DATA, CATEGORIES } from './words.js';
import { CASE_ITEMS, caseAnswerIsCorrect } from './cases.js';
import { chipsFor, withMark, markedWord } from './syllables.js';
import { loadStats, saveStats, loadStars, saveStars, loadSoundOn, saveSoundOn } from './storage.js';
import { stripStressMarks, audioMapFromManifest, audioFileFor, audioUrl } from './speech.js';

// Leitner box intervals (ms): box 1 = retry now, then growing intervals.
const BOX_INTERVALS = { 1: 0, 2: 86400000, 3: 259200000, 4: 604800000, 5: 2592000000 };

/* ---------- state ---------- */

const words = WORDS_DATA;
let stats = loadStats();
let stars = loadStars();
let soundOn = loadSoundOn();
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

let caseItem = null;
let caseWord = null;
let caseAnswered = false;

/* ---------- word helpers ---------- */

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
  saveStats(stats);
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
  case: 'Выбери слово!',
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

// Pre-generated word audio (Silero, see tts/README.md) when audio/manifest.json
// has an entry for the text; browser speechSynthesis otherwise (case-game
// sentences, missing files, or a fresh clone without audio/). Until the
// manifest finishes loading, audioMap is null and everything uses the fallback.
let audioMap = null;
let currentAudio = null;

// Default playback/synthesis rate, chosen by ear on the review page's speed
// selector (80% felt right; the review page defaults to the same rate).
// Explicit per-call rates (e.g. the 0.6 slow replay) still override it.
const DEFAULT_SPEECH_RATE = 0.8;

fetch('audio/manifest.json')
  .then(function (r) { return r.ok ? r.json() : null; })
  .then(function (m) { audioMap = audioMapFromManifest(m); })
  .catch(function () { audioMap = null; });

function speak(text, onend, rate) {
  const clean = stripStressMarks(text);
  const file = audioFileFor(clean, audioMap);
  if (file) {
    playWordAudio(file, clean, onend, rate);
  } else {
    speakSynth(clean, onend, rate);
  }
}

function playWordAudio(file, clean, onend, rate) {
  // One voice at a time: stop whatever is currently sounding.
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const a = new Audio(audioUrl(file));
  const r = rate || DEFAULT_SPEECH_RATE; // pitch preserved
  a.defaultPlaybackRate = r;
  a.playbackRate = r;
  a.preservesPitch = true;
  currentAudio = a;
  let fellBack = false;
  const fallback = function () {
    if (fellBack) return;
    fellBack = true;
    if (currentAudio === a) currentAudio = null;
    setMood(null);
    speakSynth(clean, onend, rate);
  };
  a.onplay = function () { setMood('listen'); };
  a.onended = function () {
    if (currentAudio === a) currentAudio = null;
    setMood(null);
    if (onend) onend();
  };
  a.onerror = fallback;
  const p = a.play();
  if (p && p.catch) p.catch(fallback);
}

function speakSynth(text, onend, rate) {
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if (!('speechSynthesis' in window)) {
    if (onend) onend();
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ru-RU';
  u.rate = rate || DEFAULT_SPEECH_RATE;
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
  saveStars(stars);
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
    setStatus('Нет слов с ударением в этой категории.');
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

/* ---------- case game: pick the word form that fits the sentence ---------- */

// Wrap each item as a word-like record so the shared Leitner picker, stats
// store, and retry queue work unchanged. Ids are frame-based and never
// collide with real word keys, so sharing this state across modes is safe.
function caseListAsWords() {
  return CASE_ITEMS.map(function (it) {
    return { ru: it.id, emoji: it.emoji, cat: 'другое', stress: null, item: it };
  });
}

function shuffledOptions(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

function renderCaseItem() {
  const it = caseItem;
  document.getElementById('case-emoji').textContent = it.emoji || '⭐';
  const frame = document.getElementById('case-frame');
  frame.innerHTML = '';
  const parts = it.frame.split('___');
  for (let i = 0; i < parts.length; i++) {
    if (i > 0) {
      const blank = document.createElement('span');
      blank.className = 'blank';
      blank.id = 'case-blank';
      blank.textContent = '\u00A0';
      frame.appendChild(blank);
    }
    if (parts[i]) frame.appendChild(document.createTextNode(parts[i]));
  }
  const box = document.getElementById('case-options');
  box.classList.remove('answered');
  box.innerHTML = '';
  shuffledOptions(it.options).forEach(function (opt, i) {
    const b = document.createElement('button');
    b.className = 'chip case-option';
    b.style.animationDelay = (i * 70) + 'ms';
    b.textContent = opt;
    b.addEventListener('click', function () { onCaseOption(b, opt); });
    box.appendChild(b);
  });
  document.getElementById('btn-case-next').style.display = 'none';
  pop(document.getElementById('case-card'));
  setStatus('Выбери слово!');
}

function nextCaseItem() {
  const w = pickNextWord(caseListAsWords());
  caseWord = w;
  caseItem = w.item;
  caseAnswered = false;
  renderCaseItem();
}

function onCaseOption(btn, choice) {
  if (caseAnswered || !caseItem) return;
  if (caseAnswerIsCorrect(caseItem, choice)) {
    caseAnswered = true;
    btn.classList.add('correct');
    document.querySelectorAll('#case-options .case-option').forEach(function (b) { b.disabled = true; });
    document.getElementById('case-options').classList.add('answered');
    const blank = document.getElementById('case-blank');
    if (blank) {
      blank.textContent = caseItem.answer;
      blank.classList.add('filled');
    }
    recordResult(caseWord, true);
    sfxCorrect();
    earnStar();
    // Model the completed sentence (repetition, never spoken praise).
    speak(caseItem.frame.replace('___', caseItem.answer));
    document.getElementById('btn-case-next').style.display = 'inline-flex';
  } else {
    recordResult(caseWord, false);
    btn.classList.add('wrong');
    btn.disabled = true;
    sfxWrong();
    setMood('sad', 800);
    setStatus('Попробуй ещё!');
  }
}

function openCase() {
  show('case');
  nextCaseItem();
}

/* ---------- progress overview (parent screen) ---------- */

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
  let caseSeen = 0;
  CASE_ITEMS.forEach(function (it) { if (stats[it.id]) caseSeen += 1; });
  document.getElementById('stats-summary').innerHTML =
    '<span class="st-mastered">Выучено: ' + mastered + '</span>' +
    '<span class="st-progress">В процессе: ' + progress + '</span>' +
    '<span class="st-fresh">Новых: ' + fresh + '</span>' +
    '<span>Выбери слово: ' + caseSeen + ' из ' + CASE_ITEMS.length + '</span>';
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
    row.appendChild(labelWrap);
    li.appendChild(row);
    ul.appendChild(li);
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

document.getElementById('btn-case').addEventListener('click', openCase);
document.getElementById('btn-case-next').addEventListener('click', nextCaseItem);
document.getElementById('btn-case-listen').addEventListener('click', function () {
  if (!caseItem) return;
  // Before answering, read only the sentence start (never the answer);
  // afterwards, read the completed sentence.
  const text = caseAnswered
    ? caseItem.frame.replace('___', caseItem.answer)
    : caseItem.frame.split('___')[0];
  speak(text);
});

document.querySelectorAll('[data-back]').forEach(function (b) {
  b.addEventListener('click', function () { show('home'); });
});

// Parent gate: hold the button for 1.5 seconds to prevent accidental opening.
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
  saveSoundOn(soundOn);
  renderSoundBtn();
  if (soundOn) sfxPop();
});

/* ---------- init ---------- */

renderCatChips('cat-chips-game');
renderCatChips('cat-chips-stress');
document.getElementById('starCount').textContent = stars;
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices();
  speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); };
}
