import * as THREE from 'three';
import type { Furniture } from '../furniture/Furniture.js';
import type { Room } from '../room/Room.js';
import type { CollisionSystem } from './CollisionSystem.js';
import type { FurnitureCollisionSystem } from './FurnitureCollisionSystem.js';
import type { WallCollisionSystem } from './WallCollisionSystem.js';

export interface DragControllerOptions {
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onBlocked?: (furniture: Furniture) => void;
  isEnabled?: () => boolean;
  wallCollisionSystem?: WallCollisionSystem;
}

export class DragController {
  private raycaster: THREE.Raycaster;
  private mouse: THREE.Vector2;
  private camera: THREE.PerspectiveCamera;
  private room: Room;
  private collisionSystem: CollisionSystem;
  private furnitureCollisionSystem: FurnitureCollisionSystem;
  private wallCollisionSystem: WallCollisionSystem | null;
  private intersectionPoint: THREE.Vector3;

  private onDragStart?: () => void;
  private onDragEnd?: () => void;
  private onBlocked?: (furniture: Furniture) => void;
  private isEnabled: () => boolean;

  private draggedFurniture: Furniture | null = null;
  private dragOffset: THREE.Vector2 = new THREE.Vector2();
  private furnitureMap: Map<THREE.Object3D, Furniture> = new Map();
  private canvas: HTMLCanvasElement;
  private pointerId: number | null = null;
  private boundPointerUp = (e: PointerEvent) => this.onPointerUp(e);

  constructor(
    camera: THREE.PerspectiveCamera,
    room: Room,
    collisionSystem: CollisionSystem,
    furnitureCollisionSystem: FurnitureCollisionSystem,
    canvas: HTMLCanvasElement,
    options: DragControllerOptions
  ) {
    this.camera = camera;
    this.room = room;
    this.collisionSystem = collisionSystem;
    this.furnitureCollisionSystem = furnitureCollisionSystem;
    this.wallCollisionSystem = options.wallCollisionSystem ?? null;
    this.canvas = canvas;
    this.onDragStart = options.onDragStart;
    this.onDragEnd = options.onDragEnd;
    this.onBlocked = options.onBlocked;
    this.isEnabled = options.isEnabled ?? (() => true);

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.intersectionPoint = new THREE.Vector3();

    this.bindEvents();
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e), { capture: true });
    this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e), { capture: true });
    this.canvas.addEventListener('pointerup', (e) => this.onPointerUp(e), { capture: true });
    this.canvas.addEventListener('pointerleave', (e) => this.onPointerUp(e), { capture: true });
    window.addEventListener('pointerup', this.boundPointerUp);
  }

  private getMouseNDC(event: PointerEvent, canvas: HTMLCanvasElement): void {
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickFurniture(): Furniture | null {
    this.raycaster.setFromCamera(this.mouse, this.camera);

    const furnitureRoots = Array.from(this.furnitureMap.keys());
    const intersects = this.raycaster.intersectObjects(furnitureRoots, true);

    if (intersects.length === 0) return null;

    const hit = intersects[0];
    let obj: THREE.Object3D | null = hit.object;

    while (obj) {
      const furniture = this.furnitureMap.get(obj);
      if (furniture) return furniture;
      obj = obj.parent;
    }
    return null;
  }

  private getFloorIntersection(): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const ray = this.raycaster.ray;
    const plane = this.room.getFloorIntersectionPlane();

    if (ray.intersectPlane(plane, this.intersectionPoint)) {
      return this.intersectionPoint.clone();
    }
    return null;
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.isEnabled()) return;

    this.getMouseNDC(event, this.canvas);

    const furniture = this.pickFurniture();

    if (furniture) {
      const floorPos = this.getFloorIntersection();
      if (floorPos) {
        this.onDragStart?.();
        event.preventDefault();
        event.stopPropagation();

        this.draggedFurniture = furniture;
        this.pointerId = event.pointerId;
        this.canvas.setPointerCapture(event.pointerId);

        const mesh = furniture.getMesh();
        this.dragOffset.x = mesh.position.x - floorPos.x;
        this.dragOffset.y = mesh.position.z - floorPos.z;
      }
    }
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.draggedFurniture) return;
    if (this.pointerId !== null && event.pointerId !== this.pointerId) return;
    event.preventDefault();
    event.stopPropagation();

    this.getMouseNDC(event, this.canvas);

    const floorPos = this.getFloorIntersection();
    if (!floorPos) return;

    const targetX = floorPos.x + this.dragOffset.x;
    const targetZ = floorPos.z + this.dragOffset.y;

    const clamped = this.collisionSystem.clampPosition(
      this.draggedFurniture,
      targetX,
      0,
      targetZ
    );

    const canMoveFurniture = this.furnitureCollisionSystem.canMoveTo(
      this.draggedFurniture,
      clamped.x,
      clamped.y,
      clamped.z
    );
    const canMoveWalls =
      !this.wallCollisionSystem ||
      this.wallCollisionSystem.canMoveTo(
        this.draggedFurniture,
        clamped.x,
        clamped.y,
        clamped.z
      );

    if (canMoveFurniture && canMoveWalls) {
      this.draggedFurniture.setPosition(clamped.x, clamped.y, clamped.z);
    } else if (!canMoveWalls || !canMoveFurniture) {
      this.onBlocked?.(this.draggedFurniture);
    }
  }

  private onPointerUp(event: PointerEvent): void {
    if (!this.draggedFurniture) return;
    if (this.pointerId !== null && event.pointerId !== this.pointerId) return;

    if (this.pointerId !== null) {
      try {
        this.canvas.releasePointerCapture(this.pointerId);
      } catch {
      }
      this.pointerId = null;
    }

    this.onDragEnd?.();
    this.draggedFurniture = null;
  }

  registerFurniture(furniture: Furniture): void {
    this.furnitureMap.set(furniture.getMesh(), furniture);
  }

  unregisterFurniture(furniture: Furniture): void {
    this.furnitureMap.delete(furniture.getMesh());
  }

  dispose(): void {
    this.draggedFurniture = null;
    this.pointerId = null;
    this.furnitureMap.clear();
    window.removeEventListener('pointerup', this.boundPointerUp);
  }
}
