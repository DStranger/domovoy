// Dumps [ru, markedWord] pairs using the app's own stress rendering, so
// tts/generate.py can cross-check its Python stress conversion against
// js/syllables.js (chip index == vowel index invariant).
// Usage: node tts/dump-marked.js
import { WORDS_DATA } from '../js/words.js';
import { markedWord } from '../js/syllables.js';

process.stdout.write(JSON.stringify(WORDS_DATA.map(function (w) {
  return [w.ru, markedWord(w)];
})));
