// "Mobile Repair" — FULL video engine (L1–L22, 69.72 s, 40 shots, 2092f @30fps).
// PURANA TARIKA (Mirror kit): card characters (toon.js), procedural props,
// lit materials + sun shadows. Sets: SHOP (0,0,0) + STREET (+32,0,0) +
// BENCH (-32,0,0). Boards ONLY — NO captions.
// LIVING TALLY: 5-phone row (L10/L17) + 3 parts trays (L11–13) + cash stacks
// growing (L15/L17/L18) + calendar flip (L18) + 3 ON phones (L22).
// Env: morning (L1–4) → day (L5–14) → evening golden hour (L15–22).
// Contract: window.ready, window.renderFrame(f), window.assetReport.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as T from './toon.js';
import { idle, blinkAt, q, clamp, lerp } from './motion.js';
import * as Story from './story.js';
const { TOTAL, shotAt, camFor, HERO, CAST, BOARD_SHOTS, PROP_SHOTS, SPANS, HAND_PROPS } = Story;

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
  morning: skyTex([[0, '#4a7ab0'], [0.5, '#8ab8e0'], [1, '#ffe0b0']]),
  day: skyTex([[0, '#2f6ab0'], [0.5, '#7ab8e8'], [1, '#e8f4f8']]),
  evening: skyTex([[0, '#a84a34'], [0.55, '#e88a4a'], [1, '#ffe0b0']]),
};
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(130, 32, 16),
  new THREE.MeshBasicMaterial({ map: SKIES.morning, side: THREE.BackSide, fog: false }));
scene.add(skyMesh);
const sunTex = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(128, 128, 4, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,252,230,1)');
  gr.addColorStop(0.25, 'rgba(255,240,180,0.95)');
  gr.addColorStop(0.5, 'rgba(255,210,120,0.45)');
  gr.addColorStop(1, 'rgba(255,200,100,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const sunDisc = new THREE.Mesh(new THREE.PlaneGeometry(8, 8),
  new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false }));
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
for (const cx of [-52, -36, 20, 36, 52]) cloudAt(cx, 13 + (Math.abs(cx) % 3) * 1.5, -48 - Math.abs(cx % 6) * 2, 2.8 + (Math.abs(cx) % 3) * 0.5);
const hillMat = std({ color: 0x4a5a42, roughness: 1 });
for (const [x, z, s] of [[-38, -52, 30], [-12, -56, 36], [14, -54, 34], [40, -50, 28], [0, -64, 42], [-58, -38, 22], [58, -40, 24]]) {
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hillMat);
  h.scale.set(s, s * 0.14, s * 0.45); h.position.set(x, -0.5, z); h.receiveShadow = true; scene.add(h);
}
const birdMat = new THREE.MeshBasicMaterial({ color: 0x6a625e, transparent: true, opacity: 0.8, fog: false });
const birds = [];
function birdAt(bx, by, bz) {
  const b = new THREE.Group();
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.06), birdMat);
  w1.rotation.z = 0.35; w1.position.x = -0.12; b.add(w1);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.06), birdMat);
  w2.rotation.z = -0.35; w2.position.x = 0.12; b.add(w2);
  b.position.set(bx, by, bz); b.userData.bx = bx; b.userData.by = by; scene.add(b); birds.push(b);
}
for (const p of [[-38, 11, -20], [-6, 12.5, -22], [26, 10.5, -18], [36, 12, -24], [-20, 9.5, -15], [12, 13, -26], [-14, 10, -16], [28, 10, -14], [38, 11.5, -18], [-38, 10.5, -16], [-26, 12, -20], [20, 9, -12]]) birdAt(...p);

// ---------- ENV: light = time ----------
const SET_CENTER = { shop: [0, 0, 0], street: [32, 0, 0], bench: [-32, 0, 0] };
const ENVS = {
  morning: { fog: [0xdfe8ee, 18, 95], hemi: [0xe8f0f8, 0x8a7a6a, 1.0], sun: [0xffe8b8, 1.7, 10, 12, 8], exp: 1.1, sunDisc: [-8, 12, -60, 0xfff2c8, 1.0], bulb: 0.6 },
  day: { fog: [0xd8e8f0, 18, 95], hemi: [0xffffff, 0x9a8a7a, 1.15], sun: [0xfff2e0, 1.9, 5, 16, 4], exp: 1.12, sunDisc: [6, 16, -60, 0xffffff, 0.9], bulb: 0.4 },
  evening: { fog: [0xe8c098, 16, 85], hemi: [0xffe0b8, 0x8a6a4a, 0.95], sun: [0xff8a3d, 1.8, -12, 5, 6], exp: 1.12, sunDisc: [-16, 7, -60, 0xffb060, 1.2], bulb: 3.2 },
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
  if (bulbLight) bulbLight.intensity = E.bulb;
  if (benchLampLight) benchLampLight.intensity = E.bulb * 0.7;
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
const shopGroup = new THREE.Group(); scene.add(shopGroup);
const streetGroup = new THREE.Group(); scene.add(streetGroup);
const benchGroup = new THREE.Group(); scene.add(benchGroup);
let bulbLight, benchLampLight;
let hookBoard, repairBoard, screenBoard, battBoard, scaleBoard, monthBoard, shopBoardMesh, finalBoard, rateBoard;
let phoneRowMeshes = [], cashSmallGroup, cashBigNotes = [], calendarMesh, calendarTexs = [];
let phonesOnShop = [], phonesOnBench = [], drawerGroup, drawerPhones = [];
let clockHandMin, clockHandHour, benchClockHandMin, benchClockHandHour;
let traysGroup, crackedPhoneProp, crackedPhoneBench;
let handPropGroups = {};
const swayGrass = [];

// ---------- BOARD HELPERS ----------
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
function wallBoard(parent, w, h, lines, sub, x, y, z) {
  const grp = new THREE.Group(); parent.add(grp);
  const frame = shadowed(box(w + 0.08, h + 0.08, 0.04, std({ color: 0x5a4632, roughness: 0.9 })));
  frame.position.set(x, y, z - 0.03); grp.add(frame);
  const m = boardMesh(w, h, lines, sub); m.position.set(x, y, z); grp.add(m);
  grp.visible = false;
  return grp;
}
// ---------- PHONE / CASH MAKERS ----------
const crackTex = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#1a2230'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(220,230,240,0.9)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(64, 20); g.lineTo(30, 90); g.lineTo(70, 150); g.lineTo(40, 220); g.stroke();
  g.beginPath(); g.moveTo(64, 20); g.lineTo(100, 100); g.lineTo(60, 170); g.lineTo(95, 240); g.stroke();
  g.beginPath(); g.moveTo(30, 90); g.lineTo(100, 100); g.stroke();
  g.beginPath(); g.moveTo(70, 150); g.lineTo(20, 180); g.stroke();
});
const onScreenTex = canvasTex(128, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#bfe8ff'); gr.addColorStop(0.5, '#4a9ad8'); gr.addColorStop(1, '#1a5a9a');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
  g.fillText('₹', 64, 110);
  g.font = 'bold 20px sans-serif'; g.fillText('ON', 64, 150);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(20, 190, 88, 8);
});
function phoneMesh(cracked = true, on = false) {
  const grp = new THREE.Group();
  const body = shadowed(box(0.16, 0.02, 0.32, std({ color: 0x22242a, roughness: 0.4, metalness: 0.4 })));
  grp.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.30),
    on
      ? std({ map: onScreenTex, emissive: 0x9fd4ff, emissiveIntensity: 0.9, emissiveMap: onScreenTex, roughness: 0.3 })
      : std({ map: crackTex, roughness: 0.35 }));
  scr.rotation.x = -Math.PI / 2; scr.position.y = 0.012; grp.add(scr);
  return grp;
}
const cashMat = std({ color: 0x4a7a3a, roughness: 0.85 });
const cashBand = std({ color: 0xe8e0cc, roughness: 0.9 });
function cashNote() {
  const n = shadowed(box(0.26, 0.02, 0.15, cashMat));
  return n;
}
function labelTex(text, bg = '#f2e2c8', fg = '#241726') {
  return canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.font = 'bold 52px sans-serif'; g.textAlign = 'center';
    g.fillText(text, w / 2, 64);
  });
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

  // ================= SHOP (origin) =================
  // stone floor inside the shop
  const shopFloor = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), stoneMat);
  shopFloor.rotation.x = -Math.PI / 2; shopFloor.position.set(0, 0.02, 0.5); shopFloor.receiveShadow = true; shopGroup.add(shopFloor);
  // back wall: brick lower + plaster upper + side walls + roof cap
  const wallLow = shadowed(box(10, 1.4, 0.3, brickMat)); wallLow.position.set(0, 0.7, -2.5); shopGroup.add(wallLow);
  const wallUp = shadowed(box(10, 1.7, 0.3, plasterMat)); wallUp.position.set(0, 2.25, -2.5); shopGroup.add(wallUp);
  for (const sx of [-5, 5]) {
    const sw = shadowed(box(0.3, 3.1, 7, plasterMat)); sw.position.set(sx, 1.55, 0.5); shopGroup.add(sw);
  }
  const roof = shadowed(box(10.6, 0.16, 1.2, std({ color: 0xb06a48, roughness: 0.85 })));
  roof.position.set(0, 3.15, -2.9); roof.rotation.z = 0.04; shopGroup.add(roof);
  // COUNTER — wood top + front panel + shelf; hero stands in front of it (z 0.5)
  const counterTopY = 0.95;
  const cTop = shadowed(box(3.6, 0.08, 1.0, woodMat)); cTop.position.set(0, counterTopY, -0.9); shopGroup.add(cTop);
  const cFront = shadowed(box(3.6, 0.9, 0.08, std({ color: 0x7a4a2a, roughness: 0.85 }))); cFront.position.set(0, 0.48, -0.42); shopGroup.add(cFront);
  const cSide1 = shadowed(box(0.08, 0.9, 1.0, woodMat)); cSide1.position.set(-1.76, 0.48, -0.9); shopGroup.add(cSide1);
  const cSide2 = shadowed(box(0.08, 0.9, 1.0, woodMat)); cSide2.position.set(1.76, 0.48, -0.9); shopGroup.add(cSide2);
  // (glass display strip REMOVED in fix round 1: its translucent band crossed
  // every wall board in the board shots and read as a smudge on the board.)
  // PHONE PILE — 8-10 cracked phones heaped on the counter (left side).
  // FIX: shifted left/back so the upright 5-phone row (s10b/s17a) never overlaps it.
  const pileSpots = [[-1.6, -0.85, 0.3], [-1.35, -1.0, -0.4], [-1.5, -0.75, 1.1], [-1.15, -0.9, 0.7], [-1.7, -1.2, -0.9], [-1.0, -1.15, -0.5], [-1.4, -1.25, 0.1], [-1.25, -0.8, 1.7], [-1.65, -1.05, 1.9]];
  for (const [px, pz, ry] of pileSpots) {
    const ph = phoneMesh(true, false); ph.position.set(px, counterTopY + 0.055, pz); ph.rotation.y = ry; shopGroup.add(ph);
  }
  // one cracked phone standing UP on the counter (hero's showpiece, s01a/s04a).
  // rotation +1.05: screen faces up-toward the camera (was -1.15: back to camera).
  crackedPhoneProp = phoneMesh(true, false);
  crackedPhoneProp.rotation.x = 1.05; crackedPhoneProp.position.set(-0.3, counterTopY + 0.16, -1.05);
  shopGroup.add(crackedPhoneProp);
  // swollen battery (puffed) next to the pile
  const batt = shadowed(box(0.14, 0.05, 0.26, std({ color: 0x8a8f96, metalness: 0.5, roughness: 0.5 })));
  batt.position.set(-0.55, counterTopY + 0.05, -0.65); batt.rotation.y = 0.5; shopGroup.add(batt);
  // PARTS BOXES — 3 labelled boxes on the counter (right side).
  // FIX: moved left (0.25–1.05) so "BOARD" never touches the right frame edge.
  const boxCols = [0x2a5a9a, 0x4a7a3a, 0x8a5a2a];
  const boxLabels = ['SCREEN', 'BATTERY', 'BOARD'];
  for (let i = 0; i < 3; i++) {
    const bx = 0.15 + i * 0.4;
    const b = shadowed(box(0.42, 0.22, 0.34, std({ color: boxCols[i], roughness: 0.85 })));
    b.position.set(bx, counterTopY + 0.15, -1.05); shopGroup.add(b);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.13), std({ map: labelTex(boxLabels[i]), roughness: 0.9 }));
    lab.position.set(bx, counterTopY + 0.15, -0.86); shopGroup.add(lab);
  }
  // TOOLS — screwdriver + tweezer lying on the counter
  const sdHandle = shadowed(cyl(0.035, 0.035, 0.16, std({ color: 0xc22a2a, roughness: 0.6 }), 10));
  sdHandle.rotation.z = Math.PI / 2; sdHandle.rotation.y = 0.4; sdHandle.position.set(0.1, counterTopY + 0.045, -0.55); shopGroup.add(sdHandle);
  const sdShaft = shadowed(cyl(0.012, 0.012, 0.18, std({ color: 0xb8bcc2, metalness: 0.8, roughness: 0.3 }), 8));
  sdShaft.rotation.z = Math.PI / 2; sdShaft.rotation.y = 0.4; sdShaft.position.set(0.26, counterTopY + 0.045, -0.47); shopGroup.add(sdShaft);
  for (const s of [-1, 1]) {
    const tw = shadowed(box(0.18, 0.012, 0.02, std({ color: 0xb8bcc2, metalness: 0.8, roughness: 0.3 })));
    tw.position.set(0.45, counterTopY + 0.035, -0.55 + s * 0.02); tw.rotation.y = -0.3; shopGroup.add(tw);
  }
  // charging cables hanging from a hook on the wall (left of the boards).
  // FIX: moved right (-2.2) so they sit inside the wide shots, next to the clock.
  const cableMat = std({ color: 0x2a2a2e, roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const cx = -2.2 + i * 0.12;
    shopGroup.add(strut(new THREE.Vector3(cx, 2.0, -2.32), new THREE.Vector3(cx + 0.05, 1.45, -2.32), 0.012, cableMat));
    const plug = shadowed(box(0.05, 0.08, 0.03, std({ color: 0xe8e0cc, roughness: 0.7 })));
    plug.position.set(cx + 0.05, 1.42, -2.32); shopGroup.add(plug);
  }
  // DRAWER — slides out in s20b; 3-4 broken phones inside a SHALLOW tray
  // (FIX: phones sat on top of a solid box like balanced slabs — now they lie
  // inside the tray; front panel gets a frame + pull handle).
  drawerGroup = new THREE.Group(); shopGroup.add(drawerGroup);
  const drFrame = shadowed(box(0.76, 0.36, 0.02, std({ color: 0x4a2f18, roughness: 0.9 }))); drFrame.position.set(0, 0, -0.01); drawerGroup.add(drFrame);
  const drFront = shadowed(box(0.7, 0.3, 0.05, woodMat)); drFront.position.set(0, 0, 0); drawerGroup.add(drFront);
  const drHandle = shadowed(cyl(0.025, 0.025, 0.3, std({ color: 0x2a2a2e, metalness: 0.7, roughness: 0.4 }), 8));
  drHandle.rotation.z = Math.PI / 2; drHandle.position.set(0, 0, 0.06); drawerGroup.add(drHandle);
  const drBox = shadowed(box(0.64, 0.12, 0.5, std({ color: 0x6a4a28, roughness: 0.9 }))); drBox.position.set(0, -0.04, -0.25); drawerGroup.add(drBox);
  for (let i = 0; i < 3; i++) {
    const ph = phoneMesh(true, false); ph.position.set(-0.18 + i * 0.18, 0.04, -0.25); ph.rotation.y = (i - 1) * 0.3; drawerGroup.add(ph); drawerPhones.push(ph);
  }
  drawerGroup.position.set(0.7, 0.62, -0.36);
  // stool + sack + empty boxes on the floor
  const stool = shadowed(cyl(0.22, 0.22, 0.06, woodMat, 12)); stool.position.set(2.6, 0.45, 0.8); shopGroup.add(stool);
  for (const [sx, sz, a] of [[2.45, 0.65, 0.2], [2.75, 0.65, -0.2], [2.6, 0.95, 0]]) {
    const leg = shadowed(cyl(0.03, 0.03, 0.45, woodMat, 8)); leg.position.set(sx, 0.22, sz); leg.rotation.z = a; shopGroup.add(leg);
  }
  const sack = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), std({ color: 0xb89a6a, roughness: 1 })));
  sack.scale.set(1.25, 0.42, 1.25); sack.position.set(-3.2, 0.13, 1.2); shopGroup.add(sack); // FIX: flat sack, not a ball (aerial)
  for (const [ex, ez] of [[-3.6, -1.2], [-3.2, -1.5]]) {
    const eb = shadowed(box(0.5, 0.4, 0.5, std({ color: 0xa88a5a, roughness: 0.95 }))); eb.position.set(ex, 0.2, ez); eb.rotation.y = 0.3; shopGroup.add(eb);
  }
  // CASH BOX (green tin) behind the parts boxes — was in front of the BOARD
  // box and hid its label ("BO...ARD").
  const cashBox = shadowed(box(0.34, 0.18, 0.24, std({ color: 0x2a5a34, metalness: 0.3, roughness: 0.6 })));
  cashBox.position.set(1.55, counterTopY + 0.13, -1.25); cashBox.rotation.y = -0.2; shopGroup.add(cashBox);
  // WALL CLOCK (shop) — hands rotate in renderFrame (L6: 2 hours pass)
  const clockFace = canvasTex(128, 128, (g) => {
    g.fillStyle = '#f5efdc'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#241726'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#241726';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.arc(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50, 4, 0, Math.PI * 2); g.fill(); }
  });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), std({ map: clockFace, roughness: 0.8 }));
  clock.position.set(-1.2, 2.45, -2.32); shopGroup.add(clock); // FIX: was -3.4 (cut at left edge)
  clockHandHour = box(0.02, 0.14, 0.01, std({ color: 0x241726, roughness: 0.8 }));
  clockHandHour.geometry.translate(0, 0.06, 0); clockHandHour.position.set(-1.2, 2.45, -2.30); shopGroup.add(clockHandHour);
  clockHandMin = box(0.015, 0.2, 0.01, std({ color: 0x241726, roughness: 0.8 }));
  clockHandMin.geometry.translate(0, 0.09, 0); clockHandMin.position.set(-1.2, 2.45, -2.29); shopGroup.add(clockHandMin);
  // POSTER — "MOBILE REPAIR" + phone drawing
  const posterTex = canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#1a3a6a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2d81c'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
    g.fillText('MOBILE', w / 2, 60); g.fillText('REPAIR', w / 2, 112);
    g.fillStyle = '#22242a'; g.fillRect(88, 140, 80, 150);
    g.fillStyle = '#4a9ad8'; g.fillRect(96, 150, 64, 120);
    g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.fillText('₹500 SE', w / 2, 305);
  });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.88), std({ map: posterTex, roughness: 0.9 }));
  poster.position.set(3.4, 1.9, -2.32); shopGroup.add(poster);
  // BULB — hangs from the roof, warm in the evening (golden hour payoff light).
  // FIX: ceiling beam across the shop (was: cord ended mid-air, bulb floated).
  const beam = shadowed(box(10, 0.10, 0.35, std({ color: 0x7a5a38, roughness: 0.9 })));
  beam.position.set(0, 3.12, 0.2); shopGroup.add(beam);
  const cord = shadowed(cyl(0.012, 0.012, 0.7, std({ color: 0x2a2a2e, roughness: 0.9 }), 6));
  cord.position.set(-2.4, 2.75, 0.2); shopGroup.add(cord);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
    std({ color: 0xffe0a0, emissive: 0xffc85a, emissiveIntensity: 0.8, roughness: 0.4 }));
  bulb.position.set(-2.4, 2.36, 0.2); shopGroup.add(bulb);
  bulbLight = new THREE.PointLight(0xffc85a, 0.6, 6, 1.4);
  bulbLight.position.set(-2.4, 2.3, 0.2); shopGroup.add(bulbLight);
  // BOARDS (wall) — hook / shopboard / final / rate; only one visible per shot.
  // All share the centre spot (0,1.5,-2.34) — visibility is mutually exclusive,
  // so the board is always whole + centred in its board shot.
  hookBoard = wallBoard(shopGroup, 1.6, 1.0, ['TOOTA PHONE', '₹500'], null, 0, 1.5, -2.34);
  shopBoardMesh = wallBoard(shopGroup, 1.6, 1.0, ['TOOTA PHONE', 'YAHAN BIKTA HAI'], null, 0, 1.5, -2.34);
  finalBoard = wallBoard(shopGroup, 1.6, 1.0, ['₹500 → ₹2,000', 'TEEN PHONE ME'], null, -0.8, 1.5, -2.34); // x -0.8 (fix round 2: hero stands right of it in s22a)
  rateBoard = wallBoard(shopGroup, 1.6, 1.0, ['REPAIR ₹300', 'FIXED RATE'], null, 0, 1.5, -2.34);
  // SCALE + MONTH boards — WALL boards like all the others (fix round 1: as
  // counter-standing boards at x=1.3 they were cut at the right edge in shCash).
  scaleBoard = wallBoard(shopGroup, 1.6, 1.0, ['5 PHONE', '₹7,500 ROZ'], null, 0, 1.5, -2.34);
  monthBoard = wallBoard(shopGroup, 1.6, 1.0, ['25 DIN', '₹1,87,500 MAHINA'], null, 0, 1.5, -2.34);
  // PHONE ROW — 5 phones in a row on the counter (L10/L17, countable).
  // FIX: phones STAND UPRIGHT (were flat black slabs) and sit LEFT (-1.5..0.3)
  // so the hero (right edge, pointing) never hides one.
  for (let i = 0; i < 5; i++) {
    const ph = phoneMesh(true, false);
    ph.rotation.x = 1.05; ph.position.set(-1.5 + i * 0.45, counterTopY + 0.16, -0.7); ph.rotation.y = 0;
    ph.visible = false; shopGroup.add(ph); phoneRowMeshes.push(ph);
  }
  // CASH SMALL — ₹500 (1 note) left, ₹2,000 (stack) right, on the counter
  cashSmallGroup = new THREE.Group(); shopGroup.add(cashSmallGroup);
  const n500 = cashNote(); n500.position.set(-0.6, counterTopY + 0.03, -0.5); cashSmallGroup.add(n500);
  for (let i = 0; i < 4; i++) {
    const n = cashNote(); n.position.set(0.6, counterTopY + 0.03 + i * 0.022, -0.5); cashSmallGroup.add(n);
  }
  const bandA = box(0.05, 0.1, 0.16, cashBand); bandA.position.set(0.6, counterTopY + 0.07, -0.5); cashSmallGroup.add(bandA);
  cashSmallGroup.visible = false;
  // CASH BIG — heap that grows (L17–18): 8 notes, count set per frame
  for (let i = 0; i < 8; i++) {
    const n = cashNote();
    n.position.set(0.2 + (i % 2) * 0.1, counterTopY + 0.03 + i * 0.022, -0.55);
    n.rotation.y = (i % 3 - 1) * 0.12; n.visible = false; shopGroup.add(n); cashBigNotes.push(n);
  }
  // CALENDAR — standing on the counter, pages flip (L18).
  // FIX: smaller (0.42) + left (-1.05) so it never covers the month board's number;
  // "DIN 15" text is font-fitted so the D is never cut.
  calendarTexs = ['DIN 5', 'DIN 15', 'DIN 25'].map((d) => canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#f5efdc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8322f'; g.fillRect(0, 0, w, 52);
    g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('MAHINA', w / 2, 38);
    g.fillStyle = '#241726'; fitFont(g, d, 96, 230); g.fillText(d, w / 2, 180);
    g.strokeStyle = '#8a7a5a'; g.lineWidth = 2;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) g.strokeRect(14 + c * 33, 210 + r * 26, 30, 23);
  }));
  calendarMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), std({ map: calendarTexs[0], roughness: 0.9 }));
  calendarMesh.position.set(-1.05, counterTopY + 0.31, -0.9); calendarMesh.rotation.y = -0.25;
  calendarMesh.visible = false; shopGroup.add(calendarMesh);
  const calStand = shadowed(box(0.4, 0.03, 0.2, woodMat)); calStand.position.set(-1.05, counterTopY + 0.03, -0.95); shopGroup.add(calStand);
  // 3 ON PHONES — standing on the counter, screens glowing (L22 loop).
  // rotation +1.05: screens face the camera (was -1.15: black backs to camera).
  // x -0.9/-0.3/0.3, z -0.5 (fix round 2: at 0.6 the third phone hid the
  // SCREEN box's "S").
  for (let i = 0; i < 3; i++) {
    const ph = phoneMesh(false, true);
    ph.rotation.x = 1.05; ph.position.set(-0.9 + i * 0.6, counterTopY + 0.16, -0.5);
    ph.visible = false; shopGroup.add(ph); phonesOnShop.push(ph);
  }

  // ================= STREET (origin +32) =================
  const SX = 32;
  // road strip (packed dark earth) — 10 deep so its hard edge never enters frame
  const road = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), std({ color: 0x8a7a62, roughness: 1 }));
  road.rotation.x = -Math.PI / 2; road.position.set(SX, 0.03, 2.5); road.receiveShadow = true; streetGroup.add(road);
  const frontWallLow = shadowed(box(14, 1.4, 0.3, brickMat)); frontWallLow.position.set(SX, 0.7, -2.5); streetGroup.add(frontWallLow);
  const frontWallUp = shadowed(box(14, 1.7, 0.3, plasterMat)); frontWallUp.position.set(SX, 2.25, -2.5); streetGroup.add(frontWallUp);
  // SHUTTER — half-open roller shutter of our shop (hero opens it L2)
  const shutterMat = std({ color: 0x7a8a9a, metalness: 0.5, roughness: 0.5 });
  for (let i = 0; i < 6; i++) {
    const slat = shadowed(box(2.6, 0.16, 0.04, shutterMat));
    slat.position.set(SX, 1.6 + i * 0.18, -2.32); streetGroup.add(slat);
  }
  const shutterFrame = shadowed(box(2.8, 0.1, 0.08, woodMat)); shutterFrame.position.set(SX, 2.75, -2.32); streetGroup.add(shutterFrame);
  // neighbour shop boards: CHAI + KIRANA
  const chaiTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#7a2a1a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2e2c8'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.fillText('CHAI', w / 2, 84);
  });
  const chai = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), std({ map: chaiTex, roughness: 0.9 }));
  chai.position.set(SX - 2.0, 2.1, -2.32); streetGroup.add(chai);
  const kirTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#2a5a34'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2e2c8'; g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.fillText('KIRANA', w / 2, 80);
  });
  const kir = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), std({ map: kirTex, roughness: 0.9 }));
  kir.position.set(SX + 4.2, 2.1, -2.32); streetGroup.add(kir);
  // THELA — wooden hand-cart with canopy, parked at the street edge
  const thela = new THREE.Group(); streetGroup.add(thela);
  const cartBed = shadowed(box(1.6, 0.1, 0.9, woodMat)); cartBed.position.set(0, 0.55, 0); thela.add(cartBed);
  for (const s of [-1, 1]) {
    const wheel = shadowed(cyl(0.32, 0.32, 0.08, std({ color: 0x3a2a1a, roughness: 0.9 }), 16));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(s * 0.75, 0.32, 0.5); thela.add(wheel);
    const leg = shadowed(box(0.07, 0.55, 0.07, woodMat)); leg.position.set(s * 0.7, 0.27, -0.4); thela.add(leg);
    // FIX: front legs too — the canopy/bed read as floating from the front.
    const legF = shadowed(box(0.07, 0.55, 0.07, woodMat)); legF.position.set(s * 0.7, 0.27, 0.4); thela.add(legF);
  }
  const handle = shadowed(cyl(0.03, 0.03, 0.9, woodMat, 6));
  handle.rotation.z = Math.PI / 2; handle.position.set(0, 0.72, 0.62); thela.add(handle);
  const canopy = shadowed(box(1.7, 0.05, 1.0, std({ color: 0xc25a2a, roughness: 0.9 })));
  canopy.position.set(0, 1.5, 0); canopy.rotation.z = 0.06; thela.add(canopy);
  for (const [px, pz] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) {
    const post = shadowed(cyl(0.03, 0.03, 0.95, woodMat, 6)); post.position.set(px, 1.02, pz); thela.add(post);
  }
  // fruit/veg on the thela — small coloured spheres in a row
  const vegCols = [0xe8641c, 0x4a7a3a, 0xd94f2a, 0xe8a020];
  for (let i = 0; i < 8; i++) {
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), std({ color: vegCols[i % 4], roughness: 0.8 }));
    v.position.set(-0.6 + (i % 4) * 0.4, 0.68, -0.2 + Math.floor(i / 4) * 0.4); thela.add(v);
  }
  thela.position.set(SX + 3.4, 0, -1.2); thela.rotation.y = -0.15;
  // ELECTRIC POLE + hanging wires
  const poleMat = std({ color: 0x4a3a28, roughness: 0.9 });
  const ePole = shadowed(cyl(0.09, 0.12, 5.2, poleMat, 8)); ePole.position.set(SX + 6.5, 2.6, -2.0); streetGroup.add(ePole);
  const eCross = shadowed(box(1.6, 0.1, 0.1, poleMat)); eCross.position.set(SX + 6.5, 4.9, -2.0); streetGroup.add(eCross);
  // FIX: concrete base so the pole is grounded, not stuck in the dirt.
  const poleBase = shadowed(cyl(0.26, 0.32, 0.35, std({ color: 0x9a938a, roughness: 1 }), 10));
  poleBase.position.set(SX + 6.5, 0.17, -2.0); streetGroup.add(poleBase);
  // (street wire REMOVED in fix round 1: a lone strut across the sky read as a
  // black glitch line in every street wide — same lesson as Solar.)
  // DUSTBIN (L5) — hero rescues the phone from it
  const bin = shadowed(cyl(0.32, 0.26, 0.7, std({ color: 0x3a6a4a, metalness: 0.3, roughness: 0.7 }), 14));
  bin.position.set(SX - 1.1, 0.35, 0.2); streetGroup.add(bin); // FIX: was SX-3.4 (out of frame in stWide)
  const binLid = shadowed(cyl(0.34, 0.34, 0.05, std({ color: 0x2a4a34, roughness: 0.7 }), 14));
  binLid.position.set(SX - 1.1, 0.72, 0.2); binLid.rotation.z = 0.2; streetGroup.add(binLid);
  // crates + sacks along the street
  for (const [cx, cz] of [[SX - 5.2, -1.6], [SX - 4.6, -1.4]]) {
    const cr = shadowed(box(0.55, 0.45, 0.55, woodMat)); cr.position.set(cx, 0.22, cz); cr.rotation.y = 0.4; streetGroup.add(cr);
  }
  const sack2 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), std({ color: 0xb89a6a, roughness: 1 })));
  sack2.scale.set(1.25, 0.45, 1.25); sack2.position.set(SX + 5.6, 0.13, 0.4); streetGroup.add(sack2); // FIX: flat, not a ball
  // grass tufts at the street edges (background life)
  const grassModel = await loadModel('grass', 'assets/models/grass-tuft.glb');
  if (grassModel) {
    for (const [gx, gz] of [[SX - 6.5, 3.2], [SX + 6.8, 3.0], [SX - 5.8, -3.2], [SX + 5.5, 3.6], [SX - 6.0, 2.4]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2;
      g.scale.setScalar(1.4 + Math.random() * 0.6); g.userData.ph = Math.random() * 6.28; swayGrass.push(g); streetGroup.add(g);
    }
    for (const [gx, gz] of [[-4.5, 3.4], [4.6, 3.2], [-5.2, -3.4], [5.0, 3.8]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2;
      g.scale.setScalar(1.4 + Math.random() * 0.6); g.userData.ph = Math.random() * 6.28; swayGrass.push(g); shopGroup.add(g);
    }
    // FIX (E/I): foreground grass in the street, near the camera path.
    for (const [gx, gz] of [[SX - 3.5, 3.8], [SX + 2.5, 4.2], [SX - 1.0, 4.5], [SX + 5.0, 2.8], [SX + 0.5, 3.6]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2;
      g.scale.setScalar(1.6 + Math.random() * 0.6); g.userData.ph = Math.random() * 6.28; swayGrass.push(g); streetGroup.add(g);
    }
  }
  const rockS = await loadModel('rockSmall', 'assets/models/rock-small.glb');
  if (rockS) {
    rockS.traverse((o) => { if (o.isMesh) o.material = std({ color: 0x8a8078, roughness: 1 }); });
    for (const [rx, rz] of [[SX - 6.2, 2.6], [SX + 6.0, 2.2]]) {
      const r = rockS.clone(); r.position.set(rx, 0, rz); r.rotation.y = Math.random() * 3; r.scale.set(1.6, 1.0, 1.6); streetGroup.add(r);
    }
    // FIX (E/I): foreground rocks + a crate near the camera path.
    for (const [rx, rz] of [[SX - 2.0, 3.6], [SX + 3.8, 3.4], [SX + 1.2, 4.6]]) {
      const r = rockS.clone(); r.position.set(rx, 0, rz); r.rotation.y = Math.random() * 3; r.scale.set(1.8, 1.1, 1.8); streetGroup.add(r);
    }
    const fgCrate = shadowed(box(0.55, 0.45, 0.55, woodMat)); fgCrate.position.set(SX - 4.8, 0.22, 3.0); fgCrate.rotation.y = 0.4; streetGroup.add(fgCrate);
  }

  // ================= BENCH (origin -32) =================
  const BX = -32;
  // bench floor + back wall
  const benchFloor = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), stoneMat);
  benchFloor.rotation.x = -Math.PI / 2; benchFloor.position.set(BX, 0.02, 0.5); benchFloor.receiveShadow = true; benchGroup.add(benchFloor);
  const bWallLow = shadowed(box(9, 1.4, 0.3, brickMat)); bWallLow.position.set(BX, 0.7, -2.5); benchGroup.add(bWallLow);
  const bWallUp = shadowed(box(9, 1.7, 0.3, plasterMat)); bWallUp.position.set(BX, 2.25, -2.5); benchGroup.add(bWallUp);
  const bRoof = shadowed(box(9.6, 0.16, 1.2, std({ color: 0xb06a48, roughness: 0.85 })));
  bRoof.position.set(BX, 3.15, -2.9); benchGroup.add(bRoof);
  // WORKBENCH — wood top + legs + lower shelf
  const benchTopY = 0.9;
  const bTop = shadowed(box(2.6, 0.08, 1.0, woodMat)); bTop.position.set(BX, benchTopY, -0.6); benchGroup.add(bTop);
  for (const [lx, lz] of [[-1.2, -0.45], [1.2, -0.45], [-1.2, 0.45], [1.2, 0.45]]) {
    const leg = shadowed(box(0.09, benchTopY, 0.09, woodMat)); leg.position.set(BX + lx, benchTopY / 2, -0.6 + lz); benchGroup.add(leg);
  }
  const bShelf = shadowed(box(2.4, 0.05, 0.9, woodMat)); bShelf.position.set(BX, 0.35, -0.6); benchGroup.add(bShelf);
  // front apron — hides the hero's legs under the bench (they showed through
  // the gap below the shelf and read as blue sticks inside the bench).
  const bApron = shadowed(box(2.6, 0.4, 0.05, woodMat)); bApron.position.set(BX, 0.65, -0.12); benchGroup.add(bApron);
  // phone being opened on the bench (cracked, half-open: body + screen tilted).
  // +0.6: the lifted half leans toward the camera with its screen up (was -1.0:
  // it stood like a tiny black laptop).
  const openPhone = phoneMesh(true, false); openPhone.position.set(BX - 0.5, benchTopY + 0.055, -0.5); benchGroup.add(openPhone);
  crackedPhoneBench = phoneMesh(true, false);
  crackedPhoneBench.rotation.x = 0.6; crackedPhoneBench.position.set(BX - 0.5, benchTopY + 0.12, -0.72);
  benchGroup.add(crackedPhoneBench);
  // 3 PARTS TRAYS — SCREEN / BATTERY / BOARD, each with its part inside.
  // FIX: shifted left (-1.0/-0.2/+0.6) + labels pushed to the front face so no label is cut.
  traysGroup = new THREE.Group(); benchGroup.add(traysGroup);
  const trayCols = [0x2a5a9a, 0x4a7a3a, 0x8a5a2a];
  const trayLabels = ['SCREEN', 'BATTERY', 'BOARD'];
  for (let i = 0; i < 3; i++) {
    const tx = BX - 1.0 + i * 0.7; // FIX: tray 3 at +0.4 (was +0.6 — its BOARD label's D was cut at the frame edge)
    const tray = shadowed(box(0.62, 0.06, 0.42, std({ color: trayCols[i], roughness: 0.85 })));
    tray.position.set(tx, benchTopY + 0.05, -0.35); traysGroup.add(tray);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.1), std({ map: labelTex(trayLabels[i]), roughness: 0.9 }));
    lab.position.set(tx, benchTopY + 0.05, -0.12); traysGroup.add(lab); // front face — was flat on top, hidden under the parts
  }
  // screen part (glossy rect) in tray 1
  const scrPart = shadowed(box(0.3, 0.02, 0.5, std({ color: 0x1a2a3a, roughness: 0.25, metalness: 0.3 })));
  scrPart.position.set(BX - 1.0, benchTopY + 0.1, -0.35); scrPart.rotation.y = 0.15; traysGroup.add(scrPart);
  // battery part in tray 2
  const batPart = shadowed(box(0.16, 0.05, 0.3, std({ color: 0x8a8f96, metalness: 0.5, roughness: 0.5 })));
  batPart.position.set(BX - 0.3, benchTopY + 0.1, -0.35); traysGroup.add(batPart);
  // board part (green PCB + chips) in tray 3
  const pcb = shadowed(box(0.26, 0.02, 0.4, std({ color: 0x2a6a34, roughness: 0.6 })));
  pcb.position.set(BX + 0.4, benchTopY + 0.1, -0.35); traysGroup.add(pcb);
  for (const [cx, cz] of [[-0.06, -0.1], [0.06, 0.08]]) {
    const chip = box(0.07, 0.02, 0.07, std({ color: 0x1a1a1a, roughness: 0.5 }));
    chip.position.set(BX + 0.4 + cx, benchTopY + 0.12, -0.35 + cz); traysGroup.add(chip);
  }
  traysGroup.visible = false;
  // tools on the bench: screwdriver set + spudger
  for (let i = 0; i < 2; i++) {
    const h = shadowed(cyl(0.03, 0.03, 0.14, std({ color: i ? 0x2a5a9a : 0xc22a2a, roughness: 0.6 }), 10));
    h.rotation.z = Math.PI / 2; h.rotation.y = 0.3; h.position.set(BX + 0.5 + i * 0.12, benchTopY + 0.04, -0.85); benchGroup.add(h);
  }
  // MULTIMETER — small box with a glowing dial (bench life)
  const meterBox = shadowed(box(0.24, 0.32, 0.08, std({ color: 0xd8a020, roughness: 0.6 })));
  meterBox.position.set(BX + 1.05, benchTopY + 0.2, -0.9); meterBox.rotation.y = -0.4; benchGroup.add(meterBox);
  const meterScr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1),
    std({ color: 0x9fd4a0, emissive: 0x4a8a4a, emissiveIntensity: 0.6, roughness: 0.4 }));
  meterScr.position.set(BX + 1.02, benchTopY + 0.26, -0.85); meterScr.rotation.y = -0.4; benchGroup.add(meterScr);
  // BENCH LAMP — small bulb on a stand, warm light.
  // FIX: visible base on the bench + a shade, so it is not a black stick + white ball.
  const lampBase = shadowed(cyl(0.09, 0.11, 0.04, std({ color: 0x3a3a3a, metalness: 0.6, roughness: 0.4 }), 10));
  lampBase.position.set(BX - 1.15, benchTopY + 0.02, -0.95); benchGroup.add(lampBase);
  const lampPole = shadowed(cyl(0.02, 0.02, 0.5, std({ color: 0x3a3a3a, metalness: 0.6, roughness: 0.4 }), 8));
  lampPole.position.set(BX - 1.15, benchTopY + 0.25, -0.95); benchGroup.add(lampPole);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8),
    std({ color: 0xffe0a0, emissive: 0xffc85a, emissiveIntensity: 0.9, roughness: 0.4 }));
  lampBulb.position.set(BX - 1.15, benchTopY + 0.52, -0.95); benchGroup.add(lampBulb);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 12, 1, true),
    std({ color: 0x2a5a34, roughness: 0.7, side: THREE.DoubleSide }));
  lampShade.position.set(BX - 1.15, benchTopY + 0.58, -0.95); benchGroup.add(lampShade);
  benchLampLight = new THREE.PointLight(0xffc85a, 0.4, 3.5, 1.4);
  benchLampLight.position.set(BX - 1.15, benchTopY + 0.5, -0.85); benchGroup.add(benchLampLight);
  // BENCH CLOCK (wall) — second clock for the repair-time beat.
  // FIX: BX-0.9 (was BX-2.2, then BX-1.2 — still cut in bnClose).
  const bClock = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), std({ map: clockFace, roughness: 0.8 }));
  bClock.position.set(BX - 0.9, 2.35, -2.32); benchGroup.add(bClock);
  benchClockHandHour = box(0.02, 0.13, 0.01, std({ color: 0x241726, roughness: 0.8 }));
  benchClockHandHour.geometry.translate(0, 0.055, 0); benchClockHandHour.position.set(BX - 0.9, 2.35, -2.30); benchGroup.add(benchClockHandHour);
  benchClockHandMin = box(0.015, 0.19, 0.01, std({ color: 0x241726, roughness: 0.8 }));
  benchClockHandMin.geometry.translate(0, 0.085, 0); benchClockHandMin.position.set(BX - 0.9, 2.35, -2.29); benchGroup.add(benchClockHandMin);
  // shelf with spare boxes above the bench — HIGH on the wall (y 2.35): the
  // first try (BX+1.2, y 1.9) sat on the boards' top-right corner, and the
  // left-side try crossed the boards' top-left corner. Boards end at y 2.1.
  const shelf = shadowed(box(2.0, 0.05, 0.4, woodMat)); shelf.position.set(BX + 1.2, 2.35, -2.3); benchGroup.add(shelf);
  for (let i = 0; i < 3; i++) {
    const sb = shadowed(box(0.4, 0.3, 0.3, std({ color: [0x8a5a2a, 0x2a5a9a, 0x4a7a3a][i], roughness: 0.9 })));
    sb.position.set(BX + 0.6 + i * 0.55, 2.52, -2.3); benchGroup.add(sb);
  }
  // BENCH BOARDS (wall) — repair / screen / battery; one visible per shot.
  // All share the centre spot — mutually exclusive, always whole + centred.
  repairBoard = wallBoard(benchGroup, 1.7, 1.0, ['1 PHONE', '2 GHANTE — ₹300'], null, BX, 1.6, -2.34);
  screenBoard = wallBoard(benchGroup, 1.7, 1.0, ['SCREEN', '₹800'], null, BX, 1.6, -2.34);
  battBoard = wallBoard(benchGroup, 1.7, 1.0, ['BATTERY ₹400', 'BOARD ₹800'], null, BX, 1.6, -2.34);
  // 2 ON PHONES on the bench (L12–13: repaired phones light up).
  // rotation +1.05: glowing screens face the camera (was -1.1: black backs).
  for (let i = 0; i < 2; i++) {
    const ph = phoneMesh(false, true);
    ph.rotation.x = 1.05; ph.position.set(BX + 0.4 + i * 0.45, benchTopY + 0.15, -0.75);
    ph.visible = false; benchGroup.add(ph); phonesOnBench.push(ph);
  }
  // HAND PROPS (FIX D) — held in the hero's hands, placed per-frame in renderFrame.
  const cashStackGroup = (n) => {
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) { const m = cashNote(); m.position.y = i * 0.022; g.add(m); }
    const band = box(0.05, 0.03 + n * 0.022, 0.16, cashBand); band.position.y = (n * 0.022) / 2; g.add(band);
    return g;
  };
  handPropGroups.cashStack = cashStackGroup(4);
  handPropGroups.cashSingle = cashStackGroup(1);
  handPropGroups.phone = phoneMesh(true, false); handPropGroups.phone.userData.tiltX = 0.35;
  handPropGroups.screw = new THREE.Group();
  handPropGroups.screw.userData.tiltZ = 0.9; // held UP, not flat out of frame (was: shaft pointed off the right edge)
  const hsH = shadowed(cyl(0.035, 0.035, 0.16, std({ color: 0xc22a2a, roughness: 0.6 }), 10));
  hsH.rotation.z = Math.PI / 2; handPropGroups.screw.add(hsH);
  const hsS = shadowed(cyl(0.012, 0.012, 0.18, std({ color: 0xb8bcc2, metalness: 0.8, roughness: 0.3 }), 8));
  hsS.rotation.z = Math.PI / 2; hsS.position.x = 0.16; handPropGroups.screw.add(hsS);
  handPropGroups.board = boardMesh(0.55, 0.34, ['REPAIR', 'BAND'], null);
  handPropGroups.board.userData.tiltX = -0.15;
  handPropGroups.board.userData.latOff = 0.35; // hand grips the board's LEFT edge (was: hand covered the A in BAND)
  for (const g of Object.values(handPropGroups)) { g.visible = false; scene.add(g); }
  // paper + pen on the bench (L8: ginna — paper the hero tears).
  // FIX: gin-ti (hisab) writing on it + fully flat ON the bench (was blank + hanging off the edge).
  const paperTex = canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#f5efdc'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b0a080'; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(16, 46 + i * 30); g.lineTo(240, 46 + i * 30); g.stroke(); }
    g.fillStyle = '#241726'; g.font = 'bold 22px sans-serif'; g.textAlign = 'left';
    g.fillText('1 PHONE = 2 GHANTE', 20, 40);
    g.fillText('₹300', 20, 100);
    g.fillText('WAQT ZYADA', 20, 160);
    g.fillText('PAISA KAM', 20, 190);
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.55), std({ map: paperTex, roughness: 0.9, side: THREE.DoubleSide }));
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.08; paper.position.set(BX + 0.3, benchTopY + 0.045, -0.35); benchGroup.add(paper);
}

// ---------- CHARACTER CARDS ----------
const CARD_CW = 1200, CARD_CH = 2000, CARD_M = 2.05;
const cardGeo = new THREE.PlaneGeometry(CARD_M * 0.6, CARD_M);
cardGeo.translate(0, CARD_M / 2 - CARD_M * 0.025, 0);
const blobTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(52,30,12,0.55)'); gr.addColorStop(1, 'rgba(52,30,12,0)');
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
// Hero: neeli shirt + apron + screwdriver wala ladka (UNNAMED).
const HERO_OUTFIT = { tunic: '#2a5a9a', shirt: '#e8eef4', skin: '#8a5a34', hair: '#1e1a20', hairStyle: 'side', moustache: '#241a14', apron: '#d8c9a6' };
const CUSTOMER1 = { tunic: '#5d7a4a', shirt: '#fef3c7', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#2a201a' };
const CUSTOMER2 = { tunic: '#c2733a', shirt: '#fef3c7', skin: '#f5c9a0', hair: '#14100c', hairStyle: 'thick' };
const CUSTOMER3 = { tunic: '#7a5a8a', shirt: '#e8e0cc', skin: '#c99067', hair: '#241a14', hairStyle: 'side' };
const CUSTOMER4 = { tunic: '#3f6a6f', skin: '#ecd0b6', hair: '#2b211c', hairStyle: 'thick', moustache: '#4a3020' };
const CUSTOMER5 = { tunic: '#8a3a3a', shirt: '#fef3c7', skin: '#9a6a42', hair: '#14100c', hairStyle: 'thick' };
const NEIGHBOUR1 = { tunic: '#54687e', skin: '#c99067', hair: '#241a14', stout: true };
const NEIGHBOUR2 = { tunic: '#c25a7a', shirt: '#fef3c7', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', dress: '#c25a7a' };
const BUYER = { tunic: '#74522f', skin: '#f5c9a0', cap: '#4f3a26', moustache: '#3a2a1c', shirt: '#f1e6cf' };
const WALKER = { tunic: '#a03a3a', shirt: '#f2e2c8', skin: '#c99067', hair: '#14100c', hairStyle: 'thick' }; // maroon — was blue, identical twin of the hero in s02a
const heroCard = new Card(), customer1Card = new Card(), customer2Card = new Card();
const customer3Card = new Card(), customer4Card = new Card(), customer5Card = new Card();
const neighbour1Card = new Card(), neighbour2Card = new Card(), buyerCard = new Card(), walkerCard = new Card();
const ALL_CARDS = [heroCard, customer1Card, customer2Card, customer3Card, customer4Card, customer5Card, neighbour1Card, neighbour2Card, buyerCard, walkerCard];
const CARDS = { hero: heroCard, customer1: customer1Card, customer2: customer2Card, customer3: customer3Card, customer4: customer4Card, customer5: customer5Card, neighbour1: neighbour1Card, neighbour2: neighbour2Card, buyer: buyerCard, walker: walkerCard };
const OUTFITS = { hero: HERO_OUTFIT, customer1: CUSTOMER1, customer2: CUSTOMER2, customer3: CUSTOMER3, customer4: CUSTOMER4, customer5: CUSTOMER5, neighbour1: NEIGHBOUR1, neighbour2: NEIGHBOUR2, buyer: BUYER, walker: WALKER };
const SEEDS = { hero: 17, customer1: 23, customer2: 29, customer3: 31, customer4: 37, customer5: 41, neighbour1: 43, neighbour2: 47, buyer: 53, walker: 59 };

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
  swayGrass.forEach((g) => { g.rotation.z = Math.sin(f * 0.03 + g.userData.ph) * 0.05; });
  ALL_CARDS.forEach((c) => c.hide());
  const cp = cam.pos;
  // one set visible at a time — no set leak (LAYOUT LOCK)
  shopGroup.visible = shot.set === 'shop';
  streetGroup.visible = shot.set === 'street';
  benchGroup.visible = shot.set === 'bench';
  // boards — only in their own shots (number kabhi pehle reveal na ho)
  hookBoard.visible = BOARD_SHOTS.hook.includes(shot.id);
  repairBoard.visible = BOARD_SHOTS.repair.includes(shot.id);
  screenBoard.visible = BOARD_SHOTS.partsScreen.includes(shot.id);
  battBoard.visible = BOARD_SHOTS.partsBatt.includes(shot.id);
  scaleBoard.visible = BOARD_SHOTS.scale.includes(shot.id);
  monthBoard.visible = BOARD_SHOTS.scaleMonth.includes(shot.id);
  shopBoardMesh.visible = BOARD_SHOTS.shopboard.includes(shot.id);
  finalBoard.visible = BOARD_SHOTS.final.includes(shot.id);
  rateBoard.visible = BOARD_SHOTS.rate.includes(shot.id);
  // per-shot props
  crackedPhoneProp.visible = PROP_SHOTS.crackedPhone.includes(shot.id);
  cashSmallGroup.visible = PROP_SHOTS.cashSmall.includes(shot.id);
  traysGroup.visible = PROP_SHOTS.trays.includes(shot.id);
  calendarMesh.visible = PROP_SHOTS.calendar.includes(shot.id);
  drawerGroup.visible = true; // counter drawer always there; slides out only in s20b
  // drawer slides out through s20b
  const drawerU = shot.id === 's20b' ? clamp(u * 1.4) : 0;
  drawerGroup.position.z = -0.36 + drawerU * 0.55; // FIX: slide 0.55 (was 0.28 — tray stayed hidden behind the panel)
  // phone row — grows one by one in s10b, full row in s17a
  const rowOn = PROP_SHOTS.phoneRow.includes(shot.id);
  const rowN = shot.id === 's10b' ? 1 + Math.floor(u * 5) : 5;
  phoneRowMeshes.forEach((p, i) => { p.visible = rowOn && i < rowN; });
  // cash big — grows through s17b/s18b
  const bigOn = PROP_SHOTS.cashBig.includes(shot.id);
  const bigN = shot.id === 's17b' ? 3 + Math.floor(u * 5) : 8;
  cashBigNotes.forEach((n, i) => { n.visible = bigOn && i < bigN; });
  // calendar pages flip through L18
  if (shot.id === 's18a' || shot.id === 's18b') {
    const page = Math.min(2, Math.floor(u * 3));
    calendarMesh.material.map = calendarTexs[page]; calendarMesh.material.needsUpdate = true;
  }
  // ON phones — bench pair in L12–13, shop trio in L22
  phonesOnBench.forEach((p) => { p.visible = shot.id === 's12a' || shot.id === 's13a'; });
  phonesOnShop.forEach((p) => { p.visible = shot.id === 's22a' || shot.id === 's22b'; });
  // clocks — L6: 2 hours pass, minute hand spins fast
  const clockSpin = (shot.id === 's06a' || shot.id === 's06b') ? f * 0.06 : f * 0.002;
  clockHandMin.rotation.z = -clockSpin; clockHandHour.rotation.z = -clockSpin / 12;
  benchClockHandMin.rotation.z = -clockSpin; benchClockHandHour.rotation.z = -clockSpin / 12;
  // bulb flicker (subtle, warm in the evening)
  if (bulbLight) bulbLight.intensity = (ENVS[shot.env].bulb) * (1 + Math.sin(f * 0.08) * 0.08);
  // HERO — always from the HERO table (CAST never holds the hero).
  const H = HERO[shot.id];
  if (H) {
    let hx = H.x, hz = H.z, step = 0;
    if (H.walk) { hx = H.x + (H.walk[0] - H.x) * u; hz = H.z + (H.walk[1] - H.z) * u; step = u * 2; }
    drawChar(heroCard, 17, HERO_OUTFIT, H.expr, H.R, H.L, f, cp, hx, 0, hz, H.s, step, H.lift ?? null, H.tilt || 0, null);
  }
  // HAND PROPS — at the hero's hand (arm pose → hand offset in card space;
  // the card faces the camera, so lateral = camera-right, forward = toward camera).
  Object.values(handPropGroups).forEach((g) => { g.visible = false; });
  const HP = HAND_PROPS[shot.id];
  if (HP && H) {
    let hx = H.x, hz = H.z;
    if (H.walk) { hx = H.x + (H.walk[0] - H.x) * u; hz = H.z + (H.walk[1] - H.z) * u; }
    const fwd = new THREE.Vector3(hx - cp[0], 0, hz - cp[2]).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const yaw = Math.atan2(cp[0] - hx, cp[2] - hz);
    const hs = H.s || 1;
    // Hand offsets in CARD space (canvas 600x1000 → card 1.23x2.05 m, 1 unit = 0.00205 m):
    // reach hand = pts[2] (292u lateral, y 345 → 1.29 m), up = (150u, 1.41), etc.
    const HAND_POS = { reach: [0.60, 1.29], up: [0.31, 1.41], point: [0.50, 1.11], belly: [0.05, 0.79], hang: [0.22, 0.65], wave: [0.38, 1.35], lift: [0.30, 1.44], shield: [0.22, 0.68], hip: [0.31, 0.77], cross: [0.22, 0.92] };
    for (const { side, kind } of HP) {
      const g = handPropGroups[kind]; if (!g) continue;
      const pose = side === 'R' ? H.R : H.L;
      const [lat, ht] = HAND_POS[pose] || HAND_POS.hang;
      const sgn = side === 'R' ? 1 : -1;
      const latOff = g.userData.latOff || 0;
      g.position.set(hx + right.x * (sgn * lat * hs + latOff) + fwd.x * 0.15, ht * hs + (g.userData.yOff || 0), hz + right.z * (sgn * lat * hs + latOff) + fwd.z * 0.15);
      g.rotation.set(g.userData.tiltX || 0, yaw, g.userData.tiltZ || 0);
      g.visible = true;
    }
  }
  // CAST — additive.
  const cast = CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      const card = CARDS[c.who]; if (!card) continue;
      let cx = c.x, cz = c.z, step = 0;
      if (c.x2 !== undefined) { cx = c.x + (c.x2 - c.x) * u; cz = c.z + (c.z2 - c.z) * u; step = u * 2; }
      drawChar(card, SEEDS[c.who] ?? 17, OUTFITS[c.who] ?? HERO_OUTFIT, c.expr || 'neutral', c.R || 'hang', c.L || 'hang', f, cp, cx, 0, cz, c.s ?? 1, step, null, 0, null);
    }
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
buildWorld().then(() => { window.ready = true; }).catch((e) => { window.err = String(e.message || e); });
