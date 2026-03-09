import './style.css';
import { ModelLoader } from './models/ModelLoader.js';
import { SceneManager } from './core/SceneManager.js';
import { FurnitureCatalog } from './catalog/FurnitureCatalog.js';
import type { FurnitureType } from './furniture/Furniture.js';

async function init(): Promise<void> {
  await ModelLoader.preloadAll();

  const container = document.getElementById('canvas-container');
  if (!container) {
    throw new Error('Canvas container not found');
  }

  const sceneManager = new SceneManager(container);
let catalog: InstanceType<typeof FurnitureCatalog>;

sceneManager.setFurniturePlacedCallback(() => {
  catalog?.clearSelection();
  sceneManager.deactivatePlacement();
});

catalog = new FurnitureCatalog(
  'furniture-catalog',
  (type: FurnitureType | null) => {
    if (type) {
      sceneManager.activatePlacement(type);
    } else {
      sceneManager.deactivatePlacement();
    }
  }
);

document.getElementById('btn-draw-walls')?.addEventListener('click', () => {
  catalog.clearSelection();
  sceneManager.deactivatePlacement();
  sceneManager.getWallDrawingController().startDrawing();
});
}

init().catch(console.error);
