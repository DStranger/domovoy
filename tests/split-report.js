'use strict';
// Reports how the current splitter divides every built-in word.
const fs = require('fs');
const src = fs.readFileSync('/Users/dstranger/dev/domovoy/app.js', 'utf8');
const start = src.indexOf('const VOWELS');
const end = src.indexOf('/* ---------- state ----------');
const sandbox = {};
new Function('exports', src.slice(start, end) +
  '\nexports.VOWELS=VOWELS; exports.WORDS_DATA=WORDS_DATA;')(sandbox);
const { VOWELS, WORDS_DATA } = sandbox;

// Current algorithm, copied verbatim from app.js:
// walk the word; close the chip at every vowel (consonants attach to the
// FOLLOWING vowel); trailing consonants attach to the last chip.
function splitSyllables(word) {
  const syllables = [];
  let chip = '';
  for (const ch of String(word)) {
    chip += ch;
    if (VOWELS.indexOf(ch.toLowerCase()) !== -1) { syllables.push(chip); chip = ''; }
  }
  if (chip) {
    if (syllables.length > 0) syllables[syllables.length - 1] += chip;
    else syllables.push(chip);
  }
  return syllables;
}

const isV = c => VOWELS.includes(c.toLowerCase());
let flagged = [];
for (const w of WORDS_DATA) {
  const chips = splitSyllables(w.ru);
  // flag chips that begin with 2+ consonants (possible wrong cluster split)
  const bad = chips.some(ch => {
    let i = 0;
    while (i < ch.length && !isV(ch[i])) i++;
    return i >= 2;
  });
  if (bad) flagged.push(w.ru + '  ->  ' + chips.join(' | '));
}
console.log('total words: ' + WORDS_DATA.length);
console.log('words with a chip starting with 2+ consonants: ' + flagged.length);
console.log('---');
flagged.forEach(s => console.log(s));
