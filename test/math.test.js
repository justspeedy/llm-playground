import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { softmax, applyTopP, sampleNextToken } from '../src/engine/math.js';

function almostEqual(a, b, eps = 1e-9) {
  assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
}

function sum(values) {
  return values.reduce((acc, n) => acc + n, 0);
}

describe('softmax', () => {
  it('returns an empty array for empty logits', () => {
    assert.deepEqual(softmax([]), []);
  });

  it('returns an empty array for non-arrays', () => {
    assert.deepEqual(softmax(null), []);
    assert.deepEqual(softmax(undefined), []);
  });

  it('produces a probability distribution that sums to 1', () => {
    const probs = softmax([1, 2, 3]);
    assert.equal(probs.length, 3);
    almostEqual(sum(probs), 1);
    assert.ok(probs[2] > probs[1] && probs[1] > probs[0]);
  });

  it('is numerically stable for large logits', () => {
    const probs = softmax([1000, 1001, 1002]);
    almostEqual(sum(probs), 1);
    assert.ok(probs.every((p) => Number.isFinite(p) && p >= 0));
    assert.ok(probs[2] > probs[0]);
  });

  it('uses temperature to flatten or sharpen the distribution', () => {
    const cold = softmax([1, 2, 3], 0.5);
    const hot = softmax([1, 2, 3], 2.0);
    assert.ok(cold[2] > hot[2]);
    almostEqual(sum(cold), 1);
    almostEqual(sum(hot), 1);
  });

  it('returns a greedy one-hot distribution when temperature is near zero', () => {
    assert.deepEqual(softmax([0.1, 2.5, 1.0], 1e-6), [0, 1, 0]);
    assert.deepEqual(softmax([0.1, 2.5, 1.0], 0), [0, 1, 0]);
    assert.deepEqual(softmax([0.1, 2.5, 1.0], -1), [0, 1, 0]);
  });

  it('splits mass evenly across tied max logits at near-zero temperature', () => {
    const probs = softmax([3, 1, 3], 1e-9);
    almostEqual(probs[0], 0.5);
    almostEqual(probs[1], 0);
    almostEqual(probs[2], 0.5);
  });
});

describe('applyTopP', () => {
  const candidates = [
    { token: 'mat', logit: 3, prob: 0.5 },
    { token: 'floor', logit: 2, prob: 0.3 },
    { token: 'rug', logit: 1, prob: 0.15 },
    { token: 'sofa', logit: 0, prob: 0.05 },
  ];

  it('returns an empty array for empty or invalid input', () => {
    assert.deepEqual(applyTopP([]), []);
    assert.deepEqual(applyTopP(null), []);
  });

  it('includes every token when topP is 1', () => {
    const result = applyTopP(candidates, 1);
    assert.equal(result.length, 4);
    assert.ok(result.every((c) => c.included));
    almostEqual(sum(result.map((c) => c.adjustedProb)), 1);
  });

  it('sorts by probability descending', () => {
    const shuffled = [candidates[2], candidates[0], candidates[3], candidates[1]];
    const result = applyTopP(shuffled, 1);
    assert.deepEqual(
      result.map((c) => c.token),
      ['mat', 'floor', 'rug', 'sofa'],
    );
  });

  it('keeps the smallest prefix whose cumulative probability reaches topP', () => {
    const result = applyTopP(candidates, 0.7);
    const included = result.filter((c) => c.included).map((c) => c.token);
    assert.deepEqual(included, ['mat', 'floor']);
    almostEqual(result.find((c) => c.token === 'mat').adjustedProb, 0.5 / 0.8);
    almostEqual(result.find((c) => c.token === 'floor').adjustedProb, 0.3 / 0.8);
    assert.equal(result.find((c) => c.token === 'rug').adjustedProb, 0);
    almostEqual(sum(result.map((c) => c.adjustedProb)), 1);
  });

  it('always keeps at least the top token', () => {
    const result = applyTopP(candidates, 0.01);
    assert.equal(result.filter((c) => c.included).length, 1);
    assert.equal(result[0].token, 'mat');
    assert.equal(result[0].adjustedProb, 1);
  });

  it('clamps topP into (0, 1]', () => {
    const high = applyTopP(candidates, 4);
    assert.ok(high.every((c) => c.included));
    const low = applyTopP(candidates, 0);
    assert.equal(low.filter((c) => c.included).length, 1);
    const negative = applyTopP(candidates, -2);
    assert.equal(negative.filter((c) => c.included).length, 1);
  });

  it('does not mutate the original candidate objects', () => {
    const copy = candidates.map((c) => ({ ...c }));
    applyTopP(candidates, 0.6);
    assert.deepEqual(candidates, copy);
  });
});

describe('sampleNextToken', () => {
  const candidates = [
    { token: 'mat', logit: 3, prob: 0.7, included: true, adjustedProb: 0.7 },
    { token: 'floor', logit: 2, prob: 0.3, included: true, adjustedProb: 0.3 },
    { token: 'rug', logit: 1, prob: 0.0, included: false, adjustedProb: 0 },
  ];

  it('returns null for empty input', () => {
    assert.equal(sampleNextToken([]), null);
    assert.equal(sampleNextToken(null), null);
  });

  it('is deterministic with an injected rng', () => {
    const first = sampleNextToken(candidates, () => 0.0);
    const second = sampleNextToken(candidates, () => 0.0);
    assert.deepEqual(first, second);
    assert.equal(first.token, 'mat');
  });

  it('samples later tokens when rng falls in their probability mass', () => {
    const picked = sampleNextToken(candidates, () => 0.85);
    assert.equal(picked.token, 'floor');
  });

  it('never samples excluded tokens', () => {
    for (const r of [0, 0.2, 0.5, 0.8, 0.999]) {
      const picked = sampleNextToken(candidates, () => r);
      assert.notEqual(picked.token, 'rug');
      assert.equal(picked.included, true);
    }
  });

  it('falls back to prob when adjustedProb is missing', () => {
    const plain = [
      { token: 'a', logit: 1, prob: 0.9 },
      { token: 'b', logit: 0, prob: 0.1 },
    ];
    assert.equal(sampleNextToken(plain, () => 0.05).token, 'a');
    assert.equal(sampleNextToken(plain, () => 0.95).token, 'b');
  });
});
