# TTS spike: Silero

Generates the app's word audio with [Silero TTS](https://github.com/snakers4/silero-models)
(Russian), as static WAV files in `audio/`, instead of relying on the browser's
`speechSynthesis` system voices.

Why: the Web Speech API voice depends on the OS, and `js/app.js` strips the
combining stress mark before speaking, so homographs (за́мок/замо́к) lose their
stress. Silero accepts **explicit stress** — `+` immediately before the
stressed vowel (verified against the official example texts, e.g.
`В н+едрах т+ундры ... +ядра к+едров`) — which maps directly onto the app's
reviewed stress data.

## Requirements

```bash
.venv/bin/pip install torch numpy omegaconf lameenc soundfile
```

The model itself is downloaded from torch hub on first use (~100–300 MB,
cached under `~/.cache/torch`).

## Usage

From the repository root:

```bash
# synthesize all words (skips files already on disk; --force regenerates)
.venv/bin/python tts/generate.py synth

# or a quick smoke test on the first N words
.venv/bin/python tts/generate.py synth --limit 5

# other voices: aidar, baya, kseniya, xenia, eugene
.venv/bin/python tts/generate.py synth --voice kseniya --force

# older model if ever needed (v4_ru at 24 kHz was the first spike)
.venv/bin/python tts/generate.py synth --model v4_ru --sample-rate 24000 --force

# build the listening page (words + case-game sentences)
.venv/bin/python tts/generate.py review

# case-game sentences + frame prefixes (draft, auto-stress — see below)
.venv/bin/python tts/generate.py cases

# encode all manifest WAVs to 64 kbps MP3 and point the manifest at them
# (re-run after any synth/cases; WAV masters stay on disk)
.venv/bin/python tts/generate.py convert
```

Then serve the repo root and open the review page:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
# open http://localhost:8000/audio/review.html
```

Each row shows the word as the app renders it (acute = expected stress), the
Silero input text, and the audio. Listen for correct stress, natural sound,
and clipped endings. The page has a second section for the case-game
sentences (see below).

## Case-game draft audio (auto-stress, pending review)

The «Выбери слово» game speaks 32 completed sentences («Я ем кашу») and 9
frame prefixes («Я ем»). Inflected forms deliberately have **no reviewed
stress data** (see `js/cases.js` header — stress can shift, e.g.
молоко́ → молока́), so `generate.py cases` synthesizes them with the model's
**auto-predicted stress** as a draft. Every file must be reviewed by ear
before shipping:

1. Open `/audio/review.html`, scroll to «Case-game sentences & prefixes».
   Rows with an **orange** input text are auto-stress drafts (no `+` marks).
2. Listen to each. Watch the stress-shifting forms especially: «Нет воды»,
   «Я пью воду» (во́ды/во́ду, not вода́), «Мы гуляем в лесу/в саду» (лесу́/саду́),
   «Нет молока» (молока́).
3. For anything wrong, add an entry to `tts/case-overrides.json` mapping the
   spoken text to the corrected Silero input with explicit `+` marks, e.g.
   ```json
   { "Я пью воду": "Я пью в+оду" }
   ```
4. Delete the flagged `.wav` file(s) in `audio/cases/` and re-run
   `.venv/bin/python tts/generate.py cases` — only missing files are
   regenerated, now with your explicit stress. The row turns from orange to
   grey in the review page.

## How it works

- `node tests/dump-words.js` dumps the word list; `node tts/dump-marked.js`
  dumps the app's own stress rendering. `generate.py` cross-checks its Python
  stress conversion against the app for every word before synthesizing
  (the app indexes stress by syllable chip; `js/syllables.js` documents the
  invariant chip index == vowel index).
- Stress conversion: `stress` (0-based vowel index) → `+` before that vowel,
  e.g. `молоко` stress 2 → `молок+о`, `петух` stress 1 → `пет+ух`.
- Default model `v5_6_ru` (voice `xenia`, 48 kHz) — chosen in an A/B listening
  comparison during the spike (v4_ru at 24/48 kHz vs four other voices; scratch
  script, not committed); its `apply_tts` is called with `put_accent=True, put_yo=True` (filtered to the
  flags the loaded model actually supports), so explicit `+` marks are honored.
- One 16-bit mono WAV per word, plus `audio/manifest.json` (word → file,
  duration, input text). Case-game texts live in the manifest's `sentences`
  section (spoken text → file), keyed by `normalizeSpokenText` from
  `js/speech.js` via `node tests/dump-cases.js`, so the app's lookup matches
  exactly (frame prefixes are spoken with a trailing space).

## Limitations / next steps

- Shipping format is MP3 (64 kbps mono, universal browser support incl.
  Safari): `convert` shrinks ~11 MB of WAV to ~1 MB. WAV masters are deleted
  after converting — regenerate anytime with `synth`/`cases` + `convert`.
  The `audio/compare/` A/B scratch and `audio/review.html` stay local and
  gitignored; the MP3s + `manifest.json` are committed for GitHub Pages.
- App wiring is done: `js/speech.js` + `js/app.js` play `audio/<word>.wav`
  (and `audio/cases/<id>.wav` for case-game texts) when `audio/manifest.json`
  has an entry, with `speechSynthesis` as fallback (unrecorded texts,
  missing files, fresh clones).
- Case-game audio exists as **auto-stress drafts** — see the review workflow
  above; do not ship before every orange row has been listened to.
- `audio/` is gitignored while the spike is unreviewed; remove that line from
  `.gitignore` when the audio is approved for shipping (GitHub Pages needs the
  files committed).
