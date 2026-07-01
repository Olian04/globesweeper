import type { BoardGeometry, Shape } from '../geometry/polyhedron';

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
