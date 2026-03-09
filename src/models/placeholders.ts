import * as THREE from 'three';

export function createPlaceholderSofa(): THREE.Group {
  const g = new THREE.Group();
  const W = 2.2, SH = 0.35, BH = 0.65, D = 0.9, AH = 0.5, CD = 0.15;
  const mat = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.85, metalness: 0.05 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, SH, D - 0.1), mat);
  seat.position.set(0, SH / 2, 0);
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, BH, CD), mat);
  back.position.set(0, SH + BH / 2, -D / 2 + CD / 2);
  g.add(back);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, AH, D), mat);
  arm.position.set(-W / 2 + 0.06, SH + AH / 2, 0);
  g.add(arm);
  const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, AH, D), mat);
  arm2.position.set(W / 2 - 0.06, SH + AH / 2, 0);
  g.add(arm2);
  return g;
}

export function createPlaceholderChair(): THREE.Group {
  const g = new THREE.Group();
  const W = 0.5, SH = 0.04, LH = 0.45, D = 0.5, BH = 0.4, LT = 0.035;
  const mat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.6, metalness: 0.2 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(W, SH, D), mat);
  seat.position.set(0, LH + SH / 2, 0);
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, BH, 0.03), mat);
  back.position.set(0, LH + SH + BH / 2, -D / 2 + 0.02);
  g.add(back);
  const legGeo = new THREE.BoxGeometry(LT, LH, LT);
  [[-W/2+LT/2,LH/2,-D/2+LT/2],[W/2-LT/2,LH/2,-D/2+LT/2],[-W/2+LT/2,LH/2,D/2-LT/2],[W/2-LT/2,LH/2,D/2-LT/2]].forEach(([x,y,z]) => {
    const leg = new THREE.Mesh(legGeo, mat);
    leg.position.set(x,y,z);
    g.add(leg);
  });
  return g;
}

export function createPlaceholderTable(): THREE.Group {
  const g = new THREE.Group();
  const W = 1.2, TH = 0.06, LH = 0.69, D = 0.7, LT = 0.04;
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.65, metalness: 0.15 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(W, TH, D), mat);
  top.position.set(0, LH + TH / 2, 0);
  g.add(top);
  const legGeo = new THREE.BoxGeometry(LT, LH, LT);
  [[-W/2+LT/2,LH/2,-D/2+LT/2],[W/2-LT/2,LH/2,-D/2+LT/2],[-W/2+LT/2,LH/2,D/2-LT/2],[W/2-LT/2,LH/2,D/2-LT/2]].forEach(([x,y,z]) => {
    const leg = new THREE.Mesh(legGeo, mat);
    leg.position.set(x,y,z);
    g.add(leg);
  });
  return g;
}

export function createPlaceholderBed(): THREE.Group {
  const g = new THREE.Group();
  const W = 1.6, D = 2.0, MH = 0.25, HH = 0.6;
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.1, MH, D - 0.1),
    new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.9, metalness: 0 })
  );
  mattress.position.set(0, MH / 2, 0);
  g.add(mattress);
  const headboard = new THREE.Mesh(
    new THREE.BoxGeometry(W, HH, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.7, metalness: 0.1 })
  );
  headboard.position.set(0, MH + HH / 2, -D / 2 + 0.04);
  g.add(headboard);
  return g;
}

export function createPlaceholderLamp(): THREE.Group {
  const g = new THREE.Group();
  const BR = 0.15, PH = 1.2, SR = 0.25, SH = 0.35;
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x2c2c2c, roughness: 0.4, metalness: 0.6 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xf5e6c8, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR * 1.2, 0.05, 16), baseMat);
  base.position.y = 0.025;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, PH, 8), baseMat);
  pole.position.y = PH / 2 + 0.025;
  g.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(SR, SR * 0.9, SH, 12, 1, true), shadeMat);
  shade.position.y = PH + SH / 2;
  g.add(shade);
  return g;
}
