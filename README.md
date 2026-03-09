# 3D Room Designer

A Three.js web application that lets users visualize a 3D room and place furniture objects with drag-and-drop interaction. Built as a portfolio demo showcasing clean architecture, OOP design, and 3D graphics fundamentals.

## Project Description

The **3D Room Designer** is an interactive web app where users can:

- View a simple 3D room (floor and four walls)
- Add furniture from a catalog (sofa, chair, table, bed, cabinet, lamp, shelf, desk) with ghost placement
- Draw custom walls in CAD-style (orthogonal, with preview)
- See wall length measurements above each wall
- Click to select furniture (highlight), then click and drag to move it
- Orbit the camera around the scene for different viewpoints

The project demonstrates:

- **Clean OOP architecture** with separated concerns (SceneManager, SelectionController, DragController, CollisionSystem)
- **Raycasting** for picking furniture and projecting drag positions onto the floor plane
- **Performance-aware rendering** with `requestAnimationFrame`, resize handling, and basic optimization
- **Extensible design** — easy to add new furniture types or room features

## Tech Stack

| Technology | Purpose |
|------------|---------|
| **Three.js** | 3D rendering, scene, camera, lights, raycasting |
| **TypeScript** | Type safety and maintainability |
| **Vite** | Fast build tool and dev server |
| **ES6 Modules** | Modular, tree-shakeable code structure |

## How to Run

### Prerequisites

- Node.js 18+
- npm

### Installation & Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

The built files are in the `dist` directory.

## Project Structure

```
src/
├── models/
│   ├── ModelLoader.ts       # GLB loading, caching, placeholders
│   └── placeholders.ts      # Procedural fallback geometry
├── core/
│   ├── AppRenderer.ts      # WebGL renderer, resize handling
│   ├── CameraController.ts # Perspective camera + OrbitControls
│   └── SceneManager.ts     # Main orchestrator
├── room/
│   └── Room.ts             # Floor, walls, lighting
├── furniture/
│   ├── Furniture.ts        # Base class for furniture
│   ├── Sofa.ts, Table.ts, Chair.ts
│   ├── Bed.ts, Cabinet.ts, Lamp.ts, Shelf.ts, Desk.ts
│   └── index.ts
├── catalog/
│   └── FurnitureCatalog.ts # Sidebar catalog UI (8 items)
├── interaction/
│   ├── SelectionController.ts      # Raycasting selection, highlight
│   ├── HoverController.ts          # Hover highlighting
│   ├── DragController.ts           # Drag furniture on floor
│   ├── PlacementController.ts      # Ghost preview, placement from catalog
│   ├── RotationController.ts       # Rotate button (conditional), mouse-wheel
│   ├── DeleteController.ts         # Delete furniture button
│   ├── WallDrawingController.ts    # Single-wall drawing with preview
│   ├── MeasurementSystem.ts        # Wall length labels (billboard sprites)
│   ├── CollisionSystem.ts          # Room perimeter bounds
│   ├── WallCollisionSystem.ts      # Custom wall collision (placement, drag, rotation)
│   └── FurnitureCollisionSystem.ts # Furniture-furniture overlap prevention
├── walls/
│   ├── Wall.ts                     # Wall segment
│   └── WallFactory.ts              # Axis snapping, grid snapping, wall overlap check
├── main.ts                 # Entry point
└── style.css               # UI styles
```

## Screenshots

1. **Default view** — Room with ambient and directional lighting, perspective camera looking down into the space.
2. **Catalog sidebar** — Left panel with 8 furniture items; select one to enter placement mode with ghost preview.
3. **Furniture placement** — Ghost follows cursor; scroll to rotate, click to place; click and drag to move placed furniture.

## 3D Interaction Explained

### Raycasting

Raycasting casts a ray from the camera through the mouse cursor into 3D space:

- **Picking furniture**: The ray intersects furniture meshes. The first hit is the selected object.
- **Floor projection**: The ray is intersected with an infinite plane at floor height (Y = 0). The intersection point gives the 3D position where the furniture should be placed during drag.

### Coordinate System

- **Y-up**: The room floor lies in the XZ plane; Y is up.
- **Room center**: The room is centered at (0, 0, 0). Walls extend along ±X and ±Z.
- **Normalized Device Coordinates**: Mouse position is converted to NDC (-1 to 1) for `raycaster.setFromCamera()`.

### OrbitControls

- **Damping**: Smooth camera movement using `requestAnimationFrame` and damping factor.
- **Constraints**: `maxPolarAngle` prevents the camera from going below the floor.
- **Pan and zoom**: Supported for exploring the room from different angles.

## Interaction System

The prototype behaves like a small 3D interior editor with raycasting selection, a two-step drag system, and layered collision handling.

### Raycasting

A ray is cast from the camera through the normalized mouse position (NDC: -1 to 1) into 3D space using `Raycaster.setFromCamera()`. The raycaster is used for two purposes:

1. **Picking furniture** — The ray is intersected with all furniture meshes. The first hit determines which object was clicked. `SelectionController` uses this to select and deselect objects.
2. **Floor projection** — During drag, the ray is intersected with an infinite horizontal plane at floor level (Y = 0). The intersection point gives the 3D world position for the cursor on the floor, which drives the furniture position.

### Dragging

`DragController` handles drag-to-move:

- **Two-step flow**: Click to select (via `SelectionController`), then click and drag the selected object to move it.
- **OrbitControls disabled during drag** — Camera does not rotate while dragging; it rotates only when dragging empty space.
- **Floor constraint**: Movement is constrained to the XZ floor plane (Y = 0). The furniture stays on the ground.
- **Drag offset**: When the user clicks on furniture, an offset is stored between the click point on the floor and the furniture’s center. During drag, the furniture position is `floorIntersection + offset`, so it does not jump.
- **Pointer capture** — During drag, pointer events are captured so OrbitControls do not receive them.

### Collision Detection

**Furniture cannot intersect walls at any time**, including during placement, movement, or rotation.

- **CollisionSystem** — Prevents furniture from crossing the room perimeter (keeps bounding box within room bounds).

- **Room bounds**: Defined from `Room.getRoomBounds()` (e.g. minX = -5, maxX = 5, minZ = -5, maxZ = 5).
- **THREE.Box3**: Each furniture exposes `getBoundingBox()` returning its axis-aligned bounding box in world space. The box size is used to check if movement would cross a wall.
- **Clamping**: When the desired position would place the bounding box outside the room, the position is clamped so the furniture remains inside.
- **WallCollisionSystem** — Prevents furniture from intersecting custom internal walls. Checks all walls in `wallsGroup` during placement, drag, and rotation. Objects stop at the collision boundary; a brief red flash indicates blocked moves.

### Collision detection between furniture objects

`FurnitureCollisionSystem` prevents furniture from overlapping:

- **Proposed position** — Before applying a move, a temporary Box3 is computed for the dragged object at the target position.
- **Intersection test** — `Box3.intersectsBox()` checks against all other furniture bounding boxes.
- **Block movement** — If any intersection occurs, the move is rejected; the object keeps its last valid position (no jitter).

## Advanced Features

The prototype includes product-like features: a furniture catalog with ghost placement, measurement lines for walls, and CAD-style wall drawing with preview.

### Furniture catalog (8 items)

`FurnitureCatalog` and `PlacementController` provide a sidebar catalog with 8 furniture types:

- **Existing**: Sofa, Chair, Table
- **New**: Bed, Cabinet, Lamp, Shelf, Desk

- **Sidebar UI** — Grid of items with icons and labels; clicking selects and activates placement mode.
- **Ghost preview** — A semi-transparent preview follows the cursor while placement mode is active.
- **Placement flow** — Click on the floor to place; scroll wheel rotates the ghost before placement.
- **Collision detection** — New furniture respects room bounds, wall collision, and `FurnitureCollisionSystem` (no overlap with walls or other furniture).
- **Grid snapping** — Positions snap to a 0.5-unit grid.
- **Integration** — Placed furniture is registered with selection, drag, hover, and rotation controllers.
- **Stays selected after placement** — Placed furniture remains selected; rotate and delete buttons appear immediately. User can rotate or delete without re-clicking.

### Individual object selection

Selection and hover use **object identity** (unique mesh reference), not type:

- **One object highlighted** — Only the clicked furniture is highlighted; objects of the same type (e.g. multiple sofas) do not all highlight.
- **Unique materials** — ModelLoader clones materials per instance to prevent shared-state highlighting.
- **Hover** — Hovered object under cursor gets subtle highlight; selection highlight takes precedence.

### Ghost placement and collision feedback

`PlacementController` handles catalog-based placement:

- **Ghost under cursor** — Ghost appears directly under the cursor on the floor (raycast), not in room center.
- **Exit after place** — Placement mode exits after placing one item; user must re-select a catalog item to place another.
- **Visual feedback** — Ghost turns red when position is invalid (inside walls, outside bounds, or overlapping furniture); blue when valid.
- **Room bounds** — Position is clamped within room boundaries; placement blocked if it would intersect walls or other furniture.
- **Rotation** — Mouse wheel rotates the ghost (15° per step) before placement.
- **Draw Walls** — Automatically deactivates placement when entering wall-drawing mode.

### Rotation button (conditional visibility)

`RotationController` provides a rotate UI button in addition to mouse-wheel rotation:

- **Button** — A small circular "↻" button appears above the selected furniture (projected to screen).
- **Conditional visibility** — The rotate button appears **only if** rotating 90° would not cause collision with walls or other furniture. Before showing, rotation is simulated and collision is checked.
- **Click to rotate** — Clicking rotates 90° around the Y-axis.
- **Mouse wheel** — Still supports 15° per step rotation.
- **Collision check** — Rotation is blocked if it would intersect walls or other furniture; bounding box updates after rotation.

### Delete furniture

`DeleteController` provides a red delete button:

- **Button** — A red "×" button appears above the selected furniture (above the rotate button).
- **Visibility** — Only visible when an object is selected.
- **Action** — Clicking removes the furniture from the scene, clears selection, and hides both rotate and delete buttons.
- **Works with GLB models** — Fully compatible with all furniture types, including loaded GLB models.

### Real GLB furniture models

Sofa, chair, table, bed, and lamp support real 3D models:

- **ModelLoader** — Loads GLB files from `/models/` via `GLTFLoader`.
- **Placement** — Place `sofa.glb`, `chair.glb`, `table.glb`, `bed.glb`, `lamp.glb` in `public/models/` (download free models from Sketchfab).
- **Fallback** — If models are missing, procedural placeholder geometry is used.
- **Ghost preview** — Clones the loaded model and applies 0.5 opacity.
- **Bounding box** — Updates correctly for both GLB and placeholder geometry.

### CAD-style wall drawing with clipping

`WallDrawingController` draws one wall at a time:

- **One wall per session** — Click "Draw Walls", place start point, place end point; wall is created and drawing mode ends. No "Stop Drawing" button; drawing ends when the wall is completed.
- **Wall clipping** — When a new wall intersects an existing wall, it is **clipped at the intersection point**; the wall cannot extend past the intersection.
- **Room perimeter clamp** — Wall endpoints are clamped to the room bounds; walls cannot extend outside the floor.
- **Preview** — Full-height (2.5 m) CAD-style preview wall follows the cursor in real time, showing the clipped result.
- **Axis snapping** — Walls snap to X or Z; grid snapping for endpoints.

### Measurement lines for walls

`MeasurementSystem` displays wall lengths in the scene:

- **Labels** — Each wall shows its length (e.g. `3.5 m`) above the midpoint.
- **Billboard** — Labels always face the camera using `THREE.Sprite` with canvas texture.
- **Updates** — When walls change (add/remove), labels are refreshed via `setLabels()`.

### Hover highlighting

`HoverController` provides visual feedback when the cursor moves over furniture:

- **Raycasting on pointermove** — The first furniture hit (by mesh identity) is the hovered object.
- **Visual feedback** — Subtle emissive effect; does not override selection highlight.


## Extending the Project

- **New furniture**: Create a class extending `Furniture`, add a case in `SceneManager.addFurniture()`, and add a toolbar button.
- **New interactions**: Extend `DragController` or add new controllers and wire them in `SceneManager`.
- **Room layout**: Adjust dimensions and materials in `Room.ts`.

## License

MIT
