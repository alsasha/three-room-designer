import * as THREE from 'three';
import type { Room } from '../room/Room.js';
import { WallFactory } from '../walls/WallFactory.js';
import { Wall } from '../walls/Wall.js';

export interface WallDrawingControllerOptions {
  onModeChange?: (isDrawing: boolean) => void;
  onWallsChange?: (walls: Wall[]) => void;
}

export class WallDrawingController {
  private raycaster: THREE.Raycaster;
  private mouse: THREE.Vector2;
  private camera: THREE.PerspectiveCamera;
  private room: Room;
  private intersectionPoint: THREE.Vector3;

  private isDrawing = false;
  private points: THREE.Vector3[] = [];
  private walls: Wall[] = [];
  private wallsGroup: THREE.Group;
  private canvas: HTMLCanvasElement;
  private previewWall: THREE.Mesh | null = null;
  private onModeChange?: (isDrawing: boolean) => void;
  private onWallsChange?: (walls: Wall[]) => void;

  constructor(
    camera: THREE.PerspectiveCamera,
    room: Room,
    canvas: HTMLCanvasElement,
    wallsGroup: THREE.Group,
    options: WallDrawingControllerOptions = {}
  ) {
    this.camera = camera;
    this.room = room;
    this.wallsGroup = wallsGroup;
    this.canvas = canvas;
    this.onModeChange = options.onModeChange;
    this.onWallsChange = options.onWallsChange;

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.intersectionPoint = new THREE.Vector3();

    canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e), { capture: true });
    canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
    canvas.addEventListener('dblclick', (e) => this.onDoubleClick(e as Event), { capture: true });
  }

  private getMouseNDC(event: PointerEvent, canvas: HTMLCanvasElement): void {
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private getFloorIntersection(_canvas: HTMLCanvasElement): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const plane = this.room.getFloorIntersectionPlane();

    if (this.raycaster.ray.intersectPlane(plane, this.intersectionPoint)) {
      return this.intersectionPoint.clone();
    }
    return null;
  }

  private getPreviewEndPoint(canvas: HTMLCanvasElement): THREE.Vector3 | null {
    const raw = this.getFloorIntersection(canvas);
    if (!raw || this.points.length === 0) return null;

    const from = this.points[this.points.length - 1];
    const snapped = WallFactory.snapToAxis(from, raw);
    const clamped = WallFactory.clampToRoomBounds(snapped, this.getBounds());
    return WallFactory.clipSegmentAtWallIntersection(from, clamped, this.walls);
  }

  private readonly PREVIEW_HEIGHT = 2.5;
  private readonly PREVIEW_THICKNESS = 0.1;

  private updatePreviewWall(canvas: HTMLCanvasElement): void {
    const end = this.getPreviewEndPoint(canvas);
    if (!end || !this.previewWall) return;

    const from = this.points[this.points.length - 1];
    const len = from.distanceTo(end) || 0.01;
    const geometry = this.previewWall.geometry as THREE.BoxGeometry;
    geometry.dispose();
    this.previewWall.geometry = new THREE.BoxGeometry(
      this.PREVIEW_THICKNESS,
      this.PREVIEW_HEIGHT,
      len
    );
    const dx = end.x - from.x;
    const dz = end.z - from.z;
    const midX = (from.x + end.x) / 2;
    const midZ = (from.z + end.z) / 2;
    this.previewWall.position.set(midX, this.PREVIEW_HEIGHT / 2, midZ);
    this.previewWall.rotation.y = -Math.atan2(dx, dz);
  }

  private createPreviewWall(): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(
      this.PREVIEW_THICKNESS,
      this.PREVIEW_HEIGHT,
      0.01
    );
    const material = new THREE.MeshBasicMaterial({
      color: 0x4488ff,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    return new THREE.Mesh(geometry, material);
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.isDrawing || this.points.length === 0) return;

    const canvas = event.target as HTMLCanvasElement;
    this.getMouseNDC(event, canvas);
    this.updatePreviewWall(canvas);
  }

  private getBounds(): { width: number; depth: number } {
    return this.room.getRoomBounds();
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.isDrawing) return;

    const canvas = event.target as HTMLCanvasElement;
    this.getMouseNDC(event, canvas);

    const raw = this.getFloorIntersection(canvas);
    if (!raw) return;

    event.preventDefault();
    event.stopPropagation();

    const bounds = this.getBounds();
    const clampedRaw = WallFactory.clampToRoomBounds(raw, bounds);
    const point =
      this.points.length === 0
        ? WallFactory.snapToGrid(clampedRaw)
        : WallFactory.snapToAxis(this.points[this.points.length - 1], clampedRaw);

    const clampedPoint = WallFactory.clampToRoomBounds(point, bounds);

    if (this.points.length > 0) {
      const prev = this.points[this.points.length - 1];
      const clippedEnd = WallFactory.clipSegmentAtWallIntersection(
        prev,
        clampedPoint,
        this.walls
      );
      const finalEnd = WallFactory.snapToGrid(clippedEnd);
      if (prev.distanceTo(finalEnd) < 0.1) return;

      const wall = WallFactory.createWallAxisSnapped(prev, finalEnd);
      this.walls.push(wall);
      this.wallsGroup.add(wall.getMesh());
      this.onWallsChange?.(this.walls);
      this.stopDrawing();
      return;
    }

    this.points.push(clampedPoint);

    if (!this.previewWall) {
      this.previewWall = this.createPreviewWall();
      this.wallsGroup.add(this.previewWall);
    }
  }

  private onDoubleClick(e: Event): void {
    if (!this.isDrawing) return;
    e.preventDefault();
    e.stopPropagation();
    this.stopDrawing();
  }

  startDrawing(): void {
    this.isDrawing = true;
    this.canvas.parentElement?.classList.add('wall-drawing-cursor');
    this.points = [];
    this.onModeChange?.(true);
  }

  stopDrawing(): void {
    this.isDrawing = false;
    this.canvas.parentElement?.classList.remove('wall-drawing-cursor');
    this.points = [];

    if (this.previewWall) {
      this.wallsGroup.remove(this.previewWall);
      this.previewWall.geometry.dispose();
      (this.previewWall.material as THREE.Material).dispose();
      this.previewWall = null;
    }

    this.onModeChange?.(false);
  }

  getIsDrawing(): boolean {
    return this.isDrawing;
  }

  getWalls(): Wall[] {
    return [...this.walls];
  }
}
