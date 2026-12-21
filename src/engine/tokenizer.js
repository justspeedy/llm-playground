/**
 * Deterministic toy WordPiece-style tokenizer.
 * Pure ES module: safe to import in modern browsers and Node.js.
 */

const PALETTE_SIZE = 8;

export const VOCABULARY = [
  '[PAD]',
  '[UNK]',
  '[CLS]',
  '[SEP]',
  'the',
  'a',
  'an',
  'and',
  'or',
  'but',
  'to',
  'of',
  'in',
  'on',
  'for',
  'with',
  'at',
  'by',
  'from',
  'as',
  'is',
  'was',
  'were',
  'be',
  'been',
  'are',
  'it',
  'its',
  "it's",
  "don't",
  "i'm",
  "didn't",
  "doesn't",
  'i',
  'you',
  'we',
  'they',
  'he',
  'she',
  'this',
  'that',
  'these',
  'those',
  'cat',
  'sat',
  'mat',
  'floor',
  'rug',
  'sofa',
  'animal',
  'street',
  'because',
  'tired',
  'wide',
  'cross',
  'future',
  'ai',
  'will',
  'once',
  'upon',
  'time',
  'build',
  'great',
  'software',
  'need',
  'hello',
  'world',
  'version',
  'happy',
  'happiness',
  'unhappy',
  'token',
  'tokens',
  'model',
  'prompt',
  'attention',
  'temperature',
  'sample',
  'next',
  'word',
  'words',
  '.',
  ',',
  '!',
  '?',
  ';',
  ':',
  "'",
  '"',
  '-',
  '(',
  ')',
  '/',
  "'s",
  "'t",
  "'re",
  "'ve",
  "'ll",
  "'d",
  "'m",
  'un',
  '##un',
  '##happy',
  '##happiness',
  '##ness',
  '##ing',
  '##ed',
  '##ly',
  '##er',
  '##est',
  '##s',
  '##tion',
  '##able',
  '##ment',
  '##ful',
  '##less',
  '##ize',
  '##ise',
];

const VOCAB_INDEX = new Map(VOCABULARY.map((token, index) => [token, index]));

const SPLIT_PATTERN =
  /(\s+)|(\d+(?:\.\d+)?)|([A-Za-z]+(?:'[A-Za-z]+)*)|([^\s])/g;

const CONTRACTION_SUFFIXES = ["n't", "'s", "'re", "'ve", "'ll", "'d", "'m"];

function emptyResult() {
  return { tokens: [], tokenCount: 0, charCount: 0 };
}

function stableHash(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function idForPiece(piece, continuation) {
  const lower = piece.toLowerCase();
  const keyed = continuation ? `##${lower}` : lower;
  if (VOCAB_INDEX.has(keyed)) return VOCAB_INDEX.get(keyed);
  if (VOCAB_INDEX.has(lower)) return VOCAB_INDEX.get(lower);
  return VOCABULARY.length + (stableHash(keyed) % 100000);
}

function splitContraction(original) {
  const lower = original.toLowerCase();
  for (const suffix of CONTRACTION_SUFFIXES) {
    if (lower.endsWith(suffix) && lower.length > suffix.length) {
      const stemLength = original.length - suffix.length;
      return [
        { text: original.slice(0, stemLength), continuation: false },
        { text: original.slice(stemLength), continuation: false },
      ];
    }
  }
  return null;
}

function wordPiece(original) {
  const lower = original.toLowerCase();
  if (VOCAB_INDEX.has(lower)) {
    return [{ text: original, id: VOCAB_INDEX.get(lower) }];
  }

  const contraction = splitContraction(original);
  if (contraction) {
    return contraction.flatMap((part) => {
      if (/^[A-Za-z]+$/.test(part.text)) return wordPiece(part.text);
      return [{ text: part.text, id: idForPiece(part.text, false) }];
    });
  }

  const pieces = [];
  let start = 0;
  while (start < lower.length) {
    let end = lower.length;
    let found = -1;
    while (end > start) {
      const slice = lower.slice(start, end);
      const key = start === 0 ? slice : `##${slice}`;
      if (VOCAB_INDEX.has(key)) {
        found = end;
        break;
      }
      end -= 1;
    }

    if (found === -1) {
      pieces.push({
        text: original.slice(start),
        id: idForPiece(original.slice(start), start > 0),
      });
      break;
    }

    pieces.push({
      text: original.slice(start, found),
      id: idForPiece(original.slice(start, found), start > 0),
    });
    start = found;
  }
  return pieces;
}

function pushToken(tokens, text, id) {
  tokens.push({
    id,
    text,
    colorIndex: tokens.length % PALETTE_SIZE,
  });
}

/**
 * Tokenize input text into deterministic toy subword pieces.
 * Non-strings, null, and undefined yield an empty result.
 *
 * @param {unknown} text
 * @returns {{ tokens: { id: number, text: string, colorIndex: number }[], tokenCount: number, charCount: number }}
 */
export function tokenize(text) {
  if (typeof text !== 'string') return emptyResult();
  if (text.length === 0) return emptyResult();

  const tokens = [];
  SPLIT_PATTERN.lastIndex = 0;
  let match = SPLIT_PATTERN.exec(text);

  while (match) {
    const [raw, whitespace, number, word] = match;
    if (whitespace) {
      pushToken(tokens, whitespace, idForPiece(whitespace, false));
    } else if (number) {
      pushToken(tokens, number, idForPiece(number, false));
    } else if (word) {
      for (const piece of wordPiece(word)) {
        pushToken(tokens, piece.text, piece.id);
      }
    } else {
      pushToken(tokens, raw, idForPiece(raw, false));
    }
    match = SPLIT_PATTERN.exec(text);
  }

  return {
    tokens,
    tokenCount: tokens.length,
    charCount: text.length,
  };
}
