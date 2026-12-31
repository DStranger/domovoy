// Dumps the distinct texts the case game speaks, as JSON on stdout, for
// tts/generate.py. Mirrors the app's speak() calls: the completed sentence
// on a correct answer, and the frame prefix before answering
// (btn-case-listen). Keys are normalized with js/speech.js so they match
// the app's lookup exactly.
// Usage: node tests/dump-cases.js
import { CASE_ITEMS } from '../js/cases.js';
import { normalizeSpokenText } from '../js/speech.js';

const sentences = new Map(); // normalized text -> item id
const prefixes = new Set();
for (const it of CASE_ITEMS) {
  sentences.set(normalizeSpokenText(it.frame.replace('___', it.answer)), it.id);
  prefixes.add(normalizeSpokenText(it.frame.split('___')[0]));
}

process.stdout.write(JSON.stringify({
  sentences: [...sentences].map(([text, id]) => ({ text, id })),
  prefixes: [...prefixes].sort().map((text) => ({ text })),
}));
