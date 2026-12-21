import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTENTION_SENTENCES,
  getAttentionWeights,
} from '../src/engine/attention.js';

function rowSum(row) {
  return row.reduce((acc, n) => acc + n, 0);
}

describe('ATTENTION_SENTENCES', () => {
  it('exports 3–4 example sentences', () => {
    assert.ok(ATTENTION_SENTENCES.length >= 3 && ATTENTION_SENTENCES.length <= 4);
  });

  it('includes the classic animal/street pronoun examples', () => {
    const texts = ATTENTION_SENTENCES.map((s) => s.text.toLowerCase());
    assert.ok(texts.some((t) => t.includes('animal') && t.includes('tired')));
    assert.ok(texts.some((t) => t.includes('animal') && t.includes('wide')));
  });

  it('stores tokens and a square attention matrix whose rows sum to 1', () => {
    for (const sentence of ATTENTION_SENTENCES) {
      assert.equal(typeof sentence.id, 'string');
      assert.equal(typeof sentence.text, 'string');
      assert.ok(Array.isArray(sentence.tokens));
      assert.ok(sentence.tokens.length >= 6);
      assert.equal(sentence.tokens.join(' ').replace(/\s+([.,!?])/g, '$1').length > 0, true);
      assert.equal(sentence.weights.length, sentence.tokens.length);
      for (const row of sentence.weights) {
        assert.equal(row.length, sentence.tokens.length);
        assert.ok(Math.abs(rowSum(row) - 1) < 1e-6);
        assert.ok(row.every((w) => w >= 0 && w <= 1));
      }
    }
  });
});

describe('getAttentionWeights', () => {
  it('returns the attention row for a token index', () => {
    const sentence = ATTENTION_SENTENCES[0];
    const result = getAttentionWeights(sentence.id, 0);
    assert.equal(result.sentenceId, sentence.id);
    assert.equal(result.tokenIndex, 0);
    assert.equal(result.token, sentence.tokens[0]);
    assert.deepEqual(result.tokens, sentence.tokens);
    assert.deepEqual(result.weights, sentence.weights[0]);
  });

  it('highlights pronoun resolution: it → animal when tired', () => {
    const sentence = ATTENTION_SENTENCES.find((s) =>
      s.text.toLowerCase().includes('tired'),
    );
    const itIndex = sentence.tokens.findIndex((t) => t.toLowerCase() === 'it');
    const animalIndex = sentence.tokens.findIndex((t) => t.toLowerCase() === 'animal');
    const streetIndex = sentence.tokens.findIndex((t) => t.toLowerCase() === 'street');
    const { weights } = getAttentionWeights(sentence.id, itIndex);
    assert.ok(weights[animalIndex] > weights[streetIndex]);
  });

  it('highlights pronoun resolution: it → street when wide', () => {
    const sentence = ATTENTION_SENTENCES.find((s) =>
      s.text.toLowerCase().includes('wide'),
    );
    const itIndex = sentence.tokens.findIndex((t) => t.toLowerCase() === 'it');
    const animalIndex = sentence.tokens.findIndex((t) => t.toLowerCase() === 'animal');
    const streetIndex = sentence.tokens.findIndex((t) => t.toLowerCase() === 'street');
    const { weights } = getAttentionWeights(sentence.id, itIndex);
    assert.ok(weights[streetIndex] > weights[animalIndex]);
  });

  it('returns null for unknown sentences or out-of-range indexes', () => {
    assert.equal(getAttentionWeights('missing', 0), null);
    const id = ATTENTION_SENTENCES[0].id;
    assert.equal(getAttentionWeights(id, -1), null);
    assert.equal(getAttentionWeights(id, 999), null);
    assert.equal(getAttentionWeights(id, 1.5), null);
  });
});
