import { floodReveal, remainingMines, type BoardModel } from './board';
import { generateMines, type Generation } from './generator';

export interface RulesConfig {
  generation: Generation;
  rand: () => number;
}

function ensureMines(model: BoardModel, opening: number, cfg: RulesConfig): void {
  if (model.minesPlaced) return;
  const { mine, adjacent } = generateMines(
    model.neighbors,
    model.mineCount,
    opening,
    cfg.generation,
    cfg.rand,
  );
  model.mine = mine;
  model.adjacent = adjacent;
  model.minesPlaced = true;
}

function checkWin(model: BoardModel): void {
  for (let id = 0; id < model.mine.length; id++) {
    if (!model.mine[id] && model.state[id] !== 'revealed') return;
  }
  model.status = 'won';
}

/**
 * Reveals a tile. Generates mines on the first reveal (keeping the opening
 * safe). Hitting a mine loses; otherwise flood-fills zero regions and checks
 * for a win. Returns the list of tiles whose visual state changed.
 */
export function revealTile(model: BoardModel, id: number, cfg: RulesConfig): number[] {
  if (model.status !== 'playing') return [];
  if (model.state[id] === 'revealed' || model.state[id] === 'flag' || model.state[id] === 'question') {
    return [];
  }

  ensureMines(model, id, cfg);

  if (model.mine[id]) {
    model.state[id] = 'revealed';
    model.detonated = id;
    model.status = 'lost';
    // Expose every mine for the losing view.
    const changed = [id];
    for (let t = 0; t < model.mine.length; t++) {
      if (model.mine[t] && model.state[t] !== 'revealed') {
        model.state[t] = 'revealed';
        changed.push(t);
      }
    }
    return changed;
  }

  const revealed = model.state.map((s) => s === 'revealed');
  const opened = floodReveal(id, model.neighbors, model.adjacent, revealed);
  for (const o of opened) model.state[o] = 'revealed';
  checkWin(model);
  return opened;
}

/** Tap on an already-started board cycles hidden → flag → question → hidden. */
export function cycleMark(model: BoardModel, id: number): number[] {
  if (model.status !== 'playing') return [];
  const s = model.state[id];
  if (s === 'hidden') model.state[id] = 'flag';
  else if (s === 'flag') model.state[id] = 'question';
  else if (s === 'question') model.state[id] = 'hidden';
  else return []; // revealed tiles can't be marked
  return [id];
}

/**
 * A tap: the very first interaction of a game reveals (safe first click);
 * afterwards a tap cycles the tile's mark.
 */
export function tapTile(model: BoardModel, id: number, cfg: RulesConfig): number[] {
  if (!model.minesPlaced) return revealTile(model, id, cfg);
  return cycleMark(model, id);
}

/** A hold reveals the tile unless it is flagged or question-marked. */
export function holdTile(model: BoardModel, id: number, cfg: RulesConfig): number[] {
  if (model.state[id] === 'flag' || model.state[id] === 'question') return [];
  return revealTile(model, id, cfg);
}

export { remainingMines };
