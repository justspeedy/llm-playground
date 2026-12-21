import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { tokenize, VOCABULARY } from '../src/engine/tokenizer.js';

describe('tokenize', () => {
  it('returns empty result for empty string', () => {
    const result = tokenize('');
    assert.deepEqual(result, { tokens: [], tokenCount: 0, charCount: 0 });
  });

  it('returns empty result for null, undefined, and non-strings', () => {
    for (const input of [null, undefined, 42, true, {}, []]) {
      const result = tokenize(input);
      assert.deepEqual(result, { tokens: [], tokenCount: 0, charCount: 0 });
    }
  });

  it('returns tokens with id, text, and colorIndex', () => {
    const result = tokenize('The cat');
    assert.equal(result.tokenCount, result.tokens.length);
    assert.equal(result.charCount, 7);
    assert.ok(result.tokens.length >= 2);
    for (const token of result.tokens) {
      assert.equal(typeof token.id, 'number');
      assert.equal(typeof token.text, 'string');
      assert.equal(typeof token.colorIndex, 'number');
      assert.ok(token.colorIndex >= 0);
    }
  });

  it('is deterministic for the same input', () => {
    const a = tokenize('The cat sat on the mat.');
    const b = tokenize('The cat sat on the mat.');
    assert.deepEqual(a, b);
  });

  it('reconstructs the original string from token texts', () => {
    const samples = [
      'The cat sat on the mat.',
      "Don't stop, it's 3.14!",
      'Hello,   world',
      'AI will change 2026.',
    ];
    for (const text of samples) {
      const { tokens, charCount } = tokenize(text);
      assert.equal(tokens.map((t) => t.text).join(''), text);
      assert.equal(charCount, text.length);
    }
  });

  it('keeps whitespace as tokens', () => {
    const { tokens } = tokenize('a  b');
    const texts = tokens.map((t) => t.text);
    assert.ok(texts.includes('  ') || texts.filter((t) => /^\s+$/.test(t)).length >= 1);
    assert.equal(texts.join(''), 'a  b');
  });

  it('splits punctuation from words', () => {
    const { tokens } = tokenize('Hello, world!');
    const texts = tokens.map((t) => t.text);
    assert.ok(texts.includes(','));
    assert.ok(texts.includes('!'));
    assert.ok(texts.some((t) => t.text === 'Hello' || t.toLowerCase() === 'hello'));
  });

  it('handles contractions', () => {
    const { tokens } = tokenize("don't it's I'm");
    const joined = tokens.map((t) => t.text).join('');
    assert.equal(joined, "don't it's I'm");
    assert.ok(tokens.length >= 3);
  });

  it('keeps numbers as tokens, including decimals', () => {
    const { tokens } = tokenize('Version 20 and 3.14');
    const texts = tokens.map((t) => t.text);
    assert.ok(texts.includes('20'));
    assert.ok(texts.includes('3.14'));
  });

  it('uses built-in vocabulary ids for known words', () => {
    assert.ok(Array.isArray(VOCABULARY));
    assert.ok(VOCABULARY.length > 20);
    const { tokens } = tokenize('the');
    const word = tokens.find((t) => t.text.toLowerCase() === 'the');
    assert.ok(word);
    const vocabIndex = VOCABULARY.findIndex((entry) => entry.toLowerCase() === 'the');
    assert.ok(vocabIndex >= 0);
    assert.equal(word.id, vocabIndex);
  });

  it('falls back to subword pieces for unknown longer words', () => {
    const { tokens } = tokenize('unhappiness');
    const pieces = tokens.filter((t) => t.text.trim().length > 0);
    assert.ok(pieces.length >= 1);
    assert.equal(tokens.map((t) => t.text).join(''), 'unhappiness');
  });

  it('assigns stable colorIndex values in a small palette range', () => {
    const { tokens } = tokenize('one two three four five six seven eight nine');
    for (const token of tokens) {
      assert.ok(Number.isInteger(token.colorIndex));
      assert.ok(token.colorIndex >= 0 && token.colorIndex < 8);
    }
  });
});
