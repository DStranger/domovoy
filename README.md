# Домовой (Domovoy)

A small, Russian-only web app for a heritage speaker (age 7+) to practise
Russian pronunciation, word stress, and reading through play. It is vanilla
HTML/CSS/JS/SVG with no build step and no runtime dependencies. The app files,
including the Nunito fonts, are self-hosted and work offline; the available
model voice depends on the browser and installed system voices.

## Current games and parent tools

- **Domovoy** — a friendly, animated house-spirit character with moods,
  sound effects, and confetti. Spoken praise is not used.
- **Pronunciation game** — listen to a word, record the child, then compare
  the recordings back to back. A parent judges «Получилось» or «Сложно».
- **Stress game «Где ударение?»** — listen and tap the stressed syllable, or
  read a stress-marked word aloud and compare with the model voice.
- **Parent screen** — hold «Для родителей» for 1.5 seconds to open it. Add or
  delete words, choose categories, and tap a syllable to set its stress.
- **Words and tracking** — 128 categorized default words plus 19 extra
  known words for bulk-add auto-fill. Category filters, Leitner boxes 1–5
  (now/+1d/+3d/+7d/+30d), due-first selection, an in-session difficult-word
  retry queue, and a parent progress overview are included.
- **Design** — self-hosted Nunito with Cyrillic and combining-acute support,
  hand-drawn SVG icons, responsive layouts, visible keyboard focus, and
  reduced-motion support. Progress and words stay in this browser's
  `localStorage`; nothing is uploaded.

The model voice is currently the computer's Russian text-to-speech voice.
Parent recordings are a possible future replacement.

## Run it on this laptop

```bash
cd /Users/dstranger/dev/domovoy
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/ in a browser. Microphone recording requires a
secure context: localhost is allowed on the laptop, while an iPad or another
device needs HTTPS (for example GitHub Pages). Browser microphone support and
available Russian voices vary; Firefox has worked for the recording check on
this laptop.

## Validation and development checks

Run the main suite from the repository root:

```bash
node --check app.js
node tests/logic.test.js
python3 tests/stress_tools.py check
python3 -m py_compile tests/stress_tools.py
node --check tests/dump-stress-data.js
```

`tests/logic.test.js` checks the real app data and extracted storage/rendering
functions, including all 147 reviewed stress entries, the one-vowel-per-chip
invariant, migration retries, custom-word preservation, and a deliberate
wrong-`трава` negative control. It also checks the rusyll syllable golden data
and the Leitner selection/retry logic.

### Stress sources and regeneration

See [tests/STRESS-SOURCES.md](tests/STRESS-SOURCES.md) for the pinned
OpenRussian commit, CC BY-SA 4.0 attribution, source hashes, matcher rules,
parent-approved overrides, limitations, and regeneration instructions.

The normal offline check is:

```bash
python3 tests/stress_tools.py check
```

When the pinned source CSVs are available in the ignored `.cache/` directory,
rebuild and review the golden data with:

```bash
python3 tests/stress_tools.py build --source-dir .cache
python3 tests/stress_tools.py check
```

`build` prints mismatches and unresolved words for review; use `check` as the
pass/fail command. New words should be added in small batches, followed by
source review and parent approval. The separate syllable artifacts can be
regenerated with the development virtualenv:

```bash
node tests/dump-words.js | .venv/bin/python tests/gen-expected.py
```

Saved lists from before external stress validation receive one-time,
versioned corrections only when both spelling and emoji match a built-in
record. Same-spelling custom records with a different or missing emoji are
left unchanged for parent review. A failed word-list write leaves the
migration version unset so it can be retried.

## Publish to GitHub Pages (later, for the iPad)

1. Create a repository on github.com (for example `domovoy`).
2. Push this folder to it.
3. In the repository: Settings → Pages → Source: "Deploy from a branch" →
   `main` / `(root)` → Save.
4. Open `https://<your-username>.github.io/domovoy/` on the iPad in Safari,
   then Share → Add to Home Screen.

GitHub Pages supplies HTTPS for microphone access. Installing a Russian voice
(such as Milena on iOS) and browser voice availability are separate system
settings. `localStorage` is per-device, so progress does not automatically
sync between the laptop and iPad.

## Possible next steps

- A selection-based case game using short, parent-approved sentences.
- Local parent voice recordings attached to words.
- An akanye/reading game with carefully reviewed examples.
- Small, validated vocabulary batches and further parent review of syllable
  splits.

Stress-data attribution and license details are in
[tests/STRESS-SOURCES.md](tests/STRESS-SOURCES.md). Nunito is distributed under
the SIL Open Font License 1.1; see `fonts.css` and https://openfontlicense.org/.
