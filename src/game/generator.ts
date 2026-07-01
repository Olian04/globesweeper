import { computeAdjacent } from './board';
import { isSolvable } from './solver';

export type Generation = 'classic' | 'solvable';

/** Small deterministic PRNG (mulberry32) so generation is reproducible/testable. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function placeRandom(
  count: number,
  total: number,
  forbidden: Set<number>,
  rand: () => number,
): boolean[] {
  const candidates: number[] = [];
  for (let i = 0; i < total; i++) if (!forbidden.has(i)) candidates.push(i);
  // Fisher–Yates partial shuffle for the first `count` picks.
  const k = Math.min(count, candidates.length);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rand() * (candidates.length - i));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const mine = new Array(total).fill(false);
  for (let i = 0; i < k; i++) mine[candidates[i]] = true;
  return mine;
}

export interface GenerateResult {
  mine: boolean[];
  adjacent: number[];
  /** True if a guaranteed-solvable layout was found within the attempt budget. */
  solvable: boolean;
}

/**
 * Places mines after the first tap. The opening tile and its neighbors are kept
 * mine-free so the first reveal always opens a region. For `solvable` mode we
 * retry random layouts until the logic solver clears the board (or the budget
 * is exhausted, in which case the last layout is returned).
 */
export function generateMines(
  neighbors: number[][],
  mineCount: number,
  opening: number,
  generation: Generation,
  rand: () => number,
  maxAttempts = 400,
): GenerateResult {
  const total = neighbors.length;
  const forbidden = new Set<number>([opening, ...neighbors[opening]]);
  const count = Math.min(mineCount, Math.max(0, total - forbidden.size));

  let last: GenerateResult | null = null;
  const attempts = generation === 'solvable' ? maxAttempts : 1;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const mine = placeRandom(count, total, forbidden, rand);
    const adjacent = computeAdjacent(neighbors, mine);
    if (generation === 'classic') {
      return { mine, adjacent, solvable: false };
    }
    if (isSolvable(neighbors, adjacent, mine, opening)) {
      return { mine, adjacent, solvable: true };
    }
    last = { mine, adjacent, solvable: false };
  }

  return last!;
}
