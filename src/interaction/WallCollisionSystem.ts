import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';
import type { Wall } from '../walls/Wall.js';

export class WallCollisionSystem {
  private getWalls: () => Wall[];
  private getScene: () => THREE.Scene;

  constructor(getWalls: () => Wall[], getScene: () => THREE.Scene) {
    this.getWalls = getWalls;
    this.getScene = getScene;
  }

  intersectsWalls(furniture: Furniture, x: number, y: number, z: number): boolean {
    const walls = this.getWalls();
    if (walls.length === 0) return false;

    const prevPos = furniture.getPosition();
    furniture.setPosition(x, y, z);
    this.getScene().updateMatrixWorld(true);
    const furnitureBox = furniture.getBoundingBox();

    for (const wall of walls) {
      const wallBox = new THREE.Box3().setFromObject(wall.getMesh());
      if (furnitureBox.intersectsBox(wallBox)) {
        furniture.setPosition(prevPos.x, prevPos.y, prevPos.z);
        return true;
      }
    }

    furniture.setPosition(prevPos.x, prevPos.y, prevPos.z);
    return false;
  }

  canMoveTo(furniture: Furniture, x: number, y: number, z: number): boolean {
    return !this.intersectsWalls(furniture, x, y, z);
  }
}
