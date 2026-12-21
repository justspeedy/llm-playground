/**
 * Deterministic starter prompts and toy next-token tables.
 * Pure ES module: safe to import in modern browsers and Node.js.
 */

import { applyTopP, softmax } from './math.js';

function candidates(pairs) {
  return pairs.map(([token, logit]) => ({ token, logit }));
}

function node(pairs, next = {}, fallback = null) {
  return { candidates: candidates(pairs), next, fallback };
}

const GENERIC_END = node([
  ['.', 4.4],
  ['today', 2.6],
  ['now', 2.3],
  ['soon', 2.0],
  ['again', 1.7],
  ['here', 1.4],
  ['well', 1.1],
  ['too', 0.8],
]);

const CAT_TREE = node(
  [
    ['mat', 4.8],
    ['floor', 3.4],
    ['rug', 3.0],
    ['sofa', 2.5],
    ['bed', 2.1],
    ['chair', 1.6],
    ['roof', 1.2],
    ['table', 0.9],
  ],
  {
    mat: node(
      [
        ['and', 3.8],
        ['.', 3.3],
        ['purring', 2.6],
        ['looking', 2.2],
        ['quietly', 1.8],
        ['then', 1.5],
        ['while', 1.2],
        ['beside', 0.9],
      ],
      {
        and: node(
          [
            ['purred', 4.1],
            ['slept', 3.4],
            ['yawned', 2.8],
            ['stretched', 2.4],
            ['waited', 2.0],
            ['dreamed', 1.6],
            ['blinked', 1.3],
            ['smiled', 1.0],
          ],
          {
            purred: node([
              ['softly', 4.0],
              ['loudly', 3.1],
              ['.', 2.8],
              ['happily', 2.3],
              ['then', 1.9],
              ['again', 1.5],
              ['once', 1.2],
              ['twice', 0.8],
            ]),
          },
          node([
            ['softly', 3.6],
            ['.', 3.2],
            ['there', 2.5],
            ['again', 2.1],
            ['quietly', 1.8],
            ['then', 1.4],
            ['once', 1.1],
            ['away', 0.8],
          ]),
        ),
      },
      node([
        ['and', 3.2],
        ['.', 3.0],
        ['quietly', 2.4],
        ['then', 2.0],
        ['while', 1.6],
        ['near', 1.3],
        ['under', 1.0],
        ['by', 0.7],
      ]),
    ),
    floor: node(
      [
        ['and', 3.5],
        ['.', 3.1],
        ['watching', 2.5],
        ['near', 2.1],
        ['beside', 1.8],
        ['under', 1.4],
        ['by', 1.1],
        ['then', 0.8],
      ],
      {},
      node([
        ['.', 3.4],
        ['and', 2.8],
        ['quietly', 2.3],
        ['then', 1.9],
        ['again', 1.5],
        ['there', 1.2],
        ['now', 0.9],
        ['still', 0.6],
      ]),
    ),
  },
  node(
    [
      ['and', 3.3],
      ['.', 3.0],
      ['quietly', 2.4],
      ['then', 2.0],
      ['while', 1.6],
      ['near', 1.3],
      ['under', 1.0],
      ['by', 0.7],
    ],
    {},
    GENERIC_END,
  ),
);

const FUTURE_TREE = node(
  [
    ['become', 4.6],
    ['help', 3.7],
    ['change', 3.3],
    ['transform', 2.8],
    ['reshape', 2.3],
    ['assist', 1.9],
    ['automate', 1.5],
    ['improve', 1.1],
  ],
  {
    become: node(
      [
        ['more', 4.2],
        ['a', 3.3],
        ['widely', 2.7],
        ['smarter', 2.3],
        ['useful', 1.9],
        ['common', 1.6],
        ['essential', 1.2],
        ['ordinary', 0.9],
      ],
      {
        more: node(
          [
            ['capable', 4.0],
            ['useful', 3.4],
            ['common', 2.8],
            ['reliable', 2.4],
            ['creative', 2.0],
            ['personal', 1.6],
            ['affordable', 1.3],
            ['transparent', 0.9],
          ],
          {
            capable: node([
              ['and', 3.7],
              ['.', 3.2],
              ['at', 2.6],
              ['than', 2.2],
              ['across', 1.8],
              ['while', 1.4],
              ['without', 1.1],
              ['through', 0.8],
            ]),
          },
          node([
            ['and', 3.5],
            ['.', 3.0],
            ['for', 2.5],
            ['in', 2.1],
            ['across', 1.7],
            ['than', 1.3],
            ['to', 1.0],
            ['with', 0.7],
          ]),
        ),
      },
      node([
        ['and', 3.4],
        ['.', 3.0],
        ['in', 2.5],
        ['for', 2.1],
        ['across', 1.7],
        ['as', 1.3],
        ['with', 1.0],
        ['to', 0.7],
      ]),
    ),
    help: node(
      [
        ['people', 4.3],
        ['us', 3.4],
        ['teams', 2.8],
        ['doctors', 2.3],
        ['teachers', 1.9],
        ['writers', 1.5],
        ['students', 1.2],
        ['everyone', 0.9],
      ],
      {},
      node([
        ['and', 3.3],
        ['.', 2.9],
        ['learn', 2.4],
        ['work', 2.0],
        ['create', 1.6],
        ['solve', 1.3],
        ['build', 1.0],
        ['think', 0.7],
      ]),
    ),
  },
  node(
    [
      ['and', 3.2],
      ['.', 2.9],
      ['in', 2.4],
      ['for', 2.0],
      ['across', 1.6],
      ['as', 1.3],
      ['with', 1.0],
      ['to', 0.7],
    ],
    {},
    GENERIC_END,
  ),
);

const STORY_TREE = node(
  [
    ['there', 4.7],
    ['in', 3.5],
    ['a', 3.0],
    ['lived', 2.6],
    ['stood', 2.1],
    ['far', 1.7],
    ['long', 1.3],
    ['the', 1.0],
  ],
  {
    there: node(
      [
        ['was', 4.5],
        ['lived', 3.4],
        ['stood', 2.8],
        ['came', 2.3],
        ['grew', 1.9],
        ['appeared', 1.5],
        ['waited', 1.2],
        ['shone', 0.8],
      ],
      {
        was: node(
          [
            ['a', 4.4],
            ['an', 3.2],
            ['the', 2.6],
            ['once', 2.1],
            ['no', 1.7],
            ['only', 1.4],
            ['still', 1.1],
            ['always', 0.8],
          ],
          {
            a: node([
              ['dragon', 3.9],
              ['princess', 3.3],
              ['castle', 2.9],
              ['forest', 2.4],
              ['wizard', 2.0],
              ['village', 1.6],
              ['river', 1.2],
              ['kingdom', 0.9],
            ]),
          },
          node([
            ['a', 3.6],
            ['the', 3.0],
            ['an', 2.4],
            ['one', 2.0],
            ['some', 1.6],
            ['many', 1.2],
            ['no', 0.9],
            ['every', 0.6],
          ]),
        ),
      },
      node([
        ['a', 3.5],
        ['the', 3.0],
        ['an', 2.4],
        ['in', 2.0],
        ['by', 1.6],
        ['near', 1.2],
        ['under', 0.9],
        ['beside', 0.6],
      ]),
    ),
    in: node(
      [
        ['a', 4.2],
        ['the', 3.5],
        ['an', 2.7],
        ['faraway', 2.2],
        ['ancient', 1.8],
        ['quiet', 1.4],
        ['distant', 1.1],
        ['hidden', 0.8],
      ],
      {},
      node([
        ['land', 3.6],
        ['kingdom', 3.1],
        ['forest', 2.6],
        ['village', 2.1],
        ['castle', 1.7],
        ['valley', 1.3],
        ['town', 1.0],
        ['place', 0.7],
      ]),
    ),
  },
  node(
    [
      ['a', 3.4],
      ['the', 3.0],
      ['in', 2.5],
      ['there', 2.1],
      ['lived', 1.7],
      ['far', 1.3],
      ['long', 1.0],
      ['once', 0.7],
    ],
    {},
    GENERIC_END,
  ),
);

const SOFTWARE_TREE = node(
  [
    ['to', 4.3],
    ['a', 3.5],
    ['clear', 3.1],
    ['good', 2.6],
    ['patience', 2.2],
    ['tests', 1.8],
    ['focus', 1.4],
    ['practice', 1.0],
  ],
  {
    to: node(
      [
        ['write', 4.0],
        ['think', 3.4],
        ['listen', 2.8],
        ['ship', 2.4],
        ['learn', 2.0],
        ['debug', 1.6],
        ['review', 1.2],
        ['care', 0.9],
      ],
      {
        write: node(
          [
            ['clear', 4.1],
            ['simple', 3.4],
            ['tested', 2.8],
            ['readable', 2.4],
            ['small', 2.0],
            ['honest', 1.6],
            ['useful', 1.2],
            ['boring', 0.8],
          ],
          {
            clear: node([
              ['code', 4.5],
              ['docs', 3.2],
              ['tests', 2.7],
              ['notes', 2.2],
              ['apis', 1.8],
              ['comments', 1.4],
              ['specs', 1.1],
              ['commits', 0.8],
            ]),
          },
          node([
            ['code', 3.8],
            ['tests', 3.1],
            ['docs', 2.6],
            ['and', 2.1],
            ['then', 1.7],
            ['before', 1.3],
            ['with', 1.0],
            ['for', 0.7],
          ]),
        ),
      },
      node([
        ['and', 3.3],
        ['.', 2.8],
        ['code', 2.4],
        ['well', 2.0],
        ['first', 1.6],
        ['daily', 1.2],
        ['together', 0.9],
        ['carefully', 0.6],
      ]),
    ),
    a: node(
      [
        ['clear', 4.0],
        ['good', 3.4],
        ['small', 2.8],
        ['solid', 2.3],
        ['shared', 1.9],
        ['simple', 1.5],
        ['patient', 1.2],
        ['curious', 0.8],
      ],
      {},
      node([
        ['plan', 3.7],
        ['team', 3.1],
        ['goal', 2.6],
        ['habit', 2.1],
        ['process', 1.7],
        ['review', 1.3],
        ['spec', 1.0],
        ['loop', 0.7],
      ]),
    ),
  },
  node(
    [
      ['and', 3.2],
      ['.', 2.8],
      ['to', 2.4],
      ['clear', 2.0],
      ['good', 1.6],
      ['time', 1.2],
      ['care', 0.9],
      ['practice', 0.6],
    ],
    {},
    GENERIC_END,
  ),
);

export const PROMPTS = [
  {
    id: 'cat-sat',
    text: 'The cat sat on the',
    tree: CAT_TREE,
  },
  {
    id: 'future-ai',
    text: 'In the future, AI will',
    tree: FUTURE_TREE,
  },
  {
    id: 'once-upon',
    text: 'Once upon a time',
    tree: STORY_TREE,
  },
  {
    id: 'great-software',
    text: 'To build great software, you need',
    tree: SOFTWARE_TREE,
  },
];

const PROMPT_BY_ID = new Map(PROMPTS.map((prompt) => [prompt.id, prompt]));

/**
 * @param {string} id
 * @returns {{ id: string, text: string } | null}
 */
export function getPrompt(id) {
  if (typeof id !== 'string') return null;
  const prompt = PROMPT_BY_ID.get(id);
  if (!prompt) return null;
  return { id: prompt.id, text: prompt.text };
}

function walkTree(tree, stepTokens) {
  let current = tree;
  for (const token of stepTokens) {
    if (!current) return null;
    if (current.next && current.next[token]) {
      current = current.next[token];
    } else if (current.fallback) {
      current = current.fallback;
    } else {
      return GENERIC_END;
    }
  }
  return current;
}

function normalizeStepTokens(stepTokens) {
  if (!Array.isArray(stepTokens)) return [];
  return stepTokens.filter((token) => typeof token === 'string' && token.length > 0);
}

/**
 * Return live next-token candidates for a prompt after zero or more chosen steps.
 *
 * @param {string} promptId
 * @param {string[]} [stepTokens=[]]
 * @param {{ temperature?: number, topP?: number }} [options]
 */
export function getNextTokenCandidates(promptId, stepTokens = [], options = {}) {
  const temperature =
    options && typeof options.temperature === 'number' ? options.temperature : 1;
  const topP = options && typeof options.topP === 'number' ? options.topP : 1;
  const prompt = typeof promptId === 'string' ? PROMPT_BY_ID.get(promptId) : null;

  if (!prompt) {
    return {
      promptId,
      context: '',
      stepTokens: normalizeStepTokens(stepTokens),
      temperature,
      topP,
      candidates: [],
    };
  }

  const steps = normalizeStepTokens(stepTokens);
  const current = walkTree(prompt.tree, steps);
  const raw = current?.candidates ?? [];
  const probs = softmax(
    raw.map((candidate) => candidate.logit),
    temperature,
  );
  const withProbs = raw.map((candidate, index) => ({
    token: candidate.token,
    logit: candidate.logit,
    prob: probs[index] ?? 0,
  }));
  const ranked = applyTopP(withProbs, topP);
  const context = [prompt.text, ...steps].join(' ');

  return {
    promptId: prompt.id,
    context,
    stepTokens: steps,
    temperature,
    topP,
    candidates: ranked,
  };
}
