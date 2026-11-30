// "Darzi" — FULL video engine (L1–L22, 66.72 s, 41 shots, 2002f @30fps).
// ENGINE V2: real GLB models + real textures + lit materials + sun shadows.
// Fresh world: darzi ki dukaan interior + gali exterior + almari/home.
// Sets: shop (0,0,0) + street (+32,0,0) + home (-32,0,0). Boards ONLY.
// LIVING TALLY: 20 shirt ki row (L15) + paise ka dher (L15) +
// calendar 25 din (L18) + lifafa (L22). SPINE: inch tape (L9 idea, L11 faisla).
// Env: dopahar (L1–6) → dhalti dopahar (L7–10) → sunahri (L11–16) →
// shaam (L17–22, dukaan ki peeli batti + garam roshni, bahar andhera).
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
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd8e8f0, 18, 95);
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
const sun = new THREE.DirectionalLight(0xfff2e0, 1.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0004;
scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0xffffff, 0x9a8a7a, 1.15);
scene.add(hemi);
const fill = new THREE.DirectionalLight(0xffe0b8, 0.5);
fill.position.set(5, 6, 10); scene.add(fill);

// ---------- SKY — 4 gradients (noon/late/golden/evening) + clouds + birds ----------
function skyTex(stops) {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
const SKIES = {
  noon: skyTex([[0, '#2f6ab0'], [0.5, '#7ab8e8'], [1, '#e8f4f8']]),
  late: skyTex([[0, '#2f5aa8'], [0.5, '#f08a2e'], [1, '#ffd27a']]),
  golden: skyTex([[0, '#a84a34'], [0.55, '#e88a4a'], [1, '#ffe0b0']]),
  evening: skyTex([[0, '#141c38'], [0.55, '#3a4a7a'], [1, '#c86a4a']]),
};
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(130, 32, 16),
  new THREE.MeshBasicMaterial({ map: SKIES.noon, side: THREE.BackSide, fog: false }));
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
sunDisc.position.set(6, 16, -60); scene.add(sunDisc);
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
const birdMat = new THREE.MeshBasicMaterial({ color: 0x3a3230, fog: false });
const birds = [];
function birdAt(bx, by, bz) {
  const b = new THREE.Group();
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.08), birdMat);
  w1.rotation.z = 0.5; w1.position.x = -0.19; b.add(w1);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.08), birdMat);
  w2.rotation.z = -0.5; w2.position.x = 0.19; b.add(w2);
  b.position.set(bx, by, bz); b.userData.bx = bx; b.userData.by = by; scene.add(b); birds.push(b);
}
for (const p of [[-38, 11, -20], [-6, 12.5, -22], [26, 10.5, -18], [36, 12, -24], [-20, 9.5, -15], [12, 13, -26], [-14, 10, -16], [28, 10, -14], [38, 11.5, -18], [-38, 10.5, -16], [-26, 12, -20], [20, 9, -12]]) birdAt(...p);

// ---------- ENV: light = time ----------
// SEEKH 3: shaam dopahar jaisi NAHI — gehra neela aasmaan, halka thanda suraj,
// dukaan ki peeli batti (lamp lights) + garam roshni. Har env ka sky, fog,
// suraj aur batti alag.
const SET_CENTER = { shop: [0, 0, 0], street: [32, 0, 0], home: [-32, 0, 0] };
const ENVS = {
  noon: { fog: [0xd8e8f0, 18, 95], hemi: [0xffffff, 0x9a8a7a, 1.15], sun: [0xfff2e0, 1.9, 5, 16, 4], exp: 1.12, sunDisc: [6, 16, -60, 0xffffff, 0.9], lamp: 0, cloudOp: 0.96, birds: true },
  late: { fog: [0xe8b878, 18, 95], hemi: [0xffe8c8, 0x9a7a5a, 1.05], sun: [0xffe0a0, 1.7, -10, 9, 6], exp: 1.1, sunDisc: [-10, 9, -60, 0xffe0a0, 1.0], lamp: 0.6, cloudOp: 0.9, birds: true },
  golden: { fog: [0xe8c098, 16, 85], hemi: [0xffe0b8, 0x8a6a4a, 0.95], sun: [0xff8a3d, 1.8, -14, 5, 6], exp: 1.12, sunDisc: [-16, 7, -60, 0xffb060, 1.2], lamp: 2.5, cloudOp: 0.85, birds: true },
  evening: { fog: [0x2a3048, 14, 70], hemi: [0x4a5578, 0x3a2a1a, 0.65], sun: [0x5a6a9a, 0.6, -12, 4, 6], exp: 1.05, sunDisc: [-18, 3.0, -60, 0xff8040, 0.7], lamp: 6, cloudOp: 0.35, birds: false },
};
let shopLamp, streetLamp, homeLamp, wardLight, bulbMatShop, bulbMatStreet, bulbMatHome, signMat;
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
  cloudMat.opacity = E.cloudOp;
  birds.forEach((b) => { b.visible = E.birds; });
  if (shopLamp) shopLamp.intensity = E.lamp;
  if (streetLamp) streetLamp.intensity = E.lamp * 0.8;
  if (homeLamp) homeLamp.intensity = E.lamp * 0.9;
  if (wardLight) wardLight.intensity = E.lamp * 0.7;
  const glow = E.lamp > 0.5 ? 1.6 : 0.25;
  if (bulbMatShop) bulbMatShop.emissiveIntensity = glow;
  if (bulbMatStreet) bulbMatStreet.emissiveIntensity = glow;
  if (bulbMatHome) bulbMatHome.emissiveIntensity = glow;
  if (signMat) signMat.emissiveIntensity = env === 'evening' ? 0.45 : (env === 'golden' ? 0.2 : 0.05);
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
const homeGroup = new THREE.Group(); scene.add(homeGroup);
const railShirts = [];      // 20 shirts on the back rail (L15 tally)
// Fill order for the two-row rail: centre-out per row — top row first,
// then bottom row (indices 0..9 = top row, 10..19 = bottom row).
const RAIL_ORDER = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9, 14, 15, 13, 16, 12, 17, 11, 18, 10, 19];
const sideShirts = [];      // side-wall rail shirts (flutter)
const streetCloths = [];    // gali clothes-line shirts (flutter)
const homeCloths = [];      // almari ke kapde (slight sway)
const steamPuffs = [];      // press/iron steam
let b3000Board, rateBoard, b75000Board, fittingBoard, gayaBoard, badalBoard;
let calendarMesh, calendarTexs = [];
let timerMesh, phoneMesh, tag999Mesh, tag2000Mesh, parcelMesh;
let moneyMeshes = [], lifafaMesh, heldShirtMesh;
let shirtsSpan = SPANS.shirts15, moneySpan = SPANS.money15;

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
    if (lines[1]) { g.fillStyle = '#f2e2c8'; fitFont(g, lines[1], 54, 460); g.fillText(lines[1], 256, 212); }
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
// Shirt: body + sleeves + collar, hangs from a hook point (top y = hy).
// Default size 0.5×0.62 — the 20-shirt rail must read from 5m away.
function shirtMesh(color, w = 0.5, h = 0.62) {
  const g = new THREE.Group();
  const mat = std({ color, roughness: 0.95, side: THREE.DoubleSide });
  const body = shadowed(box(w, h, 0.04, mat)); body.position.y = -h / 2; g.add(body);
  for (const s of [-1, 1]) {
    const sl = shadowed(box(0.14, 0.3, 0.04, mat));
    sl.position.set(s * (w / 2 + 0.05), -0.18, 0); sl.rotation.z = s * 0.5; g.add(sl);
  }
  const collar = box(w * 0.4, 0.06, 0.05, std({ color: 0xffffff, roughness: 0.9 }));
  collar.position.y = -0.03; g.add(collar);
  return g;
}
// Pant: long, hangs to the floor (L6 "lambi pant").
function pantMesh(color) {
  const g = new THREE.Group();
  const mat = std({ color, roughness: 0.95, side: THREE.DoubleSide });
  const waist = shadowed(box(0.36, 0.12, 0.04, mat)); waist.position.y = -0.06; g.add(waist);
  for (const s of [-1, 1]) {
    const leg = shadowed(box(0.15, 0.85, 0.04, mat));
    leg.position.set(s * 0.09, -0.55, 0); g.add(leg);
  }
  return g;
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

  // ================= SHOP (origin) — SEEKH 2: duniya bhari =================
  // wooden shop floor (no khaali mitti inside the dukaan) — deep enough
  // that the wide cameras never see the dirt band at the frame bottom
  const shopFloor = new THREE.Mesh(new THREE.PlaneGeometry(9, 10), woodMat);
  shopFloor.rotation.x = -Math.PI / 2; shopFloor.position.set(0, 0.02, 1.5); shopFloor.receiveShadow = true; shopGroup.add(shopFloor);
  // back wall: brick lower + plaster upper (TALLER — 3.8 top — so the sky
  // never fills half the frame in wides and close-ups); side walls; thin roof cap on wall only
  const wallLow = shadowed(box(9, 1.4, 0.3, brickMat)); wallLow.position.set(0, 0.7, -2.5); shopGroup.add(wallLow);
  const wallUp = shadowed(box(9, 2.4, 0.3, plasterMat)); wallUp.position.set(0, 2.6, -2.5); shopGroup.add(wallUp);
  for (const sx of [-4.5, 4.5]) {
    const sw = shadowed(box(0.3, 3.8, 6.5, plasterMat)); sw.position.set(sx, 1.9, 0.6); shopGroup.add(sw);
  }
  const roof = shadowed(box(9.6, 0.16, 1.2, std({ color: 0xb06a48, roughness: 0.85 })));
  roof.position.set(0, 3.85, -2.9); roof.rotation.z = 0.04; shopGroup.add(roof);
  // hanging bulb — dukaan ki batti (evening me garam roshni)
  bulbMatShop = std({ color: 0xffe8b0, emissive: 0xffc85a, emissiveIntensity: 0.25, roughness: 0.4 });
  const cord = cyl(0.015, 0.015, 0.6, std({ color: 0x2a201a, roughness: 1 }), 6);
  cord.position.set(0, 2.8, 0.5); shopGroup.add(cord);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), bulbMatShop);
  bulb.position.set(0, 2.45, 0.5); shopGroup.add(bulb);
  const shade = shadowed(cyl(0.22, 0.1, 0.12, std({ color: 0x2a6a4a, roughness: 0.7, metalness: 0.3 }), 14));
  shade.position.set(0, 2.55, 0.5); shopGroup.add(shade);
  shopLamp = new THREE.PointLight(0xffc85a, 0, 7, 1.4);
  shopLamp.position.set(0, 2.3, 0.5); shopGroup.add(shopLamp);

  // ---- work table + SEWING MACHINE (hero ka kaam) ----
  const tableTop = shadowed(box(2.0, 0.08, 1.0, woodMat)); tableTop.position.set(-1.6, 0.85, -0.6); shopGroup.add(tableTop);
  for (const [lx, lz] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) {
    const leg = shadowed(box(0.08, 0.85, 0.08, woodMat)); leg.position.set(-1.6 + lx, 0.42, -0.6 + lz); shopGroup.add(leg);
  }
  // machine: black cast body on the table — base + column + arm + needle + wheel
  const machMat = std({ color: 0x1e1e24, metalness: 0.6, roughness: 0.45 });
  const goldMat = std({ color: 0xc8a84a, metalness: 0.8, roughness: 0.3 });
  const mBase = shadowed(box(0.55, 0.06, 0.3, machMat)); mBase.position.set(-1.6, 0.93, -0.6); shopGroup.add(mBase);
  const mCol = shadowed(box(0.1, 0.32, 0.12, machMat)); mCol.position.set(-1.82, 1.1, -0.6); shopGroup.add(mCol);
  const mArm = shadowed(box(0.42, 0.1, 0.12, machMat)); mArm.position.set(-1.65, 1.24, -0.6); shopGroup.add(mArm);
  const mNeedle = cyl(0.008, 0.008, 0.16, goldMat, 6); mNeedle.position.set(-1.47, 1.12, -0.6); shopGroup.add(mNeedle);
  const mWheel = shadowed(cyl(0.09, 0.09, 0.03, goldMat, 16)); mWheel.rotation.x = Math.PI / 2; mWheel.position.set(-1.88, 1.22, -0.6); shopGroup.add(mWheel);
  // cloth under the needle (machine par kaam dikhe)
  const clothPiece = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), std({ color: 0x4f7fb8, roughness: 0.95, side: THREE.DoubleSide }));
  clothPiece.rotation.x = -Math.PI / 2; clothPiece.position.set(-1.5, 0.97, -0.55); shopGroup.add(clothPiece);
  // scissors + chalk + inch tape ON the table (bases touch the tabletop)
  const steelMat = std({ color: 0xb8bcc2, metalness: 0.8, roughness: 0.3 });
  for (const s of [-1, 1]) {
    const blade = shadowed(box(0.02, 0.012, 0.22, steelMat));
    blade.position.set(-1.1 + s * 0.02, 0.9, -0.35); blade.rotation.y = s * 0.35; shopGroup.add(blade);
  }
  const scRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), goldMat);
  scRing.rotation.x = Math.PI / 2; scRing.position.set(-1.1, 0.9, -0.22); shopGroup.add(scRing);
  for (const [cx, cz] of [[-2.2, -0.3], [-2.05, -0.45]]) {
    const chalk = shadowed(box(0.05, 0.02, 0.02, std({ color: 0xffffff, roughness: 1 })));
    chalk.position.set(cx, 0.9, cz); chalk.rotation.y = 0.5; shopGroup.add(chalk);
  }
  // inch tape: yellow strip coiled on the table + a strip draped over the edge
  const tapeMat = std({ color: 0xf2d81c, roughness: 0.8 });
  const tapeCoil = shadowed(cyl(0.07, 0.07, 0.02, tapeMat, 16)); tapeCoil.position.set(-2.3, 0.9, -0.8); shopGroup.add(tapeCoil);
  const tapeStrip = shadowed(box(0.05, 0.012, 0.5, tapeMat)); tapeStrip.position.set(-1.05, 0.9, -0.85); tapeStrip.rotation.y = 0.3; shopGroup.add(tapeStrip);

  // ---- counter (fitting + paise) ----
  const counterTop = shadowed(box(1.6, 0.08, 0.8, woodMat)); counterTop.position.set(1.8, 0.85, 0.4); shopGroup.add(counterTop);
  for (const [lx, lz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) {
    const leg = shadowed(box(0.08, 0.85, 0.08, woodMat)); leg.position.set(1.8 + lx, 0.42, 0.4 + lz); shopGroup.add(leg);
  }
  // ironing board + press (iron) with steam
  const ironBoard = shadowed(box(1.1, 0.05, 0.35, std({ color: 0xe8e0cc, roughness: 0.9 })));
  ironBoard.position.set(3.4, 0.8, -0.6); shopGroup.add(ironBoard);
  for (const [lx, lz] of [[-0.45, 0], [0.45, 0]]) {
    const leg = shadowed(box(0.05, 0.8, 0.05, steelMat)); leg.position.set(3.4 + lx, 0.4, -0.6 + lz); shopGroup.add(leg);
  }
  const iron = shadowed(box(0.28, 0.1, 0.16, std({ color: 0x3a3f46, metalness: 0.6, roughness: 0.4 })));
  iron.position.set(3.4, 0.88, -0.6); shopGroup.add(iron);
  const ironHandle = shadowed(box(0.2, 0.04, 0.05, machMat)); ironHandle.position.set(3.4, 0.95, -0.6); shopGroup.add(ironHandle);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), steamMat.clone());
    s.position.set(3.4, 1.1, -0.6); s.userData.ph = i * 0.33; shopGroup.add(s); steamPuffs.push(s);
  }

  // ---- back-wall rail: 20 shirts in TWO rows (L15 tally) + 2-3 suits early
  // TWO rows of 10 (not one row of 20): a single 5.7 m row can never fit a
  // 9:16 frame whole — two rows at y 1.55 and y 1.0 (x -1.35..1.35) show all
  // 20 shirts countable in ONE frame. First 3 sit CENTRE of the top row
  // (x -0.15/0.15/-0.45) so the "khaali dukaan" suits read in med shots;
  // the rows then fill CENTRE-OUT (top row first, then bottom) so the L15
  // count grows visibly from the middle. Bottom bar appears only from L15
  // (the shop fills up then — no bare bar in the empty-shop shots).
  const railBar = shadowed(cyl(0.025, 0.025, 6.4, steelMat, 8));
  railBar.rotation.z = Math.PI / 2; railBar.position.set(-0.15, 1.55, -2.2); shopGroup.add(railBar);
  const railBar2 = shadowed(cyl(0.025, 0.025, 3.0, steelMat, 8));
  railBar2.rotation.z = Math.PI / 2; railBar2.position.set(0, 1.0, -2.05); shopGroup.add(railBar2);
  shopGroup.userData.railBar2 = railBar2;
  const shirtCols = [0xe8641c, 0x4f7fb8, 0xf2e2c8, 0x5d8a3a, 0xc25a7a, 0xd9a441, 0x54687e, 0x8a5d3b, 0x3f6a6f, 0xe8e0cc, 0x7a5a8a, 0x4a6a8a, 0xb8322f, 0x6a8a4a, 0xd9c441, 0x9a6a42, 0x5a4a8a, 0x2a7a6a, 0xe8a020, 0x748a9a];
  // rail index: 0..9 = top row (col 0..9, x -1.35..1.35), 10..19 = bottom row.
  const railColX = (col) => -1.35 + col * 0.3;
  const railRowY = (i) => i < 10 ? 1.55 : 1.0;
  const railRowZ = (i) => i < 10 ? -2.2 : -2.05;
  for (let i = 0; i < 20; i++) {
    const sh = shirtMesh(shirtCols[i]);
    // z-stagger: packed shirts (0.5 wide at 0.3 spacing) overlap — alternate
    // depth by 0.03 so coplanar faces never z-fight.
    sh.position.set(railColX(i % 10), railRowY(i), railRowZ(i) + (i % 2) * 0.03);
    sh.userData.ph = i * 0.7; sh.visible = false;
    shopGroup.add(sh); railShirts.push(sh);
  }
  // side-wall rail (left): 5 shirts, always visible, fluttering
  const sideBar = shadowed(cyl(0.025, 0.025, 2.4, steelMat, 8));
  sideBar.rotation.x = Math.PI / 2; sideBar.position.set(-4.3, 1.55, 0.6); shopGroup.add(sideBar);
  for (let i = 0; i < 5; i++) {
    const sh = shirtMesh(shirtCols[(i * 3 + 1) % 20]);
    sh.position.set(-4.3, 1.55, -0.4 + i * 0.5); sh.rotation.y = Math.PI / 2;
    sh.userData.ph = i * 1.1; shopGroup.add(sh); sideShirts.push(sh);
  }
  // L6 special: chhoti shirt + lambi pant on the rail (pulled forward,
  // centre-frame so the rail shot reads them)
  const shortShirt = shirtMesh(0xd9a441, 0.3, 0.38);
  shortShirt.position.set(-0.5, 1.55, -2.05); shortShirt.visible = false; shopGroup.add(shortShirt);
  const longPant = pantMesh(0x54687e);
  longPant.position.set(0.1, 1.55, -2.05); longPant.visible = false; shopGroup.add(longPant);
  shopGroup.userData.shortShirt = shortShirt; shopGroup.userData.longPant = longPant;

  // ---- mirror (fitting dikhata hai) — HIGH (2.1) and RIGHT (x 4.0) so the
  // rail bar never crosses it and it never peeks cut into the board shots;
  // glass is light + slightly emissive so it reads as a mirror, not a black
  // board (no env-map: high metalness = pitch black)
  const mirrorFrame = shadowed(box(0.85, 1.15, 0.05, woodMat)); mirrorFrame.position.set(4.0, 2.1, -2.33); shopGroup.add(mirrorFrame);
  const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.02),
    std({ color: 0xe8f0f2, metalness: 0.2, roughness: 0.12, emissive: 0x6a7a88, emissiveIntensity: 0.25 }));
  mirrorGlass.position.set(4.0, 2.1, -2.30); shopGroup.add(mirrorGlass);
  // mirror glint: bright diagonal band (glass reads as glass, not grey board)
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
  glint.position.set(3.88, 2.1, -2.29); glint.rotation.z = 0.5; shopGroup.add(glint);

  // ---- shelf with button boxes + thread reels (left wall) ----
  const shelf = shadowed(box(1.4, 0.05, 0.35, woodMat)); shelf.position.set(-3.6, 1.5, -2.3); shopGroup.add(shelf);
  const shelf2 = shadowed(box(1.4, 0.05, 0.35, woodMat)); shelf2.position.set(-3.6, 1.05, -2.3); shopGroup.add(shelf2);
  const boxCols = [0xb8322f, 0x4f7fb8, 0xd9a441, 0x5d8a3a, 0x7a5a8a, 0xe8641c];
  for (let i = 0; i < 6; i++) {
    const b = shadowed(box(0.2, 0.16, 0.2, std({ color: boxCols[i], roughness: 0.9 })));
    b.position.set(-4.1 + (i % 3) * 0.5, 1.6, -2.3); shopGroup.add(b);
  }
  for (let i = 0; i < 5; i++) {
    const reel = shadowed(cyl(0.05, 0.05, 0.12, std({ color: [0xe8641c, 0x4f7fb8, 0xf2d81c, 0x5d8a3a, 0xc25a7a][i], roughness: 0.8 }), 10));
    reel.position.set(-4.1 + i * 0.28, 1.14, -2.3); shopGroup.add(reel);
  }
  // wall clock (ghadi — L8/L10) + picture frame
  const clockFace = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f8f4e8'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#241726'; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#241726'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center';
    g.fillText('12', 64, 26); g.fillText('6', 64, 112); g.fillText('3', 108, 70); g.fillText('9', 20, 70);
    g.strokeStyle = '#241726'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 34); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(88, 74); g.stroke();
  });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.20, 24), std({ map: clockFace, roughness: 0.7 }));
  // FIX R10-4: ghadi x -1.4 → -1.55, radius 0.22 → 0.20 — shTable shots me right
  // edge se kati thi; -1.75 close-ups me left edge kaat raha tha (regression),
  // isliye -1.55 beech ka raasta (s11a me ~60px margin, close-up me ~30px).
  // Calendar (-2.6) se takraati nahi (ghadi -1.75..-1.35, calendar -2.88..-2.33).
  clock.position.set(-1.55, 2.3, -2.32); shopGroup.add(clock);
  const picTex = canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#7ab8e0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2e2a8'; g.beginPath(); g.arc(200, 40, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4a7a3a'; g.beginPath(); g.moveTo(0, h); g.lineTo(80, 90); g.lineTo(170, h); g.closePath(); g.fill();
  });
  const picFrame = shadowed(box(0.78, 0.58, 0.04, woodMat)); picFrame.position.set(0.6, 2.35, -2.35); shopGroup.add(picFrame);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), std({ map: picTex, roughness: 0.9 }));
  pic.position.set(0.6, 2.35, -2.32); shopGroup.add(pic);

  // ---- calendar (3 din / 25 din) — wall-mounted, left of centre ----
  const calTexFn = (month, big, marked) => canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#f5efdc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8322f'; g.fillRect(0, 0, w, 52);
    g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText(month, w / 2, 38);
    g.fillStyle = '#241726'; g.font = 'bold 110px sans-serif'; g.fillText(big, w / 2, 190);
    g.strokeStyle = '#8a7a5a'; g.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) g.strokeRect(14 + c * 33, 210 + r * 26, 30, 23);
    if (marked) {
      g.strokeStyle = '#b8322f'; g.lineWidth = 5;
      for (let i = 0; i < 25; i++) {
        const cx = 29 + (i % 7) * 33, cy = 222 + Math.floor(i / 7) * 26;
        g.beginPath(); g.moveTo(cx - 10, cy - 8); g.lineTo(cx + 10, cy + 8); g.stroke();
      }
    }
  });
  calendarTexs = [calTexFn('3 DIN', '3', false), calTexFn('MAHINA', '25', true)];
  calendarMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.68), std({ map: calendarTexs[0], roughness: 0.9 }));
  calendarMesh.position.set(-2.6, 2.35, -2.32); calendarMesh.visible = false; shopGroup.add(calendarMesh);

  // ---- boards (shop) ----
  // FIX R11-1: board 1.6 → 1.5 wide + shBoard cam x 1.40 → 1.57 — R10 me
  // board right edge se kata tha (cam 1.40 par board ka right kona frame se
  // bahar), aur cam 1.75 par mirror ki safed jhalak aati thi. Beech ka
  // raasta: cam 1.57 + chhota board — board poora margin ke saath andar,
  // mirror ka left kinara frame se ~8px bahar.
  b3000Board = boardOnPosts(shopGroup, 1.5, 1.0, ['₹3,000', 'ROZ'], null, 2.2, 1.35, -1.0, -0.1);
  b75000Board = boardOnPosts(shopGroup, 1.7, 1.0, ['₹75,000', 'MAHINA'], null, 1.8, 1.35, -1.0, -0.08);
  // rate board — wall-mounted, HIGH (2.2) so the rail bar (1.55) never crosses it
  rateBoard = new THREE.Group(); shopGroup.add(rateBoard);
  const rb = boardMesh(1.5, 0.9, ['₹150', '20 MINUTE'], null);
  rb.position.set(2.2, 2.2, -2.30); rateBoard.add(rb);
  // GAYA? / BADAL GAYA? — two boards side by side (L21)
  gayaBoard = boardOnPosts(shopGroup, 1.3, 0.85, ['GAYA?', ''], null, -1.4, 1.3, -1.0, 0.08);
  badalBoard = boardOnPosts(shopGroup, 1.5, 0.85, ['BADAL GAYA?', ''], null, 1.4, 1.3, -1.0, -0.08);

  // ---- timer (20 MIN) — stands on the work table ----
  const timerTex = canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#241726'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#b8322f'; g.font = 'bold 84px monospace'; g.textAlign = 'center'; g.fillText('20:00', w / 2, 108);
    g.fillStyle = '#241726'; g.font = 'bold 36px sans-serif'; g.fillText('MINUTE', w / 2, 160);
  });
  timerMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), std({ map: timerTex, roughness: 0.8 }));
  timerMesh.position.set(-0.9, 1.06, -0.35); timerMesh.rotation.x = -0.2; timerMesh.visible = false; shopGroup.add(timerMesh);

  // ---- phone (padosi ka + table par side rakha) ----
  phoneMesh = new THREE.Group(); shopGroup.add(phoneMesh);
  const phBody = shadowed(box(0.13, 0.24, 0.02, std({ color: 0x1e1e24, roughness: 0.4 }))); phoneMesh.add(phBody);
  const phScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.2),
    std({ color: 0x9fd4ff, emissive: 0x4a90d8, emissiveIntensity: 0.9, roughness: 0.3 }));
  phScreen.position.z = 0.012; phoneMesh.add(phScreen);
  phoneMesh.visible = false;

  // ---- tags: ₹999 (shirt) / ₹2,000 (suit) ----
  const tagTexFn = (txt) => canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b8322f'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#b8322f'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.fillText(txt, w / 2, 84);
  });
  tag999Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), std({ map: tagTexFn('₹999'), roughness: 0.9, side: THREE.DoubleSide }));
  tag999Mesh.visible = false; shopGroup.add(tag999Mesh);
  tag2000Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), std({ map: tagTexFn('₹2,000'), roughness: 0.9, side: THREE.DoubleSide }));
  tag2000Mesh.visible = false; shopGroup.add(tag2000Mesh);

  // ---- return parcel (L6) — brown box on the floor by the table ----
  parcelMesh = new THREE.Group(); shopGroup.add(parcelMesh);
  const pBox = shadowed(box(0.5, 0.35, 0.35, std({ color: 0xa8763e, roughness: 0.95 }))); parcelMesh.add(pBox);
  const pTape = box(0.52, 0.36, 0.08, std({ color: 0xe8e0cc, roughness: 0.9 })); parcelMesh.add(pTape);
  parcelMesh.position.set(0.9, 0.18, 1.7); parcelMesh.visible = false;

  // ---- money stack (paise ka dher) on the counter ----
  const cashMat = std({ color: 0x4a7a3a, roughness: 0.85 });
  const cashBand = std({ color: 0xe8e0cc, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const st = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const n = shadowed(box(0.26, 0.02, 0.15, cashMat)); n.position.set(0, j * 0.022, 0); st.add(n);
    }
    const band = box(0.05, 0.07, 0.16, cashBand); band.position.set(0, 0.03, 0); st.add(band);
    st.position.set(1.8 + (i % 3) * 0.35 - 0.35, 0.92, 0.4 + Math.floor(i / 3) * 0.28 - 0.14);
    st.visible = false; shopGroup.add(st); moneyMeshes.push(st);
  }
  // ---- lifafa (envelope, L22) on the counter ----
  lifafaMesh = new THREE.Group(); shopGroup.add(lifafaMesh);
  const lfBody = shadowed(box(0.4, 0.03, 0.28, std({ color: 0xe8ddc0, roughness: 0.9 }))); lifafaMesh.add(lfBody);
  const lfSeal = box(0.4, 0.012, 0.1, std({ color: 0xb8322f, roughness: 0.8 })); lfSeal.position.set(0, 0.02, -0.06); lifafaMesh.add(lfSeal);
  lifafaMesh.position.set(1.5, 0.92, 0.65); lifafaMesh.visible = false;

  // ---- held shirt (customer ke haath me, L3) ----
  heldShirtMesh = shirtMesh(0x4f7fb8, 0.36, 0.48);
  heldShirtMesh.position.set(-1.05, 1.35, 1.25); heldShirtMesh.visible = false; shopGroup.add(heldShirtMesh);

  // ---- stool + chair (khaali dukaan, L8 intezar) — stool left of the
  // hero's path, never in front of his legs in the wide shots
  const stool = shadowed(cyl(0.22, 0.22, 0.06, woodMat, 14)); stool.position.set(-0.9, 0.5, 1.8); shopGroup.add(stool);
  const stoolLeg = shadowed(cyl(0.04, 0.05, 0.5, woodMat, 8)); stoolLeg.position.set(-0.9, 0.25, 1.8); shopGroup.add(stoolLeg);
  const chair = new THREE.Group(); shopGroup.add(chair);
  const chSeat = shadowed(box(0.45, 0.05, 0.45, woodMat)); chSeat.position.y = 0.45; chair.add(chSeat);
  const chBack = shadowed(box(0.45, 0.5, 0.05, woodMat)); chBack.position.set(0, 0.72, -0.2); chair.add(chBack);
  for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
    const leg = shadowed(box(0.05, 0.45, 0.05, woodMat)); leg.position.set(lx, 0.22, lz); chair.add(leg);
  }
  chair.position.set(-3.2, 0, 1.2); chair.rotation.y = 0.4;
  // FIX R10-7 (v2): wide/med shots me neeche ka third khaali lakdi lagta tha —
  // foreground floor props (base floor ko chhooti hai). 9:16 me horizontal FOV
  // tang hai, isliye props camera-axis ke paas rakhe hain (x -0.2..1.7, z 3.2..3.9):
  // kapdon ka bundle (wide+med dono me), kapdon wali tokri (med me),
  // doosra stool (wide me). Bundle chhota (0.45) taaki foreground me
  // slab jaisa bada na lage. Hero ke raste (z<=1.7) se door; board/table
  // shots me frame ke neeche ya camera ke peeche rehte hain.
  const foldCols = [0x4f7fb8, 0xe8641c, 0xf2e2c8];
  for (let i = 0; i < 3; i++) {
    const fold = shadowed(box(0.45, 0.07, 0.32, std({ color: foldCols[i], roughness: 0.95 })));
    fold.position.set(0.8, 0.035 + i * 0.075, 3.6); fold.rotation.y = (i % 2 ? 0.14 : -0.1); shopGroup.add(fold);
  }
  const foldTop = shadowed(box(0.3, 0.06, 0.22, std({ color: 0x5d8a3a, roughness: 0.95 })));
  foldTop.position.set(0.8, 0.26, 3.6); foldTop.rotation.y = 0.4; shopGroup.add(foldTop);
  const basketBody = shadowed(cyl(0.3, 0.24, 0.38, std({ color: 0x9a7a4a, roughness: 1 }), 12));
  basketBody.position.set(-0.2, 0.19, 3.9); shopGroup.add(basketBody);
  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 18), std({ color: 0x7a5a34, roughness: 1 }));
  basketRim.rotation.x = Math.PI / 2; basketRim.position.set(-0.2, 0.38, 3.9); shopGroup.add(basketRim);
  for (const [bx, bz, col, ry] of [[-0.12, 0, 0xc25a7a, 0.3], [0.1, 0.06, 0x5d8a3a, -0.2]]) {
    const bCloth = shadowed(box(0.26, 0.16, 0.2, std({ color: col, roughness: 0.95 })));
    bCloth.position.set(-0.2 + bx, 0.44, 3.9 + bz); bCloth.rotation.y = ry; shopGroup.add(bCloth);
  }
  const stool2 = shadowed(cyl(0.22, 0.22, 0.06, woodMat, 14)); stool2.position.set(1.7, 0.5, 3.6); shopGroup.add(stool2);
  const stool2Leg = shadowed(cyl(0.04, 0.05, 0.5, woodMat, 8)); stool2Leg.position.set(1.7, 0.25, 3.6); shopGroup.add(stool2Leg);
  // baskets (real GLB) — dukaan ka saaman
  const basketModel = await loadModel('basket', 'assets/models/basket.glb');
  if (basketModel) {
    for (const [x, z] of [[-3.8, 2.2], [3.9, 2.2]]) {
      const b = basketModel.clone(); b.position.set(x, 0.06, z); shopGroup.add(b);
    }
  }
  const grassModel = await loadModel('grass', 'assets/models/grass-tuft.glb');
  if (grassModel) {
    // shop ke bahar kinare par thodi ghaas (gali se dikhe)
    for (const [gx, gz] of [[-5.5, 3.5], [5.5, 3.8], [-5.2, -3.5]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.scale.setScalar(1.2); shopGroup.add(g);
    }
  }

  // ================= STREET (+32) — gali ke mod par dukaan =================
  const SX = 32;
  const streetFloor = new THREE.Mesh(new THREE.PlaneGeometry(13, 10), stoneMat);
  streetFloor.rotation.x = -Math.PI / 2; streetFloor.position.set(SX, 0.02, 2.5); streetFloor.receiveShadow = true; streetGroup.add(streetFloor);
  // facade: brick wall with a DOOR opening (segments, not a flat slab) — TALLER (3.8 top)
  const facLow = shadowed(box(9, 1.4, 0.3, brickMat)); facLow.position.set(SX, 0.7, -2.5); streetGroup.add(facLow);
  const facUp = shadowed(box(9, 2.4, 0.3, plasterMat)); facUp.position.set(SX, 2.6, -2.5); streetGroup.add(facUp);
  // door: LIT interior (FIX R10-3) — khula darwaza kaala void NAHI: andar garam
  // roshni, bulb, shelf aur latakte kapde dikhte hain (shaam me bhi).
  const doorInteriorTex = canvasTex(256, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffcf7a'); gr.addColorStop(0.45, '#ff9e3a'); gr.addColorStop(1, '#7a3a10');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(128, 62, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,240,190,0.55)'; g.beginPath(); g.arc(128, 62, 52, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a3010'; g.fillRect(14, 150, 228, 10);
    g.fillStyle = '#8a5a2a'; g.fillRect(30, 118, 34, 32); g.fillStyle = '#4f7fb8'; g.fillRect(78, 112, 34, 38);
    g.fillStyle = '#b8322f'; g.fillRect(126, 118, 34, 32); g.fillStyle = '#5d8a3a'; g.fillRect(174, 112, 34, 38);
    g.strokeStyle = '#3a2010'; g.lineWidth = 5; g.beginPath(); g.moveTo(16, 210); g.lineTo(240, 210); g.stroke();
    for (const [sx, col] of [[48, '#e8641c'], [104, '#4f7fb8'], [160, '#f2e2c8'], [208, '#5d8a3a']]) {
      g.fillStyle = col; g.fillRect(sx - 20, 214, 40, 72);
      g.fillStyle = '#ffffff'; g.fillRect(sx - 10, 214, 20, 8);
    }
    g.fillStyle = '#4a2410'; g.fillRect(0, 330, w, 54);
  });
  const doorDark = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1),
    std({ map: doorInteriorTex, emissive: 0xffb060, emissiveIntensity: 0.85, emissiveMap: doorInteriorTex, roughness: 1 }));
  doorDark.position.set(SX, 1.05, -2.34); streetGroup.add(doorDark);
  const doorPanel = shadowed(box(0.95, 2.0, 0.05, woodMat)); doorPanel.position.set(SX + 0.7, 1.0, -2.30); doorPanel.rotation.y = -0.5; streetGroup.add(doorPanel);
  const doorGap = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.9),
    std({ color: 0x2a1a08, emissive: 0xff9c2e, emissiveIntensity: 1.2, roughness: 1 }));
  doorGap.position.set(SX - 0.45, 1.0, -2.28); streetGroup.add(doorGap);
  for (const px of [SX - 0.62, SX + 0.62]) {
    const post = shadowed(box(0.12, 2.1, 0.08, woodMat)); post.position.set(px, 1.05, -2.32); streetGroup.add(post);
  }
  const lintel = shadowed(box(1.4, 0.12, 0.08, woodMat)); lintel.position.set(SX, 2.15, -2.32); streetGroup.add(lintel);
  // DARZI sign — big board above the door (set dressing, always in street)
  const signTex = canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#7a1e1e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8c84a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#f2d81c'; g.font = 'bold 96px sans-serif'; g.textAlign = 'center';
    g.fillText('DARZI', w / 2, 104);
    g.fillStyle = '#f2e2c8'; g.font = 'bold 30px sans-serif'; g.fillText('SILAI  •  FITTING', w / 2, 144);
  });
  signMat = std({ map: signTex, roughness: 0.8, emissive: 0xffc85a, emissiveIntensity: 0.05 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), signMat);
  sign.position.set(SX, 2.55, -2.32); streetGroup.add(sign);
  // window beside the door — warm glass + bars + sill + pot
  const winGlassTex = canvasTex(128, 160, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffd27a'); gr.addColorStop(0.55, '#ff9e4a'); gr.addColorStop(1, '#e07b2e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,0.35)';
    g.beginPath(); g.moveTo(16, h); g.lineTo(66, 0); g.lineTo(88, 0); g.lineTo(38, h); g.closePath(); g.fill();
  });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9),
    std({ map: winGlassTex, emissive: 0xffc85a, emissiveIntensity: 0.35, emissiveMap: winGlassTex, roughness: 0.4 }));
  winGlass.position.set(SX - 2.6, 1.6, -2.30); streetGroup.add(winGlass);
  const winFrame = shadowed(box(0.85, 1.05, 0.06, woodMat)); winFrame.position.set(SX - 2.6, 1.6, -2.36); streetGroup.add(winFrame);
  const winBarV = box(0.05, 0.9, 0.04, woodMat); winBarV.position.set(SX - 2.6, 1.6, -2.27); streetGroup.add(winBarV);
  const winBarH = box(0.7, 0.05, 0.04, woodMat); winBarH.position.set(SX - 2.6, 1.6, -2.27); streetGroup.add(winBarH);
  const winSill = shadowed(box(0.85, 0.06, 0.14, woodMat)); winSill.position.set(SX - 2.6, 1.12, -2.26); streetGroup.add(winSill);
  // FITTING board (L19) — hangs on the facade below the sign
  fittingBoard = new THREE.Group(); streetGroup.add(fittingBoard);
  const fb = boardMesh(1.8, 1.0, ['FITTING YAHAN', 'THEEK HOTI HAI'], null);
  fb.position.set(SX + 2.2, 1.6, -2.28); fittingBoard.add(fb);
  // clothes line outside the shop — 4 shirts fluttering
  const lineMat = std({ color: 0x8a7a5a, roughness: 0.9 });
  for (const [px, pz] of [[SX - 3.6, -0.6], [SX - 3.6, 2.2]]) {
    const p = shadowed(cyl(0.04, 0.05, 2.0, std({ color: 0x5a4632, roughness: 0.9 }), 8));
    p.position.set(px, 1.0, pz); streetGroup.add(p);
  }
  streetGroup.add(strut(new THREE.Vector3(SX - 3.6, 1.95, -0.6), new THREE.Vector3(SX - 3.6, 1.95, 2.2), 0.012, lineMat));
  for (const [cz, col] of [[-0.1, 0xe8641c], [0.6, 0x4f7fb8], [1.3, 0xf2e2c8], [1.9, 0x5d8a3a]]) {
    const cloth = shirtMesh(col, 0.4, 0.5);
    cloth.position.set(SX - 3.6, 1.95, cz); cloth.userData.ph = cz * 2.1;
    streetGroup.add(cloth); streetCloths.push(cloth);
  }
  // thela (cart) — box + wheels on the ground + canopy + cloth bundles
  const thela = new THREE.Group(); thela.position.set(SX + 3.8, 0, 1.6); streetGroup.add(thela);
  const cartBed = shadowed(box(1.4, 0.18, 0.8, woodMat)); cartBed.position.y = 0.55; thela.add(cartBed);
  for (const s of [-1, 1]) {
    const wheel = shadowed(cyl(0.32, 0.32, 0.08, std({ color: 0x2a201a, roughness: 0.9 }), 14));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(s * 0.75, 0.32, 0); thela.add(wheel);
    const hub = cyl(0.08, 0.08, 0.1, goldMat2(), 10); hub.rotation.x = Math.PI / 2; hub.position.set(s * 0.75, 0.32, 0); thela.add(hub);
  }
  function goldMat2() { return std({ color: 0xc8a84a, metalness: 0.8, roughness: 0.3 }); }
  for (const [bx, bz, col] of [[-0.4, 0, 0x4f7fb8], [0.1, 0.1, 0xe8641c], [0.45, -0.1, 0xf2e2c8]]) {
    const bundle = shadowed(box(0.4, 0.3, 0.4, std({ color: col, roughness: 0.95 })));
    bundle.position.set(bx, 0.8, bz); thela.add(bundle);
  }
  for (const [px, pz] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) {
    const pole = shadowed(cyl(0.03, 0.03, 0.9, woodMat, 6)); pole.position.set(px, 1.05, pz); thela.add(pole);
  }
  const canopy = shadowed(box(1.5, 0.05, 0.9, std({ color: 0xb8322f, roughness: 0.9 })));
  canopy.position.y = 1.5; thela.add(canopy);
  const handle = shadowed(cyl(0.03, 0.03, 1.0, woodMat, 6));
  handle.rotation.x = Math.PI / 2.4; handle.position.set(0, 0.5, 0.85); thela.add(handle);
  // street lamp pole + bulb (shaam me jalti hai)
  const lampPole = shadowed(cyl(0.06, 0.08, 3.2, std({ color: 0x2a2a2e, metalness: 0.5, roughness: 0.5 }), 8));
  lampPole.position.set(SX - 4.2, 1.6, 0.5); streetGroup.add(lampPole);
  const lampArm = shadowed(box(0.7, 0.06, 0.06, std({ color: 0x2a2a2e, roughness: 0.6 })));
  lampArm.position.set(SX - 3.9, 3.15, 0.5); streetGroup.add(lampArm);
  bulbMatStreet = std({ color: 0xffe8b0, emissive: 0xffc85a, emissiveIntensity: 0.25, roughness: 0.4 });
  const streetBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bulbMatStreet);
  streetBulb.position.set(SX - 3.55, 3.05, 0.5); streetGroup.add(streetBulb);
  streetLamp = new THREE.PointLight(0xffc85a, 0, 8, 1.4);
  streetLamp.position.set(SX - 3.55, 2.9, 0.5); streetGroup.add(streetLamp);
  // roadside: grass tufts + rocks at the street edge
  if (grassModel) {
    for (const [gx, gz] of [[SX - 5.5, 4.5], [SX + 5.5, 4.2], [SX + 6.0, -1.0]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.scale.setScalar(1.3); streetGroup.add(g);
    }
  }
  const rockS = await loadModel('rockSmall', 'assets/models/rock-small.glb');
  const neutralRock = (m) => { if (m) m.traverse((o) => { if (o.isMesh) o.material = std({ color: 0x8a8078, roughness: 1 }); }); };
  neutralRock(rockS);
  if (rockS) for (const [x, z] of [[SX - 5.8, 3.5], [SX + 5.8, -2.0]]) {
    const r = rockS.clone(); r.position.set(x, 0, z); r.scale.set(1.6, 1.0, 1.6); streetGroup.add(r);
  }
  const treeModel = await loadModel('tree', 'assets/models/tree.glb');
  if (treeModel) {
    const t = treeModel.clone(); t.position.set(SX + 6.5, 0, -3.5); t.scale.setScalar(2.4); streetGroup.add(t);
  }

  // ================= HOME (-32) — almari wala ghar =================
  const AX = -32;
  const homeFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 9), woodMat);
  homeFloor.rotation.x = -Math.PI / 2; homeFloor.position.set(AX, 0.02, 1.5); homeFloor.receiveShadow = true; homeGroup.add(homeFloor);
  const hWallLow = shadowed(box(9, 1.4, 0.3, brickMat)); hWallLow.position.set(AX, 0.7, -2.5); homeGroup.add(hWallLow);
  const hWallUp = shadowed(box(9, 2.4, 0.3, std({ color: 0x8a6a8a, roughness: 0.95 }))); hWallUp.position.set(AX, 2.6, -2.5); homeGroup.add(hWallUp);
  for (const sx of [-4.5, 4.5]) {
    const sw = shadowed(box(0.3, 3.8, 6.5, std({ color: 0x9a7a9a, roughness: 0.95 }))); sw.position.set(AX + sx, 1.9, 0.6); homeGroup.add(sw);
  }
  const hRoof = shadowed(box(9.6, 0.16, 1.2, std({ color: 0x6a4a5a, roughness: 0.85 })));
  hRoof.position.set(AX, 3.85, -2.9); hRoof.rotation.z = 0.04; homeGroup.add(hRoof);
  // table lamp — garam roshni
  bulbMatHome = std({ color: 0xffe8b0, emissive: 0xffc85a, emissiveIntensity: 0.25, roughness: 0.4 });
  const lampTable = shadowed(box(0.5, 0.05, 0.4, woodMat)); lampTable.position.set(AX + 2.6, 0.75, 1.2); homeGroup.add(lampTable);
  for (const [lx, lz] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) {
    const leg = shadowed(box(0.04, 0.75, 0.04, woodMat)); leg.position.set(AX + 2.6 + lx, 0.37, 1.2 + lz); homeGroup.add(leg);
  }
  const lampBase = shadowed(cyl(0.06, 0.08, 0.3, std({ color: 0x3a2a1a, roughness: 0.7 }), 10));
  lampBase.position.set(AX + 2.6, 0.93, 1.2); homeGroup.add(lampBase);
  const lampShade = shadowed(cyl(0.16, 0.22, 0.2, std({ color: 0xe8a020, roughness: 0.9 }), 12));
  lampShade.position.set(AX + 2.6, 1.15, 1.2); homeGroup.add(lampShade);
  const homeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), bulbMatHome);
  homeBulb.position.set(AX + 2.6, 1.05, 1.2); homeGroup.add(homeBulb);
  homeLamp = new THREE.PointLight(0xffc85a, 0, 6, 1.4);
  homeLamp.position.set(AX + 2.6, 1.3, 1.2); homeGroup.add(homeLamp);
  // WARDROBE (almari) — a FRAME, not a solid box: back + sides + top +
  // plinth, open front, clothes VISIBLE inside. Doors swung WIDE open
  // (86°) so they never cover the interior. (Round-1 flaw: the old solid
  // box hid every garment — the almari shot showed a brown wall.)
  const wardMat = std({ color: 0x8a6238, roughness: 0.8 });
  const wardBack = shadowed(box(2.0, 2.1, 0.05, wardMat)); wardBack.position.set(AX, 1.05, -2.30); homeGroup.add(wardBack);
  for (const s of [-1, 1]) {
    const side = shadowed(box(0.05, 2.1, 0.6, wardMat)); side.position.set(AX + s * 0.975, 1.05, -2.15); homeGroup.add(side);
  }
  const wardTop = shadowed(box(2.1, 0.08, 0.68, woodMat)); wardTop.position.set(AX, 2.14, -2.15); homeGroup.add(wardTop);
  const wardPlinth = shadowed(box(2.0, 0.1, 0.6, wardMat)); wardPlinth.position.set(AX, 0.05, -2.15); homeGroup.add(wardPlinth);
  // open doors (hinged at the wardrobe sides, swung wide toward camera)
  for (const s of [-1, 1]) {
    const door = shadowed(box(0.95, 2.0, 0.05, wardMat));
    door.position.set(AX + s * 1.02, 1.02, -1.38); door.rotation.y = -s * 1.5; homeGroup.add(door);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std({ color: 0xc8a84a, metalness: 0.8, roughness: 0.3 }));
    knob.position.set(AX + s * 1.02, 1.05, -0.95); homeGroup.add(knob);
  }
  // warm light over the wardrobe so the interior reads in the evening
  wardLight = new THREE.PointLight(0xffc85a, 0, 5, 1.4);
  wardLight.position.set(AX, 2.0, -0.8); homeGroup.add(wardLight);
  // inside: hanging rail + clothes — one SHORT shirt, one LONG pant, 3 normal
  const inRail = shadowed(cyl(0.02, 0.02, 1.7, steelMat, 8));
  inRail.rotation.z = Math.PI / 2; inRail.position.set(AX, 1.85, -2.15); homeGroup.add(inRail);
  const inCols = [0xe8641c, 0x4f7fb8, 0xf2e2c8, 0x5d8a3a, 0xc25a7a];
  for (let i = 0; i < 5; i++) {
    const sh = shirtMesh(inCols[i], 0.36, 0.5);
    sh.position.set(AX - 0.8 + i * 0.32, 1.85, -2.15); sh.userData.ph = i * 0.9;
    homeGroup.add(sh); homeCloths.push(sh);
  }
  const inPant = pantMesh(0x54687e);
  inPant.position.set(AX + 0.85, 1.85, -2.15); inPant.userData.ph = 4.5; homeGroup.add(inPant); homeCloths.push(inPant);
  // folded clothes stack on the wardrobe top + a stool
  for (let i = 0; i < 3; i++) {
    const fold = shadowed(box(0.5, 0.08, 0.35, std({ color: inCols[i], roughness: 0.95 })));
    fold.position.set(AX - 0.5, 2.22 + i * 0.085, -2.15); homeGroup.add(fold);
  }
  const hStool = shadowed(cyl(0.2, 0.2, 0.06, woodMat, 14)); hStool.position.set(AX + 1.6, 0.5, 0.6); homeGroup.add(hStool);
  const hStoolLeg = shadowed(cyl(0.04, 0.05, 0.5, woodMat, 8)); hStoolLeg.position.set(AX + 1.6, 0.25, 0.6); homeGroup.add(hStoolLeg);
  // picture + wall hanging (ghar bhara lage)
  const hPicFrame = shadowed(box(0.78, 0.58, 0.04, woodMat)); hPicFrame.position.set(AX + 2.4, 2.1, -2.35); homeGroup.add(hPicFrame);
  const hPic = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), std({ map: picTex, roughness: 0.9 }));
  hPic.position.set(AX + 2.4, 2.1, -2.32); homeGroup.add(hPic);
  // rug on the floor (base touches floor)
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), std({ color: 0x7a2a3a, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(AX, 0.035, 1.0); rug.receiveShadow = true; homeGroup.add(rug);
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
// FRESH cast — darzi: teal kurta, cream apron, inch-tape wala; seed 19.
const DARZI = { tunic: '#2a7a6a', shirt: '#fef3c7', skin: '#8a5a34', hair: '#1e1a20', hairStyle: 'side', moustache: '#241a14', apron: '#e8d9a8' };
const CUST1 = { tunic: '#4f7fb8', skin: '#f5c9a0', hair: '#5a3b2a' };
const CUST2 = { tunic: '#d9a441', skin: '#c99067', hair: '#2b211c', dress: '#c25a7a' };
const CUST3 = { tunic: '#54687e', skin: '#c99067', hair: '#241a14', stout: true };
const PADOSI = { tunic: '#5d7a4a', shirt: '#fef3c7', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#2a201a' };
const WALKMAN = { tunic: '#4a6a8a', shirt: '#fef3c7', skin: '#9a6a42', hair: '#2b211c', hairStyle: 'thick' };
const WALKAUNTY = { tunic: '#c25a7a', shirt: '#fef3c7', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', dress: '#c25a7a' };
const darziCard = new Card(), cust1Card = new Card(), cust2Card = new Card();
const cust3Card = new Card(), padosiCard = new Card(), walkmanCard = new Card(), walkauntyCard = new Card();
const ALL_CARDS = [darziCard, cust1Card, cust2Card, cust3Card, padosiCard, walkmanCard, walkauntyCard];
const CARDS = { darzi: darziCard, cust1: cust1Card, cust2: cust2Card, cust3: cust3Card, padosi: padosiCard, walkman: walkmanCard, walkaunty: walkauntyCard };
const OUTFITS = { darzi: DARZI, cust1: CUST1, cust2: CUST2, cust3: CUST3, padosi: PADOSI, walkman: WALKMAN, walkaunty: WALKAUNTY };
const SEEDS = { darzi: 19, cust1: 23, cust2: 29, cust3: 31, padosi: 37, walkman: 43, walkaunty: 47 };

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
  // background life — kapde phadphadate, press se bhaap uthti, batti jhapakti
  railShirts.forEach((s) => { s.rotation.z = Math.sin(f * 0.05 + s.userData.ph) * 0.05; });
  sideShirts.forEach((s) => { s.rotation.x = Math.sin(f * 0.06 + s.userData.ph) * 0.08; });
  streetCloths.forEach((c) => { c.rotation.x = Math.sin(f * 0.05 + c.userData.ph) * 0.12; });
  homeCloths.forEach((c) => { c.rotation.z = Math.sin(f * 0.04 + c.userData.ph) * 0.04; });
  steamPuffs.forEach((s) => {
    const p = (f * 0.008 + s.userData.ph) % 1;
    s.position.y = 1.0 + p * 0.45;
    s.scale.setScalar(0.4 + p * 0.6);
    s.material.opacity = 0.16 * (1 - p);
  });
  if (shopLamp && shot.env === 'evening') shopLamp.intensity = 6 + Math.sin(f * 0.08) * 0.4;
  ALL_CARDS.forEach((c) => c.hide());
  const cp = cam.pos;
  // one set visible at a time — no set leak (LAYOUT LOCK)
  shopGroup.visible = shot.set === 'shop';
  streetGroup.visible = shot.set === 'street';
  homeGroup.visible = shot.set === 'home';
  // boards — only in their own shots (number kabhi pehle reveal na ho)
  b3000Board.visible = BOARD_SHOTS.b3000.includes(shot.id);
  rateBoard.visible = BOARD_SHOTS.rate.includes(shot.id);
  b75000Board.visible = BOARD_SHOTS.b75000.includes(shot.id);
  fittingBoard.visible = BOARD_SHOTS.fitting.includes(shot.id);
  gayaBoard.visible = BOARD_SHOTS.gaya.includes(shot.id);
  badalBoard.visible = BOARD_SHOTS.badal.includes(shot.id);
  // ---- 20-shirt rail: density IS the transformation ----
  // L15 se pehle sirf 3 suit (khaali dukaan); L15 me gin-gin kar 0→20;
  // L15 ke baad poori row (kaam chal pada).
  const railN = shot.line < 15 ? 3 : shot.line === 15
    ? (shot.id === 's15a' ? Math.ceil(u * 20) : 20)
    : 20;
  const railVis = new Set(RAIL_ORDER.slice(0, railN));
  railShirts.forEach((s, i) => { s.visible = railVis.has(i); });
  shopGroup.userData.railBar2.visible = shot.line >= 15;
  // L6: chhoti shirt + lambi pant rail ke saamne
  shopGroup.userData.shortShirt.visible = shot.id === 's06a' || shot.id === 's06b';
  shopGroup.userData.longPant.visible = shot.id === 's06a' || shot.id === 's06b';
  // calendar — 3 din (L7/L14) ya 25 din nishan (L18)
  calendarMesh.visible = PROP_SHOTS.calendar3.includes(shot.id) || PROP_SHOTS.calendar25.includes(shot.id);
  if (PROP_SHOTS.calendar3.includes(shot.id)) { calendarMesh.material.map = calendarTexs[0]; calendarMesh.material.needsUpdate = true; }
  if (PROP_SHOTS.calendar25.includes(shot.id)) { calendarMesh.material.map = calendarTexs[1]; calendarMesh.material.needsUpdate = true; }
  // phone — padosi ke haath ke paas (L4), hero ke saamne (L4 close), table par (L9)
  phoneMesh.visible = PROP_SHOTS.phone.includes(shot.id);
  if (shot.id === 's04a') { phoneMesh.position.set(-0.95, 1.35, 1.05); phoneMesh.rotation.set(0, 0.3, 0.2); }
  else if (shot.id === 's09a') { phoneMesh.position.set(-0.5, 0.92, -0.9); phoneMesh.rotation.set(-Math.PI / 2, 0, 0.4); }
  // tags
  tag999Mesh.visible = PROP_SHOTS.tag999.includes(shot.id);
  if (tag999Mesh.visible) { tag999Mesh.position.set(-1.40, 0.95, 1.15); tag999Mesh.rotation.y = 0.2; } // FIX R12: tag customer ki chhaati/shirt par — pehle (-1.25,1.35) chehre par tha (f_395)
  tag2000Mesh.visible = PROP_SHOTS.tag2000.includes(shot.id);
  if (tag2000Mesh.visible) { tag2000Mesh.position.set(-3.0, 1.5, -2.0); tag2000Mesh.rotation.y = 0.1; }
  // parcel / timer / held shirt
  parcelMesh.visible = PROP_SHOTS.parcel.includes(shot.id);
  timerMesh.visible = PROP_SHOTS.timer20.includes(shot.id);
  heldShirtMesh.visible = shot.id === 's03a';
  // money stack — L15 me ek-ek karke badhta hai, L22 me poora dher
  const moneyN = shot.id === 's15b' ? 1 + Math.floor(u * 6) : 6;
  moneyMeshes.forEach((m, i) => { m.visible = PROP_SHOTS.money.includes(shot.id) && i < moneyN; });
  lifafaMesh.visible = PROP_SHOTS.lifafa.includes(shot.id);
  // HERO — always from the HERO table (CAST never holds the darzi).
  const H = HERO[shot.id];
  if (H) {
    let hx = H.x, hz = H.z, step = 0;
    if (H.walk) { hx = H.x + (H.walk[0] - H.x) * u; hz = H.z + (H.walk[1] - H.z) * u; step = u * 2; }
    drawChar(darziCard, 19, DARZI, H.expr, H.R, H.L, f, cp, hx, 0, hz, H.s, step, H.lift ?? null, H.tilt || 0, null);
  }
  // CAST — additive.
  const cast = CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      const card = CARDS[c.who]; if (!card) continue;
      let cx = c.x, cz = c.z, step = 0;
      if (c.x2 !== undefined) { cx = c.x + (c.x2 - c.x) * u; cz = c.z + (c.z2 - c.z) * u; step = u * 2; }
      drawChar(card, SEEDS[c.who] ?? 19, OUTFITS[c.who] ?? DARZI, c.expr || 'neutral', c.R || 'hang', c.L || 'hang', f, cp, cx, 0, cz, c.s ?? 1, step, null, 0, null);
    }
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
buildWorld().then(() => { window.ready = true; }).catch((e) => { window.err = String(e.message || e); });
