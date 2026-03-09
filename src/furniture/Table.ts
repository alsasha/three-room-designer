import { Furniture } from './Furniture.js';
import { ModelLoader } from '../models/ModelLoader.js';

export class Table extends Furniture {
  constructor() {
    const mesh = ModelLoader.getMesh('table');
    mesh.name = 'Table';
    super('table', mesh);
  }
}
