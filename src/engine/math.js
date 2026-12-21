/**
 * Sampling math used by the next-token playground.
 * Pure ES module: safe to import in modern browsers and Node.js.
 */

const MIN_TEMPERATURE = 1e-6;

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Numerically stable softmax. Near-zero temperature returns a greedy
 * distribution over the max logit(s). Empty or invalid input returns [].
 *
 * @param {number[]} logits
 * @param {number} [temperature=1]
 * @returns {number[]}
 */
export function softmax(logits, temperature = 1.0) {
  if (!Array.isArray(logits) || logits.length === 0) return [];

  if (!isFiniteNumber(temperature) || temperature <= MIN_TEMPERATURE) {
    const maxLogit = Math.max(...logits);
    const winners = logits.map((logit) => logit === maxLogit);
    const count = winners.filter(Boolean).length;
    return winners.map((isWinner) => (isWinner ? 1 / count : 0));
  }

  const scaled = logits.map((logit) => logit / temperature);
  const maxLogit = Math.max(...scaled);
  const exps = scaled.map((logit) => Math.exp(logit - maxLogit));
  const total = exps.reduce((sum, value) => sum + value, 0);
  if (total === 0) return logits.map(() => 1 / logits.length);
  return exps.map((value) => value / total);
}

function clampTopP(topP) {
  if (!isFiniteNumber(topP)) return 1;
  if (topP > 1) return 1;
  if (topP <= 0) return Number.MIN_VALUE;
  return topP;
}

/**
 * Nucleus (top-p) filtering. Sorts by probability descending, keeps the
 * smallest prefix whose cumulative probability reaches topP, always keeping
 * at least the top token, then renormalizes included probabilities.
 *
 * @param {{ token: string, logit: number, prob: number }[]} candidates
 * @param {number} [topP=1]
 * @returns {Array<{ token: string, logit: number, prob: number, included: boolean, adjustedProb: number }>}
 */
export function applyTopP(candidates, topP = 1.0) {
  if (!Array.isArray(candidates) || candidates.length === 0) return [];

  const clamped = clampTopP(topP);
  const sorted = candidates
    .map((candidate) => ({ ...candidate }))
    .sort((a, b) => b.prob - a.prob || b.logit - a.logit);

  let cumulative = 0;
  let cutoff = sorted.length;
  for (let i = 0; i < sorted.length; i += 1) {
    cumulative += sorted[i].prob;
    if (i === 0) {
      cutoff = 1;
      if (cumulative >= clamped) break;
      continue;
    }
    cutoff = i + 1;
    if (cumulative >= clamped) break;
  }

  const includedMass = sorted
    .slice(0, cutoff)
    .reduce((sum, candidate) => sum + candidate.prob, 0);

  return sorted.map((candidate, index) => {
    const included = index < cutoff;
    const adjustedProb =
      included && includedMass > 0 ? candidate.prob / includedMass : 0;
    return { ...candidate, included, adjustedProb };
  });
}

function samplingWeight(candidate) {
  if (candidate.included === false) return 0;
  if (isFiniteNumber(candidate.adjustedProb)) return candidate.adjustedProb;
  if (isFiniteNumber(candidate.prob)) return candidate.prob;
  return 0;
}

/**
 * Weighted sample over included / renormalized probabilities.
 * Inject `rng` (a function returning [0, 1)) for deterministic tests.
 *
 * @param {object[]} candidates
 * @param {() => number} [rng=Math.random]
 * @returns {object | null}
 */
export function sampleNextToken(candidates, rng = Math.random) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  const pool = candidates.filter((candidate) => samplingWeight(candidate) > 0);
  if (pool.length === 0) {
    return candidates.find((candidate) => candidate.included !== false) ?? candidates[0];
  }

  const total = pool.reduce((sum, candidate) => sum + samplingWeight(candidate), 0);
  const draw = rng() * total;
  let cumulative = 0;
  for (const candidate of pool) {
    cumulative += samplingWeight(candidate);
    if (draw < cumulative) return candidate;
  }
  return pool[pool.length - 1];
}
