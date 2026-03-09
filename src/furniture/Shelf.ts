import * as THREE from 'three';
import { Furniture } from './Furniture.js';

const WIDTH = 1.0;
const HEIGHT = 1.2;
const DEPTH = 0.35;
const SHELF_COUNT = 4;

export class Shelf extends Furniture {
  constructor() {
    super('shelf');

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.7,
      metalness: 0.1,
    });

    const shelfThickness = 0.04;
    const shelfSpacing = HEIGHT / (SHELF_COUNT + 1);

    for (let i = 1; i <= SHELF_COUNT; i++) {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(WIDTH - 0.02, shelfThickness, DEPTH - 0.02),
        woodMat
      );
      shelf.position.set(0, shelfSpacing * i - shelfThickness / 2, 0);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      this.mesh.add(shelf);
    }

    const sideMat = new THREE.MeshStandardMaterial({
      color: 0x4a3528,
      roughness: 0.65,
      metalness: 0.1,
    });
    const leftSide = new THREE.Mesh(
      new THREE.BoxGeometry(shelfThickness, HEIGHT, DEPTH),
      sideMat
    );
    leftSide.position.set(-WIDTH / 2 + shelfThickness / 2, HEIGHT / 2, 0);
    leftSide.castShadow = true;
    leftSide.receiveShadow = true;
    this.mesh.add(leftSide);

    const rightSide = new THREE.Mesh(
      new THREE.BoxGeometry(shelfThickness, HEIGHT, DEPTH),
      sideMat
    );
    rightSide.position.set(WIDTH / 2 - shelfThickness / 2, HEIGHT / 2, 0);
    rightSide.castShadow = true;
    rightSide.receiveShadow = true;
    this.mesh.add(rightSide);

    this.mesh.name = 'Shelf';
  }
}
