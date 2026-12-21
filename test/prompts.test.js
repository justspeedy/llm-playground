import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROMPTS,
  getPrompt,
  getNextTokenCandidates,
} from '../src/engine/prompts.js';

describe('PROMPTS', () => {
  it('exports exactly four starter prompts', () => {
    assert.equal(PROMPTS.length, 4);
    const texts = PROMPTS.map((p) => p.text);
    assert.ok(texts.includes('The cat sat on the'));
    assert.ok(texts.includes('In the future, AI will'));
    assert.ok(texts.includes('Once upon a time'));
    assert.ok(texts.includes('To build great software, you need'));
  });

  it('gives every prompt a unique id and starter text', () => {
    const ids = new Set(PROMPTS.map((p) => p.id));
    assert.equal(ids.size, 4);
    for (const prompt of PROMPTS) {
      assert.equal(typeof prompt.id, 'string');
      assert.equal(typeof prompt.text, 'string');
      assert.ok(prompt.text.length > 0);
    }
  });
});

describe('getPrompt', () => {
  it('returns a prompt by id', () => {
    const prompt = getPrompt(PROMPTS[0].id);
    assert.equal(prompt.id, PROMPTS[0].id);
    assert.equal(prompt.text, PROMPTS[0].text);
  });

  it('returns null for unknown ids', () => {
    assert.equal(getPrompt('missing'), null);
    assert.equal(getPrompt(null), null);
  });
});

describe('getNextTokenCandidates', () => {
  it('returns 6–8 candidates with logits for the starter prompt', () => {
    for (const prompt of PROMPTS) {
      const result = getNextTokenCandidates(prompt.id, [], {
        temperature: 1,
        topP: 1,
      });
      assert.equal(result.promptId, prompt.id);
      assert.ok(result.candidates.length >= 6 && result.candidates.length <= 8);
      for (const candidate of result.candidates) {
        assert.equal(typeof candidate.token, 'string');
        assert.equal(typeof candidate.logit, 'number');
        assert.equal(typeof candidate.prob, 'number');
        assert.equal(typeof candidate.adjustedProb, 'number');
        assert.equal(typeof candidate.included, 'boolean');
      }
      const probSum = result.candidates.reduce((acc, c) => acc + c.prob, 0);
      assert.ok(Math.abs(probSum - 1) < 1e-9);
    }
  });

  it('supports at least 3 continuation steps for every prompt', () => {
    for (const prompt of PROMPTS) {
      const chosen = [];
      for (let step = 0; step < 3; step += 1) {
        const result = getNextTokenCandidates(prompt.id, chosen, {
          temperature: 1,
          topP: 1,
        });
        assert.ok(
          result.candidates.length >= 6,
          `${prompt.id} step ${step} should have candidates`,
        );
        chosen.push(result.candidates[0].token);
      }
      const fourth = getNextTokenCandidates(prompt.id, chosen, {
        temperature: 1,
        topP: 1,
      });
      assert.ok(fourth.candidates.length >= 6);
    }
  });

  it('recalculates probabilities when temperature changes', () => {
    const id = PROMPTS[0].id;
    const cold = getNextTokenCandidates(id, [], { temperature: 0.3, topP: 1 });
    const hot = getNextTokenCandidates(id, [], { temperature: 1.8, topP: 1 });
    assert.ok(cold.candidates[0].prob > hot.candidates[0].prob);
  });

  it('applies top-p filtering to the candidate list', () => {
    const id = PROMPTS[0].id;
    const filtered = getNextTokenCandidates(id, [], { temperature: 1, topP: 0.5 });
    const included = filtered.candidates.filter((c) => c.included);
    assert.ok(included.length >= 1);
    assert.ok(included.length < filtered.candidates.length);
    const adjusted = filtered.candidates.reduce((acc, c) => acc + c.adjustedProb, 0);
    assert.ok(Math.abs(adjusted - 1) < 1e-9);
  });

  it('is deterministic for the same prompt, steps, temperature, and topP', () => {
    const id = PROMPTS[1].id;
    const a = getNextTokenCandidates(id, ['become'], { temperature: 0.8, topP: 0.9 });
    const b = getNextTokenCandidates(id, ['become'], { temperature: 0.8, topP: 0.9 });
    assert.deepEqual(a, b);
  });

  it('returns an empty candidate list for an unknown prompt', () => {
    const result = getNextTokenCandidates('nope', [], { temperature: 1, topP: 1 });
    assert.equal(result.promptId, 'nope');
    assert.deepEqual(result.candidates, []);
  });

  it('defaults missing options to temperature 1 and topP 1', () => {
    const result = getNextTokenCandidates(PROMPTS[2].id, []);
    assert.equal(result.temperature, 1);
    assert.equal(result.topP, 1);
    assert.ok(result.candidates.every((c) => c.included));
  });
});
