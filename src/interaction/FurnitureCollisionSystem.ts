import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';

export class FurnitureCollisionSystem {
  private getFurnitureListFn: () => Furniture[];
  private getScene: () => THREE.Scene;
  private margin: number;

  constructor(
    getFurnitureList: () => Furniture[],
    getScene: () => THREE.Scene,
    margin = 0.01
  ) {
    this.getFurnitureListFn = getFurnitureList;
    this.getScene = getScene;
    this.margin = margin;
  }

  private getBoundingBoxAt(
    furniture: Furniture,
    x: number,
    y: number,
    z: number
  ): THREE.Box3 {
    const currentBox = furniture.getBoundingBox();
    const size = new THREE.Vector3();
    currentBox.getSize(size);

    const halfX = size.x / 2 + this.margin;
    const halfZ = size.z / 2 + this.margin;

    const min = new THREE.Vector3(x - halfX, y, z - halfZ);
    const max = new THREE.Vector3(x + halfX, y + size.y + this.margin, z + halfZ);

    return new THREE.Box3(min, max);
  }

  getFurnitureList(): Furniture[] {
    return this.getFurnitureListFn();
  }

  canMoveTo(draggedFurniture: Furniture, x: number, y: number, z: number): boolean {
    this.getScene().updateMatrixWorld(true);
    const newBox = this.getBoundingBoxAt(draggedFurniture, x, y, z);
    const others = this.getFurnitureListFn();

    for (const other of others) {
      if (other === draggedFurniture) continue;

      const otherBox = other.getBoundingBox();

      if (newBox.intersectsBox(otherBox)) {
        return false;
      }
    }

    return true;
  }
}
