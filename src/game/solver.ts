import { floodReveal } from './board';

/**
 * Simulates a perfect logical player on a fully-known layout, starting from an
 * opening tile. It never guesses: it only reveals tiles proven safe and flags
 * tiles proven mined. Returns true iff every non-mine tile ends up revealed.
 *
 * Deductions applied to fixpoint:
 *   1. Single rules per numbered tile:
 *      - satisfied (count == flagged)          -> hidden neighbors are safe
 *      - forced   (count - flagged == hidden)  -> hidden neighbors are mines
 *   2. Subset rule across pairs of numbered tiles: if one tile's unknown set is
 *      a subset of another's, the difference in their remaining mine counts
 *      constrains the set difference (classic 1-2 pattern reasoning).
 */
export function isSolvable(
  neighbors: number[][],
  adjacent: number[],
  mine: boolean[],
  opening: number,
): boolean {
  const n = neighbors.length;
  const revealed = new Array(n).fill(false);
  const flagged = new Array(n).fill(false);

  floodReveal(opening, neighbors, adjacent, revealed);

  const hiddenOf = (id: number) =>
    neighbors[id].filter((nId) => !revealed[nId] && !flagged[nId]);
  const flaggedCount = (id: number) =>
    neighbors[id].reduce((c, nId) => c + (flagged[nId] ? 1 : 0), 0);

  let progress = true;
  while (progress) {
    progress = false;

    // Rule 1: single-tile deductions.
    for (let id = 0; id < n; id++) {
      if (!revealed[id] || mine[id]) continue;
      const hidden = hiddenOf(id);
      if (hidden.length === 0) continue;
      const flags = flaggedCount(id);

      if (adjacent[id] === flags) {
        // All remaining hidden neighbors are safe.
        for (const s of hidden) {
          if (!revealed[s]) {
            floodReveal(s, neighbors, adjacent, revealed);
            progress = true;
          }
        }
      } else if (adjacent[id] - flags === hidden.length) {
        // All remaining hidden neighbors are mines.
        for (const m of hidden) {
          if (!flagged[m]) {
            flagged[m] = true;
            progress = true;
          }
        }
      }
    }
    if (progress) continue;

    // Rule 2: subset reasoning between pairs of active constraints.
    const constraints: { tile: number; hidden: number[]; need: number }[] = [];
    for (let id = 0; id < n; id++) {
      if (!revealed[id] || mine[id]) continue;
      const hidden = hiddenOf(id);
      if (hidden.length === 0) continue;
      constraints.push({ tile: id, hidden, need: adjacent[id] - flaggedCount(id) });
    }

    outer: for (const a of constraints) {
      for (const b of constraints) {
        if (a.tile === b.tile) continue;
        const aSet = new Set(a.hidden);
        if (!b.hidden.every((h) => aSet.has(h))) continue; // b ⊆ a
        const bSet = new Set(b.hidden);
        const extra = a.hidden.filter((h) => !bSet.has(h));
        const extraNeed = a.need - b.need;
        if (extra.length === 0) continue;
        if (extraNeed === 0) {
          for (const s of extra) {
            if (!revealed[s]) {
              floodReveal(s, neighbors, adjacent, revealed);
              progress = true;
            }
          }
        } else if (extraNeed === extra.length) {
          for (const m of extra) {
            if (!flagged[m]) {
              flagged[m] = true;
              progress = true;
            }
          }
        }
        if (progress) break outer;
      }
    }
  }

  // Solved iff all non-mine tiles are revealed.
  for (let id = 0; id < n; id++) {
    if (!mine[id] && !revealed[id]) return false;
  }
  return true;
}
