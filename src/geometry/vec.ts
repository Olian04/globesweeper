// Minimal 3-vector helpers. Kept dependency-free (no three.js) so the geometry
// layer can be unit-tested in a plain node environment.
export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const length = (a: V3): number => Math.sqrt(dot(a, a));

export const normalize = (a: V3): V3 => {
  const len = length(a) || 1;
  return [a[0] / len, a[1] / len, a[2] / len];
};

export const centroid = (pts: V3[]): V3 => {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const p of pts) {
    x += p[0];
    y += p[1];
    z += p[2];
  }
  const n = pts.length || 1;
  return [x / n, y / n, z / n];
};

// A stable string key for a point on (or near) the unit sphere, used to merge
// vertices generated independently on adjacent faces.
export const key = (p: V3, precision = 6): string =>
  `${p[0].toFixed(precision)},${p[1].toFixed(precision)},${p[2].toFixed(precision)}`;
