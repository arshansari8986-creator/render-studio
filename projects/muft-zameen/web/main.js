// "Muft Zameen" — PROOF FRAME engine (hero shot p01, 60f).
// Fresh world (never reused): Karnataka village lane + empty plot + house under construction.
// Sets: 'plot' only in this proof harness (room/street/office come in the full build — see SCENE_MAP.md).
// Env: evening (shaam, low warm sun). Boards ONLY — NO captions (locked 2026-11-29).
// ENGINE V2 wiring: envelope.js imported, mouthFromEnv() ready; speak:false on this voiceover shot
// (narration = voiceover, mouth closed, expression acts). Speaking shots get speak:true.
// Contract: window.ready, window.renderFrame(f).
import * as THREE from 'three';
import * as FX from './fx.js';
import * as T from './toon.js';
import { idle, blinkAt, q, clamp } from './motion.js';
import { tex, plaster, stone, dirt, grass, tinRoof } from './paint.js';
import { ENV } from './envelope.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 300);
scene.add(camera);
const lam = (o) => new THREE.MeshLambertMaterial(o);
const bas = (o) => new THREE.MeshBasicMaterial(o);
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const cyl = (rt, rb, h, mat, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
function textBoard(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const boardMesh = (w, h, texB) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: texB }));
function shadowed(m, cast = true, recv = true) { m.castShadow = cast; m.receiveShadow = recv; return m; }
// thin cylinder between two points (string, rope, wire)
function strut(a, b, r, mat) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = cyl(r, r, len, mat, 6);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return m;
}

// ---------- textures ----------
// eent (brick) — laal-mitti courses, halki variation + mortar lines
function brickCanvas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#cbb49a'; g.fillRect(0, 0, 256, 256); // mortar
  const rows = 8, bh = 256 / rows, bw = 64;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw / 2;
    for (let x = -1; x < 5; x++) {
      const v = (r * 7 + x * 13) % 5;
      g.fillStyle = ['#a8542f', '#b25a33', '#9c4e2c', '#b96a3a', '#a35a30'][v];
      g.fillRect(x * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x * bw + off + 2, r * bh + bh - 8, bw - 4, 6);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(x * bw + off + 2, r * bh + 2, bw - 4, 4);
    }
  }
  return c;
}
const brickTex = tex(brickCanvas(), 2, 1);
// khidki ka kaanch — gradient + tirchhi chamak
const glassTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#e8f0f4'); gr.addColorStop(0.55, '#c8d8de'); gr.addColorStop(1, '#9fb4bc');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath(); g.moveTo(18, 128); g.lineTo(78, 0); g.lineTo(100, 0); g.lineTo(40, 128); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
function winGlassCanvas(lit) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 96;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 96);
  if (lit) { gr.addColorStop(0, '#ffd27a'); gr.addColorStop(0.55, '#ff9e4a'); gr.addColorStop(1, '#e07b2e'); }
  else { gr.addColorStop(0, '#6a7a8c'); gr.addColorStop(0.55, '#3a4656'); gr.addColorStop(1, '#232c38'); }
  g.fillStyle = gr; g.fillRect(0, 0, 64, 96);
  g.fillStyle = lit ? 'rgba(255,240,200,0.35)' : 'rgba(255,255,255,0.10)';
  g.beginPath(); g.moveTo(8, 96); g.lineTo(38, 0); g.lineTo(50, 0); g.lineTo(20, 96); g.closePath(); g.fill();
  if (lit) { g.fillStyle = 'rgba(74,58,40,0.85)'; g.fillRect(30, 0, 4, 96); g.fillRect(0, 44, 64, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const litWinTex = winGlassCanvas(true);
const darkWinTex = winGlassCanvas(false);

// ---------- lights (shaam — neeche garam suraj, lambi chhaon) ----------
const hemi = new THREE.HemisphereLight(0xffe0b8, 0x8a6a4a, 1.15); scene.add(hemi);
// camera-side warm fill — 3D props ka camera-wala hissa andhera na rahe
const fill = new THREE.DirectionalLight(0xffe0b8, 0.55);
fill.position.set(5, 6, 10); scene.add(fill); scene.add(fill.target);
const sun = new THREE.DirectionalLight(0xff8a3d, 1.6);
sun.position.set(-11, 2.6, 4); scene.add(sun); scene.add(sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.camera.left = -20; sun.shadow.camera.right = 20;
sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -20;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 95;
sun.shadow.bias = -0.0022; sun.shadow.normalBias = 0.02;
const bounce = new THREE.DirectionalLight(0xffd9a0, 0.35);
bounce.position.set(6, 8, 14); bounce.castShadow = false;
scene.add(bounce); scene.add(bounce.target);

// ---------- env: subah / din / shaam (roshni se samay) ----------
const ENVS = {
  morning: { bg: 0xdfe8ee, fog: [0xdfe8ee, 10, 45], hemi: [0xe8f0f8, 0x8a7a6a, 1.15], sun: [0xffe8b8, 1.4, 8, 6, 6], bounce: [0xfff0d0, 0.4], exp: 1.1, sunDisc: [-6, 11, -27, 0xfff2c8, 0.7] },
  day: { bg: 0xd8e8f0, fog: [0xd8e8f0, 10, 45], hemi: [0xffffff, 0x9a8a7a, 1.2], sun: [0xfff2e0, 1.5, 6, 10, 4], bounce: [0xffffff, 0.4], exp: 1.12, sunDisc: [4, 13, -27, 0xffffff, 0.6] },
  evening: { bg: 0xe8b078, fog: [0xe8c098, 8, 38], hemi: [0xffe0b8, 0x8a6a4a, 1.0], sun: [0xff8a3d, 1.6, -11, 2.6, 4], bounce: [0xffd9a0, 0.35], exp: 1.12, sunDisc: [-13, 6.5, -27, 0xffb060, 1.0] },
};
const applyEnv = (env) => {
  const E = ENVS[env] || ENVS.evening;
  scene.background = new THREE.Color(E.bg);
  scene.fog = new THREE.Fog(E.fog[0], E.fog[1], E.fog[2]);
  hemi.intensity = E.hemi[2]; hemi.color.set(E.hemi[0]); hemi.groundColor.set(E.hemi[1]);
  sun.intensity = E.sun[1]; sun.color.set(E.sun[0]); sun.position.set(E.sun[2], E.sun[3], E.sun[4]);
  sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld();
  bounce.intensity = E.bounce[1]; bounce.color.set(E.bounce[0]);
  renderer.toneMappingExposure = E.exp;
  skyMesh.material.map = SKIES[env] || SKIES.evening; skyMesh.material.needsUpdate = true;
  sunDisc.position.set(E.sunDisc[0], E.sunDisc[1], E.sunDisc[2]); sunDisc.material.color.set(E.sunDisc[3]); sunDisc.scale.setScalar(E.sunDisc[4] || 1);
};
// ---------- aasmaan + suraj + baadal ----------
function skyTex(stops) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const SKIES = {
  morning: skyTex([[0, '#5a9ad0'], [0.5, '#a8d0e8'], [1, '#ffe8c0']]),
  day: skyTex([[0, '#4a8ac8'], [0.5, '#9ec8e8'], [1, '#e8f4f8']]),
  evening: skyTex([[0, '#c96a4a'], [0.55, '#f2a35e'], [1, '#ffe8c0']]),
};
const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(110, 30),
  bas({ map: SKIES.evening, fog: false }));
skyMesh.position.set(0, 11, -30); scene.add(skyMesh);
const sunDiscMat = bas({ color: 0xffb060, fog: false });
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(2.0, 24), sunDiscMat);
sunDisc.position.set(-13, 6.5, -27); scene.add(sunDisc);
function starTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.translate(64, 64);
  const gr = g.createRadialGradient(0, 0, 2, 0, 0, 60);
  gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,230,150,0.55)'); gr.addColorStop(1, 'rgba(255,230,150,0)');
  g.fillStyle = gr; g.beginPath();
  g.moveTo(0, -62); g.quadraticCurveTo(5, -5, 62, 0); g.quadraticCurveTo(5, 5, 0, 62); g.quadraticCurveTo(-5, 5, -62, 0); g.quadraticCurveTo(-5, -5, 0, -62);
  g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const starTex = starTexture();
function mkGlint(x, y, z, s = 0.5) {
  const m = new THREE.SpriteMaterial({ map: starTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.setScalar(s); scene.add(sp); return sp;
}
const sunGlow = mkGlint(-13, 6.5, -26.5, 4.5); sunGlow.material.opacity = 0; // no star-sparkle — disc hi suraj hai
const cloudMat = new THREE.SpriteMaterial({ map: FX.puffTexture([[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]), transparent: true, opacity: 0.95, depthWrite: false, fog: false });
cloudMat.color.set(0xfff2e0);
const clouds = [];
for (let i = 0; i < 9; i++) {
  const sp = new THREE.Sprite(cloudMat);
  // V2 — baadal neeche (y 7.2→5.4) + bade/opaque: wide shots ka khaali aasmaan band bhare
  sp.position.set(-22 + i * 7.5, 5.4 + (i % 3) * 1.4 + (i >= 7 ? 1.5 : 0), -24);
  sp.scale.set(8 + (i % 3) * 3, 3.0 + (i % 2) * 0.9, 1);
  scene.add(sp); clouds.push(sp);
}

// =====================================================================
// WORLD — gaon ki gali + khaali plot + banta hua ghar (FRESH world)
// =====================================================================
// ---------- zameen (dhool-mitti) ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), lam({ map: tex(dirt(7), 8, 8), color: 0xb59a72 }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -4);
ground.receiveShadow = true; scene.add(ground);
// gaon ki gali — halki dabbi mitti ki sadak, plot ke peeche (walkers yahan chalte hain)
const lane = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4), lam({ map: tex(dirt(11), 4, 1), color: 0x9a7a55 }));
lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.01, -3.6);
lane.receiveShadow = true; scene.add(lane);
// ghaas ke tukde (sirf peeche — aage ki mitti saaf rakho)
const grassMat = lam({ map: tex(grass(6), 1, 1), color: 0x8a9a5a });
[[-5.2, -4.2], [4.4, -4.6], [-2.8, -5.0]].forEach(([gx, gz], i) => {
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), grassMat);
  gp.rotation.x = -Math.PI / 2; gp.rotation.z = (i * 0.7) % 1.2 - 0.6; gp.position.set(gx, 0.02, gz);
  gp.receiveShadow = true; scene.add(gp);
});
// ---------- plot — saaf ki hui khaali zameen (halki mitti) ----------
const plot = new THREE.Mesh(new THREE.PlaneGeometry(7, 5.5), lam({ map: tex(dirt(9), 3, 2), color: 0xcbb489 }));
plot.rotation.x = -Math.PI / 2; plot.position.set(-0.5, 0.015, -1.0);
plot.receiveShadow = true; scene.add(plot);
// plot ke kone ke patthar (har kone par — base zameen ko chhoota hai)
const stoneMat = lam({ map: tex(stone(4), 1, 1), color: 0x9a8f7a });
[[-4, -3.7], [3, -3.7], [-4, 1.7], [3, 1.7]].forEach(([sx, sz]) => {
  const st = shadowed(box(0.35, 0.25, 0.35, stoneMat));
  st.position.set(sx, 0.12, sz); scene.add(st);
});
// V2 — plot foreground detail (wide shots ka neeche ka khaali mitti band bhare):
// CHHOTE chaudi ghaas ke tukde (0.9 — bade 1.4 wale flat green triangles lagte the) + neeche
// patthar, camera ke saamne (z 0.6..3.5), kinaron par — taaki close-ups me chehre kabhi block
// na hon. Sab flat/neeche hain, base zameen par (LAYOUT LOCK).
[[-0.6, 1.6], [0.8, 2.2], [-1.4, 2.8], [1.8, 1.2], [-0.2, 3.2], [2.4, 2.6], [-1.0, 2.0], [0.2, 1.4], [1.4, 3.0], [-2.0, 2.2]].forEach(([gx, gz], i) => {
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), grassMat);
  gp.rotation.x = -Math.PI / 2; gp.rotation.z = (i * 1.1) % 1.5 - 0.75; gp.position.set(gx, 0.02, gz);
  gp.receiveShadow = true; scene.add(gp);
});
[[-0.9, 1.2], [1.2, 1.8], [-1.8, 2.4], [0.3, 2.8]].forEach(([sx, sz]) => {
  const st = shadowed(box(0.3, 0.18, 0.3, stoneMat));
  st.position.set(sx, 0.09, sz); scene.add(st);
});
// eenton ka chhota dher (baayein kinare) + balti (daayein kinare) — neeche, base zameen par
const fgBrickMat = lam({ color: 0x9a5a44 });
[[-2.6, 1.0, 0], [-2.6, 1.0, 0.14], [-2.45, 1.15, 0.07]].forEach(([bx, bz, by]) => {
  const b = shadowed(box(0.42, 0.14, 0.2, fgBrickMat));
  b.position.set(bx, 0.07 + by, bz); b.rotation.y = 0.1; scene.add(b);
});
const fgBucket = shadowed(cyl(0.16, 0.13, 0.32, lam({ color: 0x2a5a8a }), 10));
fgBucket.position.set(2.4, 0.16, 0.8); scene.add(fgBucket);
// plot ki seema — lakdi ke khunte + rassi (saamne ki taraf)
const pegMat = lam({ color: 0x6d5136 });
const pegA = shadowed(cyl(0.05, 0.06, 0.5, pegMat, 8)); pegA.position.set(-3.8, 0.25, -3.5); scene.add(pegA);
const pegB = shadowed(cyl(0.05, 0.06, 0.5, pegMat, 8)); pegB.position.set(2.8, 0.25, -3.5); scene.add(pegB);
const rope = strut(new THREE.Vector3(-3.8, 0.48, -3.5), new THREE.Vector3(2.8, 0.48, -3.5), 0.015, lam({ color: 0xd8c8a8 }));
scene.add(rope);

// ---------- banta hua ghar — aadhi eent ki deewarein (L-shape, darwaze ki jagah khaali) ----------
const brickMat = lam({ map: brickTex, color: 0x8f7f70 }); // muted — tez laal nahi
const mortarMat = lam({ color: 0xb8a888 });
function wallSeg(cx, cz, len, alongX) {
  const g = new THREE.Group();
  const w = shadowed(box(alongX ? len : 0.24, 0.9, alongX ? 0.24 : len, brickMat));
  w.position.y = 0.45; g.add(w);
  const cap = box(alongX ? len : 0.28, 0.05, alongX ? 0.28 : len, mortarMat);
  cap.position.y = 0.92; cap.receiveShadow = true; g.add(cap);
  g.position.set(cx, 0, cz); scene.add(g); return g;
}
const wallA1 = wallSeg(-2.0, -2.6, 1.2, true);   // A1: peeche-bayein (darwaze ke bayein)
const wallA2 = wallSeg(-0.3, -2.6, 0.6, true);   // A2: peeche-dayein (darwaze ke dayein)
const wallB = wallSeg(-2.6, -1.75, 1.7, false); // B: bayein side
// deewaar ke upar rakhi eentein (abhi lagni hain)
const brickSingleMat = lam({ color: 0x8a5a48 });
const wallTopBricks = [];
[[-2.3, 0.99, -2.6], [-1.9, 0.99, -2.6], [-0.4, 0.99, -2.6]].forEach(([bx, by, bz]) => {
  const b = shadowed(box(0.42, 0.13, 0.2, brickSingleMat));
  b.position.set(bx, by, bz); b.rotation.y = 0.06; scene.add(b); wallTopBricks.push(b);
});
// karni (trowel) — deewaar ke upar
const trowel = new THREE.Group();
const tBlade = box(0.2, 0.012, 0.09, new THREE.MeshPhongMaterial({ color: 0xc9cfd6, shininess: 80 }));
tBlade.position.y = 0.01; trowel.add(tBlade);
const tHandle = cyl(0.018, 0.018, 0.16, lam({ color: 0x4a3a28 }), 6);
tHandle.rotation.z = Math.PI / 2; tHandle.position.set(0.16, 0.03, 0); trowel.add(tHandle);
trowel.position.set(-0.3, 0.95, -2.6); trowel.rotation.y = -0.4; scene.add(trowel);
// ---------- eenton ka dher + ret + cement + balti + ghada ----------
const stackG = new THREE.Group();
[0, 0.14, 0.28].forEach((oy, i) => {
  const b = shadowed(box(0.42, 0.14, 0.2, brickSingleMat));
  b.position.set(0, 0.07 + oy, 0); b.rotation.y = (i % 2 ? 0.08 : -0.05); stackG.add(b);
});
stackG.position.set(0.9, 0, -0.3); scene.add(stackG);
// ret ka dher (cone) + belcha
const sand = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.55, 14), lam({ map: tex(dirt(7), 1, 1), color: 0xd9c08a })));
sand.position.set(2.3, 0.27, -2.2); scene.add(sand);
const shovel = new THREE.Group();
const shHandle = cyl(0.025, 0.025, 1.1, lam({ color: 0x6d5136 }), 6);
shHandle.position.y = 0.55; shovel.add(shHandle);
const shBlade = box(0.22, 0.3, 0.03, new THREE.MeshPhongMaterial({ color: 0x9aa2ab, shininess: 60 }));
shBlade.position.y = 0.05; shovel.add(shBlade);
shovel.position.set(2.9, 0.3, -2.2); shovel.rotation.z = 0.15; shovel.rotation.x = -0.2; scene.add(shovel); // V2 — belcha reg board ke saamne se hataya (s17b me handle board ka border cross karta tha)
// cement ke bore (2, ek ke upar ek)
const cementMat = lam({ color: 0x8a8578 });
const cb1 = shadowed(box(0.55, 0.32, 0.2, cementMat)); cb1.position.set(-1.0, 0.16, -0.6); cb1.rotation.y = 0.3; scene.add(cb1);
const cb2 = shadowed(box(0.55, 0.32, 0.2, cementMat)); cb2.position.set(-0.95, 0.48, -0.62); cb2.rotation.y = 0.22; scene.add(cb2);
// balti (paani) + ghada
const bucket = shadowed(cyl(0.2, 0.16, 0.3, lam({ color: 0x5a7a8a }), 14));
bucket.position.set(-1.6, 0.15, 0.5); scene.add(bucket);
const waterTop = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), new THREE.MeshPhongMaterial({ color: 0x3a6a7a, shininess: 120 }));
waterTop.rotation.x = -Math.PI / 2; waterTop.position.set(-1.6, 0.29, 0.5); scene.add(waterTop);
const pot = shadowed(cyl(0.14, 0.11, 0.28, lam({ color: 0x9c5a34 }), 12));
pot.position.set(-0.6, 0.14, -0.4); scene.add(pot);

// ---------- HERO BOARD — "MUFT PLOT • ₹0" (plot ki seema par, do khambhon par) ----------
const boardTex = textBoard(640, 420, (g, w, h) => {
  g.fillStyle = '#1e3d2f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#f5e9d0'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 92px sans-serif'; g.textAlign = 'center';
  g.fillText('MUFT PLOT', w / 2, 150);
  g.fillStyle = '#f5c542'; g.font = 'bold 150px sans-serif';
  g.fillText('₹0', w / 2, 310);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 34px sans-serif';
  g.fillText('KARNATAKA', w / 2, 372);
});
const postMat = lam({ color: 0x5a4632 });
// COORDINATION 2026-11-29 REVISED (QA round 1): hero board BACK at (-1.15, 1.25, -2.4)
// (proof-frame position — Raju (0.7,0) se door, s12a me poora dikhta hai); sanction board
// (0.45, 1.25, -2.4) par — s14b camera usi par aim karta hai. See SETS.md.
const boardPosts = [];
[-1.75, -0.55].forEach((px) => {
  const p = shadowed(box(0.09, 1.9, 0.09, postMat));
  p.position.set(px, 0.95, -2.4); scene.add(p); boardPosts.push(p);
});
const heroBoard = boardMesh(1.3, 0.9, boardTex);
heroBoard.position.set(-1.15, 1.25, -2.4); heroBoard.rotation.y = 0.12;
heroBoard.receiveShadow = true; scene.add(heroBoard);

// ---------- board helper: dark-green board + gold border, on two posts ----------
// parent: group/scene the board belongs to; (x,y,z) LOCAL to parent, board faces +z (camera side).
// Returns a Group (board + posts) so the whole board can be re-parented into a visibility group.
// Posts run from the ground (y=0) to the board's bottom edge — nothing floats.
function boardBase(g, w, h, border = '#f5c542') {
  g.fillStyle = '#1e3d2f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  g.textAlign = 'center';
}
function boardOnPosts(parent, w, h, draw, x, y, z, rotY = 0) {
  const grp = new THREE.Group();
  const m = boardMesh(w, h, textBoard(Math.round(w * 500), Math.round(h * 500), draw));
  m.position.set(x, y, z); m.rotation.y = rotY; m.receiveShadow = true; grp.add(m);
  const postH = Math.max(0.2, y - h / 2);
  const dx = Math.cos(rotY), dz = -Math.sin(rotY);
  [-1, 1].forEach((s) => {
    const p = shadowed(box(0.09, postH, 0.09, postMat));
    p.position.set(x + s * (w / 2 - 0.12) * dx, postH / 2, z + s * (w / 2 - 0.12) * dz);
    grp.add(p);
  });
  parent.add(grp); return grp;
}

// ---------- PLOT boards (full-build boards; grouped into plotBoardGroup below) ----------
// "₹2 LAKH MANZOOR" (gold) — s14b ECU anchor EXACT: (0.45, 1.25, -2.4).
// s14b camera pos (0.45,1.5,1.6→1.2) look (0.45,0.95,-2.4) — board dead-centre.
const sanctionBoard = boardOnPosts(scene, 1.3, 0.9, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 130px sans-serif'; g.fillText('₹2 LAKH', w / 2, 190);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 84px sans-serif'; g.fillText('MANZOOR', w / 2, 320);
}, 0.45, 1.25, -2.4, 0.1);
// "ZAMEEN MUFT • KAGAZ DIGITAL" — HIGH banner (y 2.3) — s16a frame me poora dikhta hai
// (look (-0.3,1.3,-1.5) se 7.4° horiz / 7.8° vert), aur s14b/s17b ECU corridor (x≈-1.15,
// y 0.7..1.8) se UPAR hai — wahan sirf board ka neeche ka kinara top edge par dikhta hai,
// sanction board ka text kabhi nahi dhakta. Neeche lagane se (y 1.3) ECU poora block ho jata tha.
const digitalBoard = boardOnPosts(scene, 1.5, 0.85, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 92px sans-serif'; g.fillText('ZAMEEN MUFT', w / 2, 185);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 62px sans-serif'; g.fillText('KAGAZ DIGITAL', w / 2, 300);
}, -1.3, 2.3, -1.5, 0.05);
// "GHAR PAKKA" (big, gold) — HIGH banner on the back line, Raju (0.5,0) ke peeche.
// s16b close-up camera (0.5,2.6,3.8) look (0.3,2.2,-0.8): board 4° off-axis, Raju ke sar ke
// upar/peeche dikhta hai. Neeche lagane se hero board dhak jata / Raju ke peeche chhup jata.
const pakkaBoard = boardOnPosts(scene, 1.7, 1.0, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  // V2 — font 130→112: 'GHAR PAKKA' board ke gold border se kata hua dikhta tha (G clipped)
  g.fillStyle = '#f5c542'; g.font = 'bold 112px sans-serif'; g.fillText('GHAR PAKKA', w / 2, 235);
}, 0.55, 2.45, -2.4, 0);
// "STAMP DUTY ₹0" — V2: plot front (-1.6, 1.05, 1.3), Raju (0,1.0) ke paas — s17a me
// dono ek saath frame me fit hote hain (pehle -2.8 par tha: board ya Raju, ek kata tha).
const stampBoard = boardOnPosts(scene, 1.1, 0.7, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5e9d0'; g.font = 'bold 56px sans-serif'; g.fillText('STAMP DUTY', w / 2, 130);
  g.fillStyle = '#f5c542'; g.font = 'bold 96px sans-serif'; g.fillText('₹0', w / 2, 250);
}, -1.6, 1.05, 1.3, 0.1);
// "REGISTRATION ₹0" — s17b ECU camera abhi s14b jaisi hai (look (-1.15,1.25,-2.4)) —
// wahan sanction board hai, isliye registration back-line par dayein: (2.05,1.25,-3.0).
// ⚠️ STORY AGENT: s17b MUST re-aim — pos x -1.15→2.05, look (-1.15,1.25,-2.4)→(2.05,1.25,-3.0).
const regBoard = boardOnPosts(scene, 1.1, 0.7, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5e9d0'; g.font = 'bold 44px sans-serif'; g.fillText('REGISTRATION', w / 2, 130);
  g.fillStyle = '#f5c542'; g.font = 'bold 96px sans-serif'; g.fillText('₹0', w / 2, 250);
}, 2.05, 1.25, -3.0, -0.05);

// ---------- background gaon — 4 ghar (plaster + tin chhat + kaanch khidkiyan) ----------
function winFrame(x, y, z, w, h, parent, lit) {
  const fm = lam({ color: 0x4a3a28 });
  const ft = 0.05;
  [[0, h / 2 + ft / 2, w + 2 * ft, ft], [0, -h / 2 - ft / 2, w + 2 * ft, ft], [-w / 2 - ft / 2, 0, ft, h], [w / 2 + ft / 2, 0, ft, h]].forEach(([dx, dy, fw, fh]) => {
    const f = box(fw, fh, 0.04, fm); f.position.set(x + dx, y + dy, z + 0.01); parent.add(f);
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: lit ? litWinTex : darkWinTex, color: 0xffffff }));
  glass.position.set(x, y, z); parent.add(glass);
  const sill = box(w + 0.16, 0.05, 0.08, lam({ color: 0xd8c8a8 }));
  sill.position.set(x, y - h / 2 - 0.04, z + 0.03); parent.add(sill);
}
function house(x, z, w, h, d, wallCol, roofCol, litWin) {
  const g = new THREE.Group();
  const body = shadowed(box(w, h, d, lam({ map: tex(plaster(71, 36), 1, 2), color: wallCol })));
  body.position.y = h / 2; g.add(body);
  const roof = shadowed(box(w + 0.5, 0.14, d + 0.5, lam({ map: tex(tinRoof(53), 2, 1), color: roofCol })));
  roof.position.y = h + 0.07; roof.rotation.z = 0.07; g.add(roof);
  const door = box(0.8, 1.5, 0.06, lam({ color: 0x5a3b2a }));
  door.position.set(0.6, 0.75, d / 2 + 0.01); g.add(door);
  winFrame(-w / 4, 1.5, d / 2, 0.6, 0.8, g, litWin);
  if (w > 3.6) winFrame(w / 4 + 0.4, 1.5, d / 2, 0.6, 0.8, g, false);
  g.position.set(x, 0, z); scene.add(g); return g;
}
house(-7, -10, 4.0, 2.6, 3.0, 0xd8c8a8, 0x9a5a44, false);
house(-1.5, -11.5, 3.6, 2.4, 3.0, 0xa8b898, 0x8a4a3a, true);   // jalti khidki — shaam
house(2.0, -11, 3.6, 2.8, 3.2, 0xc8a878, 0x7a4a3a, false);
house(9, -12, 3.8, 2.5, 3.0, 0xd8c8a8, 0x9a5a44, false);
// ---------- ped (3) + door ki pahadiyan ----------
const treeG = [];
function tree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = shadowed(cyl(0.13 * s, 0.18 * s, 1.8 * s, lam({ color: 0x5a4632 }), 8));
  trunk.position.y = 0.9 * s; g.add(trunk);
  const fol = new THREE.Group();
  const f1 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.95 * s, 10, 8), lam({ color: 0x7a8a52 })));
  f1.position.y = 2.2 * s; fol.add(f1);
  const f2 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.7 * s, 10, 8), lam({ color: 0x8a9a5a })));
  f2.position.set(0.5 * s, 2.8 * s, 0.2 * s); fol.add(f2);
  g.add(fol); g.position.set(x, 0, z); scene.add(g);
  treeG.push(fol); return g;
}
tree(-6.5, -9, 1.0); tree(6.5, -7, 1.25); tree(-11, -6.5, 0.9);
const hillMat = lam({ color: 0x8a9a7a });
[[-15, -21], [0, -22], [15, -21]].forEach(([hx, hz], i) => {
  const hill = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), hillMat);
  hill.scale.set(1, 0.22, 0.5); hill.position.set(hx, 0, hz); scene.add(hill);
});

// =====================================================================
// CHARACTER CARDS
// =====================================================================
import * as Story from './story.js';
const { TOTAL, shotAt, camFor, HERO } = Story;
const CAST = Story.CAST || null; // story agent fills CAST in story.js: CAST[shot.id] = [{who,x,z,s,expr,R,L,speak}]

const CARD_CW = 1200, CARD_CH = 2000, CARD_M = 2.05;
const cardGeo = new THREE.PlaneGeometry(CARD_M * 0.6, CARD_M); cardGeo.translate(0, CARD_M / 2 - CARD_M * 0.025, 0);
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
// Raju ke signature props — side tuft + narangi gamchhe ka latakta sira (sar ke tilt ke saath ghume)
function drawRajuProps(p, seed, headRot = null) {
  const Hb = T.headBlob(seed, 118, 0), hc = T.headCenter(seed);
  const cx = 300, chin = hc + Hb.b;
  p.rot = headRot;
  p.stroke([[cx + 18, hc - Hb.b * 0.95], [cx + 34, hc - Hb.b * 1.28]], 10, '#1e1a20');
  p.stroke([[cx + 30, hc - Hb.b * 0.95], [cx + 52, hc - Hb.b * 1.18]], 8, '#1e1a20');
  p.rot = null;
  const HH = 2 * Hb.b, bandY = chin + 0.22 * HH;
  p.poly([[cx - 96, bandY - 6], [cx - 72, bandY - 6], [cx - 72, bandY + 0.55 * HH], [cx - 96, bandY + 0.55 * HH]], '#c2410c', 2);
  p.stroke([[cx - 90, bandY + 0.1 * HH], [cx - 78, bandY + 0.1 * HH]], 2, '#f5e9d0');
  p.stroke([[cx - 90, bandY + 0.3 * HH], [cx - 78, bandY + 0.3 * HH]], 2, '#f5e9d0');
}
// EXPR FALLBACK — toon.js FACE me sirf ye expr hain: neutral/stern/grin/laugh/whistle/
// nervous/shock/relief/relief_open/dazed/pained/smile/smile_closed/lick/wonder/snore/stubborn/squint.
// story.js ke 'determined'/'proud'/'curious'/'sad' FACE me NAHI — bina map ke renderer crash
// karta hai (FACE[expr] undefined → 'eye' read error, frame 820/s09a par pakda gaya).
// Closest valid look par map karo; story agent aage se sirf valid expr use kare.
const EXPR_FALLBACK = { determined: 'stern', proud: 'smile', curious: 'neutral', sad: 'pained' };
function drawChar(card, seed, outfit, expr, R, L, f, camPos, x, y, z, s = 1.03, step = 0, lift = null, tilt = 0, mouth = null, props = false) {
  expr = EXPR_FALLBACK[expr] || expr;
  const idl = idle(f, seed), blink = blinkAt(f, seed);
  const liftQ = lift === null ? '' : q(lift, 1);
  const tiltBody = Math.round(idl.tilt + tilt * 3);
  const tiltHead = Math.round(idle(f, seed + 2).headTilt + tilt * 6);
  const key = `${seed}|${expr}|${R}|${L}|${blink}|${q(idl.bob, 2)}|${tiltBody}|${q(step, 2)}|${liftQ}|${mouth || ''}`;
  let headRot = null;
  const Ah = tiltBody + tiltHead;
  if (Ah) {
    const Hb0 = T.headBlob(seed, 118, 0);
    const chinR = T.headCenter(seed) + Hb0.b - 0.08 * Hb0.b;
    const lever = ((outfit.stout ? 1.12 : 1.08) - 0.12) * 2 * Hb0.b;
    const rB = (tiltBody * Math.PI) / 180;
    headRot = [(Ah * Math.PI) / 180, 300, chinR, lever * Math.sin(rB), lever * (1 - Math.cos(rB))];
  }
  card.draw(key, (p) => {
    T.romanFront(p, outfit, {
      seed, expr, R, L, blink, bob: q(idl.bob, 2), tilt: tiltBody,
      headTilt: tiltHead, wv: f * 0.18, step, lift: lift === null ? 0 : lift, mouth,
    });
    if (props === 'raju') drawRajuProps(p, seed, headRot);
  });
  card.place(x, y, z, camPos, s);
}
// FRESH hero — RAJU (~30, daily-wage mazdoor): feeka neela kurta + narangi gamchha, NO moochh, side tuft.
const RAJU = { tunic: '#5b7a9a', shirt: '#e8e0cc', skin: '#8a5a34', hair: '#1e1a20', hairStyle: 'side', toga: '#c2410c', togaPrint: false };
// Background walkers (gaon ki gali): aunty gulabi dress, aadmi hara kurta.
const WALK_AUNTY = { tunic: '#c25a7a', shirt: '#fef3c7', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', dress: '#c25a7a' };
const WALK_MAN = { tunic: '#5d7a4a', shirt: '#fef3c7', skin: '#9a6a42', hair: '#2b211c', hairStyle: 'thick' };
// GAON WALA (~50, shak karne wala): hara kurta + safed gamchha (toga sash), moochh, thick hair.
const GAONWALA = { tunic: '#4a7a3a', shirt: '#e8e0cc', skin: '#8a5a34', hair: '#2a201a', hairStyle: 'thick', moustache: '#3a2a1c', toga: '#f5e9d0', togaPrint: false };
// OFFICER (~40, panchayat clerk): safed formal shirt + file (file CAST/R arm se nahi, desk prop se).
const OFFICER = { tunic: '#dcdcdc', shirt: '#ffffff', skin: '#a06a3c', hair: '#1e1a20', hairStyle: 'thick' };
// Background laughers (s13) + notice-board crowd (s06/s10).
const LAUGHER1 = { tunic: '#b07a3a', skin: '#8a5a34', hair: '#1e1a20', hairStyle: 'thick', moustache: '#2a201a' };
const LAUGHER2 = { tunic: '#7a5a8a', skin: '#9a6a42', hair: '#14100c', hairStyle: 'thick' };
const CROWD1 = { tunic: '#5a7a8a', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#3a2a1c' };
const CROWD2 = { tunic: '#c25a7a', shirt: '#fef3c7', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', dress: '#c25a7a' };
const rajuCard = new Card(), walkAuntyCard = new Card(), walkManCard = new Card();
const gaonwalaCard = new Card(), officerCard = new Card(), laugher1Card = new Card(), laugher2Card = new Card(), crowd1Card = new Card(), crowd2Card = new Card();
const ALL_CARDS = [rajuCard, walkAuntyCard, walkManCard, gaonwalaCard, officerCard, laugher1Card, laugher2Card, crowd1Card, crowd2Card];
// CAST dispatch tables (renderFrame): who -> card / outfit / toon seed.
const CARDS = { raju: rajuCard, gaonwala: gaonwalaCard, officer: officerCard, laugher1: laugher1Card, laugher2: laugher2Card, crowd1: crowd1Card, crowd2: crowd2Card, walkaunty: walkAuntyCard, walkman: walkManCard };
const OUTFITS = { raju: RAJU, gaonwala: GAONWALA, officer: OFFICER, laugher1: LAUGHER1, laugher2: LAUGHER2, crowd1: CROWD1, crowd2: CROWD2, walkaunty: WALK_AUNTY, walkman: WALK_MAN };
const SEEDS = { raju: 7, gaonwala: 41, officer: 52, laugher1: 63, laugher2: 71, crowd1: 83, crowd2: 91, walkaunty: 31, walkman: 34 };
// Character home positions (WORLD coords — CAST x,z bhi world me hote hain; SETS.md dekho).
const HOMES = {
  raju: [0.7, 0.3], gaonwala: [-29.2, 0.6], officer: [28.0, -2.0],
  laugher1: [-30.5, 1.2], laugher2: [-26.0, 1.0], crowd1: [-31.5, -1.5], crowd2: [-25.0, -1.0],
  walkaunty: [-9, -3.5], walkman: [9, -4.3],
};

// ---------- kaam wali deewaar (hero ke bagal me — eent lagane ki jagah) ----------
const wallWork = wallSeg(1.0, -0.9, 0.9, true);
// deewaar ke upar taazi eent + gara (mortar) ka dher
const topBrick = shadowed(box(0.42, 0.13, 0.2, brickSingleMat));
topBrick.position.set(0.8, 0.99, -0.9); topBrick.rotation.y = 0.05; scene.add(topBrick);
const mortarBlob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lam({ color: 0xd8cbb2 }));
mortarBlob.scale.set(1, 0.45, 1); mortarBlob.position.set(0.6, 0.96, -0.9); mortarBlob.receiveShadow = true; scene.add(mortarBlob);
// haath wali eent — Raju ke badhe haath ke paas (pehli render ke baad position verify hogi)
const handBrick = shadowed(box(0.3, 0.09, 0.15, brickSingleMat));
handBrick.position.set(1.05, 1.13, -0.14); handBrick.rotation.set(0, 0.4, -0.25); scene.add(handBrick);

// ---------- groups: hook (finished house) vs construction vs room ----------
// buildGroup = banta hua ghar (s04 + full build b5/b6) · plotBoardGroup = MUFT PLOT board
const buildGroup = new THREE.Group(); scene.add(buildGroup);
[wallA1, wallA2, wallB, wallWork, topBrick, mortarBlob, handBrick, trowel, stackG, sand, shovel, cb1, cb2, bucket, waterTop, pot, ...wallTopBricks].forEach((m) => buildGroup.add(m));
const plotBoardGroup = new THREE.Group(); scene.add(plotBoardGroup);
[heroBoard, ...boardPosts].forEach((m) => plotBoardGroup.add(m));
[sanctionBoard, digitalBoard, pakkaBoard, stampBoard, regBoard].forEach((g) => plotBoardGroup.add(g));

// ---------- FINISHED HOUSE — hook (s01a–d): pakka ghar, result pehle ----------
const finishedGroup = new THREE.Group(); scene.add(finishedGroup);
const finWallMat = lam({ map: tex(plaster(71, 36), 1, 2), color: 0xe8dcc0 });
const finRoofMat = lam({ color: 0x8a5a44 });
function finWall(w, h, d, x, y, z) { const m = shadowed(box(w, h, d, finWallMat)); m.position.set(x, y, z); finishedGroup.add(m); return m; }
finWall(3.2, 2.6, 0.2, 0, 1.3, -4.05);      // back
finWall(0.2, 2.6, 2.5, -1.6, 1.3, -2.8);    // left
finWall(0.2, 2.6, 2.5, 1.6, 1.3, -2.8);     // right
finWall(1.15, 2.6, 0.2, -1.02, 1.3, -1.55); // front-left (door ke bayein)
finWall(1.15, 2.6, 0.2, 1.02, 1.3, -1.55);  // front-right (door ke dayein)
finWall(0.9, 0.6, 0.2, 0, 2.3, -1.55);      // lintel (door ke upar)
const finRoof = shadowed(box(3.8, 0.14, 3.1, finRoofMat));
finRoof.position.set(0, 2.67, -2.8); finRoof.rotation.z = 0.06; finishedGroup.add(finRoof);
const finDoor = box(0.9, 2.0, 0.06, lam({ color: 0x5a3b2a }));
finDoor.position.set(0, 1.0, -1.52); finishedGroup.add(finDoor);
winFrame(1.02, 1.6, -1.44, 0.6, 0.8, finishedGroup, true);
// board — "₹2 LAKH KA GHAR" + tag "PLOT ₹0" (hook ka hero board)
const finBoardTex = textBoard(640, 420, (g, w, h) => {
  g.fillStyle = '#1e3d2f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#f5e9d0'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = '#f5c542'; g.font = 'bold 120px sans-serif'; g.textAlign = 'center';
  g.fillText('₹2 LAKH', w / 2, 170);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 84px sans-serif';
  g.fillText('KA GHAR', w / 2, 280);
  g.fillStyle = '#f5c542'; g.font = 'bold 40px sans-serif';
  g.fillText('PLOT ₹0', w / 2, 360);
});
const finPostMat = lam({ color: 0x5a4632 });
const finPosts = [];
// V2 — finBoard daayein (x -1.1→-0.8) taaki s01b/s18a/s21a me baayein kinare se kata na ho;
// posts bhi saath chalte hain (board chhupe to posts bhi chhupenge — renderFrame dekho).
[-1.4, -0.2].forEach((px) => {
  const p = shadowed(box(0.09, 1.9, 0.09, finPostMat));
  p.position.set(px, 0.95, -0.9); finishedGroup.add(p); finPosts.push(p);
});
const finBoard = boardMesh(1.3, 0.9, finBoardTex);
finBoard.position.set(-0.8, 1.25, -0.9); finBoard.rotation.y = 0.1;
finBoard.receiveShadow = true; finishedGroup.add(finBoard);

// ---------- ROOM — kiraye ka ek kamra (s02/s03/s05), group at (14,0,0) ----------
const roomGroup = new THREE.Group(); roomGroup.position.set(14, 0, 0); scene.add(roomGroup);
const roomFloorMat = lam({ color: 0x9a7a55 });
const roomWallMat = lam({ map: tex(plaster(71, 36), 1, 2), color: 0xd8c8a8 });
const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), roomFloorMat);
roomFloor.rotation.x = -Math.PI / 2; roomFloor.position.set(0, 0.01, 0.5); roomFloor.receiveShadow = true; roomGroup.add(roomFloor);
const roomBack = shadowed(box(8, 6.0, 0.2, roomWallMat)); roomBack.position.set(0, 3.0, -1.5); roomGroup.add(roomBack);
const roomLeft = shadowed(box(0.2, 6.0, 5, roomWallMat)); roomLeft.position.set(-3, 3.0, 0.5); roomGroup.add(roomLeft);
// chhoti khidki — roshni andar (winFrame helper: frame + lit glass + sill)
winFrame(-1.2, 2.0, -1.38, 0.7, 0.9, roomGroup, true);
// tally board — "10 SAAL" (10 saal kiraye par)
const tallyTex = textBoard(360, 280, (g, w, h) => {
  g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a4632'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
  g.strokeStyle = '#3a2a1a'; g.lineWidth = 5;
  for (let grp = 0; grp < 2; grp++) {
    const x0 = 60 + grp * 150;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + k * 28, 60); g.lineTo(x0 + k * 28, 140); g.stroke(); }
    g.beginPath(); g.moveTo(x0 - 10, 140); g.lineTo(x0 + 90, 60); g.stroke();
  }
  g.fillStyle = '#3a2a1a'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
  g.fillText('10 SAAL', w / 2, 220);
});
const tallyBoard = boardMesh(0.9, 0.7, tallyTex);
tallyBoard.position.set(0.7, 1.9, -1.38); roomGroup.add(tallyBoard);
// charpai (bed) + mat + pillow
const charpai = new THREE.Group();
const chFrame = shadowed(box(1.8, 0.12, 0.9, lam({ color: 0x6d5136 }))); chFrame.position.y = 0.35; charpai.add(chFrame);
[[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]].forEach(([lx, lz]) => {
  const leg = box(0.08, 0.35, 0.08, lam({ color: 0x5a4632 })); leg.position.set(lx, 0.175, lz); charpai.add(leg);
});
const chMat = shadowed(box(1.7, 0.06, 0.8, lam({ color: 0xc25a7a }))); chMat.position.y = 0.44; charpai.add(chMat);
const chPillow = shadowed(box(0.4, 0.1, 0.6, lam({ color: 0xf5e9d0 }))); chPillow.position.set(-0.6, 0.5, 0); charpai.add(chPillow);
charpai.position.set(-0.5, 0, 0.8); roomGroup.add(charpai);
// bag + bucket
const roomBag = shadowed(box(0.55, 0.4, 0.35, lam({ color: 0x7a5a3a }))); roomBag.position.set(1.4, 0.2, 0.2); roomGroup.add(roomBag);
const roomBucket = shadowed(cyl(0.2, 0.16, 0.3, lam({ color: 0x5a7a8a }), 14)); roomBucket.position.set(-0.2, 0.15, 2.4); roomGroup.add(roomBucket);

// ---------- ROOM FILL (SAMPLE_DEFECTS fix #1: bare room) — sab kuch apni jagah, base surface par ----------
// khidki ke parde (blank-window defect: lit glass + parde, khidki ab khaali nahi)
const curtainMat = lam({ color: 0xb5654a });
[[-1.68, -1.36], [-0.72, -1.36]].forEach(([cx, cz]) => {
  const cur = box(0.24, 1.05, 0.03, curtainMat); cur.position.set(cx, 2.0, cz); roomGroup.add(cur);
});
// lakdi ki almaariyaan (shelves) — peeche ki deewaar, tally board se saaf (tally x 0.25..1.15, shelf x 1.35..2.65)
const shelfMat = lam({ color: 0x6d5136 });
[1.2, 1.9].forEach((sy) => {
  const sh = shadowed(box(1.3, 0.05, 0.3, shelfMat)); sh.position.set(2.0, sy, -1.32); roomGroup.add(sh);
});
// neeche wali shelf: steel ke bartan (3) — base shelf par
const steelMat = new THREE.MeshPhongMaterial({ color: 0xb8c0c8, shininess: 70 });
[[1.6, 0.11], [1.85, 0.13], [2.12, 0.1]].forEach(([ux, ur], i) => {
  const u = shadowed(cyl(ur, ur * 0.85, 0.2, steelMat, 12)); u.position.set(ux, 1.32, -1.32); roomGroup.add(u);
});
// upar wali shelf: dabbe (2) + chhota ghada — base shelf par
const boxA = shadowed(box(0.35, 0.25, 0.24, lam({ color: 0x8a6a4a }))); boxA.position.set(1.68, 2.05, -1.32); roomGroup.add(boxA);
const boxB = shadowed(box(0.3, 0.2, 0.22, lam({ color: 0x7a8a5a }))); boxB.position.set(2.2, 2.02, -1.32); roomGroup.add(boxB);
const shelfPot = shadowed(cyl(0.09, 0.07, 0.2, lam({ color: 0x9c5a34 }), 10)); shelfPot.position.set(2.45, 2.02, -1.32); roomGroup.add(shelfPot);
// calendar + poster — peeche ki deewaar (calendar bayein, poster dayein-upar)
const calTex = textBoard(300, 400, (g, w, h) => {
  g.fillStyle = '#f5e9d0'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a4632'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = '#8a3a2a'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
  g.fillText('NOVEMBER', w / 2, 60); g.fillText('2026', w / 2, 105);
  g.strokeStyle = '#8a7a5a'; g.lineWidth = 2;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) g.strokeRect(28 + c * 50, 130 + r * 52, 46, 48);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 30px sans-serif'; g.fillText('19', 28 + 3 * 50 + 23, 130 + 2 * 52 + 35);
  g.strokeStyle = '#c2410c'; g.lineWidth = 4; g.beginPath(); g.arc(28 + 3 * 50 + 23, 130 + 2 * 52 + 25, 24, 0, 6.3); g.stroke();
});
const calBoard = boardMesh(0.6, 0.8, calTex); calBoard.position.set(-2.2, 2.7, -1.38); roomGroup.add(calBoard);
const posterTex = textBoard(450, 350, (g, w, h) => {
  g.fillStyle = '#c8a878'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a4632'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center';
  g.fillText('SAPNA', w / 2, 140);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 64px sans-serif'; g.fillText('APNA GHAR', w / 2, 230);
});
const posterBoard = boardMesh(0.9, 0.7, posterTex); posterBoard.position.set(1.9, 2.95, -1.38); roomGroup.add(posterBoard);
// kapde — peeche ki deewaar par chhoti rassi + ek kurta; bayein deewaar par 2 latke kurte (hook)
// (lambi rassi frame kaat-ti thi — isiliye sirf deewaar-par rassi, frame ke paar nahi)
const lineMat = lam({ color: 0xd8c8a8 });
const clothLine = strut(new THREE.Vector3(-2.9, 2.7, -1.34), new THREE.Vector3(-1.0, 2.7, -1.34), 0.012, lineMat);
roomGroup.add(clothLine);
const hangKurta = box(0.5, 0.6, 0.03, lam({ color: 0x7a8a5a })); hangKurta.position.set(-2.0, 2.38, -1.34); roomGroup.add(hangKurta);
[[-2.88, 0.2, '#5b7a9a'], [-2.88, 1.0, '#c25a5a']].forEach(([hx, hz, col]) => {
  const k = box(0.04, 0.9, 0.5, lam({ color: col })); k.position.set(hx, 1.95, hz); roomGroup.add(k);
  const hook = box(0.06, 0.06, 0.06, lam({ color: 0x3a2a1a })); hook.position.set(-2.94, 2.42, hz); roomGroup.add(hook);
});
// chhoti mez + steel plate + glass — mez ke upar, base mez par
const tableMat = lam({ color: 0x6d5136 });
const tableTop = shadowed(box(0.9, 0.05, 0.6, tableMat)); tableTop.position.set(2.0, 0.55, 1.6); roomGroup.add(tableTop);
[[-0.38, -0.23], [0.38, -0.23], [-0.38, 0.23], [0.38, 0.23]].forEach(([lx, lz]) => {
  const leg = box(0.06, 0.55, 0.06, tableMat); leg.position.set(2.0 + lx, 0.275, 1.6 + lz); roomGroup.add(leg);
});
const tablePlate = shadowed(cyl(0.14, 0.14, 0.02, steelMat, 14)); tablePlate.position.set(1.85, 0.59, 1.55); roomGroup.add(tablePlate);
const tableGlass = shadowed(cyl(0.05, 0.04, 0.12, steelMat, 10)); tableGlass.position.set(2.2, 0.64, 1.7); roomGroup.add(tableGlass);
// farsh ki chaadar (mat) — charpai ke saamne, farsh par
const roomMat = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), lam({ color: 0xa85a44 }));
roomMat.rotation.x = -Math.PI / 2; roomMat.position.set(-0.5, 0.02, 2.0); roomMat.receiveShadow = true; roomGroup.add(roomMat);
// steel plate farsh par (charpai ke paas) + dusri balti + chhota peetal ghada
const floorPlate = shadowed(cyl(0.16, 0.16, 0.02, steelMat, 14)); floorPlate.position.set(0.9, 0.03, 2.3); roomGroup.add(floorPlate);
const roomBucket2 = shadowed(cyl(0.18, 0.15, 0.28, lam({ color: 0x6a8a5a }), 14)); roomBucket2.position.set(2.6, 0.14, 2.4); roomGroup.add(roomBucket2);
const brassPot = shadowed(cyl(0.13, 0.1, 0.26, new THREE.MeshPhongMaterial({ color: 0xb08a3a, shininess: 80 }), 12));
brassPot.position.set(-2.4, 0.13, 2.2); roomGroup.add(brassPot);

// =====================================================================
// STREET — gaon ki gali (group at -28,0,0) · notice board + chai dukaan + colony gate
// Local coords; world = local + (-28, 0, 0). Layout PLOT ko mirror karta hai (story.js
// cameras isi par likhe hain): lane local z=-3.6, notice board local (-1.15,1.25,-2.4),
// Raju gali me local z=-3.5 par chalta hai, cameras +z se dekhte hain.
// =====================================================================
const streetGroup = new THREE.Group(); streetGroup.position.set(-28, 0, 0); scene.add(streetGroup);
// gali — dhool-mitti ki sadak (lane), local X ke saath, z=-3.6 par
const streetLane = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), lam({ map: tex(dirt(11), 4, 1), color: 0x9a7a55 }));
streetLane.rotation.x = -Math.PI / 2; streetLane.position.set(0, 0.01, -3.6); streetLane.receiveShadow = true; streetGroup.add(streetLane);
// ghar — house() jaisa, par streetGroup ke andar (rotY: 0 = darwaza +z ki taraf, PI = -z ki taraf)
function sHouse(x, z, w, h, d, wallCol, roofCol, litWin, rotY = 0) {
  const g = new THREE.Group();
  const body = shadowed(box(w, h, d, lam({ map: tex(plaster(71, 36), 1, 2), color: wallCol })));
  body.position.y = h / 2; g.add(body);
  const roof = shadowed(box(w + 0.5, 0.14, d + 0.5, lam({ map: tex(tinRoof(53), 2, 1), color: roofCol })));
  roof.position.y = h + 0.07; roof.rotation.z = 0.07; g.add(roof);
  const door = box(0.8, 1.5, 0.06, lam({ color: 0x5a3b2a }));
  door.position.set(0.6, 0.75, d / 2 + 0.01); g.add(door);
  winFrame(-w / 4, 1.5, d / 2, 0.6, 0.8, g, litWin);
  if (w > 3.6) winFrame(w / 4 + 0.4, 1.5, d / 2, 0.6, 0.8, g, false);
  g.position.set(x, 0, z); g.rotation.y = rotY; streetGroup.add(g); return g;
}
sHouse(-5.5, -7.2, 4.0, 2.6, 3.0, 0xd8c8a8, 0x9a5a44, false, 0);
sHouse(-1.0, -7.5, 3.6, 2.4, 3.0, 0xa8b898, 0x8a4a3a, true, 0);
sHouse(3.5, -7.2, 3.6, 2.8, 3.2, 0xc8a878, 0x7a4a3a, false, 0);
sHouse(-4.0, 4.5, 3.8, 2.5, 3.0, 0xd8c8a8, 0x9a5a44, false, Math.PI);
sHouse(1.0, 4.8, 3.6, 2.4, 3.0, 0xc8b898, 0x8a4a3a, true, Math.PI);
sHouse(5.5, 4.5, 4.0, 2.6, 3.0, 0xa8b898, 0x7a4a3a, false, Math.PI);
// ped (3) — foliage treeG me (hawa me halke sway ke liye, plot wale pedon jaisa)
function sTree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = shadowed(cyl(0.13 * s, 0.18 * s, 1.8 * s, lam({ color: 0x5a4632 }), 8));
  trunk.position.y = 0.9 * s; g.add(trunk);
  const fol = new THREE.Group();
  const f1 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.95 * s, 10, 8), lam({ color: 0x7a8a52 })));
  f1.position.y = 2.2 * s; fol.add(f1);
  const f2 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.7 * s, 10, 8), lam({ color: 0x8a9a5a })));
  f2.position.set(0.5 * s, 2.8 * s, 0.2 * s); fol.add(f2);
  g.add(fol); g.position.set(x, 0, z); streetGroup.add(g);
  treeG.push(fol); return g;
}
sTree(-7, -2.5, 1.0); sTree(8.8, -5.5, 1.0); sTree(-7.5, 2.8, 0.9); // V2 — gate wala ped (7.2,-3.0) gate sign ko dhakta tha → purab-uttar hata diya
// door ki pahadiyan (local z=-12 → world z=-12, sky plane se aage)
[[-6, -12], [0, -13], [6, -12]].forEach(([hx, hz]) => {
  const hill = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), hillMat);
  hill.scale.set(1, 0.22, 0.5); hill.position.set(hx, 0, hz); streetGroup.add(hill);
});
// bijli ke khambe + taar — gali (z=-3.6) ke dono kinaron par, khambe z=-4.9 / -2.3
const poleMat = lam({ color: 0x4a3a28 });
[[-6, -4.9], [6, -4.9], [-6, -2.3], [6, -2.3]].forEach(([px, pz]) => {
  const pole = shadowed(cyl(0.07, 0.09, 3.2, poleMat, 8)); pole.position.set(px, 1.6, pz); streetGroup.add(pole);
});
const wireMat = lam({ color: 0x2a201a });
[[-4.9, -2.3]].forEach(([wz1, wz2]) => {
  streetGroup.add(strut(new THREE.Vector3(-6, 3.15, wz1), new THREE.Vector3(0, 2.9, wz1), 0.015, wireMat));
  streetGroup.add(strut(new THREE.Vector3(0, 2.9, wz1), new THREE.Vector3(6, 3.15, wz1), 0.015, wireMat));
  streetGroup.add(strut(new THREE.Vector3(-6, 3.15, wz2), new THREE.Vector3(0, 2.9, wz2), 0.015, wireMat));
  streetGroup.add(strut(new THREE.Vector3(0, 2.9, wz2), new THREE.Vector3(6, 3.15, wz2), 0.015, wireMat));
});
// chai ki dukaan — counter + chhat + ketli + glass (story.js: local (2.5,0,-2), Raju ke s05a spot ke paas)
const stall = new THREE.Group();
const stallCounter = shadowed(box(1.2, 0.9, 0.6, lam({ color: 0x7a5a3a }))); stallCounter.position.y = 0.45; stall.add(stallCounter);
const stallTop = box(1.3, 0.05, 0.7, lam({ color: 0x5a4632 })); stallTop.position.y = 0.92; stall.add(stallTop);
[[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]].forEach(([lx, lz]) => {
  const p = cyl(0.035, 0.035, 0.85, poleMat, 6); p.position.set(lx, 1.35, lz); stall.add(p);
});
const stallRoof = shadowed(box(1.5, 0.06, 0.9, lam({ color: 0x8a4a3a }))); stallRoof.position.y = 1.8; stallRoof.rotation.z = 0.05; stall.add(stallRoof);
const kettle = shadowed(cyl(0.12, 0.14, 0.22, steelMat, 12)); kettle.position.set(-0.3, 1.06, 0); stall.add(kettle);
[[0.05, 0.05], [0.2, -0.05], [0.35, 0.08]].forEach(([gx, gz]) => {
  const gl = shadowed(cyl(0.04, 0.035, 0.09, steelMat, 8)); gl.position.set(gx, 0.99, gz); stall.add(gl);
});
const jar = shadowed(cyl(0.09, 0.09, 0.2, lam({ color: 0xc8a878 }), 10)); jar.position.set(0.45, 1.05, -0.1); stall.add(jar);
stall.position.set(2.5, 0, -2.0); streetGroup.add(stall);
// s04 construction corner — Raju (local (1,-1.0)) ke paas eenton ka dher + ret (s04 camera look (1,1.0,-1.0))
const stStack = new THREE.Group();
[0, 0.14, 0.28].forEach((oy, i) => {
  const b = shadowed(box(0.42, 0.14, 0.2, brickSingleMat));
  b.position.set(0, 0.07 + oy, 0); b.rotation.y = (i % 2 ? 0.08 : -0.05); stStack.add(b);
});
stStack.position.set(1.5, 0, -1.6); streetGroup.add(stStack);
const stSand = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.4, 12), lam({ map: tex(dirt(7), 1, 1), color: 0xd9c08a })));
stSand.position.set(-0.6, 0.2, -1.9); streetGroup.add(stSand);
// NOTICE BOARD — "19 NOVEMBER • 15 LAKH MUFT PLOT" (s06) — anchor EXACT local (-1.15,1.25,-2.4).
// s06b camera look local (-1.3,1.4,-2.0): board dead-centre.
const noticeBoard = boardOnPosts(streetGroup, 1.6, 1.05, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 84px sans-serif'; g.fillText('19 NOVEMBER', w / 2, 170);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 58px sans-serif'; g.fillText('15 LAKH MUFT PLOT', w / 2, 290);
}, -1.15, 1.25, -2.4, 0.05);
// ANNOUNCEMENT BOARD — "15 LAKH MUFT PLOT" (gold, s07) — notice board ke dayein.
// ⚠️ STORY AGENT: s07a abhi local (-1.15,1.35,-2.4) par aim karta hai (notice board) —
// gold board (0.75,...) frame se bahar hai. s07a MUST re-aim: pos/look x -29.15→-27.25 (world).
const announceBoard = boardOnPosts(streetGroup, 1.5, 1.0, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 120px sans-serif'; g.fillText('15 LAKH', w / 2, 200);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 84px sans-serif'; g.fillText('MUFT PLOT', w / 2, 330);
}, 0.75, 1.25, -2.4, -0.05);
// PMAY-G BOARD — "PMAY-G • BHOOMIHEEN PEHLE" (s20b) — notice board ke bayein.
// ⚠️ STORY AGENT: s20b abhi local (-1.15,1.3,-2.4) par aim karta hai — PMAY-G board (-2.95,...)
// frame se bahar hai. s20b MUST re-aim: pos/look x -29.15→-30.95 (world).
const pmayBoard = boardOnPosts(streetGroup, 1.5, 0.9, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 100px sans-serif'; g.fillText('PMAY-G', w / 2, 190);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 52px sans-serif'; g.fillText('BHOOMIHEEN PEHLE', w / 2, 300);
}, -3.75, 1.25, -2.4, 0.08);
// COLONY GATE — "15 LAKH PARIVAR" (s19) — gali ke purab sire, lane (z=-3.6) ke aar-paar.
// Board dono taraf se dikhe — isiliye do planes, peeth se peeth (A faces +x, B faces -x).
// Drone wide (s19a, camera world (-28,8,10)) se gate structure dikhta hai; board ka text
// lane-axis se padho (camera world x > -21.2 → A, x < -21.2 → B).
const gateTex = textBoard(720, 340, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 110px sans-serif'; g.fillText('15 LAKH', w / 2, 140);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 84px sans-serif'; g.fillText('PARIVAR', w / 2, 260);
});
[[-4.8], [-2.4]].forEach(([pz]) => {
  const pillar = shadowed(box(0.35, 2.1, 0.35, stoneMat)); pillar.position.set(6.8, 1.05, pz); streetGroup.add(pillar);
});
const gateBeam = shadowed(box(0.3, 0.25, 2.9, lam({ color: 0x5a4632 }))); gateBeam.position.set(6.8, 2.2, -3.6); streetGroup.add(gateBeam);
const gateBoardA = boardMesh(2.4, 0.85, gateTex); gateBoardA.position.set(6.78, 2.95, -3.6); gateBoardA.rotation.y = Math.PI / 2; gateBoardA.receiveShadow = true; streetGroup.add(gateBoardA);
const gateBoardB = boardMesh(2.4, 0.85, gateTex); gateBoardB.position.set(6.82, 2.95, -3.6); gateBoardB.rotation.y = -Math.PI / 2; gateBoardB.receiveShadow = true; streetGroup.add(gateBoardB);
// V2 — gali foreground detail (wide shots ka neeche ka khaali mitti band bhare):
// CHHOTE chaudi ghaas ke tukde (0.9) + neeche patthar, lane ke dono kinaron par
// (local z -4.1..-3.8 aur -2.4..-1.8). Sab flat/neeche — chalne walon aur board ki
// sightlines ko kabhi block nahi karte.
[[-3, -3.9], [0, -4.1], [3, -3.8], [-2, -2.2], [1.5, -1.8], [4, -2.4], [-4.5, -4.5], [1.5, -4.0], [-0.5, -2.0], [5, -1.5]].forEach(([gx, gz], i) => {
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), grassMat);
  gp.rotation.x = -Math.PI / 2; gp.rotation.z = (i * 1.1) % 1.5 - 0.75; gp.position.set(gx, 0.02, gz);
  gp.receiveShadow = true; streetGroup.add(gp);
});
[[-4.5, -4.2], [4.5, -4.0], [-1, -1.5], [3.5, -1.2]].forEach(([sx, sz]) => {
  const st = shadowed(box(0.3, 0.18, 0.3, stoneMat));
  st.position.set(sx, 0.09, sz); streetGroup.add(st);
});

// ---------- TEMPO — simple box-van (s03b background) ----------
// Parked home local (-5.5, 0, -4.3) — lane ke uttar kinare. CAST-driven:
// CAST entry {who:'tempo', x, z} (WORLD coords) use us jagah le jata hai; x2/z2 ho to
// shot ke u se lerp karta hai (guzarta hua tempo). Path: lane ke saath local z=-4.3,
// local x -6..+6 (world x -34..-22, world z -4.3) — Raju se 0.8 peeche (z -3.5 vs -4.3).
const TEMPO_HOME = [-5.5, -4.3];
const tempoGroup = new THREE.Group();
const tempoCargo = shadowed(box(1.6, 1.1, 0.95, lam({ color: 0x7a8a9a }))); tempoCargo.position.set(-0.3, 1.05, 0); tempoGroup.add(tempoCargo);
const tempoCab = shadowed(box(0.8, 0.85, 0.9, lam({ color: 0x5a7a8a }))); tempoCab.position.set(0.9, 0.9, 0); tempoGroup.add(tempoCab);
const tempoChassis = box(2.1, 0.12, 0.8, lam({ color: 0x4a3a28 })); tempoChassis.position.set(0.1, 0.42, 0); tempoGroup.add(tempoChassis);
const tempoGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), lam({ map: litWinTex }));
tempoGlass.position.set(1.31, 1.05, 0); tempoGlass.rotation.y = Math.PI / 2; tempoGroup.add(tempoGlass);
[[-0.9, -0.5], [-0.9, 0.5], [0.9, -0.5], [0.9, 0.5]].forEach(([wx, wz]) => {
  const wh = cyl(0.22, 0.22, 0.12, lam({ color: 0x2a2a2a }), 10);
  wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.22, wz); tempoGroup.add(wh);
});
tempoGroup.position.set(TEMPO_HOME[0], 0, TEMPO_HOME[1]); streetGroup.add(tempoGroup);

// =====================================================================
// OFFICE — panchayat/ration counter (group at +28,0,0) · desk + files + stamp + ration card
// Local coords; world = local + (28, 0, 0).
// COORDINATION 2026-11-29: story.js office layout (counter local (0,0,-1), officer local
// (0,0,-2), Raju local (-0.5,0.5), eligibility board local (0.5,1.8,-2.5)) ke hisaab se
// kamra GEHRA hai: back wall local z=-2.6 (pehle -1.5 — board z=-2.5 deewaar ke peeche chhup jata).
// =====================================================================
const officeGroup = new THREE.Group(); officeGroup.position.set(28, 0, 0); scene.add(officeGroup);
const offFloor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6.4), lam({ color: 0xa08a6a }));
offFloor.rotation.x = -Math.PI / 2; offFloor.position.set(0, 0.01, 0.6); offFloor.receiveShadow = true; officeGroup.add(offFloor);
const offWallMat = lam({ map: tex(plaster(71, 36), 1, 2), color: 0xd8c8a8 });
const offBack = shadowed(box(6, 4.5, 0.2, offWallMat)); offBack.position.set(0, 2.25, -2.6); officeGroup.add(offBack);
const offLeft = shadowed(box(0.2, 4.5, 6.4, offWallMat)); offLeft.position.set(-3, 2.25, 0.6); officeGroup.add(offLeft);
// roshni wali khidki (lit glass — blank nahi)
winFrame(1.8, 2.0, -2.48, 0.7, 0.9, officeGroup, true);
// poster — "PANCHAYAT KARYALAYA" (peeche ki deewaar)
const offPosterTex = textBoard(500, 350, (g, w, h) => {
  g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a4632'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#3a5a3a'; g.font = 'bold 62px sans-serif'; g.textAlign = 'center';
  g.fillText('PANCHAYAT', w / 2, 140);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 62px sans-serif'; g.fillText('KARYALAYA', w / 2, 230);
});
const offPoster = boardMesh(1.0, 0.7, offPosterTex); offPoster.position.set(-1.8, 2.7, -2.48); officeGroup.add(offPoster);
// eligibility board (chhota, wall-mounted — bina posts ke, deewaar par) — "AAY ₹1.20 LAKH SE KAM" (s08b)
// EXACT local (0.5, 1.8, -2.5) — deewaar ka face -2.5 hai, board -2.48 par. Raju local (-0.5,0.5)
// se 1.0 dayein — uske seedha peeche NAHI.
const eligTex = textBoard(550, 250, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5e9d0'; g.font = 'bold 54px sans-serif'; g.fillText('AAY ₹1.20 LAKH', w / 2, 105);
  g.fillStyle = '#f5c542'; g.font = 'bold 54px sans-serif'; g.fillText('SE KAM', w / 2, 180);
});
const eligBoard = boardMesh(1.1, 0.5, eligTex); eligBoard.position.set(0.5, 1.8, -2.48); officeGroup.add(eligBoard);
// deewaar ghadi (clock) — bayein deewaar ke paas, peeche
const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), lam({ color: 0xf5e9d0 }));
clockFace.position.set(-2.6, 3.1, -2.48); officeGroup.add(clockFace);
const clockHand1 = box(0.02, 0.14, 0.01, lam({ color: 0x3a2a1a })); clockHand1.position.set(-2.6, 3.15, -2.46); clockHand1.rotation.z = -0.6; officeGroup.add(clockHand1);
const clockHand2 = box(0.02, 0.18, 0.01, lam({ color: 0x3a2a1a })); clockHand2.position.set(-2.6, 3.14, -2.46); clockHand2.rotation.z = 0.9; officeGroup.add(clockHand2);
// desk (counter) — local (0,0,-1.0), story.js ke hisaab se; upar files, stamp + ink pad, ration card, pen stand
const deskMat = lam({ color: 0x6d5136 });
const deskTop = shadowed(box(1.8, 0.08, 0.9, deskMat)); deskTop.position.set(0, 0.78, -1.0); officeGroup.add(deskTop);
[[-0.8, -1.38], [0.8, -1.38], [-0.8, -0.62], [0.8, -0.62]].forEach(([lx, lz]) => {
  const leg = box(0.08, 0.78, 0.08, deskMat); leg.position.set(lx, 0.39, lz); officeGroup.add(leg);
});
const fileCols = ['#f5e9d0', '#d8d8d8', '#b8c8d8'];
fileCols.forEach((col, i) => {
  const f = shadowed(box(0.35, 0.06, 0.25, lam({ color: col })));
  f.position.set(-0.6, 0.85 + i * 0.065, -1.1); f.rotation.y = (i - 1) * 0.08; officeGroup.add(f);
});
const inkPad = shadowed(box(0.16, 0.03, 0.12, lam({ color: 0x2a2a4a }))); inkPad.position.set(0.55, 0.835, -1.15); officeGroup.add(inkPad);
const stamp = shadowed(cyl(0.05, 0.055, 0.08, lam({ color: 0x5a3b2a }), 10)); stamp.position.set(0.55, 0.86, -0.9); officeGroup.add(stamp);
const rationCard = shadowed(box(0.32, 0.02, 0.22, lam({ color: 0xffffff }))); rationCard.position.set(0.1, 0.83, -0.8); rationCard.rotation.y = 0.15; officeGroup.add(rationCard);
const cardStripe = box(0.32, 0.005, 0.04, lam({ color: 0xc2410c })); cardStripe.position.set(0.1, 0.842, -0.86); cardStripe.rotation.y = 0.15; officeGroup.add(cardStripe);
const penStand = shadowed(cyl(0.04, 0.04, 0.1, lam({ color: 0x3a5a3a }), 8)); penStand.position.set(-0.15, 0.87, -1.25); officeGroup.add(penStand);
// officer ki kursi (desk ke peeche) + visitor ki kursi (desk ke saamne)
function offChair(x, z, rotY) {
  const g = new THREE.Group();
  const seat = shadowed(box(0.5, 0.08, 0.5, lam({ color: 0x5a4632 }))); seat.position.y = 0.45; g.add(seat);
  const back = shadowed(box(0.5, 0.6, 0.08, lam({ color: 0x5a4632 }))); back.position.set(0, 0.8, -0.24); g.add(back);
  [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => {
    const leg = box(0.06, 0.45, 0.06, lam({ color: 0x4a3a28 })); leg.position.set(lx, 0.225, lz); g.add(leg);
  });
  g.position.set(x, 0, z); g.rotation.y = rotY; officeGroup.add(g); return g;
}
offChair(0, -2.0, 0); offChair(1.5, 1.0, Math.PI);
// file cabinet (dayein taraf, peeche ki deewaar ke saath) + farsh ki chaadar
const cabinet = shadowed(box(0.9, 1.8, 0.45, lam({ color: 0x7a6a55 }))); cabinet.position.set(2.5, 0.9, -2.3); officeGroup.add(cabinet);
[0.55, 1.05, 1.55].forEach((dy) => {
  const line = box(0.8, 0.03, 0.02, lam({ color: 0x5a4632 })); line.position.set(2.5, dy, -2.06); officeGroup.add(line);
});
const offRug = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), lam({ color: 0x8a5a44 }));
offRug.rotation.x = -Math.PI / 2; offRug.position.set(0, 0.02, 1.2); offRug.receiveShadow = true; officeGroup.add(offRug);

// ---------- ENGINE V2 — munh voice envelope se (speak:true wale shots par) ----------
// 3-frame smoothing + gain ~1.7; 0.035 se neeche = band. Bolne wale shot me speak:true do.
const mouthFromEnv = (f) => {
  const at = (k) => ENV[Math.max(0, Math.min(ENV.length - 1, k))] || 0;
  const s = (at(f - 1) + at(f) + at(f + 1)) / 3 * 1.7;
  if (s < 0.035) return null;
  return s > 0.6 ? 'O' : 'o';
};

// =====================================================================
// RENDER — hero shot p01: camera push-in + acting + zinda background
// =====================================================================
window.renderFrame = (f) => {
  const shot = shotAt(f), u = shot.u;
  const cam = camFor(shot, u);
  camera.position.set(...cam.pos); camera.lookAt(...cam.look);
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  if (cam.roll) camera.rotateZ(cam.roll * Math.PI / 180);
  applyEnv(shot.env);
  clouds.forEach((sp, i) => { sp.position.x = -22 + i * 7.5 + Math.sin(f * 0.004 + i) * 0.6; });
  treeG.forEach((fol, i) => { fol.rotation.z = Math.sin(f * 0.02 + i * 1.3) * 0.02; });
  ALL_CARDS.forEach((c) => c.hide());
  const cp = cam.pos;
  const set = shot.set;
  // Finished house: b1 hook + b7 payoff (pakka ghar — s18/s21/s22 cameras usi par likhe hain).
  // b5/b6 (shaam, construction) me buildGroup dikhta hai. Beat se tay — shot-id hardcode nahi.
  const isFinished = set === 'plot' && (shot.beat === 'b1' || shot.beat === 'b7');
  finishedGroup.visible = isFinished;
  buildGroup.visible = set === 'plot' && !isFinished;
  plotBoardGroup.visible = set === 'plot' && !isFinished;
  // V2 — per-shot board visibility: sirf us shot ka HERO board dikhe, baaki sab chhupe.
  // V1 me plot ke 6 boards + gali ke 3 boards ek saath dikhte the — wide shots me kate/
  // occluded boards (post/sar ke peeche) hi dikhte the. Har shot ka hero board:
  const showPlot = { s12a: ['hero'], s14b: ['sanction'], s16a: ['digital'], s16b: ['pakka'], s17a: ['stamp'], s17b: ['reg'] }[shot.id] || [];
  heroBoard.visible = showPlot.includes('hero');
  boardPosts.forEach((p) => { p.visible = showPlot.includes('hero'); });
  sanctionBoard.visible = showPlot.includes('sanction');
  digitalBoard.visible = showPlot.includes('digital');
  pakkaBoard.visible = showPlot.includes('pakka');
  stampBoard.visible = showPlot.includes('stamp');
  regBoard.visible = showPlot.includes('reg');
  // finBoard (pakka ghar wala) — sirf uske hero shots me; s01c/s01d/s18b/s21b close-ups me chhupa
  // (nahi to board ka kinara frame ke kinare par kata hua dikhta).
  const showFin = ['s01a', 's01b', 's18a', 's21a', 's22'].includes(shot.id);
  finBoard.visible = showFin;
  finPosts.forEach((p) => { p.visible = showFin; });
  // gali ke boards: sirf us shot ka hero board (s19a/b me koi wall board nahi — gate hi hero hai)
  const showStreet = { s06a: ['notice'], s06b: ['notice'], s07a: ['announce'], s07b: ['notice'], s20b: ['pmay'] }[shot.id] || [];
  noticeBoard.visible = showStreet.includes('notice');
  announceBoard.visible = showStreet.includes('announce');
  pmayBoard.visible = showStreet.includes('pmay');
  // office eligBoard: s08a me chhupa (board kata tha), s08b me dikhe (poora readable tha)
  eligBoard.visible = shot.id === 's08b';
  // V2 — PANCHAYAT poster: s08b close-up me baayein kinare par kata hua dikhta tha → chhupao
  // (office ki pehchan s08a me poori dikhti hai); baaki office shots me dikhe.
  offPoster.visible = shot.id !== 's08b';
  roomGroup.visible = set === 'room';
  streetGroup.visible = set === 'street';
  officeGroup.visible = set === 'office';
  // Tempo: har frame pehle parked home par reset — CAST tempo entry ho to wahi override karega.
  tempoGroup.position.set(TEMPO_HOME[0], 0, TEMPO_HOME[1]);
  // RAJU — HERO table se HAMESHA (CAST me Raju kabhi nahi hota — CAST "Raju ke alawa" hai).
  const H = HERO[shot.id];
  if (H) {
    const speak = !!(H && H.speak);
    const mouth = speak ? mouthFromEnv(f) : null;
    let hx = H.x, hz = H.z, step = 0;
    if (H.walk) { hx = H.x + (H.walk[0] - H.x) * u; hz = H.z + (H.walk[1] - H.z) * u; step = u * 2; }
    drawChar(rajuCard, 7, RAJU, H.expr, H.R, H.L, f, cp, hx, 0, hz, H.s, step, H.lift ?? null, H.tilt || 0, mouth, 'raju');
  }
  // CAST — HERO ke ALAWA, additive: story agent fills CAST[shot.id] = [{who,x,z,s,expr,R,L,speak}].
  // who maps via CARDS/OUTFITS/SEEDS; x,z WORLD coords. 'tempo' koi Card nahi — tempoGroup ko chalata hai.
  const cast = CAST && CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      if (c.who === 'tempo') {
        const tx = (c.x2 !== undefined) ? c.x + (c.x2 - c.x) * u : c.x;
        const tz = (c.z2 !== undefined) ? c.z + (c.z2 - c.z) * u : c.z;
        tempoGroup.position.set(tx + 28, 0, tz); // CAST world → street local (group x -28)
        continue;
      }
      const card = CARDS[c.who]; if (!card) continue;
      const mouth = c.speak ? mouthFromEnv(f) : null;
      drawChar(card, SEEDS[c.who] ?? 7, OUTFITS[c.who] ?? RAJU, c.expr || 'neutral', c.R || 'hang', c.L || 'hang', f, cp, c.x, 0, c.z, c.s ?? 1, 0, null, 0, mouth, c.who === 'raju' ? 'raju' : false);
    }
  } else if (set === 'plot') {
    // Legacy (koi CAST nahi): plot lane par ghoomte walkers.
    drawChar(walkAuntyCard, 31, WALK_AUNTY, 'neutral', 'hang', 'hang', f, cp, -9 + f * 0.06, 0, -3.5, 0.9, f * 0.033, null, 0, null);
    drawChar(walkManCard, 34, WALK_MAN, 'neutral', 'hang', 'hang', f, cp, 9 - f * 0.06, 0, -4.3, 0.9, f * 0.033, null, 0, null);
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
window.ready = Promise.resolve();
