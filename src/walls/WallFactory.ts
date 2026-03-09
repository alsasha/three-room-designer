import * as THREE from 'three';
import { Wall } from './Wall.js';

export const GRID_SIZE = 0.5;

export class WallFactory {
  static snapToGrid(position: THREE.Vector3): THREE.Vector3 {
    return new THREE.Vector3(
      Math.round(position.x / GRID_SIZE) * GRID_SIZE,
      position.y,
      Math.round(position.z / GRID_SIZE) * GRID_SIZE
    );
  }

  static clampToRoomBounds(
    point: THREE.Vector3,
    bounds: { width: number; depth: number }
  ): THREE.Vector3 {
    const halfW = bounds.width / 2;
    const halfD = bounds.depth / 2;
    return new THREE.Vector3(
      Math.max(-halfW, Math.min(halfW, point.x)),
      point.y,
      Math.max(-halfD, Math.min(halfD, point.z))
    );
  }

  static snapToAxis(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3 {
    const snapped = WallFactory.snapToGrid(to);
    const dx = Math.abs(snapped.x - from.x);
    const dz = Math.abs(snapped.z - from.z);
    if (dx >= dz) {
      return new THREE.Vector3(snapped.x, from.y, from.z);
    } else {
      return new THREE.Vector3(from.x, from.y, snapped.z);
    }
  }

  static createWall(p1: THREE.Vector3, p2: THREE.Vector3): Wall {
    const snapped1 = WallFactory.snapToGrid(p1);
    const snapped2 = WallFactory.snapToGrid(p2);
    return new Wall(snapped1, snapped2);
  }

  static createWallAxisSnapped(from: THREE.Vector3, to: THREE.Vector3): Wall {
    const snapped1 = WallFactory.snapToGrid(from);
    const snapped2 = WallFactory.snapToAxis(snapped1, to);
    return new Wall(snapped1, snapped2);
  }

  static clipSegmentAtWallIntersection(
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    walls: { getP1: () => THREE.Vector3; getP2: () => THREE.Vector3 }[]
  ): THREE.Vector3 {
    let bestT = 1;
    for (const wall of walls) {
      const b1 = wall.getP1();
      const b2 = wall.getP2();
      const t = WallFactory.segmentIntersectionParam(p1, p2, b1, b2);
      if (t !== null && t > 0.001 && t < bestT) {
        bestT = t;
      }
    }
    if (bestT >= 0.999) return p2.clone();
    return new THREE.Vector3(
      p1.x + bestT * (p2.x - p1.x),
      p1.y,
      p1.z + bestT * (p2.z - p1.z)
    );
  }

  private static segmentIntersectionParam(
    a1: THREE.Vector3,
    a2: THREE.Vector3,
    b1: THREE.Vector3,
    b2: THREE.Vector3
  ): number | null {
    const dax = a2.x - a1.x;
    const daz = a2.z - a1.z;
    const dbx = b2.x - b1.x;
    const dbz = b2.z - b1.z;
    const denom = dax * dbz - daz * dbx;
    if (Math.abs(denom) < 1e-8) return null;
    const t = ((b1.x - a1.x) * dbz - (b1.z - a1.z) * dbx) / denom;
    const u = ((b1.x - a1.x) * daz - (b1.z - a1.z) * dax) / denom;
    const eps = 0.01;
    if (t >= -eps && t <= 1 + eps && u >= -eps && u <= 1 + eps) {
      if (t < eps || t > 1 - eps) return null;
      if (u < eps || u > 1 - eps) return null;
      return t;
    }
    return null;
  }

  static doesSegmentOverlapWalls(
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    walls: { getP1: () => THREE.Vector3; getP2: () => THREE.Vector3 }[]
  ): boolean {
    const a1 = p1;
    const a2 = p2;
    for (const wall of walls) {
      const b1 = wall.getP1();
      const b2 = wall.getP2();
      if (WallFactory.segmentsIntersect(a1, a2, b1, b2)) return true;
    }
    return false;
  }

  private static segmentsIntersect(
    a1: THREE.Vector3,
    a2: THREE.Vector3,
    b1: THREE.Vector3,
    b2: THREE.Vector3
  ): boolean {
    const dax = a2.x - a1.x;
    const daz = a2.z - a1.z;
    const dbx = b2.x - b1.x;
    const dbz = b2.z - b1.z;
    const denom = dax * dbz - daz * dbx;
    if (Math.abs(denom) < 1e-8) return false;
    const t = ((b1.x - a1.x) * dbz - (b1.z - a1.z) * dbx) / denom;
    const u = ((b1.x - a1.x) * daz - (b1.z - a1.z) * dax) / denom;
    const eps = 0.01;
    if (t >= -eps && t <= 1 + eps && u >= -eps && u <= 1 + eps) {
      if (t < eps || t > 1 - eps) return false;
      if (u < eps || u > 1 - eps) return false;
      return true;
    }
    return false;
  }
}
