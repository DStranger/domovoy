// Syllable splitting and stress-mark rendering (rusyll/Avanesov port).
export const VOWELS = 'аеёиоуыэюя';

// Syllable splitter: port of rusyll (Python), which implements Avanesov's
// sonority-based rules for Russian phonetic syllabification.
// Source: https://pypi.org/project/rusyll/ -> rusyll.rusyll.token_to_syllables
// Invariant kept: every chip contains exactly one vowel, in order, so
// chip index == vowel index (this is what the stress index means).
// Verified word-for-word against the Python library in tests/logic.test.js.
export function splitSyllables(word) {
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
export function chipsFor(w) {
  return Array.isArray(w.split) && w.split.length ? w.split : splitSyllables(w.ru);
}

export function withMark(chip) {
  for (let i = 0; i < chip.length; i++) {
    if (VOWELS.indexOf(chip[i].toLowerCase()) !== -1) {
      return chip.slice(0, i + 1) + '\u0301' + chip.slice(i + 1);
    }
  }
  return chip;
}

export function markedWord(w) {
  if (w.stress == null) return w.ru;
  return chipsFor(w).map(function (chip, i) {
    return i === w.stress ? withMark(chip) : chip;
  }).join('');
}
