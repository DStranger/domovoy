# Домовой (Domovoy)

A static Russian-language practice app with a Russian-language interface. It
uses vanilla HTML/CSS/JS/SVG, self-hosted fonts, and browser local storage.
There is no build step, account, backend, or runtime CDN.

## Modes

- **Listen and repeat** — hear a word, record a pronunciation attempt, and
  compare the recordings.
- **Stress: listen** — hear a word and select the stressed syllable.
- **Stress: read** — read a stress-marked word, record it, and compare it with
  the model voice.
- **Word management and progress** — add or remove words, assign categories and
  emoji, edit stress, filter practice lists, and review spaced-repetition
  progress and difficult-word retries.

## Run locally

From the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/. Microphone recording requires localhost or HTTPS.
Speech synthesis depends on the browser and installed system voices.

## Publish to GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Select **Source → Deploy from a branch**, then choose `main` and `/` (root).
4. Open the generated `https://<user>.github.io/<repository>/` URL.

GitHub Pages provides HTTPS for microphone access. Browser storage is local to
each browser and device.

## Checks

```bash
node --check app.js
node tests/logic.test.js
python3 tests/stress_tools.py check
python3 -m py_compile tests/stress_tools.py
node --check tests/dump-stress-data.js
```

The tests cover word data, stress rendering, syllable splitting, migration,
category filtering, and spaced-repetition selection. See
[tests/STRESS-SOURCES.md](tests/STRESS-SOURCES.md) for stress-data provenance,
license attribution, and regeneration instructions.

## Data and credits

Words, stars, and progress remain in the current browser's local storage.
Recordings stay on the device and are not uploaded. Nunito is distributed under
the SIL Open Font License 1.1. Stress-data attribution and CC BY-SA 4.0 details are in
[tests/STRESS-SOURCES.md](tests/STRESS-SOURCES.md).
