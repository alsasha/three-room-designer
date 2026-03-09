import * as THREE from 'three';

const WALL_HEIGHT = 2.5;
const WALL_THICKNESS = 0.1;

export class Wall {
  private mesh: THREE.Mesh;
  private _p1: THREE.Vector3;
  private _p2: THREE.Vector3;
  private _length: number;

  constructor(p1: THREE.Vector3, p2: THREE.Vector3) {
    this._p1 = p1.clone();
    this._p2 = p2.clone();
    this._length = p1.distanceTo(p2) || 0.01;
    const dx = p2.x - p1.x;
    const dz = p2.z - p1.z;

    const geometry = new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, this._length);
    const material = new THREE.MeshStandardMaterial({
      color: 0xe8e4dc,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;

    const midX = (p1.x + p2.x) / 2;
    const midZ = (p1.z + p2.z) / 2;

    this.mesh.position.set(midX, WALL_HEIGHT / 2, midZ);
    this.mesh.rotation.y = -Math.atan2(dx, dz);
    this.mesh.name = 'wall';
  }

  getMesh(): THREE.Mesh {
    return this.mesh;
  }

  getP1(): THREE.Vector3 {
    return this._p1.clone();
  }

  getP2(): THREE.Vector3 {
    return this._p2.clone();
  }

  getLength(): number {
    return this._length;
  }
}
