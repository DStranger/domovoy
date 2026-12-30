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
//   patterns and avoids partitive-shaped distractors in the «ем» and «пью» frames.
// Expansion frames, same conventions:
// - «Я вижу ___» uses masculine animates only: for feminine nouns the animate
//   accusative coincides with the inanimate one, so the pattern is only
//   visible on masculine words (медведя, петуха, зайца).
// - «Я думаю о ___» answers all start with a consonant, avoiding the
//   о -> об alternation (об облаке) in the spoken completed sentence.
// - «нет-сок» uses соком as the distractor rather than соку, keeping the
//   colloquial partitive out of the option set (same policy as «ем»).
// - The вода items («пью-вода», «нет-вода») pair with the stress game:
//   case forms are unmarked by design, so вода́ itself is drilled there.
export const CASE_ITEMS = [
  // «Я ем ___»
  { id: 'ем-суп',     frame: 'Я ем ___',      lemma: 'суп',    emoji: '🍜', answer: 'суп',     options: ['супа', 'суп', 'супом'] },
  { id: 'ем-каша',    frame: 'Я ем ___',      lemma: 'каша',   emoji: '🍚', answer: 'кашу',    options: ['каша', 'каши', 'кашу'] },
  { id: 'ем-рыба',    frame: 'Я ем ___',      lemma: 'рыба',   emoji: '🐠', answer: 'рыбу',    options: ['рыбу', 'рыба', 'рыбы'] },
  { id: 'ем-конфета', frame: 'Я ем ___',      lemma: 'конфета', emoji: '🍬', answer: 'конфету', options: ['конфета', 'конфету', 'конфетой'] },
  { id: 'ем-клубника', frame: 'Я ем ___',     lemma: 'клубника', emoji: '🍓', answer: 'клубнику', options: ['клубника', 'клубнику', 'клубникой'] },
  { id: 'ем-яблоко',  frame: 'Я ем ___',      lemma: 'яблоко', emoji: '🍎', answer: 'яблоко',  options: ['яблоку', 'яблоко', 'яблоком'] },
  // «Я пью ___»
  { id: 'пью-вода',   frame: 'Я пью ___',     lemma: 'вода',   emoji: '💧', answer: 'воду',    options: ['вода', 'воду', 'водой'] },
  { id: 'пью-молоко', frame: 'Я пью ___',     lemma: 'молоко', emoji: '🥛', answer: 'молоко',  options: ['молоку', 'молоко', 'молоком'] },
  // «Нет ___»
  { id: 'нет-молоко', frame: 'Нет ___',       lemma: 'молоко', emoji: '🥛', answer: 'молока',  options: ['молоко', 'молоком', 'молока'] },
  { id: 'нет-суп',    frame: 'Нет ___',       lemma: 'суп',    emoji: '🍜', answer: 'супа',    options: ['супа', 'суп', 'супу'] },
  { id: 'нет-кошка',  frame: 'Нет ___',       lemma: 'кошка',  emoji: '🐱', answer: 'кошки',   options: ['кошку', 'кошки', 'кошка'] },
  { id: 'нет-чай',    frame: 'Нет ___',       lemma: 'чай',    emoji: '🍵', answer: 'чая',     options: ['чай', 'чая', 'чаем'] },
  { id: 'нет-сок',    frame: 'Нет ___',       lemma: 'сок',    emoji: '🧃', answer: 'сока',    options: ['сок', 'сока', 'соком'] },
  { id: 'нет-вода',   frame: 'Нет ___',       lemma: 'вода',   emoji: '💧', answer: 'воды',    options: ['вода', 'воды', 'водой'] },
  // «Я играю с ___»
  { id: 'с-кошка',    frame: 'Я играю с ___', lemma: 'кошка',  emoji: '🐱', answer: 'кошкой',  options: ['кошка', 'кошкой', 'кошку'] },
  { id: 'с-собака',   frame: 'Я играю с ___', lemma: 'собака', emoji: '🐶', answer: 'собакой', options: ['собаку', 'собака', 'собакой'] },
  { id: 'с-мишка',    frame: 'Я играю с ___', lemma: 'мишка',  emoji: '🧸', answer: 'мишкой',  options: ['мишкой', 'мишку', 'мишка'] },
  { id: 'с-мяч',      frame: 'Я играю с ___', lemma: 'мяч',    emoji: '⚽', answer: 'мячом',   options: ['мяч', 'мячом', 'мяча'] },
  { id: 'с-кукла',    frame: 'Я играю с ___', lemma: 'кукла',  emoji: '🪆', answer: 'куклой',  options: ['кукла', 'куклой', 'куклу'] },
  { id: 'с-машинка',  frame: 'Я играю с ___', lemma: 'машинка', emoji: '🚗', answer: 'машинкой', options: ['машинка', 'машинкой', 'машинку'] },
  // «Я вижу ___» — masculine animates only (see header comment)
  { id: 'вижу-медведь', frame: 'Я вижу ___',  lemma: 'медведь', emoji: '🐻', answer: 'медведя', options: ['медведь', 'медведя', 'медведем'] },
  { id: 'вижу-петух',  frame: 'Я вижу ___',   lemma: 'петух',  emoji: '🐓', answer: 'петуха',  options: ['петух', 'петуха', 'петухом'] },
  { id: 'вижу-заяц',   frame: 'Я вижу ___',   lemma: 'заяц',   emoji: '🐰', answer: 'зайца',   options: ['заяц', 'зайца', 'зайцем'] },
  // «Я думаю о ___»
  { id: 'думаю-мама',  frame: 'Я думаю о ___', lemma: 'мама',  emoji: '👩', answer: 'маме',    options: ['мама', 'маме', 'маму'] },
  { id: 'думаю-кошка', frame: 'Я думаю о ___', lemma: 'кошка', emoji: '🐱', answer: 'кошке',   options: ['кошка', 'кошке', 'кошку'] },
  { id: 'думаю-собака', frame: 'Я думаю о ___', lemma: 'собака', emoji: '🐶', answer: 'собаке', options: ['собака', 'собаке', 'собаку'] },
  // «Я помогаю ___»
  { id: 'помогаю-мама', frame: 'Я помогаю ___', lemma: 'мама',  emoji: '👩', answer: 'маме',    options: ['мама', 'маме', 'маму'] },
  { id: 'помогаю-брат', frame: 'Я помогаю ___', lemma: 'брат', emoji: '👦', answer: 'брату',   options: ['брат', 'брату', 'брата'] },
  { id: 'помогаю-бабушка', frame: 'Я помогаю ___', lemma: 'бабушка', emoji: '👵', answer: 'бабушке', options: ['бабушка', 'бабушке', 'бабушку'] },
  // «Мы гуляем в ___»
  { id: 'гуляем-лес',  frame: 'Мы гуляем в ___', lemma: 'лес', emoji: '🌲', answer: 'лесу',    options: ['лес', 'лесу', 'лесом'] },
  { id: 'гуляем-сад',  frame: 'Мы гуляем в ___', lemma: 'сад', emoji: '🌷', answer: 'саду',    options: ['сад', 'саду', 'садом'] },
  // «Я читаю ___»
  { id: 'читаю-книга', frame: 'Я читаю ___',  lemma: 'книга',  emoji: '📖', answer: 'книгу',   options: ['книга', 'книгу', 'книгой'] },
];

// Pure answer check, extracted and exercised directly by tests/logic.test.js.
export function caseAnswerIsCorrect(item, choice) {
  return !!item && choice === item.answer;
}
