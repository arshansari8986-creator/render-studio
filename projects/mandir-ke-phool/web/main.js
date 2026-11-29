// "Mandir ke Phool" — FULL video engine (L1–L20, ~53 s).
// Fresh world (never reused): mandir ka aangan + phool ki dukaan (gali ke bahar).
// Sets: 'mandir' (origin 0,0,0) + 'dukaan' (origin -28,0,0).
// Env: morning (hook) → day → evening (light marks time).
// Boards ONLY — NO captions. Hero numbers: "50 TONNE" (mandir), "8.4 TONNE" + "2017" (dukaan).
// BORI (sack) is the LIVING TALLY — bharte hue dikhao. Agarbatti = reveal.
// ENGINE V2: envelope.js (real, from voice_final.wav) + mouthFromEnv; speak:true only on
// speaking shots. Hero never speaks dialogue (voiceover) — mouth stays closed.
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
// mirror glass — halka gradient + tirchhi chamak (asli reflection nahi, stylised)
const mirrorTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 160);
  gr.addColorStop(0, '#dfe8ea'); gr.addColorStop(0.5, '#b8c8cc'); gr.addColorStop(1, '#8a9aa0');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 160);
  g.fillStyle = 'rgba(255,255,255,0.5)';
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
const cloudMat = new THREE.SpriteMaterial({ map: FX.puffTexture([[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]), transparent: true, opacity: 0.85, depthWrite: false, fog: false });
cloudMat.color.set(0xfff2e0);
// Baadal — mandir (upar, bade) + dukaan (gali ke upar) — khaali aasmaan kabhi nahi.
// [x, y, z, sx, sy]
const CLOUD_DEFS = [
  [-22, 7.2, -24, 8, 3.0], [-14.5, 9.0, -24, 10, 3.4], [-7, 7.2, -24, 8, 3.0],
  [0.5, 9.0, -24, 11, 3.6], [8, 7.2, -24, 8, 3.0], [15.5, 9.0, -24, 10, 3.4],
  [23, 7.2, -24, 9, 3.2], [30.5, 9.7, -24, 10, 3.4], [30.5, 12.2, -24, 9, 3.0],
  [-15, 12.5, -24, 11, 3.4], [-5, 13.5, -24, 9, 3.0], [5, 12.5, -24, 10, 3.2], [15, 14, -24, 9, 3.0],
  [-34, 8, -24, 9, 3.2], [-30, 10.5, -24, 10, 3.4], [-26, 8, -24, 9, 3.2], [-22, 11, -24, 10, 3.4], [-18, 9, -24, 9, 3.2],
];
const clouds = [];
CLOUD_DEFS.forEach(([cx, cy, cz, sx, sy]) => {
  const sp = new THREE.Sprite(cloudMat);
  sp.position.set(cx, cy, cz); sp.scale.set(sx, sy, 1);
  sp.userData.bx = cx;
  scene.add(sp); clouds.push(sp);
});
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
// MANDIR — mandir ka aangan + mandir ka saamna (group at 0,0,0)
// Layout: pathar ka aangan, peeche mandir (seedhi + garbhagriha + shikhara),
// phool ki tokriyan + diye seedhiyon par, "50 TONNE" board dayein.
// Upar shikhara + aasmaan — khaali top kabhi nahi (Baal Wala seekh).
// =====================================================================
const mandirGroup = new THREE.Group(); scene.add(mandirGroup);
// ---------- garland helper — genda phoolon ki mala (chhote narangi gole, latki hui) ----------
// (x1,y1,z1) se (x2,y2,z2) tak, beech me halki jhukav (sag) — mala latki hui lagti hai.
function garland(x1, y1, z1, x2, y2, z2, n, parent, sag = 0.18) {
  const g = new THREE.Group();
  const cols = [0xe8860c, 0xf5a623, 0xd96e06, 0xffb020];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * sag;
    const z = z1 + (z2 - z1) * t;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), lam({ color: cols[i % 4] }));
    f.position.set(x, y, z); f.castShadow = true; g.add(f);
  }
  parent.add(g); return g;
}
// ---------- aangan ka farsh — halke pathar ki tiles ----------
const mandirFloorMat = lam({ map: tex(stone(4), 4, 3), color: 0xcbb894 });
const mandirFloor = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), mandirFloorMat);
mandirFloor.rotation.x = -Math.PI / 2; mandirFloor.position.set(0, 0.01, 0.8); mandirFloor.receiveShadow = true; mandirGroup.add(mandirFloor);
// ---------- mandir ka chabutra + 3 seedhiyan (peeche, z=-1.2 se -2.6) ----------
const stoneMat = lam({ map: tex(stone(4), 2, 1), color: 0xb8a888 });
const platform = shadowed(box(5.0, 0.45, 1.6, stoneMat)); platform.position.set(0, 0.225, -1.9); mandirGroup.add(platform);
[0, 1, 2].forEach((i) => {
  const st = shadowed(box(5.0, 0.15, 0.35, stoneMat));
  st.position.set(0, 0.075 + i * 0.15, -0.95 - i * 0.32); mandirGroup.add(st);
});
// ---------- garbhagriha — pathar ki deewarein + darwaza (andhera + garam roshni andar) ----------
const shrineMat = lam({ map: tex(stone(4), 2, 2), color: 0xc8b090 });
const shrineL = shadowed(box(1.5, 2.2, 0.3, shrineMat)); shrineL.position.set(-1.15, 1.55, -2.6); mandirGroup.add(shrineL);
const shrineR = shadowed(box(1.5, 2.2, 0.3, shrineMat)); shrineR.position.set(1.15, 1.55, -2.6); mandirGroup.add(shrineR);
const shrineTop = shadowed(box(3.8, 0.7, 0.3, shrineMat)); shrineTop.position.set(0, 2.3, -2.6); mandirGroup.add(shrineTop);
const shrineDark = box(0.8, 1.6, 0.05, lam({ color: 0x1e140c })); shrineDark.position.set(0, 1.25, -2.72); mandirGroup.add(shrineDark);
// garam roshni (andar) — bada + tez, taaki darwaza khaali na lage
const shrineGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), bas({ color: 0xffc85a, transparent: true, opacity: 0.85 }));
shrineGlow.position.set(0, 1.25, -2.68); mandirGroup.add(shrineGlow);
// murti (deity silhouette) — sunehri, darwaze ke andar, roshni ke saamne
const deityMat = lam({ color: 0xd8a83a });
const deityBody = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 10), deityMat));
deityBody.position.set(0, 0.95, -2.66); mandirGroup.add(deityBody);
const deityHead = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), deityMat));
deityHead.position.set(0, 1.32, -2.66); mandirGroup.add(deityHead);
// darwaze ke dono taraf deep (diya) — chhote mitti ke diye, jalte hue
const diyaMat = lam({ color: 0x9c5a34 });
[[-0.55, -2.35], [0.55, -2.35]].forEach(([dx, dz]) => {
  const d = shadowed(cyl(0.09, 0.06, 0.07, diyaMat, 10)); d.position.set(dx, 0.5, dz); mandirGroup.add(d);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), bas({ color: 0xffd75a }));
  flame.scale.set(1, 1.8, 1); flame.position.set(dx, 0.58, dz); mandirGroup.add(flame);
});
// ---------- shikhara — seedhi-daar gumbad (upar tak, top frame bharta hai) ----------
const shikharaMat = lam({ map: tex(stone(4), 2, 1), color: 0xd8b878 });
const shik1 = shadowed(box(2.6, 0.5, 0.9, shikharaMat)); shik1.position.set(0, 2.9, -2.6); mandirGroup.add(shik1);
const shik2 = shadowed(box(1.9, 0.5, 0.8, shikharaMat)); shik2.position.set(0, 3.4, -2.6); mandirGroup.add(shik2);
const shik3 = shadowed(box(1.2, 0.5, 0.7, shikharaMat)); shik3.position.set(0, 3.9, -2.6); mandirGroup.add(shik3);
const shikTop = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), lam({ color: 0xc8902a })));
shikTop.position.set(0, 4.35, -2.6); mandirGroup.add(shikTop);
// dhwaj (flag) — shikhara ke upar, kesariya jhanda
const flagPole = cyl(0.02, 0.02, 0.6, lam({ color: 0x5a4632 }), 6);
flagPole.position.set(0, 4.8, -2.6); mandirGroup.add(flagPole);
const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), lam({ color: 0xe8860c, side: THREE.DoubleSide }));
flag.position.set(0.27, 4.95, -2.6); mandirGroup.add(flag);
// ---------- ghanti (temple bell) — darwaze ke upar latki hui ----------
const bell = new THREE.Group();
const bellTop = cyl(0.02, 0.02, 0.25, lam({ color: 0x5a4632 }), 6); bellTop.position.y = 0.12; bell.add(bellTop);
const bellBody = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 12), new THREE.MeshPhongMaterial({ color: 0xc8902a, shininess: 90 })));
bellBody.position.y = -0.05; bell.add(bellBody);
bell.position.set(1.0, 2.05, -2.45); mandirGroup.add(bell);
// ---------- malayein (garlands) — darwaze ke upar + chabutra kinare ----------
garland(-1.6, 2.05, -2.45, 1.6, 2.05, -2.45, 16, mandirGroup, 0.22);
garland(-2.4, 0.55, -1.15, 2.4, 0.55, -1.15, 22, mandirGroup, 0.12);
// ---------- phool ki tokriyan (seedhiyon par) — genda + gulab ----------
function flowerBasket(x, y, z, cols, parent) {
  const g = new THREE.Group();
  const basket = shadowed(cyl(0.26, 0.2, 0.24, lam({ color: 0x8a6a3a }), 12));
  basket.position.y = 0.12; g.add(basket);
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lam({ color: cols[i % cols.length] }));
    const a = (i / 9) * Math.PI * 2;
    f.position.set(Math.cos(a) * 0.16, 0.28 + (i % 3) * 0.04, Math.sin(a) * 0.16);
    f.castShadow = true; g.add(f);
  }
  g.position.set(x, y, z); parent.add(g); return g;
}
const marigold = [0xe8860c, 0xf5a623, 0xd96e06];
const rose = [0xc23a4a, 0xe85a6a, 0xa82a3a];
flowerBasket(-1.7, 0.45, -1.3, marigold, mandirGroup);
flowerBasket(1.7, 0.45, -1.3, rose, mandirGroup);
flowerBasket(-0.9, 0.15, -0.75, marigold, mandirGroup);
flowerBasket(0.9, 0.15, -0.75, rose, mandirGroup);
// ---------- HERO BOARD — "50 TONNE" gold, chabutra ke dayein ----------
// Board centre (2.3, 1.35, -0.9); phool wala (0, 0, 0.6) board ki x-line se 2.3 door — kabhi occlude nahi.
// tonneBoardGrp — renderFrame me toggle (sirf s02a/s02b/s15a/s15b me dikhega).
const tonneBoardGrp = new THREE.Group(); mandirGroup.add(tonneBoardGrp);
const tonneBoardTex = textBoard(600, 420, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 100px sans-serif';
  g.fillText('50 TONNE', w / 2, 185);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 46px sans-serif';
  g.fillText('ROZ PHOOL', w / 2, 300);
});
const tonneBoard = boardMesh(1.3, 0.9, tonneBoardTex);
tonneBoard.position.set(2.3, 1.35, -0.9); tonneBoard.receiveShadow = true; tonneBoardGrp.add(tonneBoard);
// board ke khambe — board ke neeche, zameen se board ke bottom edge tak (kuch tairta nahi)
[1.77, 2.83].forEach((px) => {
  const p = shadowed(box(0.09, 0.9, 0.09, postMat));
  p.position.set(px, 0.45, -0.9); tonneBoardGrp.add(p);
});
// ---------- aangan ki kinare wali deewarein (low parapet, depth ke liye) ----------
const parapetMat = lam({ map: tex(stone(4), 2, 1), color: 0xb8a888 });
const parapetL = shadowed(box(0.25, 1.0, 5.0, parapetMat)); parapetL.position.set(-3.6, 0.5, 0.8); mandirGroup.add(parapetL);
const parapetR = shadowed(box(0.25, 1.0, 5.0, parapetMat)); parapetR.position.set(3.6, 0.5, 0.8); mandirGroup.add(parapetR);
// ---------- ped (aangan ke bayein) + diya stambh ----------
tree(-4.8, -1.6, 0.85, mandirGroup);
const diyaStand = shadowed(cyl(0.06, 0.09, 0.9, lam({ color: 0x5a4632 }), 8));
diyaStand.position.set(3.0, 0.45, 1.2); mandirGroup.add(diyaStand);
const diyaTop = shadowed(cyl(0.14, 0.1, 0.08, diyaMat, 10)); diyaTop.position.set(3.0, 0.94, 1.2); mandirGroup.add(diyaTop);
const diyaFlame = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), bas({ color: 0xffd75a }));
diyaFlame.scale.set(1, 1.8, 1); diyaFlame.position.set(3.0, 1.02, 1.2); mandirGroup.add(diyaFlame);
// ---------- rangoli (aangan me, hero ke saamne) — rang-biranga gol pattern, farsh ki khaali jagah bharta hai ----------
const rangoliCols = [0xe8860c, 0xc23a4a, 0xf5c542, 0x7a5a8a];
rangoliCols.forEach((c, i) => {
  const r = new THREE.Mesh(new THREE.CircleGeometry(0.55 - i * 0.12, 24), bas({ color: c }));
  r.rotation.x = -Math.PI / 2; r.position.set(0, 0.02 + i * 0.001, 2.3); mandirGroup.add(r);
});
// ---------- bikhre phool (aangan me, mandir se dukaan tak) ----------
const scatterMat = lam({ color: 0xe8860c });
[[-1.2, 1.5], [0.5, 2.0], [1.8, 1.2], [-2.2, 0.6], [0.2, 0.4]].forEach(([sx, sz]) => {
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), scatterMat);
  p.scale.set(1, 0.4, 1); p.position.set(sx, 0.04, sz); p.castShadow = true; mandirGroup.add(p);
});
// ---------- door pahadiyan (mandir ke peeche) — horizon bharta hai, khaali aasmaan nahi ----------
[[-7, -14], [0, -15], [7, -14]].forEach(([hx, hz]) => {
  const hill = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), hillMat);
  hill.scale.set(1, 0.35, 0.5); hill.position.set(hx, 0, hz); mandirGroup.add(hill);
});
// ---------- pakshi (aasmaan me) — khaali aasmaan bharta hai ----------
const birdMat = bas({ color: 0x3a3230, fog: false });
const birds = [];
[[-6, 10.5, -18], [4, 12, -20], [12, 9.5, -17]].forEach(([bx, by, bz]) => {
  const b = new THREE.Group();
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.08), birdMat);
  w1.rotation.z = 0.5; w1.position.x = -0.19; b.add(w1);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.08), birdMat);
  w2.rotation.z = -0.5; w2.position.x = 0.19; b.add(w2);
  b.position.set(bx, by, bz); b.userData.bx = bx; b.userData.by = by;
  mandirGroup.add(b); birds.push(b);
});

// =====================================================================
// DUKAAN — phool ki dukaan (mandir ke bahar ki gali, group at -28,0,0)
// Layout (local): gali z=-3.6, dukaan stall (0,0,0.3), bori dayein (1.4,0,1.0),
// agarbatti bayein (-1.4,0,1.0), "8.4 TONNE" + "2017" boards peeche.
// =====================================================================
const dukaanGroup = new THREE.Group(); dukaanGroup.position.set(-28, 0, 0); scene.add(dukaanGroup);
const dukaanLane = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), lam({ map: tex(dirt(11), 4, 1), color: 0x9a7a55 }));
dukaanLane.rotation.x = -Math.PI / 2; dukaanLane.position.set(0, 0.01, -3.6); dukaanLane.receiveShadow = true; dukaanGroup.add(dukaanLane);
// ---------- dukaan ka farsh (pathar) ----------
const dukaanFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 4.5), lam({ map: tex(stone(4), 3, 2), color: 0xc0aa84 }));
dukaanFloor.rotation.x = -Math.PI / 2; dukaanFloor.position.set(0, 0.01, 0.6); dukaanFloor.receiveShadow = true; dukaanGroup.add(dukaanFloor);
// ---------- stall — counter + chhajja (awning) + khambe ----------
// Counter: lakdi ka, upar phool ki tokriyan.
const stallWood = lam({ color: 0x7a5a3a });
const stallTop2 = shadowed(box(2.2, 0.08, 0.8, stallWood)); stallTop2.position.set(0, 0.9, 0.3); dukaanGroup.add(stallTop2);
[[-1.0, -0.3], [1.0, -0.3], [-1.0, 0.3], [1.0, 0.3]].forEach(([lx, lz]) => {
  const leg = box(0.08, 0.9, 0.08, stallWood); leg.position.set(lx, 0.45, 0.3 + lz); dukaanGroup.add(leg);
});
// Chhajja (awning): kesariya kapda, 4 khambhon par, upar garland.
const awnMat = lam({ color: 0xd96e06, side: THREE.DoubleSide });
const awning = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.2), awnMat));
awning.rotation.x = -Math.PI / 2 + 0.25; awning.position.set(0, 2.35, 0.1); dukaanGroup.add(awning);
[[-1.2, -0.2], [1.2, -0.2], [-1.2, 0.8], [1.2, 0.8]].forEach(([px, pz]) => {
  const pole = cyl(0.035, 0.035, 2.3, lam({ color: 0x5a4632 }), 6);
  pole.position.set(px, 1.15, pz); dukaanGroup.add(pole);
});
garland(-1.25, 1.85, 0.75, 1.25, 1.85, 0.75, 14, dukaanGroup, 0.15);
// ---------- dukaan ka sign — "PHOOL" (awning ke upar, wall-mounted jaisa) ----------
const phoolSignTex = textBoard(500, 200, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 100px sans-serif';
  g.fillText('PHOOL', w / 2, 135);
});
const phoolSign = boardMesh(1.2, 0.5, phoolSignTex);
phoolSign.position.set(-0.1, 2.05, -0.1); dukaanGroup.add(phoolSign);
// ---------- counter par tokriyan — genda (narangi) + gulab (laal) + genda mala ----------
flowerBasket(-0.7, 0.94, 0.3, marigold, dukaanGroup);
flowerBasket(0.0, 0.94, 0.3, rose, dukaanGroup);
flowerBasket(0.7, 0.94, 0.3, marigold, dukaanGroup);
// mala ka guchha (counter par, bechne ke liye) — genda mala latki hui
const malaCoil = new THREE.Group();
for (let i = 0; i < 8; i++) {
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), lam({ color: marigold[i % 3] }));
  f.position.set(Math.cos(i * 0.8) * 0.14, 0.02, Math.sin(i * 0.8) * 0.14);
  malaCoil.add(f);
}
malaCoil.position.set(-0.35, 0.96, 0.55); dukaanGroup.add(malaCoil);
// ---------- BORI (living tally) — jute ki bori, khuli, sookhe phool andar ----------
// Bori: neeche chaudi, upar sikudi hui (cinched) — kapde jaisi. Sukhe phool (bhure) upar mound.
const sackMat = lam({ color: 0xa8894e });
const sack = new THREE.Group();
const sackBody = shadowed(cyl(0.34, 0.42, 0.75, sackMat, 14)); sackBody.position.y = 0.375; sack.add(sackBody);
const sackRim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 16), lam({ color: 0x8a6a3a })));
sackRim.rotation.x = Math.PI / 2; sackRim.position.y = 0.75; sack.add(sackRim);
// bori ke andar sookhe phool (bhure/orange halke) — mound upar
const dryCols = [0x8a6a3a, 0xa8844a, 0x6a4a2a, 0xc08a3a];
for (let i = 0; i < 12; i++) {
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lam({ color: dryCols[i % 4] }));
  const a = (i / 12) * Math.PI * 2;
  f.position.set(Math.cos(a) * (0.14 + (i % 3) * 0.05), 0.78 + (i % 4) * 0.04, Math.sin(a) * (0.14 + (i % 3) * 0.05));
  f.castShadow = true; sack.add(f);
}
// bori ka label — "BORI" (chhota, saaf)
const sackLabelTex = textBoard(200, 80, (g, w, h) => {
  g.fillStyle = '#f5e9d0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2a1a'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center';
  g.fillText('BORI', w / 2, 54);
});
const sackLabel = boardMesh(0.32, 0.13, sackLabelTex);
sackLabel.position.set(0, 0.45, 0.43); sack.add(sackLabel);
sack.position.set(1.2, 0, 1.1); dukaanGroup.add(sack);
// ---------- AGARBATTI ki bori + bundles (L14/L17) — patli chhadiyon ke bundle ----------
// Agarbatti bundle: patli chhadiyan (thin cylinders) ek saath bandhi hui, tokri me khadi.
function agarbattiBundle(x, z, parent) {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const st = cyl(0.012, 0.012, 0.85, lam({ color: 0x8a6a4a }), 5);
    const a = (i / 9) * Math.PI * 2;
    st.position.set(Math.cos(a) * 0.05, 0.43, Math.sin(a) * 0.05);
    st.rotation.z = (Math.random() - 0.5) * 0.08; g.add(st);
  }
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12), lam({ color: 0xc23a4a }));
  tie.rotation.x = Math.PI / 2; tie.position.y = 0.55; g.add(tie);
  g.position.set(x, 0, z); parent.add(g); return g;
}
// agarbatti ki tokri (bayein) — 3 bundles khade
const agarBasket = shadowed(cyl(0.3, 0.24, 0.3, lam({ color: 0x8a6a3a }), 12));
agarBasket.position.set(-1.5, 0.15, 1.1); dukaanGroup.add(agarBasket);
agarbattiBundle(-1.55, 1.05, dukaanGroup);
agarbattiBundle(-1.4, 1.18, dukaanGroup);
agarbattiBundle(-1.62, 1.2, dukaanGroup);
// haath me uthane wali agarbatti (L14 reveal — per-shot prop, renderFrame me toggle)
// (yahan sirf group banaya; visible toggle renderFrame me hoga)
const agarHand = new THREE.Group();
for (let i = 0; i < 7; i++) {
  const st = cyl(0.012, 0.012, 0.7, lam({ color: 0x8a6a4a }), 5);
  st.position.set((i - 3) * 0.025, 0.35, 0); agarHand.add(st);
}
const agarHandTie = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 12), lam({ color: 0xc23a4a }));
agarHandTie.rotation.x = Math.PI / 2; agarHandTie.position.y = 0.45; agarHand.add(agarHandTie);
agarHand.position.set(0.55, 1.4, 0.9); agarHand.rotation.set(0, 0, 0.3); agarHand.visible = false; dukaanGroup.add(agarHand);
// ---------- "8.4 TONNE" board (L19) + "2017" board (L16) — peeche, khambhon par ----------
// Dono boards renderFrame me toggle hote hain (sirf apne shots me dikhte hain) —
// taaki 8.4/2017 ka number pehle wale shots me reveal na ho aur kinare par kata na dikhe.
// 8.4 TONNE: dayein peeche (2.6, 1.3, -1.2)
const tonne84Grp = boardOnPosts(dukaanGroup, 1.3, 0.9, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5c542'; g.font = 'bold 95px sans-serif'; g.fillText('8.4 TONNE', w / 2, 185);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 44px sans-serif'; g.fillText('ROZ — UP', w / 2, 300);
}, 2.6, 1.35, -1.2);
// 2017: bayein peeche (-2.6, 1.3, -1.2) — "KANPUR PHOOL CO. • 2017"
const board2017Grp = boardOnPosts(dukaanGroup, 1.3, 0.9, (g, w, h) => {
  boardBase(g, w, h, '#f5c542');
  g.fillStyle = '#f5e9d0'; g.font = 'bold 52px sans-serif'; g.fillText('KANPUR', w / 2, 140);
  g.fillStyle = '#f5e9d0'; g.font = 'bold 52px sans-serif'; g.fillText('PHOOL CO.', w / 2, 210);
  g.fillStyle = '#f5c542'; g.font = 'bold 100px sans-serif'; g.fillText('2017', w / 2, 330);
}, -2.6, 1.35, -1.2);
// ---------- peeche: ghar + ped + khambe (sirf peeche wali row — saamne wale ghar camera ko block karte the) ----------
house(-5.5, -7.2, 4.0, 2.6, 3.0, 0xd8c8a8, 0x9a5a44, false, dukaanGroup, 0);
house(1.0, -7.5, 3.6, 2.4, 3.0, 0xa8b898, 0x8a4a3a, true, dukaanGroup, 0);
tree(-6.5, -2.5, 1.0, dukaanGroup); tree(6.8, -3.0, 1.1, dukaanGroup);
// pahadiyan — door (z=-14) aur unchi, taaki flat deewaar na lagein
[[-7, -14], [0, -15], [7, -14]].forEach(([hx, hz]) => {
  const hill = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), hillMat);
  hill.scale.set(1, 0.35, 0.5); hill.position.set(hx, 0, hz); dukaanGroup.add(hill);
});
[[-6, -4.9], [6, -4.9]].forEach(([px, pz]) => {
  const pole = shadowed(cyl(0.07, 0.09, 3.2, lam({ color: 0x4a3a28 }), 8)); pole.position.set(px, 1.6, pz); dukaanGroup.add(pole);
});
dukaanGroup.add(strut(new THREE.Vector3(-6, 3.15, -4.9), new THREE.Vector3(0, 2.9, -4.9), 0.015, lam({ color: 0x2a201a })));
dukaanGroup.add(strut(new THREE.Vector3(0, 2.9, -4.9), new THREE.Vector3(6, 3.15, -4.9), 0.015, lam({ color: 0x2a201a })));
// ---------- bikhre phool + sookhe phool (dukaan ke aas-paas) ----------
[[-1.0, 1.6], [0.6, 1.8], [2.0, 0.6], [-2.0, 0.9]].forEach(([sx, sz]) => {
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lam({ color: 0xe8860c }));
  p.scale.set(1, 0.4, 1); p.position.set(sx, 0.04, sz); p.castShadow = true; dukaanGroup.add(p);
});
// ---------- per-shot props (renderFrame me toggle) ----------
// mala haath me (L4 subah — bechta hai): phool wale ke haath ke paas
const malaHand = new THREE.Group();
for (let i = 0; i < 10; i++) {
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), lam({ color: marigold[i % 3] }));
  const a = (i / 10) * Math.PI * 2;
  f.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0);
  malaHand.add(f);
}
malaHand.position.set(0.5, 1.2, 0.9); malaHand.visible = false; dukaanGroup.add(malaHand);
// phenke hue phool (L4 shaam — girte hain): u se neeche aate hain
const fallingPetals = new THREE.Group(); dukaanGroup.add(fallingPetals);
const petalTufts = [];
for (let i = 0; i < 5; i++) {
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), lam({ color: marigold[i % 3] }));
  t.scale.set(1, 0.4, 1); t.castShadow = true; fallingPetals.add(t); petalTufts.push(t);
}
fallingPetals.visible = false;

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
// PHOOL WALE ke signature props — side tuft (sar) (toon.js apron ke saath).
// toon.js 'apron' field torso par apron banata hai; yahan sirf side tuft ki detail.
function drawHeroProps(p, seed, headRot = null) {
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
    if (props === 'phoolwala') drawHeroProps(p, seed, headRot);
  });
  card.place(x, y, z, camPos, s);
}
// FRESH hero — PHOOL WALA (~35, mandir ke bahar): kesariya kurta + safed apron, side tuft.
const PHOOLWALA = { tunic: '#c25a2a', shirt: '#fef3c7', skin: '#8a5a34', hair: '#1e1a20', hairStyle: 'side', apron: '#e8e0cc' };
// SHRADDHALU (mandir me, tokri liye): baingani kurta, thick hair.
const DEVOTEE = { tunic: '#7a5a8a', shirt: '#e8e0cc', skin: '#9a6a42', hair: '#14100c', hairStyle: 'thick' };
// MOHALLE WALA (hasne wala, L8/L10): hara kurta, moochh.
const NEIGHBOUR = { tunic: '#5d7a4a', shirt: '#fef3c7', skin: '#8a5a34', hair: '#2b211c', hairStyle: 'thick', moustache: '#2a201a' };
// Gali ke walkers: aunty gulabi dress, aadmi neela kurta.
const WALK_AUNTY = { tunic: '#c25a7a', shirt: '#fef3c7', skin: '#a06a3c', hair: '#14100c', hairStyle: 'thick', dress: '#c25a7a' };
const WALK_MAN = { tunic: '#4a6a8a', shirt: '#fef3c7', skin: '#9a6a42', hair: '#2b211c', hairStyle: 'thick' };
const phoolwalaCard = new Card(), devoteeCard = new Card(), neighbourCard = new Card();
const walkAuntyCard = new Card(), walkManCard = new Card();
const ALL_CARDS = [phoolwalaCard, devoteeCard, neighbourCard, walkAuntyCard, walkManCard];
const CARDS = { phoolwala: phoolwalaCard, devotee: devoteeCard, neighbour: neighbourCard, walkaunty: walkAuntyCard, walkman: walkManCard };
const OUTFITS = { phoolwala: PHOOLWALA, devotee: DEVOTEE, neighbour: NEIGHBOUR, walkaunty: WALK_AUNTY, walkman: WALK_MAN };
const SEEDS = { phoolwala: 41, devotee: 43, neighbour: 47, walkaunty: 31, walkman: 34 };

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
  clouds.forEach((sp, i) => { sp.position.x = sp.userData.bx + Math.sin(f * 0.004 + i) * 0.6; });
  birds.forEach((b, i) => { b.position.x = b.userData.bx + Math.sin(f * 0.003 + i * 2.1) * 0.8; b.position.y = b.userData.by + Math.sin(f * 0.005 + i * 1.7) * 0.25; });
  treeG.forEach((fol, i) => { fol.rotation.z = Math.sin(f * 0.02 + i * 1.3) * 0.02; });
  ALL_CARDS.forEach((c) => c.hide());
  const cp = cam.pos;
  const set = shot.set;
  mandirGroup.visible = set === 'mandir';
  dukaanGroup.visible = set === 'dukaan';
  // per-shot props (Phool): mala haath me (L4 subah), girte phool (L4 shaam), agarbatti haath me (L14).
  // Boards sirf apne shots me — taaki number pehle reveal na ho aur kinare par kata na dikhe.
  tonneBoardGrp.visible = ['s02a', 's02b', 's15a', 's15b'].includes(shot.id);
  board2017Grp.visible = ['s16a', 's16b'].includes(shot.id);
  tonne84Grp.visible = ['s19a', 's19b'].includes(shot.id);
  // PHOOL sign sirf un shots me jahan poora frame me aata hai — kata hua sign kabhi nahi.
  // s07a/s11a: left kinare se kata; s14a: agarbatti bundle "L" dhak deta hai.
  phoolSign.visible = ['s03a', 's03b', 's04a', 's06a', 's10a'].includes(shot.id);
  malaHand.visible = shot.id === 's04a';
  fallingPetals.visible = shot.id === 's04b';
  if (fallingPetals.visible) {
    petalTufts.forEach((t, i) => {
      const start = i * 0.22, dur = 0.35;
      const p = clamp((u - start) / dur);
      t.position.set(0.15 + i * 0.16, 1.55 - p * 1.45, -0.55 + (i % 2) * 0.25);
    });
  }
  agarHand.visible = shot.id === 's14a' || shot.id === 's14b';
  // PHOOL WALA — HERO table se HAMESHA (CAST me phool wala kabhi nahi hota).
  const H = HERO[shot.id];
  if (H) {
    const speak = !!(H && H.speak);
    const mouth = speak ? mouthFromEnv(f) : null;
    let hx = H.x, hz = H.z, step = 0;
    if (H.walk) { hx = H.x + (H.walk[0] - H.x) * u; hz = H.z + (H.walk[1] - H.z) * u; step = u * 2; }
    drawChar(phoolwalaCard, 41, PHOOLWALA, H.expr, H.R, H.L, f, cp, hx, 0, hz, H.s, step, H.lift ?? null, H.tilt || 0, mouth, 'phoolwala');
  }
  // CAST — HERO ke ALAWA, additive.
  const cast = CAST && CAST[shot.id];
  if (cast) {
    for (const c of cast) {
      const card = CARDS[c.who]; if (!card) continue;
      const mouth = c.speak ? mouthFromEnv(f) : null;
      let cx = c.x, cz = c.z, step = 0;
      if (c.x2 !== undefined) { cx = c.x + (c.x2 - c.x) * u; cz = c.z + (c.z2 - c.z) * u; step = u * 2; }
      drawChar(card, SEEDS[c.who] ?? 41, OUTFITS[c.who] ?? PHOOLWALA, c.expr || 'neutral', c.R || 'hang', c.L || 'hang', f, cp, cx, 0, cz, c.s ?? 1, step, null, 0, mouth, c.who === 'phoolwala' ? 'phoolwala' : false);
    }
  }
  renderer.render(scene, camera);
};

window.TOTAL = TOTAL;
window.ready = Promise.resolve();


