// PHASE 4 — SIKKA SCENES (engine-100) — scene system + key stills.
// Script: ~/workspace/shorts/ek-rupya-sikka/script_v3.txt (LOCKED, 17 lines).
// Extends phase3/main.js (golden-hour rig, GLB hero, CLIP_START offsets).
// ONE world, 7 place-sets at origin, only the active set visible per shot.
// 8 roles = 8 fresh loads of hero_boy.glb v8 (independent skeletons/mixers),
// recoloured kurta + simple prop per role. NO character rebuilt from scratch.
// COIN: standalone gold coin mesh (NOT the GLB's bone-scaled coin — that one
// is driven by action keyframes and cannot be placed per shot). The coin
// lerps hand-to-hand along a per-line path with a small arc + spin, so it is
// VISIBLE in every handoff shot. In consequence shots (L9/L10) there is no
// coin — it is inside the gullak; L8 shows it stuck on the gullak lid.
// Timing: VOICE-MAPPED (not word-count). voice_final.wav is 49.59s = 1190f.
// Line boundaries from the raw-file Whisper segments (transcript_raw.json,
// 17 segments, raw 59.16s) uniformly scaled by 49.59/59.02 = 0.8402 to the
// mastered duration (atempo 1.18 + ~0.43s pause trim). Each line's window runs
// to the NEXT line's start (pause included). Per-boundary error is ~±0.2s —
// re-time exactly when line-level timings are measured on the final file.
// Camera: mostly static medium + slow push-in (Gullak camera, NOT orbit).
// Every shot <= 53 frames (2.2s). Hard cuts between shots.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.THREE = THREE; // debug handle (probe scripts)

const W = 1080, H = 1920, FPS = 24, TOTAL_FRAMES = 1190; // voice_final.wav 49.59s
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf0c890, 15, 70); // warm haze at the horizon (fix 2)
const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 300);
window._cam = camera; window._scene = scene; // debug handles (probe scripts)

// ---------- LIGHT RIG (phase3 golden hour) ----------
const sun = new THREE.DirectionalLight(0xffb36b, 3.2);
sun.position.set(16, 5, 8);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 70; sun.shadow.bias = -0.0004;
scene.add(sun);
const hemi = new THREE.HemisphereLight(0xcfd8e8, 0x6a4a30, 0.55); // cooler sky fill for the blue morning sky (fix 2)
scene.add(hemi);
const rim = new THREE.DirectionalLight(0xffd9a0, 1.1);
rim.position.set(-6, 4, -6); scene.add(rim);
const boardFill = new THREE.PointLight(0xffe0b0, 12, 6, 1.6);
boardFill.position.set(0.55, 2.2, -0.1); scene.add(boardFill);
// Dusk variant (L13, shaam 7 baje) — swapped in per shot.
const LIGHT_DAY = { sun: 0xffb36b, sunI: 3.2, hemiI: 0.55, fog: 0xf0c890 };
const LIGHT_DUSK = { sun: 0xff8a4a, sunI: 2.1, hemiI: 0.4, fog: 0xe88a5a };
function applyLight(L) {
  sun.color.setHex(L.sun); sun.intensity = L.sunI;
  hemi.intensity = L.hemiI; scene.fog.color.setHex(L.fog);
}

// ---------- TEXTURES (phase3 JPGs + procedural fallback) ----------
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
const skyGolden = skyTex('#4a9ec8', '#ffd27a', '#ffb36b'); // morning: soft blue overhead -> gold horizon (fix 2)
const buildingTex = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#b98a5e'; g.fillRect(0, 0, w, h);
  for (let y = 40; y < h - 40; y += 70) for (let x = 30; x < w - 30; x += 60) {
    g.fillStyle = Math.random() < 0.3 ? '#ffd27a' : '#3a2a1e';
    g.fillRect(x, y, 34, 44);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, 34, 6);
  }
}, 1, 1);
// Board texture: hero text, always readable (emissive), fully inside frame.
// Font auto-fits: long titles (SABZI THELA) shrink instead of overflowing.
function boardTexture(main, sub) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#f2c14e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7a3a10'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#7a1e08'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 92;
    g.font = `bold ${fs}px sans-serif`;
    while (g.measureText(main).width > w - 40 && fs > 34) { fs -= 4; g.font = `bold ${fs}px sans-serif`; }
    g.fillText(main, w / 2, sub ? h / 2 - 28 : h / 2);
    if (sub) {
      let fs2 = 46;
      g.font = `bold ${fs2}px sans-serif`;
      while (g.measureText(sub).width > w - 40 && fs2 > 24) { fs2 -= 4; g.font = `bold ${fs2}px sans-serif`; }
      g.fillStyle = '#3a2a1e'; g.fillText(sub, w / 2, h - 52);
    }
  });
}
function coinTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffcf3f'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.strokeStyle = '#a86a00'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke();
    // The cylinder cap UVs contribute NO rotation (round-5 probe: with a
    // +90 deg pre-rotation the glyphs rendered 90 deg CW, text-up pointing
    // RIGHT), so the artwork is drawn unrotated — '₹1' reads horizontally.
    g.save(); g.translate(128, 128);
    g.fillStyle = '#7a4a00'; g.font = 'bold 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('₹1', 0, 0); g.restore();
  });
}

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
// Wide sign texture for the shop GLB's own sign_board (3.4 x 0.6 m, ~5.7:1).
function signTexture(main, sub) {
  return canvasTex(1024, 192, (g, w, h) => {
    g.fillStyle = '#f2e8c8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7a3a10'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#7a1e08'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 104;
    g.font = `bold ${fs}px sans-serif`;
    while (g.measureText(main).width > w - 60 && fs > 40) { fs -= 4; g.font = `bold ${fs}px sans-serif`; }
    g.fillText(main, w / 2, sub ? 74 : h / 2);
    if (sub) {
      let fs2 = 52;
      g.font = `bold ${fs2}px sans-serif`;
      while (g.measureText(sub).width > w - 60 && fs2 > 26) { fs2 -= 4; g.font = `bold ${fs2}px sans-serif`; }
      g.fillStyle = '#3a2a1e'; g.fillText(sub, w / 2, 152);
    }
  });
}
// Wide sign board hung on the shop front (own plane — UVs we control).
// NOTE: painting the GLB's sign_board mesh does NOT work — its box UVs are
// rotated, so the texture renders as red/white stripes (round-3 bug). The
// GLB sign stays blank cream behind this board.
function makeSignBoard(parent, main, sub, x, y, z, w = 3.3, h = 0.58) {
  const tex = signTexture(main, sub);
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.04), std({ color: 0x5f3d22, roughness: 0.9 }));
  back.castShadow = true; g.add(back);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3 }));
  face.position.z = 0.025; g.add(face);
  return g;
}
function makeBoard(parent, main, sub, x, y, z, w = 1.5, h = 0.75) {
  const tex = boardTexture(main, sub);
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.05), std({ color: 0x5f3d22, roughness: 0.9 }));
  back.castShadow = true; g.add(back);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 }));
  face.position.z = 0.03; g.add(face);
  return g;
}

// ---------- ASSET LOAD ----------
const texReport = {};
const assetInfo = { tree: false, shop: false, birch: false };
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
  // Sapling street tree (phase3 pattern: GLB ships without materials).
  try {
    const gltf = await new GLTFLoader().loadAsync('models/sapling_default.glb');
    const bark = std({ color: 0x5a3a22, roughness: 1 });
    const leaf = std({ color: 0x5a8a35, roughness: 1, side: THREE.DoubleSide });
    gltf.scene.traverse((o) => {
      if (o.isMesh) { o.material = /leav/i.test(o.name) ? leaf : bark; o.castShadow = true; o.receiveShadow = true; }
    });
    gltf.scene.scale.setScalar(0.26);
    gltf.scene.position.set(3.6, 0, -6.5);
    gltf.scene.traverse((o) => { if (o.isMesh && /leav/i.test(o.name)) o.scale.setScalar(1.35); });
    scene.add(gltf.scene);
    assetInfo.tree = true;
  } catch (e) { assetInfo.tree = String(e); }
  window.assetReport = { textures: texReport, assets: assetInfo, fps: FPS, frames: TOTAL_FRAMES };
}

// ---------- SHARED WORLD ----------
let clouds = [], birds = [];
function buildWorld() {
  const T = window._tex;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), std({ map: T.dirt, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const pathTex = T.dirt.clone(); pathTex.repeat.set(2, 10); pathTex.needsUpdate = true;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 40),
    std({ map: pathTex, roughness: 1, color: 0xd8b98a }));
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, -6); path.receiveShadow = true; scene.add(path);
  for (const gx of [-3.4, 3.4]) {
    const verge = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 40), std({ map: T.grass, roughness: 1 }));
    verge.rotation.x = -Math.PI / 2; verge.position.set(gx, 0.005, -6); verge.receiveShadow = true; scene.add(verge);
  }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(130, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyGolden, side: THREE.BackSide, fog: false }));
  scene.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
  sunDisc.position.set(20, 12, -90); sunDisc.lookAt(0, 2, 10); scene.add(sunDisc);
  // Clouds (fix 2): flat, wide, white puffs — not beige blobs. 5 groups, each
  // a row of overlapping spheres, stretched horizontally, soft white.
  const cloudMat = std({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.95 });
  for (const [cx, cy, cz, s] of [[-16, 17, -42, 1.8], [5, 20, -58, 2.4], [19, 15, -36, 1.3], [-6, 13, -30, 1.1], [12, 22, -48, 1.6]]) {
    const cl = new THREE.Group(); cl.position.set(cx, cy, cz); cl.scale.setScalar(s); scene.add(cl);
    for (const [ox, oy, oz, r] of [[0, 0, 0, 2.0], [2.4, -0.25, 0, 1.5], [-2.4, -0.3, 0, 1.4], [1.1, 0.45, 0, 1.2], [-1.2, 0.4, 0, 1.1], [3.6, -0.4, 0, 1.0]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat);
      b.position.set(ox, oy, oz); b.scale.set(1.5, 0.42, 0.9); cl.add(b);
    }
    clouds.push(cl);
  }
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
  const bMatA = std({ map: buildingTex, roughness: 0.95 });
  const bMatB = std({ map: T.brick, roughness: 0.95 });
  const bMatC = std({ map: T.concrete, roughness: 0.95, color: 0xc9a06a });
  const bMats = [bMatA, bMatB, bMatC, bMatA, bMatB, bMatC];
  [[-16, 3, -38, 7, 6, 5], [-6, 4.5, -44, 8, 9, 6], [6, 3.5, -40, 7, 7, 5],
   [16, 5, -46, 9, 10, 6], [-24, 2, -32, 6, 4, 5], [24, 2.5, -34, 6, 5, 5]]
    .forEach(([bx, by, bz, bw, bh, bd], i) => { const b = box(bw, bh, bd, bx, by, bz, bMats[i]); b.castShadow = false; });
  const stoneMat = std({ color: 0x7a6a55, roughness: 1 });
  for (const [sx, sz, sr] of [[-2.5, 3.5, 0.22], [-1.2, 4.2, 0.16], [1.8, 3.0, 0.25], [2.4, 3.8, 0.18], [-0.3, 4.4, 0.14]]) {
    sph(sr, sx, sr * 0.5, sz, stoneMat).scale.y = 0.6;
  }
  // FOREGROUND FILL (fix 1): the bottom 35-40% of every frame was empty dirt.
  // Grass tufts, stones, clay pots, a basket, a crate and flowers across the
  // visible foreground. NOTE: the 9:16 frame is NARROW — at z=2 only |x|<~1.1
  // is in frame, at z=0 only |x|<~1.6 — so the fill sits ON the path edges
  // and the centre-bottom strip (x -2.5..2.5, z -2..2.5), NOT out at |x|>3
  // where it is invisible (round-1 mistake: fill at |x| 2.6-5 never showed).
  // All bases ON the ground, all short enough never to hide a character
  // (max ~0.5 tall). Seeded RNG: identical layout in every render.
  {
    let seed = 1234567;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const tuftMatA = std({ color: 0x4a7a28, roughness: 1 });
    const tuftMatB = std({ color: 0x6a9a35, roughness: 1 });
    const grassTuft = (x, z, s) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
      for (let i = 0; i < 5; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.22, 5), i % 2 ? tuftMatA : tuftMatB);
        c.position.set((rnd() - 0.5) * 0.14, 0.11, (rnd() - 0.5) * 0.14);
        c.rotation.set((rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7);
        c.castShadow = true; g.add(c);
      }
    };
    // tufts: dense along the path edges (the visible foreground sides) ...
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      grassTuft(side * (1.9 + rnd() * 0.7), -2 + rnd() * 4.4, 0.8 + rnd() * 0.7);
    }
    // ... and a band across the centre-bottom strip (the very bottom of frame)
    for (let i = 0; i < 14; i++) grassTuft((rnd() - 0.5) * 2.0, 1.2 + rnd() * 1.3, 0.7 + rnd() * 0.6);
    // stones scattered ON the path (small pebbles, flat — not boulders)
    for (let i = 0; i < 18; i++) {
      const r = 0.05 + rnd() * 0.06;
      sph(r, (rnd() - 0.5) * 3.4, r * 0.4, -0.5 + rnd() * 3.0, stoneMat).scale.y = 0.4;
    }
    // clay pots (terracotta) + a basket + a crate at the mid-ground sides (in frame at z<0)
    const potMat = std({ color: 0xa85a30, roughness: 0.9 });
    for (const [px, pz, pr] of [[-2.4, -0.6, 0.26], [2.5, -1.2, 0.22], [-2.2, 1.4, 0.18]]) {
      cyl(pr, pr * 0.7, pr * 1.5, px, pr * 0.75, pz, potMat, 14);
      cyl(pr * 0.85, pr * 0.85, 0.05, px, pr * 1.5, pz, std({ color: 0x7a3a20, roughness: 1 }), 14);
    }
    const basketMat = std({ color: 0x9a7a4a, roughness: 1 });
    cyl(0.3, 0.24, 0.32, 2.3, 0.16, 0.6, basketMat, 14);
    cyl(0.32, 0.32, 0.04, 2.3, 0.33, 0.6, std({ color: 0x7a5a30, roughness: 1 }), 14);
    box(0.55, 0.4, 0.55, -2.4, 0.2, 0.8, std({ map: T.wood, roughness: 0.85 }));
    // flowers: tiny stems + coloured heads, along the path edges
    const flowerCols = [0xe85a8a, 0xffd21e, 0xf2e8d0, 0xc25a8a];
    for (let i = 0; i < 12; i++) {
      const fx = (i % 2 ? 1 : -1) * (1.6 + rnd() * 0.6);
      const fz = -0.5 + rnd() * 2.4;
      cyl(0.012, 0.012, 0.28, fx, 0.14, fz, std({ color: 0x3a6a28, roughness: 1 }), 6);
      sph(0.05, fx, 0.3, fz, std({ color: flowerCols[i % 4], roughness: 0.7 }), 8, 6);
    }
  }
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

// ---------- THE COIN (standalone, hand-to-hand) ----------
let coin;
function buildCoin() {
  const tex = coinTexture();
  const gold = std({ color: 0xffc93c, roughness: 0.25, metalness: 0.85, emissive: 0x442200, emissiveIntensity: 0.5 });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.7, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 });
  const geo = new THREE.CylinderGeometry(0.13, 0.13, 0.025, 28);
  coin = new THREE.Mesh(geo, [gold, face, face]);
  coin.rotation.x = Math.PI / 2; // faces face the camera (+z)
  coin.castShadow = true;
  scene.add(coin);
  window._coin = coin; // debug handle (probe scripts)
}

// ---------- GULLAK (hero prop, beej set) — a proper PIGGY BANK on a counter ----------
// Round body, snout + nostrils, ears, coin slot on top, little legs, curled
// tail, eyes — so it reads as a piggy bank, not a red capsule (fix 3).
// Faces the camera (+Z). Slot on the top-front; hinged lid on the top-back
// (closed = flat, opens L11). Gullak is HIDDEN until the drop beat (fix 9).
let gullakLid = null, gullakSlot = null, gullakGroup = null;
function buildGullak(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  gullakGroup = g;
  const red = std({ color: 0xc22a1e, roughness: 0.45 });
  const dark = std({ color: 0x7a1a10, roughness: 0.6 });
  const pink = std({ color: 0xe88a7a, roughness: 0.6 });
  // round body: sphere, slightly squashed + elongated front-back, base ON counter
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.30, 24, 18), red);
  body.scale.set(1, 0.85, 1.12); body.position.y = 0.26; body.castShadow = true; body.receiveShadow = true; g.add(body);
  // snout on the front (+Z, toward camera) + nostrils
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.07, 16), pink);
  snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.30, 0.32); snout.castShadow = true; g.add(snout);
  for (const nx of [-0.035, 0.035]) sph(0.012, nx, 0.30, 0.36, dark, 8, 6, g);
  // eyes on the front, above the snout
  for (const ex of [-0.11, 0.11]) sph(0.022, ex, 0.42, 0.28, dark, 10, 8, g);
  // ears: two small cones on top, tilted outward
  for (const ex of [-0.14, 0.14]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 4), red);
    ear.position.set(ex, 0.48, 0.02); ear.rotation.z = -ex * 1.2; ear.castShadow = true; g.add(ear);
  }
  // coin slot: dark slit on the top-front (NOT under the lid)
  gullakSlot = box(0.18, 0.02, 0.045, 0, 0.52, 0.08, dark, g);
  // tail: small curled torus at the back
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 16), pink);
  tail.position.set(0, 0.28, -0.34); tail.castShadow = true; g.add(tail);
  // legs: 4 short stubs so the body never floats
  for (const fx of [-0.16, 0.16]) for (const fz of [-0.14, 0.14])
    cyl(0.045, 0.05, 0.08, fx, 0.04, fz, dark, 10, g);
  // lid: hinged flap on the top-back, closed = flat on the back half
  gullakLid = new THREE.Group(); gullakLid.position.set(0, 0.52, -0.16); g.add(gullakLid);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.22), dark);
  lid.position.set(0, 0.015, 0.09); lid.castShadow = true; gullakLid.add(lid);
  return g;
}

// ---------- PLACE SETS (one group each, only the active one visible) ----------
const sets = {};
let timePlaqueSubah = null, timePlaqueShaam = null;
function newSet(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); sets[name] = g; return g; }

async function buildSets() {
  const T = window._tex;
  // ---- CHAI (chai ki dukaan) ----
  {
    const s = newSet('chai');
    try {
      const shop = await new GLTFLoader().loadAsync('models/indian_shop_building.glb');
      // GLB front faces +Y in Blender = -Z in glTF: rotate PI so the shop
      // opening + awning + sign face the camera (+Z). Without this we only
      // ever saw the blank back wall (round-1/2 bug).
      shop.scene.position.set(-0.8, 0, -6.2); shop.scene.rotation.y = Math.PI;
      shop.scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = true;
          // The GLB's own sign_board keeps a solid cream face: the painted
          // texture on its rotated box UVs rendered as a red/white striped
          // smear (round-3 bug). Our own plane board carries the text.
          if (o.name === 'sign_board') o.material = std({ color: 0xf2e8c8, roughness: 0.7 });
        }
      });
      s.add(shop.scene); assetInfo.shop = true;
    } catch (e) { assetInfo.shop = String(e); }
    // own sign board on the shop front (GLB sign stays blank behind it)
    makeSignBoard(s, 'CHAI', '₹5 — GARAM', -0.8, 3.35, -3.78);
    // counter in front of the shop opening + kettle + cups (bases on counter)
    box(2.2, 0.9, 0.7, -1.6, 0.45, -3.4, std({ map: T.wood, roughness: 0.8 }), s);
    cyl(0.14, 0.18, 0.3, -1.9, 1.05, -3.4, std({ color: 0x3a3a3a, roughness: 0.35, metalness: 0.7 }), 16, s); // kettle
    cyl(0.03, 0.03, 0.16, -1.72, 1.2, -3.4, std({ color: 0x3a3a3a, roughness: 0.4, metalness: 0.6 }), 8, s); // spout
    for (const cx of [-1.3, -1.1, -0.9]) cyl(0.05, 0.04, 0.09, cx, 0.95, -3.3, std({ color: 0xf2e8d0, roughness: 0.5 }), 10, s);
    // time plaques (only one visible per shot): L3 subah / L13 shaam — hang in
    // the shop opening, CENTRED between the two characters' heads (x=0) so no
    // head ever occludes the text (round-3 bug: plaque at x=-0.8 hid "7" behind tum).
    timePlaqueSubah = makeBoard(s, 'SUBAH', '7 BAJE', 0, 2.05, -3.55, 1.2, 0.55);
    timePlaqueShaam = makeBoard(s, 'SHAAM', '7 BAJE', 0, 2.05, -3.55, 1.2, 0.55);
    timePlaqueShaam.visible = false;
    // stool the chai wala stands by + a crate of cups
    cyl(0.22, 0.22, 0.06, 1.5, 0.45, -2.8, std({ map: T.wood, roughness: 0.8 }), 14, s);
    cyl(0.05, 0.05, 0.42, 1.5, 0.21, -2.8, std({ color: 0x5f3d22, roughness: 0.9 }), 8, s);
    box(0.5, 0.4, 0.5, 1.9, 0.2, -3.8, std({ map: T.wood, roughness: 0.8 }), s);
  }
  // ---- DOODH (milk cans) ----
  {
    const s = newSet('doodh');
    const steel = std({ color: 0xc8c8c8, roughness: 0.25, metalness: 0.85 });
    for (const [cx, cz, h] of [[-1.8, -2.6, 0.62], [-1.2, -2.8, 0.55], [1.9, -2.7, 0.62]]) {
      cyl(0.22, 0.24, h, cx, h / 2, cz, steel, 18, s);
      cyl(0.12, 0.16, 0.1, cx, h + 0.05, cz, steel, 14, s); // lid
    }
    box(1.6, 0.5, 0.8, 1.9, 0.25, -3.4, std({ map: T.wood, roughness: 0.8 }), s); // crate bench
    for (const cx of [1.6, 1.9, 2.2]) cyl(0.05, 0.04, 0.12, cx, 0.56, -3.4, std({ color: 0xf2e8d0, roughness: 0.5 }), 10, s);
    makeBoard(s, 'DOODH', 'TAZA — ₹20/L', 0, 2.5, -4.6, 1.7, 0.85);
    box(4.4, 3.0, 0.3, 0, 1.5, -5.4, std({ map: T.brick, roughness: 0.95 }), s); // back wall
    box(4.6, 0.22, 1.0, 0, 3.05, -5.0, std({ color: 0x2a6a8a, roughness: 0.7 }), s); // awning
  }
  // ---- KHET (field) ----
  {
    const s = newSet('khet');
    const field = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), std({ map: T.grass, roughness: 1, color: 0x9a8a5a }));
    field.rotation.x = -Math.PI / 2; field.position.set(0, 0.02, -3); field.receiveShadow = true; s.add(field);
    // Crop plants (fix 6): a stem + leaves + a golden grain head — not plain cones.
    const stemMat = std({ color: 0x4a7a28, roughness: 1 });
    const leafMat = std({ color: 0x6a9a35, roughness: 1 });
    const grainMat = std({ color: 0xd8a83a, roughness: 0.9 });
    const cropPlant = (x, z, h) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); s.add(g);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, h, 6), stemMat);
      stem.position.y = h / 2; stem.castShadow = true; g.add(stem);
      for (const [lx, lz, la] of [[-0.09, 0, 0.7], [0.09, 0, -0.7], [0, 0.09, 0.7]]) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 4), leafMat);
        leaf.position.set(lx, h * 0.45, lz); leaf.rotation.z = la; leaf.castShadow = true; g.add(leaf);
      }
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 4, 8), grainMat);
      head.position.y = h + 0.06; head.castShadow = true; g.add(head);
    };
    for (const rz of [-2.2, -3.4, -4.6]) for (let i = 0; i < 6; i++) {
      cropPlant(-2.5 + i * 1.0, rz, 0.55 + (i % 2) * 0.15);
    }
    for (const px of [-3.4, -1.7, 0, 1.7, 3.4]) box(0.08, 0.9, 0.08, px, 0.45, -1.4, std({ color: 0x5f3d22, roughness: 1 }), s);
    box(7.0, 0.06, 0.06, 0, 0.8, -1.4, std({ color: 0x5f3d22, roughness: 1 }), s);
    try {
      const birch = await new GLTFLoader().loadAsync('models/tree_birch.glb');
      const bark = std({ color: 0xd8d0c0, roughness: 1 });
      const leaf = std({ color: 0x6a9a40, roughness: 1, side: THREE.DoubleSide });
      birch.scene.traverse((o) => {
        if (o.isMesh) { o.material = /leav/i.test(o.name) ? leaf : bark; o.castShadow = true; o.receiveShadow = true; }
      });
      birch.scene.position.set(4.4, 0, -6.0); s.add(birch.scene); assetInfo.birch = true;
    } catch (e) { assetInfo.birch = String(e); }
    makeBoard(s, 'KHET', 'GEHUN — HARVEST', -0.3, 2.55, -4.8, 1.6, 0.8); // shifted left/up: kisan's turban hid the final T (round-4 bug)
  }
  // ---- BEEJ (seed shop + GULLAK on counter) ----
  {
    const s = newSet('beej');
    try {
      const shop = await new GLTFLoader().loadAsync('models/indian_shop_building.glb');
      shop.scene.position.set(-0.8, 0, -6.2); shop.scene.rotation.y = Math.PI; // front faces camera (see chai set)
      shop.scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = true;
          if (o.name === 'sign_board') o.material = std({ color: 0xf2e8c8, roughness: 0.7 });
        }
      });
      s.add(shop.scene);
    } catch (e) { /* shop already reported in chai set */ }
    // own sign board on the shop front (GLB sign stays blank behind it)
    makeSignBoard(s, 'BEEJ', '₹10 — PACKET', -0.8, 3.35, -3.78);
    box(2.2, 0.9, 0.7, 0.4, 0.45, -2.6, std({ map: T.wood, roughness: 0.8 }), s); // counter
    // beej packets on the counter front edge (fix 9): beej PRESENTS them in L2
    for (const [px, pc] of [[0.15, 0x4a7a2e], [0.45, 0x7a9a2e], [0.75, 0xc2a020]]) {
      box(0.18, 0.14, 0.05, px, 0.97, -2.32, std({ color: pc, roughness: 0.7 }), s);
    }
    // Sacks (fix 6): a tapered body + a cinched top (tied) + a seam ring —
    // not plain balls.
    const sackMat = std({ color: 0xb89a6a, roughness: 1 });
    const sackDark = std({ color: 0x8a6a42, roughness: 1 });
    // kept clear of BOTH frame edges (round-3: left sack half-cut at x=-1.9;
    // round-4: right sack half-cut at x=2.0)
    for (const [sx, sz] of [[-1.5, -2.6], [-0.9, -2.9], [1.6, -2.7]]) {
      const g = new THREE.Group(); g.position.set(sx, 0, sz); s.add(g);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.5, 14), sackMat);
      body.position.y = 0.25; body.castShadow = true; body.receiveShadow = true; g.add(body);
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.015, 8, 20), sackDark);
      seam.rotation.x = Math.PI / 2; seam.position.y = 0.28; g.add(seam);
      const cinch = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.20, 0.16, 12), sackMat);
      cinch.position.y = 0.56; cinch.castShadow = true; g.add(cinch);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), sackDark);
      knot.position.y = 0.66; knot.castShadow = true; g.add(knot);
    }
    box(0.5, 0.4, 0.5, 2.2, 0.2, -3.4, std({ map: T.wood, roughness: 0.8 }), s);
    buildGullak(s, 0.55, 0.9, -2.6); // gullak ON the counter (base touches)
  }
  // ---- SABZI (EMPTY thela — built from primitives, NO goods) ----
  {
    const s = newSet('sabzi');
    const thela = new THREE.Group(); thela.position.set(0.3, 0, -1.2); s.add(thela);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.1), std({ map: T.wood, roughness: 0.85 }));
    bed.position.y = 0.78; bed.castShadow = true; bed.receiveShadow = true; thela.add(bed);
    // Spoked wheels (fix 6): a rim (torus) + 3 full-diameter spokes + a thick
    // hub — not flat discs.
    const wheelMat = std({ color: 0x2a2a2a, roughness: 0.9 });
    const spokeMat = std({ color: 0x6a4a28, roughness: 0.9 });
    for (const sx of [-1, 1]) {
      const wheel = new THREE.Group(); wheel.position.set(sx * 0.75, 0.30, 0); thela.add(wheel);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 10, 24), wheelMat);
      rim.rotation.y = Math.PI / 2; rim.castShadow = true; wheel.add(rim);
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), spokeMat);
        sp.rotation.x = (i * Math.PI) / 3; sp.castShadow = true; wheel.add(sp);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12), std({ map: T.wood, roughness: 0.8 }));
      hub.rotation.z = Math.PI / 2; hub.castShadow = true; wheel.add(hub);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.3), std({ color: 0x5f3d22, roughness: 0.9 }));
    rail.position.set(-0.95, 0.85, 0); rail.castShadow = true; thela.add(rail);
    // two pull handles, angled from the bed front down to the ground (ends touch ground)
    for (const hx of [-0.55, 0.55]) {
      const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 8), std({ color: 0x5f3d22, roughness: 0.9 }));
      hd.rotation.x = -0.71; hd.position.set(hx, 0.42, 0.85); hd.castShadow = true; thela.add(hd);
    }
    // two dry leaves on the empty bed — proof it is empty, not missing
    const leafMat = std({ color: 0x8a7a3a, roughness: 1 });
    for (const [lx, lz] of [[-0.4, -0.2], [0.3, 0.25]]) {
      const lf = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), leafMat);
      lf.rotation.x = -Math.PI / 2; lf.position.set(lx, 0.85, lz); thela.add(lf);
    }
    makeBoard(s, 'SABZI THELA', 'KHAALI — 0 BIKA', 0, 2.6, -4.6, 1.9, 0.85);
    box(4.4, 3.0, 0.3, 0, 1.5, -5.4, std({ map: T.brick, roughness: 0.95 }), s);
  }
  // ---- DARZI (tailor shop) ----
  {
    const s = newSet('darzi');
    box(2.0, 0.85, 0.9, -0.6, 0.425, -2.6, std({ map: T.wood, roughness: 0.8 }), s); // table
    const clothCols = [0xc23b2e, 0x2a6a8a, 0xe8a020, 0x4a7a2e];
    clothCols.forEach((c, i) => {
      const r = cyl(0.09, 0.09, 0.9, -1.3 + i * 0.45, 1.0, -2.6, std({ color: c, roughness: 0.7 }), 12, s);
      r.rotation.z = Math.PI / 2;
    });
    // half-sewn kurta on the table (flat shape, base ON the table)
    box(0.5, 0.05, 0.7, 0.3, 0.9, -2.5, std({ color: 0x6a4a8a, roughness: 0.8 }), s);
    box(0.16, 0.05, 0.2, 0.3, 0.95, -2.1, std({ color: 0x6a4a8a, roughness: 0.8 }), s);
    box(4.4, 3.0, 0.3, 0, 1.5, -5.4, std({ map: T.brick, roughness: 0.95 }), s);
    box(4.6, 0.22, 1.0, 0, 3.05, -5.0, std({ color: 0x7a2a5a, roughness: 0.7 }), s);
    makeBoard(s, 'DARZI', 'KURTA — SILAI', 0, 2.5, -4.6, 1.6, 0.8);
    box(0.45, 0.35, 0.45, 2.2, 0.175, -3.4, std({ map: T.wood, roughness: 0.8 }), s); // stool
  }
  // ---- DHOBI (wash ghat) ----
  {
    const s = newSet('dhobi');
    const water = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.2),
      std({ color: 0x3a7a9a, roughness: 0.15, metalness: 0.3 }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.03, -2.8); water.receiveShadow = true; s.add(water);
    for (const [sx, sz] of [[-1.6, -1.6], [-0.5, -1.7], [0.7, -1.6], [1.8, -1.7]]) {
      box(0.9, 0.25, 0.6, sx, 0.125, sz, std({ map: T.concrete, roughness: 1 }), s); // wash slabs
    }
    // clothes line: two poles (bases on ground) + line + 3 cloths hanging
    for (const px of [-2.2, 2.2]) cyl(0.05, 0.06, 2.2, px, 1.1, -4.2, std({ color: 0x5f3d22, roughness: 1 }), 8, s);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 4.4, 6), std({ color: 0x3a2a1e, roughness: 1 }));
    line.rotation.z = Math.PI / 2; line.position.set(0, 2.15, -4.2); s.add(line);
    const clothCols = [0xe8e0c8, 0xc23b2e, 0x2a6a8a];
    clothCols.forEach((c, i) => {
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.8),
        std({ color: c, roughness: 0.9, side: THREE.DoubleSide }));
      cl.position.set(-1.4 + i * 1.4, 1.72, -4.2); cl.castShadow = true; s.add(cl);
    });
    cyl(0.16, 0.13, 0.35, 2.4, 0.175, -1.2, std({ color: 0x8a2a2a, roughness: 0.6 }), 14, s); // bucket
    // Board up + left (fix 10): the dhobi's raised arm covered the text at
    // ~26.5s. Now it hangs above his arm's reach, left of his head.
    makeBoard(s, 'DHOBI GHAT', 'KAPDE — DHULAI', -0.9, 2.95, -5.0, 1.9, 0.85);
  }
}

// ---------- ROLES: 8 variants of the ONE rig (fresh load each = own skeleton) ----------
const ROLE_DEFS = {
  tum:   { kurta: 0x2e5fa3, props: [] },
  chai:  { kurta: 0xc25e1e, props: ['moustache', 'apron'] },
  doodh: { kurta: 0xe8e2d0, props: ['cap'] },
  kisan: { kurta: 0x4a7a2e, props: ['pagdi', 'gamchha'] },
  beej:  { kurta: 0x7a2a2e, props: ['pagdi', 'moustache'] },
  sabzi: { kurta: 0x2a7a6a, props: ['cap'] },
  darzi: { kurta: 0x6a4a8a, props: ['tape'] },
  dhobi: { kurta: 0x5a6a7a, props: ['towel'] },
};
const roles = {};
const CLIP_START = { Walk: 1 / 30, Worry: 41 / 30, Smile: 81 / 30, Point: 121 / 30, Wave: 161 / 30, Idle: 191 / 30 };
const CLIP_SPAN = 0.967;
function clipTime(role, name, t) {
  const c = role.clips[name];
  if (!c) return 0;
  const start = CLIP_START[name] || 0;
  const d = c.clip.duration;
  if (name === 'Walk') return start + (((t % 1.0) + 1.0) % 1.0);
  if (name === 'Wave') {
    const raise = 7 / 30;
    if (t < raise) return start + t;
    return start + raise + ((t - raise) % (CLIP_SPAN - raise));
  }
  return Math.min(start + t, d - 0.02);
}
function setRoleAction(role, name, t, w) {
  const c = role.clips[name];
  if (!c) return;
  c.act.time = clipTime(role, name, t);
  c.act.setEffectiveWeight(w);
}
// POSE CACHE (fix 7/4): a hold pose (Idle/Smile/Worry/Point) is evaluated ONCE
// via the mixer and the resulting bone transforms + morphs are cached; every
// later frame restores the cached pose instead of re-evaluating. This makes a
// hold pose IDENTICAL on every frame of a shot — no mid-shot pose cycling,
// no back-turns — while Walk/Wave keep playing (time-varying, NOT cached).
// The cached pose is the one verified in the local stills (the first frame
// of a shot is correct in the delivered video too), so restoring it is safe.
function capturePose(role) {
  const bones = {};
  for (const [n, b] of Object.entries(role.bones)) {
    bones[n] = {
      p: [b.position.x, b.position.y, b.position.z],
      q: [b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w],
      s: [b.scale.x, b.scale.y, b.scale.z],
    };
  }
  const morphs = [];
  role.group.traverse((o) => {
    if (o.isMesh && o.morphTargetInfluences) morphs.push({ m: o, v: Array.from(o.morphTargetInfluences) });
  });
  return { bones, morphs };
}
function restorePose(role, snap) {
  for (const [n, t] of Object.entries(snap.bones)) {
    const b = role.bones[n]; if (!b) continue;
    b.position.set(t.p[0], t.p[1], t.p[2]);
    b.quaternion.set(t.q[0], t.q[1], t.q[2], t.q[3]);
    b.scale.set(t.s[0], t.s[1], t.s[2]);
  }
  for (const { m, v } of snap.morphs) for (let i = 0; i < v.length; i++) m.morphTargetInfluences[i] = v[i];
}
function rolePose(role, name, t) {
  const isHold = !(name === 'Walk' || name === 'Wave');
  if (isHold && role.poseCache && role.poseCache[name]) {
    restorePose(role, role.poseCache[name]);
    return;
  }
  for (const n of Object.keys(role.clips)) role.clips[n].act.setEffectiveWeight(0);
  // Hold poses (Idle/Smile/Worry/Point) are evaluated at t=0.5s — the held
  // expression. Evaluating at the clip END (t=30s+) shows the wrong mouth
  // (Smile ends with mouthOpen). Only Walk/Wave need continuous time.
  const tt = isHold ? 0.5 : t;
  setRoleAction(role, name, tt, 1);
  role.mixer.update(0);
  // Hide the GLB's OWN coin (bone-scaled; visible in Smile): our standalone
  // coin is the only coin. Without this the two overlap in the raised hand
  // and the small GLB coin reads as a gold ring (round-4 bug).
  if (role.bones['coin']) role.bones['coin'].scale.setScalar(0.001);
  // ARM TUCK (fix 5): hanging forearms read DETACHED — the forearm bends away
  // from the sleeve and the hand ball floats beside the kurta. Tuck the upper
  // arms inward (Blender raise axis 0 -> three.js rotation.x; L inward is -,
  // R inward is +) and straighten the forearm bend (Blender euler[2] -> three
  // rotation.y) on the hanging-arm poses. Small angles only, verified by eye.
  const tuck = (name === 'Idle' || name === 'Worry') ? 0.18 : 0.08;
  const uaL = role.bones['upper_armL'], uaR = role.bones['upper_armR'];
  if (uaL) uaL.rotation.x -= tuck;
  if (uaR) uaR.rotation.x += tuck;
  if (name === 'Idle' || name === 'Worry') {
    const faL = role.bones['forearmL'], faR = role.bones['forearmR'];
    if (faL) faL.rotation.y += 0.12;
    if (faR) faR.rotation.y += 0.12;
  }
  if (isHold) {
    role.poseCache = role.poseCache || {};
    role.poseCache[name] = capturePose(role);
  }
}
// FACING CORRECTION (fix 4): if a clip turns the head away from the staged
// direction (the delivered video's freeze beat showed the sabzi wala's back),
// rotate the whole group so the head faces the staged direction again.
// No-op when the clip does not turn the head (the normal case). Only for
// hold poses — Walk/Wave keep their natural head movement.
const _headQ = new THREE.Quaternion();
const _headFwd = new THREE.Vector3();
function correctFacing(role, desiredRot) {
  const head = role.bones['head'];
  if (!head) return;
  role.group.updateWorldMatrix(true, true);
  head.getWorldQuaternion(_headQ);
  _headFwd.set(1, 0, 0).applyQuaternion(_headQ);
  const actualYaw = Math.atan2(_headFwd.x, _headFwd.z);
  const expectedYaw = Math.PI / 2 + desiredRot;
  let err = expectedYaw - actualYaw;
  while (err > Math.PI) err -= 2 * Math.PI;
  while (err < -Math.PI) err += 2 * Math.PI;
  if (Math.abs(err) > 0.02) role.group.rotation.y += err;
}
// PUPIL CENTRING (fix 5): the pupils are fixed meshes (children of Rig, not
// of the eye bones) that point along the head's forward (+X local), so in 3/4
// shots they read as looking sideways. Each frame, shift each pupil
// (eye_dark mesh) around its eye-white centre so it points at the camera.
const _pupilDir = new THREE.Vector3();
const _pupilWp = new THREE.Vector3();
function centrePupils(role) {
  if (!role || !role.pupils || !role.pupils.length) return;
  role.group.getWorldPosition(_pupilWp);
  _pupilDir.subVectors(camera.position, _pupilWp);
  _pupilDir.y = 0;
  if (_pupilDir.lengthSq() < 1e-6) return;
  _pupilDir.normalize();
  // world -> character local (group rotation.y = rot): rotate by -rot about Y
  const rot = role.group.rotation.y;
  const c = Math.cos(rot), s = Math.sin(rot);
  const lx = _pupilDir.x * c - _pupilDir.z * s;
  const lz = _pupilDir.x * s + _pupilDir.z * c;
  for (const p of role.pupils) {
    const r = Math.hypot(p.pc[0] - p.wc[0], p.pc[2] - p.wc[2]); // offset length (~0.035)
    p.mesh.position.set(p.wc[0] + r * lx - p.pc[0], 0, p.wc[2] + r * lz - p.pc[2]);
  }
}
// Role props — local frame: face looks +X, head centre y≈1.68, neck y≈1.45.
function addRoleProp(group, kind) {
  const cloth = (c) => std({ color: c, roughness: 0.9 });
  if (kind === 'pagdi') {
    // turban: wrapped ring + flat dome + side knot (not a bucket)
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 10, 18), cloth(0xe8a020));
    t.rotation.x = Math.PI / 2; t.position.set(0, 1.80, 0); t.castShadow = true; group.add(t);
    const dome = sph(0.19, 0, 1.83, 0, cloth(0xe8a020), 16, 10, group); dome.scale.y = 0.55;
    sph(0.06, 0, 1.88, -0.14, cloth(0xe8a020), 10, 8, group);
    return t;
  }
  if (kind === 'cap') {
    cyl(0.19, 0.20, 0.08, 0, 1.80, 0, cloth(0xf2e8d0), 16, group);
    box(0.16, 0.02, 0.22, 0.26, 1.77, 0, cloth(0xf2e8d0), group);
    return null;
  }
  // Moustache: TWO small angled tufts tucked right under the nose.
  // A single straight bar across the mouth reads as a SECOND MOUTH next to
  // the smile crescent (round-3 double-mouth bug) — never a straight bar again.
  if (kind === 'moustache') {
    for (const side of [-1, 1]) {
      const m = box(0.018, 0.012, 0.042, 0.202, 1.628, side * 0.028, cloth(0x1a1a1a), group);
      m.rotation.y = -side * 0.35;
    }
    return null;
  }
  if (kind === 'apron') return box(0.02, 0.45, 0.30, 0.26, 0.95, 0, cloth(0xe8e0c8), group);
  if (kind === 'gamchha') {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), cloth(0xc23b2e));
    t.rotation.x = Math.PI / 2; t.position.set(0, 1.45, 0); t.castShadow = true; group.add(t); return t;
  }
  if (kind === 'tape') {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 8, 16), cloth(0xffd21e));
    t.rotation.x = Math.PI / 2; t.position.set(0, 1.42, 0); t.castShadow = true; group.add(t); return t;
  }
  if (kind === 'towel') return box(0.16, 0.05, 0.32, -0.05, 1.52, 0.28, cloth(0x3a7a9a), group);
  return null;
}
async function loadRoles() {
  for (const [name, def] of Object.entries(ROLE_DEFS)) {
    const gltf = await new GLTFLoader().loadAsync('hero_boy.glb');
    const group = gltf.scene;
    group.visible = false;
    const kurtaCol = new THREE.Color(def.kurta);
    const darkCol = kurtaCol.clone().multiplyScalar(0.65);
    group.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          // FLAT HERO (Design A, hero_boy_new.glb): materials are Emission-only,
          // so the GLB exports the colour as emissiveFactor with baseColor BLACK
          // ([0,0,0,1] — verified in the GLB JSON). m.color.copy() would only
          // set the black base colour's tint and leave every role royal blue.
          // Emissive-only (no m.color.copy): the kurta stays perfectly flat
          // like the rest of the hero — copying colour too would add sun-lit
          // diffuse shading on the kurta ALONE. Do NOT load the old v8
          // (Principled) GLB with this code — it needs m.color instead.
          if (m.name === 'kurta') m.emissive.copy(kurtaCol);
          else if (m.name === 'kurta_dark') m.emissive.copy(darkCol);
        }
      }
    });
    for (const p of def.props) addRoleProp(group, p);
    scene.add(group);
    const mixer = new THREE.AnimationMixer(group);
    const clips = {};
    const bones = {};
    group.traverse((o) => { if (o.isBone) bones[o.name] = o; });
    for (const clip of gltf.animations) {
      const act = mixer.clipAction(clip);
      act.play(); act.paused = true;
      clips[clip.name] = { clip, act };
    }
    // PUPILS (fix 5): find the eye_dark / eye_white meshes + their geometry
    // centres (in the character's local space) so centrePupils() can shift
    // each pupil toward the camera. The eye meshes are fixed children of Rig
    // (not of the eye bones), so they are found by material name, not bone.
    const eyeMeshes = { dark: [], white: [] };
    group.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const has = (n) => mats.some((m) => m.name === n);
      if (has('eye_dark') || has('eye_white')) {
        o.geometry.computeBoundingBox();
        const bb = o.geometry.boundingBox;
        const c = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2];
        eyeMeshes[has('eye_dark') ? 'dark' : 'white'].push({ mesh: o, c });
      }
    });
    const pupils = eyeMeshes.dark.map((d) => {
      const w = eyeMeshes.white.find((x) => Math.abs(x.c[2] - d.c[2]) < 0.05);
      return w ? { mesh: d.mesh, pc: d.c, wc: w.c } : null;
    }).filter(Boolean);
    roles[name] = { name, group, mixer, clips, bones, pupils };
  }
  window.roleNames = Object.keys(roles);
}

// ---------- TIMING (ESTIMATED — word-count based, voice NOT ready) ----------
// 177 words -> 1200f @24fps = 50.0s. Line frames: [80,68,75,75,68,68,68,48,68,75,80,61,81,81,54,75,75]
const LINE_FRAMES = [97, 55, 71, 65, 65, 65, 71, 36, 52, 89, 80, 75, 70, 106, 56, 76, 61]; // voice-mapped, total 1190f
const LINE_START = [];
{ let s = 0; for (const f of LINE_FRAMES) { LINE_START.push(s); s += f; } }
const V3 = (x, y, z) => [x, y, z];
const GULLAK_SLOT = V3(0.55, 1.42, -2.52); // piggy slot: counter 0.9 + body top 0.52, front-top z -2.52 (fix 3)
const CAM = V3(0, 1.55, 5.6), CAM2 = V3(0.5, 1.5, 5.1), LOOK = V3(0, 1.45, -0.8);
const POS_A = V3(-0.75, 0, -0.5), POS_B = V3(0.6, 0, -0.5), POS_C = V3(0, 0, -0.5);
// Roles face each other AND the camera (3/4): A -0.9 rad, B PI+0.9.
// (ROT +/-0.45 was tried: it turned faces AWAY from the camera — backs of
// heads in stills A/F — and the raised Smile arm pointed at the camera instead
// of up. The round-3 cut arm is fixed instead by the softer shot-2 push-in
// below and POS_B pulled in to 0.6.)
const ROT_A = -0.9, ROT_B = Math.PI + 0.9, ROT_C = -1.35; // face +X / -X / +Z(camera)
// a/b: {role, pose, pos?, rot?} — coin: {from, to, visible, hideAt?} where
// from/to are 'a' (that role's pose-hand), 'b', or 'gullak' (the slot).
// The coin is ANCHORED to hand bones (see handAnchor), never to fixed air.
const LINES = [
  { place: 'chai', a: { role: 'tum', pose: 'Smile', pos: POS_C, rot: ROT_C }, b: { role: 'chai', pose: 'Idle' }, coin: { from: 'a', to: 'a', visible: true }, cam: CAM, look: LOOK },
  // L2 (fix 9): was a DEAD shot — beej alone, arms wide, nothing story-relevant,
  // and the gullak already sat on his counter before the coin ever reached him.
  // Now he PRESENTS his beej packets (Point, arm toward the counter) and the
  // coin is hidden here (the coin is with tum/chai at this point in the chain).
  { place: 'beej', a: { role: 'beej', pose: 'Point', pos: POS_C, rot: ROT_C }, b: null, coin: { from: 'a', to: 'a', visible: false }, cam: CAM, look: LOOK },
  { place: 'chai', a: { role: 'tum', pose: 'Point' }, b: { role: 'chai', pose: 'Smile' }, coin: { from: 'a', to: 'b', visible: true }, cam: CAM, look: LOOK, plaque: 'subah' },
  { place: 'doodh', a: { role: 'chai', pose: 'Point' }, b: { role: 'doodh', pose: 'Smile' }, coin: { from: 'a', to: 'b', visible: true }, cam: CAM, look: LOOK },
  { place: 'khet', a: { role: 'doodh', pose: 'Walk' }, b: { role: 'kisan', pose: 'Smile' }, coin: { from: 'a', to: 'b', visible: true }, cam: V3(0, 2.0, 5.2), look: LOOK },
  { place: 'beej', a: { role: 'kisan', pose: 'Point' }, b: { role: 'beej', pose: 'Idle' }, coin: { from: 'a', to: 'b', visible: true }, cam: CAM, look: LOOK },
  { place: 'beej', a: { role: 'beej', pose: 'Point', pos: POS_A, rot: ROT_A }, b: null, coin: { from: 'a', to: 'gullak', visible: true, hideAt: 0.85 }, cam: CAM, look: LOOK },
  { place: 'beej', a: { role: 'beej', pose: 'Worry', pos: POS_C, rot: ROT_C }, b: null, coin: { from: 'gullak', to: 'gullak', visible: true }, cam: CAM, look: LOOK },
  { place: 'sabzi', a: { role: 'sabzi', pose: 'Worry', pos: POS_C, rot: ROT_C }, b: null, coin: { from: 'a', to: 'b', visible: false }, cam: CAM, look: LOOK },
  { place: 'darzi', a: { role: 'darzi', pose: 'Worry', pos: POS_C, rot: ROT_C }, b: null, coin: { from: 'a', to: 'b', visible: false }, cam: CAM, look: LOOK,
    shots: [
      { place: 'darzi', a: { role: 'darzi', pose: 'Worry', pos: POS_C, rot: ROT_C }, b: null, coin: { from: 'a', to: 'b', visible: false }, cam: CAM, look: LOOK },
      { place: 'dhobi', a: { role: 'dhobi', pose: 'Worry', pos: POS_C, rot: ROT_C }, b: null, coin: { from: 'a', to: 'b', visible: false }, cam: V3(-0.3, 1.6, 5.4), look: LOOK },
    ] },
  { place: 'beej', a: { role: 'beej', pose: 'Smile', pos: POS_A, rot: ROT_A }, b: null, coin: { from: 'gullak', to: 'a', visible: true }, cam: CAM, look: LOOK, lidOpen: true },
  { place: 'sabzi', a: { role: 'sabzi', pose: 'Point' }, b: { role: 'darzi', pose: 'Smile' }, coin: { from: 'a', to: 'b', visible: true }, cam: CAM, look: LOOK,
    shots: [
      { place: 'sabzi', a: { role: 'sabzi', pose: 'Point' }, b: { role: 'darzi', pose: 'Smile' }, coin: { from: 'a', to: 'b', visible: true }, cam: CAM, look: LOOK },
      { place: 'darzi', a: { role: 'darzi', pose: 'Point' }, b: { role: 'dhobi', pose: 'Smile' }, coin: { from: 'a', to: 'b', visible: true }, cam: CAM, look: LOOK },
    ] },
  { place: 'chai', a: { role: 'tum', pose: 'Smile' }, b: { role: 'chai', pose: 'Smile' }, coin: { from: 'a', to: 'b', visible: true }, cam: CAM, look: LOOK, light: 'dusk', plaque: 'shaam' },
  { place: 'chai', a: { role: 'tum', pose: 'Point', pos: POS_C, rot: ROT_C }, b: { role: 'chai', pose: 'Idle' }, coin: { from: 'a', to: 'a', visible: true }, cam: CAM2, look: LOOK },
  { place: 'chai', a: { role: 'tum', pose: 'Smile' }, b: { role: 'chai', pose: 'Smile' }, coin: { from: 'a', to: 'b', visible: true }, cam: CAM, look: LOOK },
  { place: 'chai', a: { role: 'tum', pose: 'Point', pos: POS_C, rot: ROT_C }, b: null, coin: { from: 'a', to: 'a', visible: true }, cam: CAM2, look: LOOK },
  { place: 'chai', a: { role: 'tum', pose: 'Wave', pos: POS_C, rot: ROT_C }, b: { role: 'chai', pose: 'Smile' }, coin: { from: 'a', to: 'a', visible: true }, cam: CAM, look: LOOK },
];
// Expand lines -> shots (<=53f each). Coin progress spans the whole line.
const SHOTS = [];
LINES.forEach((ln, li) => {
  const start = LINE_START[li], total = LINE_FRAMES[li];
  const parts = ln.shots || null;
  const n = parts ? parts.length : (total > 53 ? 2 : 1);
  const per = Math.floor(total / n);
  for (let i = 0; i < n; i++) {
    const s0 = start + i * per, s1 = (i === n - 1) ? start + total - 1 : s0 + per - 1;
    const spec = parts ? parts[i] : ln;
    SHOTS.push({
      line: li + 1, idx: i, start: s0, end: s1,
      place: spec.place, a: spec.a, b: spec.b, coin: spec.coin,
      cam: i === 0 ? spec.cam : CAM2, camEnd: i === 0 ? CAM2 : V3(0.35, 1.5, 4.7),
      look: spec.look, light: ln.light || 'day', plaque: ln.plaque || null,
      lidOpen: !!ln.lidOpen, k0: i / n, k1: (i + 1) / n,
    });
  }
});
window.SHOTS = SHOTS;
window.LINE_FRAMES = LINE_FRAMES;
window.LINE_START = LINE_START;

// ---------- COIN ANCHORING (fix 2) ----------
// Which hand holds the coin in each pose (from build_character.py):
// Smile raises the LEFT arm with the coin; Point extends the RIGHT arm;
// Wave raises the RIGHT arm; Walk/Worry/Idle use the right hand.
const HAND_FOR_POSE = { Point: 'handR', Smile: 'handL', Wave: 'handR', Walk: 'handR', Worry: 'handR', Idle: 'handR' };
// NOTE: three.js bone names have NO dots ('hand.R' in the GLB JSON becomes
// 'handR' on the Bone object). Using dotted names silently returns undefined
// and the coin never renders (round-4 bug — coin invisible in every still).
const _hv = new THREE.Vector3();
function handAnchor(spec) {
  if (!spec) return null;
  const r = roles[spec.role];
  const bone = r && r.bones[HAND_FOR_POSE[spec.pose] || 'handR'];
  if (!bone) return null;
  // Palm centre: the hand ball (r~0.08) buries a coin placed at the wrist, so
  // anchor just past the fingertips — 0.12, so the ₹1 face clears the hand
  // ball and reads, while the coin still sits IN the hand (fix 8: 0.05 buried
  // the ₹1 inside the hand; 0.15 left it floating beside the palm).
  return bone.localToWorld(_hv.set(0, 0.12, 0)).clone();
}
function anchorFor(which, shot) {
  if (which === 'gullak') return new THREE.Vector3(GULLAK_SLOT[0], GULLAK_SLOT[1], GULLAK_SLOT[2]);
  if (which === 'a') return handAnchor(shot.a);
  if (which === 'b') return handAnchor(shot.b);
  return null;
}
// Dwell easing (fix 8): the coin sits IN a palm for the first/last 45% of
// the line and only travels during a QUICK middle 15% (0.45-0.60) — a fast
// toss, never a slow mid-air float. The old 30% window (0.35-0.65) left the
// coin hanging between the characters.
function coinK(kLine) {
  if (kLine <= 0.45) return { k: 0, u: 0 };
  if (kLine >= 0.60) return { k: 1, u: 1 };
  const u = (kLine - 0.45) / 0.15;
  return { k: smooth(u), u };
}

function smooth(t) { return t * t * (3 - 2 * t); }
function placeRole(spec, t) {
  if (!spec) return;
  const r = roles[spec.role];
  if (!r) return;
  r.group.visible = true;
  const pos = spec.pos || (spec === SHOTS[0].a ? POS_A : POS_A);
  r.group.position.set(pos[0], pos[1], pos[2]);
  const rot = spec.rot !== undefined ? spec.rot : ROT_A;
  r.group.rotation.y = rot;
  rolePose(r, spec.pose, t);
  if (spec.pose !== 'Walk' && spec.pose !== 'Wave') correctFacing(r, rot);
}
function placeRoleB(spec, t) {
  if (!spec) return;
  const r = roles[spec.role];
  if (!r) return;
  r.group.visible = true;
  const pos = spec.pos || POS_B;
  r.group.position.set(pos[0], pos[1], pos[2]);
  const rot = spec.rot !== undefined ? spec.rot : ROT_B;
  r.group.rotation.y = rot;
  rolePose(r, spec.pose, t);
  if (spec.pose !== 'Walk' && spec.pose !== 'Wave') correctFacing(r, rot);
}

window.renderFrame = (f) => {
  f = Math.max(0, Math.min(TOTAL_FRAMES - 1, f | 0));
  const shot = SHOTS.find((s) => f >= s.start && f <= s.end) || SHOTS[SHOTS.length - 1];
  const span = Math.max(1, shot.end - shot.start);
  const kShot = (f - shot.start) / span; // 0..1 within this shot
  const kLine = shot.k0 + kShot * (shot.k1 - shot.k0); // 0..1 across the line
  const tSec = f / FPS;
  // sets: only the active place visible
  for (const [name, g] of Object.entries(sets)) g.visible = (name === shot.place);
  // roles: hide all, then place this shot's
  for (const r of Object.values(roles)) r.group.visible = false;
  placeRole(shot.a, tSec);
  placeRoleB(shot.b, tSec);
  // time plaques (chai set only)
  if (timePlaqueSubah) {
    timePlaqueSubah.visible = (shot.plaque === 'subah');
    timePlaqueShaam.visible = (shot.plaque === 'shaam');
  }
  // gullak lid: opens across L11
  if (gullakLid) gullakLid.rotation.x = shot.lidOpen ? -smooth(kLine) * 1.6 : 0;
  // gullak continuity (fix 9): the gullak appears ONLY at the drop beat (L7,
  // f>=421) — never before, when the coin has not reached beej yet.
  if (gullakGroup) gullakGroup.visible = (f >= LINE_START[6]);
  // light
  applyLight(shot.light === 'dusk' ? LIGHT_DUSK : LIGHT_DAY);
  // coin: anchored to hand bones, dwell in palms, quick pass between them
  if (coin) {
    const c = shot.coin;
    const ck = coinK(kLine);
    const fp = anchorFor(c.from, shot), tp = anchorFor(c.to, shot);
    coin.visible = !!c.visible && !!fp && !!tp && !(c.hideAt !== undefined && kLine > c.hideAt);
    if (fp && tp) {
      // Same hand (held, not handed over): the coin sits EXACTLY in the palm —
      // no arc, no lerp — so it can never float above the hand or pop into
      // view (fix 8: the L17 loop coin floated 0.11 above the waving hand).
      const sameHand = (c.from === c.to);
      const arc = sameHand ? 0 : Math.sin(Math.PI * ck.u) * 0.08;
      const cx = fp.x + (tp.x - fp.x) * ck.k;
      const cy = fp.y + (tp.y - fp.y) * ck.k + arc;
      const cz = fp.z + (tp.z - fp.z) * ck.k;
      coin.position.set(cx, cy, cz);
      coin.rotation.z = Math.sin(Math.PI * ck.u) * 0.4; // gentle wobble while travelling
    }
  }
  // birds + clouds drift (global, like phase3)
  for (const b of birds) {
    b.g.position.x = b.x0 + f * 0.055;
    b.g.position.y = b.y0 + Math.sin(f * 0.25) * 0.3;
    const flap = 0.3 + 0.35 * Math.sin(f * 0.9);
    b.wings[0].rotation.z = -flap; b.wings[1].rotation.z = flap;
  }
  clouds.forEach((c, i) => { c.position.x = [-14, 6, 18][i] + f * 0.008; });
  // camera: slow push-in within the shot
  const kCam = smooth(kShot);
  camera.position.set(
    shot.cam[0] + (shot.camEnd[0] - shot.cam[0]) * kCam,
    shot.cam[1] + (shot.camEnd[1] - shot.cam[1]) * kCam,
    shot.cam[2] + (shot.camEnd[2] - shot.cam[2]) * kCam);
  camera.lookAt(shot.look[0], shot.look[1], shot.look[2]);
  // pupils look at the camera (fix 5) — after the camera is positioned
  if (shot.a) centrePupils(roles[shot.a.role]);
  if (shot.b) centrePupils(roles[shot.b.role]);
  renderer.render(scene, camera);
  window.lastTris = renderer.info.render.triangles;
};

// ---------- KEY STILLS (6) — mid-shot frames, see SHOTS.md ----------
const STILLS = {
  'a-chai-handoff': 205,   // L3 shot 2 (kLine ~0.75) — coin IN chai wala's raised hand, SUBAH 7 BAJE
  'b-chain-moving': 335,   // L5 shot 2 (kLine ~0.74) — coin IN kisan's raised hand, Walk mid-stride
  'c-gullak-drop': 466,    // L7 shot 2 (kLine ~0.68) — coin just arrived at the gullak slot
  'd-empty-thela': 550,    // L9 single shot — sabzi wala Worry, thela KHAALI
  'e-gullak-opens': 733,   // L11 shot 2 (kLine ~0.85) — lid open, coin IN beej wala's hand
  'f-coin-back-7pm': 877,  // L13 shot 2 (kLine ~0.81) — dusk, coin IN chai wala's raised hand
};
window.STILLS = STILLS;
window.renderStill = (name) => {
  const f = STILLS[name];
  if (f === undefined) throw new Error('unknown still: ' + name);
  window.renderFrame(f);
};

// ---------- BOOT ----------
loadAssets().then(async () => {
  buildWorld();
  buildCoin();
  await buildSets();
  await loadRoles();
  window.assetReport = { ...window.assetReport, assets: assetInfo, roles: Object.keys(roles), shots: SHOTS.length, trisNote: 'per-shot tris in window.lastTris after renderFrame' };
  window._roles = roles; // debug handle (probe scripts)
  window.ready = true;
}).catch((e) => { window.err = String(e); });
