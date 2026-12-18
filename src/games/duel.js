// Word/Math Duel challenges, generated server-side with verified
// answers. The answer never leaves the server before the reveal; the
// public payload carries only the prompt. Generation is seeded by an
// injectable RNG so tests can verify every generator's answer key.

const ANAGRAM_WORDS = [
  'planet', 'bridge', 'garden', 'silver', 'window', 'market', 'orange',
  'pencil', 'rocket', 'saddle', 'temple', 'velvet', 'walnut', 'yellow',
  'zephyr', 'anchor', 'basket', 'candle', 'desert', 'engine', 'forest',
  'guitar', 'harbor', 'island', 'jungle', 'kitten', 'ladder', 'magnet',
  'napkin', 'ocean', 'palace', 'quartz', 'ribbon', 'sailor', 'tiger',
  'umbrella', 'valley', 'winter', 'yonder', 'zebra', 'almond', 'breeze',
  'cobalt', 'dolphin', 'emerald', 'falcon', 'granite', 'horizon',
];

const LADDER_PAIRS = [
  // [start, target, one valid intermediate] word-ladder single step:
  // change exactly one letter of start to get a real word (any valid
  // English word accepted from the accept list, generated below).
  ['cat', 'dog'], ['cold', 'warm'], ['head', 'tail'], ['love', 'hate'],
  ['stone', 'money'], ['black', 'white'], ['grass', 'green'],
];

// Accept lists for ladder steps: any of these one-letter neighbours of
// the start word scores. Kept explicit so checking is exact.
const LADDER_ACCEPT = {
  cat: ['bat', 'hat', 'mat', 'pat', 'rat', 'sat', 'vat', 'cot', 'cut', 'can', 'cap', 'car', 'cab'],
  cold: ['cord', 'cole', 'colt', 'bold', 'fold', 'gold', 'hold', 'mold', 'sold', 'told', 'wold'],
  head: ['bead', 'dead', 'lead', 'mead', 'read', 'heal', 'heap', 'hear', 'heat', 'heed', 'held', 'herd'],
  love: ['cove', 'dove', 'move', 'rove', 'wove', 'live', 'lose', 'lode', 'lone', 'lope', 'lore'],
  stone: ['atone', 'stole', 'store', 'stove', 'stane', 'shone'],
  black: ['blank', 'block', 'clack', 'flack', 'slack', 'alack'],
  grass: ['brass', 'crass', 'glass', 'grasp', 'gross'],
};

// Scrambles that also form another common English word accept both.
const ANAGRAM_ALTERNATIVES = {
  garden: ['danger'], silver: ['sliver'], forest: ['foster'],
  ocean: ['canoe'], granite: ['ingrate'], temple: ['pelmet'],
};

function shuffled(word, rng) {
  const letters = word.split('');
  for (let attempt = 0; attempt < 20; attempt += 1) {
    for (let i = letters.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    if (letters.join('') !== word) break;
  }
  return letters.join('');
}

const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

export const DUEL_KINDS = ['anagram', 'sequence', 'math', 'ladder'];

// Returns { kind, prompt, answer, accept: [normalised answers], points }.
// `answer` is the display answer for the reveal; `accept` is the exact
// normalised set the checker allows.
export function generateChallenge(kind, rng = Math.random) {
  if (kind === 'anagram') {
    const word = ANAGRAM_WORDS[Math.floor(rng() * ANAGRAM_WORDS.length)];
    const scrambled = shuffled(word, rng).toUpperCase();
    return {
      kind,
      prompt: `Unscramble the letters to make one English word: ${scrambled}`,
      answer: word,
      accept: [word, ...(ANAGRAM_ALTERNATIVES[word] || [])],
      points: 100,
    };
  }
  if (kind === 'sequence') {
    const mode = ri(rng, 0, 3);
    let terms;
    let next;
    let rule;
    if (mode === 0) { // arithmetic
      const start = ri(rng, 2, 40);
      const step = ri(rng, 3, 17) * (rng() < 0.25 ? -1 : 1);
      terms = [0, 1, 2, 3].map((i) => start + step * i);
      next = start + step * 4;
      rule = `add ${step} each time`;
    } else if (mode === 1) { // geometric
      const start = ri(rng, 2, 9);
      const ratio = ri(rng, 2, 4);
      terms = [0, 1, 2, 3].map((i) => start * ratio ** i);
      next = start * ratio ** 4;
      rule = `multiply by ${ratio} each time`;
    } else if (mode === 2) { // squares plus offset
      const offset = ri(rng, 0, 9);
      const base = ri(rng, 1, 6);
      terms = [0, 1, 2, 3].map((i) => (base + i) ** 2 + offset);
      next = (base + 4) ** 2 + offset;
      rule = offset ? `squares plus ${offset}` : 'squares';
    } else { // fibonacci-like
      let a = ri(rng, 1, 9);
      let b = ri(rng, 2, 12);
      terms = [a, b];
      for (let i = 0; i < 3; i += 1) { const c = a + b; terms.push(c); a = b; b = c; }
      next = a + b;
      terms = terms.slice(0, 5);
      rule = 'each term is the sum of the two before it';
    }
    return {
      kind,
      prompt: `What number comes next? ${terms.join(', ')}, ?`,
      answer: String(next),
      accept: [String(next)],
      rule,
      points: 100,
    };
  }
  if (kind === 'math') {
    const mode = ri(rng, 0, 3);
    let prompt;
    let value;
    if (mode === 0) {
      const a = ri(rng, 12, 99); const b = ri(rng, 6, 49); const c = ri(rng, 3, 30);
      prompt = `Compute: ${a} + ${b} - ${c}`;
      value = a + b - c;
    } else if (mode === 1) {
      const a = ri(rng, 6, 19); const b = ri(rng, 6, 19); const c = ri(rng, 2, 40);
      prompt = `Compute: ${a} x ${b} + ${c}`;
      value = a * b + c;
    } else if (mode === 2) {
      const b = ri(rng, 3, 15); const q = ri(rng, 4, 30); const c = ri(rng, 2, 25);
      prompt = `Compute: ${b * q} / ${b} + ${c}`;
      value = q + c;
    } else {
      const a = ri(rng, 15, 60); const pct = [10, 20, 25, 50, 75][ri(rng, 0, 4)];
      const base = a * 4; // keeps the result whole for every pct above
      prompt = `Compute: ${pct}% of ${base}`;
      value = (base * pct) / 100;
    }
    return {
      kind,
      prompt,
      answer: String(value),
      accept: [String(value)],
      points: 100,
    };
  }
  // ladder
  const [start, target] = LADDER_PAIRS[Math.floor(rng() * LADDER_PAIRS.length)];
  return {
    kind: 'ladder',
    prompt: `Word ladder, one step toward "${target}": change exactly one letter of "${start}" to make a real English word.`,
    answer: LADDER_ACCEPT[start][0],
    // Guard: only true one-letter changes score, whatever the list says.
    accept: LADDER_ACCEPT[start].filter((w) => w.length === start.length
      && [...w].filter((ch, i) => ch !== start[i]).length === 1),
    points: 100,
  };
}

export function normaliseAnswer(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9.\-]/g, '')
    .replace(/\.0+$/, '')
    .trim();
}

export function checkAnswer(challenge, text) {
  const given = normaliseAnswer(text);
  if (!given) return false;
  return challenge.accept.some((a) => normaliseAnswer(a) === given);
}
