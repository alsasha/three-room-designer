import { Furniture } from './Furniture.js';
import { ModelLoader } from '../models/ModelLoader.js';

export class Bed extends Furniture {
  constructor() {
    const mesh = ModelLoader.getMesh('bed');
    mesh.name = 'Bed';
    super('bed', mesh);
  }
}
