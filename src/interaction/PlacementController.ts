import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';
import type { Room } from '../room/Room.js';
import type { FurnitureCollisionSystem } from './FurnitureCollisionSystem.js';
import type { CollisionSystem } from './CollisionSystem.js';
import type { WallCollisionSystem } from './WallCollisionSystem.js';
import type { FurnitureType } from '../furniture/Furniture.js';
import {
  Sofa,
  Table,
  Chair,
  Bed,
  Cabinet,
  Lamp,
  Shelf,
  Desk,
} from '../furniture/index.js';

const GRID_SIZE = 0.5;

export interface PlacementControllerOptions {
  onPlace: (furniture: Furniture) => void;
  isEnabled: () => boolean;
  collisionSystem?: CollisionSystem;
  wallCollisionSystem?: WallCollisionSystem;
}

export class PlacementController {
  private camera: THREE.PerspectiveCamera;
  private room: Room;
  private furnitureCollisionSystem: FurnitureCollisionSystem;
  private raycaster: THREE.Raycaster;
  private mouse: THREE.Vector2;
  private intersectionPoint: THREE.Vector3;

  private ghost: Furniture | null = null;
  private ghostMesh: THREE.Group | null = null;
  private activeType: FurnitureType | null = null;
  private onPlace: (furniture: Furniture) => void;
  private isEnabled: () => boolean;
  private collisionSystem: CollisionSystem | null;
  private wallCollisionSystem: WallCollisionSystem | null;

  constructor(
    camera: THREE.PerspectiveCamera,
    room: Room,
    furnitureCollisionSystem: FurnitureCollisionSystem,
    canvas: HTMLCanvasElement,
    options: PlacementControllerOptions
  ) {
    this.camera = camera;
    this.room = room;
    this.furnitureCollisionSystem = furnitureCollisionSystem;
    this.onPlace = options.onPlace;
    this.isEnabled = options.isEnabled;
    this.collisionSystem = options.collisionSystem ?? null;
    this.wallCollisionSystem = options.wallCollisionSystem ?? null;

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.intersectionPoint = new THREE.Vector3();

    canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
    canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e), { capture: true });
    canvas.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
  }

  private createFurniture(type: FurnitureType): Furniture {
    switch (type) {
      case 'sofa':
        return new Sofa();
      case 'table':
        return new Table();
      case 'chair':
        return new Chair();
      case 'bed':
        return new Bed();
      case 'cabinet':
        return new Cabinet();
      case 'lamp':
        return new Lamp();
      case 'shelf':
        return new Shelf();
      case 'desk':
        return new Desk();
      default:
        throw new Error(`Unknown furniture type: ${type}`);
    }
  }

  private snapToGrid(v: THREE.Vector3): THREE.Vector3 {
    return new THREE.Vector3(
      Math.round(v.x / GRID_SIZE) * GRID_SIZE,
      v.y,
      Math.round(v.z / GRID_SIZE) * GRID_SIZE
    );
  }

  private getFloorIntersection(_canvas: HTMLCanvasElement): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const plane = this.room.getFloorIntersectionPlane();

    if (this.raycaster.ray.intersectPlane(plane, this.intersectionPoint)) {
      return this.snapToGrid(this.intersectionPoint.clone());
    }
    return null;
  }

  activate(type: FurnitureType, scene: THREE.Scene): void {
    this.deactivate(scene);

    this.activeType = type;
    this.ghost = this.createFurniture(type);
    this.ghostMesh = this.ghost.getMesh();

    this.ghostMesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material) {
        const mat = obj.material.clone();
        mat.transparent = true;
        mat.opacity = 0.5;
        if ('depthWrite' in mat) (mat as THREE.Material).depthWrite = false;
        obj.material = mat;
      }
    });

    this.ghost.setPosition(9999, 0, 9999);
    scene.add(this.ghostMesh);
  }

  deactivate(scene: THREE.Scene): void {
    if (this.ghostMesh && scene) {
      scene.remove(this.ghostMesh);
      this.ghostMesh.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material) {
          (obj.material as THREE.Material).dispose();
        }
      });
    }
    this.ghost = null;
    this.ghostMesh = null;
    this.activeType = null;
  }

  private canPlaceAt(x: number, y: number, z: number): boolean {
    if (!this.ghost) return false;

    let pos = new THREE.Vector3(x, y, z);
    if (this.collisionSystem) {
      pos = this.collisionSystem.clampPosition(this.ghost, x, y, z);
      const eps = 0.01;
      if (
        Math.abs(pos.x - x) > eps ||
        Math.abs(pos.z - z) > eps
      ) {
        return false;
      }
    }

    if (!this.furnitureCollisionSystem.canMoveTo(this.ghost, pos.x, pos.y, pos.z)) {
      return false;
    }

    if (
      this.wallCollisionSystem &&
      this.wallCollisionSystem.intersectsWalls(this.ghost, pos.x, pos.y, pos.z)
    ) {
      return false;
    }

    return true;
  }

  private setGhostValid(valid: boolean): void {
    if (!this.ghostMesh) return;
    const color = valid ? 0x4488ff : 0xff4444;
    this.ghostMesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material && 'color' in obj.material) {
        (obj.material as THREE.MeshBasicMaterial).color.setHex(color);
      }
    });
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.isEnabled() || !this.ghost || !this.activeType) return;

    const canvas = event.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const raw = this.getFloorIntersection(canvas);
    if (raw && this.ghostMesh) {
      const pos = this.collisionSystem
        ? this.collisionSystem.clampPosition(this.ghost, raw.x, raw.y, raw.z)
        : raw;
      this.ghost.setPosition(pos.x, pos.y, pos.z);
      this.setGhostValid(this.canPlaceAt(pos.x, pos.y, pos.z));
    }
  }

  private isPointerOnFurniture(_canvas: HTMLCanvasElement): boolean {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const furnitureRoots = this.furnitureCollisionSystem
      .getFurnitureList()
      .map((f) => f.getMesh());
    const intersects = this.raycaster.intersectObjects(furnitureRoots, true);
    return intersects.length > 0;
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.ghost || !this.activeType || !this.ghostMesh) return;
    if (!this.isEnabled()) return;

    const canvas = event.target as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    if (this.isPointerOnFurniture(canvas)) return;

    const pos = this.getFloorIntersection(canvas);
    if (!pos) return;

    if (this.canPlaceAt(pos.x, pos.y, pos.z)) {
      event.preventDefault();
      event.stopPropagation();

      const furniture = this.createFurniture(this.activeType);
      furniture.setPosition(pos.x, pos.y, pos.z);
      furniture.getMesh().rotation.y = this.ghostMesh.rotation.y;
      this.onPlace(furniture);
    }
  }

  private onWheel(event: WheelEvent): void {
    if (!this.isEnabled() || !this.ghostMesh || !this.activeType) return;

    event.preventDefault();
    const delta = event.deltaY > 0 ? 1 : -1;
    this.ghostMesh.rotation.y += THREE.MathUtils.degToRad(15 * delta);
  }

  getIsActive(): boolean {
    return this.activeType !== null;
  }
}
