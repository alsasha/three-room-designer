import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';

export interface SelectionControllerOptions {
  onSelect?: (furniture: Furniture | null) => void;
  isEnabled?: () => boolean;
}

export class SelectionController {
  private raycaster: THREE.Raycaster;
  private mouse: THREE.Vector2;
  private camera: THREE.PerspectiveCamera;
  private furnitureMap: Map<THREE.Object3D, Furniture> = new Map();

  private selectedFurniture: Furniture | null = null;
  private onSelect?: (furniture: Furniture | null) => void;
  private isEnabled: () => boolean;

  constructor(
    camera: THREE.PerspectiveCamera,
    canvas: HTMLCanvasElement,
    options: SelectionControllerOptions = {}
  ) {
    this.camera = camera;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.onSelect = options.onSelect;
    this.isEnabled = options.isEnabled ?? (() => true);

    this.bindEvents(canvas);
  }

  private bindEvents(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e), { capture: true });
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

  private onPointerDown(event: PointerEvent): void {
    if (!this.isEnabled()) return;

    const canvas = event.target as HTMLCanvasElement;
    this.getMouseNDC(event, canvas);

    const furniture = this.pickFurniture();

    if (furniture) {
      this.select(furniture);
      event.preventDefault();
      event.stopPropagation();
    } else {
      this.deselect();
    }
  }

  private select(furniture: Furniture): void {
    if (this.selectedFurniture === furniture) return;

    this.deselect();
    this.selectedFurniture = furniture;
    furniture.setHighlighted(true);
    this.onSelect?.(furniture);
  }

  private deselect(): void {
    if (this.selectedFurniture) {
      this.selectedFurniture.setHighlighted(false);
      this.selectedFurniture = null;
    }
    this.onSelect?.(null);
  }

  getSelected(): Furniture | null {
    return this.selectedFurniture;
  }

  selectFurniture(furniture: Furniture): void {
    this.select(furniture);
  }

  registerFurniture(furniture: Furniture): void {
    this.furnitureMap.set(furniture.getMesh(), furniture);
  }

  unregisterFurniture(furniture: Furniture): void {
    if (this.selectedFurniture === furniture) {
      this.deselect();
    }
    this.furnitureMap.delete(furniture.getMesh());
  }

  clearSelection(): void {
    this.deselect();
  }

  dispose(): void {
    this.deselect();
    this.furnitureMap.clear();
  }
}
