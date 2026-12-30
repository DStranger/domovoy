#!/usr/bin/env python3
"""Runs rusyll (Avanesov-style sonority rules) over all built-in words and
compares with the app's current splitter. Writes tests/syllable-review.txt.
Usage: node tests/dump-words.js | .venv/bin/python tests/syllable-review.py
"""
import json
import sys
from rusyll.rusyll import word_to_syllables_safe

VOWELS = "аеёиоуыэюя"


def current_split(word):
    """Verbatim port of the app's current JS splitter."""
    syllables, chip = [], ""
    for ch in word:
        chip += ch
        if ch.lower() in VOWELS:
            syllables.append(chip)
            chip = ""
    if chip:
        if syllables:
            syllables[-1] += chip
        else:
            syllables.append(chip)
    return syllables


def chip_of_vowel(chips, vindex):
    """Return (chip_index, chip_text) containing the vowel with index vindex."""
    if vindex is None:
        return None, None
    count = -1
    for i, ch in enumerate(chips):
        for c in ch:
            if c.lower() in VOWELS:
                count += 1
                if count == vindex:
                    return i, ch
    return None, None


words = json.load(sys.stdin)
lines = []
agree = 0
disagreements = []
for w in words:
    ru, stress = w["ru"], w.get("stress")
    lib = word_to_syllables_safe(ru)
    cur = current_split(ru)
    same = lib == cur
    if same:
        agree += 1
    else:
        disagreements.append((ru, lib, cur))
    li, lchip = chip_of_vowel(lib, stress)
    ci, cchip = chip_of_vowel(cur, stress)
    lines.append(
        f"{ru:15s} stress={stress}  lib={'|'.join(lib):22s} cur={'|'.join(cur):22s} "
        f"{'SAME' if same else 'DIFF':4s} lib_stress_chip={lchip!s:8s} cur_stress_chip={cchip}"
    )

out = [f"total={len(words)} agree={agree} disagree={len(disagreements)}", ""]
out.extend(lines)
out.append("")
out.append("=== DISAGREEMENTS (rusyll vs current app splitter) ===")
for ru, lib, cur in disagreements:
    out.append(f"{ru:15s} rusyll={'|'.join(lib):22s} current={'|'.join(cur)}")
text = "\n".join(out)

with open("/Users/dstranger/dev/domovoy/tests/syllable-review.txt", "w") as f:
    f.write(text + "\n")

print("\n".join(out[:12]))
print("...")
print(f"=== {len(disagreements)} disagreements, full sheet: tests/syllable-review.txt ===")
for ru, lib, cur in disagreements[:40]:
    print(f"{ru:15s} rusyll={'|'.join(lib):22s} current={'|'.join(cur)}")
