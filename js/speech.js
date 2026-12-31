// Speech source selection: pre-generated word audio (audio/, Silero — see
// tts/README.md) when the manifest has an entry, browser speechSynthesis
// otherwise (case-game sentences, missing files, fresh clone without audio/).
//
// Pure functions only: imported by js/app.js in the browser and directly by
// tests/logic.test.js in Node (js/app.js itself is DOM-bound).

// The app renders stress with a combining acute; manifest keys and file
// names are bare spellings, so marks are stripped before lookup.
export function stripStressMarks(text) {
  return String(text).replace(/\u0301/g, '');
}

// Canonical lookup key for anything the app speaks: marks stripped,
// whitespace collapsed and trimmed (the case game speaks frame prefixes
// like 'Я ем ' with a trailing space). Mirrored by tests/dump-cases.js,
// which builds the manifest keys with this same function.
export function normalizeSpokenText(text) {
  return stripStressMarks(text).split(/\s+/).filter(Boolean).join(' ');
}

// Parsed audio/manifest.json -> Map of spoken text -> audio file name.
// Covers both words (keyed by ru) and case-game sentences/prefixes (keyed
// by normalized text). Malformed entries are skipped so one bad row cannot
// break lookup.
export function audioMapFromManifest(manifest) {
  const map = new Map();
  if (manifest && Array.isArray(manifest.words)) {
    for (const e of manifest.words) {
      if (e && typeof e.ru === 'string' && typeof e.file === 'string') {
        map.set(normalizeSpokenText(e.ru), e.file);
      }
    }
  }
  if (manifest && Array.isArray(manifest.sentences)) {
    for (const e of manifest.sentences) {
      if (e && typeof e.text === 'string' && typeof e.file === 'string') {
        map.set(normalizeSpokenText(e.text), e.file);
      }
    }
  }
  return map;
}

// Audio file for a spoken text, or null when speechSynthesis should be used.
export function audioFileFor(text, audioMap) {
  if (!audioMap) return null;
  return audioMap.get(normalizeSpokenText(text)) || null;
}

// Relative URL (works on GitHub Pages subpaths); Cyrillic names are encoded.
export function audioUrl(file) {
  return 'audio/' + encodeURIComponent(file);
}
