// "Kitaab Wala" — FULL video engine (18 lines, 64.19 s, 33 shots, 1925f @30fps).
// v2 REBUILD (2 Dec) — Gullak comparison: v1 rejected (same frontal angle
// 15/17 shots, faces 6-19%, hero only stood, book/cash floated at a stick-arm,
// 28-55% empty floor, process never live). v2: angle at EVERY cut, 1-3 s shots,
// big-face close-ups (50%+), hero WORKS every shot (page flip, weighing, cash
// counting, money changing hands), grip hands + two-handed chest hold,
// world full and closed, light day -> evening at the twist. Camera STATIC
// inside each shot — Gullak's camera does NOT glide.
// PURANA TARIKA (Mirror kit): card characters (toon.js), procedural props,
// LIT + TEXTURED materials everywhere (NO flat paper surface): every surface =
// MeshStandardMaterial with a real texture (JPG or paint.js canvas) +
// roughness/metalness + sun shadows. NO captions. NO boards with numbers —
// numbers ONLY as objects (price tag on the book, cash notes, the book itself).
// Sets: THELA (0, cream+green street stall) + GALI (+32, street) + DUKAAN (-32,
// indoor bookshop) + SCHOOL (+64, school gate) + GHAR (-64, house, evening).
// Colour: ONE main colour — warm old-paper cream + deep green. Bright daylight.
// Camera STATIC per shot, angle variety (front/high/low/left/right).
// Lip-sync: mouth from the voice envelope on dialogue shots only (SPEAK).
// Contract: window.ready, window.renderFrame(f), window.assetReport.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as T from './toon.js';
import { idle, blinkAt, q, clamp, lerp } from './motion.js';
import * as P from './paint.js';
import * as Story from './story.js';
import { ENV } from './envelope.js';
const { TOTAL, shotAt, camFor, HERO, CAST, PROP_SHOTS, HAND_PROPS, SPEAK, heroState, castState } = Story;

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

// ---------- LIP-SYNC: mouth from the voice envelope ----------
const envMouth = (f) => {
  const e = ENV[Math.min(f, ENV.length - 1)] || 0;
  if (e <= 0.035) return null;
  return e > 0.5 ? 'O' : 'o';
};

// ---------- LIGHTS — bright daylight sun + sky ----------
const sun = new THREE.DirectionalLight(0xffe8b8, 1.7);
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

// ---------- SKY — day + evening gradients + clouds + hills ----------
function skyTex(stops) {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
const SKIES = {
  day: skyTex([[0, '#2f6ab0'], [0.5, '#7ab8e8'], [1, '#e8f4f8']]),
  evening: skyTex([[0, '#a84a34'], [0.55, '#e88a4a'], [1, '#ffe0b0']]),
};
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(130, 32, 16),
  new THREE.MeshBasicMaterial({ map: SKIES.day, side: THREE.BackSide, fog: false }));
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
const hillMat = std({ color: 0x4a5a42, roughness: 1 });
for (const [x, z, s] of [[-38, -52, 30], [-12, -56, 36], [14, -54, 34], [40, -50, 28], [0, -64, 42]]) {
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
for (const p of [[-38, 11, -20], [-6, 12.5, -22], [26, 10.5, -18], [36, 12, -24], [-20, 9.5, -15], [12, 13, -26]]) birdAt(...p);

// ---------- ENV: light = time ----------
const SET_CENTER = { thela: [0, 0, 0], gali: [32, 0, 0], dukaan: [-32, 0, 0], school: [64, 0, 0], ghar: [-64, 0, 0] };
const ENVS = {
  day: { fog: [0xd8e8f0, 18, 95], hemi: [0xffffff, 0x9a8a7a, 1.15], sun: [0xfff2e0, 1.9, 5, 16, 4], exp: 1.12, sunDisc: [6, 16, -60, 0xffffff, 0.9], bulb: 0.4 },
  evening: { fog: [0xe8c098, 16, 85], hemi: [0xffe0b8, 0x8a6a4a, 0.85], sun: [0xff8a3d, 2.2, -12, 5, 6], exp: 1.12, sunDisc: [-16, 7, -60, 0xffb060, 1.2], bulb: 4.2 },
};
let bulbLight, dukaanLight, gharLight;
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
  if (bulbLight) bulbLight.intensity = E.bulb;
  if (dukaanLight) dukaanLight.intensity = 1.4;
  if (gharLight) gharLight.intensity = 1.2 + E.bulb * 0.4;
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
const thelaGroup = new THREE.Group(); scene.add(thelaGroup);
const galiGroup = new THREE.Group(); scene.add(galiGroup);
const dukaanGroup = new THREE.Group(); scene.add(dukaanGroup);
const schoolGroup = new THREE.Group(); scene.add(schoolGroup);
const gharGroup = new THREE.Group(); scene.add(gharGroup);
const SET_GROUPS = { thela: thelaGroup, gali: galiGroup, dukaan: dukaanGroup, school: schoolGroup, ghar: gharGroup };
let tagBooksGroup, cashPileDukaan, bookPileGali, scaleThela, thelaHandles = [];
let clockHandMin, clockHandHour;
let handPropGroups = {};
// v2 live-process refs: weighing beam + pan book, cash counting, tally, refund note.
let scaleBeamGroup, scaleBookMesh, countNotesGroup, tallyBoardGroup, passingNoteMesh;

// ---------- TEXT / TAG HELPERS (numbers only as small tags on objects) ----------
function labelTex(text, bg = '#f2e2c8', fg = '#241726') {
  return canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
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

// ---------- BOOKS — the hero object (cover + pages + tag) ----------
// coverTex: worn cloth cover; torn = a cream torn corner on the top cover.
function coverTex(base, torn) {
  return canvasTex(128, 160, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 5; i++) g.fillRect(0, 20 + i * 28, w, 4);
    g.strokeStyle = 'rgba(36,23,38,0.5)'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);
    if (torn) {
      g.fillStyle = '#f2e8d0';
      g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 52, 0); g.lineTo(w, 58); g.closePath(); g.fill();
      g.strokeStyle = '#241726'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(w - 52, 0); g.lineTo(w - 30, 26); g.lineTo(w, 58); g.stroke();
    }
  });
}
const BOOK_COVERS = ['#7a3a2a', '#2a5a3a', '#2a4a8a', '#8a6a2a', '#6a3a6a', '#3a6a6a', '#a8542f'];
function bookMesh(scale = 1, cover = '#7a3a2a', tag = null, torn = false, tagFlip = false) {
  const grp = new THREE.Group();
  const pages = shadowed(box(0.30, 0.05, 0.22, std({ color: 0xf2e8d0, roughness: 0.9 })));
  pages.position.y = 0.025; grp.add(pages);
  const covT = shadowed(box(0.32, 0.012, 0.24, std({ map: coverTex(cover, torn), roughness: 0.85 })));
  covT.position.y = 0.056; grp.add(covT);
  const covB = shadowed(box(0.32, 0.012, 0.24, std({ color: cover, roughness: 0.85 })));
  covB.position.y = -0.006; grp.add(covB);
  const spine = shadowed(box(0.02, 0.06, 0.24, std({ color: cover, roughness: 0.85 })));
  spine.position.set(-0.15, 0.025, 0); grp.add(spine);
  if (tag) {
    const tm = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.09),
      std({ map: labelTex(tag), roughness: 0.9, side: THREE.DoubleSide }));
    if (tagFlip) {
      // v2 fix (round 3): haath me jhuki kitaab par FLAT tag 180° ulta padhta
      // tha (rotation/canvas flips kaam nahi aaye) — isliye tag ko VERTICAL
      // khada kiya (standing price card jaisa, jo hamesha seedha padhta hai).
      tm.rotation.x = 0; tm.position.set(0.04, 0.10, -0.08);
    } else {
      tm.rotation.x = -Math.PI / 2; tm.position.set(0.04, 0.068, 0);
    }
    grp.add(tm);
  }
  grp.scale.setScalar(scale);
  return grp;
}
// open book (two page slabs, V-shaped) — for the examining/flipping shots.
// v2: pages have TEXT LINES (never blank white — v1 defect) and the page
// geometry is translated so its inner edge sits at the SPINE (x=0) — the
// right page rotates around the spine in s06b (visible page-flip).
function pageTex() {
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#f2e8d0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,45,30,0.55)'; g.lineWidth = 3;
    for (let i = 0; i < 9; i++) { const y = 22 + i * 15; g.beginPath(); g.moveTo(18, y); g.lineTo(238 - (i % 3) * 22, y); g.stroke(); }
    g.strokeStyle = 'rgba(160,40,40,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(12, 10); g.lineTo(12, h - 10); g.stroke();
  });
}
function bookOpenMesh(scale = 1) {
  const grp = new THREE.Group();
  const cov = shadowed(box(0.62, 0.012, 0.24, std({ color: '#7a3a2a', roughness: 0.85 })));
  cov.position.y = -0.006; grp.add(cov);
  const pgMat = std({ map: pageTex(), roughness: 0.9 });
  const geoR = new THREE.BoxGeometry(0.29, 0.012, 0.22); geoR.translate(0.145, 0, 0);
  const geoL = new THREE.BoxGeometry(0.29, 0.012, 0.22); geoL.translate(-0.145, 0, 0);
  const pgR = shadowed(new THREE.Mesh(geoR, pgMat)); pgR.position.set(0, 0.02, 0); pgR.rotation.z = -0.28; grp.add(pgR);
  const pgL = shadowed(new THREE.Mesh(geoL, pgMat)); pgL.position.set(0, 0.02, 0); pgL.rotation.z = 0.28; grp.add(pgL);
  grp.userData.pageR = pgR; grp.userData.pageL = pgL;
  grp.scale.setScalar(scale);
  return grp;
}
// a stack of old books (for the thela, shelves, door piles)
function bookPile(parent, x, y, z, n, covers) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  for (let i = 0; i < n; i++) {
    const b = bookMesh(1, covers[i % covers.length], null, i === 1);
    b.position.set((i % 2 ? 0.02 : -0.02), i * 0.065, (i % 3 ? 0.01 : -0.01));
    b.rotation.y = (i % 2 ? 0.12 : -0.1) + i * 0.05;
    g.add(b);
  }
  return g;
}
// upright books on a shelf (spines out, packed across the whole span —
// each book's width is set from the span so the shelf reads FULL, not one cluster).
function shelfBooks(parent, x, y, z, n, w) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  for (let i = 0; i < n; i++) {
    const bw = w / n - 0.008, bh = 0.26 + (i % 4) * 0.03;
    const b = shadowed(box(bw, bh, 0.2, std({ color: BOOK_COVERS[i % BOOK_COVERS.length], roughness: 0.85 })));
    b.position.set(-w / 2 + (i + 0.5) * (w / n), bh / 2, 0);
    b.rotation.z = (i % 5 === 4) ? 0.14 : 0;
    g.add(b);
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
  const plasterMat = plasterT ? std({ map: plasterT, roughness: 0.95 }) : fallbackMat(0xcbb49a);
  const woodMat = woodT ? std({ map: woodT, roughness: 0.8 }) : fallbackMat(0x8a6a3a);
  const stoneMat = stoneT ? std({ map: stoneT, roughness: 0.9 }) : fallbackMat(0xcbb894);
  const dirtMat = dirtT ? std({ map: dirtT, roughness: 1 }) : fallbackMat(0x9a7a52);
  const tint = (tex, hex) => tex ? std({ map: tex, color: hex, roughness: 0.95 }) : fallbackMat(hex);
  // ONE main colour per place (v2 — v1 me har jagah ek hi cream+green tha):
  // thela cream+green, gali cream+terracotta, dukaan cream+deep green,
  // school cream+blue, ghar warm cream+orange evening.
  const plasterCream = tint(plasterT, 0xf0e0c0);
  const plasterGreen = tint(plasterT, 0x8aa878);
  const stoneCream = tint(stoneT, 0xd8c8a8);
  const stoneLane = tint(stoneT, 0xc8b890);
  const stoneGali = tint(stoneT, 0xa89878);   // gali floor — darker packed stone
  const stoneSchool = tint(stoneT, 0xc88a6a); // school ground — terracotta-tinted
  const terracottaMat = std({ color: 0xa8542f, roughness: 0.85 });
  const terracottaDark = std({ color: 0x7a3a22, roughness: 0.9 });
  const blueMat = std({ color: 0x2a4a8a, roughness: 0.85 });
  const blueDark = std({ color: 0x1e3a6a, roughness: 0.9 });
  const greenMat = std({ color: 0x2a5a3a, roughness: 0.85 });
  const greenDark = std({ color: 0x1e4a30, roughness: 0.9 });
  const creamMat = std({ color: 0xf2e2c8, roughness: 0.95 });
  const beamTex = P.tex(P.beam(2));
  const beamMat = std({ map: beamTex, roughness: 0.85 });
  const brassMat = std({ color: 0xc8a038, metalness: 0.8, roughness: 0.3 });
  const steelMat = std({ color: 0xb8bcc2, metalness: 0.85, roughness: 0.25 });
  const clayMat = std({ color: 0xa8542f, roughness: 0.95 });
  const weaveGreen = std({ map: P.tex(P.weave(21, [140, 35, 32])), roughness: 0.95 });
  const marbleTex = P.tex(P.marble(10));
  const marbleCream = std({ map: marbleTex, color: 0xe8dcc0, roughness: 0.35 });

  // ground — real dirt, big enough for all 5 sets
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 120), dirtMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -12); ground.receiveShadow = true; scene.add(ground);
  const grassModel = await loadModel('grass', 'assets/models/grass-tuft.glb');
  const rockModel = await loadModel('rockSmall', 'assets/models/rock-small.glb');

  // room shell helper: floor + back wall + side walls + FULL ceiling (indoor).
  // v2: walls 3.35 tall (ceiling bottom 3.28) — v1 me deewaar 3.1 thi, chhat
  // ke neeche aasmaan ki slit dikhti thi (dukaan defect).
  function roomShell(g, floorMat, wallMat, ceilMat, withCeiling) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), floorMat);
    fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.02, 0.5); fl.receiveShadow = true; g.add(fl);
    const bw = shadowed(box(10, 3.35, 0.3, wallMat)); bw.position.set(0, 1.675, -2.5); g.add(bw);
    for (const sx of [-5, 5]) {
      const sw = shadowed(box(0.3, 3.35, 7, wallMat)); sw.position.set(sx, 1.675, 0.5); g.add(sw);
    }
    if (withCeiling) {
      const ce = shadowed(box(10.6, 0.14, 7.6, ceilMat)); ce.position.set(0, 3.35, 0.5); g.add(ce);
      for (const bz of [-1.5, 1.5]) {
        const bm = shadowed(box(10.4, 0.12, 0.3, beamMat)); bm.position.set(0, 3.25, bz); g.add(bm);
      }
    }
  }
  function wallClock(g, x, y, z, r = 0.28) {
    const cg = new THREE.Group(); cg.position.set(x, y, z); cg.scale.setScalar(r / 0.28); g.add(cg);
    const face = canvasTex(128, 128, (c) => {
      c.fillStyle = '#f5efdc'; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#241726'; c.lineWidth = 5; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#241726';
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.arc(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50, 4, 0, Math.PI * 2); c.fill(); }
    });
    const cl = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), std({ map: face, roughness: 0.8 }));
    cl.position.set(0, 0, 0); cg.add(cl);
    clockHandHour = box(0.02, 0.14, 0.01, std({ color: 0x241726, roughness: 0.8 }));
    clockHandHour.geometry.translate(0, 0.06, 0); clockHandHour.position.set(0, 0, 0.02); cg.add(clockHandHour);
    clockHandMin = box(0.015, 0.2, 0.01, std({ color: 0x241726, roughness: 0.8 }));
    clockHandMin.geometry.translate(0, 0.09, 0); clockHandMin.position.set(0, 0, 0.03); cg.add(clockHandMin);
  }
  function hangBulb(g, x, y, z) {
    const cord = shadowed(cyl(0.012, 0.012, 0.86, std({ color: 0x2a2a2e, roughness: 0.9 }), 6));
    cord.position.set(x, y + 0.5, z); g.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
      std({ color: 0xffe0a0, emissive: 0xffc85a, emissiveIntensity: 0.8, roughness: 0.4 }));
    bulb.position.set(x, y, z); g.add(bulb);
    const li = new THREE.PointLight(0xffc85a, 0.6, 6, 1.4);
    li.position.set(x, y - 0.06, z); g.add(li);
    return li;
  }

  // ================= THELA (0, street stall, outdoor) =================
  thelaGroup.position.x = 0;
  const thFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stoneLane);
  thFloor.rotation.x = -Math.PI / 2; thFloor.position.set(0, 0.02, 0.5); thFloor.receiveShadow = true; thelaGroup.add(thFloor);
  // houses behind the thela (cream walls, green doors/windows) — street is closed, not empty
  for (const [hx, door] of [[-4.2, true], [4.2, false]]) {
    const hw = shadowed(box(3.4, 3.5, 0.3, plasterCream)); hw.position.set(hx, 1.75, -2.6); thelaGroup.add(hw);
    const trim = shadowed(box(3.5, 0.12, 0.34, greenMat)); trim.position.set(hx, 3.5, -2.6); thelaGroup.add(trim);
    const win = shadowed(box(0.9, 0.9, 0.06, std({ color: 0x2a4a6a, roughness: 0.4, metalness: 0.3 })));
    win.position.set(hx + (door ? 0.9 : -0.9), 1.9, -2.44); thelaGroup.add(win);
    if (door) {
      const dr = shadowed(box(0.9, 1.9, 0.06, greenDark)); dr.position.set(hx - 0.9, 0.95, -2.44); thelaGroup.add(dr);
    }
  }
  // back wall behind the thela (cream house front, green door + window) — fills the
  // background of every thela shot; without it the frame is empty dirt + hills.
  // FIX 2 Dec: raised 2.2 -> 3.3 (sky was ~30% of the s05 frame; now ~12%).
  const thBack = shadowed(box(6.5, 3.3, 0.25, plasterCream)); thBack.position.set(0, 1.65, -2.75); thelaGroup.add(thBack);
  const thTrim = shadowed(box(6.6, 0.12, 0.28, greenMat)); thTrim.position.set(0, 3.34, -2.75); thelaGroup.add(thTrim);
  const thDoor = shadowed(box(0.95, 1.9, 0.06, greenDark)); thDoor.position.set(1.7, 0.95, -2.6); thelaGroup.add(thDoor);
  const thWin = shadowed(box(0.95, 0.95, 0.06, std({ color: 0x2a4a6a, roughness: 0.4, metalness: 0.3 })));
  thWin.position.set(-1.7, 1.6, -2.6); thelaGroup.add(thWin);
  const thWinBar = shadowed(box(0.05, 0.95, 0.07, woodMat)); thWinBar.position.set(-1.7, 1.6, -2.58); thelaGroup.add(thWinBar);
  // FIX 2 Dec: wall shelf with old books behind the hero's head/shoulders —
  // the bare cream wall in the thela close-ups; same shelfBooks as the dukaan.
  const thShelf = shadowed(box(2.4, 0.05, 0.35, woodMat)); thShelf.position.set(0, 1.5, -2.5); thelaGroup.add(thShelf);
  shelfBooks(thelaGroup, 0, 1.53, -2.5, 16, 2.2);
  const cartY = 0.78;
  const bed = shadowed(box(2.4, 0.09, 1.3, woodMat)); bed.position.set(0, cartY, -0.9); thelaGroup.add(bed);
  const bedSide = shadowed(box(2.4, 0.22, 0.06, woodMat)); bedSide.position.set(0, cartY + 0.12, -0.28); thelaGroup.add(bedSide);
  for (const sx of [-1.05, 1.05]) {
    const wheel = shadowed(cyl(0.42, 0.42, 0.08, std({ color: 0x3a2a1a, roughness: 0.9 }), 18));
    wheel.rotation.z = Math.PI / 2; wheel.position.set(sx, 0.42, -0.9); thelaGroup.add(wheel);
    const hub = shadowed(cyl(0.1, 0.1, 0.1, brassMat, 10)); hub.rotation.z = Math.PI / 2; hub.position.set(sx, 0.42, -0.9); thelaGroup.add(hub);
    const leg = shadowed(box(0.07, 0.78, 0.07, woodMat)); leg.position.set(sx * 0.9, 0.39, -0.35); thelaGroup.add(leg);
    const handle = shadowed(cyl(0.04, 0.04, 0.9, woodMat, 8));
    handle.rotation.x = Math.PI / 2 - 0.6; handle.position.set(sx * 0.72, 0.5, 0.3); thelaGroup.add(handle);
    thelaHandles.push(handle); // FIX 2 Dec: hidden in s05 only (cut at the frame edge)
  }
  for (const px of [-1.1, 1.1]) {
    const pole = shadowed(cyl(0.035, 0.035, 2.1, woodMat, 8)); pole.position.set(px, cartY + 1.05, -1.4); thelaGroup.add(pole);
    const pole2 = shadowed(cyl(0.035, 0.035, 2.1, woodMat, 8)); pole2.position.set(px, cartY + 1.05, -0.4); thelaGroup.add(pole2);
  }
  // FIX 2 Dec: canopy raised 2.33 -> 2.85 (with the taller back wall, so the
  // sky band above the thela shrinks to ~14% of the s05 frame).
  const canopy = shadowed(box(2.6, 0.05, 1.6, weaveGreen)); canopy.position.set(0, cartY + 2.07, -0.9); canopy.rotation.x = 0.08; thelaGroup.add(canopy);
  // book piles ON the thela (the hero's stock — bases touch the bed)
  bookPile(thelaGroup, -0.7, cartY + 0.05, -0.9, 5, BOOK_COVERS);
  bookPile(thelaGroup, 0.1, cartY + 0.05, -1.1, 4, BOOK_COVERS);
  bookPile(thelaGroup, 0.75, cartY + 0.05, -0.8, 6, BOOK_COVERS);
  // a few loose books flat on the bed + one torn-cover book on top
  const loose = bookMesh(1, '#2a5a3a', null, true); loose.position.set(0.35, cartY + 0.06, -0.55); loose.rotation.y = 0.4; thelaGroup.add(loose);
  // tarazu (weighing scale) — only in s03 (raddi past)
  scaleThela = new THREE.Group(); thelaGroup.add(scaleThela); scaleThela.visible = false;
  // v2 fix (round 2): pole zameen tak (pehle 0.78 m upar hawa me tair raha
  // tha) + neeche base disc — tarazu ab zameen par khada hai.
  const scPole = shadowed(cyl(0.03, 0.03, 1.7, steelMat, 8)); scPole.position.set(-1.5, 0.85, -0.9); scaleThela.add(scPole);
  const scBase = shadowed(cyl(0.14, 0.16, 0.05, steelMat, 12)); scBase.position.set(-1.5, 0.025, -0.9); scaleThela.add(scBase);
  // v2: beam + pans in one pivot group at the pole top — the beam TIPS (rotates)
  // when the hero puts a book on the right pan (s03b, live process).
  scaleBeamGroup = new THREE.Group(); scaleBeamGroup.position.set(-1.5, cartY + 0.88, -0.9); scaleThela.add(scaleBeamGroup);
  const scBeam = shadowed(box(0.7, 0.03, 0.03, steelMat)); scaleBeamGroup.add(scBeam);
  for (const s of [-1, 1]) {
    const pan = shadowed(cyl(0.14, 0.1, 0.03, brassMat, 12)); pan.position.set(s * 0.3, -0.26, 0); scaleBeamGroup.add(pan);
    const str = shadowed(cyl(0.008, 0.008, 0.24, steelMat, 6)); str.position.set(s * 0.3, -0.13, 0); scaleBeamGroup.add(str);
  }
  scaleBookMesh = bookMesh(0.9, '#2a5a3a'); scaleBookMesh.position.set(0.3, -0.22, 0); scaleBookMesh.visible = false; scaleBeamGroup.add(scaleBookMesh);
  // v2: the passing note (s11a refund) — one note that flies from the hero's
  // hand to the kid's hand. Positioned per-frame in renderFrame.
  passingNoteMesh = cashNote(); passingNoteMesh.visible = false; thelaGroup.add(passingNoteMesh);
  // stool + sack + tree at the street corner
  const stool = shadowed(cyl(0.22, 0.22, 0.06, woodMat, 12)); stool.position.set(2.6, 0.45, 0.9); thelaGroup.add(stool);
  for (const [sx, sz, a] of [[2.45, 0.75, 0.2], [2.75, 0.75, -0.2], [2.6, 1.05, 0]]) {
    const leg = shadowed(cyl(0.03, 0.03, 0.45, woodMat, 8)); leg.position.set(sx, 0.22, sz); leg.rotation.z = a; thelaGroup.add(leg);
  }
  const sack = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), std({ map: P.tex(P.weave(23, [35, 40, 60])), roughness: 1 })));
  sack.scale.set(1.25, 0.42, 1.25); sack.position.set(-3.4, 0.13, 1.4); thelaGroup.add(sack);
  const trunk = shadowed(cyl(0.09, 0.12, 1.6, std({ color: 0x6a4a28, roughness: 1 }), 8)); trunk.position.set(-4.4, 0.8, -1.2); thelaGroup.add(trunk);
  for (const [fx, fy, fz, fs] of [[-4.4, 1.9, -1.2, 0.9], [-4.0, 1.6, -1.0, 0.6], [-4.8, 1.6, -1.4, 0.6]]) {
    const fol = shadowed(new THREE.Mesh(new THREE.SphereGeometry(fs, 12, 10), std({ color: 0x3a7a2a, roughness: 1 })));
    fol.position.set(fx, fy, fz); thelaGroup.add(fol);
  }
  if (grassModel) {
    for (const [gx, gz] of [[-5.4, 2.8], [5.5, 2.6], [-3.0, 3.2]]) {
      const gt = grassModel.clone(); gt.position.set(gx, 0, gz); gt.scale.setScalar(1.3); thelaGroup.add(gt);
    }
  }
  if (rockModel) { const rk = rockModel.clone(); rk.position.set(5.2, 0, 1.8); rk.scale.setScalar(1.1); thelaGroup.add(rk); }
  // v2: floor dressing — the thela floor is never empty (v1: 28-55% bare stone).
  const thMat = shadowed(box(1.6, 0.02, 1.1, std({ map: P.tex(P.weave(24, [140, 30, 32])), roughness: 1 })));
  thMat.position.set(0.6, 0.04, 2.2); thelaGroup.add(thMat);
  const thBasket = shadowed(cyl(0.28, 0.2, 0.4, std({ map: P.tex(P.weave(23, [35, 40, 60])), roughness: 1 }), 12));
  thBasket.position.set(-2.6, 0.2, 1.8); thelaGroup.add(thBasket);
  bookPile(thelaGroup, -2.6, 0.42, 1.8, 3, BOOK_COVERS); // books stacked in the basket

  // ================= GALI (+32, street between houses, outdoor) =================
  galiGroup.position.x = 32;
  const gaFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stoneGali);
  gaFloor.rotation.x = -Math.PI / 2; gaFloor.position.set(0, 0.02, 0.5); gaFloor.receiveShadow = true; galiGroup.add(gaFloor);
  for (const sx of [-5.2, 5.2]) {
    const hw = shadowed(box(0.3, 3.0, 8, plasterCream)); hw.position.set(sx, 1.5, 0.5); galiGroup.add(hw);
    const trim = shadowed(box(0.34, 0.12, 8, terracottaMat)); trim.position.set(sx, 3.0, 0.5); galiGroup.add(trim);
  }
  const gaBack = shadowed(box(10.4, 3.0, 0.3, plasterCream)); gaBack.position.set(0, 1.5, -2.6); galiGroup.add(gaBack);
  const gaTrim = shadowed(box(10.4, 0.12, 0.34, terracottaMat)); gaTrim.position.set(0, 3.0, -2.6); galiGroup.add(gaTrim);
  for (const [dx, dz] of [[-3.4, -2.44], [3.4, -2.44]]) {
    const dr = shadowed(box(0.95, 1.9, 0.06, terracottaDark)); dr.position.set(dx, 0.95, dz); galiGroup.add(dr);
    const wx = dx + (dx > 0 ? -1.6 : 1.6);
    // window: wood frame + cross bars, so it reads as a window, not a black hole.
    const wfr = shadowed(box(1.04, 1.04, 0.04, woodMat)); wfr.position.set(wx, 1.9, dz - 0.02); galiGroup.add(wfr);
    const wn = shadowed(box(0.9, 0.9, 0.06, std({ color: 0x4a6a8a, roughness: 0.35, metalness: 0.3 })));
    wn.position.set(wx, 1.9, dz); galiGroup.add(wn);
    const wbarV = shadowed(box(0.05, 0.9, 0.07, woodMat)); wbarV.position.set(wx, 1.9, dz + 0.02); galiGroup.add(wbarV);
    const wbarH = shadowed(box(0.9, 0.05, 0.07, woodMat)); wbarH.position.set(wx, 1.9, dz + 0.02); galiGroup.add(wbarH);
  }
  // book piles at the doors (only s13/s14 — har ghar ki kitaab)
  bookPileGali = new THREE.Group(); galiGroup.add(bookPileGali); bookPileGali.visible = false;
  bookPile(bookPileGali, -3.4, 0.02, -1.6, 4, BOOK_COVERS);
  bookPile(bookPileGali, 3.4, 0.02, -1.6, 5, BOOK_COVERS);
  bookPile(bookPileGali, 0.7, 0.02, -2.0, 3, BOOK_COVERS);
  // a handcart with books at the lane end + a dog? no — a bicycle leaning on the wall
  const bikeWheel = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 20), std({ color: 0x2a2a2e, roughness: 0.7 })));  bikeWheel.position.set(-4.9, 0.34, 1.6); bikeWheel.rotation.y = Math.PI / 2; galiGroup.add(bikeWheel);
  const bikeWheel2 = bikeWheel.clone(); bikeWheel2.position.set(-4.9, 0.34, 2.6); galiGroup.add(bikeWheel2);
  const bikeFrame = strut(new THREE.Vector3(-4.9, 0.34, 1.6), new THREE.Vector3(-4.9, 0.85, 2.1), 0.025, steelMat); galiGroup.add(bikeFrame);
  const bikeFrame2 = strut(new THREE.Vector3(-4.9, 0.34, 2.6), new THREE.Vector3(-4.9, 0.85, 2.1), 0.025, steelMat); galiGroup.add(bikeFrame2);
  if (grassModel) {
    for (const [gx, gz] of [[-4.8, 3.0], [4.9, 2.8]]) {
      const gt = grassModel.clone(); gt.position.set(gx, 0, gz); gt.scale.setScalar(1.3); galiGroup.add(gt);
    }
  }
  // v2: floor dressing — the lane floor is never empty.
  const gaMat = shadowed(box(1.6, 0.02, 1.1, std({ map: P.tex(P.weave(24, [140, 30, 32])), roughness: 1 })));
  gaMat.position.set(0, 0.04, 2.4); galiGroup.add(gaMat);
  const gaPot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), clayMat));
  gaPot.scale.set(1, 1.1, 1); gaPot.position.set(-4.6, 0.26, 2.6); galiGroup.add(gaPot);
  bookPile(galiGroup, 4.4, 0.02, 2.2, 3, BOOK_COVERS); // books left at a door

  // ================= DUKAAN (-32, indoor bookshop) =================
  dukaanGroup.position.x = -32;
  roomShell(dukaanGroup, stoneCream, plasterCream, tint(plasterT, 0xd8c8a0), true);
  dukaanLight = new THREE.PointLight(0xffe0b0, 1.4, 11, 1.2);
  dukaanLight.position.set(0, 2.5, 0.8); dukaanGroup.add(dukaanLight);
  // shelves full of old books on the back wall (3 rows) + one on the left wall
  for (const [sy, sx0] of [[1.15, -4.2], [1.85, -4.2], [2.55, -4.2]]) {
    const sh = shadowed(box(7.6, 0.05, 0.35, woodMat)); sh.position.set(0, sy, -2.28); dukaanGroup.add(sh);
    shelfBooks(dukaanGroup, 0, sy + 0.03, -2.28, 60, 4.4);
  }
  const shL = shadowed(box(0.35, 0.05, 3.4, woodMat)); shL.position.set(-4.8, 1.85, 0.5); dukaanGroup.add(shL);
  const leftShelfBooks = shelfBooks(dukaanGroup, -4.72, 1.88, 0.5, 40, 3.0);
  leftShelfBooks.rotation.y = Math.PI / 2;
  // counter (wood) + cash pile (s15) + tag books (s12)
  const counterTopY = 0.95;
  const cTop = shadowed(box(3.6, 0.08, 1.0, woodMat)); cTop.position.set(0, counterTopY, -0.9); dukaanGroup.add(cTop);
  const cFront = shadowed(box(3.6, 0.9, 0.08, woodMat)); cFront.position.set(0, 0.48, -0.42); dukaanGroup.add(cFront);
  for (const sx of [-1.76, 1.76]) {
    const cs = shadowed(box(0.08, 0.9, 1.0, woodMat)); cs.position.set(sx, 0.48, -0.9); dukaanGroup.add(cs);
  }
  cashPileDukaan = cashStackMesh(6); cashPileDukaan.position.set(1.1, counterTopY + 0.05, -0.8); cashPileDukaan.visible = false; dukaanGroup.add(cashPileDukaan);
  // two books on the counter with price tags — ₹170 (sarkari) and ₹400 (private) — s12 only
  // v2: books closer together (both fit a phone close-up) + BIG standing cards.
  tagBooksGroup = new THREE.Group(); dukaanGroup.add(tagBooksGroup); tagBooksGroup.visible = false;
  const tb1 = bookMesh(1.15, '#2a4a8a', '₹170'); tb1.position.set(-0.35, counterTopY + 0.06, -0.9); tb1.rotation.y = 0.15; tagBooksGroup.add(tb1);
  const tb2 = bookMesh(1.15, '#a8542f', '₹400'); tb2.position.set(0.35, counterTopY + 0.06, -0.9); tb2.rotation.y = -0.2; tagBooksGroup.add(tb2);
  // price cards standing on the counter behind each book (vertical = readable
  // from a front camera; a flat tag on a flat book is edge-on and invisible).
  for (const [cx, txt] of [[-0.35, '₹170'], [0.35, '₹400']]) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.19),
      std({ map: labelTex(txt), roughness: 0.9, side: THREE.DoubleSide }));
    card.position.set(cx, counterTopY + 0.16, -1.1); card.rotation.x = -0.12; tagBooksGroup.add(card);
    const stand = shadowed(box(0.2, 0.012, 0.05, woodMat)); stand.position.set(cx, counterTopY + 0.06, -1.1); tagBooksGroup.add(stand);
  }
  // v2: cash counting (s15a) — 10 notes that hop one by one from the left pile
  // to the right pile on the counter; and the tally board (s15b) ₹40,000.
  countNotesGroup = new THREE.Group(); dukaanGroup.add(countNotesGroup); countNotesGroup.visible = false;
  const countNotes = [];
  for (let i = 0; i < 10; i++) { const n = cashNote(); n.position.set(-0.35, counterTopY + 0.06 + i * 0.024, -0.7); countNotesGroup.add(n); countNotes.push(n); }
  countNotesGroup.userData.notes = countNotes; countNotesGroup.userData.topY = counterTopY;
  // v2: tally board hero ke LEFT (x -0.95) — pehle centre (x 0.2) par tha aur
  // hero ke chehre ke saamne aa kar use chhupa raha tha.
  tallyBoardGroup = new THREE.Group(); tallyBoardGroup.position.set(-0.95, counterTopY + 0.25, -1.05); tallyBoardGroup.rotation.x = -0.12; dukaanGroup.add(tallyBoardGroup); tallyBoardGroup.visible = false;
  const tb = shadowed(box(0.7, 0.45, 0.02, woodMat)); tallyBoardGroup.add(tb);
  const tbFace = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.37), std({ map: labelTex('₹40,000', '#f2e2c8', '#2a5a3a'), roughness: 0.9 }));
  tbFace.position.z = 0.012; tallyBoardGroup.add(tbFace);
  // a stack of books on the counter (always there)
  bookPile(dukaanGroup, -1.4, counterTopY + 0.05, -0.9, 4, BOOK_COVERS);
  // v2 fix (round 3): chhoti ghadi (r 0.19) shelf ke beech wale gap me
  // (y 1.65, x 0.5) — pehle x 0.9 par thi, isliye s12b me right kinare par
  // aadhi kati dikhti thi; ab poori frame ke andar hai.
  wallClock(dukaanGroup, 0.5, 1.65, -2.32, 0.19);
  bulbLight = hangBulb(dukaanGroup, -1.2, 2.42, -1.0);
  // v2: floor dressing — rug + crate with books, so the dukaan floor is full.
  const duRug = shadowed(box(2.4, 0.02, 1.5, std({ map: P.tex(P.weave(24, [60, 90, 50])), roughness: 1 })));
  duRug.position.set(0.5, 0.04, 2.0); dukaanGroup.add(duRug);
  const crate = shadowed(box(0.7, 0.5, 0.5, woodMat)); crate.position.set(3.6, 0.25, 2.0); dukaanGroup.add(crate);
  bookPile(dukaanGroup, 3.6, 0.52, 2.0, 3, BOOK_COVERS);
  const stool2 = shadowed(cyl(0.22, 0.22, 0.06, woodMat, 12)); stool2.position.set(2.8, 0.45, 0.8); dukaanGroup.add(stool2);
  for (const [sx, sz, a] of [[2.65, 0.65, 0.2], [2.95, 0.65, -0.2], [2.8, 0.95, 0]]) {
    const leg = shadowed(cyl(0.03, 0.03, 0.45, woodMat, 8)); leg.position.set(sx, 0.22, sz); leg.rotation.z = a; dukaanGroup.add(leg);
  }
  const sack2 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), std({ map: P.tex(P.weave(23, [35, 40, 60])), roughness: 1 })));
  sack2.scale.set(1.25, 0.42, 1.25); sack2.position.set(-3.4, 0.13, 1.4); dukaanGroup.add(sack2);
  // green cloth curtain on the door (right side wall)
  const curtain = shadowed(box(0.06, 2.2, 1.2, weaveGreen)); curtain.position.set(4.82, 1.35, 1.2); dukaanGroup.add(curtain);

  // ================= SCHOOL (+64, school gate, outdoor) =================
  schoolGroup.position.x = 64;
  const scFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), stoneSchool);
  scFloor.rotation.x = -Math.PI / 2; scFloor.position.set(0, 0.02, 0.5); scFloor.receiveShadow = true; schoolGroup.add(scFloor);
  // school wall (cream + blue top) — TWO segments with a real GATE GAP between
  // them (a solid wall hid the iron bars inside it); pillars frame the gap.
  for (const wx of [-3.6, 3.6]) {
    const seg = shadowed(box(4.8, 2.6, 0.3, plasterCream)); seg.position.set(wx, 1.3, -2.5); schoolGroup.add(seg);
  }
  const gateStep = shadowed(box(2.6, 0.08, 0.5, stoneCream)); gateStep.position.set(0, 0.04, -2.5); schoolGroup.add(gateStep);
  const scTrim = shadowed(box(12, 0.14, 0.34, blueMat)); scTrim.position.set(0, 2.66, -2.5); schoolGroup.add(scTrim);
  for (const gx of [-1.2, 1.2]) {
    const pillar = shadowed(box(0.4, 2.9, 0.4, tint(plasterT, 0x7a9ac8))); pillar.position.set(gx, 1.45, -2.5); schoolGroup.add(pillar);
    const cap = shadowed(box(0.5, 0.12, 0.5, blueDark)); cap.position.set(gx, 2.95, -2.5); schoolGroup.add(cap);
  }
  for (let i = 0; i < 7; i++) {
    const bar = shadowed(cyl(0.03, 0.03, 2.2, steelMat, 8)); bar.position.set(-0.9 + i * 0.3, 1.1, -2.5); schoolGroup.add(bar);
  }
  const gateTop = shadowed(box(2.4, 0.08, 0.06, steelMat)); gateTop.position.set(0, 2.2, -2.5); schoolGroup.add(gateTop);
  // tree + bench + school bags on the bench (kids' world)
  const trunk2 = shadowed(cyl(0.09, 0.12, 1.6, std({ color: 0x6a4a28, roughness: 1 }), 8)); trunk2.position.set(-4.4, 0.8, -1.2); schoolGroup.add(trunk2);
  for (const [fx, fy, fz, fs] of [[-4.4, 1.9, -1.2, 0.9], [-4.0, 1.6, -1.0, 0.6], [-4.8, 1.6, -1.4, 0.6]]) {
    const fol = shadowed(new THREE.Mesh(new THREE.SphereGeometry(fs, 12, 10), std({ color: 0x3a7a2a, roughness: 1 })));
    fol.position.set(fx, fy, fz); schoolGroup.add(fol);
  }
  for (const [by, bz] of [[0.45, 0.75], [0.45, 1.05]]) {
    const slat = shadowed(box(1.8, 0.05, 0.28, woodMat)); slat.position.set(3.2, by, bz); schoolGroup.add(slat);
  }
  const benchBack = shadowed(box(1.8, 0.5, 0.05, woodMat)); benchBack.position.set(3.2, 0.75, 0.55); benchBack.rotation.x = -0.15; schoolGroup.add(benchBack);
  for (const [lx, lz] of [[2.5, 0.9], [3.9, 0.9]]) {
    const leg = shadowed(box(0.06, 0.45, 0.06, steelMat)); leg.position.set(lx, 0.22, lz); schoolGroup.add(leg);
  }
  // two school bags (coloured boxes with a flap) on the bench
  for (const [bx, col] of [[2.8, '#c22f3d'], [3.6, '#2a4a8a']]) {
    const bag = shadowed(box(0.34, 0.42, 0.16, std({ color: col, roughness: 0.85 }))); bag.position.set(bx, 0.7, 0.9); schoolGroup.add(bag);
    const flap = shadowed(box(0.36, 0.14, 0.17, std({ color: col, roughness: 0.85 }))); flap.position.set(bx, 0.86, 0.9); schoolGroup.add(flap);
  }
  if (grassModel) {
    for (const [gx, gz] of [[-5.4, 2.8], [5.5, 2.6]]) {
      const gt = grassModel.clone(); gt.position.set(gx, 0, gz); gt.scale.setScalar(1.3); schoolGroup.add(gt);
    }
  }
  // v2: the school ground is a real playground, not an empty dirt field.
  for (let i = 0; i < 4; i++) {
    const sq = shadowed(box(0.5, 0.02, 0.5, i % 2 ? creamMat : std({ color: 0xc22f3d, roughness: 0.9 })));
    sq.position.set(-0.3 + (i % 2) * 0.55, 0.04, 0.9 + Math.floor(i / 2) * 0.55); schoolGroup.add(sq);
  }
  bookPile(schoolGroup, 0.7, 0.02, 1.2, 3, BOOK_COVERS); // books left on the ground
  const scMatka = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), clayMat));
  scMatka.scale.set(1, 1.15, 1); scMatka.position.set(-3.8, 0.3, 2.4); schoolGroup.add(scMatka);
  // notice board on the school wall (blue, like the trim)
  const nb = shadowed(box(1.0, 0.7, 0.05, blueMat)); nb.position.set(2.6, 1.9, -2.32); schoolGroup.add(nb);
  const nbFace = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), std({ map: labelTex('SCHOOL', '#f2e2c8', '#2a4a8a'), roughness: 0.9 }));
  nbFace.position.set(2.6, 1.9, -2.29); schoolGroup.add(nbFace);

  // ================= GHAR (-64, house interior, evening) =================
  gharGroup.position.x = -64;
  roomShell(gharGroup, marbleCream, plasterCream, tint(plasterT, 0xe8c890), true);
  gharLight = new THREE.PointLight(0xffe0b0, 1.2, 10, 1.2);
  gharLight.position.set(0, 2.5, 0.8); gharGroup.add(gharLight);
  // charpai (rope bed) + rug + matka (clay pot) + EMPTY shelf (the twist: no books of his own)
  const charFrame = shadowed(box(1.9, 0.1, 0.9, woodMat)); charFrame.position.set(-2.6, 0.4, 0.6); gharGroup.add(charFrame);
  const charRope = shadowed(box(1.8, 0.03, 0.8, std({ map: P.tex(P.weave(25, [60, 50, 40])), roughness: 1 })));
  charRope.position.set(-2.6, 0.46, 0.6); gharGroup.add(charRope);
  for (const [lx, lz] of [[-3.4, 0.25], [-1.8, 0.25], [-3.4, 0.95], [-1.8, 0.95]]) {
    const leg = shadowed(box(0.08, 0.4, 0.08, woodMat)); leg.position.set(lx, 0.2, lz); gharGroup.add(leg);
  }
  const pillow = shadowed(box(0.5, 0.12, 0.4, creamMat)); pillow.position.set(-3.2, 0.52, 0.6); pillow.rotation.y = 0.2; gharGroup.add(pillow);
  const rug = shadowed(box(2.2, 0.02, 1.4, std({ map: P.tex(P.weave(24, [140, 30, 32])), roughness: 1 })));
  rug.position.set(0.5, 0.04, 1.4); gharGroup.add(rug);
  const matka = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), clayMat));
  matka.scale.set(1, 1.15, 1); matka.position.set(2.6, 0.34, -0.6); gharGroup.add(matka);
  const matkaNeck = shadowed(cyl(0.12, 0.16, 0.12, clayMat, 12)); matkaNeck.position.set(2.6, 0.68, -0.6); gharGroup.add(matkaNeck);
  const matka2 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), clayMat));
  matka2.scale.set(1, 1.1, 1); matka2.position.set(3.1, 0.22, -0.4); gharGroup.add(matka2);
  // EMPTY shelf on the back wall (one lone book at the end) — the twist, visual
  const gsh = shadowed(box(2.6, 0.05, 0.3, woodMat)); gsh.position.set(0.5, 1.9, -2.28); gharGroup.add(gsh);
  const loneBook = bookMesh(1, '#2a5a3a'); loneBook.position.set(1.0, 1.93, -2.28); loneBook.rotation.y = 0.3; gharGroup.add(loneBook);
  // framed picture on the wall (green frame, cream mat, sun over hills) — the
  // evening wall is bare otherwise.
  const picTex = canvasTex(128, 96, (g, w, h) => {
    g.fillStyle = '#f2e8d0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e88a4a'; g.fillRect(0, 0, w, 46);
    g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(92, 22, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a7a2a'; g.beginPath(); g.moveTo(0, 66); g.lineTo(40, 40); g.lineTo(80, 66); g.closePath(); g.fill();
    g.fillStyle = '#2a5a3a'; g.beginPath(); g.moveTo(50, 66); g.lineTo(95, 34); g.lineTo(128, 66); g.closePath(); g.fill();
  });
  const picFr = shadowed(box(0.62, 0.5, 0.04, greenDark)); picFr.position.set(-1.2, 1.9, -2.33); gharGroup.add(picFr);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.42), std({ map: picTex, roughness: 0.9 }));
  pic.position.set(-1.2, 1.9, -2.30); gharGroup.add(pic);
  // small window with evening sky + hanging bulb
  const winTex = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#a84a34'); gr.addColorStop(0.6, '#e88a4a'); gr.addColorStop(1, '#ffe0b0');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(90, 34, 14, 0, Math.PI * 2); g.fill();
  });
  const gwin = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), std({ map: winTex, roughness: 0.9 }));
  gwin.position.set(3.4, 1.9, -2.33); gharGroup.add(gwin);
  const gwinFr = shadowed(box(1.24, 1.24, 0.04, woodMat)); gwinFr.position.set(3.4, 1.9, -2.36); gharGroup.add(gwinFr);
  const gwinBar = shadowed(box(0.05, 1.1, 0.05, woodMat)); gwinBar.position.set(3.4, 1.9, -2.31); gharGroup.add(gwinBar);
  hangBulb(gharGroup, 0, 2.42, 0.6);
  // steel glass + plate on the floor (lived-in, bases touch the floor)
  const glass = shadowed(cyl(0.06, 0.05, 0.12, steelMat, 12)); glass.position.set(1.4, 0.06, 1.8); gharGroup.add(glass);
  const plate = shadowed(cyl(0.16, 0.16, 0.02, steelMat, 14)); plate.position.set(1.7, 0.02, 1.9); gharGroup.add(plate);
  // v2: ghar is furnished, not one bed + one shelf.
  const lowTable = shadowed(box(0.9, 0.06, 0.6, woodMat)); lowTable.position.set(1.2, 0.35, 1.2); gharGroup.add(lowTable);
  for (const [lx, lz] of [[0.85, 1.0], [1.55, 1.0], [0.85, 1.4], [1.55, 1.4]]) {
    const leg = shadowed(box(0.06, 0.35, 0.06, woodMat)); leg.position.set(lx, 0.17, lz); gharGroup.add(leg);
  }
  const lamp = shadowed(cyl(0.09, 0.12, 0.18, clayMat, 10)); lamp.position.set(1.2, 0.47, 1.2); gharGroup.add(lamp);
  const clothes = shadowed(box(0.5, 0.12, 0.4, std({ color: 0x2a4a8a, roughness: 1 }))); clothes.position.set(-2.0, 0.52, 0.6); gharGroup.add(clothes);
  const clothes2 = shadowed(box(0.45, 0.1, 0.35, std({ color: 0xc22f3d, roughness: 1 }))); clothes2.position.set(-1.95, 0.63, 0.6); gharGroup.add(clothes2);
  const rug2 = shadowed(box(1.4, 0.02, 0.9, std({ map: P.tex(P.weave(24, [60, 50, 40])), roughness: 1 })));
  rug2.position.set(-1.5, 0.04, 2.2); gharGroup.add(rug2);
  const gshelf = shadowed(box(1.4, 0.05, 0.28, woodMat)); gshelf.position.set(-2.6, 1.6, -2.28); gharGroup.add(gshelf);
  for (const [px, pr] of [[-3.0, 0.14], [-2.6, 0.18], [-2.2, 0.12]]) {
    const pot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), clayMat));
    pot.scale.set(1, 1.1, 1); pot.position.set(px, 1.63 + pr * 1.1, -2.28); gharGroup.add(pot);
  }
  const broom = strut(new THREE.Vector3(4.6, 0.9, -1.8), new THREE.Vector3(4.6, 0.1, -1.6), 0.02, woodMat); gharGroup.add(broom);

  // ---------- HAND PROPS (held in the hero's hands, placed per-frame) ----------
  handPropGroups.book = bookMesh(1, '#7a3a2a');
  handPropGroups.bookTorn = bookMesh(1.15, '#2a5a3a', null, true);
  handPropGroups.bookOpen = bookOpenMesh(1);
  handPropGroups.book100 = bookMesh(1.15, '#7a3a2a', '₹100', false, true);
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
const VALID_EXPRS = ['neutral', 'stern', 'grin', 'laugh', 'whistle', 'nervous', 'shock', 'relief', 'dazed', 'pained', 'smile', 'lick', 'stubborn'];
const EXPR_FALLBACK = { determined: 'stern', proud: 'smile', curious: 'neutral', sad: 'pained', wonder: 'shock' };
function drawChar(card, seed, outfit, expr, R, L, f, camPos, x, y, z, s = 1.03, step = 0, lift = null, tilt = 0, mouth = null, grip = null) {
  expr = EXPR_FALLBACK[expr] || expr;
  if (!VALID_EXPRS.includes(expr)) expr = 'neutral';
  const idl = idle(f, seed), blink = blinkAt(f, seed);
  const liftQ = lift === null ? '' : q(lift, 1);
  const tiltBody = Math.round(idl.tilt + tilt * 3);
  const tiltHead = Math.round(idle(f, seed + 2).headTilt + tilt * 6);
  const gripQ = grip ? (grip.R ? 'R' : '') + (grip.L ? 'L' : '') : '';
  const key = `${seed}|${expr}|${R}|${L}|${blink}|${q(idl.bob, 2)}|${tiltBody}|${q(step, 2)}|${liftQ}|${mouth || ''}|${gripQ}`;
  card.draw(key, (p) => {
    T.romanFront(p, outfit, {
      seed, expr, R, L, blink, bob: q(idl.bob, 2), tilt: tiltBody,
      headTilt: tiltHead, wv: f * 0.18, step, lift: lift === null ? 0 : lift, mouth,
      gripR: !!(grip && grip.R), gripL: !!(grip && grip.L),
    });
  });
  card.place(x, y, z, camPos, s);
}
// HERO — the book man: deep green kurta, cream shirt, moustache. Cast: one face per role.
const HERO_OUTFIT = { tunic: '#2a5a3a', shirt: '#f2e2c8', skin: '#c98d5f', hair: '#1e1a20', hairStyle: 'side', moustache: '#2a201a' };
const MOHALLA = { tunic: '#8a6a3a', shirt: '#f2e2c8', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', moustache: '#2a201a' };
const MOHALLA2 = { tunic: '#5a4a6a', shirt: '#e8eef4', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick' };
const BACHCHA = { tunic: '#c22f3d', shirt: '#fff8e8', skin: '#e8b088', hair: '#14100c', hairStyle: 'side' };
const BACHCHA2 = { tunic: '#2a4a8a', shirt: '#fff8e8', skin: '#d8a078', hair: '#14100c', hairStyle: 'thick' };
const SELLER = { tunic: '#7a3a6a', dress: '#7a3a6a', shirt: '#f2e2c8', skin: '#c99067', hair: '#14100c', hairStyle: 'thick' };
const heroCard = new Card(), mohallaCard = new Card(), mohalla2Card = new Card();
const bachchaCard = new Card(), bachcha2Card = new Card(), sellerCard = new Card();
const ALL_CARDS = [heroCard, mohallaCard, mohalla2Card, bachchaCard, bachcha2Card, sellerCard];
const CARDS = { hero: heroCard, mohalla: mohallaCard, mohalla2: mohalla2Card, bachcha: bachchaCard, bachcha2: bachcha2Card, seller: sellerCard };
const OUTFITS = { hero: HERO_OUTFIT, mohalla: MOHALLA, mohalla2: MOHALLA2, bachcha: BACHCHA, bachcha2: BACHCHA2, seller: SELLER };
const SEEDS = { hero: 17, mohalla: 23, mohalla2: 29, bachcha: 41, bachcha2: 43, seller: 37 };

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
  // per-shot props (numbers as objects, only in their own shot)
  scaleThela.visible = PROP_SHOTS.scaleThela.includes(shot.id);
  tagBooksGroup.visible = PROP_SHOTS.tagBooks.includes(shot.id);
  cashPileDukaan.visible = PROP_SHOTS.cashPileDukaan.includes(shot.id);
  bookPileGali.visible = PROP_SHOTS.bookPileGali.includes(shot.id);
  tallyBoardGroup.visible = PROP_SHOTS.tallyBoard.includes(shot.id);
  countNotesGroup.visible = PROP_SHOTS.countNotes.includes(shot.id);
  passingNoteMesh.visible = PROP_SHOTS.passingNote.includes(shot.id);
  // v2 live process: s03b — the beam TIPS as the book lands on the right pan.
  if (scaleBeamGroup) {
    scaleBeamGroup.rotation.z = shot.id === 's03b' ? -0.14 * clamp((u - 0.35) / 0.3) : 0;
    if (scaleBookMesh) scaleBookMesh.visible = shot.id === 's03b' && u > 0.4;
  }
  // v2 live process: s15a — notes hop one by one from the left pile to the
  // right pile on the counter (10 notes across the shot).
  if (countNotesGroup && countNotesGroup.visible) {
    const notes = countNotesGroup.userData.notes || [];
    const topY = countNotesGroup.userData.topY || 0.95;
    const counted = Math.floor(u * 10);
    const frac = u * 10 - counted;
    notes.forEach((n, i) => {
      if (i < counted) { n.position.set(0.35, topY + 0.06 + i * 0.024, -0.7); n.rotation.y = 0.05 * i; }
      else if (i === counted && counted < 10) {
        n.position.set(-0.35 + 0.7 * frac, topY + 0.06 + 0.28 * Math.sin(Math.PI * frac), -0.7);
        n.rotation.y = frac * 0.8;
      } else { n.position.set(-0.35, topY + 0.06 + (i - counted) * 0.024, -0.7); n.rotation.y = 0; }
    });
  }
  // FIX 2 Dec: the thela handles stick toward the camera and are cut at the
  // frame edges in the close-ups (left handle diagonal, right handle end-on
  // = the "cut log" at bottom-right). Hidden in the close-ups only (v2 list).
  thelaHandles.forEach((h) => { h.visible = !['s01a', 's03b', 's04b', 's05a', 's05b', 's11a'].includes(shot.id); });
  // clock — slow tick
  if (clockHandMin) clockHandMin.rotation.z = -f * 0.002;
  if (clockHandHour) clockHandHour.rotation.z = -f * 0.002 / 12;
  // bulb flicker (subtle, warm in the evening)
  if (bulbLight) bulbLight.intensity = (ENVS[shot.env].bulb) * (1 + Math.sin(f * 0.08) * 0.08);
  // HERO — beat track: har frame position/lift/tilt/step badalta hai.
  const H = HERO[shot.id];
  let heroSt = null;
  if (H) {
    heroSt = heroState(shot.id, u);
    const mouthHero = SPEAK.hero.includes(shot.id) ? envMouth(f) : null;
    // v2 GRIP: jis haath me prop hai, us haath par bada skin blob + ungliyan.
    const HP0 = HAND_PROPS[shot.id] || [];
    const gripHero = {
      R: HP0.some((p) => p.side === 'R') && !(shot.id === 's03b' && u > 0.4),
      L: HP0.some((p) => p.side === 'L'),
    };
    drawChar(heroCard, 17, HERO_OUTFIT, heroSt.expr, heroSt.R, heroSt.L, f, cp, heroSt.x, 0, heroSt.z, H.s, heroSt.step, heroSt.lift, heroSt.tilt, mouthHero, gripHero);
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
    // a flat book/note held in the hand is edge-on to a front camera — tilt it
    // TOWARD the camera by pose so its cover/face reads: up high = steep, at the
    // chest = upright. The prop also sits slightly IN FRONT of the card (toward
    // the camera) — behind the card it is occluded by the hero's own body.
    const TILT = { reach: 1.1, up: 1.15, point: 0.9, belly: 0.25, hang: 0.5, wave: 1.0, lift: 1.15, shield: 0.4, hip: 0.4, cross: 0.4 };
    for (const { side, kind } of HP) {
      const g = handPropGroups[kind]; if (!g) continue;
      const pose = side === 'R' ? heroSt.R : heroSt.L;
      const [lat, ht0] = HAND_POS[pose] || HAND_POS.hang;
      let ht = pose === 'reach' ? ht0 + 0.28 * heroSt.lift : ht0;
      // FIX 2 Dec (s05a): the 'reach' book sat 0.08 world above the drawn
      // hand (measured at f555: hand y 1.925, book y 2.009) — lower it onto the hand.
      if (shot.id === 's05a' && pose === 'reach') ht -= 0.062;
      // v2: s03b — the book leaves the hand onto the scale pan at u>0.4
      // (the scale's own book appears there at the same moment).
      if (shot.id === 's03b' && kind === 'book' && u > 0.4) continue;
      const sgn = side === 'R' ? 1 : -1;
      const latOff = g.userData.latOff || 0;
      g.position.set(hx + right.x * (sgn * lat * hs + latOff) - fwd.x * 0.12, ht * hs + (g.userData.yOff || 0), hz + right.z * (sgn * lat * hs + latOff) - fwd.z * 0.12);
      // v2: belly-held books lean 0.35 extra toward the camera — a flat book
      // at the chest is edge-on from the front; tilted, its cover reads.
      const tiltX = (TILT[pose] ?? 0.5) + (kind === 'bookOpen' ? 0.15 : 0) + (kind.startsWith('cash') ? 0.1 : 0) + (kind.startsWith('book') && pose === 'belly' ? 0.35 : 0);
      g.rotation.set(tiltX, yaw, g.userData.tiltZ || 0);
      // v2: s08 — the ₹100 book travels from the hero's hand to the kid's
      // hand across the shot (money/book changes hands).
      if (shot.id === 's08' && kind === 'book100') {
        const kidSt = castState('s08', 'bachcha', u);
        if (kidSt) {
          const t = clamp((u - 0.45) / 0.4);
          // v2 fix: kid's hand z +0.12 (camera ki taraf) — pehle -0.12 tha,
          // isliye kitaab bachche ke card ke peeche chhup jaati thi.
          const kx = kidSt.x + 0.45, ky = (1.29 + 0.28 * kidSt.lift) * 0.75, kz = kidSt.z + 0.12;
          g.position.x += (kx - g.position.x) * t;
          g.position.y += (ky - g.position.y) * t + 0.06 * Math.sin(Math.PI * t);
          g.position.z += (kz - g.position.z) * t;
        }
      }
      g.visible = true;
    }
    // v2 live process: s06b — the right page FLIPS over the spine mid-shot.
    if (handPropGroups.bookOpen) {
      const pg = handPropGroups.bookOpen.userData.pageR;
      if (pg) {
        const flip = shot.id === 's06b' ? clamp((u - 0.15) / 0.55) : 0;
        const e = flip * flip * (3 - 2 * flip);
        pg.rotation.z = -0.28 - e * 2.58;
      }
    }
    // v2 live process: s11a — the refund note flies from the hero's hand to
    // the kid's hand across the shot.
    // v2: s11b — the kid still holds the note up (continuity from s11a).
    if (passingNoteMesh && shot.id === 's11b') {
      const kidSt = castState('s11b', 'bachcha', u);
      if (kidSt) {
        // kid's L 'up' hand (hero se door taraf): lat -0.31, ht 1.41 (x s 0.75), card se aage.
        const kx = kidSt.x - 0.25, ky = 1.41 * 0.75, kz = kidSt.z + 0.12;
        passingNoteMesh.position.set(kx, ky, kz);
        passingNoteMesh.rotation.y = Math.atan2(cp[0] - kx, cp[2] - kz);
        passingNoteMesh.rotation.x = 0.5;
      }
    }
    if (passingNoteMesh && shot.id === 's11a') {
      const kidSt = castState('s11a', 'bachcha', u);
      if (kidSt) {
        const t = clamp((u - 0.25) / 0.5);
        // v2 fix (round 3): note hero ke seene se shuru hota hai (belly haath,
        // lat 0.05, ht 0.79) — pehle 'up' haath se tha, isliye note chehre ke
        // upar se ud kar aankh par aa raha tha. Arc 0.18 se note khuli
        // kitaab ke upar se hokar bachche ke haath tak jaata hai.
        // v2 fix (round 4): note ka z heroSt.z + 0.20 (kitaab/card se AAGE) —
        // pehle kidSt.z + 0.12 tha, isliye note khuli kitaab ke PEECHE chhup
        // gaya tha aur f1170 me dikha hi nahi.
        const hx0 = heroSt.x - 0.07, hy0 = 0.79 * (H.s || 1), hz0 = heroSt.z + 0.20;
        const kx = kidSt.x + 0.45, ky = (1.29 + 0.28 * kidSt.lift) * 0.75, kz = heroSt.z + 0.20;
        passingNoteMesh.position.set(hx0 + (kx - hx0) * t, hy0 + (ky - hy0) * t + 0.18 * Math.sin(Math.PI * t), hz0 + (kz - hz0) * t);
        passingNoteMesh.rotation.y = Math.atan2(cp[0] - passingNoteMesh.position.x, cp[2] - passingNoteMesh.position.z);
        passingNoteMesh.rotation.x = 0.5;
      }
    }
  }
  // CAST — beat tracks.
  const cast = CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      const card = CARDS[c.who]; if (!card) continue;
      const st = castState(shot.id, c.who, u); if (!st) continue;
      const mouthCast = (SPEAK[c.who] || []).includes(shot.id) ? envMouth(f) : null;
      drawChar(card, SEEDS[c.who] ?? 17, OUTFITS[c.who] ?? HERO_OUTFIT, st.expr || 'neutral', st.R || 'hang', st.L || 'hang', f, cp, st.x, 0, st.z, st.s ?? 1, st.step, st.lift, st.tilt, mouthCast);
    }
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
buildWorld().then(() => { window.ready = true; }).catch((e) => { window.err = String(e.message || e); });
