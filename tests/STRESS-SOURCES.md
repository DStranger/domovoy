# Stress data sources and regeneration

## What is committed

- `tests/stress-expected.json` is the reviewed offline golden file for all
  147 current entries: 128 `WORDS_DATA` words plus 19 `EXTRA_STRESS` entries.
- `tests/stress-overrides.json` records the six parent-approved interpretations
  where the same spelling has more than one valid stress pattern.
- `tests/stress-review-sheet.txt` is the human-readable evidence sheet.
- `tests/stress_tools.py` rebuilds the golden file and review sheet from pinned
  source tables, or checks the app against the committed golden file.
- `tests/logic.test.js` checks exact key coverage, app values, rendered stress
  marks, the vowel/chip invariant, and the real `loadWords()` migration.

The app does not download or query any of these sources at runtime. Custom
words stored only in a browser's `localStorage` are not covered by the committed
golden file.

## Primary source: OpenRussian CSV tables

- **Source:** OpenRussian / Badestrand `russian-dictionary`
- **Repository:** https://github.com/Badestrand/russian-dictionary
- **Pinned commit:** `50e210c4803237779cb562bc1abcea529066031c`
- **License:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/

The four tab-separated tables used by `stress_tools.py` are:

| Local file (in ignored `.cache/`) | SHA-256 |
|---|---|
| `openrussian-nouns.csv` | `c388f9e6dde51932832be8d7e9afdbe9f0acee72fcf70677f0fe25ea61293c84` |
| `openrussian-verbs.csv` | `8659de6799b949fb35f080b08088fb7d347ed300490954ebb380a31642646e1d` |
| `openrussian-adjectives.csv` | `89ab5d10dcd2f21f6b485de704aef372f32251468e3aa96f18b21e259f26b80a` |
| `openrussian-others.csv` | `9f22a16b17fc9a564298112168b667fced11aafb254ccebf5b7544fc37cdaa92` |

They can be downloaded from the repository's `nouns.csv`, `verbs.csv`,
`adjectives.csv`, and `others.csv` tables at the pinned commit, then renamed to
the local names above. The raw-file URL pattern is:

```text
https://raw.githubusercontent.com/Badestrand/russian-dictionary/50e210c4803237779cb562bc1abcea529066031c/<table>.csv
```

The source tables are not vendored into the app or into git. The committed
golden JSON contains only the small reviewed subset and compact evidence
citations needed to audit it.

### Modifications and attribution

The source apostrophe stress notation is parsed into a zero-based stressed
vowel ordinal. The app renders that ordinal with a combining acute accent
(U+0301). Exact headword and inflected-form evidence is selected, ambiguous
readings are exposed for review, and six interpretations are explicitly
curated in `stress-overrides.json`. These are modifications to the source data.

When redistributing the derived stress data, retain this attribution and the
CC BY-SA 4.0 license notice:

> Domovoy stress data is derived from OpenRussian / Badestrand
> `russian-dictionary` (commit `50e210c4803237779cb562bc1abcea529066031c`),
> licensed under CC BY-SA 4.0. Domovoy parses and selects exact word-form
> evidence, converts stress notation, and adds parent-reviewed overrides.
> The derived data is distributed under CC BY-SA 4.0.

## Secondary derived cross-check (not an independent authority)

An earlier comparison used this derived dataset:

- URL: https://raw.githubusercontent.com/cestmoi111/russian-language-data/main/data/stress-db.json
- Observed source commit: `4d66d44541fc5318a4acc33ebc8df73d0f4d403f`
- Local size: 2,437,773 bytes; 53,381 entries
- Local SHA-256: `47e7410f70a1ccdcb0ebbb09c17a61208bca8bb3fc5cbe03b1327026fa53ecde`
- License: CC BY-SA 4.0

It is derived from the same general OpenRussian data. Agreement with it is a
format/cross-check, **not independent linguistic confirmation**. It is not
needed for `stress_tools.py check` or for the JavaScript tests.

OpenCorpora was also inspected and rejected for this particular validation:
the standard XML export investigated here contained morphology but no usable
stress marks. The inspected snapshot was `opencorpora-snapshot-2024`
(`dict.opcorpora.xml.bz2`, 16,962,307 bytes, SHA-256
`f27150955c5f0978ece14348096f7d1380fc3564b08fdf99f129ede586309b6c`, XML
revision `417258`). It is not a source for the golden file.

## Matcher rules

`stress_tools.py` deliberately uses exact whole-word evidence, in this order:

1. A marked exact citation headword.
2. The word's own inflectional paradigm.
3. For a one-vowel word only, infer stress ordinal `0` when appropriate.
4. Exact inflected forms from other lemmas only when needed (for example
   `пельмени` and `блины`).
5. An explicit override must still have matching source evidence.

Hyphens are retained during tokenization, so a compound such as
`город-мама` cannot leak evidence for `мама`. Unmarked multisyllabic forms are
not guessed. `ё` is treated as inherently stressed. Multiple marked values are
reported as ambiguous rather than silently choosing one.

The current 147 entries have these statuses:

```text
curated=6
inferred-monosyllable=11
source-headword=106
source-other-lemma=3
source-own-paradigm=21
```

## Parent-approved overrides

| Word | Stress | Intended reading |
|---|---:|---|
| `писать` | 1 | `писа́ть` — to write, not `пи́сать` — to pee |
| `города` | 2 | nominative plural `города́`, not genitive singular `го́рода` |
| `руки` | 0 | nominative plural `ру́ки`, not `руки́` |
| `воды` | 0 | nominative plural `во́ды`, not `воды́` |
| `земли` | 0 | nominative plural `зе́мли`, not `земли́` |
| `зимы` | 0 | nominative plural `зи́мы`, not `зимы́` |

The reasons and exact source-form matches are in `stress-overrides.json`.
Parent review remains final for homographs, inflected forms, and exceptions;
a dictionary is evidence, not an infallible authority.

## Regeneration and validation

Run from the repository root. `check` and the JavaScript tests need no network
or source CSVs. `build` needs the four pinned files in `.cache/` (or another
directory passed with `--source-dir`).

```bash
# Rebuild the golden JSON and human review sheet from pinned CSV evidence.
python3 tests/stress_tools.py build --source-dir .cache

# Inspect the sheet, resolve any ambiguous/missing words with the parent,
# and record approved interpretations in tests/stress-overrides.json.
# Then run the pass/fail check (build itself is intentionally review-friendly
# and can return success while printing mismatches or unresolved words).
python3 tests/stress_tools.py check

# Run the app data, rendering, migration, and tracking tests.
node tests/logic.test.js
```

The separate rusyll syllable golden/review artifacts can be regenerated with:

```bash
node tests/dump-words.js | .venv/bin/python tests/gen-expected.py
```

That command requires the development virtualenv with `rusyll` installed; it
is not a runtime dependency of the app.

## Limitations and saved-list migration

- Stress is stored as a zero-based vowel ordinal. The current syllable-chip
  invariant is exactly one vowel per chip, so the vowel ordinal and chip index
  coincide; tests enforce this rather than silently changing the data model.
- Syllable splitting is a separate rusyll/Avanesov-based process. Its review
  sheet still requires parent review; stress validation does not prove that a
  syllable split is pedagogically or phonetically correct.
- The one-time saved-list migration corrects only exact legacy numeric values
  on records whose spelling **and emoji** match a built-in word. Records with a
  different or missing emoji are left unchanged for parent review. This avoids
  guessing when a custom word reuses a built-in spelling; a custom record
  identical in both fields is indistinguishable from the old built-in record.
- The migration version is written only after a required word-list write
  succeeds, so a failed write can be retried. Fresh defaults are already
  current and are not migrated.
