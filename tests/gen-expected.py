#!/usr/bin/env python3
"""Reads WORDS_DATA JSON from stdin (node tests/dump-words.js).
Writes:
  tests/rusyll-expected.json  - {word: [chips]} golden data from rusyll
  tests/review-sheet.txt      - human-readable sheet with stress marks, for parent review
Usage: node tests/dump-words.js | .venv/bin/python tests/gen-expected.py
"""
import json
import sys
from pathlib import Path
from rusyll.rusyll import word_to_syllables_safe

TESTS = Path(__file__).resolve().parent

VOWELS = "аеёиоуыэюя"
MARK = "\u0301"


def chip_of_vowel(chips, vindex):
    if vindex is None:
        return None
    count = -1
    for i, ch in enumerate(chips):
        for c in ch:
            if c.lower() in VOWELS:
                count += 1
                if count == vindex:
                    return i
    return None


def mark_chip(chip):
    for i, c in enumerate(chip):
        if c.lower() in VOWELS:
            return chip[: i + 1] + MARK + chip[i + 1 :]
    return chip


words = json.load(sys.stdin)
expected = {}
sheet = [
    "Syllable review sheet - rusyll (Avanesov sonority rules) splits, stress marked with ´",
    "Please check each line; note corrections as: word -> correct|split",
    "",
]
for w in words:
    ru, stress = w["ru"], w.get("stress")
    chips = word_to_syllables_safe(ru)
    expected[ru] = chips
    ci = chip_of_vowel(chips, stress)
    marked = [mark_chip(c) if i == ci else c for i, c in enumerate(chips)]
    stress_label = f"#{stress + 1}" if stress is not None else "?"
    sheet.append(f"{ru:15s} ->  {'|'.join(marked):30s} (stress vowel {stress_label})")

with (TESTS / "rusyll-expected.json").open("w", encoding="utf-8") as f:
    json.dump(expected, f, ensure_ascii=False, indent=1)
with (TESTS / "review-sheet.txt").open("w", encoding="utf-8") as f:
    f.write("\n".join(sheet) + "\n")
print(f"words={len(words)} -> tests/rusyll-expected.json + tests/review-sheet.txt written")
