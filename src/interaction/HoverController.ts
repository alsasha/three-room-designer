import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';

export interface HoverControllerOptions {
  getSelectedFurniture: () => Furniture | null;
  isEnabled: () => boolean;
}

export class HoverController {
  private raycaster: THREE.Raycaster;
  private mouse: THREE.Vector2;
  private camera: THREE.PerspectiveCamera;
  private furnitureMap: Map<THREE.Object3D, Furniture> = new Map();
  private hoveredFurniture: Furniture | null = null;
  private getSelectedFurniture: () => Furniture | null;
  private isEnabled: () => boolean;

  constructor(
    camera: THREE.PerspectiveCamera,
    canvas: HTMLCanvasElement,
    options: HoverControllerOptions
  ) {
    this.camera = camera;
    this.getSelectedFurniture = options.getSelectedFurniture;
    this.isEnabled = options.isEnabled;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
  }

  private getMouseNDC(event: PointerEvent, canvas: HTMLCanvasElement): void {
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickFurniture(): Furniture | null {
    this.raycaster.setFromCamera(this.mouse, this.camera);

    const furnitureRoots = Array.from(this.furnitureMap.keys());
    const intersects = this.raycaster.intersectObjects(furnitureRoots, true);

    if (intersects.length === 0) return null;

    const hit = intersects[0];
    let obj: THREE.Object3D | null = hit.object;

    while (obj) {
      const furniture = this.furnitureMap.get(obj);
      if (furniture) return furniture;
      obj = obj.parent;
    }
    return null;
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.isEnabled()) {
      this.clearHover();
      return;
    }

    const canvas = event.target as HTMLCanvasElement;
    this.getMouseNDC(event, canvas);

    const furniture = this.pickFurniture();
    const selected = this.getSelectedFurniture();

    if (furniture !== this.hoveredFurniture) {
      if (this.hoveredFurniture && this.hoveredFurniture !== selected) {
        this.hoveredFurniture.setHovered(false);
      }
      this.hoveredFurniture = furniture;
      if (furniture && furniture !== selected) {
        furniture.setHovered(true);
      }
    }
  }

  private clearHover(): void {
    if (this.hoveredFurniture && this.hoveredFurniture !== this.getSelectedFurniture()) {
      this.hoveredFurniture.setHovered(false);
    }
    this.hoveredFurniture = null;
  }

  registerFurniture(furniture: Furniture): void {
    this.furnitureMap.set(furniture.getMesh(), furniture);
  }

  unregisterFurniture(furniture: Furniture): void {
    this.furnitureMap.delete(furniture.getMesh());
  }

  dispose(): void {
    this.clearHover();
    this.furnitureMap.clear();
  }
}
