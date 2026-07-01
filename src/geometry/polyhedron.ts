import { buildGeodesic } from './geodesic';
import { buildGoldberg } from './goldberg';
import { centroid, normalize, type V3 } from './vec';

export type Shape = 'triangle' | 'hexagon';

export interface Tile {
  id: number;
  /** Unit-vector tile center, used for label placement and normals. */
  center: V3;
  /** Outward normal (equal to center on a unit sphere). */
  normal: V3;
  /** Polygon corner positions on the unit sphere. */
  corners: V3[];
  /** Adjacent tile ids under this shape's mine-counting rule. */
  neighbors: number[];
  sides: number;
}

export interface BoardGeometry {
  shape: Shape;
  freq: number;
  tiles: Tile[];
}

/**
 * Builds the tile graph for a board. Both shapes derive from one subdivided
 * icosahedron:
 *  - triangle: the geodesic faces themselves; neighbors share a corner (vertex).
 *  - hexagon: the Goldberg dual; neighbors share an edge (classic adjacency).
 */
export function buildBoard(shape: Shape, freq: number): BoardGeometry {
  const geo = buildGeodesic(freq);

  if (shape === 'hexagon') {
    const faces = buildGoldberg(geo);
    const tiles: Tile[] = faces.map((f, id) => ({
      id,
      center: normalize(f.center),
      normal: normalize(f.center),
      corners: f.corners,
      neighbors: f.neighbors,
      sides: f.sides,
    }));
    return { shape, freq, tiles };
  }

  // Triangle mode: each geodesic triangle is a tile; corner-sharing adjacency.
  const tiles: Tile[] = geo.triangles.map((tri, id) => {
    const corners = [geo.vertices[tri[0]], geo.vertices[tri[1]], geo.vertices[tri[2]]];
    const center = normalize(centroid(corners));
    const neighborSet = new Set<number>();
    for (const v of tri) {
      for (const ti of geo.vertexTriangles[v]) neighborSet.add(ti);
    }
    neighborSet.delete(id);
    return {
      id,
      center,
      normal: center,
      corners,
      neighbors: [...neighborSet],
      sides: 3,
    };
  });

  return { shape, freq, tiles };
}
