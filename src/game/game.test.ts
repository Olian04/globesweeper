import { describe, expect, it } from 'vitest';
import { buildBoard } from '../geometry/polyhedron';
import { createBoard } from './board';
import { generateMines, mulberry32 } from './generator';
import { isSolvable } from './solver';
import { revealTile, tapTile } from './rules';

describe('generator', () => {
  it('keeps the opening tile and its neighbors mine-free', () => {
    const board = buildBoard('hexagon', 6);
    const neighbors = board.tiles.map((t) => t.neighbors);
    const rand = mulberry32(42);
    const opening = 0;
    const { mine } = generateMines(neighbors, 60, opening, 'classic', rand);
    expect(mine[opening]).toBe(false);
    for (const n of neighbors[opening]) expect(mine[n]).toBe(false);
  });

  it('produces guaranteed-solvable layouts that the solver clears', () => {
    const board = buildBoard('hexagon', 6);
    const neighbors = board.tiles.map((t) => t.neighbors);
    const rand = mulberry32(7);
    const opening = 10;
    const { mine, adjacent, solvable } = generateMines(
      neighbors,
      Math.round(board.tiles.length * 0.16),
      opening,
      'solvable',
      rand,
    );
    expect(solvable).toBe(true);
    expect(isSolvable(neighbors, adjacent, mine, opening)).toBe(true);
  });

  it('places exactly the requested number of mines', () => {
    const board = buildBoard('triangle', 5);
    const neighbors = board.tiles.map((t) => t.neighbors);
    const rand = mulberry32(1);
    const want = 80;
    const { mine } = generateMines(neighbors, want, 0, 'classic', rand);
    expect(mine.filter(Boolean).length).toBe(want);
  });
});

describe('gameplay', () => {
  it('first tap reveals and never detonates', () => {
    const board = buildBoard('hexagon', 6);
    const model = createBoard(board, 60);
    const changed = tapTile(model, 5, { generation: 'solvable', rand: mulberry32(3) });
    expect(model.minesPlaced).toBe(true);
    expect(model.status).toBe('playing');
    expect(changed.length).toBeGreaterThan(0);
    expect(model.state[5]).toBe('revealed');
  });

  it('subsequent taps cycle the mark instead of revealing', () => {
    const board = buildBoard('hexagon', 6);
    const model = createBoard(board, 60);
    const cfg = { generation: 'classic' as const, rand: mulberry32(9) };
    tapTile(model, 5, cfg); // first tap reveals
    // find a still-hidden tile
    const hidden = model.state.findIndex((s) => s === 'hidden');
    tapTile(model, hidden, cfg);
    expect(model.state[hidden]).toBe('flag');
    tapTile(model, hidden, cfg);
    expect(model.state[hidden]).toBe('question');
    tapTile(model, hidden, cfg);
    expect(model.state[hidden]).toBe('hidden');
  });

  it('revealing a mine loses the game', () => {
    const board = buildBoard('hexagon', 4);
    const model = createBoard(board, 30);
    const cfg = { generation: 'classic' as const, rand: mulberry32(2) };
    revealTile(model, 0, cfg); // place mines, keep 0 safe
    const mineTile = model.mine.findIndex(Boolean);
    revealTile(model, mineTile, cfg);
    expect(model.status).toBe('lost');
    expect(model.detonated).toBe(mineTile);
  });

  it('reveals win when all safe tiles are open', () => {
    const board = buildBoard('hexagon', 4);
    const model = createBoard(board, 20);
    const cfg = { generation: 'classic' as const, rand: mulberry32(11) };
    revealTile(model, 0, cfg);
    for (let id = 0; id < model.mine.length; id++) {
      if (!model.mine[id]) revealTile(model, id, cfg);
    }
    expect(model.status).toBe('won');
  });
});
