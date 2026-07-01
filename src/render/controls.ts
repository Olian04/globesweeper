import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { SphereMesh } from './sphereMesh';

// Orbit-only camera control (no panning) with damping and pinch/scroll zoom
// within a comfortable range, plus a raycaster that maps screen points to tiles.
export class Controls {
  readonly orbit: OrbitControls;
  private raycaster = new THREE.Raycaster();

  constructor(
    private camera: THREE.PerspectiveCamera,
    private canvas: HTMLElement,
  ) {
    this.orbit = new OrbitControls(camera, canvas as HTMLElement);
    this.orbit.enablePan = false;
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.08;
    this.orbit.rotateSpeed = 0.5;
    this.orbit.minDistance = 1.6;
    this.orbit.maxDistance = 5;
    this.orbit.zoomSpeed = 0.8;
  }

  update(): void {
    this.orbit.update();
  }

  /** Returns the tile id under a screen coordinate, or null. */
  pick(x: number, y: number, sphere: SphereMesh): number | null {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((x - rect.left) / rect.width) * 2 - 1,
      -((y - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(sphere.mesh, false);
    const faceIndex = hits[0]?.faceIndex;
    if (faceIndex == null) return null;
    return sphere.faceTile(faceIndex);
  }
}
