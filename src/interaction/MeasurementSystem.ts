import * as THREE from 'three';
import type { Wall } from '../walls/Wall.js';

export class MeasurementSystem {
  private labels: Map<Wall, THREE.Sprite> = new Map();
  private labelsGroup: THREE.Group;
  private camera: THREE.Camera;

  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    this.camera = camera;
    this.labelsGroup = new THREE.Group();
    this.labelsGroup.name = 'measurementLabels';
    scene.add(this.labelsGroup);
  }

  private createLabelTexture(text: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const size = 256;
    canvas.width = size;
    canvas.height = 64;

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, size, 64);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, size / 2, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  addWall(wall: Wall): void {
    const mesh = wall.getMesh();
    const length = wall.getLength();
    const text = `${length.toFixed(1)} m`;

    const map = this.createLabelTexture(text);
    const material = new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthTest: false,
    });

    const sprite = new THREE.Sprite(material);
    const pos = mesh.position.clone();
    pos.y += 1.5;
    sprite.position.copy(pos);
    sprite.scale.set(1.2, 0.3, 1);

    this.labelsGroup.add(sprite);
    this.labels.set(wall, sprite);
  }

  removeWall(wall: Wall): void {
    const sprite = this.labels.get(wall);
    if (sprite) {
      this.labelsGroup.remove(sprite);
      (sprite.material as THREE.SpriteMaterial).map?.dispose();
      (sprite.material as THREE.Material).dispose();
      this.labels.delete(wall);
    }
  }

  update(): void {
    this.labelsGroup.children.forEach((sprite) => {
      if (sprite instanceof THREE.Sprite) {
        sprite.lookAt(this.camera.position);
      }
    });
  }

  setLabels(walls: Wall[]): void {
    this.clear();
    for (const wall of walls) {
      this.addWall(wall);
    }
  }

  clear(): void {
    const walls = Array.from(this.labels.keys());
    for (const wall of walls) {
      this.removeWall(wall);
    }
  }
}
