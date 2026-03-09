import type { FurnitureType } from '../furniture/Furniture.js';

export interface CatalogItem {
  id: FurnitureType;
  label: string;
  icon: string;
}

export const CATALOG_ITEMS: CatalogItem[] = [
  { id: 'sofa', label: 'Sofa', icon: '🛋️' },
  { id: 'chair', label: 'Chair', icon: '🪑' },
  { id: 'table', label: 'Table', icon: '🪵' },
  { id: 'bed', label: 'Bed', icon: '🛏️' },
  { id: 'cabinet', label: 'Cabinet', icon: '🗄️' },
  { id: 'lamp', label: 'Lamp', icon: '🪔' },
  { id: 'shelf', label: 'Shelf', icon: '📚' },
  { id: 'desk', label: 'Desk', icon: '🖥️' },
];

export class FurnitureCatalog {
  private container: HTMLElement;
  private onSelect: (type: FurnitureType | null) => void;
  private selectedType: FurnitureType | null = null;

  constructor(containerId: string, onSelect: (type: FurnitureType | null) => void) {
    const el = document.getElementById(containerId);
    if (!el) throw new Error(`Furniture catalog container #${containerId} not found`);
    this.container = el;
    this.onSelect = onSelect;

    this.render();
  }

  private render(): void {
    this.container.innerHTML = '';

    const title = document.createElement('h2');
    title.textContent = 'Catalog';
    title.className = 'catalog-title';
    this.container.appendChild(title);

    const grid = document.createElement('div');
    grid.className = 'catalog-grid';

    for (const item of CATALOG_ITEMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'catalog-item';
      btn.innerHTML = `<span class="catalog-icon">${item.icon}</span><span class="catalog-label">${item.label}</span>`;
      btn.addEventListener('click', () => {
        this.selectItem(item.id);
      });
      grid.appendChild(btn);
    }

    this.container.appendChild(grid);
  }

  private selectItem(type: FurnitureType): void {
    this.selectedType = this.selectedType === type ? null : type;
    this.updateActiveState();
    this.onSelect(this.selectedType);
  }

  private updateActiveState(): void {
    const buttons = this.container.querySelectorAll('.catalog-item');
    buttons.forEach((btn, i) => {
      const type = CATALOG_ITEMS[i]?.id;
      btn.classList.toggle('active', type === this.selectedType);
    });
  }

  clearSelection(): void {
    this.selectedType = null;
    this.updateActiveState();
  }

  getSelectedType(): FurnitureType | null {
    return this.selectedType;
  }
}
