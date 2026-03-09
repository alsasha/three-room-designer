import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FurnitureType } from '../furniture/Furniture.js';
import {
  createPlaceholderSofa,
  createPlaceholderChair,
  createPlaceholderTable,
  createPlaceholderBed,
  createPlaceholderLamp,
} from './placeholders.js';

const getModelPath = (name: string) => `${import.meta.env.BASE_URL}assets/${name}.glb`;

const MODEL_PATHS: Record<string, string> = {
  sofa: getModelPath('sofa'),
  chair: getModelPath('chair'),
  table: getModelPath('table'),
  bed: getModelPath('bed'),
  lamp: getModelPath('lamp'),
};

const placeholderFactories: Record<string, () => THREE.Group> = {
  sofa: createPlaceholderSofa,
  chair: createPlaceholderChair,
  table: createPlaceholderTable,
  bed: createPlaceholderBed,
  lamp: createPlaceholderLamp,
};

export class ModelLoader {
  private static cache: Map<string, THREE.Group> = new Map();
  private static loadPromise: Promise<void> | null = null;

  static async preloadAll(): Promise<void> {
    if (this.loadPromise) return this.loadPromise;

    const loader = new GLTFLoader();
    const types = Object.keys(MODEL_PATHS) as FurnitureType[];

    this.loadPromise = Promise.all(
      types.map(async (type) => {
        const path = MODEL_PATHS[type];
        try {
          const gltf = await loader.loadAsync(path);
          const model = gltf.scene;
          model.traverse((obj) => {
            obj.castShadow = true;
            obj.receiveShadow = true;
          });
          this.cache.set(type, model);
        } catch {
          this.cache.set(type, placeholderFactories[type]?.() ?? new THREE.Group());
        }
      })
    ).then(() => {});

    return this.loadPromise;
  }

  static getMesh(type: string): THREE.Group {
    const cached = this.cache.get(type);
    if (cached) {
      return this.cloneWithUniqueMaterials(cached);
    }
    const placeholder = placeholderFactories[type];
    return placeholder ? placeholder() : new THREE.Group();
  }

  private static cloneWithUniqueMaterials(group: THREE.Group): THREE.Group {
    const clone = group.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        obj.material = mats.length === 1
          ? mats[0].clone()
          : mats.map((m) => m.clone());
      }
    });
    return clone;
  }

  static isGlbType(type: FurnitureType): boolean {
    return type in MODEL_PATHS;
  }
}
