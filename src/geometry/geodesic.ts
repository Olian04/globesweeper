import { ICOSA_FACES, ICOSA_VERTICES } from './icosahedron';
import { add, key, normalize, scale, type V3 } from './vec';

export interface GeodesicMesh {
  /** Deduplicated vertices on the unit sphere. */
  vertices: V3[];
  /** Triangles as triples of vertex indices. */
  triangles: [number, number, number][];
  /** For each vertex: indices of triangles that touch it (unordered). */
  vertexTriangles: number[][];
  /** For each vertex: indices of vertices sharing a mesh edge with it. */
  vertexNeighbors: number[][];
}

/**
 * Class-I geodesic subdivision of the icosahedron. Each of the 20 faces is
 * split into `freq * freq` small triangles whose vertices are pushed onto the
 * unit sphere. Vertices shared between faces (along icosahedron edges) are
 * merged so the result is a watertight, manifold mesh.
 */
export function buildGeodesic(freq: number): GeodesicMesh {
  const n = Math.max(1, Math.floor(freq));

  const vertices: V3[] = [];
  const vertexIndex = new Map<string, number>();

  const internVertex = (raw: V3): number => {
    const p = normalize(raw);
    const k = key(p);
    const existing = vertexIndex.get(k);
    if (existing !== undefined) return existing;
    const id = vertices.length;
    vertexIndex.set(k, id);
    vertices.push(p);
    return id;
  };

  const triangles: [number, number, number][] = [];

  for (const [ia, ib, ic] of ICOSA_FACES) {
    const A = ICOSA_VERTICES[ia];
    const B = ICOSA_VERTICES[ib];
    const C = ICOSA_VERTICES[ic];

    // Barycentric grid over this face: point(i, j) has weights
    // (n - i - j) on A, i on B, j on C. i in [0, n], j in [0, n - i].
    const grid: number[][] = [];
    for (let i = 0; i <= n; i++) {
      grid[i] = [];
      for (let j = 0; j <= n - i; j++) {
        const a = n - i - j;
        const p = scale(add(add(scale(A, a), scale(B, i)), scale(C, j)), 1 / n);
        grid[i][j] = internVertex(p);
      }
    }

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n - i; j++) {
        // Upward triangle.
        triangles.push([grid[i][j], grid[i + 1][j], grid[i][j + 1]]);
        // Downward triangle (exists everywhere except the last column).
        if (j < n - i - 1) {
          triangles.push([grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]);
        }
      }
    }
  }

  const vertexTriangles: number[][] = vertices.map(() => []);
  const neighborSets: Set<number>[] = vertices.map(() => new Set());

  triangles.forEach((tri, ti) => {
    for (let e = 0; e < 3; e++) {
      const v = tri[e];
      const w = tri[(e + 1) % 3];
      vertexTriangles[v].push(ti);
      neighborSets[v].add(w);
      neighborSets[w].add(v);
    }
  });

  const vertexNeighbors = neighborSets.map((s) => [...s]);

  return { vertices, triangles, vertexTriangles, vertexNeighbors };
}
