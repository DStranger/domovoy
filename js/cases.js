// «Выбери слово» case game: sentence frames, options, and answer checking.
// Short sentence frames with a single '___' blank; the child picks the word
// form that fits. No grammatical case names appear in any child-facing string;
// ids are frame-based and double as progress-tracking keys (they never
// collide with real word keys in the shared stats store).
// Linguistic choices flagged for review (see README / task notes):
// - «Я ем суп»: суп is inanimate masculine, so the correct form is identical
//   to the dictionary form; the child picks the unchanged form among changed
//   distractors. Kept because it is the requested example pattern.
// - Case forms are shown WITHOUT stress marks: inflected-form stress is not
//   part of the reviewed stress dataset (it can shift, e.g. молоко́ -> молока́),
//   so marks are deliberately not guessed here.
// - The «с» frame is the full clause «Я играю с ___» rather than a bare
//   «С ___», so the prompt is natural and speakable and «с» + the required
//   form is unambiguous (bare «с» can also take a different form meaning
//   "from"). Companions are animate (кошка, собака, мишка).
// - Colloquial partitive forms («съем супу», «пью молока») exist in casual
//   speech after consumption verbs; the app teaches the standard sentence
//   patterns and avoids partitive-shaped distractors in the «ем» frame.
export const CASE_ITEMS = [
  // «Я ем ___»
  { id: 'ем-суп',     frame: 'Я ем ___',      lemma: 'суп',    emoji: '🍜', answer: 'суп',     options: ['супа', 'суп', 'супом'] },
  { id: 'ем-каша',    frame: 'Я ем ___',      lemma: 'каша',   emoji: '🍚', answer: 'кашу',    options: ['каша', 'каши', 'кашу'] },
  { id: 'ем-рыба',    frame: 'Я ем ___',      lemma: 'рыба',   emoji: '🐠', answer: 'рыбу',    options: ['рыбу', 'рыба', 'рыбы'] },
  // «Нет ___»
  { id: 'нет-молоко', frame: 'Нет ___',       lemma: 'молоко', emoji: '🥛', answer: 'молока',  options: ['молоко', 'молоком', 'молока'] },
  { id: 'нет-суп',    frame: 'Нет ___',       lemma: 'суп',    emoji: '🍜', answer: 'супа',    options: ['супа', 'суп', 'супу'] },
  { id: 'нет-кошка',  frame: 'Нет ___',       lemma: 'кошка',  emoji: '🐱', answer: 'кошки',   options: ['кошку', 'кошки', 'кошка'] },
  // «Я играю с ___»
  { id: 'с-кошка',    frame: 'Я играю с ___', lemma: 'кошка',  emoji: '🐱', answer: 'кошкой',  options: ['кошка', 'кошкой', 'кошку'] },
  { id: 'с-собака',   frame: 'Я играю с ___', lemma: 'собака', emoji: '🐶', answer: 'собакой', options: ['собаку', 'собака', 'собакой'] },
  { id: 'с-мишка',    frame: 'Я играю с ___', lemma: 'мишка',  emoji: '🧸', answer: 'мишкой',  options: ['мишкой', 'мишку', 'мишка'] },
];

// Pure answer check, extracted and exercised directly by tests/logic.test.js.
export function caseAnswerIsCorrect(item, choice) {
  return !!item && choice === item.answer;
}
