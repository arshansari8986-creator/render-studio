// "Baal Wala" — SAMPLE engine (L1–L9, ~25 s).
// Fresh world (never reused): neighbourhood saloon interior + gali outside.
// Sets: 'saloon' (origin 0,0,0) + 'gali' (origin -28,0,0).
// Env: morning (hook) → day → evening (light marks time).
// Boards ONLY — NO captions. Hero number ₹84,314 on a gold board (saloon back wall).
// ENGINE V2: envelope.js (real, from voice_final.wav) + mouthFromEnv; speak:true only on
// speaking shots. Expression changes per shot (toon.js has no expr blend — no morph pretense).
// Contract: window.ready, window.renderFrame(f).
import * as THREE from 'three';
import * as FX from './fx.js';
import * as T from './toon.js';
import { idle, blinkAt, q, clamp } from './motion.js';
import { tex, plaster, stone, dirt, grass, tinRoof, planks } from './paint.js';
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
function strut(a, b, r, mat) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = cyl(r, r, len, mat, 6);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return m;
}

// ---------- textures ----------
function brickCanvas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#cbb49a'; g.fillRect(0, 0, 256, 256);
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
// mirror glass — gradient + tirchhi chamak + halki reflected silhouette (chair + naai ka saya).
// Asli reflection nahi, stylised — sheesha ab khaali grey nahi lagta.
const mirrorTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 160);
  gr.addColorStop(0, '#dfe8ea'); gr.addColorStop(0.5, '#b8c8cc'); gr.addColorStop(1, '#8a9aa0');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 160);
  // reflected chair silhouette (neeche, halka)
  g.fillStyle = 'rgba(70,50,40,0.35)';
  g.fillRect(48, 118, 34, 42);
  g.fillRect(40, 96, 50, 22);
  // reflected head/shoulders silhouette (upar-dayein, halka)
  g.fillStyle = 'rgba(60,50,45,0.28)';
  g.beginPath(); g.arc(92, 52, 14, 0, Math.PI * 2); g.fill();
  g.fillRect(78, 66, 28, 26);
  // diagonal shine (tez)
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath(); g.moveTo(20, 160); g.lineTo(70, 0); g.lineTo(92, 0); g.lineTo(42, 160); g.closePath(); g.fill();
  g.fillStyle = 'rgba(60,70,75,0.25)';
  g.fillRect(0, 120, 128, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xffe0b8, 0x8a6a4a, 1.15); scene.add(hemi);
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
// SKY DOME (gola) — chaaron taraf aasmaan, camera chahe jidhar ho ya fov kuch bhi ho,
// upar kabhi kaala band nahi aayega. Flat plane se top edge dikh jaata tha.
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16),
  new THREE.MeshBasicMaterial({ map: SKIES.evening, side: THREE.BackSide, fog: false }));
skyMesh.position.set(0, 0, 0); scene.add(skyMesh);
const sunDiscMat = bas({ color: 0xffb060, fog: false });
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(2.0, 24), sunDiscMat);
sunDisc.position.set(-13, 6.5, -27); scene.add(sunDisc);
const cloudMat = new THREE.SpriteMaterial({ map: FX.puffTexture([[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]), transparent: true, opacity: 0.8, depthWrite: false, fog: false });
cloudMat.color.set(0xfff2e0);
const clouds = [];
for (let i = 0; i < 9; i++) {
  const sp = new THREE.Sprite(cloudMat);
  sp.position.set(-22 + i * 7.5, 7.2 + (i % 3) * 1.8 + (i >= 7 ? 2.5 : 0), -24);
  sp.scale.set(7 + (i % 3) * 2.5, 2.6 + (i % 2) * 0.8, 1);
  scene.add(sp); clouds.push(sp);
}
// ---------- zameen (dhool-mitti) — gali + saloon ke neeche ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), lam({ map: tex(dirt(7), 8, 8), color: 0xb59a72 }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -4);
ground.receiveShadow = true; scene.add(ground);

// ---------- helpers: window frame + house (gali ke liye) ----------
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
function house(x, z, w, h, d, wallCol, roofCol, litWin, parent, rotY = 0) {
  const g = new THREE.Group();
  const body = shadowed(box(w, h, d, lam({ map: tex(plaster(71, 36), 1, 2), color: wallCol })));
  body.position.y = h / 2; g.add(body);
  const roof = shadowed(box(w + 0.5, 0.14, d + 0.5, lam({ map: tex(tinRoof(53), 2, 1), color: roofCol })));
  roof.position.y = h + 0.07; roof.rotation.z = 0.07; g.add(roof);
  const door = box(0.8, 1.5, 0.06, lam({ color: 0x5a3b2a }));
  door.position.set(0.6, 0.75, d / 2 + 0.01); g.add(door);
  winFrame(-w / 4, 1.5, d / 2, 0.6, 0.8, g, litWin);
  if (w > 3.6) winFrame(w / 4 + 0.4, 1.5, d / 2, 0.6, 0.8, g, false);
  g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g); return g;
}
function tree(x, z, s = 1, parent = scene) {
  const g = new THREE.Group();
  const trunk = shadowed(cyl(0.13 * s, 0.18 * s, 1.8 * s, lam({ color: 0x5a4632 }), 8));
  trunk.position.y = 0.9 * s; g.add(trunk);
  const fol = new THREE.Group();
  const f1 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.95 * s, 10, 8), lam({ color: 0x7a8a52 })));
  f1.position.y = 2.2 * s; fol.add(f1);
  const f2 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.7 * s, 10, 8), lam({ color: 0x8a9a5a })));
  f2.position.set(0.5 * s, 2.8 * s, 0.2 * s); fol.add(f2);
  g.add(fol); g.position.set(x, 0, z); parent.add(g);
  treeG.push(fol); return g;
}
const treeG = [];
const hillMat = lam({ color: 0x8a9a7a });
// board helper — dark-green board + gold border; wall-mounted (no posts) ya posts ke saath.
function boardBase(g, w, h, border = '#f5c542') {
  g.fillStyle = '#1e3d2f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  g.textAlign = 'center';
}
const postMat = lam({ color: 0x5a4632 });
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

// =====================================================================
// SALOON — chhoti si dukaan, gali ke kone me (group at 0,0,0)
// Layout: back wall z=-2.0, floor 6.5x5.5, mirror centre, board left, shelf right,
// chair mirror ke saamne, counter dayein (boxes), bench bayein, khidki bayein deewaar.
// =====================================================================
const saloonGroup = new THREE.Group(); scene.add(saloonGroup);
const salWallMat = lam({ map: tex(plaster(71, 36), 1, 2), color: 0xe0d0b0 });
const salFloorMat = lam({ map: tex(dirt(9), 3, 2), color: 0xa88a68 });
const salFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 5.5), salFloorMat);
salFloor.rotation.x = -Math.PI / 2; salFloor.position.set(0, 0.01, 0.3); salFloor.receiveShadow = true; saloonGroup.add(salFloor);
const salBack = shadowed(box(6.5, 3.6, 0.2, salWallMat)); salBack.position.set(0, 1.8, -2.0); saloonGroup.add(salBack);
const salLeft = shadowed(box(0.2, 3.6, 5.5, salWallMat)); salLeft.position.set(-3.25, 1.8, 0.3); saloonGroup.add(salLeft);
const salRight = shadowed(box(0.2, 3.6, 5.5, salWallMat)); salRight.position.set(3.25, 1.8, 0.3); saloonGroup.add(salRight);
const salCeil = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 8.5), lam({ map: tex(planks(3), 2, 2), color: 0xc8a878 }));
salCeil.rotation.x = Math.PI / 2; salCeil.position.set(0, 3.6, 0.55); saloonGroup.add(salCeil);
// V2 CEILING FILL (flaw 1: wide shots me upar ~25% khaali safed ceiling thi):
// - chhat ab lakdi ke takhte (planks texture) + peeche tak badi (7.0) — aasmaan ki jhalak band.
// - 4 lakdi ki kaddeyaan (beams) chhat ke neeche, chhat ko bhara hua dikhati hain.
// - chhat wala pankha (ghumta hai) + dusra latka bulb — upar ka hissa ab khaali nahi.
// Naye props chhat par hain (sab boards se upar) — kisi board/chehre ko occlude nahi karte.
const beamMat = lam({ color: 0x4a3626 });
[-1.8, -0.6, 0.6, 1.8].forEach((bz) => {
  const bm = shadowed(box(6.5, 0.14, 0.2, beamMat)); bm.position.set(0, 3.52, bz); saloonGroup.add(bm);
});
// chhat wala pankha — rod + hub + 3 blades (renderFrame me ghumta hai)
const ceilFan = new THREE.Group(); ceilFan.position.set(-0.7, 3.2, 0.8); saloonGroup.add(ceilFan);
const ceilFanRod = cyl(0.02, 0.02, 0.4, lam({ color: 0x2a201a }), 6); ceilFanRod.position.y = 0.2; ceilFan.add(ceilFanRod);
const ceilFanHub = shadowed(cyl(0.08, 0.08, 0.08, lam({ color: 0x3a3a3a }), 10)); ceilFan.add(ceilFanHub);
const ceilFanBlades = new THREE.Group(); ceilFan.add(ceilFanBlades);
for (let i = 0; i < 3; i++) {
  const holder = new THREE.Group(); holder.rotation.y = (i * Math.PI * 2) / 3;
  const bl = box(0.55, 0.015, 0.12, lam({ color: 0x7a6a5a })); bl.position.set(0.32, 0, 0); holder.add(bl); ceilFanBlades.add(holder);
}
// dusra latka bulb (bayein taraf) — pehle wale ka joda
const bulbCord2 = cyl(0.012, 0.012, 0.5, lam({ color: 0x2a201a }), 6);
bulbCord2.position.set(-1.8, 3.35, 0.8); saloonGroup.add(bulbCord2);
const bulb2 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), bas({ color: 0xffe8a0 }));
bulb2.position.set(-1.8, 3.05, 0.8); saloonGroup.add(bulb2);
const bulbGlow2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bas({ color: 0xffe8a0, transparent: true, opacity: 0.25 }));
bulbGlow2.position.set(-1.8, 3.05, 0.8); saloonGroup.add(bulbGlow2);
// dado (neeche ki gehri patti) — deewaar ka neeche hissa, plaster ko ground karta hai (V2: flat deewaar fix)
const dadoMat = lam({ color: 0x8a6a4a });
const dadoBack = box(6.5, 0.25, 0.04, dadoMat); dadoBack.position.set(0, 0.125, -1.89); saloonGroup.add(dadoBack);
const dadoLeft = box(0.04, 0.25, 5.5, dadoMat); dadoLeft.position.set(-3.14, 0.125, 0.3); saloonGroup.add(dadoLeft);
const dadoRight = box(0.04, 0.25, 5.5, dadoMat); dadoRight.position.set(3.14, 0.125, 0.3); saloonGroup.add(dadoRight);
// latka hua bulb — chhat se taar + garam bulb (saloon ki roshni)
const bulbCord = cyl(0.012, 0.012, 0.5, lam({ color: 0x2a201a }), 6);
bulbCord.position.set(0.4, 3.35, 0.3); saloonGroup.add(bulbCord);
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), bas({ color: 0xffe8a0 }));
bulb.position.set(0.4, 3.05, 0.3); saloonGroup.add(bulb);
const bulbGlow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bas({ color: 0xffe8a0, transparent: true, opacity: 0.25 }));
bulbGlow.position.set(0.4, 3.05, 0.3); saloonGroup.add(bulbGlow);
// ---------- bada sheesha (mirror) — back wall centre, lakdi ka frame ----------
const mirrorFrameMat = lam({ color: 0x5a4632 });
const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), lam({ map: mirrorTex }));
mirror.position.set(0, 1.7, -1.88); saloonGroup.add(mirror);
[[0, 0.68, 1.82, 0.06], [0, -0.68, 1.82, 0.06], [-0.88, 0, 0.06, 1.42], [0.88, 0, 0.06, 1.42]].forEach(([dx, dy, fw, fh]) => {
  const f = box(fw, fh, 0.05, mirrorFrameMat); f.position.set(dx, 1.7 + dy, -1.87); saloonGroup.add(f);
});
// ---------- HERO BOARD — "₹84,314" gold, back wall left (naai ke peeche NAHI) ----------
// Board centre (-1.5, 1.35, -1.88); naai (0.7, 0, 0.3) board ki x-line se 2.2 door — kabhi occlude nahi.
const heroBoardTex = textBoard(600, 420, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 110px sans-serif';
  g.fillText('₹84,314', w / 2, 190);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 52px sans-serif';
  g.fillText('EK KILO BAAL', w / 2, 300);
});
const heroBoard = boardMesh(1.2, 0.85, heroBoardTex);
heroBoard.position.set(-1.5, 1.35, -1.88); heroBoard.receiveShadow = true; saloonGroup.add(heroBoard);
// ---------- poster — "HAIR CUT ₹50" (back wall, board se door) ----------
const posterTex = textBoard(400, 300, (g, w, h) => {
  g.fillStyle = '#c8a878'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a4632'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 58px sans-serif'; g.textAlign = 'center';
  g.fillText('HAIR CUT', w / 2, 110);
  g.fillStyle = '#8a3a2a'; g.font = 'bold 72px sans-serif';
  g.fillText('₹50', w / 2, 210);
});
const poster = boardMesh(0.8, 0.6, posterTex);
poster.position.set(-2.1, 2.55, -1.88); saloonGroup.add(poster); // V2: x -2.5→-2.1 (s01a me left edge par kata tha)
// ---------- ₹137 BOARD (L17 reveal) — back wall left, hero board ke bayein ----------
// Visibility: sirf s17a se aage (reveal se pehle dikhe to L16 ka twist leak ho jata hai).
// renderFrame me toggle hota hai (REVEAL_VIS).
const board137Tex = textBoard(500, 360, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 120px sans-serif';
  g.fillText('₹137', w / 2, 180);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 44px sans-serif';
  g.fillText('CHHOTE BAAL', w / 2, 280);
});
const board137 = boardMesh(0.9, 0.65, board137Tex);
board137.position.set(-2.6, 1.35, -1.88); board137.receiveShadow = true; saloonGroup.add(board137);
// ---------- ₹119.5 CRORE HIGH BANNER (L18 proof) — back wall upar, sheeshe ke upar ----------
// Visibility: sirf s18a se aage (renderFrame me toggle).
const croreTex = textBoard(900, 320, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 110px sans-serif';
  g.fillText('₹119.5 CRORE', w / 2, 150);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 48px sans-serif';
  g.fillText('TIRUPATI • 97 TONNE BAAL', w / 2, 250);
});
const croreBanner = boardMesh(2.2, 0.8, croreTex);
// Banner ko upar uthaya (2.6→2.75) taaki subtitle sheeshe ke frame se occlude na ho.
croreBanner.position.set(0, 2.75, -1.88); croreBanner.receiveShadow = true; saloonGroup.add(croreBanner);
// ---------- 3 SEPTEMBER 2026 NOTICE (L19 proof) — left wall, khidki se door ----------
// Visibility: sirf s19a se aage (renderFrame me toggle). Left wall par, +x ki taraf.
const septTex = textBoard(400, 300, (g, w, h) => {
  g.fillStyle = '#f5e9d0'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a4632'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 52px sans-serif'; g.textAlign = 'center';
  g.fillText('NILAMI', w / 2, 90);
  g.fillStyle = '#8a3a2a'; g.font = 'bold 64px sans-serif';
  g.fillText('3 SEPT 2026', w / 2, 180);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 40px sans-serif';
  g.fillText('TIRUPATI', w / 2, 250);
});
const septNotice = boardMesh(0.8, 0.6, septTex);
septNotice.position.set(-3.13, 1.9, -0.5); septNotice.rotation.y = Math.PI / 2; saloonGroup.add(septNotice);
// ---------- calendar — back wall, banner ke dayein (deewaar bhari lage) ----------
const calTex = textBoard(300, 360, (g, w, h) => {
  g.fillStyle = '#f5e9d0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8a3a2a'; g.fillRect(0, 0, w, 70);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
  g.fillText('SEPT 2026', w / 2, 50);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 40px sans-serif';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    g.fillText(String(r * 5 + c + 1), 40 + c * 55, 130 + r * 55);
  }
  g.strokeStyle = '#8a3a2a'; g.lineWidth = 4;
  g.beginPath(); g.arc(150, 130, 24, 0, Math.PI * 2); g.stroke();
});
const calendar = boardMesh(0.5, 0.6, calTex);
// Calendar ko LEFT wall par shift kiya (back wall par banner ke saath cut ho raha tha).
// Left wall, khidki ke upar-dayein, +x ki taraf. s19a/s19b me dikhega.
calendar.position.set(-3.13, 2.7, 1.5); calendar.rotation.y = Math.PI / 2; saloonGroup.add(calendar);
// ---------- genda ki mala (garland) — back wall ke upar, frame ka upar bhare ----------
// Upar khaali jagah (sample defect #1) ko bharne ke liye.
const garland = new THREE.Group();
for (let i = 0; i < 16; i++) {
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lam({ color: i % 2 ? 0xe8a020 : 0xc2410c }));
  f.position.set(-2.9 + i * 0.38, 3.25 + Math.sin(i * 0.5) * 0.06, -1.86);
  garland.add(f);
}
saloonGroup.add(garland);
// ---------- shelf — bottles / kainchi / kanghi (back wall right) ----------
const shelfMat = lam({ color: 0x6d5136 });
[1.5, 2.1].forEach((sy) => {
  const sh = shadowed(box(1.2, 0.05, 0.28, shelfMat)); sh.position.set(2.1, sy, -1.84); saloonGroup.add(sh);
});
const bottleCols = [0x3a7a5a, 0x8a5a3a, 0x5a6a8a, 0x9a7a2a];
[[1.7, 0.09], [1.95, 0.11], [2.2, 0.08], [2.45, 0.1]].forEach(([bx, br], i) => {
  const b = shadowed(cyl(br, br, 0.28, lam({ color: bottleCols[i % 4] }), 10));
  b.position.set(bx, 1.66, -1.84); saloonGroup.add(b);
});
[[1.8, 2.22], [2.1, 2.2], [2.4, 2.24]].forEach(([bx, by]) => {
  const jar = shadowed(box(0.22, 0.16, 0.2, lam({ color: 0x8a6a4a })));
  jar.position.set(bx, by, -1.84); saloonGroup.add(jar);
});
// kanghi + kainchi shelf par (chhote props)
const comb = box(0.16, 0.03, 0.05, lam({ color: 0x2a2a2a }));
comb.position.set(2.55, 1.54, -1.84); comb.rotation.y = 0.4; saloonGroup.add(comb);
// ---------- deewaar wala pankha (wall fan) — back wall right-top, blades ghumte hain ----------
const fanGroup = new THREE.Group(); fanGroup.position.set(2.5, 2.7, -1.86); saloonGroup.add(fanGroup);
const fanHub = shadowed(cyl(0.07, 0.07, 0.06, lam({ color: 0x3a3a3a }), 10));
fanHub.rotation.x = Math.PI / 2; fanGroup.add(fanHub);
const fanBlades = new THREE.Group(); fanGroup.add(fanBlades);
for (let i = 0; i < 3; i++) {
  const bl = box(0.5, 0.09, 0.015, lam({ color: 0x7a8a9a }));
  bl.position.set(0.28, 0, 0); bl.rotation.z = (i * Math.PI * 2) / 3;
  const holder = new THREE.Group(); holder.rotation.z = (i * Math.PI * 2) / 3;
  bl.position.set(0.3, 0, 0); holder.add(bl); fanBlades.add(holder);
}
const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.02, 8, 24), lam({ color: 0x4a4a4a }));
fanRing.position.set(0, 0, 0.02); fanGroup.add(fanRing);
// ---------- khidki — bayein deewaar, roshni wali (lit glass, blank nahi) ----------
const winGlassL = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), lam({ map: litWinTex }));
winGlassL.position.set(-3.13, 1.9, 0.5); winGlassL.rotation.y = Math.PI / 2; saloonGroup.add(winGlassL);
const winFrameMat = lam({ color: 0x4a3a28 });
[[-3.12, 2.38, 0.86, 0.05], [-3.12, 1.42, 0.86, 0.05]].forEach(([wx, wy, ww, wh]) => {
  const f = box(0.04, wh, ww, winFrameMat); f.position.set(wx, wy, 0.5); saloonGroup.add(f);
});
[[-3.12, 1.9, 0.05, 0.96]].forEach(([wx, wy, ww, wh]) => {
  const f = box(0.04, wh, ww, winFrameMat); f.position.set(wx, wy, 0.12); saloonGroup.add(f);
  const f2 = box(0.04, wh, ww, winFrameMat); f2.position.set(wx, wy, 0.88); saloonGroup.add(f2);
});
// khidki ka parda (ek taraf)
const curtain = box(0.03, 1.0, 0.22, lam({ color: 0xb5654a }));
curtain.position.set(-3.12, 1.9, 0.95); saloonGroup.add(curtain);
// ---------- naai ki kursi (barber chair) — sheeshe ke saamne ----------
const chairG = new THREE.Group(); chairG.position.set(0, 0, -0.9); saloonGroup.add(chairG);
const chairMat = lam({ color: 0x7a3a2a });
const chSeat = shadowed(box(0.7, 0.1, 0.65, chairMat)); chSeat.position.y = 0.5; chairG.add(chSeat);
const chBack = shadowed(box(0.7, 0.9, 0.1, chairMat)); chBack.position.set(0, 1.0, -0.3); chairG.add(chBack);
const chBase = shadowed(cyl(0.28, 0.32, 0.12, lam({ color: 0x3a3a3a }), 12)); chBase.position.y = 0.06; chairG.add(chBase);
const chPost = shadowed(cyl(0.05, 0.05, 0.4, lam({ color: 0x3a3a3a }), 8)); chPost.position.y = 0.28; chairG.add(chPost);
const chFoot = box(0.5, 0.04, 0.15, lam({ color: 0x3a3a3a })); chFoot.position.set(0, 0.25, 0.4); chairG.add(chFoot);
// ---------- counter (dayein) — dibbe yahin rakhte hain ----------
const counterMat = lam({ color: 0x7a5a3a });
const counterTop = shadowed(box(1.5, 0.08, 0.65, counterMat)); counterTop.position.set(2.2, 0.9, 0.6); saloonGroup.add(counterTop);
[[-0.65, -0.25], [0.65, -0.25], [-0.65, 0.25], [0.65, 0.25]].forEach(([lx, lz]) => {
  const leg = box(0.07, 0.9, 0.07, counterMat); leg.position.set(2.2 + lx, 0.45, 0.6 + lz); saloonGroup.add(leg);
});
// ---------- DO DIBBE (living tally) — counter par, khule, baal andar ----------
// Dibba 1 (LAMBE baal): lakdi ka, lambe kaale baal bahar jhaankte hue.
// Dibba 2 (CHHOTE baal): grey metal, chhote baal ke guchhe.
function openBox(w, h, d, col) {
  const g = new THREE.Group();
  const m = lam({ color: col });
  const bot = shadowed(box(w, 0.04, d, m)); bot.position.y = 0.02; g.add(bot);
  const f1 = shadowed(box(w, h, 0.03, m)); f1.position.set(0, h / 2, d / 2 - 0.015); g.add(f1);
  const f2 = shadowed(box(w, h, 0.03, m)); f2.position.set(0, h / 2, -d / 2 + 0.015); g.add(f2);
  const s1 = shadowed(box(0.03, h, d, m)); s1.position.set(w / 2 - 0.015, h / 2, 0); g.add(s1);
  const s2 = shadowed(box(0.03, h, d, m)); s2.position.set(-w / 2 + 0.015, h / 2, 0); g.add(s2);
  return g;
}
const hairMat = lam({ color: 0x1e1a20 });
const box1 = openBox(0.5, 0.3, 0.4, 0x8a6a4a); box1.position.set(1.85, 0.94, 0.55); saloonGroup.add(box1);
for (let i = 0; i < 5; i++) {
  const strand = cyl(0.015, 0.012, 0.34, hairMat, 5);
  strand.position.set(1.72 + i * 0.06, 1.2, 0.5 + (i % 2) * 0.08);
  strand.rotation.z = (i - 2) * 0.12; saloonGroup.add(strand);
}
const box1LabelTex = textBoard(200, 80, (g, w, h) => {
  g.fillStyle = '#f5e9d0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
  g.fillText('LAMBE', w / 2, 52);
});
const box1Label = boardMesh(0.3, 0.12, box1LabelTex);
box1Label.position.set(1.85, 1.06, 0.76); saloonGroup.add(box1Label);
const box2 = openBox(0.5, 0.3, 0.4, 0x6a7a8a); box2.position.set(2.55, 0.94, 0.55); saloonGroup.add(box2);
for (let i = 0; i < 6; i++) {
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), hairMat);
  tuft.scale.set(1, 0.6, 1); tuft.position.set(2.42 + (i % 3) * 0.12, 1.12, 0.48 + Math.floor(i / 3) * 0.14);
  tuft.castShadow = true; saloonGroup.add(tuft);
}
const box2LabelTex = textBoard(200, 80, (g, w, h) => {
  g.fillStyle = '#f5e9d0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
  g.fillText('CHHOTE', w / 2, 52);
});
const box2Label = boardMesh(0.3, 0.12, box2LabelTex);
box2Label.position.set(2.55, 1.06, 0.76); saloonGroup.add(box2Label);
// ---------- TEESRA DIBBA (L20 — teen dibbe) — farsh par, counter ke saamne, BHARA hua ----------
// Visibility: sirf s20a se aage (renderFrame me toggle — pehle sirf 2 dibbe hote hain).
// Bada dibba, baal upar tak bhare (overflow) — L20 "teen dibbe bhare" ka proof.
// Poora dibba ek group me hai taaki visibility ek saath toggle ho.
const box3Group = new THREE.Group(); saloonGroup.add(box3Group);
const box3 = openBox(0.6, 0.35, 0.5, 0x7a5a3a); box3.position.set(1.2, 0, 1.2); box3Group.add(box3);
for (let i = 0; i < 8; i++) {
  const strand = cyl(0.015, 0.012, 0.4, hairMat, 5);
  strand.position.set(1.02 + i * 0.05, 0.42, 1.1 + (i % 3) * 0.08);
  strand.rotation.z = (i - 3.5) * 0.14; box3Group.add(strand);
}
const box3LabelTex = textBoard(200, 80, (g, w, h) => {
  g.fillStyle = '#f5e9d0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
  g.fillText('BHARE', w / 2, 52);
});
const box3Label = boardMesh(0.3, 0.12, box3LabelTex);
box3Label.position.set(1.2, 0.22, 1.46); box3Group.add(box3Label);
// ---------- intezaar wali bench (bayein) ----------
const benchMat = lam({ color: 0x6d5136 });
const benchSeat = shadowed(box(1.4, 0.08, 0.5, benchMat)); benchSeat.position.set(-2.4, 0.45, 1.2); saloonGroup.add(benchSeat);
const benchBack = shadowed(box(1.4, 0.5, 0.07, benchMat)); benchBack.position.set(-2.4, 0.75, 0.98); saloonGroup.add(benchBack);
[[-0.6, -0.18], [0.6, -0.18], [-0.6, 0.18], [0.6, 0.18]].forEach(([lx, lz]) => {
  const leg = box(0.07, 0.45, 0.07, benchMat); leg.position.set(-2.4 + lx, 0.225, 1.2 + lz); saloonGroup.add(leg);
});
// ---------- jhaadu + kachre ka dibba (dustbin) ----------
const broomWall = new THREE.Group();
const brHandle = cyl(0.02, 0.02, 1.1, lam({ color: 0x8a6a3a }), 6); brHandle.position.y = 0.55; broomWall.add(brHandle);
const brHead = box(0.05, 0.28, 0.18, lam({ color: 0xc2a35a })); brHead.position.y = 0.02; broomWall.add(brHead);
broomWall.position.set(-2.7, 0, -0.6); broomWall.rotation.z = 0.25; saloonGroup.add(broomWall);
const dustbin = shadowed(cyl(0.2, 0.16, 0.42, lam({ color: 0x5a7a8a }), 14));
dustbin.position.set(-1.4, 0.21, 0.9); saloonGroup.add(dustbin); // V2: x -1.8→-1.4 (s05b me left edge par sirf sliver dikhta tha)
// ---------- kate baal farsh par (chair ke paas, s04/s05 me dikhte hain) ----------
const floorHair = new THREE.Group(); saloonGroup.add(floorHair);
[[0.35, -0.25], [0.6, 0.05], [-0.15, 0.25], [0.45, -0.45], [0.1, 0.5]].forEach(([hx, hz]) => {
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), hairMat);
  t.scale.set(1.4, 0.35, 1); t.position.set(hx, 0.03, hz); t.castShadow = true; floorHair.add(t);
});
// ---------- farsh ki chaadar (mat) ----------
const salMat = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), lam({ color: 0x9a6a50 }));
salMat.rotation.x = -Math.PI / 2; salMat.position.set(0, 0.02, 1.6); salMat.receiveShadow = true; saloonGroup.add(salMat);

// ---------- per-shot props (sirf kuch shots me dikhte hain — renderFrame me toggle) ----------
// jhaadu haath me (s05a — naai jhaadu lagata hai): naai ke haath ke paas, tilted.
const broomHand = new THREE.Group();
const bhHandle = cyl(0.02, 0.02, 1.1, lam({ color: 0x8a6a3a }), 6); bhHandle.position.y = 0.55; broomHand.add(bhHandle);
const bhHead = box(0.05, 0.28, 0.18, lam({ color: 0xc2a35a })); bhHead.position.y = 0.02; broomHand.add(bhHead);
broomHand.position.set(-0.25, 0, 0.85); broomHand.rotation.set(0.5, 0, 0.5); broomHand.visible = false; saloonGroup.add(broomHand);
// kate baal ka dher (s05a/b — jhaadu se ikattha kiya hua)
const hairPile = new THREE.Group();
for (let i = 0; i < 7; i++) {
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), hairMat);
  t.scale.set(1.3, 0.4, 1); t.position.set(-1.1 + (i % 4) * 0.12, 0.04, 0.7 + Math.floor(i / 4) * 0.12);
  t.castShadow = true; hairPile.add(t);
}
hairPile.visible = false; saloonGroup.add(hairPile);
// scale / ruler (s08 — naapne ka kaam): naai ke haath ke paas, counter ke upar
const rulerTex = textBoard(250, 40, (g, w, h) => {
  g.fillStyle = '#f5e9d0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2a1a';
  for (let i = 0; i <= 10; i++) { g.fillRect(i * 25, 0, 2, i % 5 === 0 ? 28 : 16); }
});
const ruler = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.08), lam({ map: rulerTex }));
// FULL fix: ruler ko dayein shift kiya (1.6→1.75) taaki s08b me box ke left edge se overlap na ho.
ruler.position.set(1.75, 1.15, 0.9); ruler.rotation.set(-0.3, 0.3, 0.2); ruler.visible = false; saloonGroup.add(ruler);
// naapne wala baal ka guchha (s08 — counter par, ruler ke paas)
const hairLock = new THREE.Group();
for (let i = 0; i < 4; i++) {
  const s = cyl(0.015, 0.012, 0.4, hairMat, 5);
  s.position.set(1.55 + i * 0.04, 1.0, 0.85); s.rotation.z = 0.5; hairLock.add(s);
}
hairLock.visible = false; saloonGroup.add(hairLock);
// girte hue baal (s04 — kaat-te waqt girte hain, u se neeche aate hain)
const fallingHair = new THREE.Group(); saloonGroup.add(fallingHair);
const fallTufts = [];
for (let i = 0; i < 4; i++) {
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), hairMat);
  t.scale.set(1.2, 0.5, 1); t.castShadow = true; fallingHair.add(t); fallTufts.push(t);
}
fallingHair.visible = false;

// =====================================================================
// GALI — saloon ke bahar ki gali (group at -28,0,0)
// Layout (local): lane z=-3.6, saloon shopfront (0,0,-2.0), chai stall (3.8,0,-2.0),
// kirana (-3.8,0,-2.0), scooter (-2.5,0,-2.8), ghar uttar/dakshin row, khambe+taar.
// =====================================================================
const galiGroup = new THREE.Group(); galiGroup.position.set(-28, 0, 0); scene.add(galiGroup);
const galiLane = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), lam({ map: tex(dirt(11), 4, 1), color: 0x9a7a55 }));
galiLane.rotation.x = -Math.PI / 2; galiLane.position.set(0, 0.01, -3.6); galiLane.receiveShadow = true; galiGroup.add(galiLane);
// ---------- saloon ki dukaan (shopfront) — kone wali dukaan, darwaza khula ----------
// Front wall: do hisse + lintel (beech me 1.0 chauda darwaza, andar andhera).
const shopWallMat = lam({ map: tex(plaster(71, 36), 1, 2), color: 0xe8dcc0 });
const shopL = shadowed(box(1.3, 2.8, 0.2, shopWallMat)); shopL.position.set(-1.15, 1.4, -2.0); galiGroup.add(shopL);
const shopR = shadowed(box(1.3, 2.8, 0.2, shopWallMat)); shopR.position.set(1.15, 1.4, -2.0); galiGroup.add(shopR);
const shopLintel = shadowed(box(1.0, 0.8, 0.2, shopWallMat)); shopLintel.position.set(0, 2.4, -2.0); galiGroup.add(shopLintel);
const shopDark = box(1.0, 2.0, 0.05, lam({ color: 0x241c14 })); shopDark.position.set(0, 1.0, -2.3); galiGroup.add(shopDark);
// dukaan ke andar halki roshni (bulb jaisa chamakdaar patch) — andhera khaali nahi
const shopGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), bas({ color: 0xffd27a, transparent: true, opacity: 0.5 }));
shopGlow.position.set(0, 1.5, -2.26); galiGroup.add(shopGlow);
// SALOON sign board (upar, wall-mounted) — gold text, dark green
const saloonSignTex = textBoard(600, 200, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 110px sans-serif';
  g.fillText('SALOON', w / 2, 140);
});
const saloonSign = boardMesh(2.0, 0.65, saloonSignTex);
saloonSign.position.set(0, 3.1, -1.88); galiGroup.add(saloonSign);
// naai ka khamba (barber pole) — laal/safed dhaariyaan, darwaze ke dayein
const poleTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c2410c' : '#f5e9d0'; g.fillRect(0, i * 16, 64, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const barberPole = shadowed(cyl(0.09, 0.09, 1.1, lam({ map: poleTex }), 12));
barberPole.position.set(1.6, 0.55, -1.75); galiGroup.add(barberPole);
const poleCap = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lam({ color: 0x3a3a3a })));
poleCap.position.set(1.6, 1.12, -1.75); galiGroup.add(poleCap);
// ---------- chai ki dukaan (stall) — saloon ke dayein ----------
const stall = new THREE.Group();
const stallCounter = shadowed(box(1.2, 0.9, 0.6, lam({ color: 0x7a5a3a }))); stallCounter.position.y = 0.45; stall.add(stallCounter);
const stallTop = box(1.3, 0.05, 0.7, lam({ color: 0x5a4632 })); stallTop.position.y = 0.92; stall.add(stallTop);
[[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]].forEach(([lx, lz]) => {
  const p = cyl(0.035, 0.035, 0.85, lam({ color: 0x4a3a28 }), 6); p.position.set(lx, 1.35, lz); stall.add(p);
});
const stallRoof = shadowed(box(1.5, 0.06, 0.9, lam({ color: 0x8a4a3a }))); stallRoof.position.y = 1.8; stallRoof.rotation.z = 0.05; stall.add(stallRoof);
const kettle = shadowed(cyl(0.12, 0.14, 0.22, new THREE.MeshPhongMaterial({ color: 0xb8c0c8, shininess: 70 }), 12)); kettle.position.set(-0.3, 1.06, 0); stall.add(kettle);
[[0.05, 0.05], [0.2, -0.05], [0.35, 0.08]].forEach(([gx, gz]) => {
  const gl = shadowed(cyl(0.04, 0.035, 0.09, new THREE.MeshPhongMaterial({ color: 0xb8c0c8, shininess: 70 }), 8)); gl.position.set(gx, 0.99, gz); stall.add(gl);
});
stall.position.set(3.8, 0, -2.0); galiGroup.add(stall);
// ---------- kirana ki dukaan — saloon ke bayein, sign + saaman ----------
const kirWall = shadowed(box(2.6, 2.6, 0.2, lam({ map: tex(plaster(71, 36), 1, 2), color: 0xc8b898 })));
kirWall.position.set(-3.8, 1.3, -2.0); galiGroup.add(kirWall);
const kirSignTex = textBoard(500, 180, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5e9d0'; g.font = 'bold 90px sans-serif';
  g.fillText('KIRANA', w / 2, 125);
});
const kirSign = boardMesh(1.6, 0.55, kirSignTex);
kirSign.position.set(-3.8, 2.9, -1.88); galiGroup.add(kirSign);
const kirShelf = shadowed(box(2.0, 0.05, 0.4, lam({ color: 0x6d5136 }))); kirShelf.position.set(-3.8, 1.1, -1.7); galiGroup.add(kirShelf);
const kirCols = [0xc2410c, 0x3a7a5a, 0x5a6a8a, 0x9a7a2a, 0x7a5a8a];
for (let i = 0; i < 5; i++) {
  const pkt = shadowed(box(0.22, 0.3, 0.18, lam({ color: kirCols[i] })));
  pkt.position.set(-4.5 + i * 0.35, 1.28, -1.7); galiGroup.add(pkt);
}
// ---------- ghar — uttar row (peeche) + dakshin row (saamne) ----------
house(-5.5, -7.2, 4.0, 2.6, 3.0, 0xd8c8a8, 0x9a5a44, false, galiGroup, 0);
house(-1.0, -7.5, 3.6, 2.4, 3.0, 0xa8b898, 0x8a4a3a, true, galiGroup, 0);
house(3.5, -7.2, 3.6, 2.8, 3.2, 0xc8a878, 0x7a4a3a, false, galiGroup, 0);
house(-4.0, 4.5, 3.8, 2.5, 3.0, 0xd8c8a8, 0x9a5a44, false, galiGroup, Math.PI);
house(3.2, 4.8, 3.6, 2.4, 3.0, 0xc8b898, 0x8a4a3a, true, galiGroup, Math.PI);
house(6.5, 4.5, 4.0, 2.6, 3.0, 0xa8b898, 0x7a4a3a, false, galiGroup, Math.PI);
// ---------- ped + pahadiyan ----------
tree(-7, -2.5, 1.0, galiGroup); tree(7.2, -3.0, 1.1, galiGroup); tree(-7.5, 2.8, 0.9, galiGroup);
[[-6, -12], [0, -13], [6, -12]].forEach(([hx, hz]) => {
  const hill = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), hillMat);
  hill.scale.set(1, 0.22, 0.5); hill.position.set(hx, 0, hz); galiGroup.add(hill);
});
// ---------- bijli ke khambe + taar ----------
const poleMat = lam({ color: 0x4a3a28 });
[[-6, -4.9], [6, -4.9], [-6, -2.3], [6, -2.3]].forEach(([px, pz]) => {
  const pole = shadowed(cyl(0.07, 0.09, 3.2, poleMat, 8)); pole.position.set(px, 1.6, pz); galiGroup.add(pole);
});
const wireMat = lam({ color: 0x2a201a });
[[-4.9, -2.3]].forEach(([wz1, wz2]) => {
  galiGroup.add(strut(new THREE.Vector3(-6, 3.15, wz1), new THREE.Vector3(0, 2.9, wz1), 0.015, wireMat));
  galiGroup.add(strut(new THREE.Vector3(0, 2.9, wz1), new THREE.Vector3(6, 3.15, wz1), 0.015, wireMat));
  galiGroup.add(strut(new THREE.Vector3(-6, 3.15, wz2), new THREE.Vector3(0, 2.9, wz2), 0.015, wireMat));
  galiGroup.add(strut(new THREE.Vector3(0, 2.9, wz2), new THREE.Vector3(6, 3.15, wz2), 0.015, wireMat));
});
// ---------- scooter — saloon ke saamne khada ----------
const scooter = new THREE.Group();
const scBody = shadowed(box(1.1, 0.35, 0.4, lam({ color: 0x5a7a8a }))); scBody.position.set(0, 0.55, 0); scooter.add(scBody);
const scSeat = shadowed(box(0.5, 0.08, 0.35, lam({ color: 0x2a2a2a }))); scSeat.position.set(-0.2, 0.78, 0); scooter.add(scSeat);
const scFront = shadowed(box(0.3, 0.5, 0.35, lam({ color: 0x5a7a8a }))); scFront.position.set(0.55, 0.6, 0); scooter.add(scFront);
const scHandle = cyl(0.02, 0.02, 0.4, lam({ color: 0x2a2a2a }), 6); scHandle.rotation.z = Math.PI / 2; scHandle.position.set(0.55, 0.95, 0); scooter.add(scHandle);
[[-0.45, 0], [0.55, 0]].forEach(([wx, wz]) => {
  const wh = cyl(0.22, 0.22, 0.1, lam({ color: 0x1e1e1e }), 12);
  wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.22, wz); scooter.add(wh);
});
scooter.position.set(-2.5, 0, -2.8); scooter.rotation.y = 0.3; galiGroup.add(scooter);

// =====================================================================
// CHARACTER CARDS
// =====================================================================
import * as Story from './story.js';
const { TOTAL, shotAt, camFor, HERO } = Story;
const CAST = Story.CAST || null;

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
// NAAI ke signature props — side tuft (sar) + apron ki doriyaan (toon.js apron ke saath).
// toon.js 'apron' field torso par apron banata hai; yahan sirf side tuft + moochh ki detail.
function drawBarberProps(p, seed, headRot = null) {
  const Hb = T.headBlob(seed, 118, 0), hc = T.headCenter(seed);
  const cx = 300, chin = hc + Hb.b;
  p.rot = headRot;
  p.stroke([[cx + 18, hc - Hb.b * 0.95], [cx + 34, hc - Hb.b * 1.28]], 10, '#1e1a20');
  p.stroke([[cx + 30, hc - Hb.b * 0.95], [cx + 52, hc - Hb.b * 1.18]], 8, '#1e1a20');
  p.rot = null;
}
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
    if (props === 'barber') drawBarberProps(p, seed, headRot);
  });
  card.place(x, y, z, camPos, s);
}
// FRESH hero — NAAI (~35, saloon wala): teal shirt + KAALA apron (toon.js apron), chhoti moochh, side tuft.
const BARBER = { tunic: '#3f6a6f', shirt: '#e8e0cc', skin: '#8a5a34', hair: '#1e1a20', hairStyle: 'side', moustache: '#2a201a', apron: '#2a2a2a' };
// GRAHAK (kursi par, baal katwata hai): bhura kurta, thick hair.
const CUSTOMER = { tunic: '#b07a3a', shirt: '#fef3c7', skin: '#9a6a42', hair: '#14100c', hairStyle: 'thick' };
// INTEZAAR karne wala grahak (bench par): baingani kurta, moochh.
const WAITER = { tunic: '#7a5a8a', shirt: '#e8e0cc', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#2a201a' };
// Gali ke walkers: aunty gulabi dress, aadmi hara kurta.
const WALK_AUNTY = { tunic: '#c25a7a', shirt: '#fef3c7', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', dress: '#c25a7a' };
const WALK_MAN = { tunic: '#5d7a4a', shirt: '#fef3c7', skin: '#9a6a42', hair: '#2b211c', hairStyle: 'thick' };
const barberCard = new Card(), customerCard = new Card(), waiterCard = new Card();
const walkAuntyCard = new Card(), walkManCard = new Card();
const ALL_CARDS = [barberCard, customerCard, waiterCard, walkAuntyCard, walkManCard];
const CARDS = { barber: barberCard, customer: customerCard, waiter: waiterCard, walkaunty: walkAuntyCard, walkman: walkManCard };
const OUTFITS = { barber: BARBER, customer: CUSTOMER, waiter: WAITER, walkaunty: WALK_AUNTY, walkman: WALK_MAN };
const SEEDS = { barber: 11, customer: 23, waiter: 29, walkaunty: 31, walkman: 34 };

// ---------- ENGINE V2 — munh voice envelope se (speak:true wale shots par) ----------
const mouthFromEnv = (f) => {
  const at = (k) => ENV[Math.max(0, Math.min(ENV.length - 1, k))] || 0;
  const s = (at(f - 1) + at(f) + at(f + 1)) / 3 * 1.7;
  if (s < 0.035) return null;
  return s > 0.6 ? 'O' : 'o';
};

// =====================================================================
// RENDER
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
  fanBlades.rotation.z = f * 0.45; // deewaar wala pankha ghumta hai
  ceilFanBlades.rotation.y = f * 0.35; // chhat wala pankha ghumta hai (V2)
  ALL_CARDS.forEach((c) => c.hide());
  const cp = cam.pos;
  const set = shot.set;
  saloonGroup.visible = set === 'saloon';
  galiGroup.visible = set === 'gali';
  // per-shot props
  // REVEAL visibility — boards/boxes sirf apni line se aage dikhte hain (twist leak na ho).
  const AFTER_137 = ['s17a', 's17b', 's18a', 's18b', 's18c', 's19a', 's19b', 's20a', 's20b', 's21a'];
  // V2: s22a/s22b (LOOP-BACK) me ₹137 board NAHI dikhta — loop-back hook wale pal par wapas
  // jata hai (reveal se pehle), isliye board wahan hota hi nahi. Isse f_63s ka left-edge cut
  // bhi khatm hota hai (board + naai dono ek 9:16 frame me fit nahi hote the).
  const AFTER_CRORE = ['s18a', 's18b', 's18c', 's19a', 's19b', 's20a', 's20b', 's21a', 's22a', 's22b'];
  const AFTER_SEPT = ['s19a', 's19b', 's20a', 's20b', 's21a', 's22a', 's22b'];
  const AFTER_BOX3 = ['s20a', 's20b', 's21a', 's22a', 's22b'];
  board137.visible = AFTER_137.includes(shot.id);
  croreBanner.visible = AFTER_CRORE.includes(shot.id);
  septNotice.visible = AFTER_SEPT.includes(shot.id);
  box3Group.visible = AFTER_BOX3.includes(shot.id);
  broomHand.visible = shot.id === 's05a';
  hairPile.visible = shot.id === 's05a' || shot.id === 's05b';
  ruler.visible = shot.id === 's08a' || shot.id === 's08b' || shot.id === 's07b' || shot.id === 's15b' || shot.id === 's13a' || shot.id === 's11a';
  if (shot.id === 's07b') { ruler.position.set(1.55, 1.6, 0.55); ruler.rotation.set(-0.3, 0.3, 1.0); }
  else if (shot.id === 's15b') { ruler.position.set(1.75, 1.15, 0.9); ruler.rotation.set(-0.3, 0.3, 0.2); }
  else { ruler.position.set(1.75, 1.15, 0.9); ruler.rotation.set(-0.3, 0.3, 0.2); }
  hairLock.visible = shot.id === 's08a' || shot.id === 's08b' || shot.id === 's15a' || shot.id === 's15b';
  fallingHair.visible = shot.id === 's04a' || shot.id === 's04b';
  if (fallingHair.visible) {
    fallTufts.forEach((t, i) => {
      const start = i * 0.22, dur = 0.35;
      const p = clamp((u - start) / dur);
      t.position.set(0.15 + i * 0.16, 1.55 - p * 1.45, -0.55 + (i % 2) * 0.25);
    });
  }
  // NAAI — HERO table se HAMESHA (CAST me naai kabhi nahi hota).
  const H = HERO[shot.id];
  if (H) {
    const speak = !!(H && H.speak);
    const mouth = speak ? mouthFromEnv(f) : null;
    let hx = H.x, hz = H.z, step = 0;
    if (H.walk) { hx = H.x + (H.walk[0] - H.x) * u; hz = H.z + (H.walk[1] - H.z) * u; step = u * 2; }
    drawChar(barberCard, 11, BARBER, H.expr, H.R, H.L, f, cp, hx, 0, hz, H.s, step, H.lift ?? null, H.tilt || 0, mouth, 'barber');
  }
  // CAST — HERO ke ALAWA, additive.
  const cast = CAST && CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      const card = CARDS[c.who]; if (!card) continue;
      const mouth = c.speak ? mouthFromEnv(f) : null;
      let cx = c.x, cz = c.z, step = 0;
      if (c.x2 !== undefined) { cx = c.x + (c.x2 - c.x) * u; cz = c.z + (c.z2 - c.z) * u; step = u * 2; }
      drawChar(card, SEEDS[c.who] ?? 11, OUTFITS[c.who] ?? BARBER, c.expr || 'neutral', c.R || 'hang', c.L || 'hang', f, cp, cx, 0, cz, c.s ?? 1, step, null, 0, mouth, c.who === 'barber' ? 'barber' : false);
    }
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
window.ready = Promise.resolve();

