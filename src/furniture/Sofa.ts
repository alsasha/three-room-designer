import { Furniture } from './Furniture.js';
import { ModelLoader } from '../models/ModelLoader.js';

export class Sofa extends Furniture {
  constructor() {
    const mesh = ModelLoader.getMesh('sofa');
    mesh.name = 'Sofa';
    super('sofa', mesh);
  }
}
