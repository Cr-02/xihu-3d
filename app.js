import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  makeBaochuTower, makeLeifengTower, makeLiuheTower, makeChenghuangGe,
  makeTemple, makeBellTower, makeShrine, makePavilion, makeBridge,
  makeDuanqiao, makeStoneArchBridge, makeWillow, buildLotusField,
} from './models.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 5, 30000);
camera.position.set(2600, 1900, 3300);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 60, 0);
controls.maxPolarAngle = Math.PI * 0.52;
controls.minDistance = 120;
controls.maxDistance = 12000;
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.4;

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x4a5a40, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 2.2);
sun.position.set(1800, 2800, 1200);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 200;
sun.shadow.camera.far = 15000;
sun.shadow.camera.left = -2200;
sun.shadow.camera.right = 2200;
sun.shadow.camera.top = 2200;
sun.shadow.camera.bottom = -2200;
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);
const amb = new THREE.AmbientLight(0xffffff, 0.15);
scene.add(amb);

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
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: satelliteTex, roughness: 1, metalness: 0 }));
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
buildTerrain();

// ---------- 湖面 ----------
const lakePosAttr = { pos: null, count: 0 };
function buildLake() {
  const shape = new THREE.Shape();
  lake.points.forEach(([x, z], i) => { i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z); });
  const geo = new THREE.ShapeGeometry(shape, 48);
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

// ---------- 通用：按地标放置 ----------
const clickables = [];
function enableShadows(obj) {
  obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}
function place(obj, key, desc) {
  const v = lms[key];
  if (!v) return;
  obj.position.set(v.x, v.h, v.z);
  obj.userData = { title: v.name, desc };
  enableShadows(obj);
  clickables.push(obj);
  scene.add(obj);
}
const D = (t) => lms[t] ? lms[t] : null;

// ---------- 塔 ----------
place(makeBaochuTower(), 'baochu_tower', '宝石山顶，始建于北宋，与雷峰塔隔湖相对。「保俶如美人，雷峰如老衲」。');
place(makeLeifengTower(), 'leifeng_tower', '夕照山上，五代吴越国建。白娘子被压雷峰塔的传说闻名，「雷峰夕照」十景之一。');
place(makeLiuheTower(), 'liuhe_tower', '钱塘江畔月轮山，北宋开宝年间建，九层砖木塔，「六和听涛」。');
place(makeChenghuangGe(), 'chenghuang_ge', '吴山之巅，斗拱飞檐，登阁可俯瞰西湖与杭城，「吴山天风」。');

// ---------- 寺庙 ----------
place(makeTemple(), 'lingyin_temple', '飞来峰下，东晋咸和年间古刹，江南禅宗名寺，「灵隐禅踪」。');
place(makeTemple(), 'jingci_temple', '南屏山慧日峰下，与雷峰塔相邻，五代吴越国建。');
place(makeBellTower(), 'nanping_wanzhong', '净慈寺钟楼，傍晚钟声回荡南屏山谷，「南屏晚钟」十景之一。');
place(makeShrine(), 'yuewang_miao', '祭祀民族英雄岳飞，北山街，「岳墓栖霞」。');
place(makeShrine(), 'qianwang_ci', '祭祀吴越国王钱镠，柳浪闻莺旁，「钱祠表忠」。');
place(makeShrine(), 'wansong_shuyuan', '凤凰山北，梁祝同窗求学之地。');

// ---------- 亭 ----------
place(makePavilion(), 'jixian_pavilion', '湖滨公园岸边，观赏西湖的经典亭榭。');
place(makePavilion(), 'pinghu_qiuyue', '白堤西端，秋夜湖平如镜、月影三潭，「平湖秋月」十景之一。');
place(makePavilion(), 'liulang_wenying', '清波门外，柳丝如浪、黄莺啼鸣，「柳浪闻莺」十景之一。');
place(makePavilion(), 'huagang_guanyu', '苏堤南端，花影鱼跃，「花港观鱼」十景之一。');
place(makePavilion(), 'quyuan_fenghe', '夏日荷花接天、荷香四溢，「曲院风荷」十景之一。');
place(makePavilion(), 'chuyangtai', '宝石山顶，观西湖日出胜地。');
place(makePavilion(), 'guozhuang', '西湖古典园林，引湖入宅，曲院风荷旁。');
place(makePavilion(), 'hupao', '虎跑泉，龙井茶配虎跑水，人称「西湖双绝」。');
place(makePavilion(), 'manlong_guiyu', '满觉陇桂花，秋日金桂飘香，「满陇桂雨」。');

// ---------- 山（山顶标记） ----------
place(makePavilion(), 'nan_gaofeng', '西湖群山西南高峰，海拔 257 米，「双峰插云」之一。');
place(makeBellTower(), 'bei_gaofeng', '西湖群山西北高峰，海拔 314 米，灵顺寺所在，「双峰插云」之一。');

// ---------- 桥 ----------
place(makeBridge(), 'changqiao', '雷峰塔下，梁山伯与祝英台十八相送之地。');

// ---------- 断桥残雪（专属精修：单孔石拱桥） ----------
{
  const v = D('duanqiao'), a = D('gushan');
  const angle = Math.atan2(a.x - v.x, a.z - v.z); // 桥面沿白堤方向
  const bridge = makeDuanqiao();
  bridge.rotation.y = angle;
  bridge.position.set(v.x, v.h, v.z);
  bridge.userData = {
    title: '断桥残雪',
    desc: '白堤东端的单孔石拱桥。冬日雪后，桥面阳处雪融、阴处残雪未消，远望若断，「断桥残雪」由此得名。白娘子与许仙亦在此雨中借伞相遇。',
    focus: true,
  };
  enableShadows(bridge);
  clickables.push(bridge);
  scene.add(bridge);
}

// ---------- 三潭印月（湖中三石塔） ----------
{
  const v = D('santan_yinyue');
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    const t = makeSmallStupa();
    t.position.set(Math.cos(a) * 60, 0, Math.sin(a) * 60);
    g.add(t);
  }
  g.position.set(v.x, v.h, v.z);
  g.userData = { title: v.name, desc: '湖中三座石塔，中秋夜塔身烛光映月，1 元纸币背面图案。' };
  enableShadows(g); clickables.push(g); scene.add(g);
}
function makeSmallStupa() {
  const g = new THREE.Group();
  const s = new THREE.MeshStandardMaterial({ color: 0xc8bfae, roughness: 0.9 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.8, 8), s); base.position.y = 0.4; g.add(base);
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 12), s); b1.position.y = 1.3; g.add(b1);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.0, 8), s); b2.position.y = 2.1; g.add(b2);
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 12), s); b3.position.y = 2.9; g.add(b3);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.2, 8), s); top.position.y = 3.8; g.add(top);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), s); tip.position.y = 4.5; g.add(tip);
  return g;
}

// ---------- 孤山（岛 + 西泠印社建筑群） ----------
{
  const v = D('gushan');
  const g = new THREE.Group();
  const pav = makePavilion();
  g.add(pav);
  const xl = D('xiling_yinshe');
  const hall = makeShrine();
  hall.position.set(xl.x - v.x, xl.h - v.h, xl.z - v.z);
  g.add(hall);
  g.position.set(v.x, v.h, v.z);
  g.userData = { title: '孤山', desc: '湖中最大岛屿，西泠印社、放鹤亭所在，林逋「梅妻鹤子」典故。' };
  enableShadows(g); clickables.push(g); scene.add(g);
}

// ---------- 阮公墩（湖中小岛） ----------
{
  const v = D('ruangong_dun');
  const g = new THREE.Group();
  const islet = new THREE.Mesh(new THREE.CylinderGeometry(60, 70, 3, 12), new THREE.MeshStandardMaterial({ color: 0x6a8a4a, roughness: 1 }));
  islet.position.y = -1.5; g.add(islet);
  const pav = makePavilion(); pav.scale.setScalar(0.7);
  g.add(pav);
  g.position.set(v.x, v.h, v.z);
  g.userData = { title: v.name, desc: '湖心绿岛，垂柳环碧，「阮墩环碧」。' };
  enableShadows(g); clickables.push(g); scene.add(g);
}

// ---------- 长堤通用 ----------
function makeCauseway(a, b, width, hMid, bridgeCount, title, desc) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 2.5, len), new THREE.MeshStandardMaterial({ color: 0x8a9a68, roughness: 0.95 }));
  deck.position.y = hMid - 1;
  g.add(deck);
  for (let i = 0; i < bridgeCount; i++) {
    const zLocal = -len / 2 + (i + 0.5) * (len / bridgeCount);
    const br = makeBridge();
    br.position.set(0, hMid, zLocal);
    g.add(br);
  }
  g.rotation.y = angle;
  g.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
  g.userData = { title, desc };
  enableShadows(g);
  clickables.push(g);
  scene.add(g);
}

// ---------- 堤边行道树（一柳一桃，InstancedMesh 高效） ----------
function plantCausewayTrees(len, width, hMid) {
  const grp = new THREE.Group();
  const step = 13;                    // 相邻株位间距
  const n = Math.floor(len / step);   // 沿堤株位数
  const off = width / 2 + 0.5;        // 距堤中心横向距离

  // 柳树
  const wTrunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 4.5, 6);
  const wTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.95 });
  const wCrownGeo = new THREE.SphereGeometry(2.1, 8, 6);
  const wCrownMat = new THREE.MeshStandardMaterial({ color: 0x7db356, roughness: 0.95 });
  const wBranchGeo = new THREE.CylinderGeometry(0.05, 0.12, 3.4, 4);
  const wBranchMat = new THREE.MeshStandardMaterial({ color: 0x8fbf5a, roughness: 0.95 });
  // 桃树
  const pTrunkGeo = new THREE.CylinderGeometry(0.26, 0.45, 4.0, 6);
  const pTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3421, roughness: 0.95 });
  const pCrownGeo = new THREE.SphereGeometry(1.8, 8, 6);
  const pCrownMat = new THREE.MeshStandardMaterial({ color: 0x4a7a3a, roughness: 0.95 });
  const pFlowerGeo = new THREE.SphereGeometry(0.3, 6, 5);
  const pFlowerMat = new THREE.MeshStandardMaterial({ color: 0xf5a0c0, roughness: 0.6 });

  const willowPos = [], peachPos = [];
  for (let i = 0; i < n; i++) {
    const z = -len / 2 + (i + 0.5) * step;
    const isWillow = (i % 2 === 0);
    for (const sx of [-1, 1]) {
      (isWillow ? willowPos : peachPos).push([sx * off, z]);
    }
  }
  const nW = willowPos.length, nP = peachPos.length;
  const BRANCHES = 11, FLOWERS = 9;

  const wTrunks = new THREE.InstancedMesh(wTrunkGeo, wTrunkMat, nW);
  const wCrowns = new THREE.InstancedMesh(wCrownGeo, wCrownMat, nW);
  const wBranches = new THREE.InstancedMesh(wBranchGeo, wBranchMat, nW * BRANCHES);
  const pTrunks = new THREE.InstancedMesh(pTrunkGeo, pTrunkMat, nP);
  const pCrowns = new THREE.InstancedMesh(pCrownGeo, pCrownMat, nP);
  const pFlowers = new THREE.InstancedMesh(pFlowerGeo, pFlowerMat, nP * FLOWERS);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();

  let bi = 0;
  for (let i = 0; i < nW; i++) {
    const [x, z] = willowPos[i];
    const s = 0.9 + Math.random() * 0.5;
    m4.makeScale(1, s, 1);
    m4.setPosition(x, hMid + 2.2 * s, z);
    wTrunks.setMatrixAt(i, m4);
    m4.makeScale(s, s * 1.2, s);
    m4.setPosition(x, hMid + 5.4 * s, z);
    wCrowns.setMatrixAt(i, m4);
    for (let k = 0; k < BRANCHES; k++) {
      const a = (k / BRANCHES) * Math.PI * 2 + Math.random() * 0.5;
      const rr = (0.8 + Math.random() * 1.3) * s;
      const bl = 1 + Math.random() * 0.6;
      v.set(x + Math.cos(a) * rr, hMid + 3.4 * s, z + Math.sin(a) * rr);
      sc.set(1, bl, 1);
      q.identity();
      m4.compose(v, q, sc);
      wBranches.setMatrixAt(bi++, m4);
    }
  }

  let fi = 0;
  for (let i = 0; i < nP; i++) {
    const [x, z] = peachPos[i];
    const s = 0.9 + Math.random() * 0.4;
    m4.makeScale(1, s, 1);
    m4.setPosition(x, hMid + 1.9 * s, z);
    pTrunks.setMatrixAt(i, m4);
    m4.makeScale(s, s, s);
    m4.setPosition(x, hMid + 4.8 * s, z);
    pCrowns.setMatrixAt(i, m4);
    for (let k = 0; k < FLOWERS; k++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.random() * 1.5 * s;
      const yy = hMid + (4.3 + (Math.random() - 0.5) * 1.6) * s;
      const fs = 0.7 + Math.random() * 0.8;
      v.set(x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr);
      sc.set(fs, fs, fs);
      q.identity();
      m4.compose(v, q, sc);
      pFlowers.setMatrixAt(fi++, m4);
    }
  }

  wTrunks.count = nW; wCrowns.count = nW; wBranches.count = bi;
  pTrunks.count = nP; pCrowns.count = nP; pFlowers.count = fi;
  for (const im of [wTrunks, wCrowns, wBranches, pTrunks, pCrowns, pFlowers]) {
    im.instanceMatrix.needsUpdate = true;
    grp.add(im);
  }
  return grp;
}

// ---------- 白堤（专属精修：石板路 + 路缘石 + 锦带桥 + 一柳一桃） ----------
function makeBaiDi(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const hMid = (a.h + b.h) / 2;
  const width = 14;
  const g = new THREE.Group();

  // 堤身（路基）
  const embank = new THREE.Mesh(
    new THREE.BoxGeometry(width + 2, 3.0, len),
    new THREE.MeshStandardMaterial({ color: 0x7a6a52, roughness: 1 })
  );
  embank.position.y = hMid - 1.5; g.add(embank);

  // 石板路面
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.35, len),
    new THREE.MeshStandardMaterial({ color: 0x9a9284, roughness: 0.95 })
  );
  road.position.y = hMid + 0.15; g.add(road);

  // 路缘石（两侧）
  for (const sx of [-width / 2 + 0.4, width / 2 - 0.4]) {
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.5, len),
      new THREE.MeshStandardMaterial({ color: 0x8a8274, roughness: 0.95 })
    );
    curb.position.set(sx, hMid + 0.3, 0); g.add(curb);
  }

  // 锦带桥（白堤中段偏断桥一侧）
  const bridge = makeStoneArchBridge();
  bridge.position.set(0, hMid, -len * 0.12);
  g.add(bridge);

  // 两侧行道树（一柳一桃）
  g.add(plantCausewayTrees(len, width, hMid));

  g.rotation.y = angle;
  g.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
  g.userData = {
    title: '白堤',
    desc: '白居易任杭州刺史时修筑，东起断桥、西至孤山，堤上一株杨柳一株桃。「断桥残雪」「平湖秋月」皆在此。',
  };
  enableShadows(g);
  clickables.push(g);
  scene.add(g);
  return g;
}

// 苏堤
{
  const a = D('sudi_north'), b = D('sudi_south');
  makeCauseway(a, b, 22, (a.h + b.h) / 2, 6, '苏堤',
    '北宋苏轼疏浚西湖、以葑泥筑成的长堤，六桥烟柳，长约 2.8 公里，「苏堤春晓」十景之首。');
}
// 白堤
{
  const a = D('duanqiao'), b = D('gushan');
  makeBaiDi(a, b);
}
// 杨公堤
{
  const a = D('yanggongdi_north'), b = D('yanggongdi_south');
  makeCauseway(a, b, 18, (a.h + b.h) / 2, 4, '杨公堤',
    '明代杨孟瑛主持筑堤，西湖西岸，串联六桥。');
}

// ---------- 荷花田 ----------
function lotusAt(key, flowers, radius) {
  const v = D(key);
  if (!v) return;
  const grp = buildLotusField(v.x, v.z, radius, flowers);
  grp.position.y = waterLevel;
  scene.add(grp);
}
lotusAt('quyuan_fenghe', 70, 160);   // 曲院风荷：大荷花田
lotusAt('liulang_wenying', 25, 80);
lotusAt('huagang_guanyu', 25, 90);
lotusAt('changqiao', 15, 60);
lotusAt('pinghu_qiuyue', 12, 50);

// ---------- 柳树 ----------
function plantWillows() {
  const spots = [];
  const lw = D('liulang_wenying');
  for (let i = 0; i < 22; i++) { // 柳浪闻莺
    spots.push([lw.x + (Math.random() - 0.5) * 260, lw.h + 0.5, lw.z + (Math.random() - 0.5) * 160]);
  }
  // 沿苏堤/白堤/杨公堤种柳
  const causeways = [
    [D('sudi_north'), D('sudi_south')],
    [D('yanggongdi_north'), D('yanggongdi_south')],
  ];
  for (const [a, b] of causeways) {
    const hMid = (a.h + b.h) / 2;
    for (let i = 0; i < 14; i++) {
      const t = Math.random();
      const x = a.x + (b.x - a.x) * t + (Math.random() - 0.5) * 20;
      const z = a.z + (b.z - a.z) * t;
      spots.push([x, hMid, z]);
    }
  }
  for (const [x, y, z] of spots) {
    const w = makeWillow();
    w.position.set(x, y, z);
    const sc = 0.8 + Math.random() * 0.6;
    w.scale.setScalar(sc);
    scene.add(w);
  }
}
plantWillows();

// ---------- 森林 ----------
function plantForest(count) {
  const trunkGeo = new THREE.CylinderGeometry(0.9, 1.2, 6, 5);
  const crownGeo = new THREE.ConeGeometry(4, 12, 7);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.95 }), count);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0x4a7a3a, roughness: 0.95 }), count);
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  const { nx, ny, x0, z0, dx, dz, heights } = terrain;
  let idx = 0, tries = 0;
  while (idx < count && tries < count * 30) {
    tries++;
    const i = Math.floor(Math.random() * nx);
    const j = Math.floor(Math.random() * ny);
    const h = heights[j * nx + i];
    if (h < waterLevel + 1) continue;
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
  scene.add(trunks, crowns);
}
plantForest(1500);

// ---------- 天空 / 云 / 星 ----------
scene.fog = new THREE.Fog(0xd8ecf7, 3000, 14000);
scene.background = new THREE.Color(0xd8ecf7);

const clouds = new THREE.Group();
{
  const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false });
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(120 + Math.random() * 160, 8, 6), cm);
      p.position.set((Math.random() - 0.5) * 500, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 300);
      p.scale.y = 0.4; c.add(p);
    }
    c.position.set((Math.random() - 0.5) * 9000, 2400 + Math.random() * 1000, (Math.random() - 0.5) * 9000);
    clouds.add(c);
  }
  scene.add(clouds);
}

const stars = new THREE.Points(
  new THREE.BufferGeometry(),
  new THREE.PointsMaterial({ color: 0xffffff, size: 30, sizeAttenuation: false, fog: false })
);
{
  const p = [];
  for (let i = 0; i < 400; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.5;
    const r = 14000;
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
  const v1 = D('baochu_tower'), v2 = D('leifeng_tower');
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
  camera.position.set(2600, 1900, 3300);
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
    if (o && o.userData.title) {
      if (o.userData.focus) enterDetail(o, o.userData.title, o.userData.desc);
      else showCard(o.userData.title, o.userData.desc);
    }
  }
});
function showCard(t, d) {
  document.getElementById('cardTitle').textContent = t;
  document.getElementById('cardDesc').textContent = d;
  document.getElementById('card').classList.add('show');
}
document.getElementById('cardClose').onclick = () => document.getElementById('card').classList.remove('show');

// ---------- 景点过渡动画（飞向 → 淡出 → 浮现景点） ----------
const fade = document.getElementById('fade');
const btnBack = document.getElementById('btnBack');
function hideCard() { document.getElementById('card').classList.remove('show'); }

function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

let flyAnim = null;
function flyTo(toPos, toTarget, duration, onDone) {
  const fromPos = camera.position.clone();
  const fromTarget = controls.target.clone();
  const start = performance.now();
  flyAnim = { fromPos, fromTarget, toPos, toTarget, start, duration, onDone };
  controls.autoRotate = false;
}

let detailMode = false;
let savedPos = null, savedTarget = null;

function enterDetail(obj, title, desc) {
  if (detailMode || flyAnim) return;
  detailMode = true;
  savedPos = camera.position.clone();
  savedTarget = controls.target.clone();
  const center = obj.position.clone(); center.y += 5;
  const dist = 90;
  const toPos = center.clone().add(new THREE.Vector3(dist * 0.7, dist * 0.5, dist * 0.8));
  const toTarget = center.clone();
  flyTo(toPos, toTarget, 1.15, () => {
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.1;
  });
  setTimeout(() => { fade.style.opacity = '1'; }, 550);
  setTimeout(() => {
    fade.style.opacity = '0';
    showCard(title, desc);
    btnBack.style.display = 'block';
  }, 1050);
}

function exitDetail() {
  if (!detailMode) return;
  detailMode = false;
  controls.autoRotate = false;
  fade.style.opacity = '1';
  setTimeout(() => {
    hideCard();
    btnBack.style.display = 'none';
    fade.style.opacity = '0';
    flyTo(savedPos, savedTarget, 1.15, () => {
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.4;
    });
  }, 380);
}
btnBack.addEventListener('click', exitDetail);

// ---------- 键盘移动 ----------
const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
// 屏幕方向键（按住移动）
function bindHold(id, code) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[code] = true; });
  el.addEventListener('pointerup', () => { keys[code] = false; });
  el.addEventListener('pointerleave', () => { keys[code] = false; });
  el.addEventListener('pointercancel', () => { keys[code] = false; });
}
bindHold('btnF', 'KeyW');
bindHold('btnB', 'KeyS');
bindHold('btnL', 'KeyA');
bindHold('btnR', 'KeyD');
const fwd = new THREE.Vector3();
const right = new THREE.Vector3();
const moveDir = new THREE.Vector3();

// ---------- 动画 ----------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;

  // 前进 / 后退 / 左右平移
  const speed = 300 * dt;
  fwd.subVectors(controls.target, camera.position); fwd.y = 0; fwd.normalize();
  right.crossVectors(fwd, camera.up).normalize();
  moveDir.set(0, 0, 0);
  if (keys['KeyW'] || keys['ArrowUp']) moveDir.addScaledVector(fwd, speed);
  if (keys['KeyS'] || keys['ArrowDown']) moveDir.addScaledVector(fwd, -speed);
  if (keys['KeyA'] || keys['ArrowLeft']) moveDir.addScaledVector(right, -speed);
  if (keys['KeyD'] || keys['ArrowRight']) moveDir.addScaledVector(right, speed);
  if (!detailMode && moveDir.lengthSq() > 0) {
    camera.position.add(moveDir);
    controls.target.add(moveDir);
  }

  // 过渡飞行动画
  if (flyAnim) {
    const k = Math.min((performance.now() - flyAnim.start) / flyAnim.duration, 1);
    const e = easeInOutCubic(k);
    camera.position.lerpVectors(flyAnim.fromPos, flyAnim.toPos, e);
    controls.target.lerpVectors(flyAnim.fromTarget, flyAnim.toTarget, e);
    if (k >= 1) {
      const done = flyAnim.onDone;
      flyAnim = null;
      if (done) done();
    }
  }

  // 太阳跟随相机，保证阴影始终在视野内
  sun.position.set(camera.position.x + 1800, camera.position.y + 2800, camera.position.z + 1200);
  sun.target.position.copy(controls.target);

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
