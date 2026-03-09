import { Furniture } from './Furniture.js';
import { ModelLoader } from '../models/ModelLoader.js';

export class Chair extends Furniture {
  constructor() {
    const mesh = ModelLoader.getMesh('chair');
    mesh.name = 'Chair';
    super('chair', mesh);
  }
}
