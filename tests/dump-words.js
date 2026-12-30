// Dumps WORDS_DATA from js/words.js as JSON on stdout.
// Usage: node tests/dump-words.js | .venv/bin/python tests/gen-expected.py
import { WORDS_DATA } from '../js/words.js';

process.stdout.write(JSON.stringify(WORDS_DATA));
