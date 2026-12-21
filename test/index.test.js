import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../src/engine/index.js';

describe('engine public API', () => {
  it('re-exports the tokenizer, math, prompts, and attention helpers', () => {
    assert.equal(typeof engine.tokenize, 'function');
    assert.equal(typeof engine.softmax, 'function');
    assert.equal(typeof engine.applyTopP, 'function');
    assert.equal(typeof engine.sampleNextToken, 'function');
    assert.equal(typeof engine.getPrompt, 'function');
    assert.equal(typeof engine.getNextTokenCandidates, 'function');
    assert.equal(typeof engine.getAttentionWeights, 'function');
    assert.ok(Array.isArray(engine.PROMPTS));
    assert.ok(Array.isArray(engine.ATTENTION_SENTENCES));
    assert.ok(Array.isArray(engine.VOCABULARY));
  });
});
