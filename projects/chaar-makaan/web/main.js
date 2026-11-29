// "Chaar Makaan" — FULL video engine (L1–L16, ~45.8 s, 28 shots).
// ENGINE V2: real GLB models + real textures + lit materials + sun shadows.
// Fresh world (never used before): empty plot + builder office + construction
// site / finished flats. Sets: plot (0,0,0) + office (+32,0,0) + site (-32,0,0).
// Boards ONLY — NO captions. NO wires anywhere (hard gate).
// LIVING TALLY: building rises floor by floor (L10→L11) + 4 flat-number plates
// appear one by one (L12) + 4 gold keys appear one by one (L13).
// SPINE: the AGREEMENT PAPER (cream + red seal) + the ₹1 CRORE plot board.
// Hero never speaks dialogue (voiceover); mouth stays closed.
// Env: morning (L1–4) → day (L5–10) → evening golden hour (L11–16).
// Contract: window.ready, window.renderFrame(f), window.assetReport.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as T from './toon.js';
import { idle, blinkAt, q, clamp, lerp } from './motion.js';
import * as Story from './story.js';
const { TOTAL, shotAt, camFor, HERO, CAST, BOARD_SHOTS, PROP_SHOTS, SPANS } = Story;

const W = 1080, H = 1920, FPS = 30;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xdfe8ee, 18, 95);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 300);
scene.add(camera);

const std = (o) => new THREE.MeshStandardMaterial(o);
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const cyl = (rt, rb, h, mat, seg = 14) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
function shadowed(m, cast = true, recv = true) { m.castShadow = cast; m.receiveShadow = recv; return m; }
function strut(a, b, r, mat) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = cyl(r, r, len, mat, 6);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
window.assetReport = { models: {}, textures: {}, errors: [] };

// ---------- LIGHTS — real sun + sky ----------
const sun = new THREE.DirectionalLight(0xffe8b8, 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0004;
scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0xe8f0f8, 0x8a7a6a, 1.0);
scene.add(hemi);
const fill = new THREE.DirectionalLight(0xffe0b8, 0.5);
fill.position.set(5, 6, 10); scene.add(fill);

// ---------- SKY — 3 gradients (morning/day/evening) + clouds + hills ----------
function skyTex(stops) {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
const SKIES = {
  morning: skyTex([[0, '#6a9fd0'], [0.5, '#a8c8e8'], [1, '#ffe0b0']]),
  day: skyTex([[0, '#4a8ac8'], [0.5, '#9ec8e8'], [1, '#e8f4f8']]),
  evening: skyTex([[0, '#c96a4a'], [0.55, '#f2a35e'], [1, '#ffe8c0']]),
};
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(130, 32, 16),
  new THREE.MeshBasicMaterial({ map: SKIES.morning, side: THREE.BackSide, fog: false }));
scene.add(skyMesh);
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff2c8, fog: false }));
sunDisc.position.set(-6, 11, -27); scene.add(sunDisc);
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, fog: true });
const clouds = [];
function cloudAt(x, y, z, s) {
  const g = new THREE.Group();
  for (const [dx, dy, dz, r] of [[0, 0, 0, 1.6], [-1.5, -0.2, 0.3, 1.1], [1.5, -0.15, -0.2, 1.2], [0.4, 0.35, 0, 1.0]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
    m.position.set(dx, dy, dz); m.scale.y = 0.45; g.add(m);
  }
  g.position.set(x, y, z); g.scale.setScalar(s); g.userData.bx = x; scene.add(g); clouds.push(g);
}
for (const cx of [-45, -28, -12, 4, 20, 36, 50]) cloudAt(cx, 20 + (cx % 3) * 2, -55 - Math.abs(cx % 5) * 3, 2.0 + (Math.abs(cx) % 3) * 0.4);
// FEEL: low, big clouds fill the lower sky in the wides (no empty blue band).
for (const cx of [-52, -34, -16, 10, 28, 44]) cloudAt(cx, 13 + (cx % 4), -48 - Math.abs(cx % 4) * 2, 2.6 + (Math.abs(cx) % 2) * 0.5);
const hillMat = std({ color: 0x4a5a42, roughness: 1 });
for (const [x, z, s] of [[-38, -52, 30], [-12, -56, 36], [14, -54, 34], [40, -50, 28], [0, -64, 42], [-58, -38, 22], [58, -40, 24]]) {
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hillMat);
  h.scale.set(s, s * 0.14, s * 0.45); h.position.set(x, -0.5, z); h.receiveShadow = true; scene.add(h);
}
// Distant city skyline — FEEL: no empty sky in the wides; a real sheher
// sits on the horizon behind every set (muted blue-grey + teal blocks).
const skylineTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#7a8a9a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a4a5a';
  for (let y = 12; y < h; y += 16) for (let x = 8; x < w; x += 18) g.fillRect(x, y, 9, 7);
});
const skylineMat = std({ map: skylineTex, roughness: 1 });
for (const [x, z, w, hgt, d] of [[-52, -48, 10, 9, 6], [-38, -52, 8, 12, 6], [-24, -48, 11, 8, 6], [-10, -54, 9, 14, 6], [4, -50, 12, 10, 6], [18, -54, 8, 13, 6], [32, -50, 11, 9, 6], [46, -52, 9, 11, 6], [58, -48, 10, 8, 6], [-62, -44, 8, 7, 6], [66, -46, 8, 10, 6]]) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), skylineMat);
  b.position.set(x, hgt / 2 - 0.5, z); scene.add(b);
}
const birdMat = new THREE.MeshBasicMaterial({ color: 0x3a3230, fog: false });
const birds = [];
for (const [bx, by, bz] of [[-38, 11, -20], [-6, 12.5, -22], [26, 10.5, -18], [44, 12, -24], [-20, 9.5, -15], [12, 13, -26]]) {
  const b = new THREE.Group();
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.08), birdMat);
  w1.rotation.z = 0.5; w1.position.x = -0.19; b.add(w1);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.08), birdMat);
  w2.rotation.z = -0.5; w2.position.x = 0.19; b.add(w2);
  b.position.set(bx, by, bz); b.userData.bx = bx; b.userData.by = by; scene.add(b); birds.push(b);
}

// ---------- ENV: light = time ----------
const SET_CENTER = { plot: [0, 0, 0], office: [32, 0, 0], site: [-32, 0, 0] };
const ENVS = {
  morning: { fog: [0xdfe8ee, 18, 95], hemi: [0xe8f0f8, 0x8a7a6a, 1.0], sun: [0xffe8b8, 1.7, 10, 12, 8], exp: 1.1, sunDisc: [-8, 12, -60, 0xfff2c8, 1.0] },
  day: { fog: [0xd8e8f0, 18, 95], hemi: [0xffffff, 0x9a8a7a, 1.15], sun: [0xfff2e0, 1.9, 5, 16, 4], exp: 1.12, sunDisc: [6, 16, -60, 0xffffff, 0.9] },
  evening: { fog: [0xe8c098, 16, 85], hemi: [0xffe0b8, 0x8a6a4a, 0.95], sun: [0xff8a3d, 1.8, -12, 5, 6], exp: 1.12, sunDisc: [-16, 7, -60, 0xffb060, 1.2] },
};
const applyEnv = (env, set) => {
  const E = ENVS[env] || ENVS.evening;
  const C = SET_CENTER[set] || [0, 0, 0];
  scene.fog.color.set(E.fog[0]); scene.fog.near = E.fog[1]; scene.fog.far = E.fog[2];
  hemi.intensity = E.hemi[2]; hemi.color.set(E.hemi[0]); hemi.groundColor.set(E.hemi[1]);
  sun.intensity = E.sun[1]; sun.color.set(E.sun[0]);
  sun.position.set(C[0] + E.sun[2], E.sun[3], C[2] + E.sun[4]);
  sun.target.position.set(C[0], 0, C[2]); sun.target.updateMatrixWorld();
  renderer.toneMappingExposure = E.exp;
  skyMesh.material.map = SKIES[env] || SKIES.evening; skyMesh.material.needsUpdate = true;
  sunDisc.position.set(C[0] + E.sunDisc[0], E.sunDisc[1], C[2] + E.sunDisc[2]);
  sunDisc.material.color.set(E.sunDisc[3]); sunDisc.scale.setScalar(E.sunDisc[4] || 1);
};

// ---------- TEXTURE + MODEL LOADING ----------
const texLoader = new THREE.TextureLoader();
function loadTex(key, file, rx = 1, ry = 1) {
  return new Promise((resolve) => {
    texLoader.load(file, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry); t.anisotropy = 4;
      window.assetReport.textures[key] = { file, ok: true }; resolve(t);
    }, undefined, () => {
      window.assetReport.textures[key] = { file, ok: false };
      window.assetReport.errors.push('texture failed: ' + file); resolve(null);
    });
  });
}
const gltf = new GLTFLoader();
async function loadModel(key, file) {
  try {
    const g = await gltf.loadAsync(file);
    const bbox = new THREE.Box3().setFromObject(g.scene);
    const size = bbox.getSize(new THREE.Vector3());
    window.assetReport.models[key] = { file, ok: true, size: [size.x.toFixed(2), size.y.toFixed(2), size.z.toFixed(2)] };
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g.scene;
  } catch (e) {
    window.assetReport.models[key] = { file, ok: false, error: String(e.message || e) };
    window.assetReport.errors.push('model failed: ' + file + ' — ' + (e.message || e));
    return null;
  }
}
const fallbackMat = (color) => std({ color, roughness: 0.95 });

// ---------- GROUPS ----------
const plotGroup = new THREE.Group(); scene.add(plotGroup);
const officeGroup = new THREE.Group(); scene.add(officeGroup);
const siteGroup = new THREE.Group(); scene.add(siteGroup);
const buildFloors = [];   // {grp, idx} — construction progress (L10→L11)
const flatPlates = [];    // 4 flat-number plates, appear one by one (L12)
const goldKeys = [];      // 4 gold keys on the keys board, appear one by one (L13)
let croreBoard, rateBoard, finalBoard, keysBoard;
let agreePaperDesk, agreePaperHeld;
let buildSpan = SPANS.build, platesSpan = SPANS.plates, keysSpan = SPANS.keys;
let foundPit, foundBricks, scaffoldGroup, finishedGroup, craneHook, keyTable;
let mixerDrum, craneCable, doorPivot;

// ---------- BOARDS ----------
function fitFont(g, text, px, maxW, weight = 'bold') {
  let s = px;
  g.font = `${weight} ${s}px sans-serif`;
  while (g.measureText(text).width > maxW && s > 20) { s -= 4; g.font = `${weight} ${s}px sans-serif`; }
  return s;
}
function boardMesh(w, h, lines, sub) {
  const t = canvasTex(512, 320, (g) => {
    g.fillStyle = '#123524'; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = '#e8c84a'; g.lineWidth = 10; g.strokeRect(14, 14, 484, 292);
    g.textAlign = 'center'; g.fillStyle = '#f2d81c';
    fitFont(g, lines[0], 88, 460); g.fillText(lines[0], 256, 128);
    g.fillStyle = '#f2e2c8'; fitFont(g, lines[1], 54, 460); g.fillText(lines[1], 256, 212);
    if (sub) { g.font = 'bold 38px sans-serif'; g.fillText(sub, 256, 272); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: t, roughness: 0.85 }));
  m.castShadow = true; return m;
}
function boardOnPosts(parent, w, h, lines, sub, x, y, z, rotY = 0) {
  const grp = new THREE.Group(); parent.add(grp);
  const m = boardMesh(w, h, lines, sub); m.position.set(x, y, z); m.rotation.y = rotY; grp.add(m);
  const postMat = std({ color: 0x5a4632, roughness: 0.9 });
  const postH = Math.max(0.2, y - h / 2);
  const dx = Math.cos(rotY), dz = -Math.sin(rotY);
  for (const s of [-1, 1]) {
    const p = shadowed(box(0.09, postH, 0.09, postMat));
    p.position.set(x + s * (w / 2 - 0.12) * dx, postH / 2, z + s * (w / 2 - 0.12) * dz); grp.add(p);
  }
  return grp;
}
function plateMesh(text) {
  const plateTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#1e6a6a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8c84a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#ffffff'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center';
    g.fillText(text, w / 2, 84);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.28), std({ map: plateTex, roughness: 0.7 }));
  m.castShadow = true; return m;
}
function keyMesh() {
  const grp = new THREE.Group();
  const gold = std({ color: 0xd8a020, metalness: 0.7, roughness: 0.35 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 8, 16), gold);
  ring.position.set(0, 0.14, 0); grp.add(ring);
  const shaft = shadowed(box(0.05, 0.3, 0.03, gold)); shaft.position.set(0, -0.06, 0); grp.add(shaft);
  for (const ty of [-0.16, -0.11]) {
    const tooth = box(0.09, 0.04, 0.03, gold); tooth.position.set(0.05, ty, 0); grp.add(tooth);
  }
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return grp;
}

// ---------- WORLD BUILD ----------
async function buildWorld() {
  const [brickT, plasterT, woodT, dirtT, stoneT] = await Promise.all([
    loadTex('brick', 'assets/textures/brick-wall_1k.jpg', 2, 1),
    loadTex('plaster', 'assets/textures/plaster-wall_1k.jpg', 2, 1),
    loadTex('wood', 'assets/textures/wood-planks_1k.jpg', 1, 1),
    loadTex('dirt', 'assets/textures/dirt-ground_1k.jpg', 12, 8),
    loadTex('stone', 'assets/textures/stone-floor-tiles_1k.jpg', 4, 3),
  ]);
  const brickMat = brickT ? std({ map: brickT, roughness: 0.9 }) : fallbackMat(0xa8542f);
  const plasterMat = plasterT ? std({ map: plasterT, roughness: 0.95 }) : fallbackMat(0xcbb49a);
  const woodMat = woodT ? std({ map: woodT, roughness: 0.8 }) : fallbackMat(0x8a6a3a);
  const stoneMat = stoneT ? std({ map: stoneT, roughness: 0.9 }) : fallbackMat(0xcbb894);
  const dirtMat = dirtT ? std({ map: dirtT, roughness: 1 }) : fallbackMat(0x9a7a52);

  // ground — real dirt, big enough for all 3 sets
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 110), dirtMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -12); ground.receiveShadow = true; scene.add(ground);

  const grassModel = await loadModel('grass', 'assets/models/grass-tuft.glb');
  const rockS = await loadModel('rockSmall', 'assets/models/rock-small.glb');
  const rockL = await loadModel('rockLarge', 'assets/models/rock-large.glb');
  const treeModel = await loadModel('tree', 'assets/models/tree.glb');
  const basketModel = await loadModel('basket', 'assets/models/basket.glb');
  const tableModel = await loadModel('stallTable', 'assets/models/stall-table.glb');

  // ================= PLOT (origin) — empty, dusty, boundary-walled =================
  const pathMat = std({ color: 0x9c7c54, roughness: 1 });
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 16), pathMat);
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.015, -1); path.receiveShadow = true; plotGroup.add(path);
  // path-edge dressing — tufts + stones straddle the path so the foreground
  // is never a bare tan runway (FEEL fix, round 2)
  if (grassModel) {
    for (const [gx, gz, gs] of [[-1.1, 4.2, 1.0], [1.2, 3.6, 0.9], [-1.0, 2.6, 1.1], [1.1, 2.2, 0.8], [-1.2, 0.6, 0.9], [1.0, 0.2, 1.0]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2; g.scale.setScalar(gs); plotGroup.add(g);
    }
  }
  if (rockS) for (const [rx, rz] of [[-1.3, 3.2], [1.4, 1.4], [-1.2, -0.6]]) {
    const r = rockS.clone(); r.position.set(rx, 0, rz); r.rotation.y = Math.random() * 3; plotGroup.add(r);
  }
  // low boundary wall — GREEN-tinted plaster (FEEL palette: this world is
  // green-brown, NOT Solar's gold/brown field). Front + sides, back open.
  const wallMat = plasterT ? std({ map: plasterT, color: 0x8aa078, roughness: 0.95 }) : fallbackMat(0x7a8a6a);
  const bwFront = shadowed(box(9, 0.6, 0.3, wallMat)); bwFront.position.set(0, 0.3, 5.2); plotGroup.add(bwFront);
  for (const sx of [-4.5, 4.5]) {
    const sw = shadowed(box(0.3, 0.9, 10.5, wallMat)); sw.position.set(sx, 0.45, 0.2); plotGroup.add(sw);
  }
  // gate gap in the front wall (hero walks in through it) + two gate pillars
  const pilMat = std({ color: 0x8a7a5a, roughness: 0.9 });
  for (const px of [-1.1, 1.1]) {
    const pil = shadowed(box(0.4, 1.3, 0.4, pilMat)); pil.position.set(px, 0.65, 5.2); plotGroup.add(pil);
    const cap = shadowed(box(0.5, 0.12, 0.5, std({ color: 0x5a4632, roughness: 0.9 }))); cap.position.set(px, 1.35, 5.2); plotGroup.add(cap);
  }
  // dry cracked patches — the plot is barren
  const crackMat = std({ color: 0x8a6a42, roughness: 1 });
  for (const [x, z, sx, sz, r] of [[-1.5, 3.0, 0.42, 0.21, 0.4], [1.2, 2.2, 0.33, 0.18, -0.3], [0.3, 4.2, 0.54, 0.24, 0.1], [-2.6, 1.2, 0.3, 0.15, 0.8], [2.4, 0.8, 0.39, 0.18, -0.6]]) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(1, 20), crackMat);
    c.rotation.x = -Math.PI / 2; c.rotation.z = r; c.scale.set(sx, sz, 1);
    c.position.set(x, 0.02, z); c.receiveShadow = true; plotGroup.add(c);
  }
  // boundary stones along the front edge (the plot is MEASURABLE — countable)
  const stoneBMat = std({ color: 0x9a938a, roughness: 0.95 });
  for (let x = -8; x <= 8; x += 2) {
    if (Math.abs(x) < 3) continue;
    const s = shadowed(box(0.35, 0.45, 0.25, stoneBMat));
    s.position.set(x, 0.22, 5.2); s.rotation.y = (x % 3) * 0.2; plotGroup.add(s);
  }
  // one big tree at the plot corner (shade + depth) + tufts + rocks (foreground dressed)
  if (treeModel) { const t = treeModel.clone(); t.position.set(-3.6, 0, -3.8); t.scale.setScalar(1.4); plotGroup.add(t); }
  if (grassModel) {
    for (let i = 0; i < 30; i++) {
      const g = grassModel.clone();
      let gx = -4.2 + Math.random() * 8.4, gz = -4 + Math.random() * 9;
      if (Math.abs(gx) < 1.2 && gz > -2 && gz < 6) gx = gx < 0 ? -2.2 : 2.2;
      g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2;
      g.scale.setScalar(0.6 + Math.random() * 0.5); plotGroup.add(g);
    }
    for (const [gx, gz, gs] of [[-3.2, 5.0, 1.0], [3.4, 4.6, 0.9], [-4.5, 6.0, 1.1], [2.8, 6.2, 0.8], [-2.6, 3.4, 0.9], [4.2, 3.2, 1.0], [1.8, -1.4, 1.2], [2.9, -1.2, 1.2]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2; g.scale.setScalar(gs); plotGroup.add(g);
    }
  }
  if (rockS) for (const [x, z] of [[-4.0, 3.5], [4.2, 2.0], [-3.5, -4.5], [4.0, -3.0], [2.5, -1.4, 0.7]]) {
    const r = rockS.clone(); r.position.set(x, 0, z); r.rotation.y = Math.random() * 3; plotGroup.add(r);
  }
  if (rockL) { const r = rockL.clone(); r.position.set(4.0, 0, -4.2); r.rotation.y = 1.2; plotGroup.add(r); }
  // neighbour houses peeking over the side walls (a real mohalla, not a void)
  // FEEL palette: teal + green houses, never Solar's terracotta/brown.
  const houseMat1 = std({ color: 0x4a7a8a, roughness: 0.95 });
  const houseMat2 = std({ color: 0x5a8a6a, roughness: 0.95 });
  for (const [hx, hz, hm, hw] of [[-9.0, -6, 3.2, 3.0, houseMat1], [7.5, -4, 3.8, 3.4, houseMat2], [-9.5, -10, 2.8, 2.6, houseMat2]]) {
    const hh = shadowed(box(hw, hm, 2.5, hm)); hh.position.set(hx, hm / 2, hz); plotGroup.add(hh);
    const roof = shadowed(box(hw + 0.4, 0.15, 2.9, std({ color: 0xb06a48, roughness: 0.85 })));
    roof.position.set(hx, hm + 0.07, hz); plotGroup.add(roof);
  }
  // street poles + WIRES pole-to-pole (FEEL density; both ends attached —
  // never mid-air). Two wooden poles at the back of the plot, two wires.
  const poleMat = std({ color: 0x4a3a28, roughness: 0.9 });
  for (const px of [-7, 7]) {
    const p = shadowed(cyl(0.09, 0.12, 5.2, poleMat, 8)); p.position.set(px, 2.6, -8); plotGroup.add(p);
    const cross = shadowed(box(1.6, 0.1, 0.1, poleMat)); cross.position.set(px, 4.9, -8); plotGroup.add(cross);
  }
  const wireMat = std({ color: 0x2a201a, roughness: 0.9 });
  plotGroup.add(strut(new THREE.Vector3(-7, 4.9, -8), new THREE.Vector3(7, 4.9, -8), 0.015, wireMat));
  plotGroup.add(strut(new THREE.Vector3(-7, 4.55, -8), new THREE.Vector3(7, 4.55, -8), 0.015, wireMat));
  // ---------- BOARDS (plot) — ₹1 CRORE sign, the spine's opening image ----------
  croreBoard = boardOnPosts(plotGroup, 1.4, 0.9, ['₹1 CRORE', 'PLOT'], null, 1.2, 1.35, -4.0, -0.05);

  // ================= BUILDER OFFICE (+32) — warm wood/brick =================
  const OX = 32;
  const court = new THREE.Mesh(new THREE.PlaneGeometry(8, 5.5), stoneMat);
  court.rotation.x = -Math.PI / 2; court.position.set(OX, 0.02, 0.8); court.receiveShadow = true; officeGroup.add(court);
  const wallLow = shadowed(box(9, 1.4, 0.3, plasterT ? std({ map: plasterT, color: 0x6a7a8a, roughness: 0.95 }) : fallbackMat(0x6a7a8a))); wallLow.position.set(OX, 0.7, -2.5); officeGroup.add(wallLow);
  const wallUp = shadowed(box(9, 1.7, 0.3, plasterT ? std({ map: plasterT, color: 0x8a9ab0, roughness: 0.95 }) : fallbackMat(0x8a9ab0))); wallUp.position.set(OX, 2.25, -2.5); officeGroup.add(wallUp);
  for (const sx of [-4.5, 4.5]) {
    const sw = shadowed(box(0.3, 3.1, 6.5, plasterT ? std({ map: plasterT, color: 0x8a9ab0, roughness: 0.95 }) : fallbackMat(0x8a9ab0))); sw.position.set(OX + sx, 1.55, 0.6); officeGroup.add(sw);
  }
  const roof = shadowed(box(9.6, 0.16, 1.2, std({ color: 0x5a6a7a, roughness: 0.85 })));
  roof.position.set(OX, 3.15, -2.9); roof.rotation.z = 0.04; officeGroup.add(roof);
  const roofLight = new THREE.PointLight(0xffd9a0, 2.5, 7, 1.2);
  roofLight.position.set(OX, 2.55, 0.2); officeGroup.add(roofLight);
  // window — lit warm glass (same recipe as Solar: glass IN FRONT of the frame)
  const winGlassTex = canvasTex(128, 160, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffd27a'); gr.addColorStop(0.55, '#ff9e4a'); gr.addColorStop(1, '#e07b2e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,0.35)';
    g.beginPath(); g.moveTo(16, h); g.lineTo(66, 0); g.lineTo(88, 0); g.lineTo(38, h); g.closePath(); g.fill();
    g.fillStyle = 'rgba(74,58,40,0.9)'; g.fillRect(60, 0, 8, h); g.fillRect(0, 76, w, 8);
  });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9),
    std({ map: winGlassTex, emissive: 0xffc85a, emissiveIntensity: 0.35, emissiveMap: winGlassTex, roughness: 0.4 }));
  winGlass.position.set(OX - 0.8, 1.6, -2.30); officeGroup.add(winGlass);
  const winFrame = shadowed(box(0.85, 1.05, 0.06, woodMat)); winFrame.position.set(OX - 0.8, 1.6, -2.36); officeGroup.add(winFrame);
  // desk (real GLB) + blueprint roll + pen
  let tableTopY = 0.85;
  if (tableModel) {
    tableTopY = 0.55;
    const t = tableModel.clone(); t.position.set(OX, 0, 0.6); officeGroup.add(t);
  } else {
    const top = shadowed(box(2.2, 0.08, 1.0, woodMat)); top.position.set(OX, 0.85, 0.6); officeGroup.add(top);
    for (const [lx, lz] of [[-1.0, -0.4], [1.0, -0.4], [-1.0, 0.4], [1.0, 0.4]]) {
      const leg = shadowed(box(0.08, 0.85, 0.08, woodMat)); leg.position.set(OX + lx, 0.42, 0.6 + lz); officeGroup.add(leg);
    }
  }
  const bpMat = std({ color: 0xe8e4d8, roughness: 0.9 });
  const bp = shadowed(cyl(0.07, 0.07, 0.9, bpMat, 10)); bp.rotation.z = Math.PI / 2; bp.rotation.y = 0.4;
  bp.position.set(OX + 0.7, tableTopY + 0.08, 0.35); officeGroup.add(bp);
  const penMat = std({ color: 0x1e3a5f, roughness: 0.5 });
  const pen = shadowed(cyl(0.015, 0.015, 0.22, penMat, 6)); pen.rotation.z = Math.PI / 2; pen.rotation.y = -0.5;
  pen.position.set(OX - 0.35, tableTopY + 0.06, 0.75); officeGroup.add(pen);
  // agreement paper — white sheet + canvas text + red stamp (SPINE)
  const agreeTex = canvasTex(256, 180, (g, w, h) => {
    g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#241726'; g.textAlign = 'center';
    g.font = 'bold 30px sans-serif'; g.fillText('AGREEMENT', w / 2, 44);
    g.font = 'bold 24px sans-serif'; g.fillText('JOINT DEVELOPMENT', w / 2, 82);
    g.strokeStyle = '#b8322f'; g.lineWidth = 5; g.beginPath(); g.arc(196, 132, 30, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#b8322f'; g.font = 'bold 18px sans-serif'; g.fillText('SEAL', 196, 138);
    g.strokeStyle = '#241726'; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(30, 118 + i * 14); g.lineTo(150, 118 + i * 14); g.stroke(); }
  });
  agreePaperDesk = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), std({ map: agreeTex, roughness: 0.9 }));
  agreePaperDesk.rotation.x = -Math.PI / 2; agreePaperDesk.position.set(OX - 0.7, tableTopY + 0.06, 0.85);
  agreePaperDesk.castShadow = true; officeGroup.add(agreePaperDesk);
  // Held agreement paper — must appear in office (s15a is site; held paper is
  // site s15b + s16a) so it lives on the SCENE, like Solar's held lease paper.
  agreePaperHeld = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), std({ map: agreeTex, roughness: 0.9, side: THREE.DoubleSide }));
  agreePaperHeld.position.set(OX, 1.5, 1.3); agreePaperHeld.rotation.set(-0.15, 0, 0);
  agreePaperHeld.visible = false; scene.add(agreePaperHeld);
  // office rate board — wall-mounted, clear of the window (30.85..31.55 rel OX-0.8)
  rateBoard = new THREE.Group(); officeGroup.add(rateBoard);
  const rb = boardMesh(1.7, 0.95, ['10 FLAT', '₹45 LAKH EACH'], null);
  rb.position.set(OX - 2.6, 1.6, -2.28); rateBoard.add(rb);
  // office chairs (simple wooden stools, bases on the floor)
  for (const [cx, cz] of [[OX - 1.2, 1.6], [OX + 1.2, 1.6]]) {
    const seat = shadowed(box(0.45, 0.07, 0.45, woodMat)); seat.position.set(cx, 0.48, cz); officeGroup.add(seat);
    for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
      const leg = shadowed(box(0.05, 0.48, 0.05, woodMat)); leg.position.set(cx + lx, 0.24, cz + lz); officeGroup.add(leg);
    }
  }
  if (basketModel) {
    const b = basketModel.clone(); b.position.set(OX - 2.8, 0.06, 2.4); officeGroup.add(b);
  }
  // wall clock — office life (face + hands, static)
  const clockTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f5efdc'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#241726'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#241726';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50, 3, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#241726'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(92, 70); g.stroke();
  });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), std({ map: clockTex, roughness: 0.8 }));
  clock.position.set(OX + 2.6, 2.1, -2.32); officeGroup.add(clock);
  // blueprint poster — FEEL: the office wall above the desk is not blank
  const bpTex = canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#274b8f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#cfe0f8'; g.lineWidth = 3;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.beginPath(); g.moveTo(14, 70); g.lineTo(w - 14, 70); g.moveTo(14, 126); g.lineTo(w - 14, 126);
    g.moveTo(96, 14); g.lineTo(96, h - 14); g.moveTo(170, 14); g.lineTo(170, h - 14); g.stroke();
    g.fillStyle = '#ffffff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center';
    g.fillText('SITE PLAN', w / 2, 52);
  });
  const bpPoster = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.68), std({ map: bpTex, roughness: 0.85 }));
  bpPoster.position.set(OX - 2.6, 2.55, -2.32); officeGroup.add(bpPoster);

  // ================= CONSTRUCTION SITE (-32) — grey concrete, yellow crane =================
  const SX = -32;
  // concrete pad — the site's cool grey palette (PLOT is dusty gold,
  // OFFICE is warm brick, SITE is cool grey + safety yellow).
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), std({ color: 0x878d96, roughness: 0.95 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(SX, 0.02, -1.5); pad.receiveShadow = true; siteGroup.add(pad);
  // dug foundation pit (L10: plot khuda pada) — dark hole + piled earth beside it
  const pitMat = std({ color: 0x5a4028, roughness: 1 });
  foundPit = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 2.6), pitMat);
  foundPit.position.set(SX, 0.06, -3.0); foundPit.receiveShadow = true; siteGroup.add(foundPit);
  const earthMat = std({ color: 0x8a6a42, roughness: 1 });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), earthMat);
  earth.scale.set(1.8, 0.55, 1.1); earth.position.set(SX + 3.4, 0.1, -3.0); earth.receiveShadow = true; siteGroup.add(earth);
  const earth2 = earth.clone(); earth2.scale.set(1.2, 0.4, 0.9); earth2.position.set(SX - 3.4, 0.08, -3.2); siteGroup.add(earth2);
  // brick stacks (real bricks, countable rows) + cement bags
  const brickM = std({ color: 0xa8542f, roughness: 0.9 });
  foundBricks = new THREE.Group(); siteGroup.add(foundBricks);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const b = shadowed(box(0.42, 0.14, 0.2, brickM));
    b.position.set(SX - 3.6 + c * 0.46, 0.07 + r * 0.15, 1.8 + (r % 2) * 0.05); foundBricks.add(b);
  }
  const bagMat = std({ color: 0x9a9a92, roughness: 1 });
  for (const [bx, bz] of [[SX + 3.8, 1.6], [SX + 3.8, 2.1], [SX + 3.3, 1.85]]) {
    const bag = shadowed(box(0.6, 0.28, 0.4, bagMat)); bag.position.set(bx, 0.14, bz); bag.rotation.y = 0.3; siteGroup.add(bag);
  }
  // ---------- THE BUILDING — 3 floors rise one by one (L10→L11) ----------
  const concMat = std({ color: 0xcfc8b8, roughness: 0.95 });
  const concMat2 = std({ color: 0xbfb8a8, roughness: 0.95 });
  const winLitMat = std({ color: 0x2a3a4a, emissive: 0xffc85a, emissiveIntensity: 0.55, roughness: 0.4 });
  const winDarkMat = std({ color: 0x3a4a5a, roughness: 0.4 });
  const slabMat = std({ color: 0x8a8f96, roughness: 0.9 });
  finishedGroup = new THREE.Group(); siteGroup.add(finishedGroup);
  const floorYs = [0, 2.2, 4.4];
  for (let fi = 0; fi < 3; fi++) {
    const fg = new THREE.Group();
    const fy = floorYs[fi];
    const wall = shadowed(box(5.2, 2.2, 0.3, fi % 2 ? concMat2 : concMat));
    wall.position.set(SX, fy + 1.1, -5.2); fg.add(wall);
    const winXs = fi === 0 ? [-1.6, 1.6] : [-1.6, 0, 1.6];
    for (const wx of winXs) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.1), fi === 2 ? winDarkMat : winLitMat);
      win.position.set(SX + wx, fy + 1.25, -5.03); fg.add(win);
      const sill = shadowed(box(0.95, 0.08, 0.1, slabMat)); sill.position.set(SX + wx, fy + 0.66, -5.0); fg.add(sill);
    }
    if (fi === 0) {
      // ground-floor entrance — TEAL door on a hinge; it OPENS during L13
      // (the handover: "doors opening", not a before/after jump).
      const frame = shadowed(box(1.05, 2.0, 0.1, slabMat)); frame.position.set(SX, 1.0, -5.04); fg.add(frame);
      doorPivot = new THREE.Group(); doorPivot.position.set(SX - 0.45, 0, -4.98); fg.add(doorPivot);
      const door = shadowed(box(0.88, 1.9, 0.07, std({ color: 0x1e6a6a, roughness: 0.6 })));
      door.position.set(0.45, 0.95, 0); doorPivot.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std({ color: 0xd8a020, metalness: 0.7, roughness: 0.35 }));
      knob.position.set(0.78, 0.95, 0.06); doorPivot.add(knob);
      const step = shadowed(box(1.2, 0.12, 0.5, slabMat)); step.position.set(SX, 0.06, -4.7); fg.add(step);
    }
    const slab = shadowed(box(5.6, 0.18, 1.0, slabMat)); slab.position.set(SX, fy + 2.2, -5.2); fg.add(slab);
    if (fi === 2) {
      const roofB = shadowed(box(5.8, 0.16, 1.2, std({ color: 0x6a4a3a, roughness: 0.85 })));
      roofB.position.set(SX, fy + 2.35, -5.2); fg.add(roofB);
      // water tank on the roof (every Indian building has one) — base ON the roof
      const tank = shadowed(cyl(0.45, 0.45, 0.9, std({ color: 0x2a2a2a, roughness: 0.8 }), 12));
      tank.position.set(SX + 1.8, fy + 2.9, -5.2); fg.add(tank);
    }
    fg.visible = false; finishedGroup.add(fg);
    buildFloors.push({ grp: fg, idx: fi });
  }
  // flat-number plates on the facade — 101/102 ground, 201/202 first floor
  const plateDefs = [['101', -1.6, 0.55], ['102', 1.6, 0.55], ['201', -1.6, 2.75], ['202', 1.6, 2.75]];
  for (const [txt, px, py] of plateDefs) {
    const pm = plateMesh(txt);
    pm.position.set(SX + px, py, -5.0); pm.visible = false;
    siteGroup.add(pm); flatPlates.push(pm);
  }
  // scaffolding — SAFETY ORANGE (FEEL palette); poles touch the ground,
  // planks connect pole to pole (NO mid-air ends)
  scaffoldGroup = new THREE.Group(); siteGroup.add(scaffoldGroup);
  const scafMat = std({ color: 0xc2702a, roughness: 0.9 });
  for (const px of [-2.9, -0.9, 1.1, 3.1]) {
    const pole = shadowed(cyl(0.05, 0.05, 4.6, scafMat, 6));
    pole.position.set(SX + px, 2.3, -4.3); scaffoldGroup.add(pole);
  }
  for (const py of [1.1, 2.3, 3.5, 4.5]) {
    scaffoldGroup.add(strut(new THREE.Vector3(SX - 2.9, py, -4.3), new THREE.Vector3(SX + 3.1, py, -4.3), 0.03, scafMat));
  }
  for (const py of [2.3, 4.5]) {
    const plank = shadowed(box(6.2, 0.08, 0.5, woodMat)); plank.position.set(SX + 0.1, py, -4.3); scaffoldGroup.add(plank);
  }
  // crane — yellow tower + jib; cable runs jib-tip DOWN to a concrete block
  // ON THE GROUND (both ends attached — never mid-air).
  const craneMat = std({ color: 0xe8a020, metalness: 0.3, roughness: 0.5 });
  const crane = new THREE.Group(); siteGroup.add(crane);
  const tower = shadowed(box(0.5, 7.5, 0.5, craneMat)); tower.position.set(SX + 5.2, 3.75, -6.5); crane.add(tower);
  const jib = shadowed(box(5.5, 0.3, 0.3, craneMat)); jib.position.set(SX + 2.8, 7.4, -6.5); crane.add(jib);
  const counterJib = shadowed(box(1.8, 0.3, 0.3, craneMat)); counterJib.position.set(SX + 6.8, 7.4, -6.5); crane.add(counterJib);
  // Crane cable: a unit cylinder re-spanned EVERY frame (renderFrame) so it
  // always connects the jib tip to the load block — never mid-air.
  const cableMat = std({ color: 0x2a201a, roughness: 0.9 });
  craneCable = cyl(0.015, 0.015, 1, cableMat, 6); crane.add(craneCable);
  const loadBlock = shadowed(box(0.6, 0.6, 0.6, std({ color: 0x9a9a92, roughness: 0.95 })));
  loadBlock.position.set(SX + 0.6, 0.32, -6.5); crane.add(loadBlock);
  craneHook = loadBlock;
  // ---------- CEMENT MIXER — drum spins every frame (background movement) ----------
  const mixer = new THREE.Group(); mixer.position.set(SX + 4.2, 0, 0.8); siteGroup.add(mixer);
  const mixFrameMat = std({ color: 0x3a4a5a, metalness: 0.4, roughness: 0.6 });
  for (const lx of [-0.4, 0.4]) {
    const leg = shadowed(box(0.07, 0.7, 0.07, mixFrameMat)); leg.position.set(lx, 0.35, 0); leg.rotation.z = lx > 0 ? -0.25 : 0.25; mixer.add(leg);
  }
  const mixAxle = shadowed(cyl(0.05, 0.05, 1.0, mixFrameMat, 8)); mixAxle.rotation.z = Math.PI / 2; mixAxle.position.set(0, 0.7, 0); mixer.add(mixAxle);
  const drumGeo = new THREE.CylinderGeometry(0.42, 0.32, 0.7, 14);
  drumGeo.rotateZ(Math.PI / 2); // axis along X — spin = rotation.x
  mixerDrum = new THREE.Mesh(drumGeo, std({ color: 0xe8641c, metalness: 0.3, roughness: 0.5 }));
  mixerDrum.position.set(0, 0.7, 0); mixerDrum.castShadow = true; mixer.add(mixerDrum);
  const drumMouth = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 16), std({ color: 0x8a8f96, metalness: 0.6, roughness: 0.4 }));
  drumMouth.position.set(0.36, 0.7, 0); drumMouth.rotation.y = Math.PI / 2; mixer.add(drumMouth);
  // ---------- BOARDS (site) — final + keys ----------
  finalBoard = boardOnPosts(siteGroup, 1.6, 1.0, ['4 MAKAN', '₹1.8 CRORE'], null, SX + 2.6, 1.35, -0.6, -0.12);
  // keys board — dark green board with 4 gold keys + "4 CHABIYAN" (canvas-drawn)
  keysBoard = new THREE.Group(); siteGroup.add(keysBoard);
  const keysTex = canvasTex(512, 320, (g) => {
    g.fillStyle = '#123524'; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = '#e8c84a'; g.lineWidth = 10; g.strokeRect(14, 14, 484, 292);
    g.textAlign = 'center'; g.fillStyle = '#f2d81c';
    g.font = 'bold 64px sans-serif'; g.fillText('4 CHABIYAN', 256, 84);
    g.fillStyle = '#d8a020';
    for (let i = 0; i < 4; i++) {
      const kx = 96 + i * 106;
      g.beginPath(); g.arc(kx, 170, 26, 0, Math.PI * 2); g.fill();
      g.fillRect(kx - 8, 196, 16, 74);
      g.fillRect(kx + 8, 240, 26, 12); g.fillRect(kx + 8, 258, 26, 12);
    }
  });
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.94), std({ map: keysTex, roughness: 0.85 }));
  kb.position.set(SX - 2.6, 1.35, -0.6); kb.rotation.y = 0.12; kb.castShadow = true; keysBoard.add(kb);
  for (const s of [-1, 1]) {
    const p = shadowed(box(0.09, 0.88, 0.09, std({ color: 0x5a4632, roughness: 0.9 })));
    p.position.set(SX - 2.6 + s * 0.63, 0.44, -0.6); keysBoard.add(p);
  }
  // 4 real gold keys standing on a small table in front of the keys board
  // (they appear one by one through L13 — the physical "4 flats" count)
  keyTable = shadowed(box(1.1, 0.08, 0.5, woodMat)); keyTable.position.set(SX - 2.6, 0.55, 0.1); siteGroup.add(keyTable);
  for (const [lx, lz] of [[-0.5, -0.2], [0.5, -0.2], [-0.5, 0.2], [0.5, 0.2]]) {
    const leg = shadowed(box(0.06, 0.55, 0.06, woodMat)); leg.position.set(lx, -0.28, lz); keyTable.add(leg);
  }
  for (let i = 0; i < 4; i++) {
    const k = keyMesh();
    k.position.set(SX - 2.95 + i * 0.24, 0.78, 0.1); k.rotation.x = -0.35; k.visible = false;
    siteGroup.add(k); goldKeys.push(k);
  }
  // site foreground dressing — tufts + rocks along the pad edge (no empty dirt)
  if (grassModel) {
    for (let i = 0; i < 12; i++) {
      const g = grassModel.clone();
      g.position.set(SX - 5 + Math.random() * 10, 0, 2.2 + Math.random() * 2.5);
      g.rotation.y = Math.random() * Math.PI * 2; g.scale.setScalar(0.6 + Math.random() * 0.4);
      siteGroup.add(g);
    }
    for (const [gx, gz, gs] of [[SX - 3.2, 3.2, 1.0], [SX + 3.4, 3.0, 0.9], [SX - 4.5, 4.0, 1.1], [SX + 2.8, 3.6, 0.8]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2; g.scale.setScalar(gs); siteGroup.add(g);
    }
  }
  // site foreground dressing — bucket, planks, scattered bricks near the
  // camera (no empty concrete in the wides' lower third)
  const bucket = shadowed(cyl(0.22, 0.18, 0.4, std({ color: 0x3a6a8a, metalness: 0.3, roughness: 0.6 }), 12));
  bucket.position.set(SX - 1.8, 0.2, 3.0); siteGroup.add(bucket);
  const plankMat = woodMat;
  for (const [px, pz, ry] of [[SX + 1.6, 3.2, 0.4], [SX + 2.1, 2.7, -0.3], [SX - 2.6, 3.4, 0.9]]) {
    const pl = shadowed(box(1.4, 0.06, 0.28, plankMat)); pl.position.set(px, 0.05, pz); pl.rotation.y = ry; siteGroup.add(pl);
  }
  for (const [bx, bz] of [[SX - 0.6, 3.4], [SX - 0.2, 3.1], [SX + 0.4, 3.5]]) {
    const b = shadowed(box(0.42, 0.14, 0.2, brickM)); b.position.set(bx, 0.07, bz); b.rotation.y = 0.5; siteGroup.add(b);
  }
  if (rockS) { const r = rockS.clone(); r.position.set(SX + 4.5, 0, 2.2); siteGroup.add(r); }
}

// ---------- CHARACTER CARDS ----------
const CARD_CW = 1200, CARD_CH = 2000, CARD_M = 2.05;
const cardGeo = new THREE.PlaneGeometry(CARD_M * 0.6, CARD_M);
cardGeo.translate(0, CARD_M / 2 - CARD_M * 0.025, 0);
const blobTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(14,9,20,0.62)'); gr.addColorStop(1, 'rgba(14,9,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
class Card {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = CARD_CW; this.c.height = CARD_CH;
    this.g = this.c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mesh = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true }));
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.9), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = '';
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CARD_CW, CARD_CH);
    g.setTransform(CARD_CW / 600, 0, 0, CARD_CH / 1000, 0, 0);
    fn(new T.Pen(g)); this.t.needsUpdate = true;
  }
  place(x, y, z, camPos, s = 1) {
    this.mesh.visible = this.blob.visible = true;
    this.mesh.position.set(x, y, z); this.mesh.scale.setScalar(s);
    this.mesh.rotation.set(0, Math.atan2(camPos[0] - x, camPos[2] - z), 0);
    this.blob.position.set(x, Math.max(0.02, y + 0.03), z); this.blob.scale.setScalar(s);
  }
  hide() { this.mesh.visible = this.blob.visible = false; }
}
const EXPR_FALLBACK = { determined: 'stern', proud: 'smile', curious: 'neutral', sad: 'pained' };
function drawChar(card, seed, outfit, expr, R, L, f, camPos, x, y, z, s = 1.03, step = 0, lift = null, tilt = 0, mouth = null) {
  expr = EXPR_FALLBACK[expr] || expr;
  const idl = idle(f, seed), blink = blinkAt(f, seed);
  const liftQ = lift === null ? '' : q(lift, 1);
  const tiltBody = Math.round(idl.tilt + tilt * 3);
  const tiltHead = Math.round(idle(f, seed + 2).headTilt + tilt * 6);
  const key = `${seed}|${expr}|${R}|${L}|${blink}|${q(idl.bob, 2)}|${tiltBody}|${q(step, 2)}|${liftQ}|${mouth || ''}`;
  card.draw(key, (p) => {
    T.romanFront(p, outfit, {
      seed, expr, R, L, blink, bob: q(idl.bob, 2), tilt: tiltBody,
      headTilt: tiltHead, wv: f * 0.18, step, lift: lift === null ? 0 : lift, mouth,
    });
  });
  card.place(x, y, z, camPos, s);
}
// FRESH cast — owner: blue kurta, brown skin, moustache, seed 21.
const OWNER = { tunic: '#4a6a8a', shirt: '#fef3c7', skin: '#9a6a42', hair: '#2b211c', hairStyle: 'side', moustache: '#241a14', toga: '#f5f0dc', togaPrint: true };
const BUILDER = { tunic: '#2f4a3a', shirt: '#f1e6cf', skin: '#f5c9a0', hair: '#14100c', hairStyle: 'thick', moustache: '#3a2a1c', cap: '#2a4a3a' };
const BUYER = { tunic: '#7a5a8a', shirt: '#e8e0cc', skin: '#f5c9a0', hair: '#14100c', hairStyle: 'thick' };
const WIFE = { tunic: '#c25a7a', shirt: '#fef3c7', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', dress: '#c25a7a' };
const NEIGHBOUR1 = { tunic: '#5d7a4a', shirt: '#fef3c7', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#2a201a' };
const WORKER1 = { tunic: '#c2733a', skin: '#8a5a34', cap: '#c2733a', apron: '#d8c9a6' };
const WORKER2 = { tunic: '#3f6a6f', skin: '#ecd0b6', cap: '#5b4a8a', moustache: '#4a3020' };
const ownerCard = new Card(), builderCard = new Card(), buyerCard = new Card();
const wifeCard = new Card(), neighbour1Card = new Card(), worker1Card = new Card(), worker2Card = new Card();
const ALL_CARDS = [ownerCard, builderCard, buyerCard, wifeCard, neighbour1Card, worker1Card, worker2Card];
const CARDS = { owner: ownerCard, builder: builderCard, buyer: buyerCard, wife: wifeCard, neighbour1: neighbour1Card, worker1: worker1Card, worker2: worker2Card };
const OUTFITS = { owner: OWNER, builder: BUILDER, buyer: BUYER, wife: WIFE, neighbour1: NEIGHBOUR1, worker1: WORKER1, worker2: WORKER2 };
const SEEDS = { owner: 21, builder: 27, buyer: 33, wife: 39, neighbour1: 43, worker1: 47, worker2: 53 };

// ---------- RENDER ----------
window.renderFrame = (f) => {
  const shot = shotAt(f), u = shot.u;
  const cam = camFor(shot, u);
  camera.position.set(...cam.pos); camera.lookAt(...cam.look);
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  if (cam.roll) camera.rotateZ(cam.roll * Math.PI / 180);
  applyEnv(shot.env, shot.set);
  clouds.forEach((sp, i) => { sp.position.x = sp.userData.bx + Math.sin(f * 0.004 + i) * 0.6; });
  birds.forEach((b, i) => {
    b.position.x = b.userData.bx + Math.sin(f * 0.003 + i * 2.1) * 0.8;
    b.position.y = b.userData.by + Math.sin(f * 0.005 + i * 1.7) * 0.25;
  });
  ALL_CARDS.forEach((c) => c.hide());
  const cp = cam.pos;
  // one set visible at a time — no set leak (LAYOUT LOCK)
  plotGroup.visible = shot.set === 'plot';
  officeGroup.visible = shot.set === 'office';
  siteGroup.visible = shot.set === 'site';
  // boards — only in their own shots (number kabhi pehle reveal na ho)
  croreBoard.visible = BOARD_SHOTS.crore.includes(shot.id);
  rateBoard.visible = BOARD_SHOTS.rate.includes(shot.id);
  finalBoard.visible = BOARD_SHOTS.final.includes(shot.id);
  keysBoard.visible = BOARD_SHOTS.keys.includes(shot.id);
  // per-shot props
  agreePaperDesk.visible = PROP_SHOTS.agreeDesk.includes(shot.id);
  agreePaperHeld.visible = PROP_SHOTS.heldPaper.includes(shot.id);
  if (shot.id === 's15b') { agreePaperHeld.position.set(-30.7, 1.35, 1.1); agreePaperHeld.rotation.set(-0.15, 0.5, 0); }
  else if (shot.id === 's16a') { agreePaperHeld.position.set(-30.2, 0.75, -0.4); agreePaperHeld.rotation.set(-0.15, 0.33, 0); }
  // building — rises floor by floor through the build span; pit + bricks only before
  const inBuild = f >= buildSpan[0] && f < buildSpan[1];
  const buildU = inBuild ? clamp((f - buildSpan[0]) / (buildSpan[1] - buildSpan[0])) : (f >= buildSpan[1] ? 1 : 0);
  const showN = Math.min(3, Math.ceil(buildU * 3));
  for (const fl of buildFloors) {
    fl.grp.visible = shot.set === 'site' && fl.idx < showN;
    const pop = inBuild && fl.idx === showN - 1 ? 1 + 0.06 * Math.sin(u * Math.PI) : 1;
    fl.grp.scale.setScalar(pop);
  }
  const built = showN >= 3;
  foundPit.visible = shot.set === 'site' && !built;
  foundBricks.visible = shot.set === 'site' && !built;
  scaffoldGroup.visible = shot.set === 'site' && f >= buildSpan[0] && !built;
  // FEEL — background never freezes: mixer drum spins, the crane lifts its
  // load through the build, the entrance door opens through the handover.
  if (mixerDrum) mixerDrum.rotation.x = f * 0.06;
  const buildU2 = clamp((f - buildSpan[0]) / (buildSpan[1] - buildSpan[0]));
  const liftH = (f >= buildSpan[0] && f < buildSpan[1]) ? 2.5 * (0.5 - 0.5 * Math.cos(2 * Math.PI * buildU2)) : 0;
  if (craneHook) craneHook.position.y = 0.32 + liftH;
  if (craneCable) {
    const topY = 7.4, botY = 0.32 + liftH + 0.3;
    craneCable.position.set(-31.4, (topY + botY) / 2, -6.5);
    craneCable.scale.y = Math.max(0.1, topY - botY);
  }
  if (doorPivot) {
    const doorU = clamp((f - keysSpan[0]) / (keysSpan[1] - keysSpan[0]));
    doorPivot.rotation.y = -doorU * 1.1;
  }
  // flat plates — appear one by one through L12 (only once the building stands)
  const platesU = clamp((f - platesSpan[0]) / (platesSpan[1] - platesSpan[0]));
  const platesN = f < platesSpan[0] ? 0 : Math.min(4, 1 + Math.floor(platesU * 4));
  flatPlates.forEach((p, i) => { p.visible = shot.set === 'site' && built && i < platesN; });
  // gold keys — appear one by one through L13; the table itself only in keys shots
  const keysU = clamp((f - keysSpan[0]) / (keysSpan[1] - keysSpan[0]));
  const keysN = f < keysSpan[0] ? 0 : Math.min(4, 1 + Math.floor(keysU * 4));
  const keysShown = BOARD_SHOTS.keys.includes(shot.id);
  if (keyTable) keyTable.visible = keysShown;
  goldKeys.forEach((k, i) => { k.visible = keysShown && i < keysN; });
  // HERO — always from the HERO table (CAST never holds the owner).
  const H = HERO[shot.id];
  if (H) {
    let hx = H.x, hz = H.z, step = 0;
    if (H.walk) { hx = H.x + (H.walk[0] - H.x) * u; hz = H.z + (H.walk[1] - H.z) * u; step = u * 2; }
    drawChar(ownerCard, 21, OWNER, H.expr, H.R, H.L, f, cp, hx, 0, hz, H.s, step, H.lift ?? null, H.tilt || 0, null);
  }
  // CAST — additive.
  const cast = CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      const card = CARDS[c.who]; if (!card) continue;
      let cx = c.x, cz = c.z, step = 0;
      if (c.x2 !== undefined) { cx = c.x + (c.x2 - c.x) * u; cz = c.z + (c.z2 - c.z) * u; step = u * 2; }
      drawChar(card, SEEDS[c.who] ?? 21, OUTFITS[c.who] ?? OWNER, c.expr || 'neutral', c.R || 'hang', c.L || 'hang', f, cp, cx, 0, cz, c.s ?? 1, step, null, 0, null);
    }
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
buildWorld().then(() => { window.ready = true; }).catch((e) => { window.err = String(e.message || e); });
