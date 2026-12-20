import * as THREE from 'three';

/* ================= 材质工厂 ================= */
function mat(col, rough = 0.85, metal = 0.0) {
  return new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal });
}
const STONE      = mat(0x9a8b78);
const STONE_D    = mat(0x7d7060);
const BRICK      = mat(0xb0563a);
const WOOD       = mat(0x7a4a28);
const WOOD_D     = mat(0x5a3520);
const RED        = mat(0x9a2f2f, 0.65);          // 朱红漆柱
const ROOF       = mat(0x4a4f57);               // 灰瓦
const ROOF_D     = mat(0x33383f);               // 深灰瓦
const WALL       = mat(0xf2ede2);               // 白墙
const GOLD       = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.6, roughness: 0.4 });
const TEMPLE_WALL= mat(0xc9a23a);               // 寺院黄墙
const LEAF       = mat(0x4a7a3a, 0.95);
const ROOF_GOLD  = mat(0xc8a03c, 0.55);         // 琉璃瓦金黄

/* ================= 基础组件 ================= */
function column(r, h, m = WOOD) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 8), m);
}

// 带柱础的柱子
function pillar(r, h, m = RED) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.9, r * 2.1, h * 0.08, 8), STONE);
  base.position.y = h * 0.04; g.add(base);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 8), m);
  shaft.position.y = h / 2 + h * 0.08; g.add(shaft);
  return g;
}

// 短翘角：从檐口 (0,0,0) 沿 X 向外、末端上翘的曲线管（飞檐翘角核心）
function upturnSpine(len, rise, thick = 0.2, m = ROOF_D) {
  const pts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(len * 0.55, rise * 0.12, 0),
    new THREE.Vector3(len, rise, 0),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 6, thick, 5), m);
}

// 完整屋脊：从攒尖顶宝顶下坡到檐口、再向外上翘的一条飞檐弧线
function curvedRidge(radius, height, tipUp, tipRise, thick = 0.22, m = ROOF_D) {
  const pts = [
    new THREE.Vector3(0, height, 0),
    new THREE.Vector3(radius * 0.72, height * 0.28, 0),
    new THREE.Vector3(radius, 0, 0),
    new THREE.Vector3(radius + tipUp, tipRise, 0),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 8, thick, 5), m);
}

// 攒尖顶：多边形锥体 + 每角飞檐翘角屋脊 + 宝顶
function spireRoof(n, radius, height, tipUp, tipRise, m = ROOF, mRidge = ROOF_D, finial = true) {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(radius, height, n), m);
  body.position.y = height / 2; grp.add(body);
  const offset = Math.PI / n;
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2 + offset;
    const ridge = curvedRidge(radius, height, tipUp, tipRise, 0.2, mRidge);
    ridge.rotation.y = -a;
    grp.add(ridge);
  }
  if (finial) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.0, n), GOLD);
    fin.position.y = height + 1.0; grp.add(fin);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 10), GOLD);
    ball.position.y = height + 2.1; grp.add(ball);
  }
  return grp;
}

// 楼阁式塔的一层出檐（环形飞檐 + 每角翘角）
function tierEave(g, r, y, n = 8) {
  const e1 = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.2, r + 1.9, 0.6, n), ROOF);
  e1.position.y = y; g.add(e1);
  const e2 = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.9, r + 2.3, 0.5, n), ROOF_D);
  e2.position.y = y + 0.5; g.add(e2);
  const offset = Math.PI / n;
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2 + offset;
    const tip = upturnSpine(3.0, 1.7, 0.2, ROOF_D);
    tip.position.set(Math.cos(a) * (r + 1.4), y + 0.4, Math.sin(a) * (r + 1.4));
    tip.rotation.y = -a;
    g.add(tip);
  }
}

// 楼阁式塔的一层主体
function towerTier(g, r, y, bodyH, bodyM, n = 8) {
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.3, bodyH, n), bodyM);
  body.position.y = y; g.add(body);
  tierEave(g, r, y + bodyH / 2 + 0.6, n);
}

// 一层围廊：檐柱 + 栏杆
function galleryRing(g, r, y, bodyH, n = 8) {
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2 + Math.PI / n;
    const col = column(0.18, bodyH * 0.8, RED);
    col.position.set(Math.cos(a) * (r + 0.6), y + bodyH * 0.4, Math.sin(a) * (r + 0.6));
    g.add(col);
  }
  const rail = railingRing(n, r + 1.2, 1.1, WOOD);
  rail.position.y = y + bodyH / 2 - 0.4;
  g.add(rail);
}

// 格栅窗（框 + 竖梃 + 横梃）
function latticeWindow(w, h) {
  const grp = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), WOOD_D);
  grp.add(frame);
  for (let i = 1; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, h * 0.92, 0.16), WOOD);
    bar.position.x = -w / 2 + (w * i) / 3; grp.add(bar);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.07, 0.16), WOOD);
  grp.add(bar);
  return grp;
}

// 台阶
function steps(width, depth, rise, count, m = STONE) {
  const grp = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(width, rise, depth), m);
    s.position.set(0, rise * (i + 0.5), depth * i + depth / 2);
    grp.add(s);
  }
  return grp;
}

// 一圈栏杆（石柱 + 两层横栏）
function railingRing(n, radius, postH = 1.4, m = WOOD) {
  const grp = new THREE.Group();
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, postH, 6), m);
    post.position.set(Math.cos(a) * radius, postH / 2, Math.sin(a) * radius);
    grp.add(post);
  }
  for (const hh of [0.4, 0.85]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07, 6, n), m);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = postH * hh;
    grp.add(rail);
  }
  return grp;
}

// 牌坊（三间四柱三楼，带飞檐翘角）
function makePaifang() {
  const g = new THREE.Group();
  const colX = [-7, -2.5, 2.5, 7];
  colX.forEach(x => {
    const p = pillar(0.5, 9, WALL);
    p.position.set(x, 0, 0); g.add(p);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1, 4), ROOF);
    cap.position.set(x, 10, 0); g.add(cap);
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 1.2), RED);
  beam.position.set(0, 8, 0); g.add(beam);
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 1.2), WALL);
  beam2.position.set(0, 7, 0); g.add(beam2);
  const r1 = spireRoof(4, 3.4, 2.2, 1.6, 1.2, ROOF, ROOF_D, false);
  r1.position.set(-7, 9.4, 0); g.add(r1);
  const r2 = spireRoof(4, 3.4, 2.2, 1.6, 1.2, ROOF, ROOF_D, false);
  r2.position.set(7, 9.4, 0); g.add(r2);
  const r3 = spireRoof(4, 4.6, 3.0, 2.2, 1.6, ROOF, ROOF_D, true);
  r3.position.set(0, 9.6, 0); g.add(r3);
  return g;
}

/* ================= 塔 ================= */

// 保俶塔（七级实心砖塔，细长，出檐短）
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
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + Math.PI / 8;
      const tip = upturnSpine(1.5, 0.85, 0.13, STONE_D);
      tip.position.set(Math.cos(a) * (r + 0.8), y + 1.7, Math.sin(a) * (r + 0.8));
      tip.rotation.y = -a;
      g.add(tip);
    }
  }
  const fy = 3 + 7 * 3.6;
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

// 雷峰塔（五层八角楼阁式，双层飞檐 + 围廊 + 栏杆）
export function makeLeifengTower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(10, 11, 3.5, 8), mat(0x8a8070));
  base.position.y = 1.75; g.add(base);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    const col = column(0.28, 3.2, RED);
    col.position.set(Math.cos(a) * 9.2, 3.4, Math.sin(a) * 9.2); g.add(col);
  }
  const rail0 = railingRing(8, 9.3, 1.2, WOOD);
  rail0.position.y = 3.0; g.add(rail0);
  for (let i = 0; i < 5; i++) {
    const t = i / 4, r = 7.6 - t * 2.3, y = 5 + i * 5.2;
    towerTier(g, r, y, 3.4, BRICK, 8);
    galleryRing(g, r, y, 3.4, 8);
  }
  const topY = 5 + 5 * 5.2;
  const roof = spireRoof(8, 3.6, 3.4, 2.6, 1.9, ROOF, ROOF_D, true);
  roof.position.y = topY; g.add(roof);
  return g;
}

// 六和塔（九层，钱塘江边，更高更粗）
export function makeLiuheTower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(12, 13, 4, 8), mat(0x8a8070));
  base.position.y = 2; g.add(base);
  for (let i = 0; i < 9; i++) {
    const t = i / 8, r = 10.5 - t * 4.5, y = 4 + i * 4.6;
    towerTier(g, r, y, 3.6, BRICK, 8);
    galleryRing(g, r, y, 3.6, 8);
  }
  const topY = 4 + 9 * 4.6;
  const roof = spireRoof(8, 4.0, 3.8, 3.0, 2.2, ROOF, ROOF_D, true);
  roof.position.y = topY; g.add(roof);
  return g;
}

/* ================= 楼阁 ================= */

// 城隍阁（吴山，多层重檐楼阁）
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
      const col = column(0.2, 2.6, RED);
      col.position.set(Math.cos(a) * (r + 0.5), y, Math.sin(a) * (r + 0.5)); g.add(col);
    }
    const rail = railingRing(8, r + 1.0, 1.0, WOOD);
    rail.position.y = y - 0.4; g.add(rail);
    tierEave(g, r, y + 2.2, 8);
  });
  const topY = 3 + 4 * 4.4;
  const roof = spireRoof(8, 3.4, 3.0, 2.4, 1.7, ROOF, ROOF_D, true);
  roof.position.y = topY + 1.6; g.add(roof);
  return g;
}

/* ================= 寺庙 / 祠庙 ================= */

// 大殿（庑殿顶 + 台基 + 台阶 + 红柱 + 门窗格栅 + 飞檐翘角）
function makeHall(w, h, d) {
  const grp = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 0.8, d + 2), STONE);
  plinth.position.y = 0.4; grp.add(plinth);
  const st = steps(w * 0.4, 0.7, 0.2, 4, STONE);
  st.position.set(0, 0, d / 2 + 1); grp.add(st);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), TEMPLE_WALL);
  body.position.y = 0.8 + h / 2; grp.add(body);
  for (const x of [-w * 0.35, 0, w * 0.35]) {
    const p = pillar(0.35, h, RED);
    p.position.set(x, 0.8, d / 2 + 0.4); grp.add(p);
  }
  const door = latticeWindow(w * 0.3, h * 0.5);
  door.position.set(0, 0.8 + h * 0.25, d / 2 + 0.5); grp.add(door);
  const winL = latticeWindow(w * 0.22, h * 0.3);
  winL.position.set(-w * 0.35, 0.8 + h * 0.35, d / 2 + 0.5); grp.add(winL);
  const winR = winL.clone();
  winR.position.x = w * 0.35; grp.add(winR);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, h * 0.9, 4), ROOF);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.8 + h + h * 0.45; grp.add(roof);
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + Math.PI / 4;
    const tip = upturnSpine(3.0, 1.8, 0.22, ROOF_D);
    tip.position.set(Math.cos(a) * (Math.hypot(w, d) * 0.5), 0.8 + h + h * 0.35, Math.sin(a) * (Math.hypot(w, d) * 0.5));
    tip.rotation.y = -a;
    grp.add(tip);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, Math.hypot(w, d) * 0.5, 4), GOLD);
  ridge.rotation.y = Math.PI / 4;
  ridge.position.y = 0.8 + h + h * 0.9 + 0.2; grp.add(ridge);
  return grp;
}

// 寺庙（牌坊山门 + 主殿 + 后殿 + 钟鼓楼 + 围墙）
export function makeTemple() {
  const g = new THREE.Group();
  const pf = makePaifang();
  pf.position.set(0, 0, 24); g.add(pf);
  const hall = makeHall(16, 10, 12);
  hall.position.set(0, 0, 2); g.add(hall);
  const hall2 = makeHall(12, 8, 9);
  hall2.position.set(0, 0, -16); g.add(hall2);
  const bell = makeBellTower();
  bell.position.set(14, 0, 6); g.add(bell);
  const drum = makeBellTower();
  drum.position.set(-14, 0, 6); g.add(drum);
  const wallMat = TEMPLE_WALL;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(46, 3.5, 1), wallMat);
  wall.position.set(0, 1.75, 30); g.add(wall);
  const wall2 = new THREE.Mesh(new THREE.BoxGeometry(1, 3.5, 40), wallMat);
  wall2.position.set(22, 1.75, 0); g.add(wall2);
  const wall3 = wall2.clone(); wall3.position.x = -22; g.add(wall3);
  return g;
}

// 钟楼（六角重檐 + 大钟 + 栏杆 + 台阶）
export function makeBellTower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, 2, 6), mat(0x8a8070));
  base.position.y = 1; g.add(base);
  const st = steps(2.0, 0.7, 0.22, 3, STONE);
  st.position.set(0, 0, 4.2); g.add(st);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + Math.PI / 6;
    const p = pillar(0.26, 4.2, RED);
    p.position.set(Math.cos(a) * 3.2, 2.0, Math.sin(a) * 3.2);
    g.add(p);
  }
  const rail = railingRing(6, 3.3, 1.2, WOOD);
  rail.position.y = 2.0; g.add(rail);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 1.8, 12), GOLD);
  bell.position.y = 4.2; g.add(bell);
  const roof = spireRoof(6, 4.8, 3.0, 2.6, 2.0, ROOF, ROOF_D, true);
  roof.position.y = 6.6; g.add(roof);
  return g;
}

// 祠庙（主殿 + 精致牌坊）
export function makeShrine() {
  const g = new THREE.Group();
  const hall = makeHall(14, 9, 10);
  hall.position.set(0, 0, 0); g.add(hall);
  const pf = makePaifang();
  pf.scale.setScalar(0.85);
  pf.position.set(0, 0, 14); g.add(pf);
  return g;
}

/* ================= 亭 ================= */

// 六角亭（重檐 + 飞檐翘角 + 栏杆 + 柱础 + 台阶）
export function makePavilion() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 1.0, 6), STONE);
  base.position.y = 0.5; g.add(base);
  const st = steps(2.2, 0.8, 0.25, 4, STONE);
  st.position.set(0, 0, 4.0); g.add(st);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + Math.PI / 6;
    const p = pillar(0.3, 4.2, RED);
    p.position.set(Math.cos(a) * 3.5, 1.0, Math.sin(a) * 3.5);
    g.add(p);
  }
  const rail = railingRing(6, 3.6, 1.2, WOOD);
  rail.position.y = 1.0; g.add(rail);
  const roof1 = spireRoof(6, 5.0, 1.8, 2.8, 2.0, ROOF, ROOF_D, false);
  roof1.position.y = 5.0; g.add(roof1);
  const roof2 = spireRoof(6, 3.0, 2.6, 2.2, 1.5, ROOF_D, ROOF_D, true);
  roof2.position.y = 6.4; g.add(roof2);
  return g;
}

/* ================= 桥 ================= */

export function makeBridge() {
  const g = new THREE.Group();
  const arch = new THREE.Mesh(new THREE.TorusGeometry(6, 1.0, 8, 16, Math.PI), STONE);
  arch.rotation.y = Math.PI / 2; arch.position.y = 2; g.add(arch);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.7, 12), STONE);
  deck.position.y = 4.5; g.add(deck);
  for (const sx of [-4.2, 4.2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 12), STONE);
    rail.position.set(sx, 5.2, 0); g.add(rail);
    for (let i = 0; i < 5; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.9, 6), STONE);
      post.position.set(sx, 5.6, -5 + i * 2.5); g.add(post);
    }
  }
  return g;
}

// ============ 断桥残雪（单孔石拱桥，专属精修） ============
// 局部坐标：桥面沿 Z（通行方向），拱跨 X（垂直桥面跨水道），Y 从地面起
export function makeDuanqiao() {
  const g = new THREE.Group();
  const QING   = mat(0xa9a393, 0.9);   // 青石板
  const QING_D = mat(0x837d6e, 0.9);   // 深青石
  const SNOW   = mat(0xf5f8fc, 0.72);  // 残雪
  const span = 18, r = span / 2;       // 拱跨 18，拱半径 9
  const width = 12;                    // 桥面宽（x）
  const halfLen = 15;                  // 桥半长（含引桥台阶，z 方向）

  // 1) 拱圈：半圆拱，跨 X 方向竖立（Torus 默认 x-y 平面取上半圆）
  const arch = new THREE.Mesh(new THREE.TorusGeometry(r, 1.0, 10, 24, Math.PI), QING);
  g.add(arch);

  // 2) 桥面中间平段（拱顶上方）
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.8, 10), QING_D);
  deck.position.y = r - 0.4; g.add(deck);

  // 3) 两端台阶（各 8 级，逐级下到地面）
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(width, 0.6, 1.05), QING);
      const z = side * (5 + i * 1.05 + 0.52);
      const y = r - 0.4 - (i + 1) * 0.95;
      step.position.set(0, y, z); g.add(step);
    }
  }

  // 4) 桥栏：两侧望柱 + 栏板 + 扶手
  for (const sx of [-width / 2, width / 2]) {
    for (let zz = -halfLen; zz <= halfLen; zz += 3.0) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 1.4, 6), QING_D);
      post.position.set(sx, r + 0.5, zz); g.add(post);
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, halfLen * 2), QING);
    panel.position.set(sx, r + 0.2, 0); g.add(panel);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, halfLen * 2), QING_D);
    rail.position.set(sx, r + 0.9, 0); g.add(rail);
  }

  // 5) 残雪：桥面偏一侧（阴面残雪、阳面化）+ 单侧栏杆积雪
  const snowDeck = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.14, 8), SNOW);
  snowDeck.position.set(-width * 0.15, r - 0.4 + 0.47, 0); g.add(snowDeck);
  const snowRail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, halfLen * 2 * 0.85), SNOW);
  snowRail.position.set(-width / 2, r + 1.02, 0); g.add(snowRail);

  // 6) 桥头御碑亭（湖滨端 -Z）+ 石碑
  const pav = makePavilion();
  pav.scale.setScalar(0.5);
  pav.position.set(width / 2 + 5, -0.5, -halfLen - 6);
  g.add(pav);
  const steleBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 1.2), QING);
  steleBase.position.set(0, 0.3, -halfLen - 3); g.add(steleBase);
  const stele = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.0, 0.55), QING_D);
  stele.position.set(0, 1.8, -halfLen - 3); g.add(stele);

  return g;
}

// ============ 锦带桥（白堤中段单孔石拱桥，精细版） ============
// 局部坐标同断桥：桥面沿 Z，拱跨 X，Y 从地面起
export function makeStoneArchBridge() {
  const g = new THREE.Group();
  const QING   = mat(0xa9a393, 0.9);   // 青石板
  const QING_D = mat(0x837d6e, 0.9);   // 深青石
  const r = 8, width = 11, halfLen = 13;

  // 拱圈
  const arch = new THREE.Mesh(new THREE.TorusGeometry(r, 0.9, 10, 24, Math.PI), QING);
  g.add(arch);

  // 桥面中间平段
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.7, 9), QING_D);
  deck.position.y = r - 0.35; g.add(deck);

  // 两端台阶（各 7 级）
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(width, 0.55, 1.0), QING);
      const z = side * (4.5 + i * 1.0 + 0.5);
      const y = r - 0.35 - (i + 1) * 0.9;
      step.position.set(0, y, z); g.add(step);
    }
  }

  // 桥栏：两侧望柱 + 栏板 + 扶手
  for (const sx of [-width / 2, width / 2]) {
    for (let zz = -halfLen; zz <= halfLen; zz += 2.6) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.3, 6), QING_D);
      post.position.set(sx, r + 0.45, zz); g.add(post);
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, halfLen * 2), QING);
    panel.position.set(sx, r + 0.18, 0); g.add(panel);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, halfLen * 2), QING_D);
    rail.position.set(sx, r + 0.82, 0); g.add(rail);
  }
  return g;
}

/* ================= 柳树 ================= */

export function makeWillow() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 5, 6), mat(0x5a4632));
  trunk.position.y = 2.5; trunk.rotation.z = 0.12; g.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(2.8, 8, 6), LEAF);
  crown.position.y = 6.5; crown.scale.set(1, 1.15, 1); g.add(crown);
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

/* ================= 荷花田（荷叶叶脉 + 多层花瓣 + 莲蓬，InstancedMesh 高效） ================= */

export function buildLotusField(cx, cz, radius, flowers) {
  const group = new THREE.Group();

  const leafGeo = new THREE.CircleGeometry(1.0, 16);
  leafGeo.rotateX(-Math.PI / 2);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.6, side: THREE.DoubleSide });
  const leafCount = flowers * 3;
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);

  const veinGeo = new THREE.BoxGeometry(0.9, 0.03, 0.05);
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x2e5e2a, roughness: 0.6 });
  const veins = new THREE.InstancedMesh(veinGeo, veinMat, leafCount * 6);

  const opGeo = new THREE.SphereGeometry(0.34, 8, 6);
  const opMat = new THREE.MeshStandardMaterial({ color: 0xf5a0b8, roughness: 0.45, side: THREE.DoubleSide });
  const outerPetals = new THREE.InstancedMesh(opGeo, opMat, flowers * 8);

  const ipGeo = new THREE.SphereGeometry(0.26, 8, 6);
  const ipMat = new THREE.MeshStandardMaterial({ color: 0xf8c4d4, roughness: 0.45, side: THREE.DoubleSide });
  const innerPetals = new THREE.InstancedMesh(ipGeo, ipMat, flowers * 6);

  const podGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.14, 10);
  const podMat = new THREE.MeshStandardMaterial({ color: 0x7a9a3a, roughness: 0.55 });
  const pods = new THREE.InstancedMesh(podGeo, podMat, flowers);

  const stamenGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 8);
  const stamenMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.5 });
  const stamens = new THREE.InstancedMesh(stamenGeo, stamenMat, flowers);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const ZAXIS = new THREE.Vector3(0, 0, 1);
  const sc = new THREE.Vector3();

  let li = 0, vi = 0, opi = 0, ipi = 0;
  for (let i = 0; i < flowers; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.random() * radius;
    const fx = cx + Math.cos(a) * rr;
    const fz = cz + Math.sin(a) * rr;

    // 荷叶 3 片 + 每片 6 条叶脉
    for (let k = 0; k < 3; k++) {
      const la = Math.random() * Math.PI * 2;
      const lr = Math.random() * 6;
      const ls = 0.7 + Math.random() * 0.9;
      const lx = fx + Math.cos(la) * lr;
      const lz = fz + Math.sin(la) * lr;
      m4.makeScale(ls, 1, ls);
      m4.setPosition(lx, 0.06, lz);
      leaves.setMatrixAt(li++, m4);
      for (let v = 0; v < 6; v++) {
        const va = v / 6 * Math.PI * 2;
        e.set(0, -va, 0);
        q.setFromEuler(e);
        sc.set(ls, 1, 1);
        m4.compose(
          new THREE.Vector3(lx + Math.cos(va) * ls * 0.45, 0.1, lz + Math.sin(va) * ls * 0.45),
          q, sc
        );
        veins.setMatrixAt(vi++, m4);
      }
    }

    // 外层花瓣（外展）
    for (let k = 0; k < 8; k++) {
      const pa = k / 8 * Math.PI * 2 + Math.random() * 0.25;
      const tilt = 0.85 + Math.random() * 0.2;
      q.setFromUnitVectors(ZAXIS, new THREE.Vector3(
        Math.cos(pa) * Math.cos(tilt), Math.sin(tilt), Math.sin(pa) * Math.cos(tilt)
      ));
      sc.set(0.6, 0.22, 1.6);
      m4.compose(
        new THREE.Vector3(fx + Math.cos(pa) * 0.22, 0.22, fz + Math.sin(pa) * 0.22),
        q, sc
      );
      outerPetals.setMatrixAt(opi++, m4);
    }
    // 内层花瓣（直立）
    for (let k = 0; k < 6; k++) {
      const pa = k / 6 * Math.PI * 2 + Math.random() * 0.3;
      const tilt = 0.35 + Math.random() * 0.15;
      q.setFromUnitVectors(ZAXIS, new THREE.Vector3(
        Math.cos(pa) * Math.cos(tilt), Math.sin(tilt), Math.sin(pa) * Math.cos(tilt)
      ));
      sc.set(0.45, 0.2, 1.3);
      m4.compose(
        new THREE.Vector3(fx + Math.cos(pa) * 0.15, 0.24, fz + Math.sin(pa) * 0.15),
        q, sc
      );
      innerPetals.setMatrixAt(ipi++, m4);
    }
    // 莲蓬 + 花蕊
    m4.makeScale(1, 1, 1);
    m4.setPosition(fx, 0.28, fz);
    pods.setMatrixAt(i, m4);
    m4.setPosition(fx, 0.36, fz);
    stamens.setMatrixAt(i, m4);
  }

  leaves.count = li;
  veins.count = vi;
  outerPetals.count = opi;
  innerPetals.count = ipi;
  leaves.instanceMatrix.needsUpdate = true;
  veins.instanceMatrix.needsUpdate = true;
  outerPetals.instanceMatrix.needsUpdate = true;
  innerPetals.instanceMatrix.needsUpdate = true;
  pods.instanceMatrix.needsUpdate = true;
  stamens.instanceMatrix.needsUpdate = true;
  group.add(leaves, veins, outerPetals, innerPetals, pods, stamens);
  return group;
}
