/**
 * Precomputed toy attention maps for short teaching sentences.
 * Pure ES module: safe to import in modern browsers and Node.js.
 */

function normalizeRow(row) {
  const total = row.reduce((sum, value) => sum + value, 0);
  if (total <= 0) {
    const even = 1 / row.length;
    return row.map(() => even);
  }
  const normalized = row.map((value) => value / total);
  const drift = 1 - normalized.reduce((sum, value) => sum + value, 0);
  normalized[normalized.length - 1] += drift;
  return normalized;
}

function matrixFromRows(rows) {
  return rows.map((row) => normalizeRow(row));
}

function selfBiasedRow(length, index, extras = {}) {
  const row = Array.from({ length }, (_, i) => (i === index ? 0.46 : 0.04));
  for (const [target, weight] of Object.entries(extras)) {
    row[Number(target)] = weight;
  }
  return row;
}

const ANIMAL_TIRED_TOKENS = [
  'The',
  'animal',
  "didn't",
  'cross',
  'the',
  'street',
  'because',
  'it',
  'was',
  'too',
  'tired',
];

const ANIMAL_WIDE_TOKENS = [
  'The',
  'animal',
  "didn't",
  'cross',
  'the',
  'street',
  'because',
  'it',
  'was',
  'too',
  'wide',
];

const TROPHY_BIG_TOKENS = [
  'The',
  'trophy',
  "doesn't",
  'fit',
  'in',
  'the',
  'suitcase',
  'because',
  'it',
  'is',
  'too',
  'big',
];

const TROPHY_SMALL_TOKENS = [
  'The',
  'trophy',
  "doesn't",
  'fit',
  'in',
  'the',
  'suitcase',
  'because',
  'it',
  'is',
  'too',
  'small',
];

function animalMatrix(pronounTargetIndex) {
  const n = ANIMAL_TIRED_TOKENS.length;
  return matrixFromRows([
    selfBiasedRow(n, 0, { 1: 0.28 }),
    selfBiasedRow(n, 1, { 0: 0.12, 3: 0.16 }),
    selfBiasedRow(n, 2, { 3: 0.22, 1: 0.14 }),
    selfBiasedRow(n, 3, { 1: 0.2, 5: 0.18 }),
    selfBiasedRow(n, 4, { 5: 0.3 }),
    selfBiasedRow(n, 5, { 3: 0.18, 4: 0.12 }),
    selfBiasedRow(n, 6, { 7: 0.2, 3: 0.12 }),
    selfBiasedRow(n, 7, { [pronounTargetIndex]: 0.52, 10: 0.12 }),
    selfBiasedRow(n, 8, { 7: 0.24, 10: 0.16 }),
    selfBiasedRow(n, 9, { 10: 0.3 }),
    selfBiasedRow(n, 10, { 7: 0.22, [pronounTargetIndex]: 0.18 }),
  ]);
}

function trophyMatrix(pronounTargetIndex) {
  const n = TROPHY_BIG_TOKENS.length;
  return matrixFromRows([
    selfBiasedRow(n, 0, { 1: 0.28 }),
    selfBiasedRow(n, 1, { 3: 0.16, 6: 0.12 }),
    selfBiasedRow(n, 2, { 3: 0.22, 1: 0.12 }),
    selfBiasedRow(n, 3, { 1: 0.18, 6: 0.16 }),
    selfBiasedRow(n, 4, { 6: 0.28 }),
    selfBiasedRow(n, 5, { 6: 0.3 }),
    selfBiasedRow(n, 6, { 3: 0.16, 1: 0.12 }),
    selfBiasedRow(n, 7, { 8: 0.2, 3: 0.12 }),
    selfBiasedRow(n, 8, { [pronounTargetIndex]: 0.52, 11: 0.12 }),
    selfBiasedRow(n, 9, { 8: 0.24, 11: 0.16 }),
    selfBiasedRow(n, 10, { 11: 0.3 }),
    selfBiasedRow(n, 11, { 8: 0.22, [pronounTargetIndex]: 0.18 }),
  ]);
}

export const ATTENTION_SENTENCES = [
  {
    id: 'animal-tired',
    text: "The animal didn't cross the street because it was too tired",
    tokens: ANIMAL_TIRED_TOKENS,
    weights: animalMatrix(1),
  },
  {
    id: 'animal-wide',
    text: "The animal didn't cross the street because it was too wide",
    tokens: ANIMAL_WIDE_TOKENS,
    weights: animalMatrix(5),
  },
  {
    id: 'trophy-big',
    text: "The trophy doesn't fit in the suitcase because it is too big",
    tokens: TROPHY_BIG_TOKENS,
    weights: trophyMatrix(1),
  },
  {
    id: 'trophy-small',
    text: "The trophy doesn't fit in the suitcase because it is too small",
    tokens: TROPHY_SMALL_TOKENS,
    weights: trophyMatrix(6),
  },
];

const SENTENCE_BY_ID = new Map(
  ATTENTION_SENTENCES.map((sentence) => [sentence.id, sentence]),
);

/**
 * @param {string} sentenceId
 * @param {number} tokenIndex
 * @returns {{ sentenceId: string, tokenIndex: number, token: string, tokens: string[], weights: number[] } | null}
 */
export function getAttentionWeights(sentenceId, tokenIndex) {
  const sentence = SENTENCE_BY_ID.get(sentenceId);
  if (!sentence) return null;
  if (!Number.isInteger(tokenIndex)) return null;
  if (tokenIndex < 0 || tokenIndex >= sentence.tokens.length) return null;

  return {
    sentenceId: sentence.id,
    tokenIndex,
    token: sentence.tokens[tokenIndex],
    tokens: sentence.tokens.slice(),
    weights: sentence.weights[tokenIndex].slice(),
  };
}
