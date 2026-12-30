#!/usr/bin/env python3
"""Validate Domovoy's hand-entered Russian stress data.

The committed tests/stress-expected.json is the offline golden file used by
node tests/logic.test.js. This script can also rebuild that file and a human
review sheet from pinned OpenRussian CSV exports.

Usage (from the repository root):
  python3 tests/stress_tools.py check
  python3 tests/stress_tools.py build --source-dir .cache

The source CSVs are not needed for `check` or for the JavaScript tests. See
 tests/STRESS-SOURCES.md for provenance, license, and regeneration instructions.
"""

import argparse
import csv
import json
import subprocess
import sys
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TESTS = Path(__file__).resolve().parent
GOLDEN = TESTS / "stress-expected.json"
OVERRIDES = TESTS / "stress-overrides.json"
REVIEW = TESTS / "stress-review-sheet.txt"
DUMP = TESTS / "dump-stress-data.js"

VOWELS = set("аеёиоуыэюя")
STRESS_MARKS = set("'`´\u0300\u0301\u0341")
ACUTE = "\u0301"
TABLES = {
    "nouns": "openrussian-nouns.csv",
    "verbs": "openrussian-verbs.csv",
    "adjectives": "openrussian-adjectives.csv",
    "others": "openrussian-others.csv",
}
# These columns describe a row or contain translations, not word forms.
NON_FORM_FIELDS = {
    "bare", "translations_en", "translations_de", "gender", "partner",
    "animate", "indeclinable", "sg_only", "pl_only", "aspect",
}
SOURCE_COMMIT = "50e210c4803237779cb562bc1abcea529066031c"
SOURCE_URL = "https://github.com/Badestrand/russian-dictionary"
SOURCE_LICENSE = "CC BY-SA 4.0"


def is_cyrillic(char):
    lower = char.lower()
    return "а" <= lower <= "я" or lower == "ё"


def load_current():
    """Extract the real data block through the same Node helper as the app tests."""
    raw = subprocess.check_output(["node", str(DUMP)], cwd=str(ROOT), text=True)
    data = json.loads(raw)
    entries = []
    for word in data["words"]:
        entries.append(("default", word["ru"], word.get("stress")))
    for ru, stress in data.get("extraStress", {}).items():
        entries.append(("extra", ru, stress))
    return entries


def parse_token(token):
    """Return bare spelling, vowel count, and stressed vowel ordinal(s).

    OpenRussian's apostrophe follows the vowel, so `молоко'` means vowel
    ordinal 2 (zero-based). `ё` is inherently stressed and needs no mark.
    No stress is inferred for an unmarked multisyllabic token. Hyphens are
    retained so a compound cannot produce evidence for one of its parts.
    """
    token = unicodedata.normalize("NFC", token)
    letters = []
    stressed = []
    vowel_index = -1
    i = 0
    while i < len(token):
        char = token[i]
        if char in STRESS_MARKS:
            i += 1
            continue
        if char == "-":
            letters.append(char)
            i += 1
            continue
        if not is_cyrillic(char):
            i += 1
            continue
        letters.append(char.lower())
        if char.lower() in VOWELS:
            vowel_index += 1
            j = i + 1
            marked = False
            while j < len(token) and token[j] in STRESS_MARKS:
                marked = True
                j += 1
            if char.lower() == "ё" or marked:
                stressed.append(vowel_index)
        i += 1
    bare = "".join(letters)
    return {
        "bare": bare,
        "vowels": sum(char in VOWELS for char in bare),
        "stressed": sorted(set(stressed)),
    }


def marked_word(bare, stress):
    """Render a bare word with the app's combining-acute convention."""
    if stress is None:
        return bare
    result = []
    vowel_index = -1
    for char in bare:
        result.append(char)
        if char in VOWELS:
            vowel_index += 1
            if vowel_index == stress:
                result.append(ACUTE)
    return "".join(result)


def variants(value):
    """Split a source cell into whole orthographic tokens.

    Commas, whitespace, slashes, and punctuation separate variants. Hyphens
    stay inside a token, preventing `город-мама` from evidence for `мама`.
    """
    tokens = []
    current = []
    for char in value or "":
        if is_cyrillic(char) or char in STRESS_MARKS or char == "-":
            current.append(char)
        elif current:
            tokens.append("".join(current))
            current = []
    if current:
        tokens.append("".join(current))
    return [token for token in tokens if any(is_cyrillic(c) for c in token)]


def read_evidence(source_dir, targets):
    """Collect exact-form evidence from the four OpenRussian tables.

    Both headwords and inflected forms are searched. This matters for entries
    such as `блины` and `столы`, whose stress need not equal the lemma's stress.
    """
    evidence = {target: [] for target in targets}
    seen = set()
    for table, filename in TABLES.items():
        path = source_dir / filename
        if not path.exists():
            raise FileNotFoundError(
                "Missing %s. Download the pinned OpenRussian tables; see "
                "tests/STRESS-SOURCES.md" % path
            )
        with path.open(encoding="utf-8", newline="") as handle:
            for row in csv.DictReader(handle, delimiter="\t"):
                lemma = parse_token(row.get("bare", ""))["bare"]
                gloss = row.get("translations_en", "")
                for field, value in row.items():
                    if not field or field in NON_FORM_FIELDS or not value:
                        continue
                    for token in variants(value):
                        parsed = parse_token(token)
                        bare = parsed["bare"]
                        if bare not in targets:
                            continue
                        key = (bare, table, lemma, field, token)
                        if key in seen:
                            continue
                        seen.add(key)
                        evidence[bare].append({
                            "table": table,
                            "lemma": lemma,
                            "field": field,
                            "form": token,
                            "stress": (parsed["stressed"][0]
                                       if len(parsed["stressed"]) == 1 else None),
                            "stressed": parsed["stressed"],
                            "gloss": gloss,
                            "headword": field == "accented" and lemma == bare,
                        })
    return evidence


def load_overrides():
    if not OVERRIDES.exists():
        return {}
    with OVERRIDES.open(encoding="utf-8") as handle:
        return json.load(handle)


def compact_evidence(items):
    """Keep enough provenance to audit a value without vendoring the CSVs."""
    return [{
        "source": "%s:%s:%s" % (item["table"], item["lemma"], item["field"]),
        "form": item["form"],
        "stress": item["stress"],
        "gloss": item["gloss"][:160],
    } for item in items]


def choose_evidence(items, ru):
    """Return (selected, alternatives, evidence_kind).

    Priority is intentional: the citation headword is the best evidence for a
    citation-form app word; its own paradigm comes next. Other lemmas are used
    only for forms that are not headwords themselves (for example `блины`).
    """
    marked = [item for item in items if item["stress"] is not None]
    headword = [item for item in marked if item["headword"]]
    if headword:
        return headword, [item for item in marked if item not in headword], "headword"
    own_paradigm = [item for item in marked if item["lemma"] == ru]
    if own_paradigm:
        return own_paradigm, [item for item in marked if item not in own_paradigm], "own-paradigm"
    # A one-vowel word has only one possible stress position, even when the
    # source leaves its citation form unmarked.
    if sum(char in VOWELS for char in ru) == 1:
        return [], marked, "monosyllable"
    return marked, [], "other-lemma"


def override_matches(item, match):
    if not match:
        return True
    return all(item.get(key) == value for key, value in match.items())


def build(source_dir):
    current = load_current()
    targets = []
    for _kind, ru, _stress in current:
        if ru not in targets:
            targets.append(ru)
    overrides = load_overrides()
    unknown_overrides = sorted(set(overrides) - set(targets))
    if unknown_overrides:
        raise ValueError("Overrides for unknown words: " + ", ".join(unknown_overrides))
    evidence = read_evidence(source_dir, set(targets))
    golden = {
        "meta": {
            "source": "OpenRussian / Badestrand russian-dictionary",
            "source_url": SOURCE_URL,
            "source_commit": SOURCE_COMMIT,
            "license": SOURCE_LICENSE,
            "convention": "stress is the zero-based ordinal of the stressed vowel; ё is inherently stressed",
            "evidence": "exact headword or inflected form in pinned OpenRussian CSV tables",
            "overrides": "tests/stress-overrides.json",
        },
        "words": {},
    }
    counts = Counter()
    for kind, ru, app_stress in current:
        if ru in golden["words"]:
            continue
        items = evidence.get(ru, [])
        selected, alternatives, evidence_kind = choose_evidence(items, ru)
        values = sorted(set(item["stress"] for item in selected))
        override = overrides.get(ru)
        note = ""
        if override:
            expected = override["stress"]
            status = "curated"
            note = override.get("reason", "")
            match = override.get("match")
            matching = [item for item in items
                        if item["stress"] == expected and override_matches(item, match)]
            if not matching:
                raise ValueError("Override for %s has no matching source evidence" % ru)
            selected = matching
            alternatives = [item for item in items
                            if item["stress"] is not None and item not in matching]
            evidence_kind = "curated"
            if not isinstance(expected, int) or expected < 0:
                raise ValueError("Invalid override for " + ru)
        elif len(values) == 1:
            expected = values[0]
            status = "source-" + evidence_kind
        elif len(values) > 1:
            expected = None
            status = "ambiguous"
            note = "Multiple exact-form stress values; a reviewer must select the intended meaning/form."
        elif evidence_kind == "monosyllable":
            expected = 0
            status = "inferred-monosyllable"
            note = "Only one vowel; no external stress mark is needed."
        else:
            expected = None
            status = "missing"
            note = "No marked exact form found; human/source review required."
        if expected is not None and expected >= sum(char in VOWELS for char in ru):
            raise ValueError("Stress out of range for %s: %r" % (ru, expected))
        counts[status] += 1
        golden["words"][ru] = {
            "stress": expected,
            "marked": marked_word(ru, expected),
            "status": status,
            "app_stress_at_build": app_stress,
            "note": note,
            "evidence": compact_evidence(selected),
            "alternatives": compact_evidence(alternatives),
        }
    with GOLDEN.open("w", encoding="utf-8") as handle:
        json.dump(golden, handle, ensure_ascii=False, indent=2, sort_keys=True)
        handle.write("\n")
    write_review(golden, current)
    print("Wrote %s and %s" % (GOLDEN, REVIEW))
    print("Statuses: " + ", ".join("%s=%d" % x for x in sorted(counts.items())))
    mismatches = [
        (ru, app, golden["words"][ru]["stress"])
        for _kind, ru, app in current
        if golden["words"][ru]["stress"] is not None
        and app != golden["words"][ru]["stress"]
    ]
    print("App/golden mismatches: %d" % len(mismatches))
    for ru, app, expected in mismatches:
        print("  %s: app=%r expected=%r (%s)" %
              (ru, app, expected, golden["words"][ru]["marked"]))
    unresolved = [ru for ru, value in golden["words"].items() if value["stress"] is None]
    if unresolved:
        print("Unresolved: " + ", ".join(unresolved))
    return 0


def write_review(golden, current):
    lines = [
        "Domovoy stress review sheet",
        "Source: OpenRussian, commit " + golden["meta"]["source_commit"],
        "License: " + golden["meta"]["license"] + "; see tests/STRESS-SOURCES.md",
        "Stress is a zero-based vowel ordinal. ´ marks the expected stressed vowel.",
        "Statuses: source-* = dictionary evidence; inferred-monosyllable = one vowel;",
        "curated = explicit override; ambiguous/missing = requires human review.",
        "",
        "word            kind     app  expected  status                  marked / evidence",
    ]
    for kind, ru, app in current:
        value = golden["words"][ru]
        expected = value["stress"]
        expected_label = "?" if expected is None else str(expected)
        evidence = "; ".join(
            "%s %s" % (item["source"], item["form"])
            for item in value["evidence"][:3]
        )
        alternatives = "; ".join(
            "%s %s" % (item["source"], item["form"])
            for item in value.get("alternatives", [])[:3]
        )
        lines.append(("%-15s %-8s %-4s %-9s %-23s %s %s" % (
            ru, kind, str(app), expected_label, value["status"],
            value["marked"], evidence,
        )).rstrip())
        if alternatives:
            lines.append("  other readings: " + alternatives)
        if value["note"]:
            lines.append("  note: " + value["note"])
    unresolved = [ru for ru, value in golden["words"].items() if value["stress"] is None]
    lines.extend(["", "Unresolved words: " + (", ".join(unresolved) if unresolved else "none")])
    REVIEW.write_text("\n".join(lines) + "\n", encoding="utf-8")


def check():
    with GOLDEN.open(encoding="utf-8") as handle:
        golden = json.load(handle)
    current = load_current()
    current_map = {}
    errors = []
    for kind, ru, app in current:
        if ru in current_map and current_map[ru] != app:
            errors.append("%s has conflicting default/extra values" % ru)
        current_map[ru] = app
        value = golden["words"].get(ru)
        if value is None:
            errors.append("%s has no golden entry; run the source review" % ru)
        elif value["stress"] is None:
            errors.append("%s is unresolved (%s)" % (ru, value["status"]))
        elif app != value["stress"]:
            errors.append("%s: app=%r golden=%r (%s)" %
                          (ru, app, value["stress"], value["marked"]))
    for ru in sorted(set(golden["words"]) - set(current_map)):
        errors.append("golden entry %s is no longer in app data" % ru)
    if errors:
        print("Stress check FAIL (%d problems)" % len(errors))
        for error in errors:
            print("  " + error)
        return 1
    statuses = Counter(value["status"] for value in golden["words"].values())
    print("Stress check PASS: %d words (%s)" %
          (len(current_map), ", ".join("%s=%d" % x for x in sorted(statuses.items()))))
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("check", help="compare app data with the committed golden file")
    build_parser = sub.add_parser("build", help="rebuild golden data and review sheet from CSVs")
    build_parser.add_argument("--source-dir", type=Path, default=ROOT / ".cache")
    args = parser.parse_args()
    if args.command == "build":
        return build(args.source_dir)
    return check()


if __name__ == "__main__":
    sys.exit(main())
