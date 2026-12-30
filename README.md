# Домовой (Domovoy) — v1

A small web app to help a heritage speaker (age 7+) practise Russian
pronunciation through play. No accounts, no dependencies, no internet needed
once the page is loaded.

## What's in v1

- **Domovoy** — a friendly house-spirit character (inline SVG, gently animated).
- **Pronunciation game** — listen to a word, record yourself, then compare the
  two recordings back to back, and earn a star.
- **Parent screen** — hold "Для родителей" for 1.5 seconds to open it.
  Add or delete words (Russian word + emoji), and tap a syllable to mark the
  word's stress (used by the stress game). The app UI is Russian-only.
- **Stress game «Где ударение?»** — two levels: listen and tap the stressed
  syllable, or read the word with its stress mark aloud and compare with the
  model voice. Known words get their stress auto-filled from a built-in
  dictionary; mark others in the parent screen.
- **v3 — words & tracking**: ~125 categorized words (семья, животные, еда,
  дом, природа, игрушки, действия, другое) with stress + emoji, bulk add,
  category filter chips in games; Leitner box tracking (boxes 1–5, intervals
  now/+1d/+3d/+7d/+30d) with due-first word selection; ✅ Получилось /
  🔁 Сложно parent judgment buttons; in-session retry queue for difficult
  words; parent overview sorted by difficulty with box dots and summary
  counts. Spoken praise removed — sound and confetti only.
- **Polish** — animated domovoy (blinking, waving, moods), speech bubble,
  WebAudio sound effects with a mute toggle, confetti, animated background.
  All vanilla HTML/CSS/JS/SVG — no build step, works offline.

Words and stars are stored only in this browser's localStorage on this device.
Nothing is uploaded anywhere.

The model voice is currently the computer's Russian text-to-speech voice —
a placeholder until real parent recordings are added (planned for v2).

## Run it on this laptop

    cd /Users/dstranger/dev/domovoy
    python3 -m http.server 8000

Then open http://localhost:8000 in a browser (Chrome gives the smoothest
microphone experience). The browser will ask permission to use the microphone —
that is needed for the recording game.

## Publish to GitHub Pages (later, for the iPad)

1. Create a new repository on github.com (e.g. `domovoy`).
2. Push this folder to it.
3. In the repo: Settings → Pages → Source: "Deploy from a branch" →
   `main` / `(root)` → Save.
4. Open `https://<your-username>.github.io/domovoy/` on the iPad in Safari,
   then Share → Add to Home Screen.

Served over https, the microphone will work on the iPad too.

## Run the logic tests

    node tests/logic.test.js

Validates the word data (stress indices, syllable chips, dictionary) and the
tracking logic (Leitner boxes, due-first selection, retry queue, filters).

## Ideas for v2+

- Record your own voice as the model audio for each word.
- More games: word stress, soft/hard consonants, cases through play.
- A reward system: decorate the domovoy's house with earned stars.
