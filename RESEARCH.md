# Research base for the Domovoy app

Evidence and existing products this project builds on, with links.
Collected December 2026. Figures come from the cited papers or secondary
coverage of them — treat them as pointers, not gospel. Where something was
our own assumption rather than evidence, it is marked as such in section 7.

## 1. Heritage language learners — what research says

Heritage speakers (home language is a minority language, societal language
dominant) typically retain **near-native pronunciation and listening
comprehension** — sometimes with a subtle "heritage accent". Their documented
weaknesses are **literacy, vocabulary and grammar**, especially inflectional
morphology (case marking, gender agreement, verb aspect).

- Montrul, "Is the Heritage Language like a Second Language?"
  http://www.eurosla.org/wp-content/uploads/2015/02/Montrul.pdf
- Montrul (2018), "Heritage language development: Connecting the dots"
  https://journals.sagepub.com/doi/abs/10.1177/1367006916654368
- Chang (2021), "Phonetics and Phonology of Heritage Languages"
  https://cbchang.com/wp-content/uploads/Chang2021_CHHLL.pdf
- "Incomplete acquisition": grammatical features not fully acquired in
  childhood can remain incomplete; quantity/quality of input and literacy
  in the heritage language matter.

## 2. Russian heritage speakers specifically

- **Case marking is significantly reduced** vs homeland speakers. Polinsky
  (2006): canonical case markers in only ~13% of preposition+noun sequences
  among US heritage speakers; later studies higher but still below homeland
  norms (Isurin & Ivanova-Sullivan 2008).
  - Nagy & Petrosov (2024), "(Heritage) Russian Case Marking: Variation and
    Paths of Change" — https://www.mdpi.com/2226-471x/9/3/100
  - "THE CASE OF CASE" (Oxford research archive) —
    https://ora.ox.ac.uk/objects/uuid:73ff90b2-7e52-4d27-a0ed-aaf4d37a0952/files/rqv33rx51g
- **Verb aspect is restructured**: heritage speakers overuse perfective
  forms; telicity plays a role (Laleko 2008; Polinsky & Kagan 2007).
  - Laleko, "Compositional Telicity and Heritage Russian Aspect" —
    https://www2.newpaltz.edu/~lalekoo/files/Laleko_WECOL_2008_proceedings.pdf
  - Polinsky, "The Syntax-Pragmatics Interface in Language Loss: Covert
    Restructuring of Aspect in Heritage Russian" —
    https://conservancy.umn.edu/server/api/core/bitstreams/36a9ad13-a6c3-479b-adda-6abc0ec223a9/content
  - Benmamoun, Polinsky & Kagan (2013), Theoretical Linguistics 39(3–4) —
    https://mariapolinsky.com/wp-content/uploads/2015/12/Benmamoun-et-al-2013.pdf
- Also documented: register mixing (formal/informal), smaller lexicon,
  discourse-pragmatic differences.

## 3. Learning science

- **Spaced repetition**: Cepeda et al. (2006) meta-analysis (317 experiments)
  — distributed practice beats massed practice for long-term retention;
  the optimal interval grows with the desired retention time.
  https://pubmed.ncbi.nlm.nih.gov/16719566/
- **Game-based learning**: systematic reviews and meta-analyses find games
  improve young learners' vocabulary and motivation when aligned with
  learning goals.
  - Frontiers in Psychology (2024) meta-analysis —
    https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2024.1307881/full
  - JEdu systematic review — https://jim.unindra.ac.id/index.php/jedu/article/view/4752
- **Learning to read**: Duolingo ABC is built on systematic explicit phonics
  (letter-sound pairs in a structured sequence; National Reading Panel
  pillars). An Education Development Center study (reported via SmartBrief)
  found ~28% literacy-score gains after 9 weeks of use.
  - https://www.smartbrief.com/original/strengthen-early-literacy-skills-with-duolingo-abc
  - https://abc.duolingo.com/
- **Read-aloud with speech recognition**: Google Read Along (Bolo)
  randomized trial in India (1,500 children, 200 villages) — 64% improved
  reading proficiency after 3 months (VentureBeat coverage). Other studies
  are mixed (an EFL case study found no significant sentence-reading gain).
  - https://venturebeat.com/2020/05/07/googles-read-along-taps-ai-to-improve-kids-reading-skills/
  - https://www.tandfonline.com/doi/abs/10.1080/09588221.2025.2528784

## 4. Pronunciation technology — what works for children

- Automated (ASR) pronunciation scoring is **unreliable for young children**;
  critical reviews exist for ELSA-type apps, and ELSA itself is 13+ and
  English-focused.
  https://www.researchgate.net/publication/355792692_A_Critical_Review_of_ELSA_A_Pronunciation_App
- **Native-speaker audio models** are the reference standard (Forvo):
  https://forvo.com
- **Human feedback** beats automated scoring for kids (Speechling model:
  record yourself, get coach feedback): https://speechling.com
- Design consequence for this project: **record-and-compare against a native
  model (the parent's voice) + parent judgment. No machine scoring.**

## 5. Existing apps to learn from

| App | Audience | Pattern to borrow | Link |
|---|---|---|---|
| Pili Pop | 5–10, Russian | Speaking/pronunciation games with speech recognition — closest existing product to our concept | https://research.com/software/language-learner-for-kids |
| Gus on the Go | 3–7, Russian app exists | Vocabulary games + stories + culture | https://www.gusonthego.com/gus-on-the-go-languages/gus-on-the-go-russian/ |
| Little Pim | 0–6, Russian | Video episodes, input-first "immersion" | https://www.littlepim.com/russian-for-kids |
| Drops | all ages, Russian | Visual vocabulary, 5-minute daily sessions | https://research.com/software/language-learner-for-kids |
| Forvo | reference | Native-speaker audio per word | https://forvo.com |
| Speechling | all ages | Record yourself + human coach feedback | https://speechling.com |
| ELSA Speak | 13+, English | ASR phoneme scoring — cautionary example for kids | https://elsaspeak.com |
| Google Read Along | young children | ASR read-aloud for reading fluency | https://blog.google/technology/ai/bolo-literacy/ |
| Anki / Duolingo | all ages | Spaced-repetition scheduling | https://apps.ankiweb.net https://www.duolingo.com |

## 6. Design decisions derived from the evidence

1. Record-and-compare with the parent's recordings as the native model;
   parent judgment instead of ASR scoring (section 4).
2. Vocabulary review on a growing schedule — spaced repetition (section 3).
3. Case and aspect games are the priority grammar games — the documented
   heritage-Russian weaknesses (section 2).
4. Reading game follows a phonics sequence: letter-sound → blending → words,
   listening-first scaffolding (Duolingo ABC model, section 3).
5. Short, pressure-free sessions; games as the vehicle (game-based learning
   reviews, section 3). "No streaks/tests" is our design choice, not a
   research finding.
6. Listening comprehension is the expected strength — use it as the scaffold
   for every other activity (section 1).

## 7. Corrections log — assumptions vs evidence

- ~~"Her gaps are pronunciation, stress, soft/hard consonants"~~ — our
  assumption. Research says heritage speakers usually keep pronunciation;
  gaps are typically vocabulary, grammar, literacy. Hence the gap check
  (GAP-CHECK.md) before building pronunciation drills.
- ~~"Heritage kids respond strongly to family voice"~~ — plausible, but no
  direct research found. Design hypothesis, not evidence. (Native audio
  models themselves ARE evidenced — Forvo/Speechling.)
- Domovoy theme, stress monster, case machine mechanics — our inventions.
  Case/aspect games happen to target documented weaknesses; pronunciation
  drills may target a problem she does not have.
- Dutch-specific claims (uvular r vs rolled р, ы absent in Dutch) are sound
  general linguistics, but whether SHE struggles with them is unverified.

## 8. Revised plan

1. Gap check with the parent (GAP-CHECK.md) — find HER actual profile.
2. Vocabulary with spaced repetition.
3. Case & aspect games (documented weaknesses).
4. Phonics-sequenced reading game.
5. Record-and-compare with parent voice as native model (keep, lightweight).
6. Publish to GitHub Pages → iPad (QR code, Add to Home Screen).

## 9. Caveats

- Much heritage-language research is on Spanish/English heritage speakers in
  the US; Russian-specific studies exist (section 2) but are fewer.
- Study figures above come from papers or secondary coverage; verify against
  the originals before citing them anywhere public.
- Her individual profile may differ from group patterns — that is exactly
  what the gap check is for.

## 10. Russian stress and vowel reduction (added after the gap check)

Gap-check result (parent report): her main speaking problems are **cases** and
**word stress (ударение)**; in reading, stress plus **vowel reduction** —
unstressed **о** pronounced as "a" (акание / akanye).

Linguistics (well-sourced):
- **Akanye**: unstressed /o/ and /a/ merge; the letter о is a clear [o] only
  when stressed, otherwise it reduces toward an "a"-like [ɐ] just before the
  stress and a schwa [ə] elsewhere. Examples: молоко́ [məlɐˈko] ("малако"),
  вода́ [vɐˈda].
  - https://en.wikipedia.org/wiki/Akanye
  - https://en.wikipedia.org/wiki/Vowel_reduction_in_Russian
  - https://elon.io/grammar/russian/pronunciation/vowel-reduction-akanye
- Consequence: **to read a Russian word aloud correctly you must know where
  the stress falls** — reduction depends on stress position. Dutch does not
  reduce vowels this way, so this is a genuinely new skill for a
  Dutch-dominant child. This explains why stress shows up in both her
  speaking and her reading.
- Word stress in Russian is **lexically unpredictable and can be mobile**
  across forms (стол → столы́); stress marks (знак ударения, ´ over the
  vowel, e.g. молокó) are used in dictionaries and learning materials.
  - https://en.wikipedia.org/wiki/Stress_(linguistics)

Teaching methods (standard pedagogy, lightly sourced — practice, not proven
evidence): clap/tap the stressed syllable, color-code it, minimal pairs
differing only in stress (за́мок / замо́к), children's books with stress
marks, word-family practice for mobile stress.

Design consequences:
- **Stress game**: hear the word → tap the stressed syllable; then read the
  word with a stress mark aloud (record-and-compare against the parent's
  model, which naturally contains correct reduction); later without the mark;
  word families with mobile stress (стол → столы́).
- Parent screen stores the stressed-syllable index per word.
- **Case game** stays priority #2 (documented heritage-Russian weakness,
  section 2); start with high-frequency accusative and genitive patterns.

## 11. Vocabulary size, categories and spaced repetition (v3, parent request)

Parent request: more words, categories, success tracking, difficult-word
retry — with the parent judging pronunciation, not a machine (section 4).

Design: **Leitner box system** (Leitner 1972, the classic SRS mechanism behind
Anki): each word lives in a box 1–5 with intervals now / +1 day / +3 days /
+7 days / +30 days. Correct judgment moves a word up a box (longer interval);
"дifficult" moves it down and re-queues it within the session. Games serve
due words first, lowest box first — difficult words automatically return more
often, across days. Evidence: distributed practice with growing intervals
beats massed practice (Cepeda et al. 2006, section 3).

Also in v3: 128 categorized default words (семья, животные, еда, дом, природа,
игрушки, действия, другое) with stress + emoji, plus 19 extra known words for
bulk-add auto-fill, category filters, and a parent overview sorted by
difficulty (box dots + summary counts). All progress data (stars, boxes,
seen/ok/fail) stays in localStorage on the device. Spoken "Молодец!" praise
removed per parent request — sound/confetti only.

## 12. Dictionary-backed stress validation (current checkpoint)

The hand-entered stress values are now checked against pinned OpenRussian CSV
tables (Badestrand `russian-dictionary`, commit
`50e210c4803237779cb562bc1abcea529066031c`, CC BY-SA 4.0). The matcher prefers
exact marked headwords, then the word's own paradigm, then exact inflected
forms from other lemmas only when necessary; one-vowel words can be inferred.
It does not treat the derived `stress-db.json` cross-check as an independent
authority. OpenCorpora's inspected XML export did not contain usable stress
marks and is not used.

All 147 current entries (128 defaults + 19 extras) have reviewed golden values
and rendered marks. The validation corrected `зеркало` → `зе́ркало`, `луна` →
`луна́`, `трава` → `трава́`, and `читать` → `чита́ть`; `петух` → `пету́х` was
fixed in the previous commit. Six homograph/inflection choices are explicit
parent-approved overrides: `писать`, `города`, `руки`, `воды`, `земли`, and
`зимы`. Dictionary evidence remains subject to parent review, especially for
custom words and inflected forms.

The offline commands are `python3 tests/stress_tools.py check` and
`node tests/logic.test.js`. The latter checks exact golden coverage, rendered
marks, the vowel-ordinal/chip-index invariant, a deliberate wrong-`трава`
negative control, and the real `loadWords()` migration with mocked storage.
The migration is versioned and requires spelling + emoji to match a built-in
record; emoji-less or different-emoji custom records are not guessed at, and a
failed word-list write leaves the version unset for retry. Full provenance,
hashes, regeneration steps, and license attribution are in
`tests/STRESS-SOURCES.md`.
