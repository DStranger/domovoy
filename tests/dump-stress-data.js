// Dump the hand-entered stress dataset from js/words.js as JSON on stdout.
// Used by tests/stress_tools.py (check/build) to validate the app data
// against the committed golden file tests/stress-expected.json.
import { WORDS_DATA } from '../js/words.js';

process.stdout.write(JSON.stringify({ words: WORDS_DATA }));
