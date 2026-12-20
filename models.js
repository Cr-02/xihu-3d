import * as THREE from 'three';

// 材质工厂
function mat(col, rough = 0.85, metal = 0.0) {
  return new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal });
}
const STONE = mat(0x9a8b78);
const STONE_D = mat(0x7d7060);
const BRICK = mat(0xb0563a);
const WOOD = mat(0x8a5a3a);
const ROOF = mat(0x3a3f46);
const ROOF_D = mat(0x2c3138);
const WALL = mat(0xf0ece2);
const GOLD = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.6, roughness: 0.4 });
const TEMPLE_WALL = mat(0xc9a23a);
const LEAF = mat(0x4a7a3a, 0.95);

// 飞檐：八角翘檐盘
function eaveDisk(r1, r2, h, seg = 8) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), ROOF);
}
// 柱子
function column(r, h, m = WOOD) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 8), m);
}

// ============ 保俶塔（七级实心砖塔，细长） ============
export function makeBaochuTower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.5, 3, 8), STONE);
  base.position.y = 1.5; g.add(base);
  for (let i = 0; i < 7; i++) {
    const t = i / 6, r = 4.4 - t * 2.9, y = 3 + i * 3.6;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.28, 3.1, 8), STONE);
    body.position.y = y; g.add(body);
    const eave = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.85, r + 1.05, 0.45, 8), STONE_D);
    eave.position.y = y + 1.62; g.add(eave);
  }
  let fy = 3 + 7 * 3.6;
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.0 - i * 0.14, 1.0 - i * 0.14, 0.42, 8), GOLD);
    ring.position.y = fy + i * 0.55; g.add(ring);
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 14), GOLD);
  ball.position.y = fy + 2.4; g.add(ball);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.35, 3.0, 8), GOLD);
  spike.position.y = fy + 4.0; g.add(spike);
  return g;
}

// ============ 雷峰塔（五层八角楼阁式，双层飞檐） ============
export function makeLeifengTower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(10, 11, 3.5, 8), mat(0x8a8070));
  base.position.y = 1.75; g.add(base);
  // 底层围廊
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    const col = column(0.28, 3.2, WOOD);
    col.position.set(Math.cos(a) * 9.2, 3.4, Math.sin(a) * 9.2); g.add(col);
  }
  for (let i = 0; i < 5; i++) {
    const t = i / 4, r = 7.6 - t * 2.3, y = 5 + i * 5.2;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.3, 3.4, 8), BRICK);
    body.position.y = y; g.add(body);
    // 一圈檐柱
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      const col = column(0.18, 2.2, BRICK);
      col.position.set(Math.cos(a) * (r + 0.7), y + 0.6, Math.sin(a) * (r + 0.7)); g.add(col);
    }
    // 双层飞檐
    const e1 = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.3, r + 1.9, 0.7, 8), ROOF);
    e1.position.y = y + 2.2; g.add(e1);
    const e2 = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.9, r + 2.4, 0.55, 8), ROOF_D);
    e2.position.y = y + 2.75; g.add(e2);
  }
  const topY = 5 + 5 * 5.2;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.0, 8), GOLD);
  finial.position.y = topY + 2.0; g.add(finial);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 16), GOLD);
  ball.position.y = topY + 4.2; g.add(ball);
  return g;
}

// ============ 六和塔（九层，钱塘江边，更高更粗） ============
export function makeLiuheTower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(12, 13, 4, 8), mat(0x8a8070));
  base.position.y = 2; g.add(base);
  for (let i = 0; i < 9; i++) {
    const t = i / 8, r = 10.5 - t * 4.5, y = 4 + i * 4.6;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.35, 3.6, 8), BRICK);
    body.position.y = y; g.add(body);
    // 明层（木檐层）
    const e1 = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.6, r + 2.2, 0.8, 8), ROOF);
    e1.position.y = y + 2.1; g.add(e1);
    const e2 = new THREE.Mesh(new THREE.CylinderGeometry(r + 2.2, r + 2.8, 0.6, 8), ROOF_D);
    e2.position.y = y + 2.7; g.add(e2);
  }
  const topY = 4 + 9 * 4.6;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 8), GOLD);
  finial.position.y = topY + 2.5; g.add(finial);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 16), GOLD);
  ball.position.y = topY + 5.2; g.add(ball);
  return g;
}

// ============ 城隍阁（吴山，多层重檐楼阁） ============
export function makeChenghuangGe() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 3, 8), mat(0x8a8070));
  base.position.y = 1.5; g.add(base);
  const levels = [6.5, 5.5, 4.5, 3.5];
  levels.forEach((r, i) => {
    const y = 3 + i * 4.4;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.4, 3.2, 8), WALL);
    body.position.y = y; g.add(body);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      const col = column(0.2, 2.6, WOOD);
      col.position.set(Math.cos(a) * (r + 0.5), y, Math.sin(a) * (r + 0.5)); g.add(col);
    }
    const e = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.6, r + 2.4, 0.7, 8), ROOF);
    e.position.y = y + 1.9; g.add(e);
  });
  const topY = 3 + 4 * 4.4;
  const top = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.8, 8), ROOF);
  top.position.y = topY + 1.4; g.add(top);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 12), GOLD);
  ball.position.y = topY + 3.0; g.add(ball);
  return g;
}

// ============ 大雄宝殿（寺庙主体） ============
function makeHall(w, h, d) {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), TEMPLE_WALL);
  body.position.y = h / 2; grp.add(body);
  // 庑殿顶（四坡顶，用两段棱柱拼）
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, h * 0.9, 4), ROOF);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = h + h * 0.45; grp.add(roof);
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, Math.hypot(w, d) * 0.5, 4), GOLD);
  ridge.rotation.y = Math.PI / 4;
  ridge.position.y = h + h * 0.9 + 0.2; grp.add(ridge);
  // 门窗
  const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, h * 0.6, 0.3), WOOD);
  door.position.set(0, h * 0.3, d / 2 + 0.1); grp.add(door);
  return grp;
}

// ============ 寺庙（山门 + 主殿 + 钟楼 + 围墙） ============
export function makeTemple() {
  const g = new THREE.Group();
  // 山门（三门殿）
  const gate = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 5), TEMPLE_WALL);
  gate.position.set(0, 3.5, 22); g.add(gate);
  const gateRoof = new THREE.Mesh(new THREE.ConeGeometry(9, 3.5, 4), ROOF);
  gateRoof.rotation.y = Math.PI / 4; gateRoof.position.set(0, 8.5, 22); g.add(gateRoof);
  // 主殿
  const hall = makeHall(16, 10, 12);
  hall.position.set(0, 0, 0); g.add(hall);
  // 后殿
  const hall2 = makeHall(12, 8, 9);
  hall2.position.set(0, 0, -18); g.add(hall2);
  // 钟楼 + 鼓楼（两侧）
  const bell = makeBellTower();
  bell.position.set(13, 0, 6); g.add(bell);
  const drum = makeBellTower();
  drum.position.set(-13, 0, 6); g.add(drum);
  // 围墙
  const wallMat = TEMPLE_WALL;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(44, 3.5, 1), wallMat);
  wall.position.set(0, 1.75, 30); g.add(wall);
  const wall2 = new THREE.Mesh(new THREE.BoxGeometry(1, 3.5, 40), wallMat);
  wall2.position.set(21, 1.75, 0); g.add(wall2);
  const wall3 = wall2.clone(); wall3.position.x = -21; g.add(wall3);
  return g;
}

// ============ 钟楼（南屏晚钟） ============
export function makeBellTower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, 2, 6), mat(0x8a8070));
  base.position.y = 1; g.add(base);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    const col = column(0.25, 4, WOOD);
    col.position.set(Math.cos(a) * 3.2, 3.6, Math.sin(a) * 3.2); g.add(col);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3, 6), ROOF);
  roof.position.y = 7; g.add(roof);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 1.6, 8), GOLD);
  bell.position.y = 4.4; g.add(bell);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), GOLD);
  top.position.y = 8.6; g.add(top);
  return g;
}

// ============ 祠庙（钱王祠/岳王庙/万松书院） ============
export function makeShrine() {
  const g = new THREE.Group();
  const hall = makeHall(14, 9, 10);
  hall.position.set(0, 0, 0); g.add(hall);
  // 牌坊
  const pf = new THREE.Group();
  const pfCols = [ -5, 5 ].map(x => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 8, 8), WALL);
    c.position.set(x, 4, 14); return c;
  });
  pfCols.forEach(c => pf.add(c));
  const pfBeam = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 1), ROOF);
  pfBeam.position.set(0, 8.5, 14); pf.add(pfBeam);
  const pfRoof = new THREE.Mesh(new THREE.ConeGeometry(7, 2, 4), ROOF);
  pfRoof.rotation.y = Math.PI / 4; pfRoof.position.set(0, 10, 14); pf.add(pfRoof);
  g.add(pf);
  return g;
}

// ============ 六角亭（精致版） ============
export function makePavilion() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.9, 6), STONE);
  base.position.y = 0.45; g.add(base);
  // 栏板 + 石柱
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + Math.PI / 6;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 4.2, 8), WOOD);
    col.position.set(Math.cos(a) * 3.4, 3.0, Math.sin(a) * 3.4); g.add(col);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), GOLD);
    cap.position.set(Math.cos(a) * 3.4, 5.2, Math.sin(a) * 3.4); g.add(cap);
  }
  // 重檐（双层六角屋顶）
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(4.8, 1.6, 6), ROOF);
  roof1.position.y = 5.6; g.add(roof1);
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(3.0, 2.4, 6), ROOF_D);
  roof2.position.y = 6.9; g.add(roof2);
  // 宝顶
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 6), GOLD);
  finial.position.y = 8.6; g.add(finial);
  return g;
}

// ============ 拱桥 ============
export function makeBridge() {
  const g = new THREE.Group();
  const arch = new THREE.Mesh(new THREE.TorusGeometry(6, 1.0, 8, 16, Math.PI), STONE);
  arch.rotation.y = Math.PI / 2; arch.position.y = 2; g.add(arch);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.7, 12), STONE);
  deck.position.y = 4.5; g.add(deck);
  // 桥栏
  for (const sx of [-4.2, 4.2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 12), STONE);
    rail.position.set(sx, 5.2, 0); g.add(rail);
  }
  return g;
}

// ============ 柳树 ============
export function makeWillow() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 5, 6), mat(0x5a4632));
  trunk.position.y = 2.5; trunk.rotation.z = 0.12; g.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(2.8, 8, 6), LEAF);
  crown.position.y = 6.5; crown.scale.set(1, 1.15, 1); g.add(crown);
  // 下垂柳枝
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = 1.2 + Math.random() * 2.2;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 3.5 + Math.random() * 2, 4), LEAF);
    branch.position.set(Math.cos(a) * rr, 5.2, Math.sin(a) * rr);
    branch.rotation.z = Math.cos(a) * 0.9;
    branch.rotation.x = -Math.sin(a) * 0.9;
    g.add(branch);
  }
  return g;
}

// ============ 荷花田（荷叶 + 荷花，InstancedMesh 高效） ============
export function buildLotusField(cx, cz, radius, flowers) {
  const group = new THREE.Group();
  const leafGeo = new THREE.CircleGeometry(1.0, 18);
  leafGeo.rotateX(-Math.PI / 2);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.6, side: THREE.DoubleSide });
  const leafCount = flowers * 3;
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);

  const petalGeo = new THREE.SphereGeometry(0.38, 8, 6);
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf5a0b8, roughness: 0.5, side: THREE.DoubleSide });
  const petalCount = flowers * 8;
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);

  const coreGeo = new THREE.SphereGeometry(0.26, 10, 8);
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.6 });
  const cores = new THREE.InstancedMesh(coreGeo, coreMat, flowers);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const ZAXIS = new THREE.Vector3(0, 0, 1);
  const sc = new THREE.Vector3();

  let li = 0, pi = 0;
  for (let i = 0; i < flowers; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.random() * radius;
    const fx = cx + Math.cos(a) * rr;
    const fz = cz + Math.sin(a) * rr;
    // 荷叶
    for (let k = 0; k < 3; k++) {
      const la = Math.random() * Math.PI * 2;
      const lr = Math.random() * 6;
      const ls = 0.7 + Math.random() * 0.9;
      m4.makeScale(ls, 1, ls);
      m4.setPosition(fx + Math.cos(la) * lr, 0.05, fz + Math.sin(la) * lr);
      leaves.setMatrixAt(li++, m4);
    }
    // 荷花（8 片花瓣 + 花心）
    for (let k = 0; k < 8; k++) {
      const pa = k / 8 * Math.PI * 2 + Math.random() * 0.3;
      const tilt = 0.5 + Math.random() * 0.25;
      q.setFromUnitVectors(ZAXIS, new THREE.Vector3(
        Math.cos(pa) * Math.cos(tilt), Math.sin(tilt), Math.sin(pa) * Math.cos(tilt)
      ));
      sc.set(0.55, 0.22, 1.5);
      m4.compose(
        new THREE.Vector3(fx + Math.cos(pa) * 0.25, 0.15, fz + Math.sin(pa) * 0.25),
        q, sc
      );
      petals.setMatrixAt(pi++, m4);
    }
    m4.makeScale(1, 0.7, 1);
    m4.setPosition(fx, 0.3, fz);
    cores.setMatrixAt(i, m4);
  }
  leaves.count = li; petals.count = pi;
  leaves.instanceMatrix.needsUpdate = true;
  petals.instanceMatrix.needsUpdate = true;
  cores.instanceMatrix.needsUpdate = true;
  group.add(leaves, petals, cores);
  return group;
}
