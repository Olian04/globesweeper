import { buildBoard, type BoardGeometry, type Shape } from '../geometry/polyhedron';
import type { GameConfig } from './config';

export type TileState = 'hidden' | 'revealed' | 'flag' | 'question';
export type GameStatus = 'playing' | 'won' | 'lost';

export interface BoardModel {
  geometry: BoardGeometry;
  shape: Shape;
  /** Adjacency list per tile (mine-counting rule already baked in by shape). */
  neighbors: number[][];
  mine: boolean[];
  /** Number of mined neighbors; valid once mines are placed. */
  adjacent: number[];
  state: TileState[];
  mineCount: number;
  minesPlaced: boolean;
  status: GameStatus;
  /** Set when the game ends on a mine, for render highlighting. */
  detonated: number | null;
}

export function createBoard(geometry: BoardGeometry, mineCount: number): BoardModel {
  const n = geometry.tiles.length;
  return {
    geometry,
    shape: geometry.shape,
    neighbors: geometry.tiles.map((t) => t.neighbors),
    mine: new Array(n).fill(false),
    adjacent: new Array(n).fill(0),
    state: new Array(n).fill('hidden') as TileState[],
    mineCount,
    minesPlaced: false,
    status: 'playing',
    detonated: null,
  };
}

/** Recompute each tile's mined-neighbor count from the current mine layout. */
export function computeAdjacent(neighbors: number[][], mine: boolean[]): number[] {
  return neighbors.map((ns) => ns.reduce((c, nId) => c + (mine[nId] ? 1 : 0), 0));
}

/**
 * Pure flood reveal used by both gameplay and the solver: reveals `start`, and
 * if a revealed tile has zero adjacent mines, expands to its neighbors. Mutates
 * `revealed` and returns the list of newly revealed tiles.
 */
export function floodReveal(
  start: number,
  neighbors: number[][],
  adjacent: number[],
  revealed: boolean[],
): number[] {
  if (revealed[start]) return [];
  const opened: number[] = [];
  const stack = [start];
  while (stack.length) {
    const id = stack.pop()!;
    if (revealed[id]) continue;
    revealed[id] = true;
    opened.push(id);
    if (adjacent[id] === 0) {
      for (const nId of neighbors[id]) {
        if (!revealed[nId]) stack.push(nId);
      }
    }
  }
  return opened;
}

export function remainingMines(model: BoardModel): number {
  const flags = model.state.reduce((c, s) => c + (s === 'flag' ? 1 : 0), 0);
  return model.mineCount - flags;
}

// ---- Persistence ----------------------------------------------------------
// The full geometry (tile corners, adjacency) is derived from shape + frequency,
// so we only serialize what can't be recomputed: the config, mine positions, and
// per-tile UI state. Adjacency counts are recomputed from the mine layout on load.

const STATE_CODE: Record<TileState, number> = { hidden: 0, revealed: 1, flag: 2, question: 3 };
const STATE_NAME: TileState[] = ['hidden', 'revealed', 'flag', 'question'];

export interface SavedGame {
  v: number;
  config: GameConfig;
  freq: number;
  mineCount: number;
  minesPlaced: boolean;
  mines: number[];
  state: number[];
  status: GameStatus;
  detonated: number | null;
  elapsedMs: number;
}

const SAVE_VERSION = 1;

export function serializeBoard(
  model: BoardModel,
  config: GameConfig,
  elapsedMs: number,
): SavedGame {
  const mines: number[] = [];
  for (let i = 0; i < model.mine.length; i++) if (model.mine[i]) mines.push(i);
  return {
    v: SAVE_VERSION,
    config,
    freq: model.geometry.freq,
    mineCount: model.mineCount,
    minesPlaced: model.minesPlaced,
    mines,
    state: model.state.map((s) => STATE_CODE[s]),
    status: model.status,
    detonated: model.detonated,
    elapsedMs,
  };
}

/** Rebuilds a board from a saved game, or returns null if it can't be restored. */
export function deserializeBoard(saved: SavedGame): BoardModel | null {
  try {
    if (saved.v !== SAVE_VERSION) return null;
    const geometry = buildBoard(saved.config.shape, saved.freq);
    if (geometry.tiles.length !== saved.state.length) return null; // shape/size changed
    const model = createBoard(geometry, saved.mineCount);
    if (saved.minesPlaced) {
      for (const i of saved.mines) model.mine[i] = true;
      model.adjacent = computeAdjacent(model.neighbors, model.mine);
      model.minesPlaced = true;
    }
    model.state = saved.state.map((c) => STATE_NAME[c] ?? 'hidden');
    model.status = saved.status;
    model.detonated = saved.detonated;
    return model;
  } catch {
    return null;
  }
}
