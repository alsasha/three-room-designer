import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';

export interface DeleteControllerOptions {
  getSelectedFurniture: () => Furniture | null;
  isEnabled: () => boolean;
  onDelete: (furniture: Furniture) => void;
}

export class DeleteController {
  private getSelectedFurniture: () => Furniture | null;
  private isEnabled: () => boolean;
  private onDelete: (furniture: Furniture) => void;
  private camera: THREE.PerspectiveCamera;
  private canvas: HTMLCanvasElement;
  private button: HTMLButtonElement;
  private container: HTMLElement;
  private rafId: number | null = null;

  constructor(
    camera: THREE.PerspectiveCamera,
    canvas: HTMLCanvasElement,
    options: DeleteControllerOptions
  ) {
    this.camera = camera;
    this.canvas = canvas;
    this.getSelectedFurniture = options.getSelectedFurniture;
    this.isEnabled = options.isEnabled;
    this.onDelete = options.onDelete;

    this.container = canvas.parentElement ?? document.body;
    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.className = 'delete-button';
    this.button.innerHTML = '×';
    this.button.title = 'Delete';
    this.button.style.display = 'none';
    this.container.style.position = 'relative';
    this.container.appendChild(this.button);

    this.button.addEventListener('click', () => this.onDeleteClick());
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
    const shouldShow =
      this.isEnabled() &&
      furniture !== null &&
      !this.canvas.parentElement?.classList.contains('wall-drawing-cursor');

    if (!furniture || !shouldShow) {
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
    this.button.style.top = `${y - 84}px`;
    this.button.style.transform = 'translate(-50%, 0)';
  }

  private onDeleteClick(): void {
    if (!this.isEnabled()) return;

    const furniture = this.getSelectedFurniture();
    if (!furniture) return;

    this.onDelete(furniture);
  }

  dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.button.remove();
  }
}
