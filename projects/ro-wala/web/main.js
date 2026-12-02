// "RO Wala" — FULL video engine (L1–L25, 69.63 s, 18 shots, 2089f @30fps).
// PURANA TARIKA (Mirror kit): card characters (toon.js), procedural props,
// LIT + TEXTURED materials everywhere (NO flat paper surface — parent order 1 Dec):
// every surface = MeshStandardMaterial with a real texture (JPG or paint.js canvas)
// + roughness/metalness + sun shadows. TDS machine = real object with a live screen
// (number ONLY on the machine screen — NEVER on a board). NO CAPTIONS (user order
// 2 Dec). ONE colour: halka neela (water blue) + safed — NOT rainbow, NOT
// brown-brick-orange. Lip-sync ON: mouth = ENV[f] from the mastered voice.
// Sets: GHAR1 (0, neela-safed) + DUKAAN (+32, halka neela-grey) + GHAR2 (-32, aqua) +
// SADAK (+64, khula aasmaan) + GHARHERO (-64, safed-neela). Camera STATIC per shot.
// Contract: window.ready, window.renderFrame(f), window.assetReport.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as T from './toon.js';
import { idle, blinkAt, q, clamp, lerp } from './motion.js';
import * as P from './paint.js';
import * as Story from './story.js';
import { ENV } from './envelope.js';
const { TOTAL, shotAt, camFor, HERO, CAST, HAND_PROPS, MACHINE_NUMBERS, GLASS_WATER, PROP_SHOTS, heroState, castState } = Story;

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

// ---------- LIGHTS — real sun + sky (bright daylight, never dark green) ----------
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

// ---------- ENV: light = time (RO uses morning + day only — bright daylight) ----------
const SET_CENTER = { ghar1: [0, 0, 0], dukaan: [32, 0, 0], ghar2: [-32, 0, 0], sadak: [64, 0, 0], gharHero: [-64, 0, 0] };
const ENVS = {
  morning: { fog: [0xdfe8ee, 18, 95], hemi: [0xe8f0f8, 0xa89a8a, 1.15], sun: [0xffe8b8, 1.7, 10, 12, 8], exp: 1.1, sunDisc: [-8, 12, -60, 0xfff2c8, 1.0], bulb: 1.2 },
  day: { fog: [0xd8e8f0, 18, 95], hemi: [0xffffff, 0xa89a8a, 1.25], sun: [0xfff2e0, 1.9, 5, 16, 4], exp: 1.12, sunDisc: [6, 16, -60, 0xffffff, 0.9], bulb: 0.8 },
  evening: { fog: [0xe8c098, 16, 85], hemi: [0xffe0b8, 0x8a6a4a, 0.95], sun: [0xff8a3d, 1.8, -12, 5, 6], exp: 1.12, sunDisc: [-16, 7, -60, 0xffb060, 1.2], bulb: 3.2 },
};
let bulbLights = [];
const applyEnv = (env, set) => {
  const E = ENVS[env] || ENVS.day;
  const C = SET_CENTER[set] || [0, 0, 0];
  scene.fog.color.set(E.fog[0]); scene.fog.near = E.fog[1]; scene.fog.far = E.fog[2];
  hemi.intensity = E.hemi[2]; hemi.color.set(E.hemi[0]); hemi.groundColor.set(E.hemi[1]);
  sun.intensity = E.sun[1]; sun.color.set(E.sun[0]);
  sun.position.set(C[0] + E.sun[2], E.sun[3], C[2] + E.sun[4]);
  sun.target.position.set(C[0], 0, C[2]); sun.target.updateMatrixWorld();
  renderer.toneMappingExposure = E.exp;
  skyMesh.material.map = SKIES[env] || SKIES.day; skyMesh.material.needsUpdate = true;
  sunDisc.position.set(C[0] + E.sunDisc[0], E.sunDisc[1], C[2] + E.sunDisc[2]);
  sunDisc.material.color.set(E.sunDisc[3]); sunDisc.scale.setScalar(E.sunDisc[4] || 1);
  for (const bl of bulbLights) bl.intensity = E.bulb;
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
const ghar1Group = new THREE.Group(); scene.add(ghar1Group);
const dukaanGroup = new THREE.Group(); scene.add(dukaanGroup);
const ghar2Group = new THREE.Group(); scene.add(ghar2Group);
const sadakGroup = new THREE.Group(); scene.add(sadakGroup);
const gharHeroGroup = new THREE.Group(); scene.add(gharHeroGroup);
const SET_GROUPS = { ghar1: ghar1Group, dukaan: dukaanGroup, ghar2: ghar2Group, sadak: sadakGroup, gharHero: gharHeroGroup };
let clockHands = [];
let handPropGroups = {};
let tallyMesh = null; // hisaab tally board — only in s29/s30 (else it spoils the reveal)
let heroCup = null; // v3 pickup: steel cup on the pedestal — only in s32 u<0.5

// ---------- CASH (same as Bottle — notes in hand, never on a board) ----------
const cashMat = std({ color: 0x4a7a3a, roughness: 0.85 });
const cashBand = std({ color: 0xe8e0cc, roughness: 0.9 });
function cashNote() {
  const n = shadowed(box(0.26, 0.02, 0.15, cashMat));
  return n;
}
function denomTexture(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 96);
  x.fillStyle = '#1c5a34'; x.font = 'bold 56px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 128, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function cashStackMesh(n, label) {
  const g = new THREE.Group();
  // v2 GRIP FIX: stack CENTRED on its origin (v1 notes sat at y=0..0.066, so the
  // hand dot showed BELOW the stack and the stack floated above the hand).
  for (let i = 0; i < n; i++) { const m = cashNote(); m.position.y = (i - (n - 1) / 2) * 0.022; g.add(m); }
  const band = box(0.05, 0.03 + n * 0.022, 0.16, cashBand); band.position.y = 0; g.add(band);
  if (label) {
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshBasicMaterial({ map: denomTexture(label) }));
    tag.position.set(0, 0, 0.082); g.add(tag);
  }
  return g;
}

// ---------- TDS MACHINE — handheld tester with a LIVE screen ----------
// Screen = canvas texture, redrawn per shot by setMachineScreen() (MACHINE_NUMBERS).
const machineScreenCanvas = document.createElement('canvas');
machineScreenCanvas.width = 128; machineScreenCanvas.height = 64;
const machineScreenCtx = machineScreenCanvas.getContext('2d');
const machineScreenTex = new THREE.CanvasTexture(machineScreenCanvas);
machineScreenTex.colorSpace = THREE.SRGBColorSpace;
let machineScreenValue = null;
function setMachineScreen(text) {
  if (text === machineScreenValue) return;
  machineScreenValue = text;
  const g = machineScreenCtx;
  g.fillStyle = '#06222e'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#7dffb0'; g.font = 'bold 40px monospace'; g.textAlign = 'center';
  g.fillText(text, 64, 44);
  g.fillStyle = '#3a8a6a'; g.font = 'bold 11px sans-serif';
  g.fillText('TDS', 64, 59);
  machineScreenTex.needsUpdate = true;
}
setMachineScreen('80');
function machineMesh() {
  const grp = new THREE.Group();
  const body = shadowed(box(0.16, 0.22, 0.05, std({ color: 0x1e3a4a, roughness: 0.5 })));
  grp.add(body);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06),
    std({ map: machineScreenTex, roughness: 0.3 }));
  screen.position.set(0, 0.05, 0.026); grp.add(screen);
  const btn = shadowed(cyl(0.012, 0.012, 0.012, std({ color: 0xe8c832, roughness: 0.5 }), 8));
  btn.rotation.x = Math.PI / 2; btn.position.set(0, -0.05, 0.028); grp.add(btn);
  const probe = shadowed(cyl(0.012, 0.008, 0.14, std({ color: 0xb8bcc2, metalness: 0.85, roughness: 0.25 }), 8));
  probe.position.set(0, -0.18, 0); grp.add(probe);
  grp.userData.tiltX = -0.15;
  return grp;
}

// ---------- GLASS / FILTER / STEEL GLASS / MATKA / RO UNIT ----------
// Glass water colour is shared + swapped per shot (GLASS_WATER: clean blue vs dirty brown).
const glassWaterMat = std({ color: 0x9fd4ff, transparent: true, opacity: 0.8, roughness: 0.15 });
function glassMesh() {
  const grp = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xd8f0f8, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1 }));
  grp.add(cup);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.08, 14), glassWaterMat);
  water.position.y = 0.01; grp.add(water);
  return grp;
}
function filterMesh(dirty = false) {
  const grp = new THREE.Group();
  // v3: dirty = 9 mahine purana filter (bhoora) vs saaf naya (safed) — s28 me
  // dono haathon me side by side, number bina bole samajh aata hai.
  const body = shadowed(cyl(0.07, 0.07, 0.30, std({ color: dirty ? 0x8a6a3a : 0xf2f4f6, roughness: 0.6 }), 14));
  grp.add(body);
  const capT = shadowed(cyl(0.075, 0.075, 0.04, std({ color: 0x1e5a8a, roughness: 0.5 }), 14));
  capT.position.y = 0.16; grp.add(capT);
  const capB = shadowed(cyl(0.075, 0.075, 0.04, std({ color: 0x1e5a8a, roughness: 0.5 }), 14));
  capB.position.y = -0.16; grp.add(capB);
  return grp;
}
function steelGlassMesh() {
  const grp = new THREE.Group();
  const cup = shadowed(cyl(0.05, 0.042, 0.10, std({ color: 0xb8bcc2, metalness: 0.85, roughness: 0.25 }), 14));
  grp.add(cup);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.02, 14), glassWaterMat);
  water.position.y = 0.04; grp.add(water);
  return grp;
}
function matkaMesh() {
  const grp = new THREE.Group();
  const clay = std({ color: 0xa8542f, roughness: 0.95 });
  const pot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), clay));
  pot.scale.set(1, 0.85, 1); pot.position.y = 0.22; grp.add(pot);
  const neck = shadowed(cyl(0.10, 0.13, 0.10, clay, 12));
  neck.position.y = 0.44; grp.add(neck);
  const rim = shadowed(cyl(0.115, 0.115, 0.03, clay, 12));
  rim.position.y = 0.49; grp.add(rim);
  return grp;
}
function roUnitMesh() {
  const grp = new THREE.Group();
  const boxM = shadowed(box(0.55, 0.75, 0.28, std({ color: 0xf2f4f6, roughness: 0.5 })));
  grp.add(boxM);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.50), std({ color: 0x1e5a8a, roughness: 0.4 }));
  panel.position.set(0, 0.05, 0.145); grp.add(panel);
  const tap = shadowed(cyl(0.02, 0.02, 0.12, std({ color: 0xc8a038, metalness: 0.8, roughness: 0.3 }), 8));
  tap.rotation.z = Math.PI / 2; tap.position.set(0.15, -0.28, 0.15); grp.add(tap);
  for (const cx of [-0.16, 0.0, 0.16]) {
    const can = shadowed(cyl(0.06, 0.06, 0.22, std({ color: 0xd8e8f0, roughness: 0.6 }), 10));
    can.position.set(cx, -0.48, 0); grp.add(can);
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
  const plasterMat = plasterT ? std({ map: plasterT, roughness: 0.95 }) : fallbackMat(0xcbb49a);
  const woodMat = woodT ? std({ map: woodT, roughness: 0.8 }) : fallbackMat(0x8a6a3a);
  const stoneMat = stoneT ? std({ map: stoneT, roughness: 0.9 }) : fallbackMat(0xcbb894);
  const dirtMat = dirtT ? std({ map: dirtT, roughness: 1 }) : fallbackMat(0x9a7a52);
  // ONE colour: halka neela + safed — tinted plaster/stone per place (texture stays visible).
  const tint = (tex, hex) => tex ? std({ map: tex, color: hex, roughness: 0.95 }) : fallbackMat(hex);
  const plasterGhar1 = tint(plasterT, 0xc4dcf0);
  const plasterDukaan = tint(plasterT, 0xd2dee8);
  const plasterGhar2 = tint(plasterT, 0xbfe0d8);
  const plasterHero = tint(plasterT, 0xf2eee2);
  // Floors: pale concrete, not brown stone — the stone texture reads dark brown
  // and drags the halka-neela + safed grading down (first still). Plaster texture
  // cloned at a finer repeat = pale mottled concrete, tinted per place.
  const floorTex = plasterT ? plasterT.clone() : null;
  if (floorTex) { floorTex.repeat.set(5, 4); floorTex.needsUpdate = true; }
  const stoneBlue = floorTex ? std({ map: floorTex, color: 0xd8e8f0, roughness: 0.9 }) : fallbackMat(0xd8e8f0);
  const stoneAqua = floorTex ? std({ map: floorTex, color: 0xd8ece4, roughness: 0.9 }) : fallbackMat(0xd8ece4);
  const stoneWarm = floorTex ? std({ map: floorTex, color: 0xe8e0cc, roughness: 0.9 }) : fallbackMat(0xe8e0cc);
  // Ceiling: plain very light colour (no texture) — a textured ceiling underside
  // reads dark brown in room light; the ceiling must read white, like daylight.
  const ceilMat = std({ color: 0xeef2f4, roughness: 0.95 });
  const beamTex = P.tex(P.beam(2));
  const beamMat = std({ map: beamTex, roughness: 0.85 });
  const brassMat = std({ color: 0xc8a038, metalness: 0.8, roughness: 0.3 });
  const steelMat = std({ color: 0xb8bcc2, metalness: 0.85, roughness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0, clearcoat: 1 });

  // ground — real dirt, big enough for all 5 sets
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), dirtMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -12); ground.receiveShadow = true; scene.add(ground);
  const grassModel = await loadModel('grass', 'assets/models/grass-tuft.glb');
  const rockModel = await loadModel('rockSmall', 'assets/models/rock-small.glb');

  // room shell helper: floor + back wall + side walls + FULL ceiling (indoor).
  function roomShell(g, floorMat, wallMat, ceilMat, withCeiling) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), floorMat);
    fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.02, 0.5); fl.receiveShadow = true; g.add(fl);
    const bw = shadowed(box(10, 3.1, 0.3, wallMat)); bw.position.set(0, 1.55, -2.5); g.add(bw);
    for (const sx of [-5, 5]) {
      const sw = shadowed(box(0.3, 3.1, 7, wallMat)); sw.position.set(sx, 1.55, 0.5); g.add(sw);
    }
    if (withCeiling) {
      const ce = shadowed(box(10.6, 0.14, 7.6, ceilMat)); ce.position.set(0, 3.35, 0.5); g.add(ce);
      for (const bz of [-1.5, 1.5]) {
        const bm = shadowed(box(10.4, 0.12, 0.3, beamMat)); bm.position.set(0, 3.25, bz); g.add(bm);
      }
    }
  }
  function wallClock(g, x, y, z) {
    const face = canvasTex(128, 128, (c) => {
      c.fillStyle = '#f5efdc'; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#241726'; c.lineWidth = 5; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#241726';
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.arc(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50, 4, 0, Math.PI * 2); c.fill(); }
    });
    const cl = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), std({ map: face, roughness: 0.8 }));
    cl.position.set(x, y, z); g.add(cl);
    const hh = box(0.02, 0.14, 0.01, std({ color: 0x241726, roughness: 0.8 }));
    hh.geometry.translate(0, 0.06, 0); hh.position.set(x, y, z + 0.02); g.add(hh);
    const hm = box(0.015, 0.2, 0.01, std({ color: 0x241726, roughness: 0.8 }));
    hm.geometry.translate(0, 0.09, 0); hm.position.set(x, y, z + 0.03); g.add(hm);
    clockHands.push([hh, hm]);
  }
  function bulbOnCeiling(g, x, z) {
    const cord = shadowed(cyl(0.012, 0.012, 0.86, std({ color: 0x2a2a2e, roughness: 0.9 }), 6));
    cord.position.set(x, 2.92, z); g.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
      std({ color: 0xffe0a0, emissive: 0xffc85a, emissiveIntensity: 0.8, roughness: 0.4 }));
    bulb.position.set(x, 2.42, z); g.add(bulb);
    const bl = new THREE.PointLight(0xffc85a, 0.6, 6, 1.4);
    bl.position.set(x, 2.36, z); g.add(bl); bulbLights.push(bl);
  }
  function roomLight(g, x, y, z, color = 0xeaf2ff, intensity = 2.8) {
    const l = new THREE.PointLight(color, intensity, 12, 1.0);
    l.position.set(x, y, z); g.add(l);
    // wall-wash: a second light low + forward so the back wall reads bright
    // (one mid-room light alone leaves the wall dark — the old dark-dukaan bug).
    const l2 = new THREE.PointLight(color, 1.8, 10, 1.0);
    l2.position.set(x, 2.2, -1.4); g.add(l2);
  }

  // ================= GHAR1 (0, neela-safed, indoor — house 1, RO on wall) =================
  ghar1Group.position.x = 0;
  roomShell(ghar1Group, stoneBlue, plasterGhar1, ceilMat, true);
  roomLight(ghar1Group, 0, 2.5, 0.8);
  // wooden front door on the back wall — BEHIND the hero (x=0), so the door
  // frames him and stays fully inside the s01a frame (a door at x=-2.2 was
  // sliced by the frame edge in the first still).
  const doorTex = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#2a5a7a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1e4a6a'; g.lineWidth = 10;
    g.strokeRect(36, 40, w - 72, 180); g.strokeRect(36, 260, w - 72, 180);
  });
  const doorFrame = shadowed(box(1.1, 2.2, 0.08, woodMat)); doorFrame.position.set(0, 1.1, -2.32); ghar1Group.add(doorFrame);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.02), std({ map: doorTex, roughness: 0.7 }));
  door.position.set(0, 1.05, -2.27); ghar1Group.add(door);
  const doorKnob = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), brassMat));
  doorKnob.position.set(0.35, 1.05, -2.24); ghar1Group.add(doorKnob);
  // RO unit on the back wall (right side, x=0.9 — fully inside the s01a frame;
  // at x=1.2 its right edge was sliced by the frame in the first still).
  const ro1 = roUnitMesh(); ro1.position.set(0.9, 1.55, -2.19); ghar1Group.add(ro1);
  // small wooden table with 2 glasses of water (s02) — tucked left-back so its
  // corner does not poke into the s01a/s02a frame edge.
  const tTop = shadowed(box(0.9, 0.06, 0.6, woodMat)); tTop.position.set(-2.3, 0.75, 0.1); ghar1Group.add(tTop);
  for (const [lx, lz] of [[-2.7, -0.15], [-1.9, -0.15], [-2.7, 0.35], [-1.9, 0.35]]) {
    const leg = shadowed(box(0.06, 0.75, 0.06, woodMat)); leg.position.set(lx, 0.38, lz); ghar1Group.add(leg);
  }
  const tg1 = glassMesh(); tg1.position.set(-2.45, 0.79, 0.1); ghar1Group.add(tg1);
  const tg2 = glassMesh(); tg2.position.set(-2.15, 0.79, 0.1); ghar1Group.add(tg2);
  // low stool + brass lota + plant + clock + bulb
  const stool = shadowed(cyl(0.22, 0.22, 0.06, woodMat, 12)); stool.position.set(2.8, 0.45, 0.8); ghar1Group.add(stool);
  for (const [sx, sz, a] of [[2.65, 0.65, 0.2], [2.95, 0.65, -0.2], [2.8, 0.95, 0]]) {
    const leg = shadowed(cyl(0.03, 0.03, 0.45, woodMat, 8)); leg.position.set(sx, 0.22, sz); leg.rotation.z = a; ghar1Group.add(leg);
  }
  const lota = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), brassMat));
  lota.scale.set(1, 0.85, 1); lota.position.set(2.8, 0.56, 0.8); ghar1Group.add(lota);
  const pot1 = shadowed(cyl(0.22, 0.16, 0.35, std({ color: 0x1e5a8a, roughness: 0.9 }), 12)); pot1.position.set(-3.9, 0.18, 1.2); ghar1Group.add(pot1);
  const fol1 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), std({ color: 0x2a6a4a, roughness: 1 })));
  fol1.scale.set(1, 1.3, 1); fol1.position.set(-3.9, 0.75, 1.2); ghar1Group.add(fol1);
  wallClock(ghar1Group, 3.4, 2.45, -2.32);
  bulbOnCeiling(ghar1Group, -2.4, -1.5);
  // v2 DIP STAND: a tall pedestal with a glass of water — the hero dips the
  // probe into it (s=1.2, R 'reach' lift 0: hand 1.61, probe tip 1.36, inside
  // the glass 1.27–1.38). The table glasses are too low for the card's hand.
  const dipCol = shadowed(box(0.35, 1.22, 0.35, woodMat)); dipCol.position.set(-1.5, 0.61, 0.5); ghar1Group.add(dipCol);
  const dipTop = shadowed(box(0.45, 0.05, 0.45, woodMat)); dipTop.position.set(-1.5, 1.25, 0.5); ghar1Group.add(dipTop);
  const dipGlass = glassMesh(); dipGlass.position.set(-1.5, 1.325, 0.43); ghar1Group.add(dipGlass);

  // ================= DUKAAN (+32, halka neela-grey, indoor — old RO repair shop) =================
  dukaanGroup.position.x = 32;
  roomShell(dukaanGroup, stoneBlue, plasterDukaan, ceilMat, true);
  roomLight(dukaanGroup, 0, 2.5, 0.8);
  // counter — wood top + front + sides
  const counterTopY = 0.95;
  const cTop = shadowed(box(3.6, 0.08, 1.0, woodMat)); cTop.position.set(0, counterTopY, -0.9); dukaanGroup.add(cTop);
  const cFront = shadowed(box(3.6, 0.9, 0.08, woodMat)); cFront.position.set(0, 0.48, -0.42); dukaanGroup.add(cFront);
  for (const sx of [-1.76, 1.76]) {
    const cs = shadowed(box(0.08, 0.9, 1.0, woodMat)); cs.position.set(sx, 0.48, -0.9); dukaanGroup.add(cs);
  }
  // landline phone on the counter (never rings — "sannata"). Right side, so
  // the hero never stands in front of it.
  const phoneBase = shadowed(box(0.28, 0.08, 0.2, std({ color: 0x1a1a1e, roughness: 0.5 })));
  phoneBase.position.set(0.6, counterTopY + 0.09, -0.9); dukaanGroup.add(phoneBase);
  const phoneHand = shadowed(box(0.24, 0.05, 0.07, std({ color: 0x1a1a1e, roughness: 0.5 })));
  phoneHand.position.set(0.6, counterTopY + 0.15, -0.9); dukaanGroup.add(phoneHand);
  // shelf with spare filters on the back wall — BELOW the sign, so it never
  // slices the sign text (first stills: the shelf crossed "RO REPAIR").
  const sh = shadowed(box(3.4, 0.05, 0.35, woodMat)); sh.position.set(1.2, 1.9, -2.28); dukaanGroup.add(sh);
  for (let i = 0; i < 4; i++) {
    const f = filterMesh(); f.scale.setScalar(0.8); f.position.set(0.9 + i * 0.55, 2.07, -2.28); f.rotation.z = 0; dukaanGroup.add(f);
  }
  // one filter standing on the counter (s15)
  const fc = filterMesh(); fc.position.set(1.4, counterTopY + 0.2, -0.9); dukaanGroup.add(fc);
  // empty chair (no one sitting — the wait). Left-front, in the s05a frame.
  const chSeat = shadowed(box(0.45, 0.05, 0.45, woodMat)); chSeat.position.set(-1.3, 0.45, 1.1); dukaanGroup.add(chSeat);
  const chBack = shadowed(box(0.45, 0.5, 0.05, woodMat)); chBack.position.set(-1.3, 0.72, 0.88); dukaanGroup.add(chBack);
  for (const [lx, lz] of [[-1.5, 0.9], [-1.1, 0.9], [-1.5, 1.3], [-1.1, 1.3]]) {
    const leg = shadowed(box(0.05, 0.45, 0.05, woodMat)); leg.position.set(lx, 0.22, lz); dukaanGroup.add(leg);
  }
  // sign "RO REPAIR" — text only, NO numbers
  const signTex = canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#f2f6f8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1e5a8a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#1e5a8a'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center';
    g.fillText('RO REPAIR', w / 2, 82);
    g.fillStyle = '#4a7a9a'; g.font = 'bold 28px sans-serif';
    g.fillText('FILTER  •  SERVICE', w / 2, 132);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), std({ map: signTex, roughness: 0.85 }));
  sign.position.set(0, 2.3, -2.32); dukaanGroup.add(sign);
  wallClock(dukaanGroup, -3.4, 2.45, -2.32);
  bulbOnCeiling(dukaanGroup, 2.4, -1.5);

  // ================= GHAR2 (-32, aqua, indoor — house 2, RO on wall) =================
  ghar2Group.position.x = -32;
  roomShell(ghar2Group, stoneAqua, plasterGhar2, ceilMat, true);
  roomLight(ghar2Group, 0, 2.5, 0.8);
  const ro2 = roUnitMesh(); ro2.position.set(-1.8, 1.55, -2.19); ghar2Group.add(ro2);
  // low bench with blue + white cushions — against the BACK wall, so it never
  // fills the foreground of the s14a camera. Cushions use the woven fabric
  // texture (a flat colour read as a flat blue block in the first stills).
  const cushionTex = P.tex(P.weave(25, [40, 60, 70]));
  const bench = shadowed(box(2.2, 0.12, 0.8, woodMat)); bench.position.set(-0.5, 0.35, -1.6); ghar2Group.add(bench);
  for (const [lx, lz] of [[-1.5, -1.9], [0.5, -1.9], [-1.5, -1.3], [0.5, -1.3]]) {
    const leg = shadowed(box(0.07, 0.35, 0.07, woodMat)); leg.position.set(lx, 0.18, lz); ghar2Group.add(leg);
  }
  for (const [cx, col] of [[-1.0, 0x2a6a9a], [-0.2, 0xe8e8e8]]) {
    const cu = shadowed(box(0.6, 0.14, 0.6, std({ map: cushionTex, color: col, roughness: 0.95 })));
    cu.position.set(cx, 0.48, -1.6); ghar2Group.add(cu);
  }
  // small table with a steel glass
  const t2Top = shadowed(box(0.7, 0.06, 0.5, woodMat)); t2Top.position.set(-2.4, 0.7, 0.9); ghar2Group.add(t2Top);
  for (const [lx, lz] of [[-2.7, 0.7], [-2.1, 0.7], [-2.7, 1.1], [-2.1, 1.1]]) {
    const leg = shadowed(box(0.05, 0.7, 0.05, woodMat)); leg.position.set(lx, 0.35, lz); ghar2Group.add(leg);
  }
  const sg2 = steelGlassMesh(); sg2.position.set(-2.4, 0.78, 0.9); ghar2Group.add(sg2);
  // blue curtain on the back wall + plant
  const curtain = shadowed(box(0.9, 1.6, 0.04, std({ color: 0x1e5a8a, roughness: 0.95 })));
  curtain.position.set(2.6, 1.9, -2.32); ghar2Group.add(curtain);
  const pot2 = shadowed(cyl(0.22, 0.16, 0.35, std({ color: 0x1e5a8a, roughness: 0.9 }), 12)); pot2.position.set(3.9, 0.18, 1.2); ghar2Group.add(pot2);
  const fol2 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), std({ color: 0x2a6a4a, roughness: 1 })));
  fol2.scale.set(1, 1.3, 1); fol2.position.set(3.9, 0.75, 1.2); ghar2Group.add(fol2);
  wallClock(ghar2Group, 0.5, 2.45, -2.32);

  // ================= SADAK (+64, outdoor street — facades, tree, bicycle, handpump) =================
  sadakGroup.position.x = 64;
  const stFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stoneBlue);
  stFloor.rotation.x = -Math.PI / 2; stFloor.position.set(0, 0.02, 0.5); stFloor.receiveShadow = true; sadakGroup.add(stFloor);
  // low back wall (street ends here — sky open above). 3.0 m high, a house
  // front with door + window: from the HIGH street cameras a 1.2 m wall left
  // a big brown dirt field visible over it.
  const stWall = shadowed(box(12, 3.0, 0.3, plasterGhar1)); stWall.position.set(0, 1.5, -2.5); sadakGroup.add(stWall);
  const stDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), std({ color: 0x2a4a6a, roughness: 0.7 }));
  stDoor.position.set(0.5, 0.95, -2.33); sadakGroup.add(stDoor);
  const stWin = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), glassMat);
  stWin.position.set(-1.5, 1.9, -2.33); sadakGroup.add(stWin);
  // v2 WINDOW FIX: the bare glass plane read as a blank light-grey rectangle
  // (f_020) — dark backing + muntin bars make it a window with panes.
  const winBack = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), std({ color: 0x1a2a33, roughness: 0.9 }));
  winBack.position.set(-1.5, 1.9, -2.36); sadakGroup.add(winBack);
  for (const [bw, bh, bx, by] of [[0.05, 0.8, -1.5, 1.9], [0.8, 0.05, -1.5, 1.9]]) {
    const bar = shadowed(box(bw, bh, 0.03, woodMat)); bar.position.set(bx, by, -2.31); sadakGroup.add(bar);
  }
  // v2 STREET FIX: background houses BEHIND the back wall close the horizon
  // (v1: a freestanding wall under open sky, flat blue void above it).
  // v2b: houses TALLER (6–6.4 m) — from a LOW camera the 4.4 m houses were
  // barely a strip above the wall and the frame top was flat blue sky.
  for (const [hx, hy, hz, hw, hh, hd, hc] of [[-4, 3.0, -7, 3.5, 6, 3, 0xc47a4a], [0.5, 2.8, -8, 4, 5.6, 3, 0xd8a85a], [4.5, 3.2, -7, 3, 6.4, 3, 0x7aa8c8]]) {
    const hb = shadowed(box(hw, hh, hd, std({ color: hc, roughness: 0.95 }))); hb.position.set(hx, hy, hz); sadakGroup.add(hb);
    const par = shadowed(box(hw + 0.2, 0.25, hd + 0.2, std({ color: 0x8a6a4a, roughness: 0.95 }))); par.position.set(hx, hy + hh / 2 + 0.12, hz); sadakGroup.add(par);
    for (const [wx, wy] of [[-hw / 4, hy + 0.6], [hw / 4, hy + 0.6], [-hw / 4, hy - 0.8], [hw / 4, hy - 0.8]]) {
      const wp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), std({ color: 0x1a2a33, roughness: 0.9 }));
      wp.position.set(hx + wx, wy, hz + hd / 2 + 0.02); sadakGroup.add(wp);
    }
  }
  // left house facade (blue) with door + window
  const facL = shadowed(box(0.3, 3.1, 7, plasterGhar1)); facL.position.set(-5, 1.55, 0.5); sadakGroup.add(facL);
  const doorL = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), std({ color: 0x2a4a6a, roughness: 0.7 }));
  doorL.rotation.y = Math.PI / 2; doorL.position.set(-4.83, 0.95, -0.5); sadakGroup.add(doorL);
  const winL = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), glassMat);
  winL.rotation.y = Math.PI / 2; winL.position.set(-4.83, 1.9, 1.2); sadakGroup.add(winL);
  // right house facade (aqua) with door + window
  const facR = shadowed(box(0.3, 3.1, 7, plasterGhar2)); facR.position.set(5, 1.55, 0.5); sadakGroup.add(facR);
  const doorR = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), std({ color: 0x4a6a5a, roughness: 0.7 }));
  doorR.rotation.y = -Math.PI / 2; doorR.position.set(4.83, 0.95, 0.5); sadakGroup.add(doorR);
  const winR = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), glassMat);
  winR.rotation.y = -Math.PI / 2; winR.position.set(4.83, 1.9, -0.8); sadakGroup.add(winR);
  // tree (trunk + foliage, base on the ground)
  const trunk = shadowed(cyl(0.09, 0.12, 1.4, std({ color: 0x6a4a28, roughness: 1 }), 8)); trunk.position.set(-4.2, 0.7, -1.6); sadakGroup.add(trunk);
  for (const [fx, fy, fz, fs] of [[-4.2, 1.7, -1.6, 0.9], [-3.8, 1.4, -1.4, 0.6], [-4.6, 1.4, -1.8, 0.6]]) {
    const fol = shadowed(new THREE.Mesh(new THREE.SphereGeometry(fs, 12, 10), std({ color: 0x2a6a3a, roughness: 1 })));
    fol.position.set(fx, fy, fz); sadakGroup.add(fol);
  }
  // bicycle leaning on the right facade (wheels touch the ground)
  const bike = new THREE.Group(); sadakGroup.add(bike);
  const wheelMat = std({ color: 0x1a1a1e, roughness: 0.7 });
  for (const wx of [-0.55, 0.55]) {
    const wheel = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.02, 8, 20), wheelMat));
    wheel.position.set(wx, 0.33, 0); bike.add(wheel);
    const hub = shadowed(cyl(0.03, 0.03, 0.04, steelMat, 8)); hub.rotation.x = Math.PI / 2; hub.position.set(wx, 0.33, 0); bike.add(hub);
  }
  const frameMat = std({ color: 0x1e5a8a, metalness: 0.4, roughness: 0.4 });
  bike.add(strut(new THREE.Vector3(-0.55, 0.33, 0), new THREE.Vector3(0, 0.62, 0), 0.02, frameMat));
  bike.add(strut(new THREE.Vector3(0.55, 0.33, 0), new THREE.Vector3(0, 0.62, 0), 0.02, frameMat));
  bike.add(strut(new THREE.Vector3(0, 0.62, 0), new THREE.Vector3(-0.15, 0.78, 0), 0.02, frameMat));
  bike.add(strut(new THREE.Vector3(0, 0.62, 0), new THREE.Vector3(0.5, 0.72, 0), 0.02, frameMat));
  const seat = shadowed(box(0.22, 0.04, 0.1, std({ color: 0x2a2a2e, roughness: 0.7 }))); seat.position.set(-0.15, 0.8, 0); bike.add(seat);
  bike.position.set(4.55, 0, -1.2); bike.rotation.y = 0.15;
  // blue handpump (base on the ground)
  const pumpBase = shadowed(box(0.3, 0.5, 0.3, std({ color: 0x1e5a8a, metalness: 0.4, roughness: 0.5 })));
  pumpBase.position.set(2.8, 0.25, -1.5); sadakGroup.add(pumpBase);
  const pumpPipe = shadowed(cyl(0.05, 0.05, 0.9, std({ color: 0x1e5a8a, metalness: 0.4, roughness: 0.5 }), 10));
  pumpPipe.position.set(2.8, 0.95, -1.5); sadakGroup.add(pumpPipe);
  const pumpHandle = shadowed(box(0.5, 0.04, 0.04, steelMat)); pumpHandle.position.set(2.8, 1.35, -1.5); pumpHandle.rotation.z = 0.5; sadakGroup.add(pumpHandle);
  if (grassModel) {
    for (const [gx, gz] of [[-5.5, 3.2], [5.6, 3.0], [-5.8, -2.2]]) {
      const gt = grassModel.clone(); gt.position.set(gx, 0, gz); gt.scale.setScalar(1.4); sadakGroup.add(gt);
    }
  }
  if (rockModel) {
    const rk = rockModel.clone(); rk.position.set(5.2, 0, 1.8); rk.scale.setScalar(1.1); sadakGroup.add(rk);
  }
  // v2 FLOOR FIX: the lane floor was 45% empty grey — crates, sacks, a water
  // drum, a bucket by the pump and a woven mat fill it.
  for (const [cx, cz, cs] of [[-2.5, 1.8, 0.5], [3.5, 2.0, 0.45], [-3.4, -0.6, 0.4]]) {
    const cr = shadowed(box(cs, cs, cs, woodMat)); cr.position.set(cx, cs / 2, cz); cr.rotation.y = 0.3; sadakGroup.add(cr);
  }
  for (const [sx, sz] of [[-3.2, 2.2], [2.2, 2.4]]) {
    const sk = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), std({ color: 0xb89a6a, roughness: 1 })));
    sk.scale.y = 0.75; sk.position.set(sx, 0.24, sz); sadakGroup.add(sk);
  }
  const drum = shadowed(cyl(0.32, 0.32, 0.9, std({ color: 0x2a5a8a, metalness: 0.3, roughness: 0.5 }), 12));
  drum.position.set(3.8, 0.45, -0.5); sadakGroup.add(drum);
  const bucket = shadowed(cyl(0.16, 0.12, 0.3, std({ color: 0x8a2a2a, roughness: 0.7 }), 10));
  bucket.position.set(2.3, 0.15, -1.2); sadakGroup.add(bucket);
  // v2b: mat moved to mid-lane and smaller — at (0, 2.2) it filled the HIGH
  // camera's foreground as a flat ochre slab.
  // v3: mat moved to the right foreground and shrunk (was a big flat ochre slab
  // in the HIGH s04 frame at (-1.0, 1.0), 1.8x0.7).
  const mat = shadowed(box(1.2, 0.02, 0.5, std({ color: 0x9a7a4a, roughness: 1 }))); mat.position.set(2.8, 0.03, 2.2); sadakGroup.add(mat);
  // v2 TALLY CHART (hisaab as a big object, not a written equation): "HAR GHAR
  // ₹150" + 80 dots + big "₹12,000" on a standing board at the lane's right side.
  const tallyTex = canvasTex(512, 384, (c) => {
    c.fillStyle = '#f5efdc'; c.fillRect(0, 0, 512, 384);
    c.fillStyle = '#1c5a34'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center';
    c.fillText('HAR GHAR ₹150', 256, 58);
    c.fillStyle = '#2a6a3a';
    for (let r = 0; r < 8; r++) for (let col = 0; col < 10; col++) {
      c.beginPath(); c.arc(66 + col * 44, 96 + r * 22, 8, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#8a2a2a'; c.font = 'bold 72px sans-serif';
    c.fillText('₹12,000', 256, 348);
  });
  const tally = new THREE.Group();
  const tBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.05), std({ map: tallyTex, roughness: 0.85 }));
  tBoard.position.y = 1.15; tally.add(tBoard);
  const tFrame = shadowed(box(1.5, 1.15, 0.05, woodMat)); tFrame.position.set(0, 1.15, -0.03); tally.add(tFrame);
  for (const lx of [-0.6, 0.6]) {
    const leg = shadowed(box(0.07, 1.15, 0.07, woodMat)); leg.position.set(lx, 0.58, 0); tally.add(leg);
    const back = shadowed(box(0.07, 1.3, 0.07, woodMat)); back.position.set(lx, 0.65, -0.35); back.rotation.x = 0.4; tally.add(back);
  }
  tally.position.set(1.7, 0, -0.8); sadakGroup.add(tally); tallyMesh = tally;

  // ================= GHARHERO (-64, safed-neela, indoor — hero's own home, matka) =================
  gharHeroGroup.position.x = -64;
  roomShell(gharHeroGroup, stoneWarm, plasterHero, ceilMat, true);
  roomLight(gharHeroGroup, 0, 2.5, 0.8);
  // matka on a wooden stand (the twist object) — stand at x=-0.5 so the matka
  // sits behind the hero's left shoulder in s32–s35 (at x=-0.9 it was half-cut
  // by the v3 pickup camera's left edge).
  const standTop = shadowed(box(0.7, 0.06, 0.7, woodMat)); standTop.position.set(-0.5, 0.55, -1.2); gharHeroGroup.add(standTop);
  for (const [lx, lz] of [[-0.8, -1.5], [-0.2, -1.5], [-0.8, -0.9], [-0.2, -0.9]]) {
    const leg = shadowed(box(0.06, 0.55, 0.06, woodMat)); leg.position.set(lx, 0.28, lz); gharHeroGroup.add(leg);
  }
  const matka = matkaMesh(); matka.position.set(-0.5, 0.58, -1.2); gharHeroGroup.add(matka);
  // v3 PICKUP PEDESTAL: a tall wooden pedestal at the hero's RIGHT (local
  // 0.35, 0.55 → world -63.65, 0.55), top at 1.52 m — the steel cup sits on it
  // at hand height, directly under the hero's reaching R hand (s32 beat 1:
  // hand 1.60 m). v3 fix: (0.4, 0.7) put the cup 0.17 m behind the hand, so
  // the hand hovered left of the cup instead of gripping it. At u>=0.5 the
  // set cup hides and the hand-prop cup appears (renderFrame toggles heroCup)
  // — one real grab, same side, no teleport.
  const pedCol = shadowed(box(0.3, 1.48, 0.3, woodMat)); pedCol.position.set(0.35, 0.74, 0.55); gharHeroGroup.add(pedCol);
  const pedTop = shadowed(box(0.42, 0.04, 0.42, woodMat)); pedTop.position.set(0.35, 1.5, 0.55); gharHeroGroup.add(pedTop);
  heroCup = steelGlassMesh(); heroCup.position.set(0.35, 1.57, 0.55); gharHeroGroup.add(heroCup);
  // charpai (wood frame + woven top)
  const chFrame = shadowed(box(1.8, 0.1, 0.9, woodMat)); chFrame.position.set(2.2, 0.35, 0.8); gharHeroGroup.add(chFrame);
  const chTop = shadowed(box(1.7, 0.03, 0.8, std({ map: P.tex(P.weave(25, [40, 60, 70])), roughness: 1 })));
  chTop.position.set(2.2, 0.41, 0.8); gharHeroGroup.add(chTop);
  for (const [lx, lz] of [[1.4, 0.4], [3.0, 0.4], [1.4, 1.2], [3.0, 1.2]]) {
    const leg = shadowed(box(0.08, 0.35, 0.08, woodMat)); leg.position.set(lx, 0.18, lz); gharHeroGroup.add(leg);
  }
  // small window with blue curtain on the back wall
  const winH = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), glassMat);
  winH.position.set(2.6, 1.9, -2.32); gharHeroGroup.add(winH);
  const winHFrame = shadowed(box(1.0, 1.0, 0.04, woodMat)); winHFrame.position.set(2.6, 1.9, -2.36); gharHeroGroup.add(winHFrame);
  const curtainH = shadowed(box(0.5, 1.1, 0.04, std({ color: 0x1e5a8a, roughness: 0.95 })));
  curtainH.position.set(2.2, 1.85, -2.30); gharHeroGroup.add(curtainH);
  wallClock(gharHeroGroup, -3.4, 2.45, -2.32);
  bulbOnCeiling(gharHeroGroup, 2.4, -1.5);

  // v2 FLOOR FIX: each room gets a woven rug + a floor prop so the foreground
  // floor is never a big empty plane (v1: 25–55% empty floor in wides).
  const rug1 = shadowed(box(2.2, 0.02, 1.4, std({ color: 0x8a3a2a, roughness: 1 }))); rug1.position.set(-0.8, 0.03, 1.8); ghar1Group.add(rug1);
  const rug2 = shadowed(box(2.2, 0.02, 1.4, std({ color: 0x3a6a5a, roughness: 1 }))); rug2.position.set(0, 0.03, 1.8); ghar2Group.add(rug2);
  const rug3 = shadowed(box(2.2, 0.02, 1.4, std({ color: 0x6a5a3a, roughness: 1 }))); rug3.position.set(0, 0.03, 1.8); dukaanGroup.add(rug3);
  const rug4 = shadowed(box(2.2, 0.02, 1.4, std({ color: 0x4a5a8a, roughness: 1 }))); rug4.position.set(0, 0.03, 1.8); gharHeroGroup.add(rug4);
  const g1bucket = shadowed(cyl(0.16, 0.12, 0.3, std({ color: 0x8a2a2a, roughness: 0.7 }), 10));
  g1bucket.position.set(-3.2, 0.15, -0.8); ghar1Group.add(g1bucket);
  const g2crate = shadowed(box(0.5, 0.5, 0.5, woodMat)); g2crate.position.set(3.4, 0.25, 1.6); ghar2Group.add(g2crate);
  const dCrate = shadowed(box(0.5, 0.5, 0.5, woodMat)); dCrate.position.set(-3.2, 0.25, 1.8); dukaanGroup.add(dCrate);

  // ---------- HAND PROPS (held in the hero's hands, placed per-frame) ----------
  handPropGroups.machine = machineMesh();
  handPropGroups.glass = glassMesh();
  // v2: glass yOff REMOVED — the old -0.22 was a workaround for the tilt gap
  // (the drawn hand sat ~0.22 below the prop); the tilt-rotation fix in
  // renderFrame now puts the prop exactly at the drawn hand, so yOff=0.
  handPropGroups.filter = filterMesh();
  // TWO filter instances — s15a holds one filter in EACH hand; one shared mesh
  // can only be in one place (first still showed the right hand empty).
  // v3: the L filter is DIRTY (9 mahine purana) vs the R clean one (s28).
  handPropGroups.filter2 = filterMesh(true);
  handPropGroups.steelGlass = steelGlassMesh();
  handPropGroups.cashStack = cashStackMesh(4, '₹150');
  handPropGroups.cashStack3 = cashStackMesh(3, '₹150'); // s30: one note counted out
  handPropGroups.cashSingle = cashStackMesh(1, '₹500');
  for (const g of Object.values(handPropGroups)) { g.visible = false; scene.add(g); }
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
// VALID toon expressions ONLY (FACE table in toon.js). Anything else = crash.
// Fallbacks map the old Mobile names; unknown names land on 'neutral'.
const VALID_EXPRS = ['neutral', 'stern', 'grin', 'laugh', 'whistle', 'nervous', 'shock', 'relief', 'dazed', 'pained', 'smile', 'lick', 'stubborn'];
const EXPR_FALLBACK = { determined: 'stern', proud: 'smile', curious: 'neutral', sad: 'pained', wonder: 'shock' };
function drawChar(card, seed, outfit, expr, R, L, f, camPos, x, y, z, s = 1.03, step = 0, lift = null, tilt = 0, mouth = null) {
  expr = EXPR_FALLBACK[expr] || expr;
  if (!VALID_EXPRS.includes(expr)) expr = 'neutral';
  const idl = idle(f, seed), blink = blinkAt(f, seed);
  const liftQ = lift === null ? '' : q(lift, 1);
  const tiltBody = Math.round(idl.tilt + tilt * 3);
  const tiltHead = Math.round(idle(f, seed + 2).headTilt + tilt * 6);
  const mouthQ = mouth === null ? '' : q(mouth, 1);
  const key = `${seed}|${expr}|${R}|${L}|${blink}|${q(idl.bob, 2)}|${tiltBody}|${q(step, 2)}|${liftQ}|${mouthQ}`;
  card.draw(key, (p) => {
    T.romanFront(p, outfit, {
      seed, expr, R, L, blink, bob: q(idl.bob, 2), tilt: tiltBody,
      headTilt: tiltHead, wv: f * 0.18, step, lift: lift === null ? 0 : lift, mouthOpen: mouth,
    });
  });
  card.place(x, y, z, camPos, s);
}
// HERO — "tum": water-blue shirt, no apron, no name. Cast: one face per place.
const HERO_OUTFIT = { tunic: '#1f6a8a', shirt: '#e8f4f8', skin: '#c98d5f', hair: '#1e1a20', hairStyle: 'side' };
const NEIGHBOUR1 = { tunic: '#4a6a8a', shirt: '#f2e2c8', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#2a201a' };
const NEIGHBOUR2 = { tunic: '#6a4a7a', shirt: '#e8eef4', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', cap: '#3a5a7a' };
const GRAAHAK1 = { tunic: '#2a7a5a', shirt: '#fef3c7', skin: '#b98a5a', hair: '#2b211c', hairStyle: 'thick' };
const GRAAHAK2 = { tunic: '#8a3a5a', shirt: '#fff8e8', skin: '#c99067', hair: '#241a14', hairStyle: 'side' };
const heroCard = new Card(), neighbour1Card = new Card(), neighbour2Card = new Card();
const graahak1Card = new Card(), graahak2Card = new Card();
const ALL_CARDS = [heroCard, neighbour1Card, neighbour2Card, graahak1Card, graahak2Card];
const CARDS = { hero: heroCard, neighbour1: neighbour1Card, neighbour2: neighbour2Card, graahak1: graahak1Card, graahak2: graahak2Card };
const OUTFITS = { hero: HERO_OUTFIT, neighbour1: NEIGHBOUR1, neighbour2: NEIGHBOUR2, graahak1: GRAAHAK1, graahak2: GRAAHAK2 };
const SEEDS = { hero: 17, neighbour1: 23, neighbour2: 29, graahak1: 31, graahak2: 37 };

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
  for (const [k, g] of Object.entries(SET_GROUPS)) g.visible = shot.set === k;
  // v2b: tally board only in the hisaab shots — in s04 it sat in the background
  // reading "₹12,000" and spoiled the reveal 25 shots early.
  if (tallyMesh) tallyMesh.visible = (shot.id === 's29' || shot.id === 's30');
  // v3 pickup: the pedestal cup shows only while the hand is still reaching
  // (s32 first half); once grabbed it lives in the hand (s32 u>=0.5, s33).
  if (heroCup) heroCup.visible = (shot.id === 's32' && u < 0.5);
  // TDS machine screen — number is an object (the screen), never a board
  const mn = MACHINE_NUMBERS[shot.id];
  if (mn) setMachineScreen(mn);
  // glass water colour — clean blue vs dirty brown
  if (GLASS_WATER[shot.id] !== undefined) glassWaterMat.color.set(GLASS_WATER[shot.id]);
  // clocks — 9:00 → 18:00 across the film, MONOTONIC (v1 had the minute hand
  // 12x too SLOW, so the clock ran backwards: 12:15 → 11:20 → 5:00 → 6:00).
  for (const [hh, hm] of clockHands) {
    hh.rotation.z = Math.PI / 2 - f * 0.002255;
    hm.rotation.z = -f * 0.02706;
  }
  // bulb flicker (subtle)
  for (const bl of bulbLights) bl.intensity = (ENVS[shot.env].bulb) * (1 + Math.sin(f * 0.08) * 0.08);
  // HERO — beat track + LIP-SYNC (mouth = voice envelope ENV[f]).
  const H = HERO[shot.id];
  let heroSt = null;
  if (H) {
    heroSt = heroState(shot.id, u);
    const mouth = ENV[Math.min(f, ENV.length - 1)];
    drawChar(heroCard, 17, HERO_OUTFIT, heroSt.expr, heroSt.R, heroSt.L, f, cp, heroSt.x, 0, heroSt.z, H.s, heroSt.step, heroSt.lift, heroSt.tilt, mouth);
  }
  // HAND PROPS — at the hero's hand (arm pose → hand offset in card space;
  // the card faces the camera, so lateral = camera-right, forward = toward camera).
  Object.values(handPropGroups).forEach((g) => { g.visible = false; });
  const HP = HAND_PROPS[shot.id];
  if (HP && H && heroSt) {
    const hx = heroSt.x, hz = heroSt.z;
    const fwd = new THREE.Vector3(hx - cp[0], 0, hz - cp[2]).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const yaw = Math.atan2(cp[0] - hx, cp[2] - hz);
    const hs = H.s || 1;
    // HAND_POS: exact painter endpoints for the hero (seed 17) — canvas hand
    // endpoint -> world: lat = (x-300)*0.00205, ht = (1000-y)*0.00205.
    // 'cheek' lat 0.06/ht 1.22 (v3 round 3 — the hand goes to the MOUTH, not
    // the cheek: roman.js 'cheek' now ends at cx+0.25*H.a, hc+0.59*H.b, the
    // toon painter's mouth point; the cup's bottom overlaps the lips, and the
    // hand grips it there. The round-1 value [0.252, 1.293] was the painter's
    // OLD cheek endpoint — it put the cup beside the face, not at the lips.)
    const HAND_POS = { reach: [0.60, 1.30], up: [0.31, 1.41], point: [0.50, 1.12], belly: [0.06, 0.81], hang: [0.22, 0.67], wave: [0.35, 1.35], lift: [0.22, 1.44], shield: [0.12, 0.70], hip: [0.19, 0.79], cross: [0.07, 0.94], cheek: [0.06, 1.22], temple: [0.32, 1.39], thumb: [0.41, 1.13] };
    // v2 GRIP FIX: the painter rotates the upper body (arms+hands) by tiltBody =
    // idle.tilt + beatTilt*3 around the hip pivot (hipY = 642/1000 of the card),
    // but v1 placed the prop at the UNROTATED hand — a -3..-5 beat tilt became
    // -9..-15 deg of body rotation and swung the drawn hand ~0.15 m away from
    // the prop (the floating filter/cash/machine). Rotate the prop offset by the
    // same angle. Prop sits 0.08 IN FRONT of the card plane (was 0.15 behind,
    // so the drawn dot covered the prop instead of the prop hiding the dot).
    const tiltBody = Math.round(idle(f, 17).tilt + heroSt.tilt * 3);
    const ta = tiltBody * Math.PI / 180, tcos = Math.cos(ta), tsin = Math.sin(ta);
    const pivotY = 0.734 * hs;
    for (const { side, kind, from, to, yOff } of HP) {
      const g = handPropGroups[kind]; if (!g) continue;
      // v3: hand props can appear/disappear mid-shot (the s32 pickup: the
      // steel cup enters the hand only at the grab, u>=0.5).
      if (from !== undefined && u < from) continue;
      if (to !== undefined && u >= to) continue;
      const pose = side === 'R' ? heroSt.R : heroSt.L;
      const [lat, ht0] = HAND_POS[pose] || HAND_POS.hang;
      // reach arm lift=1 par haath 0.28 upar jaata hai (painter: 0.62*HH) — prop saath chale.
      const ht = pose === 'reach' ? ht0 + 0.28 * heroSt.lift : ht0;
      // v2b CROSS SIGN: the painter's 'cross' arm crosses the body — the R
      // hand ends on the LEFT (tcx - side*0.45*T.a), so its lat sign is
      // flipped vs every other pose. Without this the chest prop sat 0.22 m
      // away from the hand dot (f_10 first frame: dot left of the machine).
      const sgn = side === 'R' ? (pose === 'cross' ? -1 : 1) : (pose === 'cross' ? 1 : -1);
      const latOff = g.userData.latOff || 0;
      const dx = sgn * lat * hs + latOff;
      // v3 round 2: a per-entry yOff (s33 drink: the 'cheek' hand sits 0.11 m
      // above the mouth, so the cup's bottom just misses the lips — lower the
      // prop 0.06 so it overlaps them; the hand grips the cup's top).
      const dy = ht * hs + (yOff || g.userData.yOff || 0) - pivotY;
      const latR = dx * tcos + dy * tsin;
      const htR = pivotY + (-dx * tsin + dy * tcos);
      g.position.set(hx + right.x * latR + fwd.x * -0.08, htR, hz + right.z * latR + fwd.z * -0.08);
      g.rotation.set(g.userData.tiltX || 0, yaw, g.userData.tiltZ || 0);
      g.visible = true;
    }
  }
  // CAST — beat tracks (no lip-sync; the narration is the hero's voice).
  const cast = CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      const card = CARDS[c.who]; if (!card) continue;
      const st = castState(shot.id, c.who, u); if (!st) continue;
      drawChar(card, SEEDS[c.who] ?? 17, OUTFITS[c.who] ?? HERO_OUTFIT, st.expr || 'neutral', st.R || 'hang', st.L || 'hang', f, cp, st.x, 0, st.z, st.s ?? 1, st.step, st.lift, st.tilt, null);
    }
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
buildWorld().then(() => { window.ready = true; }).catch((e) => { window.err = String(e.message || e); });
