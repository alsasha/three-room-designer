import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';
import type { Room } from '../room/Room.js';

export class CollisionSystem {
  private room: Room;
  private margin: number;

  constructor(room: Room, margin = 0.05) {
    this.room = room;
    this.margin = margin;
  }

  clampPosition(
    furniture: Furniture,
    desiredX: number,
    desiredY: number,
    desiredZ: number
  ): THREE.Vector3 {
    const bounds = this.room.getRoomBounds();
    const halfWidth = bounds.width / 2;
    const halfDepth = bounds.depth / 2;

    const minX = -halfWidth + this.margin;
    const maxX = halfWidth - this.margin;
    const minZ = -halfDepth + this.margin;
    const maxZ = halfDepth - this.margin;

    const box = furniture.getBoundingBox();
    const size = new THREE.Vector3();
    box.getSize(size);

    const halfSizeX = size.x / 2;
    const halfSizeZ = size.z / 2;

    let clampedX = desiredX;
    let clampedZ = desiredZ;

    const boxMinX = desiredX - halfSizeX;
    const boxMaxX = desiredX + halfSizeX;
    const boxMinZ = desiredZ - halfSizeZ;
    const boxMaxZ = desiredZ + halfSizeZ;

    if (boxMinX < minX) clampedX = minX + halfSizeX;
    else if (boxMaxX > maxX) clampedX = maxX - halfSizeX;

    if (boxMinZ < minZ) clampedZ = minZ + halfSizeZ;
    else if (boxMaxZ > maxZ) clampedZ = maxZ - halfSizeZ;

    return new THREE.Vector3(clampedX, desiredY, clampedZ);
  }
}
