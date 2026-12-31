# Домовой (Domovoy)

A static Russian-language practice app with a Russian-language interface. It
uses vanilla HTML/CSS/JS (native ES modules), SVG, self-hosted fonts, and
browser local storage. There is no build step, account, backend, or runtime CDN.

## Modes

- **Listen and repeat** — hear a word, record a pronunciation attempt, and
  compare the recordings.
- **Stress: listen** — hear a word and select the stressed syllable.
- **Stress: read** — read a stress-marked word, record it, and compare it with
  the model voice.
- **Choose the word** — read a short sentence with a blank and pick the word
  form that fits; answers are checked automatically, with the same stars and
  spaced-repetition progress.
- **Progress overview** (parent-gated) — review spaced-repetition progress:
  mastered / in-progress / new counts and per-word repetition boxes, sorted so
  the hardest words come first. Practice lists can be filtered by category.

## Run locally

From the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/. Microphone recording requires localhost or HTTPS.
Word audio is pre-generated (Silero, see `tts/README.md`) and played from
`audio/`; anything without a recording — case-game sentences, or a fresh
clone before the audio is generated — falls back to the browser's
`speechSynthesis` voices.
The app uses ES modules, so serve it over HTTP as above — opening
`index.html` directly from `file://` will not work.

## Project layout

- `index.html`, `styles.css`, `fonts.css` — markup, styles, self-hosted fonts.
- `js/words.js` — the built-in word list (129 words, with stress positions) and its categories.
- `js/cases.js` — the «Выбери слово» case-game sentences and answer checking.
- `js/syllables.js` — syllable splitter and stress-mark rendering.
- `js/speech.js` — speech source selection: pre-generated audio vs browser fallback.
- `js/storage.js` — localStorage persistence (progress, stars, sound setting).
- `js/app.js` — game screens and wiring; the module entry point.
- `tts/` — Silero TTS generation tooling (see `tts/README.md`).
- `audio/` — generated word + case-sentence audio (MP3) and manifest (gitignored until reviewed).
- `tests/` — Node tests, stress-data validation tooling, and golden files.

## Publish to GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Select **Source → Deploy from a branch**, then choose `main` and `/` (root).
4. Open the generated `https://<user>.github.io/<repository>/` URL.

GitHub Pages provides HTTPS for microphone access. Browser storage is local to
each browser and device.

## Checks

```bash
for f in js/*.js tests/*.js; do node --check "$f" || exit 1; done
node tests/logic.test.js
python3 tests/stress_tools.py check
python3 -m py_compile tests/stress_tools.py
```

The tests cover word data, stress rendering, syllable splitting, category
filtering, spaced-repetition selection, and the sentence-game content and
answer checking. See
[tests/STRESS-SOURCES.md](tests/STRESS-SOURCES.md) for stress-data provenance,
license attribution, and regeneration instructions.

## Data and credits

Stars, progress, and the sound setting remain in the current browser's local
storage; the word list is built in. Recordings stay on the device and are not
uploaded. Nunito is distributed under
the SIL Open Font License 1.1. Stress-data attribution and CC BY-SA 4.0 details are in
[tests/STRESS-SOURCES.md](tests/STRESS-SOURCES.md).
