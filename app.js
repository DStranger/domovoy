'use strict';

const STORAGE_WORDS = 'domovoy.words';
const STORAGE_STARS = 'domovoy.stars';

const DEFAULT_WORDS = [
  { ru: 'рыба', emoji: '🐟', nl: 'vis' },
  { ru: 'рука', emoji: '✋', nl: 'hand' },
  { ru: 'кот', emoji: '🐱', nl: 'kat' },
  { ru: 'молоко', emoji: '🥛', nl: 'melk' },
  { ru: 'суп', emoji: '🍲', nl: 'soep' },
  { ru: 'дом', emoji: '🏠', nl: 'huis' },
];

let words = loadWords();
let stars = parseInt(localStorage.getItem(STORAGE_STARS) || '0', 10) || 0;
let current = 0;
let recorder = null;
let chunks = [];
let recordingUrl = null;
let isRecording = false;
let holdTimer = null;

function loadWords() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_WORDS));
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch (e) { /* fall back to defaults */ }
  return DEFAULT_WORDS.slice();
}

function saveWords() {
  localStorage.setItem(STORAGE_WORDS, JSON.stringify(words));
}

function show(name) {
  document.querySelectorAll('.screen').forEach(function (s) {
    s.classList.toggle('active', s.id === 'screen-' + name);
  });
}

function setStatus(text) {
  document.getElementById('game-status').textContent = text;
}

function currentWord() {
  return words[current % words.length];
}

// Model voice: the computer's Russian text-to-speech for now.
// Planned for v2: parent's own recordings per word.
function speak(text, onend) {
  if (!('speechSynthesis' in window)) {
    if (onend) onend();
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ru-RU';
  u.rate = 0.85;
  const ruVoice = speechSynthesis.getVoices().find(function (v) {
    return v.lang && v.lang.toLowerCase().indexOf('ru') === 0;
  });
  if (ruVoice) u.voice = ruVoice;
  if (onend) u.onend = onend;
  speechSynthesis.speak(u);
}

function renderWord() {
  const w = currentWord();
  document.getElementById('word-emoji').textContent = w.emoji || '⭐';
  document.getElementById('word-ru').textContent = w.ru;
  document.getElementById('word-nl').textContent = w.nl || '';
  setStatus('Слушай и повторяй! / Luister en herhaal!');
}

async function toggleRecord() {
  const btn = document.getElementById('btn-record');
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
      btn.innerHTML = '🎤 Запиши<small>Opnemen</small>';
      setStatus('Отлично! Теперь нажми «Сравни». / Goed! Druk nu op "Vergelijk".');
    };
    recorder.start();
    isRecording = true;
    btn.classList.add('recording');
    btn.innerHTML = '⏹ Стоп<small>Stop</small>';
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
  if (!recordingUrl) {
    setStatus('Сначала запиши себя! / Neem eerst jezelf op!');
    return;
  }
  const url = recordingUrl;
  setStatus('Сначала я, потом ты. / Eerst ik, dan jij.');
  speak(currentWord().ru, function () {
    setTimeout(function () {
      new Audio(url).play();
      setStatus('Как ты думаешь? / Wat vind je?');
    }, 500);
  });
}

function earnStar() {
  stars += 1;
  localStorage.setItem(STORAGE_STARS, String(stars));
  document.getElementById('starCount').textContent = stars;
  const d = document.getElementById('domovoy');
  d.classList.remove('happy');
  void d.offsetWidth;
  d.classList.add('happy');
  speak('Молодец!');
  setStatus('Молодец! ⭐ / Goed gedaan!');
}

function renderWordList() {
  const ul = document.getElementById('word-list');
  ul.innerHTML = '';
  words.forEach(function (w, i) {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = (w.emoji ? w.emoji + ' ' : '') + w.ru + (w.nl ? ' — ' + w.nl : '');
    const del = document.createElement('button');
    del.className = 'delete';
    del.textContent = '✕';
    del.title = 'Удалить / Verwijderen';
    del.addEventListener('click', function () {
      if (words.length <= 1) return; // always keep at least one word
      words.splice(i, 1);
      saveWords();
      renderWordList();
    });
    li.appendChild(label);
    li.appendChild(del);
    ul.appendChild(li);
  });
}

// --- wiring ---

document.getElementById('btn-play').addEventListener('click', function () {
  renderWord();
  show('game');
});
document.getElementById('btn-listen').addEventListener('click', function () {
  speak(currentWord().ru);
});
document.getElementById('btn-record').addEventListener('click', toggleRecord);
document.getElementById('btn-compare').addEventListener('click', compare);
document.getElementById('btn-star').addEventListener('click', earnStar);
document.getElementById('btn-next').addEventListener('click', function () {
  current = (current + 1) % words.length;
  renderWord();
});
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
  words.push({
    ru: ru,
    emoji: document.getElementById('input-emoji').value.trim(),
    nl: document.getElementById('input-nl').value.trim(),
  });
  saveWords();
  renderWordList();
  e.target.reset();
  document.getElementById('input-ru').focus();
});

document.getElementById('starCount').textContent = stars;
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices();
  speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); };
}
