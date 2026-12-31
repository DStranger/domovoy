#!/usr/bin/env python3
"""Generate Domovoy's word audio with Silero TTS (Russian).

Reads the word list from js/words.js (via the existing node dump helper),
converts each word's stress position (0-based vowel index, the same index the
app uses for its stress chips) to Silero's stress notation ('+' immediately
before the stressed vowel), synthesizes one WAV per word into audio/, and
builds a static review page for listening.

Usage (from the repository root):
  .venv/bin/python tts/generate.py synth [--model v5_6_ru] [--voice xenia]
                                         [--sample-rate 48000] [--limit N] [--force]
  .venv/bin/python tts/generate.py cases [--limit N] [--force]
  .venv/bin/python tts/generate.py convert [--bitrate 64]
  .venv/bin/python tts/generate.py review

Requires torch, numpy and omegaconf inside .venv. The Silero model is
downloaded from torch hub on first use and cached under ~/.cache/torch.
See tts/README.md for background and limitations.
"""

import argparse
import html
import inspect
import json
import subprocess
import wave
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
TTS = Path(__file__).resolve().parent
AUDIO = ROOT / "audio"
CASES_DIR = AUDIO / "cases"
MANIFEST = AUDIO / "manifest.json"
REVIEW = AUDIO / "review.html"
CASE_OVERRIDES = TTS / "case-overrides.json"

VOWELS = set("аеёиоуыэюя")
ACUTE = "́"

# Speed selector for the review page (plain strings, not f-strings, so the
# JS braces need no escaping). Lets the reviewer audition playback rates
# without regenerating audio; the app's own default rate lives in js/app.js.
# The toolbar sits at the top; the script must run AFTER the audio elements
# exist (end of body) and re-queries them on every click.
SPEED_TOOLBAR = """<div class='speed'>Speed:
  <button data-rate='1'>100%</button>
  <button data-rate='0.9'>90%</button>
  <button data-rate='0.8'>80%</button>
  <button data-rate='0.7'>70%</button>
</div>"""

SPEED_SCRIPT = """<script>
(function () {
  function setRate(r) {
    document.querySelectorAll('audio').forEach(function (a) {
      a.defaultPlaybackRate = r;
      a.playbackRate = r;
      a.preservesPitch = true;
    });
    document.querySelectorAll('.speed button').forEach(function (b) {
      b.classList.toggle('active', parseFloat(b.dataset.rate) === r);
    });
  }
  document.querySelectorAll('.speed button').forEach(function (b) {
    b.addEventListener('click', function () { setRate(parseFloat(b.dataset.rate)); });
  });
  setRate(0.8); // keep in sync with DEFAULT_SPEECH_RATE in js/app.js
})();
</script>"""

# Silero defaults (see tts/README.md); all overridable on the CLI.
# v5_6_ru / 48 kHz won the A/B listening comparison (audio/compare.html) for
# timbre; explicit '+' stress marks are honored on it (verified by ear and by
# the м+ама vs мам+а waveform check during the spike).
DEFAULT_MODEL = "v5_6_ru"
DEFAULT_VOICE = "xenia"        # v4_ru/v5_ru voices: aidar, baya, kseniya, xenia, eugene
DEFAULT_SAMPLE_RATE = 48000    # models also support 8000 and 24000


def load_words():
    """Dump WORDS_DATA via the existing node helper; dedupe by ru."""
    out = subprocess.run(
        ["node", "tests/dump-words.js"],
        cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout
    by_ru = {}
    for w in json.loads(out):
        ru = w["ru"]
        if ru in by_ru and by_ru[ru].get("stress") != w.get("stress"):
            raise SystemExit(f"conflicting stress data for {ru!r}")
        by_ru.setdefault(ru, w)
    return list(by_ru.values())


def load_manifest():
    """Load audio/manifest.json, preserving both words and sentences sections."""
    m = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    m.setdefault("words", [])
    m.setdefault("sentences", [])
    return m


def save_manifest(m):
    MANIFEST.write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8")


def load_case_texts():
    """Distinct texts the case game speaks, via tests/dump-cases.js.

    Keys are normalized by js/speech.js normalizeSpokenText on the Node side,
    so they match the app's lookup exactly.
    """
    out = subprocess.run(
        ["node", "tests/dump-cases.js"],
        cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout
    return json.loads(out)


def load_case_overrides():
    """tts/case-overrides.json: normalized spoken text -> Silero input with
    explicit '+' stress marks. Review fixes land here; missing file = no
    overrides (pure auto-stress draft)."""
    if CASE_OVERRIDES.exists():
        return json.loads(CASE_OVERRIDES.read_text(encoding="utf-8"))
    return {}


def vowel_positions(word):
    return [i for i, ch in enumerate(word) if ch.lower() in VOWELS]


def silero_text(word, stress):
    """Silero stress notation: '+' immediately before the stressed vowel.

    Verified against the official example texts in snakers4/silero-models
    (e.g. 'В н+едрах т+ундры ... +ядра к+едров').
    """
    positions = vowel_positions(word)
    if stress is None or not 0 <= stress < len(positions):
        raise ValueError(
            f"{word!r}: stress {stress} out of range ({len(positions)} vowels)"
        )
    at = positions[stress]
    return word[:at] + "+" + word[at:]


def marked(word, stress):
    """Acute after the stressed vowel, mirroring js/syllables.js withMark."""
    at = vowel_positions(word)[stress]
    return word[: at + 1] + ACUTE + word[at + 1:]


def verify_conversion(words):
    """Cross-check the Python conversion against the app's own rendering.

    The app indexes stress by syllable chip; js/syllables.js documents the
    invariant chip index == vowel index. This proves it holds for every word
    (including any future curated splits) before audio is generated.
    """
    out = subprocess.run(
        ["node", "tts/dump-marked.js"],
        cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout
    app = dict(json.loads(out))
    problems = []
    for w in words:
        ru, stress = w["ru"], w.get("stress")
        if stress is None:
            continue
        try:
            mine = marked(ru, stress)
        except IndexError:
            problems.append(f"{ru}: stress {stress} out of range")
            continue
        if mine != app.get(ru):
            problems.append(f"{ru}: python {mine!r} != app {app.get(ru)!r}")
    if problems:
        raise SystemExit("stress conversion mismatch:\n" + "\n".join(problems))
    print(f"stress conversion verified against the app for {len(words)} words")


def load_model(model_id):
    """Load a Silero TTS package model (v3_1_ru, v4_ru, v5_*_ru, ...)."""
    import torch

    kwargs = dict(
        repo_or_dir="snakers4/silero-models",
        model="silero_tts",
        language="ru",
        speaker=model_id,
    )
    try:
        model, _example_text = torch.hub.load(**kwargs, trust_repo=True)
    except TypeError:  # older torch without trust_repo
        model, _example_text = torch.hub.load(**kwargs)
    return model


def synthesize(model, text, voice, sample_rate):
    """One utterance via the package model's apply_tts.

    Passes the stress/ё flags the loaded model actually supports (v4_ru:
    put_accent, put_yo; v5_*_ru add put_stress_homo, put_yo_homo), so explicit
    '+' marks in the text are honored and unmarked words get auto-stress.
    """
    wanted = {
        "text": text,
        "speaker": voice,
        "sample_rate": sample_rate,
        "put_accent": True,
        "put_yo": True,
    }
    params = inspect.signature(model.apply_tts).parameters
    kwargs = {k: v for k, v in wanted.items() if k in params}
    return model.apply_tts(**kwargs)


def write_wav(path, audio, sample_rate):
    import numpy as np

    x = np.asarray(audio, dtype=np.float32).reshape(-1)
    peak = float(np.abs(x).max()) if len(x) else 0.0
    if peak > 0.999:
        # Scale the whole utterance down instead of hard-clipping: clipping
        # flattens peaks and adds audible distortion (found on «спать», whose
        # raw float peak is ~1.04).
        print(f"  note: {path.name}: raw peak {peak:.3f} over full scale, scaled to 0.99")
        x = x * (0.99 / peak)
    pcm = (x.clip(-1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        w.writeframes(pcm.tobytes())
    return len(pcm) / float(sample_rate)


def cmd_synth(args):
    words = load_words()
    verify_conversion(words)
    if args.limit:
        words = words[: args.limit]

    AUDIO.mkdir(exist_ok=True)
    print(f"loading Silero model {args.model!r} (first run downloads it, ~100-300 MB)...")
    model = load_model(args.model)
    print(f"model loaded; voice={args.voice}, sample_rate={args.sample_rate}")

    manifest = load_manifest()
    manifest["model"] = f"silero_tts/ru/{args.model}"
    manifest["voice"] = args.voice
    manifest["sampleRate"] = args.sample_rate
    done = {e["ru"]: e for e in manifest["words"]}

    todo = []
    for w in words:
        ru = w["ru"]
        path = AUDIO / f"{ru}.wav"
        if path.exists() and not args.force and ru in done:
            continue
        todo.append((w, silero_text(ru, w["stress"]), path))

    print(f"{len(todo)} words to synthesize ({len(words) - len(todo)} already on disk)")
    for w, text, path in todo:
        audio = synthesize(model, text, args.voice, args.sample_rate)
        seconds = write_wav(path, audio, args.sample_rate)
        done[w["ru"]] = {
            "ru": w["ru"], "cat": w.get("cat"), "emoji": w.get("emoji", ""),
            "stress": w["stress"], "text": text,
            "file": path.name, "seconds": round(seconds, 2),
        }
        print(f"  {w['ru']:<12} {text:<14} {seconds:5.2f}s -> {path.name}")

    manifest["words"] = [done[ru] for ru in done]
    save_manifest(manifest)
    print(f"wrote {MANIFEST.relative_to(ROOT)} ({len(manifest['words'])} words)")
    print("now run: .venv/bin/python tts/generate.py review")


def cmd_cases(args):
    """Draft audio for the case game: completed sentences + frame prefixes.

    Stress is AUTO-predicted by the model (no reviewed stress data exists for
    inflected forms — see js/cases.js header). Every file is a draft until
    reviewed by ear; fixes go into tts/case-overrides.json as explicit '+'
    marks, then delete the flagged .wav files and re-run this command.
    """
    data = load_case_texts()
    overrides = load_case_overrides()
    items = []
    for s in data["sentences"]:
        items.append({"kind": "sentence", "id": s["id"], "text": s["text"],
                      "file": f"cases/{s['id']}.wav"})
    for p in data["prefixes"]:
        slug = p["text"].replace(" ", "-")
        items.append({"kind": "prefix", "text": p["text"],
                      "file": f"cases/prefix-{slug}.wav"})
    if args.limit:
        items = items[: args.limit]

    CASES_DIR.mkdir(parents=True, exist_ok=True)
    print(f"loading Silero model {args.model!r}...")
    model = load_model(args.model)
    print(f"model loaded; voice={args.voice}, sample_rate={args.sample_rate}"
          f" ({len(overrides)} stress overrides active)")

    manifest = load_manifest()
    manifest["model"] = f"silero_tts/ru/{args.model}"
    manifest["voice"] = args.voice
    manifest["sampleRate"] = args.sample_rate
    done = {e["text"]: e for e in manifest["sentences"]}

    todo = []
    for it in items:
        path = AUDIO / it["file"]
        if path.exists() and not args.force and it["text"] in done:
            continue
        todo.append((it, overrides.get(it["text"], it["text"]), path))

    print(f"{len(todo)} texts to synthesize ({len(items) - len(todo)} already on disk)")
    for it, input_text, path in todo:
        audio = synthesize(model, input_text, args.voice, args.sample_rate)
        seconds = write_wav(path, audio, args.sample_rate)
        entry = {"kind": it["kind"], "text": it["text"], "input": input_text,
                 "file": it["file"], "seconds": round(seconds, 2)}
        if it.get("id"):
            entry["id"] = it["id"]
        done[it["text"]] = entry
        flag = " (override)" if input_text != it["text"] else ""
        print(f"  {it['text']:<24} {input_text:<24} {seconds:5.2f}s -> {it['file']}{flag}")

    manifest["sentences"] = [done[t] for t in done]
    save_manifest(manifest)
    print(f"wrote {MANIFEST.relative_to(ROOT)} ({len(manifest['sentences'])} texts)")
    print("now run: .venv/bin/python tts/generate.py review")


def cmd_convert(args):
    """Encode every manifest-referenced WAV to MP3 and point the manifest at it.

    MP3 (not Ogg) for universal browser support incl. Safari/iPad. WAV masters
    stay on disk — they are regenerable via synth/cases; delete them before
    committing if you only want to ship MP3s. Re-run after any synth/cases.
    """
    import lameenc

    manifest = load_manifest()
    entries = manifest["words"] + manifest["sentences"]
    total_wav = total_mp3 = 0
    converted = 0
    for e in entries:
        if e["file"].endswith(".mp3"):
            continue
        wav = AUDIO / e["file"]
        if not wav.exists():
            print(f"  WARNING {e['file']}: wav missing, entry left unchanged")
            continue
        mp3 = wav.with_suffix(".mp3")
        with wave.open(str(wav)) as w:
            sr, ch = w.getframerate(), w.getnchannels()
            pcm = w.readframes(w.getnframes())
        enc = lameenc.Encoder()
        enc.set_bit_rate(args.bitrate)
        enc.set_in_sample_rate(sr)
        enc.set_channels(ch)
        enc.set_quality(2)
        mp3.write_bytes(enc.encode(pcm) + enc.flush())
        total_wav += wav.stat().st_size
        total_mp3 += mp3.stat().st_size
        e["file"] = str(mp3.relative_to(AUDIO))
        converted += 1
    save_manifest(manifest)
    print(f"converted {converted} files to {args.bitrate} kbps MP3: "
          f"{total_wav / 1e6:.1f} MB WAV -> {total_mp3 / 1e6:.2f} MB MP3")
    print("now run: .venv/bin/python tts/generate.py review")


def cmd_review(args):
    if not MANIFEST.exists():
        raise SystemExit("no audio/manifest.json yet — run synth first")
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    words = manifest["words"]

    rows = []
    cat = None
    for e in words:
        if e.get("cat") != cat:
            cat = e.get("cat")
            rows.append(f"<h2>{html.escape(str(cat))}</h2>")
        src = quote(e["file"])
        rows.append(
            "<div class='row'>"
            f"<span class='emoji'>{html.escape(e.get('emoji') or '')}</span>"
            f"<span class='word'>{html.escape(marked(e['ru'], e['stress']))}</span>"
            f"<code>{html.escape(e['text'])}</code>"
            f"<audio controls preload='none' src=\"{src}\"></audio>"
            f"<span class='sec'>{e['seconds']}s</span>"
            "</div>"
        )

    sentences = manifest.get("sentences", [])
    if sentences:
        rows.append("<h2>Case-game sentences &amp; prefixes</h2>")
        rows.append("<p class='note'>Drafts: rows with an orange input had stress "
                    "auto-predicted by the model (no '+' marks) — listen extra "
                    "carefully. Fixes go into tts/case-overrides.json.</p>")
        for e in sentences:
            src = quote(e["file"])
            input_text = e.get("input", e["text"])
            draft = input_text == e["text"]
            rows.append(
                "<div class='row sent'>"
                f"<span class='word'>{html.escape(e['text'])}</span>"
                f"<code class='{'draft' if draft else ''}'>{html.escape(input_text)}</code>"
                f"<audio controls preload='none' src=\"{src}\"></audio>"
                f"<span class='sec'>{e['seconds']}s</span>"
                "</div>"
            )

    page = f"""<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Domovoy TTS review — {html.escape(str(manifest.get('voice')))}</title>
<style>
  body {{ font-family: sans-serif; max-width: 760px; margin: 2rem auto; padding: 0 1rem; }}
  h1 {{ font-size: 1.3rem; }}
  h2 {{ font-size: 1rem; margin: 1.5rem 0 0.5rem; color: #666; }}
  .row {{ display: flex; align-items: center; gap: 0.75rem; padding: 0.3rem 0;
         border-bottom: 1px solid #eee; }}
  .emoji {{ width: 1.6rem; }}
  .word {{ width: 9rem; font-size: 1.15rem; }}
  code {{ width: 10rem; color: #888; font-size: 0.85rem; }}
  audio {{ height: 2rem; flex: 1; }}
  .sec {{ width: 3rem; color: #999; font-size: 0.8rem; text-align: right; }}
  .sent .word {{ width: auto; min-width: 13rem; }}
  code.draft {{ color: #c80; }}
  .note {{ font-size: 0.85rem; color: #c80; }}
  .speed {{ margin: 0.5rem 0 1rem; }}
  .speed button {{ margin-right: 0.4rem; padding: 0.2rem 0.6rem; cursor: pointer; }}
  .speed button.active {{ background: #333; color: #fff; }}</style>
</head>
<body>
<h1>TTS review — Silero {html.escape(str(manifest.get('model')))}
    / voice: {html.escape(str(manifest.get('voice')))}
    / {manifest.get('sampleRate')} Hz</h1>
<p>Serve the repo root (<code>python3 -m http.server 8000</code>) and open
   <code>/audio/review.html</code>. Each row: the word as the app renders it
   (acute = expected stress), the Silero input text ('+' marks the stressed
   vowel), and the generated audio. Listen for: correct stress, natural
   sound, no clipped endings.</p>
{SPEED_TOOLBAR}
{chr(10).join(rows)}
{SPEED_SCRIPT}
</body>
</html>
"""
    REVIEW.write_text(page, encoding="utf-8")
    print(f"wrote {REVIEW.relative_to(ROOT)} — serve the repo root and open /audio/review.html")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = parser.add_subparsers(dest="cmd", required=True)

    def add_model_args(p, limit_help):
        p.add_argument("--model", default=DEFAULT_MODEL,
                       help="Silero model id (v4_ru, v5_6_ru, v3_1_ru, ...)")
        p.add_argument("--voice", default=DEFAULT_VOICE,
                       help="voice within the model (aidar, baya, kseniya, xenia, eugene)")
        p.add_argument("--sample-rate", type=int, default=DEFAULT_SAMPLE_RATE,
                       help="8000, 24000 or 48000")
        p.add_argument("--limit", type=int, default=0, help=limit_help)
        p.add_argument("--force", action="store_true", help="regenerate existing files")

    synth = sub.add_parser("synth", help="synthesize word audio into audio/")
    add_model_args(synth, "only the first N words")
    synth.set_defaults(func=cmd_synth)

    cases = sub.add_parser("cases", help="draft case-game sentence/prefix audio into audio/cases/")
    add_model_args(cases, "only the first N texts")
    cases.set_defaults(func=cmd_cases)

    convert = sub.add_parser("convert", help="encode manifest WAVs to MP3 and update the manifest")
    convert.add_argument("--bitrate", type=int, default=64, help="MP3 bitrate in kbps (mono speech)")
    convert.set_defaults(func=cmd_convert)

    review = sub.add_parser("review", help="build audio/review.html from the manifest")
    review.set_defaults(func=cmd_review)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
