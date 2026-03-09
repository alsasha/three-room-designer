import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';
import type { FurnitureCollisionSystem } from './FurnitureCollisionSystem.js';
import type { CollisionSystem } from './CollisionSystem.js';
import type { WallCollisionSystem } from './WallCollisionSystem.js';

const ROTATION_STEP_DEG = 90;
const ROTATION_STEP_DEG_WHEEL = 15;

export interface RotationControllerOptions {
  getSelectedFurniture: () => Furniture | null;
  isEnabled: () => boolean;
  furnitureCollisionSystem?: FurnitureCollisionSystem;
  collisionSystem?: CollisionSystem;
  wallCollisionSystem?: WallCollisionSystem;
}

export class RotationController {
  private getSelectedFurniture: () => Furniture | null;
  private isEnabled: () => boolean;
  private furnitureCollisionSystem: FurnitureCollisionSystem | null;
  private collisionSystem: CollisionSystem | null;
  private wallCollisionSystem: WallCollisionSystem | null;
  private camera: THREE.PerspectiveCamera;
  private canvas: HTMLCanvasElement;
  private button: HTMLButtonElement;
  private container: HTMLElement;
  private rafId: number | null = null;

  constructor(
    camera: THREE.PerspectiveCamera,
    canvas: HTMLCanvasElement,
    options: RotationControllerOptions
  ) {
    this.camera = camera;
    this.canvas = canvas;
    this.getSelectedFurniture = options.getSelectedFurniture;
    this.isEnabled = options.isEnabled;
    this.furnitureCollisionSystem = options.furnitureCollisionSystem ?? null;
    this.collisionSystem = options.collisionSystem ?? null;
    this.wallCollisionSystem = options.wallCollisionSystem ?? null;

    this.container = canvas.parentElement ?? document.body;
    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.className = 'rotate-button';
    this.button.innerHTML = '↻';
    this.button.title = 'Rotate 90°';
    this.button.style.display = 'none';
    this.container.style.position = 'relative';
    this.container.appendChild(this.button);

    this.button.addEventListener('click', () => this.onRotateClick());
    canvas.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });

    this.startUpdateLoop();
  }

  private startUpdateLoop(): void {
    const update = (): void => {
      this.rafId = requestAnimationFrame(update);
      this.updateButtonPosition();
    };
    update();
  }

  private updateButtonPosition(): void {
    const furniture = this.getSelectedFurniture();
    const baseOk =
      this.isEnabled() &&
      furniture !== null &&
      !this.canvas.parentElement?.classList.contains('wall-drawing-cursor');

    const canRotate = baseOk && this.canRotateTo(furniture!, THREE.MathUtils.degToRad(ROTATION_STEP_DEG));

    if (!furniture || !baseOk || !canRotate) {
      this.button.style.display = 'none';
      return;
    }

    const mesh = furniture.getMesh();
    const pos = new THREE.Vector3();
    mesh.getWorldPosition(pos);
    const projected = pos.clone().project(this.camera);

    const rect = this.canvas.getBoundingClientRect();
    const x = ((projected.x + 1) / 2) * rect.width + rect.left;
    const y = (-(projected.y - 1) / 2) * rect.height + rect.top;

    this.button.style.display = 'block';
    this.button.style.position = 'fixed';
    this.button.style.left = `${x}px`;
    this.button.style.top = `${y - 48}px`;
    this.button.style.transform = 'translate(-50%, 0)';
  }

  private canRotateTo(furniture: Furniture, deltaAngle: number): boolean {
    const mesh = furniture.getMesh();
    const pos = furniture.getPosition();
    const prevAngle = mesh.rotation.y;
    mesh.rotation.y += deltaAngle;

    let ok = true;
    if (this.furnitureCollisionSystem) {
      ok = ok && this.furnitureCollisionSystem.canMoveTo(furniture, pos.x, pos.y, pos.z);
    }
    if (this.collisionSystem) {
      const clamped = this.collisionSystem.clampPosition(furniture, pos.x, pos.y, pos.z);
      ok = ok && Math.abs(clamped.x - pos.x) < 0.01 && Math.abs(clamped.z - pos.z) < 0.01;
    }
    if (ok && this.wallCollisionSystem?.intersectsWalls(furniture, pos.x, pos.y, pos.z)) {
      ok = false;
    }

    mesh.rotation.y = prevAngle;
    return ok;
  }

  private onRotateClick(): void {
    if (!this.isEnabled()) return;

    const furniture = this.getSelectedFurniture();
    if (!furniture) return;

    const angle = THREE.MathUtils.degToRad(ROTATION_STEP_DEG);
    if (this.canRotateTo(furniture, angle)) {
      furniture.getMesh().rotation.y += angle;
    }
  }

  private onWheel(event: WheelEvent): void {
    if (!this.isEnabled()) return;

    const furniture = this.getSelectedFurniture();
    if (!furniture) return;

    event.preventDefault();

    const delta = event.deltaY > 0 ? 1 : -1;
    const angle = THREE.MathUtils.degToRad(ROTATION_STEP_DEG_WHEEL * delta);

    if (this.canRotateTo(furniture, angle)) {
      furniture.getMesh().rotation.y += angle;
    }
  }

  dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.button.remove();
  }
}
