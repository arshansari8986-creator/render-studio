// "Solar Zameen" — FULL video engine (L1–L16, 44.73 s, 41 shots, 1342f @30fps).
// ENGINE V2: real GLB models + real textures + lit materials + sun shadows.
// Fresh world (never used before): village solar field + farmer's house
// courtyard + substation/meter pole. Sets: field (0,0,0) + house (+32,0,0) +
// meter (-32,0,0). Boards ONLY — NO captions.
// LIVING TALLY: meter dial ticking up (L11) + rent envelopes stacking (L14) +
// final board (L16). Hero never speaks dialogue (voiceover); mouth stays closed.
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
  // FEEL FIX 2026-11-30: deeper, richer gradients — purana aasmaan ACES me dhul kar pale blue lagta tha
  morning: skyTex([[0, '#4a7ab0'], [0.5, '#8ab8e0'], [1, '#ffe0b0']]),
  day: skyTex([[0, '#2f6ab0'], [0.5, '#7ab8e8'], [1, '#e8f4f8']]),
  evening: skyTex([[0, '#a84a34'], [0.55, '#e88a4a'], [1, '#ffe0b0']]),
};
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(130, 32, 16),
  new THREE.MeshBasicMaterial({ map: SKIES.morning, side: THREE.BackSide, fog: false }));
scene.add(skyMesh);
// FEEL FIX 2026-11-30: glowing sun — purana flat pale circle kagaz ka chaand lagta tha.
// Radial gradient: bright core + warm halo (transparent edge). applyEnv position/
// colour/scale set karta rehta hai (ENVS.sunDisc) — plane 8x8, core ~2m.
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
// FEEL FIX 2026-11-30: second cloud row, LOWER + BIGGER — field wides me aasmaan
// ~40% khaali tha. Suraj ki lane (morning/evening x -20..-4, day x 2..10) se bacho.
for (const cx of [-52, -36, 20, 36, 52]) cloudAt(cx, 13 + (Math.abs(cx) % 3) * 1.5, -48 - Math.abs(cx % 6) * 2, 2.8 + (Math.abs(cx) % 3) * 0.5);
const hillMat = std({ color: 0x4a5a42, roughness: 1 });
for (const [x, z, s] of [[-38, -52, 30], [-12, -56, 36], [14, -54, 34], [40, -50, 28], [0, -64, 42], [-58, -38, 22], [58, -40, 24]]) {
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hillMat);
  h.scale.set(s, s * 0.14, s * 0.45); h.position.set(x, -0.5, z); h.receiveShadow = true; scene.add(h);
}
// Birds — khaali aasmaan kabhi nahi.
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
// FEEL FIX 2026-11-30: panchhi har set me (field + house + meter).
// (44,12,-24) frame ke kinare par ek kaali line jaisa dikhta tha — andar kar diya.
for (const p of [[-38, 11, -20], [-6, 12.5, -22], [26, 10.5, -18], [36, 12, -24], [-20, 9.5, -15], [12, 13, -26], [-14, 10, -16], [28, 10, -14], [38, 11.5, -18], [-38, 10.5, -16], [-26, 12, -20], [20, 9, -12]]) birdAt(...p);

// ---------- ENV: light = time ----------
const SET_CENTER = { field: [0, 0, 0], house: [32, 0, 0], meter: [-32, 0, 0] };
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
const fieldGroup = new THREE.Group(); scene.add(fieldGroup);
const houseGroup = new THREE.Group(); scene.add(houseGroup);
const meterGroup = new THREE.Group(); scene.add(meterGroup);
const panels = [];           // {grp, idx} — install progress (L8)
let meterDialCanvas, meterDialCtx, meterDialTex, meterDialMesh;
let calendarMesh, calendarTexs = [];
let envelopeMeshes = [];
let hookBoard, rentBoard, finalBoard, pmkusumBoard;
let leasePaper, leasePaperHome, leasePaperHeld;
let cashGroup, cashStackTable;
let installSpan = SPANS.install, meterSpan = SPANS.meter, envSpan = SPANS.envelopes;
const swayGrass = [];   // grass tufts that sway in the wind (background life)
const trees = [];       // horizon + field-edge trees (sway)
const clothMeshes = []; // laundry cloths that flutter
let doorLight;          // warm doorway light (flickers subtly)

// ---------- BOARDS ----------
// Text auto-fits the canvas: "DISCOM SE POOCHHO" at 54px overflowed 512px
// and was clipped by the canvas itself — measure and shrink until it fits.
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

  // ================= FIELD (origin) =================
  // dirt path (packed, slightly darker than the field) — hero's walk line
  const pathMat = std({ color: 0x9c7c54, roughness: 1 });
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 16), pathMat);
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.015, -1); path.receiveShadow = true; fieldGroup.add(path);
  // dry cracked soil — small dark patches in the foreground (barren = visible)
  const crackMat = std({ color: 0x8a6a42, roughness: 1 });
  for (const [x, z, sx, sz, r] of [[-1.5, 3.0, 0.42, 0.21, 0.4], [1.2, 2.2, 0.33, 0.18, -0.3], [0.3, 4.2, 0.54, 0.24, 0.1], [-2.6, 1.2, 0.3, 0.15, 0.8], [2.4, 0.8, 0.39, 0.18, -0.6]]) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(1, 20), crackMat);
    c.rotation.x = -Math.PI / 2; c.rotation.z = r; c.scale.set(sx, sz, 1);
    c.position.set(x, 0.02, z); c.receiveShadow = true; fieldGroup.add(c);
  }
  // boundary stones — the 5-acre edge (kept off the camera's walk corridor)
  const stoneBMat = std({ color: 0x9a938a, roughness: 0.95 });
  for (let x = -8; x <= 8; x += 2) {
    if (Math.abs(x) < 3) continue;
    const s = shadowed(box(0.35, 0.45, 0.25, stoneBMat));
    s.position.set(x, 0.22, 5.2); s.rotation.y = (x % 3) * 0.2; fieldGroup.add(s);
  }
  // plot flags — the 5 acres, marked and COUNTABLE (technique 2, L3).
  // Saffron/marigold triangles on sticks along the hero's boundary walk.
  const flagCols = [0xd94f2a, 0xe8a020, 0xd94f2a, 0xe8a020, 0xd94f2a];
  for (let i = 0; i < 5; i++) {
    const fx = -4 + i * 2;
    const stick = shadowed(cyl(0.025, 0.025, 0.9, std({ color: 0x6a4a28, roughness: 0.9 }), 6));
    stick.position.set(fx, 0.45, 2.0); fieldGroup.add(stick);
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0.3, 0.09); tri.lineTo(0, 0.18); tri.closePath();
    const flag = new THREE.Mesh(new THREE.ShapeGeometry(tri), std({ color: flagCols[i], roughness: 0.8, side: THREE.DoubleSide }));
    flag.position.set(fx, 0.72, 2.0); flag.castShadow = true; fieldGroup.add(flag);
  }
  // ---------- SOLAR PANELS (procedural — no GLB exists) ----------
  // Dark navy glossy cells + grid lines + sun glint band (canvas texture).
  const panelTex = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#0d1b3e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#274b8f'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0.35, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    gr.addColorStop(0.65, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c8d2e0'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
  // metalness LOW: with no env-map a high-metal panel renders pitch black.
  const panelFaceMat = std({ map: panelTex, metalness: 0.12, roughness: 0.4 });
  const frameMat = std({ color: 0x8a8f96, metalness: 0.7, roughness: 0.4 });
  const legMat = std({ color: 0x6a6f76, metalness: 0.6, roughness: 0.5 });
  let pIdx = 0;
  for (const rz of [-5, -9, -13, -17, -21]) {
    for (const rx of [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]) {
      const grp = new THREE.Group();
      grp.position.set(rx, 0, rz);
      grp.rotation.y = 0; // faces +z (camera / sun)
      const slab = shadowed(box(2.7, 0.07, 1.7, panelFaceMat));
      slab.position.set(0, 0.95, 0); slab.rotation.x = -0.42; grp.add(slab);
      // tilted frame: legs of different heights under the slab
      const legF = shadowed(cyl(0.05, 0.05, 0.55, legMat, 8)); legF.position.set(-1.2, 0.27, 0.55); grp.add(legF);
      const legF2 = legF.clone(); legF2.position.x = 1.2; grp.add(legF2);
      const legB = shadowed(cyl(0.05, 0.05, 1.15, legMat, 8)); legB.position.set(-1.2, 0.57, -0.55); grp.add(legB);
      const legB2 = legB.clone(); legB2.position.x = 1.2; grp.add(legB2);
      const bar = shadowed(box(2.6, 0.06, 0.06, frameMat)); bar.position.set(0, 0.62, 0); bar.rotation.x = -0.42; grp.add(bar);
      fieldGroup.add(grp);
      panels.push({ grp, idx: pIdx++ });
    }
  }
  // electric pole + wires (field edge)
  const poleMat = std({ color: 0x4a3a28, roughness: 0.9 });
  const ePole = shadowed(cyl(0.09, 0.12, 5.2, poleMat, 8)); ePole.position.set(12, 2.6, -6); fieldGroup.add(ePole);
  const cross = shadowed(box(1.6, 0.1, 0.1, poleMat)); cross.position.set(12, 4.9, -6); fieldGroup.add(cross);
  // wires REMOVED (fix 2026-11-30): the two struts ended mid-air with no
  // second pole and read as a black glitch line in field frames — pole +
  // crossarm alone still read as an electric pole.
  // grass tufts + rocks (real models) at the field edges — never on the path/panels
  const grassModel = await loadModel('grass', 'assets/models/grass-tuft.glb');
  if (grassModel) {
    for (let i = 0; i < 40; i++) {
      const g = grassModel.clone();
      let gx = -13 + Math.random() * 26, gz = -24 + Math.random() * 30;
      if (Math.abs(gx) < 2.2 && gz > -2 && gz < 6) gx = gx < 0 ? -3.5 : 3.5;
      if (gz < -4 && gz > -22 && Math.abs(gx) < 9.5 && Math.abs((gz + 5) % 4) < 2.2) gz = -24 + Math.random() * 2; // keep out of panel rows
      g.position.set(gx, 0, gz);
      g.rotation.y = Math.random() * Math.PI * 2;
      g.scale.setScalar(0.6 + Math.random() * 0.5);
      g.userData.ph = Math.random() * 6.28; swayGrass.push(g);
      fieldGroup.add(g);
    }
  }
  const rockS = await loadModel('rockSmall', 'assets/models/rock-small.glb');
  // FEEL FIX 2026-11-30: rock GLB terracotta pyramid + hari top jaisa lagta tha —
  // material neutral grey karo, aur chauda-chapta rakho (pyramid read khatm).
  const neutralRock = (m) => { if (m) m.traverse((o) => { if (o.isMesh) o.material = std({ color: 0x8a8078, roughness: 1 }); }); };
  neutralRock(rockS);
  if (rockS) for (const [x, z] of [[-11, 3.5], [10.5, 2.0], [-9, -24], [11, -18], [-3.5, 5.2], [4.2, 6.0]]) {
    const r = rockS.clone(); r.position.set(x, 0, z); r.rotation.y = Math.random() * 3; r.scale.set(1.6, 1.0, 1.6); fieldGroup.add(r);
  }
  // foreground tufts — the wide shot's bottom half was empty dirt.
  // FEEL FIX 2026-11-30 (round 2): the z 6.0–7.4 band fell BELOW the wide
  // frame (camera looks down ~3°) — invisible. The visible bottom band is
  // z 4.4–5.3, x 1.0–3.0 (near the camera axis). Walk cameras sit at z ~5 but
  // look down past these tufts — they stay out of the walk frames.
  if (grassModel) {
    for (const [gx, gz, gs] of [[1.2, 4.6, 2.2], [1.8, 5.0, 2.4], [2.4, 4.5, 2.0], [2.8, 5.2, 2.1], [1.5, 5.3, 2.0], [2.6, 4.8, 2.2]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2; g.scale.setScalar(gs); g.userData.ph = Math.random() * 6.28; swayGrass.push(g); fieldGroup.add(g);
    }
  }
  if (rockS) { const r = rockS.clone(); r.position.set(2.0, 0, 5.1); r.rotation.y = 0.7; r.scale.set(1.8, 1.1, 1.8); fieldGroup.add(r); }
  // payoff-wide foreground (fix 2026-11-30, round 2): s16a / fFinal bottom
  // third was bare dirt. The visible ground band is NARROW (fov 52, camera
  // looks down ~5°): x 1.4..3.3, z -1.6..-0.8 — closer falls below the frame,
  // further is behind the hero. OFF the path (x ±0.9), clear of hero/board.
  // FEEL FIX 2026-11-30: scale 2x — purane tuft frame me dikhte hi nahi the.
  if (grassModel) {
    for (const [gx, gz, gs] of [[1.8, -1.4, 2.2], [2.2, -1.0, 2.4], [2.9, -1.2, 2.2], [3.2, -1.5, 2.0], [1.5, -1.6, 2.0], [2.5, -0.8, 2.3]]) {
      const g = grassModel.clone(); g.position.set(gx, 0, gz); g.rotation.y = Math.random() * Math.PI * 2; g.scale.setScalar(gs); g.userData.ph = Math.random() * 6.28; swayGrass.push(g); fieldGroup.add(g);
    }
  }
  if (rockS) for (const [rx, rz, rr] of [[2.5, -1.4, 0.7], [1.6, -0.9, 1.9]]) {
    const r = rockS.clone(); r.position.set(rx, 0, rz); r.rotation.y = rr; r.scale.set(1.8, 1.1, 1.8); fieldGroup.add(r);
  }
  const rockL = await loadModel('rockLarge', 'assets/models/rock-large.glb');
  neutralRock(rockL);
  if (rockL) { const r = rockL.clone(); r.position.set(10, 0, -8); r.rotation.y = 1.2; r.scale.set(1.2, 0.8, 1.2); fieldGroup.add(r); }

  // FEEL FIX 2026-11-30: horizon tree line — khaali aasmaan + seedhi horizon
  // line todne ke liye. Ped pahadon ke SAAMNE (z -44..-48) khade hain, taaki
  // base mitti me ho (pahad ke andar dabna nahi). Fog se soft depth milti hai.
  const treeModel = await loadModel('tree', 'assets/models/tree.glb');
  if (treeModel) {
    for (const [tx, tz, ts] of [[-55, -46, 3], [-44, -48, 3.5], [-33, -45, 2.8], [-22, -47, 3.2], [-11, -46, 3], [0, -48, 3.4], [11, -45, 3], [22, -47, 2.8], [33, -46, 3.2], [44, -48, 3], [55, -46, 3.5], [-14, -44, 2.6], [14, -44, 2.6]]) {
      const t = treeModel.clone(); t.position.set(tx, 0, tz); t.rotation.y = Math.random() * Math.PI * 2; t.scale.setScalar(ts); t.userData.ph = Math.random() * 6.28; fieldGroup.add(t); trees.push(t);
    }
    // field-edge mid-ground trees — panels/board/path se door, frame ke kinare
    for (const [tx, tz, ts] of [[-13.5, -24, 2.2], [13.5, -26, 2.4]]) {
      const t = treeModel.clone(); t.position.set(tx, 0, tz); t.rotation.y = Math.random() * Math.PI * 2; t.scale.setScalar(ts); t.userData.ph = Math.random() * 6.28; fieldGroup.add(t); trees.push(t);
    }
  }

  // ---------- BOARDS (field) — one post pair, three faces, toggled per shot ----------
  // Board z=-3.2: IN FRONT of the first panel row's front edge (-4.2) — the
  // panels used to occlude the board's lower half ("SAAL" was hidden).
  hookBoard = boardOnPosts(fieldGroup, 1.6, 1.0, ['₹1.5 LAKH', 'SAAL'], null, 2.6, 1.35, -3.2, -0.12);
  rentBoard = boardOnPosts(fieldGroup, 1.6, 1.0, ['₹30,000', 'ACRE / SAAL'], null, 2.6, 1.35, -3.2, -0.12);
  finalBoard = boardOnPosts(fieldGroup, 1.6, 1.0, ['25 SAAL', '₹37.5 LAKH'], null, 2.6, 1.35, -3.2, -0.12);

  // ================= HOUSE COURTYARD (+32) =================
  const HX = 32;
  // courtyard stone floor
  const court = new THREE.Mesh(new THREE.PlaneGeometry(8, 5.5), stoneMat);
  court.rotation.x = -Math.PI / 2; court.position.set(HX, 0.02, 0.8); court.receiveShadow = true; houseGroup.add(court);
  // house walls: brick lower + plaster upper + side walls + roof
  const wallLow = shadowed(box(9, 1.4, 0.3, brickMat)); wallLow.position.set(HX, 0.7, -2.5); houseGroup.add(wallLow);
  const wallUp = shadowed(box(9, 1.7, 0.3, plasterMat)); wallUp.position.set(HX, 2.25, -2.5); houseGroup.add(wallUp);
  for (const sx of [-4.5, 4.5]) {
    const sw = shadowed(box(0.3, 3.1, 6.5, plasterMat)); sw.position.set(HX + sx, 1.55, 0.6); houseGroup.add(sw);
  }
  const roof = shadowed(box(9.6, 0.16, 1.2, std({ color: 0xb06a48, roughness: 0.85 })));
  roof.position.set(HX, 3.15, -2.9); roof.rotation.z = 0.04; houseGroup.add(roof); // thin terracotta cap ON the wall only — no overhang into the courtyard, so no dark ceiling slab in the house shots
  // doorway — wooden door + warm light spilling from its edge (ghar ki roshni).
  // FEEL FIX 2026-11-30: the old flat yellow glow plane read as a BLANK YELLOW
  // BOARD in s07a/s10a. Ab asal lakdi ka darwaza hai — panel strips + handle +
  // saamne ka frame + kinare se roshni ki lakeer.
  const doorDark = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.95), std({ color: 0x1e140c, roughness: 1 }));
  doorDark.position.set(HX + 1.8, 0.98, -2.33); houseGroup.add(doorDark);
  const doorPanel = shadowed(box(0.9, 1.9, 0.05, woodMat)); doorPanel.position.set(HX + 1.8, 0.98, -2.30); houseGroup.add(doorPanel);
  for (const py of [0.55, 1.4]) {
    const strip = box(0.8, 0.06, 0.04, std({ color: 0x6a4a28, roughness: 0.85 }));
    strip.position.set(HX + 1.8, py, -2.26); houseGroup.add(strip);
  }
  const doorGap = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 1.85),
    std({ color: 0x2a1a08, emissive: 0xff9c2e, emissiveIntensity: 1.4, roughness: 1 }));
  doorGap.position.set(HX + 1.32, 0.98, -2.26); houseGroup.add(doorGap);
  for (const px of [HX + 1.28, HX + 2.32]) {
    const post = shadowed(box(0.09, 2.0, 0.07, woodMat)); post.position.set(px, 1.0, -2.27); houseGroup.add(post);
  }
  const lintel = shadowed(box(1.14, 0.09, 0.07, woodMat)); lintel.position.set(HX + 1.8, 2.02, -2.27); houseGroup.add(lintel);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std({ color: 0xc8a84a, metalness: 0.8, roughness: 0.3 }));
  handle.position.set(HX + 2.08, 1.0, -2.24); houseGroup.add(handle);
  doorLight = new THREE.PointLight(0xff9c2e, 3, 5, 1.5);
  doorLight.position.set(HX + 1.8, 1.3, -1.9); houseGroup.add(doorLight);
  // soft warm light under the roof — lifts the roof underside so it reads as
  // terracotta, not a dark ceiling slab, in the house medium shots
  const roofLight = new THREE.PointLight(0xffd9a0, 2.5, 7, 1.2);
  roofLight.position.set(HX, 2.55, 0.2); houseGroup.add(roofLight);
  const doorFrame = shadowed(box(1.15, 2.05, 0.08, woodMat)); doorFrame.position.set(HX + 1.8, 1.02, -2.42); houseGroup.add(doorFrame);
  // window — lit warm glass with mullion bars (a flat yellow card reads as a poster)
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
  winGlass.position.set(HX - 0.8, 1.6, -2.30); houseGroup.add(winGlass); // in FRONT of the solid frame box (-2.36), else the wood hides it
  const winFrame = shadowed(box(0.85, 1.05, 0.06, woodMat)); winFrame.position.set(HX - 0.8, 1.6, -2.36); houseGroup.add(winFrame);
  // FEEL FIX 2026-11-30: 3D mullion bars + sill + flower pot — khidki khidki
  // lage, blank board nahi (painted mullions emissive me dhul jaate the).
  const winBarV = box(0.05, 0.9, 0.04, woodMat); winBarV.position.set(HX - 0.8, 1.6, -2.27); houseGroup.add(winBarV);
  const winBarH = box(0.7, 0.05, 0.04, woodMat); winBarH.position.set(HX - 0.8, 1.6, -2.27); houseGroup.add(winBarH);
  const winSill = shadowed(box(0.85, 0.06, 0.14, woodMat)); winSill.position.set(HX - 0.8, 1.12, -2.26); houseGroup.add(winSill);
  const winPot = shadowed(cyl(0.07, 0.05, 0.12, std({ color: 0xb06a48, roughness: 0.9 }), 10)); winPot.position.set(HX - 0.55, 1.21, -2.26); houseGroup.add(winPot);
  const winFlower = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), std({ color: 0x4a7a3a, roughness: 1 })); winFlower.position.set(HX - 0.55, 1.3, -2.26); houseGroup.add(winFlower);
  // calendar — 3 pages (months passing, L10); wall-mounted
  const calTex = (month, big) => canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#f5efdc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8322f'; g.fillRect(0, 0, w, 52);
    g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText(month, w / 2, 38);
    g.fillStyle = '#241726'; g.font = 'bold 110px sans-serif'; g.fillText(big, w / 2, 190);
    g.strokeStyle = '#8a7a5a'; g.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) g.strokeRect(14 + c * 33, 210 + r * 26, 30, 23);
  });
  calendarTexs = [calTex('JUNE', '12'), calTex('JULY', '28'), calTex('AUGUST', '09')];
  calendarMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.68), std({ map: calendarTexs[0], roughness: 0.9 }));
  calendarMesh.position.set(HX - 2.4, 1.7, -2.32); houseGroup.add(calendarMesh);
  // PM-KUSUM board — wall-mounted on the house wall (L15). At (29.4,1.6):
  // clear of the window (30.85..31.55) and clear of the calendar (29.6).
  pmkusumBoard = new THREE.Group(); houseGroup.add(pmkusumBoard);
  const pm = boardMesh(1.7, 0.95, ['PM-KUSUM', 'DISCOM SE POOCHHO'], null);
  pm.position.set(HX - 2.6, 1.6, -2.28); pmkusumBoard.add(pm);
  // wooden table (real GLB) + lease paper + cash + envelopes
  const tableModel = await loadModel('stallTable', 'assets/models/stall-table.glb');
  let tableTopY = 0.85;
  if (tableModel) {
    tableTopY = 0.55;
    const t = tableModel.clone(); t.position.set(HX, 0, 0.6); houseGroup.add(t);
  } else {
    const top = shadowed(box(2.2, 0.08, 1.0, woodMat)); top.position.set(HX, 0.85, 0.6); houseGroup.add(top);
    for (const [lx, lz] of [[-1.0, -0.4], [1.0, -0.4], [-1.0, 0.4], [1.0, 0.4]]) {
      const leg = shadowed(box(0.08, 0.85, 0.08, woodMat)); leg.position.set(HX + lx, 0.42, 0.6 + lz); houseGroup.add(leg);
    }
  }
  // lease paper — white sheet + canvas text + red stamp
  const leaseTex = canvasTex(256, 180, (g, w, h) => {
    g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#241726'; g.textAlign = 'center';
    g.font = 'bold 34px sans-serif'; g.fillText('LEASE', w / 2, 48);
    g.font = 'bold 26px sans-serif'; g.fillText('ZAMEEN — 25 SAAL', w / 2, 92);
    g.strokeStyle = '#b8322f'; g.lineWidth = 5; g.beginPath(); g.arc(196, 132, 30, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#b8322f'; g.font = 'bold 18px sans-serif'; g.fillText('SEAL', 196, 138);
    g.strokeStyle = '#241726'; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(30, 120 + i * 14); g.lineTo(150, 120 + i * 14); g.stroke(); }
  });
  leasePaperHome = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), std({ map: leaseTex, roughness: 0.9 }));
  leasePaperHome.rotation.x = -Math.PI / 2; leasePaperHome.position.set(HX - 0.7, tableTopY + 0.06, 0.85); // front-left corner — clear of the hero standing at x=32
  leasePaperHome.castShadow = true; houseGroup.add(leasePaperHome);
  // Held lease paper — the story's SPINE (cream + red seal, same texture as
  // the table paper). Added to the SCENE (not houseGroup) because it must
  // appear in a house shot (s15b, held up) AND a field shot (s16a, in hand).
  leasePaperHeld = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), std({ map: leaseTex, roughness: 0.9, side: THREE.DoubleSide }));
  leasePaperHeld.position.set(HX, 1.5, 1.3); leasePaperHeld.rotation.set(-0.15, 0, 0);
  leasePaperHeld.visible = false; scene.add(leasePaperHeld);
  leasePaper = leasePaperHome;
  // cash stack — green notes (buyer's money, refused)
  const cashMat = std({ color: 0x4a7a3a, roughness: 0.85 });
  const cashBand = std({ color: 0xe8e0cc, roughness: 0.9 });
  cashGroup = new THREE.Group(); houseGroup.add(cashGroup);
  for (let i = 0; i < 3; i++) {
    const n = shadowed(box(0.26, 0.02, 0.15, cashMat)); n.position.set(0, i * 0.022, 0); cashGroup.add(n);
  }
  const band = box(0.05, 0.07, 0.16, cashBand); band.position.set(0, 0.03, 0); cashGroup.add(band);
  cashGroup.position.set(HX - 0.7, 1.0, 0.9); // between buyer and hero, at hand height — NOT on the buyer's chin
  cashStackTable = new THREE.Group(); houseGroup.add(cashStackTable);
  for (let i = 0; i < 3; i++) {
    const n = shadowed(box(0.26, 0.02, 0.15, cashMat)); n.position.set(0, i * 0.022, 0); cashStackTable.add(n);
  }
  const band2 = box(0.05, 0.07, 0.16, cashBand); band2.position.set(0, 0.03, 0); cashStackTable.add(band2);
  cashStackTable.position.set(HX + 0.5, tableTopY + 0.06, 0.9);
  cashStackTable.visible = false;
  // rent envelopes — 5 cream envelopes that STACK (living tally, L14)
  const envMat = std({ color: 0xe8ddc0, roughness: 0.9 });
  const sealMat = std({ color: 0xb8322f, roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const e = new THREE.Group();
    const body = shadowed(box(0.34, 0.045, 0.24, envMat)); e.add(body);
    const flap = box(0.34, 0.012, 0.1, sealMat); flap.position.set(0, 0.026, -0.05); e.add(flap);
    e.position.set(HX + 0.35, tableTopY + 0.06 + i * 0.05, 0.35);
    e.rotation.y = (i % 2 ? 0.12 : -0.08);
    e.visible = false; houseGroup.add(e); envelopeMeshes.push(e);
  }
  // laundry line — background life in the courtyard
  const lineMat = std({ color: 0x8a7a5a, roughness: 0.9 });
  for (const [px, pz] of [[HX + 3.6, 2.6], [HX + 3.6, -0.6]]) {
    const p = shadowed(cyl(0.04, 0.05, 2.0, poleMat2(), 8)); p.position.set(px, 1.0, pz); houseGroup.add(p);
  }
  function poleMat2() { return std({ color: 0x5a4632, roughness: 0.9 }); }
  houseGroup.add(strut(new THREE.Vector3(HX + 3.6, 1.95, 2.6), new THREE.Vector3(HX + 3.6, 1.95, -0.6), 0.012, lineMat));
  for (const [cz, col] of [[1.8, 0xe8641c], [0.9, 0x4f7fb8], [0.0, 0xf2e2c8]]) {
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.7), std({ color: col, roughness: 0.95, side: THREE.DoubleSide }));
    cloth.position.set(HX + 3.6, 1.6, cz); cloth.castShadow = true; cloth.userData.ph = Math.random() * 6.28; clothMeshes.push(cloth); houseGroup.add(cloth);
  }
  // baskets (real GLB) — courtyard storage
  const basketModel = await loadModel('basket', 'assets/models/basket.glb');
  if (basketModel) {
    for (const [x, z] of [[HX - 2.8, 2.4], [HX + 2.9, 2.4]]) {
      const b = basketModel.clone(); b.position.set(x, 0.06, z); houseGroup.add(b);
    }
  }
  // FEEL FIX 2026-11-30: courtyard foreground — mitti ke ghade + deewar ki
  // tasveer; khaali pathar ka farsh aur khaali plaster deewar bharo.
  const potMat = std({ color: 0xa8542f, roughness: 0.9 });
  const leafMat = std({ color: 0x4a7a3a, roughness: 1 });
  for (const [px, pz] of [[HX - 2.8, 2.0], [HX + 2.8, 2.0]]) {
    const p = shadowed(cyl(0.16, 0.11, 0.32, potMat, 12)); p.position.set(px, 0.16, pz); houseGroup.add(p);
    const pl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), leafMat); pl.position.set(px, 0.36, pz); houseGroup.add(pl);
  }
  const picTex = canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#7ab8e0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2e2a8'; g.beginPath(); g.arc(200, 40, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4a7a3a'; g.beginPath(); g.moveTo(0, h); g.lineTo(80, 90); g.lineTo(170, h); g.closePath(); g.fill();
    g.fillStyle = '#3a6a2a'; g.beginPath(); g.moveTo(90, h); g.lineTo(180, 110); g.lineTo(256, h); g.closePath(); g.fill();
  });
  const picFrame = shadowed(box(0.78, 0.58, 0.04, woodMat)); picFrame.position.set(HX + 0.6, 2.35, -2.35); houseGroup.add(picFrame);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), std({ map: picTex, roughness: 0.9 }));
  pic.position.set(HX + 0.6, 2.35, -2.32); houseGroup.add(pic);

  // ================= METER / SUBSTATION (-32) =================
  const MX = -32;
  // concrete pad — the substation's cool blue-grey palette (technique 5:
  // FIELD is dry gold/brown, HOUSE is warm brick, SUBSTATION is cool grey).
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), std({ color: 0x878d96, roughness: 0.95 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(MX + 1, 0.02, -2); pad.receiveShadow = true; meterGroup.add(pad);
  // meter pole + meter box + CANVAS DIAL (living tally)
  const mPoleMat = std({ color: 0x4a3a28, roughness: 0.9 });
  const mPole = shadowed(cyl(0.1, 0.13, 4.2, mPoleMat, 8)); mPole.position.set(MX, 2.1, -1); meterGroup.add(mPole);
  const mCross = shadowed(box(1.4, 0.1, 0.1, mPoleMat)); mCross.position.set(MX, 3.9, -1); meterGroup.add(mCross);
  const boxMat = std({ color: 0x6a7280, metalness: 0.5, roughness: 0.5 });
  const mBox = shadowed(box(0.55, 0.75, 0.22, boxMat)); mBox.position.set(MX, 1.55, -0.85); meterGroup.add(mBox);
  meterDialCanvas = document.createElement('canvas'); meterDialCanvas.width = 256; meterDialCanvas.height = 256;
  meterDialCtx = meterDialCanvas.getContext('2d');
  meterDialTex = new THREE.CanvasTexture(meterDialCanvas); meterDialTex.colorSpace = THREE.SRGBColorSpace; meterDialTex.anisotropy = 4;
  meterDialMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), std({ map: meterDialTex, roughness: 0.6 }));
  meterDialMesh.position.set(MX, 1.62, -0.73); meterGroup.add(meterDialMesh);
  drawMeterDial(12, 0);
  // DISCOM pole + transformer + wires
  const dPole = shadowed(cyl(0.11, 0.14, 6.0, mPoleMat, 8)); dPole.position.set(MX + 2.5, 3.0, -3.5); meterGroup.add(dPole);
  const dCross = shadowed(box(1.8, 0.12, 0.12, mPoleMat)); dCross.position.set(MX + 2.5, 5.6, -3.5); meterGroup.add(dCross);
  const trMat = std({ color: 0x5a6a7a, metalness: 0.4, roughness: 0.6 });
  const transformer = shadowed(box(0.9, 1.1, 0.7, trMat)); transformer.position.set(MX + 2.5, 3.6, -3.5); meterGroup.add(transformer);
  for (let i = 0; i < 3; i++) {
    const fin = box(0.95, 0.06, 0.75, std({ color: 0x4a5a6a, metalness: 0.4, roughness: 0.6 }));
    fin.position.set(MX + 2.5, 3.3 + i * 0.3, -3.5); meterGroup.add(fin);
  }
  const wireMat2 = std({ color: 0x2a201a, roughness: 0.9 });
  meterGroup.add(strut(new THREE.Vector3(MX, 3.9, -1), new THREE.Vector3(MX + 2.5, 5.6, -3.5), 0.015, wireMat2));
  meterGroup.add(strut(new THREE.Vector3(MX + 2.5, 5.6, -3.5), new THREE.Vector3(MX + 8, 5.0, -12), 0.015, wireMat2));
  meterGroup.add(strut(new THREE.Vector3(MX + 1.7, 5.6, -3.5), new THREE.Vector3(MX + 8, 4.6, -12), 0.015, wireMat2));
  // substation fence — BEHIND the transformer (z=-4.0), never between camera and hero
  const fenceMat = std({ color: 0x6a6f76, metalness: 0.6, roughness: 0.5 });
  const fencePts = [];
  for (let x = -35.5; x <= -28.5; x += 1.75) fencePts.push([x, -4.0]);
  for (const [fx, fz] of fencePts) {
    const p = shadowed(cyl(0.035, 0.035, 1.3, fenceMat, 6)); p.position.set(fx, 0.65, fz); meterGroup.add(p);
  }
  for (const fy of [0.6, 1.1]) {
    meterGroup.add(strut(new THREE.Vector3(-35.5, fy, -4.0), new THREE.Vector3(-28.5, fy, -4.0), 0.02, fenceMat));
  }
  // grass + rocks at the substation edge
  if (grassModel) {
    for (let i = 0; i < 10; i++) {
      const g = grassModel.clone();
      g.position.set(MX - 4 + Math.random() * 8, 0, 1.5 + Math.random() * 2.5);
      g.rotation.y = Math.random() * Math.PI * 2; g.scale.setScalar(0.6 + Math.random() * 0.4);
      g.userData.ph = Math.random() * 6.28; swayGrass.push(g);
      meterGroup.add(g);
    }
  }
  if (rockS) { const r = rockS.clone(); r.position.set(MX + 4.5, 0, 1.8); r.scale.set(1.6, 1.0, 1.6); meterGroup.add(r); }
}

// ---------- METER DIAL (canvas, redrawn per frame while the meter is on screen) ----------
function drawMeterDial(value, wheelAngle) {
  const g = meterDialCtx, w = 256, h = 256;
  g.fillStyle = '#2a2f36'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8e0cc'; g.fillRect(18, 30, 220, 70);
  g.fillStyle = '#1e140c'; g.font = 'bold 52px monospace'; g.textAlign = 'center';
  g.fillText(String(Math.floor(value)).padStart(5, '0'), 128, 84);
  g.fillStyle = '#c8ccd2'; g.font = 'bold 22px sans-serif';
  g.fillText('kWh', 128, 128);
  // spinning red wheel — the "crop" growing
  g.save(); g.translate(128, 185); g.rotate(wheelAngle);
  g.fillStyle = '#b8322f'; g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#f2e2c8'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -24); g.stroke();
  g.restore();
  g.fillStyle = '#8a8f96'; g.font = 'bold 18px sans-serif'; g.fillText('DISCOM', 128, 240);
  meterDialTex.needsUpdate = true;
}

// ---------- CHARACTER CARDS ----------
const CARD_CW = 1200, CARD_CH = 2000, CARD_M = 2.05;
const cardGeo = new THREE.PlaneGeometry(CARD_M * 0.6, CARD_M);
cardGeo.translate(0, CARD_M / 2 - CARD_M * 0.025, 0);
const blobTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(52,30,12,0.55)'); gr.addColorStop(1, 'rgba(52,30,12,0)'); // FEEL FIX 2026-11-30: warm brown — purple blob golden hour me NEELI chhaya lagti thi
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
// FRESH cast — farmer: cream kurta, brown skin, white gamchha sash, moustache, seed 17.
const FARMER = { tunic: '#f1ead8', shirt: '#fef3c7', skin: '#8a5a34', hair: '#1e1a20', hairStyle: 'side', moustache: '#241a14', toga: '#f5f0dc', togaPrint: true };
const INSTALLER1 = { tunic: '#8a5d3b', skin: '#f5c9a0', cap: '#c2733a', apron: '#d8c9a6' };
const INSTALLER2 = { tunic: '#3f6a6f', skin: '#ecd0b6', cap: '#5b4a8a', moustache: '#4a3020' };
const NEIGHBOUR1 = { tunic: '#5d7a4a', shirt: '#fef3c7', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#2a201a' };
const NEIGHBOUR2 = { tunic: '#54687e', skin: '#c99067', hair: '#241a14', stout: true };
const BUYER = { tunic: '#7a5a8a', shirt: '#e8e0cc', skin: '#f5c9a0', hair: '#14100c', hairStyle: 'thick' };
const COMPANYM = { tunic: '#74522f', skin: '#f5c9a0', cap: '#4f3a26', moustache: '#3a2a1c', shirt: '#f1e6cf' };
const WALKAUNTY = { tunic: '#c25a7a', shirt: '#fef3c7', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', dress: '#c25a7a' };
const WALKMAN = { tunic: '#4a6a8a', shirt: '#fef3c7', skin: '#9a6a42', hair: '#2b211c', hairStyle: 'thick' };
const farmerCard = new Card(), installer1Card = new Card(), installer2Card = new Card();
const neighbour1Card = new Card(), neighbour2Card = new Card(), buyerCard = new Card();
const companymCard = new Card(), walkauntyCard = new Card(), walkmanCard = new Card();
const ALL_CARDS = [farmerCard, installer1Card, installer2Card, neighbour1Card, neighbour2Card, buyerCard, companymCard, walkauntyCard, walkmanCard];
const CARDS = { farmer: farmerCard, installer1: installer1Card, installer2: installer2Card, neighbour1: neighbour1Card, neighbour2: neighbour2Card, buyer: buyerCard, companym: companymCard, walkaunty: walkauntyCard, walkman: walkmanCard };
const OUTFITS = { farmer: FARMER, installer1: INSTALLER1, installer2: INSTALLER2, neighbour1: NEIGHBOUR1, neighbour2: NEIGHBOUR2, buyer: BUYER, companym: COMPANYM, walkaunty: WALKAUNTY, walkman: WALKMAN };
const SEEDS = { farmer: 17, installer1: 23, installer2: 29, neighbour1: 31, neighbour2: 37, buyer: 43, companym: 47, walkaunty: 53, walkman: 59 };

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
  // FEEL FIX 2026-11-30: background life — ghaas + ped hawa me, kapde
  // phadphadate, darwaze ki roshni halki si jhapakti.
  swayGrass.forEach((g) => { g.rotation.z = Math.sin(f * 0.03 + g.userData.ph) * 0.05; });
  trees.forEach((t) => { t.rotation.z = Math.sin(f * 0.02 + t.userData.ph) * 0.012; });
  clothMeshes.forEach((c) => { c.rotation.y = Math.sin(f * 0.05 + c.userData.ph) * 0.12; });
  if (doorLight) doorLight.intensity = 3 + Math.sin(f * 0.08) * 0.4;
  ALL_CARDS.forEach((c) => c.hide());
  const cp = cam.pos;
  // one set visible at a time — no set leak (LAYOUT LOCK)
  fieldGroup.visible = shot.set === 'field';
  houseGroup.visible = shot.set === 'house';
  meterGroup.visible = shot.set === 'meter';
  // boards — only in their own shots (number kabhi pehle reveal na ho)
  hookBoard.visible = BOARD_SHOTS.hook.includes(shot.id);
  rentBoard.visible = BOARD_SHOTS.rent.includes(shot.id);
  finalBoard.visible = BOARD_SHOTS.final.includes(shot.id);
  pmkusumBoard.visible = BOARD_SHOTS.pmkusum.includes(shot.id);
  // per-shot props
  cashGroup.visible = PROP_SHOTS.cash.includes(shot.id);
  cashStackTable.visible = shot.id === 's05a' || shot.id === 's06a';
  leasePaperHome.visible = PROP_SHOTS.leasePaper.includes(shot.id);
  // Held paper (spine): s15b held up in the courtyard, s16a in the hero's
  // hand beside the final board — position + facing set per shot.
  leasePaperHeld.visible = PROP_SHOTS.heldPaper.includes(shot.id);
  if (shot.id === 's15b') { leasePaperHeld.position.set(31.8, 1.35, 1.0); leasePaperHeld.rotation.set(-0.15, 0.63, 0); }
  else if (shot.id === 's16a') { leasePaperHeld.position.set(1.32, 1.0, -2.5); leasePaperHeld.rotation.set(-0.15, 0.33, 0); }
  calendarMesh.visible = shot.id === 's10b';
  if (shot.id === 's10b') {
    const page = Math.min(2, Math.floor(u * 3));
    calendarMesh.material.map = calendarTexs[page]; calendarMesh.material.needsUpdate = true;
  }
  // panels — L8 install beat: rows rise one by one; otherwise all 30 stand.
  const inInstall = f >= installSpan[0] && f < installSpan[1];
  const installU = inInstall ? clamp((f - installSpan[0]) / (installSpan[1] - installSpan[0])) : 1;
  const showN = inInstall ? Math.ceil(installU * panels.length) : panels.length;
  for (const p of panels) {
    p.grp.visible = p.idx < showN;
    const pop = inInstall && p.idx === showN - 1 ? 1 + 0.08 * Math.sin(u * Math.PI) : 1;
    p.grp.scale.setScalar(pop);
  }
  // meter dial — ticks up through L11, still before, frozen after
  if (shot.set === 'meter' || shot.id === 's10c') {
    const dialU = clamp((f - meterSpan[0]) / (meterSpan[1] - meterSpan[0]));
    const val = f < meterSpan[0] ? 12 : 12 + Math.floor(dialU * 900);
    drawMeterDial(val, f * 0.35);
  }
  // envelopes — stack one by one through L14
  const envU = clamp((f - envSpan[0]) / (envSpan[1] - envSpan[0]));
  const envN = f < envSpan[0] ? 0 : Math.min(5, 1 + Math.floor(envU * 5));
  envelopeMeshes.forEach((e, i) => { e.visible = (shot.id === 's14a' || shot.id === 's14b' || shot.id === 's14c') && i < envN; });
  // HERO — always from the HERO table (CAST never holds the farmer).
  const H = HERO[shot.id];
  if (H) {
    let hx = H.x, hz = H.z, step = 0;
    if (H.walk) { hx = H.x + (H.walk[0] - H.x) * u; hz = H.z + (H.walk[1] - H.z) * u; step = u * 2; }
    drawChar(farmerCard, 17, FARMER, H.expr, H.R, H.L, f, cp, hx, 0, hz, H.s, step, H.lift ?? null, H.tilt || 0, null);
  }
  // CAST — additive.
  const cast = CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      const card = CARDS[c.who]; if (!card) continue;
      let cx = c.x, cz = c.z, step = 0;
      if (c.x2 !== undefined) { cx = c.x + (c.x2 - c.x) * u; cz = c.z + (c.z2 - c.z) * u; step = u * 2; }
      drawChar(card, SEEDS[c.who] ?? 17, OUTFITS[c.who] ?? FARMER, c.expr || 'neutral', c.R || 'hang', c.L || 'hang', f, cp, cx, 0, cz, c.s ?? 1, step, null, 0, null);
    }
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
buildWorld().then(() => { window.ready = true; }).catch((e) => { window.err = String(e.message || e); });
