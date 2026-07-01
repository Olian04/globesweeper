import * as THREE from 'three';
import type { BoardModel, TileState } from '../game/board';
import type { BoardGeometry } from '../geometry/polyhedron';
import type { V3 } from '../geometry/vec';
import { GlyphTextures, type Glyph } from './labels';
import type { Palette } from '../theme/palette';

const RADIUS = 1;
const INSET = 0.09; // fraction each corner is pulled toward the tile center
// The grout base is a full-size (gap-free) tiling at the SAME radius as the tile
// shell, so its silhouette matches exactly and the background can never leak
// through the gaps at the rim. It's pushed behind the colored tiles with
// polygonOffset so those still win wherever the two layers overlap.
const BASE_RADIUS = 1;

// Stable per-tile shade jitter so tiles alternate light/dark like the original.
function altOf(id: number): boolean {
  return (Math.imul(id + 1, 2654435761) >>> 24) % 2 === 0;
}

function toVec(v: V3, r = RADIUS): THREE.Vector3 {
  return new THREE.Vector3(v[0] * r, v[1] * r, v[2] * r);
}

interface TileRange {
  triStart: number;
  triCount: number;
  vertStart: number;
  vertCount: number;
}

/**
 * Renders the board as a single flat-shaded mesh plus a grout sphere behind the
 * inset tile gaps. Owns per-tile color updates and the glyph labels, and maps
 * raycast face indices back to tile ids.
 */
export class SphereMesh {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Mesh;
  private colorAttr: THREE.BufferAttribute;
  private ranges: TileRange[] = [];
  private faceToTile: Int32Array;
  private labelGroup = new THREE.Group();
  private labels = new Map<number, THREE.Mesh>();
  private glyphs: GlyphTextures;
  private tileSize: number[] = [];
  private camUp = new THREE.Vector3(0, 1, 0);
  private camRight = new THREE.Vector3(1, 0, 0);

  constructor(
    private geometry: BoardGeometry,
    private palette: Palette,
  ) {
    this.glyphs = new GlyphTextures(palette);

    // Top layer: inset tiles at RADIUS, per-tile vertex colors (the playable
    // surface, also the raycast target).
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    // Base layer: full-size tiles just beneath the top, in the grout color.
    // Because it is the full tiling with no gaps it is watertight, so its
    // silhouette matches the tile shell exactly and the background can never
    // show through the gaps — even at the rim. The gaps in the top layer reveal
    // this dark base, which reads as the grout lines between tiles.
    const basePositions: number[] = [];
    const baseNormals: number[] = [];
    let triIndex = 0;
    const faceToTile: number[] = [];

    const fan = (
      centerR: number,
      corners: THREE.Vector3[],
      normal: THREE.Vector3,
      posOut: number[],
      normOut: number[],
      onTri?: () => void,
    ): void => {
      const centerPt = normal.clone().multiplyScalar(centerR);
      const k = corners.length;
      for (let i = 0; i < k; i++) {
        const b = corners[i];
        const cc = corners[(i + 1) % k];
        const ab = b.clone().sub(centerPt);
        const ac = cc.clone().sub(centerPt);
        const ordered =
          ab.cross(ac).dot(normal) >= 0 ? [centerPt, b, cc] : [centerPt, cc, b];
        for (const p of ordered) {
          posOut.push(p.x, p.y, p.z);
          normOut.push(normal.x, normal.y, normal.z);
        }
        onTri?.();
      }
    };

    for (const tile of geometry.tiles) {
      const center = toVec(tile.center);
      const normal = center.clone().normalize();
      const fullCorners = tile.corners.map((c) => toVec(c));
      const insetCorners = fullCorners.map((cv) =>
        cv.clone().lerp(center, INSET).normalize().multiplyScalar(RADIUS),
      );

      const vertStart = positions.length / 3;
      const triStart = triIndex;

      let sizeAccum = 0;
      for (const c of insetCorners) sizeAccum += c.distanceTo(center);
      this.tileSize[tile.id] = sizeAccum / insetCorners.length;

      // Top (inset, colored) — also fills faceToTile and color placeholders.
      fan(RADIUS, insetCorners, normal, positions, normals, () => {
        colors.push(0, 0, 0, 0, 0, 0, 0, 0, 0);
        faceToTile.push(tile.id);
        triIndex++;
      });
      // Base (full-size, grout) — slightly recessed so the top wins where they overlap.
      const baseCorners = fullCorners.map((c) => c.clone().multiplyScalar(BASE_RADIUS));
      fan(RADIUS * BASE_RADIUS, baseCorners, normal, basePositions, baseNormals);

      this.ranges[tile.id] = {
        triStart,
        triCount: triIndex - triStart,
        vertStart,
        vertCount: positions.length / 3 - vertStart,
      };
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    this.colorAttr = new THREE.Float32BufferAttribute(colors, 3);
    geo.setAttribute('color', this.colorAttr);

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.05,
      flatShading: true,
    });
    this.mesh = new THREE.Mesh(geo, material);
    this.faceToTile = Int32Array.from(faceToTile);

    const baseGeo = new THREE.BufferGeometry();
    baseGeo.setAttribute('position', new THREE.Float32BufferAttribute(basePositions, 3));
    baseGeo.setAttribute('normal', new THREE.Float32BufferAttribute(baseNormals, 3));
    const baseMesh = new THREE.Mesh(
      baseGeo,
      new THREE.MeshStandardMaterial({
        color: palette.grout,
        roughness: 0.9,
        flatShading: true,
        polygonOffset: true,
        polygonOffsetFactor: 2,
        polygonOffsetUnits: 2,
      }),
    );

    this.group.add(baseMesh, this.mesh, this.labelGroup);
  }

  faceTile(faceIndex: number): number | null {
    if (faceIndex < 0 || faceIndex >= this.faceToTile.length) return null;
    return this.faceToTile[faceIndex];
  }

  private colorFor(id: number, state: TileState, model: BoardModel): THREE.Color {
    const p = this.palette;
    const alt = altOf(id);
    if (state === 'revealed') {
      if (model.mine[id]) {
        return new THREE.Color(model.detonated === id ? p.detonated : p.mine);
      }
      return new THREE.Color(alt ? p.revealedAlt : p.revealed);
    }
    if (state === 'flag') return new THREE.Color(p.flag);
    if (state === 'question') return new THREE.Color(p.question);
    return new THREE.Color(alt ? p.hiddenAlt : p.hidden);
  }

  private setTileColor(id: number, color: THREE.Color): void {
    const r = this.ranges[id];
    const arr = this.colorAttr.array as Float32Array;
    for (let v = 0; v < r.vertCount; v++) {
      const idx = (r.vertStart + v) * 3;
      arr[idx] = color.r;
      arr[idx + 1] = color.g;
      arr[idx + 2] = color.b;
    }
  }

  private glyphFor(id: number, state: TileState, model: BoardModel): Glyph | null {
    if (state === 'revealed') {
      if (model.mine[id]) return 'mine';
      const n = model.adjacent[id];
      return n > 0 ? (String(n) as Glyph) : null;
    }
    if (state === 'flag') return 'flag';
    if (state === 'question') return 'question';
    return null;
  }

  private setLabel(id: number, glyph: Glyph | null): void {
    const existing = this.labels.get(id);
    if (glyph === null) {
      if (existing) {
        this.labelGroup.remove(existing);
        (existing.material as THREE.Material).dispose();
        this.labels.delete(id);
      }
      return;
    }

    const tex = this.glyphs.get(glyph);
    if (existing) {
      (existing.material as THREE.MeshBasicMaterial).map = tex;
      (existing.material as THREE.MeshBasicMaterial).needsUpdate = true;
      return;
    }

    const tile = this.geometry.tiles[id];
    const normal = toVec(tile.center).normalize();
    const size = this.tileSize[id] * 1.15;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      }),
    );
    plane.position.copy(normal.clone().multiplyScalar(RADIUS * 1.002));
    this.orientLabel(plane, normal);
    this.labelGroup.add(plane);
    this.labels.set(id, plane);
  }

  // Lies the glyph flat on its tile (plane normal = tile normal) but rolls it so
  // its "up" points toward the top of the screen: we project the camera's up
  // vector onto the tile's tangent plane. This is screen-space upright, not
  // world-space — numbers stay readable as the sphere is orbited. If the tile
  // faces almost straight up/down (its normal ~parallel to the camera up), the
  // projection degenerates, so we fall back to the camera's right vector.
  private orientLabel(plane: THREE.Mesh, normal: THREE.Vector3): void {
    const up = this.camUp.clone().addScaledVector(normal, -this.camUp.dot(normal));
    if (up.lengthSq() < 1e-4) up.copy(this.camRight);
    up.normalize();
    const right = new THREE.Vector3().crossVectors(up, normal).normalize();
    plane.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, normal));
  }

  /** Re-rolls every label so numbers stay upright on screen as the camera moves. */
  orientLabels(camera: THREE.Camera): void {
    this.camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    this.camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    for (const [id, plane] of this.labels) {
      this.orientLabel(plane, toVec(this.geometry.tiles[id].center).normalize());
    }
  }

  /** Repaints a single tile (color + label) from the model. */
  updateTile(id: number, model: BoardModel): void {
    const state = model.state[id];
    this.setTileColor(id, this.colorFor(id, state, model));
    this.setLabel(id, this.glyphFor(id, state, model));
    this.colorAttr.needsUpdate = true;
  }

  /** Repaints the whole board (initial draw, theme change, new game). */
  updateAll(model: BoardModel): void {
    for (let id = 0; id < model.state.length; id++) {
      this.setTileColor(id, this.colorFor(id, model.state[id], model));
      this.setLabel(id, this.glyphFor(id, model.state[id], model));
    }
    this.colorAttr.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.glyphs.dispose();
    for (const m of this.labels.values()) (m.material as THREE.Material).dispose();
  }
}
