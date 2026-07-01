import { describe, expect, it } from 'vitest';
import { buildGeodesic } from './geodesic';
import { buildBoard } from './polyhedron';

describe('geodesic mesh', () => {
  for (const n of [1, 2, 4, 6]) {
    it(`freq ${n} satisfies Euler's formula V - E + F = 2`, () => {
      const geo = buildGeodesic(n);
      const V = geo.vertices.length;
      const F = geo.triangles.length;
      const edges = new Set<string>();
      for (const tri of geo.triangles) {
        for (let e = 0; e < 3; e++) {
          const a = tri[e];
          const b = tri[(e + 1) % 3];
          edges.add(a < b ? `${a}_${b}` : `${b}_${a}`);
        }
      }
      const E = edges.size;
      expect(F).toBe(20 * n * n);
      expect(V).toBe(10 * n * n + 2);
      expect(V - E + F).toBe(2);
    });
  }

  it('has exactly 12 degree-5 vertices (the pentagon centers)', () => {
    const geo = buildGeodesic(6);
    const deg5 = geo.vertexNeighbors.filter((ns) => ns.length === 5).length;
    const deg6 = geo.vertexNeighbors.filter((ns) => ns.length === 6).length;
    expect(deg5).toBe(12);
    expect(deg5 + deg6).toBe(geo.vertices.length);
  });
});

describe('hexagon board (Goldberg dual)', () => {
  const board = buildBoard('hexagon', 6);

  it('has exactly 12 pentagons, the rest hexagons', () => {
    const pentagons = board.tiles.filter((t) => t.sides === 5).length;
    const hexagons = board.tiles.filter((t) => t.sides === 6).length;
    expect(pentagons).toBe(12);
    expect(pentagons + hexagons).toBe(board.tiles.length);
  });

  it('uses edge adjacency (5 or 6 neighbors, matching sides)', () => {
    for (const t of board.tiles) {
      expect(t.neighbors.length).toBe(t.sides);
    }
  });

  it('has symmetric adjacency', () => {
    for (const t of board.tiles) {
      for (const nId of t.neighbors) {
        expect(board.tiles[nId].neighbors).toContain(t.id);
      }
    }
  });
});

describe('triangle board (geodesic faces)', () => {
  const board = buildBoard('triangle', 6);

  it('has 20 * n^2 triangular tiles', () => {
    expect(board.tiles.length).toBe(20 * 6 * 6);
    expect(board.tiles.every((t) => t.sides === 3)).toBe(true);
  });

  it('uses corner adjacency (~12 neighbors, never fewer than 9)', () => {
    for (const t of board.tiles) {
      // A triangle shares a corner with its 3 edge-neighbors plus the fans
      // around its 3 vertices. Interior triangles reach 12; near pentagons 11.
      expect(t.neighbors.length).toBeGreaterThanOrEqual(9);
      expect(t.neighbors.length).toBeLessThanOrEqual(14);
      expect(t.neighbors).not.toContain(t.id);
    }
  });

  it('has symmetric adjacency', () => {
    for (const t of board.tiles) {
      for (const nId of t.neighbors) {
        expect(board.tiles[nId].neighbors).toContain(t.id);
      }
    }
  });
});
