import * as THREE from 'three';
import { Furniture } from './Furniture.js';

const WIDTH = 0.8;
const HEIGHT = 1.6;
const DEPTH = 0.5;

export class Cabinet extends Furniture {
  constructor() {
    super('cabinet');

    const mat = new THREE.MeshStandardMaterial({
      color: 0x3d2c1e,
      roughness: 0.6,
      metalness: 0.1,
    });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH),
      mat
    );
    body.position.set(0, HEIGHT / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.mesh.add(body);

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x2a1f15,
      roughness: 0.5,
      metalness: 0.15,
    });
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(WIDTH - 0.1, HEIGHT - 0.2, 0.04),
      doorMat
    );
    door.position.set(0, HEIGHT / 2, DEPTH / 2 + 0.02);
    door.castShadow = true;
    door.receiveShadow = true;
    this.mesh.add(door);

    this.mesh.name = 'Cabinet';
  }
}
