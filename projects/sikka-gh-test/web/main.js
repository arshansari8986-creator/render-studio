// PHASE 3 ACTING CLIP (engine-100) — Phase 1 world + Blender GLB hero v2.
// Hero: hero_boy.glb (build_character.py) via AnimationMixer. One continuous
// 4.5-second shot: walk toward camera -> worry -> smile + wave + coin payoff.
// Extends test-scene/main.js. ONE continuous 3-second shot (72 frames @ 24fps):
// hero walks toward the thela (walk cycle + real shadow), slow camera push-in,
// background walker crosses + birds fly (2+ background movements), ends smiling
// with the coin held up (payoff).
// Poses: walk / worry / smile / point / sit — window.renderPose(name) renders pose stills.
// Textures: Poly Haven CC0 1k JPGs (dirt, brick_floor, wooden_planks, concrete, grass_ground).
// Tree: Sapling Tree Gen GLB (assets-research, 20,924 tris) — NEVER a Poly Haven tree.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const W = 1080, H = 1920, FPS = 24, CLIP_FRAMES = 108;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffc98a, 15, 70);
const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 300);

// ---------- LIGHT RIG (golden hour — LIGHT_REPORT.md) ----------
const sun = new THREE.DirectionalLight(0xffb36b, 3.2);
sun.position.set(16, 5, 8); // elevation ~15-20 deg -> long shadows
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 70; sun.shadow.bias = -0.0004;
scene.add(sun);
const hemi = new THREE.HemisphereLight(0xffc98a, 0x6a4a30, 0.55); // warm bounce
scene.add(hemi);
const rim = new THREE.DirectionalLight(0xffd9a0, 1.1); // warm rim on hero
rim.position.set(-6, 4, -6); scene.add(rim);
const boardFill = new THREE.PointLight(0xffe0b0, 12, 6, 1.6); // hero board readable
boardFill.position.set(0.55, 2.2, -0.1); scene.add(boardFill);

// ---------- TEXTURES: Poly Haven CC0 1k JPGs, procedural fallback ----------
// Procedural fallback (proven in test-light f=1) if a JPG fails to load.
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
const fallbacks = {
  dirt: canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8a6a48'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = ['#7a5a3a', '#9a7a55', '#6a4a30', '#a8885f'][i % 4];
      g.globalAlpha = 0.25 + Math.random() * 0.4;
      g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 2 + Math.random() * 3);
    } g.globalAlpha = 1;
  }, 10, 10),
  brick: canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#9a5a40'; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 86;
    for (let y = 0; y < h / bh; y++) for (let x = -1; x < w / bw + 1; x++) {
      const off = (y % 2) * bw / 2;
      g.fillStyle = ['#a85f45', '#8f4f38', '#b06a4e', '#96563f'][(x + y) % 4];
      g.fillRect(x * bw + off + 2, y * bh + 2, bw - 4, bh - 4);
    }
  }, 5, 2),
  wood: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7a5230'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = ['#5f3d22', '#8a6238', '#6b4526'][i % 3]; g.lineWidth = 2 + Math.random() * 3;
      g.beginPath(); const y = Math.random() * h;
      g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y - 6, w, y + 3); g.stroke();
    }
  }, 2, 1),
  concrete: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a958c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = ['#8a857c', '#a8a39a', '#7a756c'][i % 3]; g.globalAlpha = 0.3;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    } g.globalAlpha = 1;
  }, 4, 4),
  grass: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5a7a30'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = ['#4a6a28', '#6a8a3a', '#7a9a45'][i % 3]; g.globalAlpha = 0.5;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 4);
    } g.globalAlpha = 1;
  }, 6, 6),
};
const loader = new THREE.TextureLoader();
function loadTex(url, rx, ry, fb) {
  return new Promise((res) => {
    loader.load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
      res({ tex: t, src: 'polyhaven' });
    }, undefined, () => res({ tex: fb, src: 'fallback-procedural' }));
  });
}
function skyTex(top, mid, bot) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const skyGolden = skyTex('#ff8a2a', '#ffb36b', '#ffe0a8');
const boardTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#f2c14e'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7a3a10'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#7a1e08'; g.font = 'bold 110px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('₹20', w / 2, h / 2 - 20);
  g.font = 'bold 44px sans-serif'; g.fillStyle = '#3a2a1e';
  g.fillText('EK PLATE', w / 2, h - 52);
});
const buildingTex = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#b98a5e'; g.fillRect(0, 0, w, h);
  for (let y = 40; y < h - 40; y += 70) for (let x = 30; x < w - 30; x += 60) {
    g.fillStyle = Math.random() < 0.3 ? '#ffd27a' : '#3a2a1e'; // some lit windows
    g.fillRect(x, y, 34, 44);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, 34, 6);
  }
}, 1, 1);

// ---------- helpers ----------
const std = (o) => new THREE.MeshStandardMaterial(o);
function box(w, h, d, x, y, z, mat, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function sph(r, x, y, z, mat, w = 20, hh = 14, parent = scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, w, hh), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(rt, rb, h, x, y, z, mat, seg = 14, parent = scene) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- ASSET LOAD (textures + Sapling tree GLB) ----------
const texReport = {};
const treeInfo = { loaded: false };
async function loadAssets() {
  const [dirt, brick, wood, conc, grass] = await Promise.all([
    loadTex('textures/dirt_diff_1k.jpg', 10, 10, fallbacks.dirt),
    loadTex('textures/brick_floor_diff_1k.jpg', 5, 2, fallbacks.brick),
    loadTex('textures/wooden_planks_diff_1k.jpg', 2, 1, fallbacks.wood),
    loadTex('textures/concrete_diff_1k.jpg', 4, 4, fallbacks.concrete),
    loadTex('textures/grass_ground_diff_1k.jpg', 6, 6, fallbacks.grass),
  ]);
  texReport.dirt = dirt.src; texReport.brick = brick.src; texReport.wood = wood.src;
  texReport.concrete = conc.src; texReport.grass = grass.src;
  window._tex = { dirt: dirt.tex, brick: brick.tex, wood: wood.tex, concrete: conc.tex, grass: grass.tex };
  // Sapling tree GLB (18 m tall in file) — scale to ~6 m street tree.
  try {
    const gltf = await new GLTFLoader().loadAsync('models/sapling_default.glb');
    let tris = 0;
    const bark = std({ color: 0x5a3a22, roughness: 1 });
    const leaf = std({ color: 0x5a8a35, roughness: 1, side: THREE.DoubleSide });
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        const geo = o.geometry;
        tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
        // GLB ships without materials — assign by name.
        o.material = /leav/i.test(o.name) ? leaf : bark;
        o.castShadow = true; o.receiveShadow = true;
      }
    });
    gltf.scene.scale.setScalar(0.26); // ~4.7 m street tree, crown fits frame
    gltf.scene.position.set(3.6, 0, -6.5);
    // leaves are sparse in the default preset — widen the crown 1.35x so it reads leafy
    gltf.scene.traverse((o) => { if (o.isMesh && /leav/i.test(o.name)) o.scale.setScalar(1.35); });
    scene.add(gltf.scene);
    treeInfo.loaded = true; treeInfo.tris = Math.round(tris);
    window._tree = gltf.scene;
  } catch (e) {
    treeInfo.loaded = false; treeInfo.error = String(e);
  }
  window.assetReport = { textures: texReport, tree: treeInfo, fps: FPS, frames: CLIP_FRAMES };
}

// ---------- WORLD (built after textures load; uses window._tex) ----------
let clouds = [], birds = [], bgChar, hero, thela, crate;
function buildWorld() {
  const T = window._tex;
  // ground: dirt + worn dirt track (gali). Path uses dirt, NOT concrete — the
  // concrete texture's vertical bands read as wooden planks under warm sun.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), std({ map: T.dirt, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const pathTex = T.dirt.clone(); pathTex.repeat.set(2, 10); pathTex.needsUpdate = true;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 40),
    std({ map: pathTex, roughness: 1, color: 0xd8b98a })); // worn dusty track, lighter than verge dirt
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, -6); path.receiveShadow = true; scene.add(path);
  // grass verge strips along the path (grass texture, not flat green)
  for (const gx of [-3.4, 3.4]) {
    const verge = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 40), std({ map: T.grass, roughness: 1 }));
    verge.rotation.x = -Math.PI / 2; verge.position.set(gx, 0.005, -6); verge.receiveShadow = true; scene.add(verge);
  }
  // sky dome + sun disc (MeshBasic ONLY for sky/sun — rule)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(130, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyGolden, side: THREE.BackSide, fog: false }));
  scene.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
  sunDisc.position.set(20, 12, -90); sunDisc.lookAt(0, 2, 10); scene.add(sunDisc);
  // clouds (drift in clip)
  const cloudMat = std({ color: 0xffe8cc, roughness: 1, transparent: true, opacity: 0.92 });
  for (const [cx, cy, cz, s] of [[-14, 16, -40, 1.6], [6, 19, -55, 2.2], [18, 14, -35, 1.2]]) {
    const cl = new THREE.Group(); cl.position.set(cx, cy, cz); cl.scale.setScalar(s); scene.add(cl);
    for (const [ox, oy, oz, r] of [[0, 0, 0, 2.2], [2.2, -0.3, 0, 1.6], [-2.2, -0.4, 0, 1.5], [0.5, 0.6, 0, 1.4]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat);
      b.position.set(ox, oy, oz); b.scale.y = 0.55; cl.add(b);
    }
    clouds.push(cl);
  }
  // birds (fly + flap in clip)
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a1a12, fog: false });
  for (const [bx, by, bz, s] of [[-10, 13, -30, 1], [4, 16, -40, 1.2], [-2, 11, -25, 0.8]]) {
    const b = new THREE.Group(); b.position.set(bx, by, bz); b.scale.setScalar(s); scene.add(b);
    const wings = [];
    for (const side of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), birdMat);
      w.position.x = side * 0.24; w.rotation.z = side * 0.5; b.add(w); wings.push(w);
    }
    birds.push({ g: b, wings, x0: bx, y0: by, z0: bz });
  }
  // distant buildings (hazed) — varied brick/concrete so windows don't repeat identically
  const bMatA = std({ map: buildingTex, roughness: 0.95 });
  const bMatB = std({ map: T.brick, roughness: 0.95 });
  const bMatC = std({ map: T.concrete, roughness: 0.95, color: 0xc9a06a });
  const bMats = [bMatA, bMatB, bMatC, bMatA, bMatB, bMatC];
  [[-16, 3, -38, 7, 6, 5], [-6, 4.5, -44, 8, 9, 6], [6, 3.5, -40, 7, 7, 5],
   [16, 5, -46, 9, 10, 6], [-24, 2, -32, 6, 4, 5], [24, 2.5, -34, 6, 5, 5]]
    .forEach(([bx, by, bz, bw, bh, bd], i) => {
      const b = box(bw, bh, bd, bx, by, bz, bMats[i]); b.castShadow = false;
    });
  // shop (left, mid-ground) — brick wall, awning, sign, wooden counter
  box(4.4, 3.4, 0.4, -3.6, 1.7, -7.5, std({ map: T.brick, roughness: 0.95 }));
  box(4.6, 0.25, 1.2, -3.6, 3.0, -6.9, std({ color: 0xc23b2e, roughness: 0.7 }));
  box(3.2, 0.7, 0.1, -3.6, 2.5, -7.2, std({ color: 0xf2c14e, roughness: 0.6, emissive: 0x332200, emissiveIntensity: 0.4 }));
  box(3.6, 1.0, 0.8, -3.6, 0.5, -6.6, std({ map: T.wood, roughness: 0.8 }));
  cyl(0.16, 0.16, 0.4, -4.8, 1.2, -6.6, std({ color: 0xd98a2b, roughness: 0.3, metalness: 0.2 }));
  cyl(0.16, 0.16, 0.4, -4.4, 1.2, -6.6, std({ color: 0x8a5a2b, roughness: 0.3 }));
  sph(0.14, -2.6, 1.1, -6.6, std({ color: 0xe86a1e, roughness: 0.5 }));
  sph(0.14, -2.3, 1.1, -6.6, std({ color: 0xe86a1e, roughness: 0.5 }));
  sph(0.14, -2.45, 1.3, -6.6, std({ color: 0xe86a1e, roughness: 0.5 }));
  // foreground detail — stones + grass blades (base touches ground, no floating)
  const stoneMat = std({ color: 0x7a6a55, roughness: 1 });
  for (const [sx, sz, sr] of [[-2.5, 3.5, 0.22], [-1.2, 4.2, 0.16], [1.8, 3.0, 0.25], [2.4, 3.8, 0.18], [-0.3, 4.4, 0.14]]) {
    sph(sr, sx, sr * 0.5, sz, stoneMat).scale.y = 0.6;
  }
  const grassMat = std({ color: 0x6a8a3a, roughness: 1 });
  for (const [gx, gz] of [[-3.3, 1.5], [3.3, 2.8], [-3.3, -1.0]]) { // ON the verges, not the path
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18 + Math.random() * 0.1, 5), grassMat);
      blade.position.set(gx + (Math.random() - 0.5) * 0.5, 0.15, gz + (Math.random() - 0.5) * 0.5);
      blade.rotation.z = (Math.random() - 0.5) * 0.5; blade.castShadow = true; scene.add(blade);
    }
  }
  // THELA (hero prop) — foreground-right, between hero's path-end and camera,
  // so the hero walks TOWARD it and toward the camera. Board faces camera (+z).
  thela = new THREE.Group(); thela.position.set(0.55, 0, -0.2); scene.add(thela);
  function tbox(w, h, d, x, y, z, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; thela.add(m); return m;
  }
  tbox(1.8, 0.12, 1.1, 0, 0.78, 0, std({ map: T.wood, roughness: 0.85 }));
  const wheelGeo = new THREE.CylinderGeometry(0.30, 0.30, 0.09, 20);
  const hubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.11, 12);
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(wheelGeo, std({ color: 0x2a2a2a, roughness: 0.9 }));
    w.rotation.z = Math.PI / 2; w.position.set(sx * 0.75, 0.30, 0); w.castShadow = true; thela.add(w);
    const hub = new THREE.Mesh(hubGeo, std({ map: T.wood, roughness: 0.8 }));
    hub.rotation.z = Math.PI / 2; hub.position.set(sx * 0.80, 0.30, 0); thela.add(hub);
  }
  tbox(0.08, 0.08, 1.3, -0.95, 0.85, 0, std({ color: 0x5f3d22, roughness: 0.9 }));
  const orangeMat = std({ color: 0xe86a1e, roughness: 0.5 });
  for (const [ox, oy, oz] of [[-0.5, 0.95, -0.2], [-0.3, 0.95, -0.2], [-0.4, 1.12, -0.2], [-0.5, 0.95, 0.25], [-0.3, 0.95, 0.25]]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), orangeMat);
    o.position.set(ox, oy, oz); o.castShadow = true; thela.add(o);
  }
  cyl(0.15, 0.15, 0.38, 0.45, 1.03, -0.25, std({ color: 0xd98a2b, roughness: 0.3, metalness: 0.2 }), 14, thela);
  tbox(0.55, 0.45, 0.45, 0.4, 1.06, 0.3, std({ map: T.wood, roughness: 0.6 }));
  // PRICE BOARD — hero text, fill light + emissive so it never drowns in shadow
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: boardTex, emissiveIntensity: 0.25 }));
  board.position.set(0, 1.85, -0.15); board.rotation.y = 0.15; board.castShadow = true; thela.add(board);
  const boardBack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.71, 0.05), std({ color: 0x5f3d22, roughness: 0.9 }));
  boardBack.position.set(0, 1.85, -0.19); boardBack.rotation.y = 0.15; thela.add(boardBack);
  const boardPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 8), std({ color: 0x5f3d22, roughness: 0.9 }));
  boardPole.position.set(0.55, 1.2, -0.22); boardPole.castShadow = true; thela.add(boardPole);
  // crate (sit-pose seat + set dressing) — base on ground, beside the shop
  crate = box(0.55, 0.45, 0.55, 1.9, 0.225, -3.4, std({ map: T.wood, roughness: 0.8 }));
  // dim warm custom env (PMREM from warm gradient sky) — RoomEnvironment REJECTED
  {
    const envScene = new THREE.Scene();
    const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 16, 12),
      new THREE.MeshBasicMaterial({ map: skyTex('#8a5a2a', '#a86a35', '#5a3a20'), side: THREE.BackSide }));
    envScene.add(envSky);
    const envGround = new THREE.Mesh(new THREE.CircleGeometry(50, 16),
      new THREE.MeshBasicMaterial({ color: 0x4a3018 }));
    envGround.rotation.x = -Math.PI / 2; envGround.position.y = -2; envScene.add(envGround);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  }
}

// ---------- HERO v2 (Blender GLB + AnimationMixer — phase3/hero_boy.glb) ----------
// Built in Blender (build_character.py): smooth mesh, weight-painted armature,
// 6 actions (Walk/Worry/Smile/Point/Wave/Idle) as NLA strips -> GLB animations.
// All expressions are bone-driven (scale-keyframed mouth/coin, location-keyframed
// brows) — no morph targets. Walk is a true loop (f31 = f1); the hold poses are
// static after their 0.233 s ease-in; Wave's flap loops over [0.233, duration].
let mixer = null, heroClips = {};
async function loadHero() {
  const gltf = await new GLTFLoader().loadAsync('hero_boy.glb');
  hero = gltf.scene;
  hero.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(hero);
  mixer = new THREE.AnimationMixer(hero);
  for (const clip of gltf.animations) {
    const act = mixer.clipAction(clip);
    act.play();
    act.paused = true; // deterministic: we set action.time per frame, then update(0)
    heroClips[clip.name] = { clip, act };
  }
  window.heroAnims = gltf.animations.map((a) => ({ name: a.name, duration: +a.duration.toFixed(3), tracks: a.tracks.length }));
}
// Per-action time mapping: GLB keyframes sit at ABSOLUTE Blender times
// (Worry 1.367-2.333 s, Smile 2.700-3.667 s, ...) — the exporter keeps each
// action's original frame numbers, so every action needs its start offset.
// Verified against the GLB (check_glb.mjs): each hold spans 0.967 s of
// keyframes (29 steps at 30 fps); Walk spans 1.000 s (loop, f31 = f1).
// WITHOUT the offset, act.time 0..1 s falls BEFORE the first keyframe and
// Three.js clamps to it — the expression would never show (rest pose only).
const CLIP_START = { Walk: 1 / 30, Worry: 41 / 30, Smile: 81 / 30, Point: 121 / 30, Wave: 161 / 30, Idle: 191 / 30 };
const CLIP_SPAN = 0.967;
function clipTime(name, t) {
  const c = heroClips[name];
  if (!c) return 0;
  const start = CLIP_START[name] || 0;
  const d = c.clip.duration;
  if (name === 'Walk') return start + (((t % 1.0) + 1.0) % 1.0);
  if (name === 'Wave') {
    const raise = 7 / 30; // 0.233 s: arm raise ease-in
    if (t < raise) return start + t;
    return start + raise + ((t - raise) % (CLIP_SPAN - raise));
  }
  return Math.min(start + t, d - 0.02); // hold poses: freeze just before the end
}
function setAction(name, t, w) {
  const c = heroClips[name];
  if (!c) return;
  c.act.time = clipTime(name, t);
  c.act.setEffectiveWeight(w);
}
function evalMixer() { if (mixer) mixer.update(0); }
function allWeightsZero() { for (const n of Object.keys(heroClips)) heroClips[n].act.setEffectiveWeight(0); }

// ---------- BACKGROUND CHARACTER ----------
function buildBgChar(color) {
  const g = new THREE.Group(); scene.add(g);
  const mat = std({ color, roughness: 0.9 });
  const skin = std({ color: 0x7a4a2a, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.4, 4, 10), mat);
  body.position.y = 1.05; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin);
  head.position.y = 1.6; head.castShadow = true; g.add(head);
  const legL = new THREE.Group(); legL.position.set(0, 0.75, 0.09); g.add(legL);
  const legR = new THREE.Group(); legR.position.set(0, 0.75, -0.09); g.add(legR);
  for (const lg of [legL, legR]) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.5, 4, 8), std({ color: 0x2a2a3a, roughness: 0.9 }));
    m.position.y = -0.35; m.castShadow = true; lg.add(m);
  }
  return { g, legL, legR };
}

// ---------- POSES (GLB actions; pose stills for the report) ----------
const POSE_DEFS = {
  walk:  { clips: [['Walk', 0.5, 1]], hero: [-0.9, -2.4, -1.35], cam: [0.6, 1.9, 3.2], look: [-0.3, 1.3, -1.6] },
  worry: { clips: [['Worry', 0.5, 1]], hero: [-0.8, 0.0, -1.0], cam: [2.0, 2.0, 4.0], look: [0.0, 1.3, -0.8] },
  smile: { clips: [['Smile', 0.5, 1]], hero: [-0.4, -0.6, -1.2], cam: [0.6, 1.9, 3.2], look: [0.1, 1.3, -0.7] },
  point: { clips: [['Point', 0.5, 1]], hero: [-0.4, -0.6, -0.9], cam: [0.6, 1.9, 3.2], look: [0.1, 1.3, -0.7] },
  wave:  { clips: [['Smile', 0.5, 1], ['Wave', 0.55, 1]], hero: [-0.4, -0.6, -1.2], cam: [0.6, 1.9, 3.2], look: [0.1, 1.3, -0.7] },
};

// ---------- THE CLIP: one continuous shot, f = 0..107 (4.5 s @ 24 fps) ----------
// f0-43 walk toward camera (Walk looped) | f44-51 crossfade to Worry |
// f52-67 Worry hold | f68-75 crossfade to Smile+Wave | f76-107 Smile+Wave payoff.
// Hero translates z -5.0 -> -0.6 during the walk, then stands. Camera slow push-in.
const camStart = new THREE.Vector3(0.5, 2.6, 9.5), camEnd = new THREE.Vector3(0.5, 2.0, 5.0);
const lookStart = new THREE.Vector3(0.0, 1.4, -2.0), lookEnd = new THREE.Vector3(0.1, 1.35, -1.2);
function smooth(t) { return t * t * (3 - 2 * t); }
window.renderFrame = (f) => {
  const t = Math.min(1, Math.max(0, f / (CLIP_FRAMES - 1)));
  const st = smooth(t);
  const walkT = f / FPS, worryT = Math.max(0, (f - 44) / FPS), swT = Math.max(0, (f - 68) / FPS);
  let wWalk = 1, wWorry = 0, wSmile = 0, wWave = 0;
  if (f >= 44 && f < 52) { const k = (f - 44) / 8; wWalk = 1 - k; wWorry = k; }
  else if (f >= 52 && f < 68) { wWalk = 0; wWorry = 1; }
  else if (f >= 68 && f < 76) { const k = (f - 68) / 8; wWorry = 1 - k; wSmile = k; wWave = k; }
  else if (f >= 76) { wWalk = 0; wWorry = 0; wSmile = 1; wWave = 1; }
  allWeightsZero();
  setAction('Walk', walkT, wWalk);
  setAction('Worry', worryT, wWorry);
  setAction('Smile', swT, wSmile);
  setAction('Wave', swT, wWave);
  evalMixer();
  // hero: walk toward camera, easing to a stop by f=51
  const mt = Math.min(1, f / 51);
  const e = mt * mt * (3 - 2 * mt);
  hero.position.set(-0.9 + e * 0.5, 0, -5.0 + e * 4.4);
  hero.rotation.y = -1.35;
  // background walker: crosses FAR behind (z=-5.5), right to left
  const bp = (f / FPS) * Math.PI * 2 * 1.2, bs = Math.sin(bp);
  bgChar.legL.rotation.z = 0.4 * bs; bgChar.legR.rotation.z = 0.4 * Math.sin(bp + Math.PI);
  bgChar.g.position.set(5.0 - (f / (CLIP_FRAMES - 1)) * 2.8, 0, -5.5);
  // birds: fly rightward + flap; clouds drift slowly
  for (const b of birds) {
    b.g.position.x = b.x0 + f * 0.055;
    b.g.position.y = b.y0 + Math.sin(f * 0.25) * 0.3;
    const flap = 0.3 + 0.35 * Math.sin(f * 0.9);
    b.wings[0].rotation.z = -flap; b.wings[1].rotation.z = flap;
  }
  clouds.forEach((c, i) => { c.position.x = [-14, 6, 18][i] + f * 0.008; });
  // camera: slow push-in
  camera.position.lerpVectors(camStart, camEnd, st);
  const lk = new THREE.Vector3().lerpVectors(lookStart, lookEnd, st);
  camera.lookAt(lk);
  renderer.render(scene, camera);
};

// ---------- POSE STILLS (for CHARACTER_REPORT verification) ----------
window.renderPose = (name) => {
  const def = POSE_DEFS[name];
  if (!def) return;
  allWeightsZero();
  for (const [n, tt, w] of def.clips) setAction(n, tt, w);
  evalMixer();
  hero.position.set(def.hero[0], 0, def.hero[1]);
  hero.rotation.y = def.hero[2];
  bgChar.g.position.set(2.5, 0, -5.5);
  bgChar.legL.rotation.z = 0.3; bgChar.legR.rotation.z = -0.3;
  camera.position.set(...def.cam);
  camera.lookAt(...def.look);
  renderer.render(scene, camera);
};

// ---------- DEBUG: tree close-up (temporary, for leaf-density check) ----------
window.renderTree = () => {
  camera.position.set(6.2, 2.6, -1.2); camera.lookAt(3.6, 2.0, -6.5);
  renderer.render(scene, camera);
};

// ---------- BOOT ----------
loadAssets().then(async () => {
  buildWorld();
  await loadHero();
  bgChar = buildBgChar(0x8a3a2e);
  bgChar.g.position.set(5.0, 0, -5.5);
  window.assetReport = { ...window.assetReport, heroAnims: window.heroAnims };
  window.ready = true;
}).catch((e) => { window.err = String(e); });
