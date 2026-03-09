import * as THREE from 'three';

export type FurnitureType =
  | 'sofa'
  | 'table'
  | 'chair'
  | 'bed'
  | 'cabinet'
  | 'lamp'
  | 'shelf'
  | 'desk';

const HIGHLIGHT_EMISSIVE = 0x4488ff;
const HIGHLIGHT_EMISSIVE_INTENSITY = 0.3;
const HOVER_EMISSIVE = 0x6688aa;
const HOVER_EMISSIVE_INTENSITY = 0.12;
const BLOCKED_EMISSIVE = 0xff4444;
const BLOCKED_EMISSIVE_INTENSITY = 0.4;

let furnitureIdCounter = 0;

export abstract class Furniture {
  protected mesh: THREE.Group;
  protected readonly type: FurnitureType;
  readonly id: number;
  private originalColors: Map<THREE.MeshStandardMaterial, number> = new Map();

  constructor(type: FurnitureType, mesh?: THREE.Group) {
    this.type = type;
    this.id = ++furnitureIdCounter;
    this.mesh = mesh ?? new THREE.Group();
    this.mesh.userData = { isFurniture: true, furnitureType: type, furnitureId: this.id };
  }

  getMesh(): THREE.Group {
    return this.mesh;
  }

  getType(): FurnitureType {
    return this.type;
  }

  setPosition(x: number, y: number, z: number): void {
    this.mesh.position.set(x, y, z);
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position.clone();
  }

  getBoundingBox(): THREE.Box3 {
    const box = new THREE.Box3().setFromObject(this.mesh);
    return box;
  }

  setHovered(hovered: boolean): void {
    this.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        const mat = obj.material;
        if (hovered) {
          mat.emissive.setHex(HOVER_EMISSIVE);
          mat.emissiveIntensity = HOVER_EMISSIVE_INTENSITY;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }
    });
  }

  setBlockedFlash(onRestore?: () => void): void {
    this.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        const mat = obj.material;
        mat.emissive.setHex(BLOCKED_EMISSIVE);
        mat.emissiveIntensity = BLOCKED_EMISSIVE_INTENSITY;
      }
    });
    setTimeout(() => {
      onRestore?.();
    }, 150);
  }

  setHighlighted(highlighted: boolean): void {
    this.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        const mat = obj.material;
        if (highlighted) {
          this.originalColors.set(mat, mat.color.getHex());
          mat.emissive.setHex(HIGHLIGHT_EMISSIVE);
          mat.emissiveIntensity = HIGHLIGHT_EMISSIVE_INTENSITY;
        } else {
          const orig = this.originalColors.get(mat);
          if (orig !== undefined) {
            mat.color.setHex(orig);
            this.originalColors.delete(mat);
          }
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }
    });
  }
}
