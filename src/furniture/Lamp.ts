import { Furniture } from './Furniture.js';
import { ModelLoader } from '../models/ModelLoader.js';

export class Lamp extends Furniture {
  constructor() {
    const mesh = ModelLoader.getMesh('lamp');
    mesh.name = 'Lamp';
    super('lamp', mesh);
  }
}
