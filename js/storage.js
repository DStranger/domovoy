// Browser localStorage persistence: progress stats, stars, and sound setting.
// The word list itself is built in (js/words.js) and is never stored.
const STORAGE_STATS = 'domovoy.stats';
const STORAGE_STARS = 'domovoy.stars';
const STORAGE_SOUND = 'domovoy.sound';

export function loadStats() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_STATS)) || {};
  } catch (e) { return {}; }
}

export function saveStats(stats) {
  try { localStorage.setItem(STORAGE_STATS, JSON.stringify(stats)); } catch (e) {}
}

export function loadStars() {
  return parseInt(localStorage.getItem(STORAGE_STARS) || '0', 10) || 0;
}

export function saveStars(stars) {
  localStorage.setItem(STORAGE_STARS, String(stars));
}

export function loadSoundOn() {
  return localStorage.getItem(STORAGE_SOUND) !== 'off';
}

export function saveSoundOn(on) {
  localStorage.setItem(STORAGE_SOUND, on ? 'on' : 'off');
}
