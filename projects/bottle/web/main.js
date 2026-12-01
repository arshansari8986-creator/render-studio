// "Bottle Wahi, Daam ₹20 Se ₹500!" — FULL video engine (L1–L22, 56.31 s, 26 shots, 1689f @30fps).
// PURANA TARIKA (Mirror kit): card characters (toon.js), procedural props,
// LIT + TEXTURED materials everywhere (NO flat paper surface — parent order 1 Dec):
// every surface = MeshStandardMaterial with a real texture (JPG or paint.js canvas)
// + roughness/metalness + sun shadows. Bottle = MeshPhysicalMaterial glass + glint.
// Sets: DUKAAN (0, hara) + STATION (+32, grey-peela) + AIRPORT (-32, neela-safed) +
// HOTEL (+64, sunehra) + MANDIR (-64, kesariya-safed). Camera STATIC per shot.
// Boards ONLY — NO captions, NO paper maths.
// Contract: window.ready, window.renderFrame(f), window.assetReport.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as T from './toon.js';
import { idle, blinkAt, q, clamp, lerp } from './motion.js';
import * as P from './paint.js';
import * as Story from './story.js';
const { TOTAL, shotAt, camFor, HERO, CAST, BOARD_SHOTS, PROP_SHOTS, HAND_PROPS, heroState, castState } = Story;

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
const SET_CENTER = { dukaan: [0, 0, 0], station: [32, 0, 0], airport: [-32, 0, 0], hotel: [64, 0, 0], mandir: [-64, 0, 0] };
const ENVS = {
  morning: { fog: [0xdfe8ee, 18, 95], hemi: [0xe8f0f8, 0x8a7a6a, 1.0], sun: [0xffe8b8, 1.7, 10, 12, 8], exp: 1.1, sunDisc: [-8, 12, -60, 0xfff2c8, 1.0], bulb: 0.6 },
  day: { fog: [0xd8e8f0, 18, 95], hemi: [0xffffff, 0x9a8a7a, 1.15], sun: [0xfff2e0, 1.9, 5, 16, 4], exp: 1.12, sunDisc: [6, 16, -60, 0xffffff, 0.9], bulb: 0.4 },
  evening: { fog: [0xe8c098, 16, 85], hemi: [0xffe0b8, 0x8a6a4a, 0.95], sun: [0xff8a3d, 1.8, -12, 5, 6], exp: 1.12, sunDisc: [-16, 7, -60, 0xffb060, 1.2], bulb: 3.2 },
};
let bulbLight, chandelierLight, airportLight;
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
  if (chandelierLight) chandelierLight.intensity = E.bulb * 0.8;
  if (airportLight) airportLight.intensity = 0.6 + E.bulb * 0.5;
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
const dukaanGroup = new THREE.Group(); scene.add(dukaanGroup);
const stationGroup = new THREE.Group(); scene.add(stationGroup);
const airportGroup = new THREE.Group(); scene.add(airportGroup);
const hotelGroup = new THREE.Group(); scene.add(hotelGroup);
const mandirGroup = new THREE.Group(); scene.add(mandirGroup);
const SET_GROUPS = { dukaan: dukaanGroup, station: stationGroup, airport: airportGroup, hotel: hotelGroup, mandir: mandirGroup };
let hookBoard, price20Board, price50Board, price200Board, price500Board, price0Board, ladderGroup;
let bottleOnCounter, bottleOnStall, bottleOnAirportCounter, bottleOnHotelDesk, bottleOnBasin, cashPileDukaan, cashPileStation, cashPileAirport, cashPileHotel;
let trainGroup, waterStream, tapGroup, clockHandMin, clockHandHour;
let handPropGroups = {};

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
function labelTex(text, bg = '#f2e2c8', fg = '#241726') {
  return canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.font = 'bold 52px sans-serif'; g.textAlign = 'center';
    g.fillText(text, w / 2, 64);
  });
}
const cashMat = std({ color: 0x4a7a3a, roughness: 0.85 });
const cashBand = std({ color: 0xe8e0cc, roughness: 0.9 });
function cashNote() {
  const n = shadowed(box(0.26, 0.02, 0.15, cashMat));
  return n;
}
function cashStackMesh(n) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const m = cashNote(); m.position.y = i * 0.022; g.add(m); }
  const band = box(0.05, 0.03 + n * 0.022, 0.16, cashBand); band.position.y = (n * 0.022) / 2; g.add(band);
  return g;
}

// ---------- BOTTLE — glass (lit) + water + label + glint ----------
// NO fx.js bottle(): it hides a paper scroll inside. This one is a real Bisleri-style bottle.
const labelTexBottle = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#1a5a9a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
  g.fillText('BISLERI', w / 2, 56);
  g.fillStyle = '#bfe8ff'; g.font = 'bold 24px sans-serif';
  g.fillText('MINERAL WATER', w / 2, 96);
});
function bottleMesh(scale = 1) {
  const grp = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xbfe8f0, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1 });
  const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.34, 16), glass));
  body.position.y = 0.17; grp.add(body);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.30, 16),
    std({ color: 0x7fc4e8, transparent: true, opacity: 0.75, roughness: 0.15 }));
  water.position.y = 0.16; grp.add(water);
  const shoulder = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.085, 0.08, 16), glass));
  shoulder.position.y = 0.38; grp.add(shoulder);
  const neck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 12), glass));
  neck.position.y = 0.455; grp.add(neck);
  const cap = shadowed(cyl(0.036, 0.036, 0.05, std({ color: 0x1a5a9a, roughness: 0.4 }), 12));
  cap.position.y = 0.51; grp.add(cap);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.13, 16, 1, true),
    std({ map: labelTexBottle, roughness: 0.5 }));
  label.position.y = 0.20; grp.add(label);
  grp.scale.setScalar(scale);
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
  // tinted plaster/stone per place (colour comes from the place, texture stays visible)
  const tint = (tex, hex) => tex ? std({ map: tex, color: hex, roughness: 0.95 }) : fallbackMat(hex);
  const plasterGreen = tint(plasterT, 0x9ec98a);
  const plasterStation = tint(plasterT, 0xd8c88a);
  const plasterAirport = tint(plasterT, 0xa8c8e8);
  const plasterHotel = tint(plasterT, 0xe8c88a);
  const plasterMandir = tint(plasterT, 0xf0e0c8);
  const stoneGreen = tint(stoneT, 0xa8c898);
  const stoneStation = tint(stoneT, 0xc8b888);
  const stoneHotel = tint(stoneT, 0xe8c88a);
  const stoneMandir = tint(stoneT, 0xe8dcc0);
  const marbleTex = P.tex(P.marble(10));
  const marbleAirport = std({ map: marbleTex, color: 0xd8e8f8, roughness: 0.35 });
  const marbleHotel = std({ map: marbleTex, color: 0xe8c88a, roughness: 0.3 });
  const metalTex = P.tex(P.panelMetal(41, 222));
  const shutterMat = std({ map: metalTex, color: 0xd8dce0, metalness: 0.3, roughness: 0.5 });
  const shutterGreenMat = std({ map: metalTex, color: 0x9ab88a, metalness: 0.3, roughness: 0.5 });
  const beamTex = P.tex(P.beam(2));
  const beamMat = std({ map: beamTex, roughness: 0.85 });
  const weaveSaffron = std({ map: P.tex(P.weave(21, [30, 90, 55])), roughness: 0.95 });
  const weaveAwning = std({ map: P.tex(P.weave(22, [45, 85, 60])), roughness: 0.95 });
  const brassMat = std({ color: 0xc8a038, metalness: 0.8, roughness: 0.3 });
  const steelMat = std({ color: 0xb8bcc2, metalness: 0.85, roughness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0, clearcoat: 1 });

  // ground — real dirt, big enough for all 5 sets
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), dirtMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -12); ground.receiveShadow = true; scene.add(ground);
  const grassModel = await loadModel('grass', 'assets/models/grass-tuft.glb');
  const rockModel = await loadModel('rockSmall', 'assets/models/rock-small.glb');

  // room shell helper: floor + back wall + side walls + FULL ceiling (indoor).
  // ox = set x-offset (group already positioned there, so local coords).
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
    clockHandHour = box(0.02, 0.14, 0.01, std({ color: 0x241726, roughness: 0.8 }));
    clockHandHour.geometry.translate(0, 0.06, 0); clockHandHour.position.set(x, y, z + 0.02); g.add(clockHandHour);
    clockHandMin = box(0.015, 0.2, 0.01, std({ color: 0x241726, roughness: 0.8 }));
    clockHandMin.geometry.translate(0, 0.09, 0); clockHandMin.position.set(x, y, z + 0.03); g.add(clockHandMin);
  }

  // ================= DUKAAN (0, hara, indoor) =================
  dukaanGroup.position.x = 0;
  roomShell(dukaanGroup, stoneGreen, plasterGreen, tint(plasterT, 0xa8b898), true);
  // warm interior light — the ceiling blocks the sun, so the room needs its own light
  const dukaanLight = new THREE.PointLight(0xffe0b0, 1.4, 11, 1.2);
  dukaanLight.position.set(0, 2.5, 0.8); dukaanGroup.add(dukaanLight);
  // counter — wood top + front + sides (grain visible)
  const counterTopY = 0.95;
  const cTop = shadowed(box(3.6, 0.08, 1.0, woodMat)); cTop.position.set(0, counterTopY, -0.9); dukaanGroup.add(cTop);
  const cFront = shadowed(box(3.6, 0.9, 0.08, woodMat)); cFront.position.set(0, 0.48, -0.42); dukaanGroup.add(cFront);
  for (const sx of [-1.76, 1.76]) {
    const cs = shadowed(box(0.08, 0.9, 1.0, woodMat)); cs.position.set(sx, 0.48, -0.9); dukaanGroup.add(cs);
  }
  // one shelf row with bottles on the back wall (a second row poked into the ceiling)
  const sh = shadowed(box(3.4, 0.05, 0.35, woodMat)); sh.position.set(1.2, 2.35, -2.28); dukaanGroup.add(sh);
  for (let i = 0; i < 6; i++) {
    const b = bottleMesh(0.85); b.position.set(-0.1 + i * 0.5, 2.38, -2.28); b.rotation.y = i * 0.4; dukaanGroup.add(b);
  }
  // one bottle standing on the counter (hero's showpiece)
  bottleOnCounter = bottleMesh(1); bottleOnCounter.position.set(-0.3, counterTopY + 0.05, -1.05); dukaanGroup.add(bottleOnCounter);
  // cash pile on the counter (payment shots)
  cashPileDukaan = cashStackMesh(5); cashPileDukaan.position.set(1.1, counterTopY + 0.05, -0.8); cashPileDukaan.visible = false; dukaanGroup.add(cashPileDukaan);
  // metal shutter on the left side wall (closed, ribs visible)
  const shutter = shadowed(box(0.06, 2.6, 2.4, shutterGreenMat)); shutter.position.set(-4.82, 1.3, 0.5); dukaanGroup.add(shutter);
  // wall clock (left), poster (right)
  wallClock(dukaanGroup, -3.4, 2.45, -2.32);
  const posterTex = canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#1a5a2a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2d81c'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
    g.fillText('PAANI', w / 2, 60); g.fillText('₹20', w / 2, 120);
    g.fillStyle = '#bfe8f0'; g.fillRect(108, 150, 40, 120);
    g.fillStyle = '#1a5a9a'; g.fillRect(104, 146, 48, 14);
    g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.fillText('THANDA PAANI', w / 2, 300);
  });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.88), std({ map: posterTex, roughness: 0.9 }));
  poster.position.set(3.6, 1.9, -2.32); dukaanGroup.add(poster);
  // stool + sack on the floor (bases touch the floor)
  const stool = shadowed(cyl(0.22, 0.22, 0.06, woodMat, 12)); stool.position.set(2.8, 0.45, 0.8); dukaanGroup.add(stool);
  for (const [sx, sz, a] of [[2.65, 0.65, 0.2], [2.95, 0.65, -0.2], [2.8, 0.95, 0]]) {
    const leg = shadowed(cyl(0.03, 0.03, 0.45, woodMat, 8)); leg.position.set(sx, 0.22, sz); leg.rotation.z = a; dukaanGroup.add(leg);
  }
  const sack = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), std({ map: P.tex(P.weave(23, [35, 40, 60])), roughness: 1 })));
  sack.scale.set(1.25, 0.42, 1.25); sack.position.set(-3.4, 0.13, 1.4); dukaanGroup.add(sack);
  // BULB — cord hangs from the ceiling beam (never mid-air)
  const cord = shadowed(cyl(0.012, 0.012, 0.86, std({ color: 0x2a2a2e, roughness: 0.9 }), 6));
  cord.position.set(-2.4, 2.92, -1.5); dukaanGroup.add(cord);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
    std({ color: 0xffe0a0, emissive: 0xffc85a, emissiveIntensity: 0.8, roughness: 0.4 }));
  bulb.position.set(-2.4, 2.42, -1.5); dukaanGroup.add(bulb);
  bulbLight = new THREE.PointLight(0xffc85a, 0.6, 6, 1.4);
  bulbLight.position.set(-2.4, 2.36, -1.5); dukaanGroup.add(bulbLight);
  // BOARDS (dukaan) — hook + ₹20 share the centre spot, mutually exclusive
  hookBoard = wallBoard(dukaanGroup, 1.7, 1.0, ['₹20 → ₹500', 'BOTTLE WAHI'], null, 1.2, 1.55, -2.34);
  price20Board = wallBoard(dukaanGroup, 1.7, 1.0, ['₹20', 'DUKAAN'], null, 1.2, 1.55, -2.34);
  // LADDER — 4 small boards rising up the left back wall (L12, L20)
  ladderGroup = new THREE.Group(); dukaanGroup.add(ladderGroup); ladderGroup.visible = false;
  const ladderPrices = [['₹20', 'DUKAAN'], ['₹50', 'STATION'], ['₹200', 'AIRPORT'], ['₹500', 'HOTEL']];
  ladderPrices.forEach(([p1, p2], i) => {
    const lx = -3.4 + i * 1.05, ly = 0.9 + i * 0.35;
    const fr = shadowed(box(0.98, 0.68, 0.04, std({ color: 0x5a4632, roughness: 0.9 })));
    fr.position.set(lx, ly, -2.36); ladderGroup.add(fr);
    const bm = boardMesh(0.9, 0.6, [p1, p2], null); bm.position.set(lx, ly, -2.33); ladderGroup.add(bm);
  });

  // ================= STATION (+32, grey-peela, outdoor platform) =================
  stationGroup.position.x = 32;
  const stFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stoneStation);
  stFloor.rotation.x = -Math.PI / 2; stFloor.position.set(0, 0.02, 0.5); stFloor.receiveShadow = true; stationGroup.add(stFloor);
  // yellow platform safety line (painted strip ON the floor)
  const yellowLine = shadowed(box(12, 0.02, 0.25, std({ color: 0xe8c832, roughness: 0.9 })));
  yellowLine.position.set(0, 0.04, 1.9); stationGroup.add(yellowLine);
  // low back wall + canopy roof on posts (platform shelter — sky still open above)
  const stWall = shadowed(box(12, 1.2, 0.3, plasterStation)); stWall.position.set(0, 0.6, -2.5); stationGroup.add(stWall);
  for (const px of [-5.5, -4.0, 4.0, 5.5]) {
    const post = shadowed(cyl(0.07, 0.07, 3.4, steelMat, 10)); post.position.set(px, 1.7, -1.5); stationGroup.add(post);
  }
  const canopy = shadowed(box(12.4, 0.14, 4.2, std({ color: 0xd8c888, roughness: 0.8 })));
  canopy.position.set(0, 3.45, -0.8); stationGroup.add(canopy);
  // TRAIN — parked at the platform edge (behind the stall), windows + yellow stripe
  trainGroup = new THREE.Group(); stationGroup.add(trainGroup);
  const trainBody = shadowed(box(12, 2.2, 1.8, std({ color: 0x3a5a8a, roughness: 0.6, metalness: 0.3 })));
  trainBody.position.set(0, 1.7, -5.2); trainGroup.add(trainBody);
  const trainStripe = shadowed(box(12.05, 0.25, 1.85, std({ color: 0xe8c832, roughness: 0.6 })));
  trainStripe.position.set(0, 1.15, -5.2); trainGroup.add(trainStripe);
  const trainRoof = shadowed(box(12, 0.25, 1.9, std({ color: 0x8a8f96, metalness: 0.5, roughness: 0.5 })));
  trainRoof.position.set(0, 2.9, -5.2); trainGroup.add(trainRoof);
  for (let i = 0; i < 6; i++) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), glassMat);
    win.position.set(-4.6 + i * 1.85, 2.0, -4.28); trainGroup.add(win);
    const wfr = shadowed(box(1.2, 0.9, 0.03, std({ color: 0x2a2a2e, roughness: 0.7 })));
    wfr.position.set(-4.6 + i * 1.85, 2.0, -4.30); trainGroup.add(wfr);
  }
  for (const wx of [-5, -1.7, 1.7, 5]) {
    const wheel = shadowed(cyl(0.35, 0.35, 0.2, std({ color: 0x2a2a2e, metalness: 0.6, roughness: 0.5 }), 12));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.35, -4.6); trainGroup.add(wheel);
  }
  // STALL — wood counter + metal shutter back + cloth awning on poles
  const stallTopY = 0.95;
  const sTop = shadowed(box(2.4, 0.08, 0.9, woodMat)); sTop.position.set(1.8, stallTopY, -1.2); stationGroup.add(sTop);
  const sFront = shadowed(box(2.4, 0.9, 0.08, woodMat)); sFront.position.set(1.8, 0.48, -0.78); stationGroup.add(sFront);
  const sBack = shadowed(box(2.4, 1.6, 0.06, shutterMat)); sBack.position.set(1.8, 1.7, -2.32); stationGroup.add(sBack);
  for (const ax of [0.4, 3.2]) {
    const pole = shadowed(cyl(0.04, 0.04, 1.7, steelMat, 8)); pole.position.set(ax, 1.8, -1.2); stationGroup.add(pole);
  }
  const awning = shadowed(box(2.8, 0.05, 1.4, weaveAwning)); awning.position.set(1.8, 2.68, -1.2); awning.rotation.x = 0.12; stationGroup.add(awning);
  bottleOnStall = bottleMesh(1); bottleOnStall.position.set(1.5, stallTopY + 0.05, -1.3); stationGroup.add(bottleOnStall);
  cashPileStation = cashStackMesh(4); cashPileStation.position.set(2.3, stallTopY + 0.05, -1.0); cashPileStation.visible = false; stationGroup.add(cashPileStation);
  price50Board = wallBoard(stationGroup, 1.5, 0.9, ['₹50', 'STATION'], null, 1.8, 1.55, -2.26);
  // bench (wood slats + iron legs) + announcement board
  for (const [by, bz] of [[0.45, 0.75], [0.45, 1.05]]) {
    const slat = shadowed(box(1.8, 0.05, 0.28, woodMat)); slat.position.set(-2.8, by, bz); stationGroup.add(slat);
  }
  const benchBack = shadowed(box(1.8, 0.5, 0.05, woodMat)); benchBack.position.set(-2.8, 0.75, 0.55); benchBack.rotation.x = -0.15; stationGroup.add(benchBack);
  for (const [lx, lz] of [[-3.5, 0.9], [-2.1, 0.9]]) {
    const leg = shadowed(box(0.06, 0.45, 0.06, steelMat)); leg.position.set(lx, 0.22, lz); stationGroup.add(leg);
  }
  const annTex = canvasTex(512, 320, (g) => {
    g.fillStyle = '#1a2230'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#f2d81c'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center';
    g.fillText('PLATFORM 2', 256, 90);
    g.fillStyle = '#ffffff'; g.font = 'bold 48px sans-serif';
    g.fillText('TRAIN 12:30', 256, 180);
    g.fillStyle = '#9fd4ff'; g.font = 'bold 36px sans-serif';
    g.fillText('ON TIME', 256, 250);
  });
  const annPole = shadowed(cyl(0.05, 0.05, 2.2, steelMat, 8)); annPole.position.set(-4.2, 1.1, -2.0); stationGroup.add(annPole);
  const ann = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), std({ map: annTex, roughness: 0.85 }));
  ann.position.set(-4.2, 2.5, -2.0); stationGroup.add(ann);
  if (grassModel) {
    for (const [gx, gz] of [[-5.5, 3.2], [5.6, 3.0], [-5.8, -2.2]]) {
      const gt = grassModel.clone(); gt.position.set(gx, 0, gz); gt.scale.setScalar(1.4); stationGroup.add(gt);
    }
  }

  // ================= AIRPORT (-32, neela-safed, indoor) =================
  airportGroup.position.x = -32;
  roomShell(airportGroup, marbleAirport, plasterAirport, tint(plasterT, 0xd8e8f8), true);
  const airportRoomLight = new THREE.PointLight(0xd8e8ff, 0.9, 11, 1.2);
  airportRoomLight.position.set(0, 2.6, 0.5); airportGroup.add(airportRoomLight);
  // sky panels behind the glass (the back wall is solid — the "window" needs its own sky)
  const skyPanelTex = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2f6ab0'); gr.addColorStop(0.6, '#7ab8e8'); gr.addColorStop(1, '#e8f4f8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(40, 40, 22, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(90, 70, 26, 11, 0, 0, 7); g.fill();
  });
  for (const wx of [-3, 0, 3]) {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), std({ map: skyPanelTex, roughness: 0.9 }));
    sky.position.set(wx, 1.7, -2.33); airportGroup.add(sky);
  }
  // glass windows on the back wall (blue sky shows through)
  for (const wx of [-3, 0, 3]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), glassMat);
    win.position.set(wx, 1.7, -2.32); airportGroup.add(win);
    const wfr = shadowed(box(2.35, 1.75, 0.04, std({ color: 0x2a4a6a, metalness: 0.5, roughness: 0.4 })));
    wfr.position.set(wx, 1.7, -2.36); airportGroup.add(wfr);
    const bar = shadowed(box(0.06, 1.6, 0.05, std({ color: 0x2a4a6a, metalness: 0.5, roughness: 0.4 })));
    bar.position.set(wx, 1.7, -2.30); airportGroup.add(bar);
  }
  // recessed ceiling lights (emissive panels) + point light
  for (const [lx, lz] of [[-2.5, -1], [0, -1], [2.5, -1], [-2.5, 1.5], [2.5, 1.5]]) {
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5),
      std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.4 }));
    lp.rotation.x = Math.PI / 2; lp.position.set(lx, 3.09, lz); airportGroup.add(lp);
  }
  airportLight = new THREE.PointLight(0xd8e8ff, 0.5, 9, 1.4);
  airportLight.position.set(0, 2.8, 0.5); airportGroup.add(airportLight);
  // check-in counter (white-blue) + bottle on it
  const apTopY = 1.0;
  const apTop = shadowed(box(4.0, 0.08, 0.9, marbleAirport)); apTop.position.set(0, apTopY, -1.0); airportGroup.add(apTop);
  const apFront = shadowed(box(4.0, 0.95, 0.08, marbleAirport)); apFront.position.set(0, 0.5, -0.58); airportGroup.add(apFront);
  const apStripe = shadowed(box(4.05, 0.12, 0.09, std({ color: 0xe8c832, roughness: 0.6 }))); apStripe.position.set(0, 0.85, -0.57); airportGroup.add(apStripe);
  bottleOnAirportCounter = bottleMesh(1); bottleOnAirportCounter.position.set(-0.8, apTopY + 0.05, -1.1); airportGroup.add(bottleOnAirportCounter);
  cashPileAirport = cashStackMesh(4); cashPileAirport.position.set(0.9, apTopY + 0.05, -0.9); cashPileAirport.visible = false; airportGroup.add(cashPileAirport);
  // ₹200 board ABOVE the windows (the back wall is all windows — no board spot below them)
  price200Board = wallBoard(airportGroup, 1.5, 0.94, ['₹200', 'AIRPORT'], null, -1.8, 2.7, -2.30);
  // departure board (dark, flight rows)
  const depTex = canvasTex(512, 320, (g) => {
    g.fillStyle = '#101418'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#f2d81c'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
    g.fillText('DEPARTURES', 256, 56);
    g.fillStyle = '#9fd4ff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'left';
    g.fillText('DELHI    10:30', 40, 130); g.fillText('MUMBAI  11:15', 40, 190); g.fillText('JAIPUR   12:05', 40, 250);
    g.fillStyle = '#4ae08a'; g.textAlign = 'right';
    g.fillText('ON TIME', 472, 130); g.fillText('ON TIME', 472, 190); g.fillText('BOARDING', 472, 250);
  });
  const dep = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), std({ map: depTex, roughness: 0.85 }));
  dep.position.set(2.8, 1.95, -2.25); airportGroup.add(dep);
  // queue barrier (poles + blue belt) + plant
  for (const qx of [-3.2, -1.6]) {
    const pole = shadowed(cyl(0.04, 0.06, 0.95, steelMat, 10)); pole.position.set(qx, 0.48, 1.6); airportGroup.add(pole);
  }
  const belt = shadowed(box(1.6, 0.08, 0.03, std({ color: 0x2a4a8a, roughness: 0.7 }))); belt.position.set(-2.4, 0.9, 1.6); airportGroup.add(belt);
  const pot = shadowed(cyl(0.22, 0.16, 0.35, std({ color: 0xa8542f, roughness: 0.9 }), 12)); pot.position.set(3.9, 0.18, 1.2); airportGroup.add(pot);
  const foliage = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), std({ color: 0x3a7a2a, roughness: 1 })));
  foliage.scale.set(1, 1.3, 1); foliage.position.set(3.9, 0.75, 1.2); airportGroup.add(foliage);

  // ================= HOTEL (+64, sunehra, indoor) =================
  hotelGroup.position.x = 64;
  roomShell(hotelGroup, marbleHotel, plasterHotel, tint(plasterT, 0xe8c890), true);
  // reception desk (wood + brass trim) + bell + bottle
  const htTopY = 1.05;
  const htTop = shadowed(box(4.5, 0.08, 1.0, woodMat)); htTop.position.set(0, htTopY, -1.0); hotelGroup.add(htTop);
  const htFront = shadowed(box(4.5, 1.0, 0.08, woodMat)); htFront.position.set(0, 0.52, -0.52); hotelGroup.add(htFront);
  const htTrim = shadowed(box(4.55, 0.08, 0.1, brassMat)); htTrim.position.set(0, 1.0, -0.5); hotelGroup.add(htTrim);
  const bell = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), brassMat));
  bell.position.set(0.9, htTopY + 0.05, -0.9); hotelGroup.add(bell);
  const bellBase = shadowed(cyl(0.1, 0.11, 0.02, std({ color: 0x2a2a2e, roughness: 0.6 }), 12)); bellBase.position.set(0.9, htTopY + 0.06, -0.9); hotelGroup.add(bellBase);
  bottleOnHotelDesk = bottleMesh(1); bottleOnHotelDesk.position.set(-0.9, htTopY + 0.05, -1.1); hotelGroup.add(bottleOnHotelDesk);
  cashPileHotel = cashStackMesh(6); cashPileHotel.position.set(0.2, htTopY + 0.05, -0.85); cashPileHotel.visible = false; hotelGroup.add(cashPileHotel);
  price500Board = wallBoard(hotelGroup, 1.7, 1.0, ['₹500', 'HOTEL'], null, 0, 1.95, -2.34);
  // CHANDELIER — cord from the ceiling, brass ring + glowing bulbs
  const chCord = shadowed(cyl(0.015, 0.015, 0.8, std({ color: 0x2a2a2e, roughness: 0.9 }), 6));
  chCord.position.set(0, 2.95, 0.6); hotelGroup.add(chCord);
  const chRing = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 24), brassMat));
  chRing.rotation.x = Math.PI / 2; chRing.position.set(0, 2.55, 0.6); hotelGroup.add(chRing);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const cb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8),
      std({ color: 0xffe0a0, emissive: 0xffc85a, emissiveIntensity: 0.9, roughness: 0.4 }));
    cb.position.set(Math.cos(a) * 0.42, 2.55, 0.6 + Math.sin(a) * 0.42); hotelGroup.add(cb);
  }
  chandelierLight = new THREE.PointLight(0xffc85a, 0.8, 8, 1.4);
  chandelierLight.position.set(0, 2.45, 0.6); hotelGroup.add(chandelierLight);
  // red-gold carpet runner + framed picture + plant
  const carpet = shadowed(box(1.8, 0.02, 4.5, std({ map: P.tex(P.weave(24, [0, 70, 40])), roughness: 1 })));
  carpet.position.set(0, 0.04, 1.6); hotelGroup.add(carpet);
  const picTex = canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#e8a040'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#a84a34'; g.beginPath(); g.arc(128, 200, 70, Math.PI, 0); g.fill();
    g.fillStyle = '#f2d81c'; g.beginPath(); g.arc(128, 120, 34, 0, Math.PI * 2); g.fill();
  });
  const picFrame = shadowed(box(0.78, 0.98, 0.05, brassMat)); picFrame.position.set(3.4, 1.9, -2.34); hotelGroup.add(picFrame);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.86), std({ map: picTex, roughness: 0.9 }));
  pic.position.set(3.4, 1.9, -2.31); hotelGroup.add(pic);
  const hpot = shadowed(cyl(0.22, 0.16, 0.35, brassMat, 12)); hpot.position.set(-3.9, 0.18, 1.2); hotelGroup.add(hpot);
  const hfol = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), std({ color: 0x2a6a3a, roughness: 1 })));
  hfol.scale.set(1, 1.3, 1); hfol.position.set(-3.9, 0.75, 1.2); hotelGroup.add(hfol);

  // ================= MANDIR (-64, kesariya-safed, outdoor courtyard) =================
  mandirGroup.position.x = -64;
  const mdFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stoneMandir);
  mdFloor.rotation.x = -Math.PI / 2; mdFloor.position.set(0, 0.02, 0.5); mdFloor.receiveShadow = true; mandirGroup.add(mdFloor);
  // low white side walls with saffron top trim (courtyard — sky open above)
  for (const sx of [-6, 6]) {
    const mw = shadowed(box(0.3, 1.2, 8, plasterMandir)); mw.position.set(sx, 0.6, 0.5); mandirGroup.add(mw);
    const trim = shadowed(box(0.34, 0.1, 8, std({ color: 0xe88a2a, roughness: 0.85 }))); trim.position.set(sx, 1.25, 0.5); mandirGroup.add(trim);
  }
  const mdBack = shadowed(box(12, 1.2, 0.3, plasterMandir)); mdBack.position.set(0, 0.6, -2.5); mandirGroup.add(mdBack);
  const mdTrim = shadowed(box(12, 0.1, 0.34, std({ color: 0xe88a2a, roughness: 0.85 }))); mdTrim.position.set(0, 1.25, -2.5); mandirGroup.add(mdTrim);
  // SHRINE — stone steps + plaster base + body + saffron dome + gold finial (primitives, textured)
  for (let i = 0; i < 3; i++) {
    const st = shadowed(box(2.6 - i * 0.4, 0.14, 1.4 - i * 0.2, stoneMandir));
    st.position.set(0, 0.07 + i * 0.14, -1.6 + i * 0.1); mandirGroup.add(st);
  }
  const shBase = shadowed(box(1.7, 0.7, 1.2, plasterMandir)); shBase.position.set(0, 0.75, -1.9); mandirGroup.add(shBase);
  const shBody = shadowed(box(1.3, 1.3, 1.0, std({ map: P.tex(P.plaster(8, 40)), color: 0xf0e0c8, roughness: 0.95 })));
  shBody.position.set(0, 1.75, -1.9); mandirGroup.add(shBody);
  const shDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.95), std({ color: 0x4a2a18, roughness: 0.8 }));
  shDoor.position.set(0, 1.55, -1.38); mandirGroup.add(shDoor);
  const shDoorFrame = shadowed(box(0.68, 1.08, 0.04, brassMat)); shDoorFrame.position.set(0, 1.55, -1.40); mandirGroup.add(shDoorFrame);
  const dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    std({ color: 0xe88a2a, roughness: 0.7 })));
  dome.position.set(0, 2.4, -1.9); mandirGroup.add(dome);
  const finial = shadowed(cyl(0.03, 0.05, 0.3, brassMat, 8)); finial.position.set(0, 3.15, -1.9); mandirGroup.add(finial);
  const finBall = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brassMat)); finBall.position.set(0, 3.32, -1.9); mandirGroup.add(finBall);
  // diyas on the steps (glowing)
  for (const [dx, dz] of [[-0.9, -1.1], [0.9, -1.1], [-0.6, -0.9], [0.6, -0.9]]) {
    const diya = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      std({ color: 0x8a4a2a, roughness: 0.8 })));
    diya.position.set(dx, 0.42, dz); mandirGroup.add(diya);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8),
      std({ color: 0xffc85a, emissive: 0xff8a2a, emissiveIntensity: 1.6, roughness: 0.4 }));
    flame.position.set(dx, 0.48, dz); mandirGroup.add(flame);
  }
  // saffron flags on poles
  for (const fx of [-3.8, 3.8]) {
    const pole = shadowed(cyl(0.04, 0.04, 2.6, woodMat, 8)); pole.position.set(fx, 1.3, -1.8); mandirGroup.add(pole);
    const flag = shadowed(box(0.7, 0.45, 0.02, weaveSaffron)); flag.position.set(fx + (fx > 0 ? 0.38 : -0.38), 2.35, -1.8); mandirGroup.add(flag);
  }
  // PYAAU — stone basin + brass tap + steel glass + water stream
  const basin = shadowed(box(0.9, 0.5, 0.6, stoneMandir)); basin.position.set(2.4, 0.25, -0.6); mandirGroup.add(basin);
  const basinTop = shadowed(box(0.95, 0.06, 0.65, std({ color: 0x8a8f96, roughness: 0.5, metalness: 0.3 })));
  basinTop.position.set(2.4, 0.52, -0.6); mandirGroup.add(basinTop);
  tapGroup = new THREE.Group(); mandirGroup.add(tapGroup);
  const tapPipe = shadowed(cyl(0.035, 0.035, 0.5, brassMat, 10)); tapPipe.rotation.z = Math.PI / 2; tapPipe.position.set(2.4, 1.15, -0.6); tapGroup.add(tapPipe);
  const tapSpout = shadowed(cyl(0.025, 0.025, 0.2, brassMat, 8)); tapSpout.position.set(2.62, 1.05, -0.6); tapGroup.add(tapSpout);
  const tapPost = shadowed(cyl(0.04, 0.04, 1.2, brassMat, 8)); tapPost.position.set(2.15, 0.6, -0.6); tapGroup.add(tapPost);
  const steelGlass = shadowed(cyl(0.06, 0.05, 0.12, steelMat, 12)); steelGlass.position.set(2.62, 0.61, -0.6); mandirGroup.add(steelGlass);
  // second bottle standing on the basin (s16a/s16b: muft wali vs ₹500 wali, side by side)
  bottleOnBasin = bottleMesh(1); bottleOnBasin.position.set(2.15, 0.55, -0.6); bottleOnBasin.visible = false; mandirGroup.add(bottleOnBasin);
  waterStream = shadowed(cyl(0.02, 0.02, 0.28, std({ color: 0x9fd4ff, transparent: true, opacity: 0.95, roughness: 0.1 }), 8));
  waterStream.position.set(2.62, 0.81, -0.6); waterStream.visible = false; mandirGroup.add(waterStream);
  // ₹0 board on a stand near the pyaau
  const standPole = shadowed(cyl(0.04, 0.04, 1.1, steelMat, 8)); standPole.position.set(2.4, 0.55, -1.5); mandirGroup.add(standPole);
  price0Board = wallBoard(mandirGroup, 1.4, 0.85, ['₹0', 'MUFT'], null, 2.4, 1.45, -1.5);
  // tree + grass tufts + rock (outdoor life)
  const trunk = shadowed(cyl(0.09, 0.12, 1.4, std({ color: 0x6a4a28, roughness: 1 }), 8)); trunk.position.set(-4.6, 0.7, -1.4); mandirGroup.add(trunk);
  for (const [fx, fy, fz, fs] of [[-4.6, 1.7, -1.4, 0.9], [-4.2, 1.4, -1.2, 0.6], [-5.0, 1.4, -1.6, 0.6]]) {
    const fol = shadowed(new THREE.Mesh(new THREE.SphereGeometry(fs, 12, 10), std({ color: 0x3a7a2a, roughness: 1 })));
    fol.position.set(fx, fy, fz); mandirGroup.add(fol);
  }
  if (grassModel) {
    for (const [gx, gz] of [[-5.4, 2.8], [5.5, 2.6], [-3.0, 3.2], [4.8, -2.2]]) {
      const gt = grassModel.clone(); gt.position.set(gx, 0, gz); gt.scale.setScalar(1.3); mandirGroup.add(gt);
    }
  }
  if (rockModel) {
    const rk = rockModel.clone(); rk.position.set(5.2, 0, 1.8); rk.scale.setScalar(1.1); mandirGroup.add(rk);
  }

  // ---------- HAND PROPS (held in the hero's hands, placed per-frame) ----------
  handPropGroups.bottle = bottleMesh(1); handPropGroups.bottle.userData.tiltX = 0.15;
  handPropGroups.cashStack = cashStackMesh(4);
  handPropGroups.cashSingle = cashStackMesh(1);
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
  const key = `${seed}|${expr}|${R}|${L}|${blink}|${q(idl.bob, 2)}|${tiltBody}|${q(step, 2)}|${liftQ}|${mouth || ''}`;
  card.draw(key, (p) => {
    T.romanFront(p, outfit, {
      seed, expr, R, L, blink, bob: q(idl.bob, 2), tilt: tiltBody,
      headTilt: tiltHead, wv: f * 0.18, step, lift: lift === null ? 0 : lift, mouth,
    });
  });
  card.place(x, y, z, camPos, s);
}
// HERO — "tum": teal shirt, no apron, no name. Cast: one face per place.
const HERO_OUTFIT = { tunic: '#2a7a6a', shirt: '#f2f0e8', skin: '#c98d5f', hair: '#1e1a20', hairStyle: 'side' };
const SHOPKEEPER = { tunic: '#3a6a2a', shirt: '#fef3c7', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#2a201a' };
const STALLMAN = { tunic: '#8a7a3a', shirt: '#f2e2c8', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', cap: '#4f3a26' };
const AIRPORT_STAFF = { tunic: '#2a4a8a', shirt: '#e8eef4', skin: '#c99067', hair: '#241a14', hairStyle: 'side', cap: '#1a2a4a' };
const RECEPTIONIST = { tunic: '#7a3a3a', shirt: '#f2e2c8', skin: '#f5c9a0', hair: '#14100c', hairStyle: 'thick' };
const PRIEST = { tunic: '#e88a2a', shirt: '#fff8e8', skin: '#9a6a42', hair: '#e8e0cc', hairStyle: 'thick' };
const heroCard = new Card(), shopkeeperCard = new Card(), stallmanCard = new Card();
const airportCard = new Card(), receptionistCard = new Card(), priestCard = new Card();
const ALL_CARDS = [heroCard, shopkeeperCard, stallmanCard, airportCard, receptionistCard, priestCard];
const CARDS = { hero: heroCard, shopkeeper: shopkeeperCard, stallman: stallmanCard, airport: airportCard, receptionist: receptionistCard, priest: priestCard };
const OUTFITS = { hero: HERO_OUTFIT, shopkeeper: SHOPKEEPER, stallman: STALLMAN, airport: AIRPORT_STAFF, receptionist: RECEPTIONIST, priest: PRIEST };
const SEEDS = { hero: 17, shopkeeper: 23, stallman: 29, airport: 31, receptionist: 37, priest: 41 };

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
  // boards — only in their own shots (number kabhi pehle reveal na ho)
  hookBoard.visible = BOARD_SHOTS.hook.includes(shot.id);
  price20Board.visible = BOARD_SHOTS.price20.includes(shot.id);
  price50Board.visible = BOARD_SHOTS.price50.includes(shot.id);
  price200Board.visible = BOARD_SHOTS.price200.includes(shot.id);
  price500Board.visible = BOARD_SHOTS.price500.includes(shot.id);
  price0Board.visible = BOARD_SHOTS.price0.includes(shot.id);
  ladderGroup.visible = PROP_SHOTS.ladder.includes(shot.id);
  // per-shot props
  bottleOnCounter.visible = PROP_SHOTS.bottleCounter.includes(shot.id);
  bottleOnStall.visible = PROP_SHOTS.bottleStall.includes(shot.id);
  bottleOnAirportCounter.visible = PROP_SHOTS.bottleAirport.includes(shot.id);
  bottleOnHotelDesk.visible = PROP_SHOTS.bottleHotel.includes(shot.id);
  bottleOnBasin.visible = PROP_SHOTS.bottleBasin.includes(shot.id);
  cashPileDukaan.visible = PROP_SHOTS.cashDukaan.includes(shot.id);
  cashPileStation.visible = PROP_SHOTS.cashStation.includes(shot.id);
  cashPileAirport.visible = PROP_SHOTS.cashAirport.includes(shot.id);
  cashPileHotel.visible = PROP_SHOTS.cashHotel.includes(shot.id);
  waterStream.visible = PROP_SHOTS.waterStream.includes(shot.id);
  // clock — slow tick
  if (clockHandMin) clockHandMin.rotation.z = -f * 0.002;
  if (clockHandHour) clockHandHour.rotation.z = -f * 0.002 / 12;
  // bulb flicker (subtle, warm in the evening)
  if (bulbLight) bulbLight.intensity = (ENVS[shot.env].bulb) * (1 + Math.sin(f * 0.08) * 0.08);
  // HERO — beat track: har frame position/lift/tilt/step badalta hai (FIX 1 Dec).
  const H = HERO[shot.id];
  let heroSt = null;
  if (H) {
    heroSt = heroState(shot.id, u);
    drawChar(heroCard, 17, HERO_OUTFIT, heroSt.expr, heroSt.R, heroSt.L, f, cp, heroSt.x, 0, heroSt.z, H.s, heroSt.step, heroSt.lift, heroSt.tilt, null);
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
    const HAND_POS = { reach: [0.60, 1.29], up: [0.31, 1.41], point: [0.50, 1.11], belly: [0.05, 0.79], hang: [0.22, 0.65], wave: [0.38, 1.35], lift: [0.30, 1.44], shield: [0.22, 0.68], hip: [0.31, 0.77], cross: [0.22, 0.92] };
    for (const { side, kind } of HP) {
      const g = handPropGroups[kind]; if (!g) continue;
      const pose = side === 'R' ? heroSt.R : heroSt.L;
      const [lat, ht0] = HAND_POS[pose] || HAND_POS.hang;
      // reach arm lift=1 par haath 0.28 upar jaata hai (painter: 0.62*HH) — prop saath chale.
      const ht = pose === 'reach' ? ht0 + 0.28 * heroSt.lift : ht0;
      const sgn = side === 'R' ? 1 : -1;
      const latOff = g.userData.latOff || 0;
      g.position.set(hx + right.x * (sgn * lat * hs + latOff) + fwd.x * 0.15, ht * hs + (g.userData.yOff || 0), hz + right.z * (sgn * lat * hs + latOff) + fwd.z * 0.15);
      g.rotation.set(g.userData.tiltX || 0, yaw, g.userData.tiltZ || 0);
      g.visible = true;
    }
  }
  // CAST — beat tracks (FIX 1 Dec).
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
