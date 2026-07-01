import * as THREE from 'three';
import { TrackballControls } from 'three/examples/jsm/controls/TrackballControls.js';
import type { SphereMesh } from './sphereMesh';

// Trackball-style camera control: unlike OrbitControls it keeps no fixed "up"
// vector, so the view can tumble freely over the poles without locking. Handles
// one-finger rotate and two-finger pinch-zoom; panning is disabled.
export class Controls {
  readonly orbit: TrackballControls;
  private raycaster = new THREE.Raycaster();

  constructor(
    private camera: THREE.PerspectiveCamera,
    private canvas: HTMLElement,
  ) {
    this.orbit = new TrackballControls(camera, canvas as HTMLElement);
    this.orbit.noPan = true;
    this.orbit.rotateSpeed = 2.6;
    this.orbit.zoomSpeed = 1.1;
    this.orbit.minDistance = 1.6;
    this.orbit.maxDistance = 5;
    this.orbit.staticMoving = false;
    this.orbit.dynamicDampingFactor = 0.12;

    window.addEventListener('resize', () => this.orbit.handleResize());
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
