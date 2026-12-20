import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 5, 30000);
camera.position.set(2400, 1800, 3000);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 60, 0);
controls.maxPolarAngle = Math.PI * 0.52;
controls.minDistance = 150;
controls.maxDistance = 9000;
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.4;

// ---------- 光照 ----------
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x4a5a40, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 1.6);
sun.position.set(1500, 2500, 800);
scene.add(sun);
const amb = new THREE.AmbientLight(0xffffff, 0.15);
scene.add(amb);

// ---------- 数据加载 ----------
async function loadJSON(p) { return (await fetch(p)).json(); }

const [terrain, lake, lms] = await Promise.all([
  loadJSON('data/terrain.json'),
  loadJSON('data/lake_xy.json'),
  loadJSON('data/landmarks_xy.json'),
]);
const waterLevel = lms._water_level || 10;

const satelliteTex = await new Promise((res) => {
  new THREE.TextureLoader().load('data/satellite.jpg', res);
});
satelliteTex.flipY = false;
satelliteTex.colorSpace = THREE.SRGBColorSpace;
satelliteTex.anisotropy = 8;

// ---------- 地形 ----------
function buildTerrain() {
  const { nx, ny, x0, z0, dx, dz, heights } = terrain;
  const positions = new Float32Array(nx * ny * 3);
  const uvs = new Float32Array(nx * ny * 2);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      positions[k * 3] = x0 + i * dx;
      positions[k * 3 + 1] = heights[k];
      positions[k * 3 + 2] = z0 + j * dz;
      uvs[k * 2] = i / (nx - 1);
      uvs[k * 2 + 1] = j / (ny - 1);
    }
  }
  const idx = [];
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: satelliteTex, roughness: 1, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);
  return mesh;
}
const terrainMesh = buildTerrain();

// ---------- 湖面 ----------
const lakePosAttr = { pos: null, count: 0 };
function buildLake() {
  const shape = new THREE.Shape();
  lake.points.forEach(([x, z], i) => { i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z); });
  const geo = new THREE.ShapeGeometry(shape, 64);
  geo.rotateX(-Math.PI / 2);
  lakePosAttr.pos = geo.attributes.position;
  lakePosAttr.count = geo.attributes.position.count;
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x3d8f8a, roughness: 0.18, metalness: 0.05,
    clearcoat: 0.7, clearcoatRoughness: 0.25,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = waterLevel + 0.2;
  scene.add(mesh);
  return mesh;
}
const lakeMesh = buildLake();

// ---------- 程序化地标 ----------
const clickables = [];
function mat(col, rough = 0.85) { return new THREE.MeshStandardMaterial({ color: col, roughness: rough }); }
const stone = mat(0x9a8b78);
const wood = mat(0x8a5a3a);
const roof = mat(0x3a3f46);
const wall = mat(0xf2efe8);
const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.6, roughness: 0.4 });
const leaf = mat(0x4a7a3a, 0.95);

function makeBaochuTower() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 2.5, 8), stone);
  base.position.y = 1.2; g.add(base);
  for (let i = 0; i < 7; i++) {
    const t = i / 6, r = 4.2 - t * 2.6, y = 2.5 + i * 3.4;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.25, 3.0, 8), stone);
    body.position.y = y; g.add(body);
    const eave = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.7, r + 0.9, 0.4, 8), stone);
    eave.position.y = y + 1.55; g.add(eave);
  }
  let fy = 2.5 + 7 * 3.4;
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.9 - i * 0.15, 0.9 - i * 0.15, 0.4, 8), gold);
    ring.position.y = fy + i * 0.5; g.add(ring);
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 12), gold);
  ball.position.y = fy + 1.8; g.add(ball);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.5, 8), gold);
  spike.position.y = fy + 3.2; g.add(spike);
  return g;
}

function makeLeifengTower() {
  const g = new THREE.Group();
  const wm = mat(0xb0563a);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 3, 8), mat(0x8a8070));
  base.position.y = 1.5; g.add(base);
  for (let i = 0; i < 5; i++) {
    const t = i / 4, r = 7.5 - t * 2.2, y = 3 + i * 5;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.3, 3.2, 8), wm);
    body.position.y = y; g.add(body);
    const eave1 = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.4, r + 1.9, 0.7, 8), roof);
    eave1.position.y = y + 1.8; g.add(eave1);
    const eave2 = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.9, r + 2.4, 0.5, 8), roof);
    eave2.position.y = y + 2.35; g.add(eave2);
    if (i < 4) for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, px = Math.cos(a) * (r + 0.9), pz = Math.sin(a) * (r + 0.9);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 6), wm);
      post.position.set(px, y + 1.5, pz); g.add(post);
    }
  }
  const topY = 3 + 5 * 5;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.5, 8), gold);
  finial.position.y = topY + 1.5; g.add(finial);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 14), gold);
  ball.position.y = topY + 3.5; g.add(ball);
  return g;
}

function makeSmallStupa() {
  const g = new THREE.Group();
  const s = mat(0xc8bfae);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.8, 8), s); base.position.y = 0.4; g.add(base);
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 12), s); b1.position.y = 1.3; g.add(b1);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.0, 8), s); b2.position.y = 2.1; g.add(b2);
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 12), s); b3.position.y = 2.9; g.add(b3);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.2, 8), s); top.position.y = 3.8; g.add(top);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), s); tip.position.y = 4.5; g.add(tip);
  return g;
}

function makePavilion() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.8, 6), stone); base.position.y = 0.4; g.add(base);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + Math.PI / 6;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.2, 8), wood);
    col.position.set(Math.cos(a) * 2.7, 0.8 + 1.6, Math.sin(a) * 2.7); g.add(col);
  }
  const roofM = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.0, 6), roof);
  roofM.position.y = 0.8 + 3.2 + 1.0; g.add(roofM);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), gold);
  top.position.y = 0.8 + 3.2 + 2.1; g.add(top);
  return g;
}

function makeBridge() {
  const g = new THREE.Group();
  const arch = new THREE.Mesh(new THREE.TorusGeometry(6, 1.0, 8, 16, Math.PI), stone);
  arch.rotation.y = Math.PI / 2; arch.position.y = 2; g.add(arch);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.7, 12), stone);
  deck.position.y = 4.5; g.add(deck);
  return g;
}

function place(obj, key, clickName, desc) {
  const v = lms[key];
  if (!v) return;
  obj.position.set(v.x, v.h, v.z);
  obj.userData = { title: v.name, desc };
  clickables.push(obj);
  scene.add(obj);
}

place(makeBaochuTower(), 'baochu_tower', '保俶塔',
  '位于宝石山顶，始建于北宋，与雷峰塔隔湖相对。「保俶如美人，雷峰如老衲」。');
place(makeLeifengTower(), 'leifeng_tower', '雷峰塔',
  '位于夕照山，始建于五代吴越国。因白娘子被压雷峰塔的传说闻名，「雷峰夕照」为西湖十景之一。');
place(makePavilion(), 'jixian_pavilion', '集贤亭',
  '位于湖滨公园岸边，是观赏西湖的经典亭榭。');

// 三潭印月：三座石塔
{
  const g = new THREE.Group();
  const v = lms.santan_yinyue;
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    const t = makeSmallStupa();
    t.position.set(Math.cos(a) * 60, 0, Math.sin(a) * 60);
    g.add(t);
  }
  g.position.set(v.x, v.h, v.z);
  g.userData = { title: v.name, desc: '湖中三座石塔，中秋夜塔身烛光映月，1 元纸币背面图案。' };
  clickables.push(g);
  scene.add(g);
}

// 苏堤 + 六桥
{
  const a = lms.sudi_north, b = lms.sudi_south;
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const g = new THREE.Group();
  const hMid = (a.h + b.h) / 2;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(22, 2.5, len), mat(0x8a9a68));
  deck.position.y = hMid - 1;
  g.add(deck);
  for (let i = 0; i < 6; i++) {
    const zLocal = -len / 2 + (i + 0.5) * (len / 6);
    const br = makeBridge();
    br.position.set(0, hMid, zLocal);
    g.add(br);
  }
  g.rotation.y = angle;
  g.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
  g.userData = { title: '苏堤', desc: '北宋苏轼主持疏浚西湖、以葑泥筑成的长堤，长约 2.8 公里。「苏堤春晓」为西湖十景之首。' };
  clickables.push(g);
  scene.add(g);
}

// 白堤 + 断桥
{
  const a = lms.duanqiao, b = lms.gushan;
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const g = new THREE.Group();
  const hMid = (a.h + b.h) / 2;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 2, len), mat(0x8a9a68));
  deck.position.y = hMid - 1;
  g.add(deck);
  const br = makeBridge();
  br.position.set(0, hMid, -len / 2);
  g.add(br);
  g.rotation.y = angle;
  g.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
  g.userData = { title: '白堤', desc: '白居易任杭州刺史时修筑，连接断桥与孤山。「平湖秋月」「断桥残雪」皆在此。' };
  clickables.push(g);
  scene.add(g);
}

// 孤山岛标记（用亭子 + 说明）
{
  const v = lms.gushan;
  const p = makePavilion();
  p.position.set(v.x, v.h, v.z);
  p.userData = { title: '孤山', desc: '湖中最大岛屿，西泠印社、放鹤亭所在，林逋「梅妻鹤子」典故。' };
  clickables.push(p);
  scene.add(p);
}

// ---------- 树 ----------
function plantForest(count) {
  const trunkGeo = new THREE.CylinderGeometry(0.9, 1.2, 6, 5);
  const crownGeo = new THREE.ConeGeometry(4, 12, 7);
  const trunks = new THREE.InstancedMesh(trunkGeo, mat(0x5a4632), count);
  const crowns = new THREE.InstancedMesh(crownGeo, leaf, count);
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  const { nx, ny, x0, z0, dx, dz, heights } = terrain;
  let idx = 0, tries = 0;
  while (idx < count && tries < count * 30) {
    tries++;
    const i = Math.floor(Math.random() * nx);
    const j = Math.floor(Math.random() * ny);
    const h = heights[j * nx + i];
    if (h < waterLevel + 1) continue; // 水面上不种树
    const x = x0 + i * dx, z = z0 + j * dz;
    const s = 0.6 + Math.random() * 0.9;
    m4.makeScale(1, s, 1);
    m4.setPosition(x, h + s * 3, z);
    trunks.setMatrixAt(idx, m4);
    m4.makeScale(1, s, 1);
    m4.setPosition(x, h + s * 9, z);
    crowns.setMatrixAt(idx, m4);
    col.setHSL(0.29 + Math.random() * 0.07, 0.5 + Math.random() * 0.2, 0.26 + Math.random() * 0.12);
    crowns.setColorAt(idx, col);
    idx++;
  }
  trunks.count = idx; crowns.count = idx;
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  scene.add(trunks); scene.add(crowns);
}
plantForest(1200);

// ---------- 天空 / 云 / 星 ----------
scene.fog = new THREE.Fog(0xd8ecf7, 2500, 12000);
scene.background = new THREE.Color(0xd8ecf7);

const clouds = new THREE.Group();
{
  const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false });
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Group();
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(120 + Math.random() * 160, 8, 6), cm);
      p.position.set((Math.random() - 0.5) * 500, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 300);
      p.scale.y = 0.4; c.add(p);
    }
    c.position.set((Math.random() - 0.5) * 8000, 2200 + Math.random() * 900, (Math.random() - 0.5) * 8000);
    clouds.add(c);
  }
  scene.add(clouds);
}

// 星星
const stars = new THREE.Points(
  new THREE.BufferGeometry(),
  new THREE.PointsMaterial({ color: 0xffffff, size: 30, sizeAttenuation: false, fog: false })
);
{
  const p = [];
  for (let i = 0; i < 400; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.5;
    const r = 12000;
    p.push(r * Math.cos(th) * Math.cos(ph), r * Math.sin(ph), r * Math.sin(th) * Math.cos(ph));
  }
  stars.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  stars.visible = false;
  scene.add(stars);
}

// 塔灯（夜晚）
const towerLights = [
  new THREE.PointLight(0xffc47a, 0, 400, 2),
  new THREE.PointLight(0xffc47a, 0, 500, 2),
];
{
  const v1 = lms.baochu_tower, v2 = lms.leifeng_tower;
  towerLights[0].position.set(v1.x, v1.h + 30, v1.z);
  towerLights[1].position.set(v2.x, v2.h + 40, v2.z);
  scene.add(...towerLights);
}

// ---------- 时段切换 ----------
const MODES = {
  day:   { bg: 0xd8ecf7, fog: 0xd8ecf7, hemi: 0xcfe8ff, hemiI: 0.9, sun: 0xfff2dc, sunI: 1.6, water: 0x3d8f8a, night: false },
  dusk:  { bg: 0xf2b48a, fog: 0xf2b48a, hemi: 0xffd9b0, hemiI: 0.7, sun: 0xff9a5a, sunI: 1.3, water: 0x8a6a5a, night: false },
  night: { bg: 0x0a1430, fog: 0x0a1430, hemi: 0x2a3a5a, hemiI: 0.45, sun: 0x8090c0, sunI: 0.5, water: 0x14243c, night: true },
};
function setMode(mode) {
  const m = MODES[mode];
  scene.background.setHex(m.bg);
  scene.fog.color.setHex(m.fog);
  hemi.color.setHex(m.hemi); hemi.intensity = m.hemiI;
  sun.color.setHex(m.sun); sun.intensity = m.sunI;
  lakeMesh.material.color.setHex(m.water);
  towerLights.forEach(l => l.intensity = m.night ? 1.4 : 0);
  stars.visible = m.night;
  clouds.visible = !m.night;
  document.querySelectorAll('#toolbar .btn').forEach(b => b.classList.remove('active'));
  document.getElementById('btn' + mode[0].toUpperCase() + mode.slice(1)).classList.add('active');
}
document.getElementById('btnDay').onclick = () => setMode('day');
document.getElementById('btnDusk').onclick = () => setMode('dusk');
document.getElementById('btnNight').onclick = () => setMode('night');

// ---------- 旋转 / 复位 ----------
const btnRotate = document.getElementById('btnRotate');
btnRotate.onclick = () => {
  controls.autoRotate = !controls.autoRotate;
  btnRotate.textContent = controls.autoRotate ? '⏸ 暂停旋转' : '▶ 自动旋转';
};
document.getElementById('btnReset').onclick = () => {
  camera.position.set(2400, 1800, 3000);
  controls.target.set(0, 60, 0);
};

// ---------- 点击介绍 ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0, downY = 0;
canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
canvas.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickables, true);
  if (hits.length) {
    let o = hits[0].object;
    while (o && !o.userData.title) o = o.parent;
    if (o && o.userData.title) showCard(o.userData.title, o.userData.desc);
  }
});
function showCard(t, d) {
  document.getElementById('cardTitle').textContent = t;
  document.getElementById('cardDesc').textContent = d;
  document.getElementById('card').classList.add('show');
}
document.getElementById('cardClose').onclick = () => document.getElementById('card').classList.remove('show');

// ---------- 动画 ----------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  // 水面波浪
  if (lakePosAttr.pos) {
    const p = lakePosAttr.pos;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, Math.sin(x * 0.004 + t * 1.2) * 0.5 + Math.cos(z * 0.005 + t * 0.9) * 0.4);
    }
    p.needsUpdate = true;
    lakeMesh.geometry.computeVertexNormals();
  }
  clouds.rotation.y = t * 0.0015;
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.getElementById('loading').classList.add('hide');
