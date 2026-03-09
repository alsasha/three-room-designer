import * as THREE from 'three';
import { Furniture } from './Furniture.js';

const WIDTH = 1.4;
const TABLETOP_HEIGHT = 0.03;
const LEG_HEIGHT = 0.72;
const DEPTH = 0.7;
const LEG_THICKNESS = 0.045;

export class Desk extends Furniture {
  constructor() {
    super('desk');

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x4a3728,
      roughness: 0.6,
      metalness: 0.15,
    });

    const top = new THREE.Mesh(
      new THREE.BoxGeometry(WIDTH, TABLETOP_HEIGHT, DEPTH),
      woodMat
    );
    top.position.set(0, LEG_HEIGHT + TABLETOP_HEIGHT / 2, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    this.mesh.add(top);

    const legGeo = new THREE.BoxGeometry(LEG_THICKNESS, LEG_HEIGHT, LEG_THICKNESS);
    const halfW = WIDTH / 2 - LEG_THICKNESS / 2;
    const halfD = DEPTH / 2 - LEG_THICKNESS / 2;

    const positions: [number, number, number][] = [
      [-halfW, LEG_HEIGHT / 2, -halfD],
      [halfW, LEG_HEIGHT / 2, -halfD],
      [-halfW, LEG_HEIGHT / 2, halfD],
      [halfW, LEG_HEIGHT / 2, halfD],
    ];

    for (const pos of positions) {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(...pos);
      leg.castShadow = true;
      leg.receiveShadow = true;
      this.mesh.add(leg);
    }

    this.mesh.name = 'Desk';
  }
}
