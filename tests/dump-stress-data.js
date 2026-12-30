'use strict';
// Dump both hand-entered stress datasets from app.js as JSON on stdout.
// Keeping this separate from dump-words.js preserves the original rusyll pipeline.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const start = src.indexOf('const VOWELS');
const end = src.indexOf('/* ---------- state ----------');
if (start < 0 || end < 0) { console.error('data block not found'); process.exit(1); }
const sandbox = {};
new Function('exports', src.slice(start, end) +
  '\nexports.WORDS_DATA=WORDS_DATA; exports.EXTRA_STRESS=EXTRA_STRESS;')(sandbox);
process.stdout.write(JSON.stringify({
  words: sandbox.WORDS_DATA,
  extraStress: sandbox.EXTRA_STRESS,
}));
