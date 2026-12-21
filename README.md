# llm-playground

[![CI](https://github.com/justspeedy/llm-playground/actions/workflows/ci.yml/badge.svg)](https://github.com/justspeedy/llm-playground/actions/workflows/ci.yml)

Visual **How LLMs Work** playground: a $0 static browser app that shows tokenization, next-token probabilities, temperature / Top-P sampling, and attention — without API keys or a backend.

This repository currently contains the pure JavaScript engine, English/German UI strings, unit tests, and CI. The HTML/CSS frontend lands in a separate change after design approval.

## Live demo

- Live demo: _coming soon_
- 10s GIF: _coming soon_

## Four interactive modules

1. **Tokenizer** — Type text and see deterministic toy WordPiece-style tokens, ids, and colors. Words, subwords, contractions, punctuation, numbers, and whitespace are split in a stable way.
2. **Next-token probabilities** — Start from one of four prompts and press Step to append a word. Candidate logits are turned into live probabilities.
3. **Temperature & Top-P sliders** — Temperature sharpens or flattens the distribution. Top-P keeps a nucleus of likely tokens and renormalizes their probabilities.
4. **Attention highlighter** — Click a token in a short example sentence to see a precomputed attention row, including classic pronoun resolution (“it was too tired” vs “it was too wide”).

## Engine API

Import from `src/engine/index.js` (browser or Node 20+):

```js
import {
  tokenize,
  VOCABULARY,
  softmax,
  applyTopP,
  sampleNextToken,
  PROMPTS,
  getPrompt,
  getNextTokenCandidates,
  ATTENTION_SENTENCES,
  getAttentionWeights,
} from './src/engine/index.js';
```

| Export | Role |
| --- | --- |
| `tokenize(text)` | Returns `{ tokens: [{ id, text, colorIndex }], tokenCount, charCount }`. Empty, null, and non-string input yield an empty result. |
| `VOCABULARY` | Built-in toy vocabulary used by the tokenizer. |
| `softmax(logits, temperature = 1)` | Numerically stable softmax. Temperature `<= 1e-6` returns a greedy distribution over the max logit(s). |
| `applyTopP(candidates, topP = 1)` | Sorts `{ token, logit, prob }[]`, marks the Top-P nucleus, and adds `included` plus renormalized `adjustedProb`. |
| `sampleNextToken(candidates, rng = Math.random)` | Weighted sample over included probabilities. Pass `rng` for deterministic draws. |
| `PROMPTS` / `getPrompt(id)` | Four starter prompts and lookup by id. |
| `getNextTokenCandidates(promptId, stepTokens, { temperature, topP })` | Candidates for the current continuation, with live `prob`, `included`, and `adjustedProb`. |
| `ATTENTION_SENTENCES` / `getAttentionWeights(sentenceId, tokenIndex)` | Example sentences with attention rows that each sum to 1. |

UI copy lives in `lang/en.json` and `lang/de.json` with matching keys.

## Tests

Requires Node.js 20 or newer. There are no package dependencies.

```bash
npm test
```

## Development notes

This project was built with AI-assisted development. Behavior is checked by automated unit tests (`node --test`) covering the engine modules and language-file key structure.

## License

MIT. See [LICENSE](LICENSE).
