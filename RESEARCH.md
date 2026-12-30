# Design research

General research and existing products that informed Domovoy. These are
group-level references, not individual assessments or diagnostics.

## Learning science

- **Spaced repetition:** Cepeda et al. (2006), a meta-analysis of 317
  experiments, found that distributed practice improves long-term retention
  compared with massed practice. https://pubmed.ncbi.nlm.nih.gov/16719566/
- **Game-based learning:** reviews associate well-aligned games with vocabulary
  learning and motivation. https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2024.1307881/full
- **Reading practice:** Duolingo ABC uses structured letter-sound instruction.
  https://abc.duolingo.com/
- **Read-aloud practice:** Google Read Along is an example of listening and
  reading practice with speech technology. https://blog.google/technology/ai/bolo-literacy/

## Pronunciation and feedback

- Automated pronunciation scoring can be unreliable; ELSA is one example of a
  product with language and audience restrictions.
  https://www.researchgate.net/publication/355792692_A_Critical_Review_of_ELSA_A_Pronunciation_App
- Native-speaker recordings provide a useful comparison model.
  https://forvo.com
- Human feedback is another established feedback model.
  https://speechling.com

**Design choice:** Domovoy uses record-and-compare with human judgment rather
than automated pronunciation scoring.

## Existing products

| Product | Pattern referenced | Link |
|---|---|---|
| Pili Pop | Russian pronunciation activities | https://research.com/software/language-learner-for-kids |
| Gus on the Go | Vocabulary, stories, and culture | https://www.gusonthego.com/gus-on-the-go-languages/gus-on-the-go-russian/ |
| Little Pim | Input-first language exposure | https://www.littlepim.com/russian-for-kids |
| Drops | Short visual-vocabulary sessions | https://research.com/software/language-learner-for-kids |
| Anki / Duolingo | Spaced-repetition scheduling | https://apps.ankiweb.net https://www.duolingo.com |

These products are references for interaction patterns, not endorsements or
claims of equivalent effectiveness.

## Current design choices

- **Listen and repeat:** model audio, local recording, and playback comparison.
- **Stress: listen:** audio followed by stressed-syllable selection.
- **Stress: read:** visible stress marks, reading, recording, and comparison.
- **Choose the word:** short sentence frames with a blank; the child selects
  the word form that fits and gets immediate automatic feedback.
- **Word management and progress:** categories, custom words, difficulty-based
  review, and a Leitner-style schedule with intervals of now, +1 day, +3 days,
  +7 days, and +30 days.
- **Local-only data:** words, stars, and progress stay in browser storage;
  recordings stay on the device; no accounts or cloud scoring are used.

## Russian stress and vowel reduction

- **Akanye** is the merger of unstressed /o/ and /a/ in many Russian varieties.
  For example, `молоко́` is commonly transcribed approximately as
  `[məlɐˈko]`. https://en.wikipedia.org/wiki/Akanye
- Russian word stress is lexical and can move between forms, such as
  `стол` → `столы́`. Stress marks are used in dictionaries and learning
  materials. https://en.wikipedia.org/wiki/Stress_(linguistics)
- Consequently, the stress activities combine listening, visual stress marks,
  syllable selection, and read-aloud comparison.

## Validation references

- Syllable splitting uses a JavaScript port of `rusyll`, based on Avanesov
  sonority rules. https://pypi.org/project/rusyll/
- Stress values are checked against pinned OpenRussian CSV tables. Provenance,
  licenses, matcher rules, and regeneration commands are documented in
  `tests/STRESS-SOURCES.md`.
- Offline validation commands:

```bash
node tests/logic.test.js
python3 tests/stress_tools.py check
```
