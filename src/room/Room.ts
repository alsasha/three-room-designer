import * as THREE from 'three';

const ROOM_WIDTH = 10;
const ROOM_DEPTH = 8;
const ROOM_HEIGHT = 4;
const FLOOR_OFFSET = 0.01;

export class Room {
  private group: THREE.Group;
  private floorMesh!: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    this.group = new THREE.Group();

    this.createFloor();
    this.createWalls();
    this.createLighting();

    scene.add(this.group);
  }

  private createFloor(): void {
    const geometry = new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_DEPTH);
    const material = new THREE.MeshStandardMaterial({
      color: 0xd4c5b0,
      roughness: 0.8,
      metalness: 0.1,
    });

    this.floorMesh = new THREE.Mesh(geometry, material);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.floorMesh.name = 'floor';

    this.group.add(this.floorMesh);
  }

  private createWalls(): void {
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f0e6,
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });

    const halfWidth = ROOM_WIDTH / 2;
    const halfDepth = ROOM_DEPTH / 2;

    const frontWall = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_HEIGHT),
      wallMaterial.clone()
    );
    frontWall.position.set(0, ROOM_HEIGHT / 2, halfDepth);
    frontWall.receiveShadow = true;
    frontWall.castShadow = true;

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_HEIGHT),
      wallMaterial.clone()
    );
    backWall.position.set(0, ROOM_HEIGHT / 2, -halfDepth);
    backWall.rotation.y = Math.PI;
    backWall.receiveShadow = true;
    backWall.castShadow = true;

    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_DEPTH, ROOM_HEIGHT),
      wallMaterial.clone()
    );
    leftWall.position.set(-halfWidth, ROOM_HEIGHT / 2, 0);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.receiveShadow = true;
    leftWall.castShadow = true;

    const rightWall = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_DEPTH, ROOM_HEIGHT),
      wallMaterial.clone()
    );
    rightWall.position.set(halfWidth, ROOM_HEIGHT / 2, 0);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.receiveShadow = true;
    rightWall.castShadow = true;

    this.group.add(frontWall, backWall, leftWall, rightWall);
  }

  private createLighting(): void {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.group.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;

    const shadowSize = 15;
    directionalLight.shadow.mapSize.width = 1024;
    directionalLight.shadow.mapSize.height = 1024;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    directionalLight.shadow.camera.left = -shadowSize;
    directionalLight.shadow.camera.right = shadowSize;
    directionalLight.shadow.camera.top = shadowSize;
    directionalLight.shadow.camera.bottom = -shadowSize;

    this.group.add(directionalLight);

    const fillLight = new THREE.DirectionalLight(0x88aacc, 0.3);
    fillLight.position.set(-5, 5, -5);
    this.group.add(fillLight);
  }

  getFloorPlane(): THREE.Plane {
    return new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR_OFFSET);
  }

  getFloorIntersectionPlane(): THREE.Plane {
    return new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR_OFFSET);
  }

  getFloorMesh(): THREE.Mesh {
    return this.floorMesh;
  }

  getRoomBounds(): { width: number; depth: number; height: number } {
    return { width: ROOM_WIDTH, depth: ROOM_DEPTH, height: ROOM_HEIGHT };
  }

  clampPointToRoomBounds(x: number, z: number): THREE.Vector3 {
    const halfW = ROOM_WIDTH / 2;
    const halfD = ROOM_DEPTH / 2;
    return new THREE.Vector3(
      Math.max(-halfW, Math.min(halfW, x)),
      0,
      Math.max(-halfD, Math.min(halfD, z))
    );
  }
}
