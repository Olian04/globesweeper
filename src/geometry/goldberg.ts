import type { GeodesicMesh } from './geodesic';
import {
  centroid,
  cross,
  dot,
  normalize,
  sub,
  type V3,
} from './vec';

export interface DualFace {
  /** The primal geodesic vertex this face is dual to; also its center. */
  center: V3;
  /** Polygon corners, ordered CCW around the outward normal. */
  corners: V3[];
  /** Adjacent dual faces = primal vertices sharing an edge. */
  neighbors: number[];
  /** 5 for the 12 pentagons, 6 for hexagons. */
  sides: number;
}

// Orders a face's corner points counter-clockwise around its center as seen
// from outside the sphere, so the polygon renders without self-intersection.
function orderCorners(center: V3, pts: V3[]): V3[] {
  const normal = normalize(center);
  // Build an arbitrary tangent basis (u, w) perpendicular to the normal.
  const ref: V3 = Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = normalize(cross(normal, ref));
  const w = cross(normal, u);
  return [...pts].sort((a, b) => {
    const va = sub(a, center);
    const vb = sub(b, center);
    const angA = Math.atan2(dot(va, w), dot(va, u));
    const angB = Math.atan2(dot(vb, w), dot(vb, u));
    return angA - angB;
  });
}

/**
 * The Goldberg polyhedron: the dual of the geodesic mesh. Every primal vertex
 * becomes a face whose corners are the (sphere-projected) centroids of the
 * triangles ringing that vertex. Two faces are edge-adjacent exactly when the
 * primal vertices they come from share a geodesic edge. Yields hexagons
 * everywhere except the 12 original icosahedron vertices, which become pentagons.
 */
export function buildGoldberg(geo: GeodesicMesh): DualFace[] {
  // Sphere-projected centroid of each primal triangle = a shared dual corner.
  const triCorner: V3[] = geo.triangles.map((tri) =>
    normalize(centroid([geo.vertices[tri[0]], geo.vertices[tri[1]], geo.vertices[tri[2]]])),
  );

  return geo.vertices.map((center, v) => {
    const pts = geo.vertexTriangles[v].map((ti) => triCorner[ti]);
    const corners = orderCorners(center, pts);
    return {
      center,
      corners,
      neighbors: geo.vertexNeighbors[v],
      sides: corners.length,
    };
  });
}
