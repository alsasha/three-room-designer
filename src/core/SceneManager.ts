import * as THREE from 'three';
import { AppRenderer } from './AppRenderer.js';
import { CameraController } from './CameraController.js';
import { Room } from '../room/Room.js';
import { DragController } from '../interaction/DragController.js';
import { SelectionController } from '../interaction/SelectionController.js';
import { CollisionSystem } from '../interaction/CollisionSystem.js';
import { FurnitureCollisionSystem } from '../interaction/FurnitureCollisionSystem.js';
import {
  Furniture,
  Sofa,
  Table,
  Chair,
  Bed,
  Cabinet,
  Lamp,
  Shelf,
  Desk,
  type FurnitureType,
} from '../furniture/index.js';
import { HoverController } from '../interaction/HoverController.js';
import { RotationController } from '../interaction/RotationController.js';
import { DeleteController } from '../interaction/DeleteController.js';
import { WallDrawingController } from '../interaction/WallDrawingController.js';
import { PlacementController } from '../interaction/PlacementController.js';
import { MeasurementSystem } from '../interaction/MeasurementSystem.js';
import { WallCollisionSystem } from '../interaction/WallCollisionSystem.js';

export class SceneManager {
  private scene: THREE.Scene;
  private appRenderer: AppRenderer;
  private cameraController: CameraController;
  private room: Room;
  private selectionController: SelectionController;
  private collisionSystem: CollisionSystem;
  private furnitureCollisionSystem: FurnitureCollisionSystem;
  private dragController: DragController;
  private hoverController: HoverController;
  private wallDrawingController: WallDrawingController;
  private placementController: PlacementController;
  private measurementSystem: MeasurementSystem;
  private wallCollisionSystem: WallCollisionSystem;
  private rotationController: RotationController;
  private deleteController: DeleteController;
  private onFurniturePlaced?: () => void;

  private furnitureGroup: THREE.Group;
  private wallsGroup: THREE.Group;
  private furnitureList: Furniture[] = [];
  private animationFrameId: number | null = null;

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a2e);

    this.appRenderer = new AppRenderer(container);
    this.cameraController = new CameraController(container, this.appRenderer.getDomElement());

    this.room = new Room(this.scene);
    this.collisionSystem = new CollisionSystem(this.room);
    this.furnitureCollisionSystem = new FurnitureCollisionSystem(
      () => this.furnitureList,
      () => this.scene
    );

    const canvas = this.appRenderer.getDomElement();

    this.wallsGroup = new THREE.Group();
    this.wallsGroup.name = 'customWalls';
    this.scene.add(this.wallsGroup);

    this.measurementSystem = new MeasurementSystem(
      this.scene,
      this.cameraController.getCamera()
    );

    this.wallDrawingController = new WallDrawingController(
      this.cameraController.getCamera(),
      this.room,
      canvas,
      this.wallsGroup,
      {
        onModeChange: () => {},
        onWallsChange: (walls) => this.measurementSystem.setLabels(walls),
      }
    );

    this.wallCollisionSystem = new WallCollisionSystem(
      () => this.wallDrawingController.getWalls(),
      () => this.scene
    );

    this.placementController = new PlacementController(
      this.cameraController.getCamera(),
      this.room,
      this.furnitureCollisionSystem,
      canvas,
      {
        onPlace: (furniture) => this.handlePlacedFurniture(furniture),
        isEnabled: () =>
          !this.wallDrawingController.getIsDrawing() &&
          this.placementController.getIsActive(),
        collisionSystem: this.collisionSystem,
        wallCollisionSystem: this.wallCollisionSystem,
      }
    );

    const isFurnitureInteractionEnabled = () => !this.wallDrawingController.getIsDrawing();

    this.selectionController = new SelectionController(
      this.cameraController.getCamera(),
      canvas,
      { isEnabled: isFurnitureInteractionEnabled }
    );

    this.dragController = new DragController(
      this.cameraController.getCamera(),
      this.room,
      this.collisionSystem,
      this.furnitureCollisionSystem,
      canvas,
      {
        onDragStart: () => this.cameraController.getControls().enabled = false,
        onDragEnd: () => this.cameraController.getControls().enabled = true,
        onBlocked: (f) => {
          f.setBlockedFlash(() => {
            if (this.selectionController.getSelected() === f) {
              f.setHighlighted(true);
            }
          });
        },
        isEnabled: isFurnitureInteractionEnabled,
        wallCollisionSystem: this.wallCollisionSystem,
      }
    );

    this.hoverController = new HoverController(
      this.cameraController.getCamera(),
      canvas,
      {
        getSelectedFurniture: () => this.selectionController.getSelected(),
        isEnabled: isFurnitureInteractionEnabled,
      }
    );

    this.rotationController = new RotationController(
      this.cameraController.getCamera(),
      canvas,
      {
        getSelectedFurniture: () => this.selectionController.getSelected(),
        isEnabled: isFurnitureInteractionEnabled,
        furnitureCollisionSystem: this.furnitureCollisionSystem,
        collisionSystem: this.collisionSystem,
        wallCollisionSystem: this.wallCollisionSystem,
      }
    );

    this.deleteController = new DeleteController(
      this.cameraController.getCamera(),
      canvas,
      {
        getSelectedFurniture: () => this.selectionController.getSelected(),
        isEnabled: isFurnitureInteractionEnabled,
        onDelete: (f) => this.removeFurniture(f),
      }
    );

    this.furnitureGroup = new THREE.Group();
    this.scene.add(this.furnitureGroup);

    this.startRenderLoop();
  }

  getWallDrawingController(): WallDrawingController {
    return this.wallDrawingController;
  }

  addFurniture(type: FurnitureType): Furniture {
    let furniture: Furniture;

    switch (type) {
      case 'sofa':
        furniture = new Sofa();
        break;
      case 'table':
        furniture = new Table();
        break;
      case 'chair':
        furniture = new Chair();
        break;
      case 'bed':
        furniture = new Bed();
        break;
      case 'cabinet':
        furniture = new Cabinet();
        break;
      case 'lamp':
        furniture = new Lamp();
        break;
      case 'shelf':
        furniture = new Shelf();
        break;
      case 'desk':
        furniture = new Desk();
        break;
      default:
        throw new Error(`Unknown furniture type: ${type}`);
    }

    const bounds = this.room.getRoomBounds();
    const margin = 0.5;
    let x: number;
    let z: number;
    let attempts = 0;
    do {
      x = (Math.random() - 0.5) * (bounds.width - margin * 2);
      z = (Math.random() - 0.5) * (bounds.depth - margin * 2);
      furniture.setPosition(x, 0, z);
      attempts++;
    } while (
      attempts < 20 &&
      !this.furnitureCollisionSystem.canMoveTo(furniture, x, 0, z)
    );

    this.furnitureGroup.add(furniture.getMesh());
    this.furnitureList.push(furniture);
    this.selectionController.registerFurniture(furniture);
    this.dragController.registerFurniture(furniture);
    this.hoverController.registerFurniture(furniture);

    return furniture;
  }

  removeFurniture(furniture: Furniture): void {
    this.furnitureGroup.remove(furniture.getMesh());
    const idx = this.furnitureList.indexOf(furniture);
    if (idx >= 0) this.furnitureList.splice(idx, 1);
    this.selectionController.unregisterFurniture(furniture);
    this.dragController.unregisterFurniture(furniture);
    this.hoverController.unregisterFurniture(furniture);
    this.selectionController.clearSelection();
  }

  private handlePlacedFurniture(furniture: Furniture): void {
    this.furnitureGroup.add(furniture.getMesh());
    this.furnitureList.push(furniture);
    this.selectionController.registerFurniture(furniture);
    this.dragController.registerFurniture(furniture);
    this.hoverController.registerFurniture(furniture);
    this.selectionController.selectFurniture(furniture);
    this.onFurniturePlaced?.();
  }

  private startRenderLoop(): void {
    const loop = (): void => {
      this.animationFrameId = requestAnimationFrame(loop);
      this.cameraController.update();
      this.measurementSystem.update();
      this.appRenderer.render(this.scene, this.cameraController.getCamera());
    };
    loop();
  }

  activatePlacement(type: FurnitureType): void {
    this.placementController.activate(type, this.scene);
  }

  deactivatePlacement(): void {
    this.placementController.deactivate(this.scene);
  }

  getPlacementController(): PlacementController {
    return this.placementController;
  }

  setFurniturePlacedCallback(cb: () => void): void {
    this.onFurniturePlaced = cb;
  }

  dispose(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.rotationController.dispose();
    this.deleteController.dispose();
    this.dragController.dispose();
    this.selectionController.dispose();
    this.hoverController.dispose();
    this.cameraController.dispose();
    this.appRenderer.dispose();
  }
}
