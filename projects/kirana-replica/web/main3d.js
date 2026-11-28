// KIRANA REPLICA — PRIVATE TEST ONLY (never upload, never publish)
// Source of truth: breakdown.md — 26 shots, 70s @30fps scaled to voice 89.59s.
// Contract: window.ready, window.renderFrame(f), f = ABSOLUTE frame, 30fps.
// SCALE = 89.591792/70 = 1.27988; total_frames = 2688.
// Captions burned in on EVERY shot (black box, white Devanagari, bottom centre).
import * as THREE from 'three';

const W = 1080, H = 1920, FPS = 30;
const VOICE_DUR = 89.591792, SCALE = VOICE_DUR / 70; // 1.27988
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 400);
scene.add(camera);
const hemi = new THREE.HemisphereLight(0xffe8c8, 0x4a3a28, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0b0, 2.2);
sun.position.set(-6, 12, 8); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.02;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight(0xfff2cc, 0.6);
fill.position.set(2, 4, 10); scene.add(fill); scene.add(fill.target);
const lampPt = new THREE.PointLight(0xffd27a, 0, 9, 1.8);
lampPt.position.set(0, 2.6, -1.5); scene.add(lampPt);

const OUT = 0x14100c;
const bas = (o) => new THREE.MeshBasicMaterial(o);
const std = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function outlineOf(m, s = 1.05) {
  const o = new THREE.Mesh(m.geometry, bas({ color: OUT, side: THREE.BackSide }));
  o.scale.setScalar(s); o.position.copy(m.position); o.rotation.copy(m.rotation); return o;
}
function shadowify(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
function grp() { return new THREE.Group(); }
function box(w, h, d, mat, x = 0, y = 0, z = 0) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z); }
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 16) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z); }
function sph(r, mat, x = 0, y = 0, z = 0, w = 20, h = 14) { return mesh(new THREE.SphereGeometry(r, w, h), mat, x, y, z); }

// ---------- canvas texture helpers ----------
function ctex(w, h, fn, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; return t;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function starburst(ctx, cx, cy, R, r, color, n = 12) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, rad = i % 2 ? r : R;
    const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#14100c'; ctx.lineWidth = 4; ctx.stroke();
}
function skyTex(top, mid, bot, sunCol, sunX, sunY, sunR, o = {}) {
  return ctex(1024, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    if (o.stops) o.stops.forEach(([p, col]) => g.addColorStop(p, col));
    else { g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot); }
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // clouds (o.cloudY0/o.cloudY1 place them in the VISIBLE band of the plane)
    const cy0 = o.cloudY0 ?? 60, cy1 = o.cloudY1 ?? 480, cA = o.cloudA ?? 0.28;
    for (let i = 0; i < 26; i++) {
      const x = (i * 173) % w, y = cy0 + ((i * 97) % (cy1 - cy0)), r = 40 + ((i * 53) % 90);
      c.fillStyle = i % 3 ? `rgba(255,220,200,${cA})` : `rgba(255,190,205,${cA * 0.9})`;
      c.beginPath(); c.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2); c.fill();
    }
    if (sunCol) {
      const sg = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR * 2.4);
      sg.addColorStop(0, sunCol); sg.addColorStop(0.4, sunCol + 'cc'); sg.addColorStop(1, 'rgba(255,180,90,0)');
      c.fillStyle = sg; c.beginPath(); c.arc(sunX, sunY, sunR * 2.4, 0, Math.PI * 2); c.fill();
      c.fillStyle = sunCol; c.beginPath(); c.arc(sunX, sunY, sunR, 0, Math.PI * 2); c.fill();
    }
  });
}
function plasterTex(base, crackCol) {
  return ctex(512, 512, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.05})`;
      c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 2 + Math.random() * 8);
    }
    c.strokeStyle = crackCol; c.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      c.beginPath(); let x = Math.random() * w, y = Math.random() * h;
      c.moveTo(x, y);
      for (let j = 0; j < 6; j++) { x += (Math.random() - 0.5) * 90; y += Math.random() * 70; c.lineTo(x, y); }
      c.stroke();
    }
    for (let i = 0; i < 14; i++) {
      c.fillStyle = 'rgba(120,90,60,0.10)';
      c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 50, 12 + Math.random() * 30, 0, 0, Math.PI * 2); c.fill();
    }
  });
}
function brickTex() {
  return ctex(512, 512, (c, w, h) => {
    c.fillStyle = '#8a5a3c'; c.fillRect(0, 0, w, h);
    const bh = 42, bw = 104;
    for (let r = 0; r * bh < h; r++) for (let col = -1; col * bw < w; col++) {
      const off = (r % 2) * bw / 2;
      const shades = ['#a06a48', '#96603e', '#ab7350', '#8f5c3a'];
      c.fillStyle = shades[(r * 7 + col + 40) % 4];
      c.fillRect(col * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
    }
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 300; i++) c.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  });
}
function roadTex() {
  return ctex(512, 1024, (c, w, h) => {
    c.fillStyle = '#3d3a38'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
      c.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    c.fillStyle = '#f5f0e0';
    for (let y = 0; y < h; y += 170) rr(c, w / 2 - 9, y + 30, 18, 90, 6), c.fill();
    c.fillStyle = '#7a6a55'; c.fillRect(0, 0, 26, h); c.fillRect(w - 26, 0, 26, h);
  });
}
function tileTex() {
  return ctex(512, 512, (c, w, h) => {
    c.fillStyle = '#b8a88e'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let col = 0; col < 4; col++) {
      c.fillStyle = (r + col) % 2 ? '#c9b797' : '#a89878';
      c.fillRect(col * 128 + 3, r * 128 + 3, 122, 122);
    }
    c.strokeStyle = 'rgba(60,40,20,0.35)'; c.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, h); c.stroke();
      c.beginPath(); c.moveTo(0, i * 128); c.lineTo(w, i * 128); c.stroke();
    }
  });
}
function fieldTex() {
  return ctex(512, 512, (c, w, h) => {
    c.fillStyle = '#7fae4e'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 800; i++) {
      c.fillStyle = `rgba(${40 + Math.random() * 60 | 0},${120 + Math.random() * 60 | 0},40,0.35)`;
      c.fillRect(Math.random() * w, Math.random() * h, 3, 10);
    }
  });
}

// ---------- sign / text textures (Devanagari) ----------
const DEV = '"Noto Sans Devanagari", sans-serif';
function signTex(w, h, fn) { return ctex(w, h, fn); }
const boardTex = signTex(1024, 768, (c, w, h) => {
  c.fillStyle = '#f7c948'; c.fillRect(0, 0, w, h); // yellow frame
  c.fillStyle = '#fdf6e3'; c.fillRect(28, 28, w - 56, h - 56);
  c.fillStyle = '#1a1a1a'; c.textAlign = 'center';
  c.font = `bold 64px ${DEV}`; c.fillText('रामपुर खुर्द', w / 2, 142);
  c.font = `bold 44px ${DEV}`; c.fillText('RAMPUR KHURD', w / 2, 202);
  c.strokeStyle = '#1a1a1a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(90, 224); c.lineTo(w - 90, 224); c.stroke();
  // grid of ~50 small house icons
  for (let r = 0; r < 5; r++) for (let col = 0; col < 10; col++) {
    const x = 95 + col * 88, y = 252 + r * 84;
    c.fillStyle = ['#e2622b', '#2b7de2', '#3a9e4f', '#e2a72b', '#8e44ad'][(r * 10 + col) % 5];
    c.fillRect(x, y + 14, 52, 38);
    c.fillStyle = '#b03a1e';
    c.beginPath(); c.moveTo(x - 5, y + 16); c.lineTo(x + 26, y - 12); c.lineTo(x + 57, y + 16); c.closePath(); c.fill();
    c.fillStyle = '#1a1a1a'; c.fillRect(x + 20, y + 30, 12, 22);
  }
  // red lines joining some houses to left edge
  c.strokeStyle = '#d92020'; c.lineWidth = 5;
  [[0, 2], [1, 0], [2, 3], [3, 1], [4, 4]].forEach(([r, col]) => {
    const x = 95 + col * 88 + 26, y = 252 + r * 84 + 30;
    c.beginPath(); c.moveTo(34, y); c.lineTo(x, y); c.stroke();
  });
  starburst(c, w / 2, 52, 38, 20, '#ffe14d');
  c.fillStyle = '#14100c'; c.font = 'bold 44px sans-serif'; c.fillText('!', w / 2, 66);
  // vertical red text left edge: Delhi–Surat–Dubai
  c.save(); c.translate(52, h - 60); c.rotate(-Math.PI / 2);
  c.fillStyle = '#d92020'; c.font = `bold 30px ${DEV}`; c.textAlign = 'left';
  c.fillText('दिल्ली • सूरत • दुबई', 0, 0); c.restore();
});
const boardTex57 = signTex(1024, 768, (c, w, h) => {
  c.drawImage(boardTex.image, 0, 0, w, h);
  c.fillStyle = '#2e9e4f'; rr(c, w - 320, h - 118, 280, 76, 12); c.fill();
  c.fillStyle = '#ffffff'; c.font = `bold 44px ${DEV}`; c.textAlign = 'center';
  c.fillText('57 परिवार', w - 180, h - 66);
});
const shopSignTex = signTex(1024, 256, (c, w, h) => {
  c.fillStyle = '#1e5fd6'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff'; c.textAlign = 'center';
  c.font = `bold 72px ${DEV}`; c.fillText('गोपाल किराना स्टोर', w / 2, 105);
  c.font = 'bold 44px sans-serif'; c.fillText('GOPAL KIRANA STORE', w / 2, 185);
});
const cal1Tex = signTex(512, 640, (c, w, h) => {
  c.fillStyle = '#fdf6e3'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#d92020'; c.fillRect(0, 0, w, 150);
  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = `bold 56px ${DEV}`; c.fillText('MARCH / मार्च', w / 2, 95);
  c.fillStyle = '#d92020'; c.font = 'bold 260px sans-serif'; c.fillText('1', w / 2, 400);
  c.fillStyle = '#1a1a1a'; c.font = `bold 52px ${DEV}`; c.fillText('पहली तारीख', w / 2, 500);
  starburst(c, w / 2, 560, 40, 24, '#ffe14d');
  c.fillStyle = '#14100c'; c.font = 'bold 44px sans-serif'; c.fillText('!', w / 2, 575);
});
const cal14Tex = signTex(512, 640, (c, w, h) => {
  c.fillStyle = '#fdf6e3'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#d92020'; c.fillRect(0, 0, w, 150);
  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = `bold 56px ${DEV}`; c.fillText('MARCH • मार्च', w / 2, 95);
  c.fillStyle = '#1a1a1a'; c.font = 'bold 200px sans-serif'; c.fillText('14', w / 2, 380);
  c.font = `bold 44px ${DEV}`; c.fillText('उधार की कॉपी', w / 2, 480);
});
const officeCalTex = signTex(512, 400, (c, w, h) => {
  c.fillStyle = '#fdf6e3'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#1e5fd6'; c.fillRect(0, 0, w, 90);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 44px sans-serif';
  c.fillText('JUNE – 12 / 2026', w / 2, 62);
  c.fillStyle = '#1a1a1a'; c.font = 'bold 150px sans-serif'; c.fillText('12', w / 2, 240);
  c.font = `bold 40px ${DEV}`; c.fillText('जून 2026', w / 2, 320);
});
const upiStandTex = signTex(256, 384, (c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#1a1a1a'; c.textAlign = 'center';
  c.font = 'bold 56px sans-serif'; c.fillText('UPI', w / 2, 62);
  c.fillStyle = '#14100c';
  for (let r = 0; r < 9; r++) for (let col = 0; col < 9; col++)
    if ((r * 9 + col * 7) % 3) c.fillRect(38 + col * 20, 90 + r * 20, 16, 16);
  c.font = `bold 34px ${DEV}`; c.fillText('गोपाल किराना', w / 2, 330);
});
const phoneTex = signTex(512, 768, (c, w, h) => {
  c.fillStyle = '#f4fff4'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#1a1a1a'; c.textAlign = 'center';
  c.font = 'bold 72px sans-serif'; c.fillText('UPI', w / 2, 130);
  c.fillStyle = '#22a744'; c.beginPath(); c.arc(w / 2, 300, 110, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 26; c.lineCap = 'round';
  c.beginPath(); c.moveTo(w / 2 - 55, 300); c.lineTo(w / 2 - 12, 345); c.lineTo(w / 2 + 62, 245); c.stroke();
  c.fillStyle = '#1a1a1a'; c.font = `bold 64px ${DEV}`;
  c.fillText('₹ पैसे गए', w / 2, 520);
  c.font = `bold 52px ${DEV}`; c.fillText('— भरोसा मिला', w / 2, 610);
});
const dubaiSignTex = signTex(1024, 320, (c, w, h) => {
  c.fillStyle = '#123a6b'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = 'bold 64px sans-serif'; c.fillText('AL NOOR TOWERS • DUBAI', w / 2, 110);
  c.fillStyle = '#ffd23e'; c.font = `bold 56px ${DEV}`;
  c.fillText('SAFETY FIRST • हेलमेट ज़रूरी', w / 2, 210);
});
const suratSignTex = signTex(1024, 320, (c, w, h) => {
  c.fillStyle = '#0b6e4f'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = 'bold 64px sans-serif'; c.fillText('SURAT KAPDA MARKET', w / 2, 110);
  c.font = `bold 56px ${DEV}`; c.fillText('सूरत • थोक कपड़ा', w / 2, 210);
});
const masaleTex = signTex(512, 160, (c, w, h) => {
  c.fillStyle = '#d92020'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `bold 72px ${DEV}`;
  c.fillText('MASALE', w / 2, 108);
});
const attaTex = signTex(256, 256, (c, w, h) => {
  c.fillStyle = '#e8d9a8'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#8a5a20'; c.textAlign = 'center'; c.font = 'bold 64px sans-serif';
  c.fillText('ATTA', w / 2, 150);
});
const sarsonTex = signTex(256, 128, (c, w, h) => {
  c.fillStyle = '#f5e6b8'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#7a4a10'; c.textAlign = 'center'; c.font = `bold 44px ${DEV}`;
  c.fillText('सरसों …', w / 2, 82);
});
const udharTex = signTex(512, 160, (c, w, h) => {
  c.fillStyle = '#d92020'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `bold 64px ${DEV}`;
  c.fillText('उधार माँगव…', w / 2, 108); // deliberately cut off — original shows only half
});
const parchaTex = signTex(256, 320, (c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#14100c'; c.lineWidth = 2; c.strokeRect(4, 4, w - 8, h - 8);
  // coloured tick lines ONLY — no legible words
  const cols = ['#d92020', '#2b7de2', '#3a9e4f', '#e2a72b', '#8e44ad'];
  for (let i = 0; i < 5; i++) {
    const y = 50 + i * 50;
    c.strokeStyle = cols[i]; c.lineWidth = 7;
    c.beginPath(); c.moveTo(24, y); c.lineTo(150, y); c.stroke();
    c.strokeStyle = '#3a9e4f'; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(178, y - 8); c.lineTo(192, y + 6); c.lineTo(218, y - 16); c.stroke();
  }
});
const awningTex = ctex(512, 128, (c, w, h) => {
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#d92020'; c.fillRect(i * 64, 0, 64, h); }
});
const shutterTex = ctex(512, 512, (c, w, h) => {
  c.fillStyle = '#9aa0a6'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#7d838a';
  for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 8);
  c.fillStyle = 'rgba(0,0,0,0.15)';
  for (let i = 0; i < 200; i++) c.fillRect(Math.random() * w, Math.random() * h, 4, 4);
});
const glassTex = ctex(512, 512, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#2fa8a0'); g.addColorStop(0.5, '#1e7f8f'); g.addColorStop(1, '#e8c85a');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  for (let r = 0; r < 8; r++) for (let col = 0; col < 6; col++) c.fillRect(20 + col * 82, 20 + r * 60, 60, 40);
});

// ---------- CHARACTER BUILDER (Gullak proportions: huge round head ~1/3 body) ----------
function makePerson(cfg = {}) {
  const root = grp();
  const skinM = bas({ color: cfg.skin ?? 0xe8a860 });
  const topM = bas({ color: cfg.top ?? 0xf97316 }); // kurta/shirt colour (mutable)
  const botM = bas({ color: cfg.legs ?? 0x2a2018 });
  const hairM = bas({ color: cfg.hairCol ?? 0x14100c });
  const whiteM = bas({ color: 0xffffff });
  const blackM = bas({ color: OUT });
  // legs + shoes (stick legs, base on ground y=0)
  const legGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.68, 8); legGeo.translate(0, -0.34, 0);
  const shoeGeo = new THREE.SphereGeometry(0.075, 10, 8); shoeGeo.scale(1, 0.5, 1.7);
  const legL = grp(); legL.position.set(-0.09, 0.72, 0);
  legL.add(mesh(legGeo, botM)); legL.add(mesh(shoeGeo, botM, 0, -0.68, 0.03));
  const legR = grp(); legR.position.set(0.09, 0.72, 0);
  legR.add(mesh(legGeo, botM)); legR.add(mesh(shoeGeo, botM, 0, -0.68, 0.03));
  root.add(legL, legR);
  // torso
  let torso;
  const vestParts = [];
  if (cfg.sari) {
    torso = mesh(new THREE.CylinderGeometry(0.20, 0.44, 0.95, 16), bas({ color: cfg.sari }), 0, 0.72, 0);
    root.add(torso, outlineOf(torso, 1.04));
    const sash = mesh(new THREE.TorusGeometry(0.30, 0.045, 8, 16), bas({ color: cfg.sash ?? 0xffd23e }), 0, 1.02, 0.06);
    sash.rotation.set(0.15, 0, 1.05); root.add(sash); // diagonal drape across the chest
    const blouse = mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.22, 14), bas({ color: cfg.blouse ?? 0xe2622b }), 0, 1.12, 0);
    root.add(blouse);
  } else {
    const topGeo = new THREE.CylinderGeometry(0.24, 0.31, 0.5, 16);
    torso = mesh(topGeo, topM, 0, 0.95, 0);
    root.add(torso, outlineOf(torso, 1.06));
    if (cfg.vest) { // blue striped vest: two front panels
      const vM = bas({ color: cfg.vest });
      vestParts.push(box(0.13, 0.42, 0.03, vM, -0.10, 0.96, 0.27));
      vestParts.push(box(0.13, 0.42, 0.03, vM, 0.10, 0.96, 0.27));
      vestParts.forEach((v) => root.add(v));
    }
    if (cfg.hivis) { // yellow hi-vis vest + orange stripe
      root.add(box(0.34, 0.44, 0.06, bas({ color: 0xfacc15 }), 0, 0.96, 0.26));
      root.add(box(0.36, 0.07, 0.065, bas({ color: 0xea580c }), 0, 0.96, 0.26));
    }
  }
  root.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.10, 10), skinM, 0, 1.22, 0)); // neck
  // scarf (green) draped over shoulder — flat band over the right shoulder,
  // across the chest, hanging down the left side, small knot at the turn.
  // NOTE: mesh.scale.z also scales the path's z, so author path z = desired
  // z / 0.5 — else the band sinks INSIDE the torso and only its ends poke
  // out as blobs (the old bug).
  if (cfg.scarf) {
    const scarfM = bas({ color: cfg.scarf });
    const pts = [new THREE.Vector3(0.27, 1.16, 0.42), new THREE.Vector3(0.22, 1.22, 0.60),
      new THREE.Vector3(0.02, 1.12, 0.69), new THREE.Vector3(-0.15, 1.15, 0.67),
      new THREE.Vector3(-0.23, 1.06, 0.66), new THREE.Vector3(-0.24, 0.88, 0.67),
      new THREE.Vector3(-0.22, 0.72, 0.67)];
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.065, 8), scarfM);
    tube.scale.z = 0.5; tube.castShadow = true; root.add(tube);
    const knotGeo = new THREE.SphereGeometry(0.07, 12, 10); knotGeo.scale(1, 0.85, 0.55);
    const knot = new THREE.Mesh(knotGeo, scarfM);
    knot.position.set(-0.23, 1.10, 0.34); knot.castShadow = true; root.add(knot);
  }
  // arms
  const armGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.40, 10); armGeo.translate(0, -0.20, 0);
  const armMat = cfg.sari ? bas({ color: cfg.blouse ?? 0xe2622b }) : topM;
  const armL = grp(); armL.position.set(-0.27, 1.12, 0);
  armL.add(mesh(armGeo, armMat)); armL.add(sph(0.06, skinM, 0, -0.42, 0));
  const armR = grp(); armR.position.set(0.27, 1.12, 0);
  armR.add(mesh(armGeo, armMat)); armR.add(sph(0.06, skinM, 0, -0.42, 0));
  root.add(armL, armR);
  // ---- head ----
  let headCoverM = null; // sari-colour pallu shell (bun hair only) — tinted per shot
  const head = grp(); head.position.set(0, 1.62, 0);
  const skull = sph(0.36, skinM); head.add(skull, outlineOf(skull, 1.045));
  head.add(sph(0.05, skinM, -0.36, 0, 0)); head.add(sph(0.05, skinM, 0.36, 0, 0)); // ears
  // hair variants
  if (cfg.hair === 'black') {
    const hair = sph(0.375, hairM, 0, 0.11, -0.05); hair.rotation.z = 0.12; head.add(hair);
  } else if (cfg.hair === 'bun') { // white hair crown + SMALL bun + sari pallu over the back
    const hairM = bas({ color: 0xf5f5f5 });
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.368, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.36), hairM);
    crown.position.set(0, 0.03, -0.02); head.add(crown);
    const bunGeo = new THREE.SphereGeometry(0.11, 14, 10); bunGeo.scale(1, 0.6, 1);
    const bun = new THREE.Mesh(bunGeo, hairM); bun.position.set(0, 0.32, -0.19); head.add(bun);
    // pallu: sari-colour shell over the top-back of the head (face stays open)
    const palluGeo = new THREE.SphereGeometry(0.378, 20, 12, Math.PI, Math.PI, 0, Math.PI * 0.5);
    headCoverM = bas({ color: cfg.pallu ?? 0xf97316 });
    const pallu = new THREE.Mesh(palluGeo, headCoverM);
    pallu.position.set(0, 0.03, -0.02); head.add(pallu);
  } else if (cfg.hair === 'bald') { // Babuji: white side hair
    head.add(sph(0.10, bas({ color: 0xffffff }), -0.33, -0.02, -0.05));
    head.add(sph(0.10, bas({ color: 0xffffff }), 0.33, -0.02, -0.05));
  } else if (cfg.hair === 'cap') { // white Gandhi cap
    const cap = mesh(new THREE.SphereGeometry(0.37, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.2), bas({ color: 0xffffff }), 0, 0.02, 0);
    head.add(cap);
    head.add(box(0.30, 0.03, 0.10, bas({ color: 0xffffff }), 0, 0.30, 0.18));
  } else if (cfg.hair === 'hat') { // yellow hard hat
    head.add(cyl(0.38, 0.40, 0.10, bas({ color: 0xfacc15 }), 0, 0.30, 0));
    head.add(cyl(0.20, 0.24, 0.16, bas({ color: 0xfacc15 }), 0, 0.38, 0));
  }
  // eyes: open (white+pupil), closed (arc), half (lid)
  const eyeGeo = new THREE.SphereGeometry(0.055, 14, 10); eyeGeo.scale(1, 1.15, 0.5);
  const eyeL = mesh(eyeGeo, whiteM, -0.13, 0.06, 0.335);
  const eyeR = mesh(eyeGeo, whiteM, 0.13, 0.06, 0.335);
  const pupL = sph(0.022, blackM, -0.13, 0.075, 0.382);
  const pupR = sph(0.022, blackM, 0.13, 0.075, 0.382);
  head.add(eyeL, eyeR, pupL, pupR);
  const closedGeo = new THREE.TorusGeometry(0.055, 0.012, 8, 16, Math.PI);
  const clL = mesh(closedGeo, blackM, -0.13, 0.05, 0.36); clL.rotation.z = Math.PI; clL.scale.setScalar(0);
  const clR = mesh(closedGeo, blackM, 0.13, 0.05, 0.36); clR.rotation.z = Math.PI; clR.scale.setScalar(0);
  head.add(clL, clR);
  const lidGeo = new THREE.BoxGeometry(0.12, 0.05, 0.02);
  const lidL = mesh(lidGeo, skinM, -0.13, 0.10, 0.36); lidL.scale.setScalar(0);
  const lidR = mesh(lidGeo, skinM, 0.13, 0.10, 0.36); lidR.scale.setScalar(0);
  head.add(lidL, lidR);
  // brows
  const browGeo = new THREE.BoxGeometry(0.10, 0.016, 0.02);
  const browL = mesh(browGeo, blackM, -0.13, 0.155, 0.345);
  const browR = mesh(browGeo, blackM, 0.13, 0.155, 0.345);
  head.add(browL, browR);
  head.add(sph(0.02, skinM, 0, -0.02, 0.355)); // nose
  // mouths
  const mN = box(0.07, 0.012, 0.015, blackM, 0, -0.12, 0.345);
  const mS = mesh(new THREE.TorusGeometry(0.07, 0.010, 8, 20, Math.PI), blackM, 0, -0.095, 0.345);
  mS.rotation.z = Math.PI; mS.scale.setScalar(0);
  const mW = mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), blackM, 0, -0.15, 0.345);
  mW.scale.setScalar(0);
  const mO = sph(0.035, blackM, 0, -0.13, 0.345); mO.scale.set(1, 1.3, 0.4); mO.scale.setScalar(0);
  const mF = box(0.09, 0.012, 0.015, blackM, 0, -0.12, 0.345); mF.scale.setScalar(0);
  head.add(mN, mS, mW, mO, mF);
  const mouth = { mN, mS, mW, mO, mF };
  // blush
  const blushM = bas({ color: 0xf49ac1 });
  const blL = sph(0.035, blushM, -0.22, -0.06, 0.32); blL.scale.setScalar(0);
  const blR = sph(0.035, blushM, 0.22, -0.06, 0.32); blR.scale.setScalar(0);
  head.add(blL, blR);
  // anger marks (red, on head sides)
  const angM = bas({ color: 0xd92020 });
  const anL = box(0.05, 0.05, 0.02, angM, -0.30, 0.22, 0.28); anL.rotation.z = 0.6; anL.scale.setScalar(0);
  const anR = box(0.05, 0.05, 0.02, angM, 0.30, 0.22, 0.28); anR.rotation.z = -0.6; anR.scale.setScalar(0);
  head.add(anL, anR);
  // starburst "!" on cheek (oil shock)
  const star = grp();
  const starMesh = mesh(new THREE.CircleGeometry(0.09, 12), bas({ color: 0xffe14d }), 0, 0, 0);
  star.add(starMesh);
  const bang = mesh(new THREE.PlaneGeometry(0.03, 0.09), blackM, 0, 0, 0.005);
  star.add(bang);
  star.position.set(0.24, -0.02, 0.33); star.rotation.z = -0.3; star.scale.setScalar(0);
  head.add(star);
  if (cfg.moustache) {
    const mo = box(0.20, 0.04, 0.03, blackM, 0, -0.05, 0.345); mo.rotation.z = 0.03; head.add(mo);
  }
  if (cfg.bindi) head.add(sph(0.022, bas({ color: 0xd92020 }), 0, 0.20, 0.345));
  if (cfg.glasses) {
    const gM = bas({ color: 0x14100c });
    const ringGeo = new THREE.TorusGeometry(0.075, 0.012, 8, 20);
    const gL = mesh(ringGeo, gM, -0.13, 0.06, 0.36);
    const gR = mesh(ringGeo, gM, 0.13, 0.06, 0.36);
    head.add(gL, gR, box(0.06, 0.012, 0.012, gM, 0, 0.06, 0.36));
  }
  if (cfg.mask) { // black beard/mask + white teeth (Dubai son)
    head.add(box(0.30, 0.16, 0.06, blackM, 0, -0.14, 0.33));
    head.add(box(0.16, 0.03, 0.065, whiteM, 0, -0.11, 0.33));
  }
  if (cfg.pencil) { // yellow pencil behind ear
    const p = cyl(0.015, 0.015, 0.22, bas({ color: 0xfacc15 }), -0.38, 0.08, -0.02);
    p.rotation.z = 0.5; head.add(p);
  }
  if (cfg.lanyard) { // blue lanyard + white ID card
    root.add(box(0.05, 0.30, 0.02, bas({ color: 0x1e5fd6 }), -0.05, 1.05, 0.28));
    root.add(box(0.05, 0.30, 0.02, bas({ color: 0x1e5fd6 }), 0.05, 1.05, 0.28));
    root.add(box(0.14, 0.18, 0.02, bas({ color: 0xffffff }), 0, 0.86, 0.29));
  }
  root.add(head);
  shadowify(root);
  const P = { root, head, armL, armR, legL, legR, torso, topM, vestParts, headCoverM, eyeL, eyeR, pupL, pupR, clL, clR, lidL, lidR, browL, browR, mouth, blL, blR, anL, anR, star };
  P.setFace = (f) => setFace(P, f);
  return P;
}
function setFace(P, f = {}) {
  const eyes = f.eyes ?? 'open';
  P.eyeL.visible = P.eyeR.visible = P.pupL.visible = P.pupR.visible = eyes !== 'closed';
  P.clL.scale.setScalar(eyes === 'closed' ? 1 : 0);
  P.clR.scale.setScalar(eyes === 'closed' ? 1 : 0);
  P.lidL.scale.setScalar(eyes === 'half' ? 1 : 0);
  P.lidR.scale.setScalar(eyes === 'half' ? 1 : 0);
  if (eyes === 'half') { P.eyeL.scale.y = 0.6; P.eyeR.scale.y = 0.6; } else { P.eyeL.scale.y = 1; P.eyeR.scale.y = 1; }
  const m = f.mouth ?? 'neutral';
  P.mouth.mN.scale.setScalar(m === 'neutral' ? 1 : 0);
  P.mouth.mS.scale.setScalar(m === 'smile' ? 1 : 0);
  P.mouth.mW.scale.setScalar(m === 'worried' ? 1 : 0);
  P.mouth.mO.scale.setScalar(m === 'open' ? 1 : 0);
  P.mouth.mF.scale.setScalar(m === 'flat' ? 1 : 0);
  if (m === 'open') P.mouth.mO.scale.set(1, 1.3, 0.4);
  const b = f.brows ?? 'normal';
  P.browL.rotation.z = b === 'angry' ? -0.5 : b === 'sad' ? 0.35 : 0;
  P.browR.rotation.z = b === 'angry' ? 0.5 : b === 'sad' ? -0.35 : 0;
  P.blL.scale.setScalar(f.blush ? 1 : 0); P.blR.scale.setScalar(f.blush ? 1 : 0);
  P.anL.scale.setScalar(f.anger ? 1 : 0); P.anR.scale.setScalar(f.anger ? 1 : 0);
  P.star.scale.setScalar(f.star ? 1 : 0);
}

// ---------- cast ----------
const hero = makePerson({ skin: 0xe8a860, top: 0xf97316, vest: 0x2563eb, scarf: 0x22a04a, hair: 'black', pencil: true });
const amma = makePerson({ skin: 0xd99a5a, sari: 0xf97316, sash: 0x2563eb, blouse: 0xe2622b, hair: 'bun', bindi: true, glasses: true });
const babuji = makePerson({ skin: 0xd9a06a, top: 0xd9c9a8, hair: 'bald', moustache: true });
const babujiCap = makePerson({ skin: 0xd9a06a, top: 0xd9c9a8, hair: 'cap', moustache: true });
const sonDubai = makePerson({ skin: 0xc98a4e, top: 0x6b7280, hivis: true, hair: 'hat', mask: true, legs: 0x1e40af });
const sonSurat = makePerson({ skin: 0xe8a860, top: 0x2563eb, hair: 'black' });
const officeHero = makePerson({ skin: 0xe8a860, top: 0xffffff, hair: 'black', lanyard: true, legs: 0x1e293b });
[hero, amma, babuji, babujiCap, sonDubai, sonSurat, officeHero].forEach((p) => scene.add(p.root));

// ---------- props ----------
function makeBag(color = 0xd9c9a8) {
  const g = grp();
  g.add(box(0.34, 0.42, 0.12, bas({ color }), 0, 0, 0));
  g.add(mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 16, Math.PI), bas({ color: 0x8a6a40 }), 0, 0.21, 0));
  return g;
}
const bagL = makeBag(), bagR = makeBag();
hero.armL.add(bagL); bagL.position.set(0, -0.52, 0.02);
hero.armR.add(bagR); bagR.position.set(0, -0.52, 0.02);
function makePhone(screenTex) {
  const g = grp();
  g.add(box(0.16, 0.30, 0.025, bas({ color: 0x0f172a })));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.27), bas({ map: screenTex }));
  s.position.z = 0.014; g.add(s);
  return g;
}
const phoneUPI = makePhone(phoneTex);
const phonePlain = makePhone(ctex(256, 384, (c, w, h) => {
  c.fillStyle = '#1e3a5f'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 44px sans-serif';
  c.fillText('📞', w / 2, 120);
}));
function makeOilBottle() {
  const g = grp();
  g.add(cyl(0.11, 0.11, 0.42, bas({ color: 0xfacc15 }), 0, 0, 0));
  g.add(cyl(0.115, 0.115, 0.10, bas({ color: 0xd92020 }), 0, 0.08, 0));
  g.add(cyl(0.05, 0.07, 0.10, bas({ color: 0xfacc15 }), 0, 0.26, 0));
  g.add(cyl(0.055, 0.055, 0.05, bas({ color: 0xd92020 }), 0, 0.33, 0));
  return g;
}
const oilBottle = makeOilBottle(); scene.add(oilBottle);
const oilBottle2 = makeOilBottle(); scene.add(oilBottle2);
const envelope = box(0.26, 0.18, 0.015, bas({ color: 0xf5eeda })); scene.add(envelope);
const parcha = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.28), bas({ map: parchaTex })); scene.add(parcha);
const upiStand = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.33), bas({ map: upiStandTex })); scene.add(upiStand);
function makeGoat() {
  const g = grp(); const wm = bas({ color: 0xf5f5f5 }), bm = bas({ color: 0x8a5a2b }), dm = bas({ color: 0x2a2018 });
  const body = sph(0.28, wm, 0, 0.42, 0); body.scale.set(1.5, 1, 0.8); g.add(body);
  g.add(sph(0.12, bm, 0.18, 0.55, 0.1)); g.add(sph(0.09, bm, -0.28, 0.35, -0.08));
  const headG = grp(); headG.position.set(0.48, 0.62, 0);
  headG.add(sph(0.14, wm)); headG.add(box(0.12, 0.05, 0.06, wm, 0.12, -0.03, 0));
  headG.add(sph(0.03, dm, 0.06, 0.05, 0.12)); headG.add(sph(0.03, dm, 0.06, 0.05, -0.12));
  const horn = mesh(new THREE.ConeGeometry(0.03, 0.12, 8), bas({ color: 0xd9c9a8 }), 0, 0.14, 0.05);
  horn.rotation.z = -0.4; headG.add(horn);
  g.add(headG);
  [[0.18, 0.1], [0.18, -0.1], [-0.18, 0.1], [-0.18, -0.1]].forEach(([x, z]) => {
    g.add(cyl(0.035, 0.035, 0.42, wm, x, 0.21, z));
  });
  g.add(box(0.08, 0.22, 0.04, wm, -0.44, 0.5, 0));
  shadowify(g); return g;
}
const goat = makeGoat(); scene.add(goat);
function makeHen() {
  const g = grp(); const wm = bas({ color: 0xffffff });
  const body = sph(0.12, wm, 0, 0.16, 0); body.scale.set(1.2, 1, 0.9); g.add(body);
  g.add(sph(0.07, wm, 0.13, 0.28, 0));
  const beak = mesh(new THREE.ConeGeometry(0.025, 0.06, 8), bas({ color: 0xea580c }), 0.20, 0.27, 0);
  beak.rotation.z = -Math.PI / 2; g.add(beak);
  g.add(sph(0.03, bas({ color: 0xd92020 }), 0.13, 0.35, 0));
  g.add(cyl(0.015, 0.015, 0.10, bas({ color: 0xea580c }), -0.04, 0.05, 0.04));
  g.add(cyl(0.015, 0.015, 0.10, bas({ color: 0xea580c }), 0.04, 0.05, 0.04));
  shadowify(g); return g;
}
const hen = makeHen(); hen.scale.setScalar(1.5); scene.add(hen);
function makeBicycle() {
  const g = grp(); const fm = bas({ color: 0xdc2626 }), tm = bas({ color: 0x1a1a1a });
  const wheelGeo = new THREE.TorusGeometry(0.34, 0.03, 8, 24);
  const w1 = mesh(wheelGeo, tm, -0.55, 0.34, 0); const w2 = mesh(wheelGeo, tm, 0.55, 0.34, 0);
  g.add(w1, w2);
  const bar = (x1, y1, x2, y2) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    const b = cyl(0.025, 0.025, len, fm, (x1 + x2) / 2, (y1 + y2) / 2, 0);
    b.rotation.z = Math.atan2(dy, dx) + Math.PI / 2; return b;
  };
  g.add(bar(-0.55, 0.34, 0, 0.75), bar(0.55, 0.34, 0, 0.75), bar(0, 0.75, 0.05, 0.62));
  g.add(bar(-0.55, 0.34, 0.05, 0.62), bar(0.55, 0.34, 0.05, 0.62));
  g.add(box(0.22, 0.04, 0.06, dm2(), -0.08, 0.80, 0)); // seat
  function dm2() { return bas({ color: 0x2a2018 }); }
  g.add(box(0.30, 0.035, 0.05, fm, 0.42, 0.92, 0)); // handlebar
  g.add(box(0.16, 0.03, 0.05, bas({ color: 0x2a2018 }), 0.05, 0.62, 0)); // pedal crank
  shadowify(g); return g;
}
const bicycle = makeBicycle(); scene.add(bicycle);
function makeJar(color, labelTex) {
  const g = grp();
  g.add(cyl(0.13, 0.13, 0.30, bas({ color: 0xd9c9a8, transparent: true, opacity: 0.85 }), 0, 0.15, 0));
  g.add(cyl(0.14, 0.14, 0.05, bas({ color: 0xfacc15 }), 0, 0.32, 0));
  g.add(cyl(0.135, 0.135, 0.16, bas({ color }), 0, 0.14, 0));
  if (labelTex) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), bas({ map: labelTex }));
    l.position.set(0, 0.14, 0.135); g.add(l);
  }
  return g;
}

// ---------- SETS ----------
function skyPlane(tex) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), bas({ map: tex }));
  m.position.set(0, 10, -18); return m;
}
function ground(tex, w, d, x = 0, z = 0) {
  const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(Math.max(1, w / 6), Math.max(1, d / 6));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(0xffffff));
  m.material.map = t; m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z);
  m.receiveShadow = true; return m;
}
function makeTree(x, z, s = 1) {
  const g = grp(); g.position.set(x, 0, z); g.scale.setScalar(s);
  g.add(cyl(0.09, 0.13, 1.6, std(0x6b4423), 0, 0.8, 0));
  g.add(sph(0.75, std(0x2f7d32), 0, 2.1, 0));
  g.add(sph(0.5, std(0x3a9e4f), 0.5, 1.7, 0.2));
  g.add(sph(0.45, std(0x2f7d32), -0.5, 1.8, -0.1));
  shadowify(g); return g;
}
function makePole(x, z) {
  const g = grp(); g.position.set(x, 0, z);
  g.add(cyl(0.05, 0.06, 4.2, std(0x4a3a28), 0, 2.1, 0));
  g.add(box(0.9, 0.06, 0.06, std(0x4a3a28), 0, 3.9, 0));
  return g;
}
function shelfRow(w, y, z, colors) {
  const g = grp();
  g.add(box(w, 0.06, 0.5, std(0x8a5a2b), 0, y, z));
  colors.forEach((c, i) => {
    const bw = 0.34, bx = -w / 2 + 0.25 + i * (bw + 0.06);
    g.add(box(bw, 0.42, 0.3, std(c), bx, y + 0.24, z));
  });
  return g;
}

// 1. sunset road (shots 1, 25, 26)
const roadSet = grp();
roadSet.add(skyPlane(skyTex('#7b2d8b', '#e2622b', '#f7b733', '#fff3c4', 440, 700, 24, {
  stops: [[0, '#6a2a7a'], [0.45, '#b04a72'], [0.68, '#e2622b'], [1, '#f7b733']],
  cloudY0: 480, cloudY1: 980, cloudA: 0.38, // clouds + sun in the VISIBLE band (canvas y 458-1024)
})));
roadSet.add(ground(roadTex(), 7, 44, 0, -6));
roadSet.add(makePole(2.6, -6)); roadSet.add(makePole(2.6, -12)); roadSet.add(makePole(-2.6, -9));
roadSet.add(makeTree(-3.4, -5, 1.1)); roadSet.add(makeTree(3.6, -9, 1.3)); roadSet.add(makeTree(-3.8, -13, 1.0));
scene.add(roadSet);

// 2. board wall (shots 2, 22)
const boardSet = grp();
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), std(0xffffff));
  wall.material.map = plasterTex('#8a9aa8', '#5a6a78'); wall.position.set(0, 3.2, -3.2); boardSet.add(wall);
  const frame = box(3.4, 2.55, 0.08, std(0xf7c948), 0, 3.0, -3.0); boardSet.add(frame);
  const b1 = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.32), bas({ map: boardTex }));
  b1.position.set(0, 3.0, -2.95); boardSet.add(b1);
  const b57 = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.32), bas({ map: boardTex57 }));
  b57.position.set(0, 3.0, -2.95); b57.visible = false; boardSet.add(b57);
  const counter = box(3.6, 0.9, 0.7, std(0x8a5a2b), 0, 0.45, -2.4); boardSet.add(counter);
  const jarCols = [0xe2622b, 0x2b7de2, 0x3a9e4f, 0xe2a72b, 0x8e44ad];
  jarCols.forEach((c, i) => { const j = makeJar(c); j.position.set(-1.3 + i * 0.65, 0.9, -2.4); boardSet.add(j); });
  boardSet.userData = { b1, b57 };
}
scene.add(boardSet);

// 3. shop exterior (shots 3, 4)
const shopExtSet = grp();
{
  shopExtSet.add(ground(brickTex(), 12, 14, 0, 2));
  const shop = box(5.2, 3.6, 2.2, std(0xfacc15), 0, 1.8, -3.4); shopExtSet.add(shop);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), bas({ map: shopSignTex }));
  sign.position.set(0, 3.35, -2.28); shopExtSet.add(sign);
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.9), bas({ map: awningTex, side: THREE.DoubleSide }));
  awn.position.set(0, 2.35, -2.1); awn.rotation.x = -0.5; shopExtSet.add(awn);
  const shut = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), bas({ map: shutterTex }));
  shut.position.set(0, 1.1, -2.28); shopExtSet.add(shut);
  const atta = box(0.7, 0.5, 0.5, std(0xe8d9a8), -1.9, 0.25, -1.9); shopExtSet.add(atta);
  const attaL = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), bas({ map: attaTex }));
  attaL.position.set(-1.9, 0.28, -1.64); shopExtSet.add(attaL);
  shopExtSet.add(makeTree(3.4, -2.5, 0.9));
}
scene.add(shopExtSet);

// 4. shop interior (shots 5,6,7,8,12,13,15,19,21)
const shopIntSet = grp();
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), std(0xffffff));
  wall.material.map = plasterTex('#9aa8b5', '#5f7080'); wall.position.set(0, 3.0, -3.4); shopIntSet.add(wall);
  shopIntSet.add(ground(tileTex(), 12, 10, 0, 1));
  // shelves left + right with coloured boxes and jars
  const shL = shelfRow(2.6, 1.1, -3.0, [0xe2622b, 0x2b7de2, 0x3a9e4f, 0xe2a72b, 0x8e44ad, 0xdc2626]);
  shL.position.x = -2.6; shopIntSet.add(shL);
  const shL2 = shelfRow(2.6, 1.9, -3.0, [0x2b7de2, 0xe2a72b, 0xdc2626, 0x3a9e4f, 0xe2622b, 0x8e44ad]);
  shL2.position.x = -2.6; shopIntSet.add(shL2);
  const shR = shelfRow(2.6, 1.1, -3.0, [0x3a9e4f, 0xe2622b, 0x2b7de2, 0xe2a72b, 0xdc2626, 0x8e44ad]);
  shR.position.x = 2.6; shopIntSet.add(shR);
  const shR2 = shelfRow(2.6, 1.9, -3.0, [0xe2a72b, 0x3a9e4f, 0x8e44ad, 0xdc2626, 0x2b7de2, 0xe2622b]);
  shR2.position.x = 2.6; shopIntSet.add(shR2);
  const j1 = makeJar(0xe2622b, sarsonTex); j1.position.set(2.2, 0, -2.9); shopIntSet.add(j1);
  const j2 = makeJar(0x3a9e4f); j2.position.set(-3.6, 0, -2.9); shopIntSet.add(j2);
  // counter
  shopIntSet.add(box(4.4, 0.95, 0.9, std(0x7a4a22), 0, 0.48, -1.6));
  // MASALE sign above shelves
  const ms = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), bas({ map: masaleTex }));
  ms.position.set(2.6, 2.55, -3.3); shopIntSet.add(ms);
  // hanging calendar (swappable)
  const calMat = bas({ map: cal1Tex });
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.97), calMat);
  cal.position.set(0.55, 2.9, -3.3); shopIntSet.add(cal); // shifted left + smaller: full text inside frame (shot 12)
  // hanging lamp
  shopIntSet.add(cyl(0.015, 0.015, 0.9, bas({ color: 0x2a2018 }), -0.6, 4.0, -2.0));
  const bulb = sph(0.09, bas({ color: 0xffe9a8 }), -0.6, 3.5, -2.0); shopIntSet.add(bulb);
  const shade = mesh(new THREE.ConeGeometry(0.22, 0.18, 16, 1, true), bas({ color: 0x2f7d32, side: THREE.DoubleSide }), -0.6, 3.62, -2.0);
  shopIntSet.add(shade);
  // ceiling fan
  const fan = grp(); fan.position.set(0, 4.4, -1.0);
  fan.add(cyl(0.06, 0.06, 0.5, bas({ color: 0x4a4a4a }), 0, 0.2, 0));
  for (let i = 0; i < 3; i++) {
    const bl = box(1.1, 0.02, 0.12, bas({ color: 0x6b7280 }), 0, 0, 0);
    const holder = grp(); holder.rotation.y = (i / 3) * Math.PI * 2; holder.add(bl); bl.position.x = 0.6;
    fan.add(holder);
  }
  shopIntSet.add(fan);
  // ATTA boxes floor left
  shopIntSet.add(box(0.7, 0.5, 0.5, std(0xe8d9a8), -3.3, 0.25, -2.2));
  shopIntSet.add(box(0.7, 0.5, 0.5, std(0xe8d9a8), -3.3, 0.75, -2.2));
  const attaL = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), bas({ map: attaTex }));
  attaL.position.set(-3.3, 0.28, -1.94); shopIntSet.add(attaL);
  // UPI stand on counter
  const upi = upiStand.clone(); upi.position.set(1.3, 1.12, -1.35); upi.rotation.x = -0.15; shopIntSet.add(upi);
  shopIntSet.userData = { cal, calMat, upi };
}
scene.add(shopIntSet);

// 5. dusk street (shot 9)
const streetSet = grp();
{
  streetSet.add(skyPlane(skyTex('#3b2d5e', '#7b4a8b', '#e2803a', '#ffd9a0', 700, 260, 55)));
  streetSet.add(ground(roadTex(), 7, 30, 0, -4));
  const bBlue = box(4.5, 4.0, 2.0, std(0x2b5aa0), -3.4, 2.0, -5.5); streetSet.add(bBlue);
  const bYel = box(4.5, 3.4, 2.0, std(0xfacc15), 3.4, 1.7, -5.5); streetSet.add(bYel);
  const lit = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.6), bas({ color: 0xffe9a8 }));
  lit.position.set(3.4, 0.9, -4.48); streetSet.add(lit);
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.7), bas({ map: awningTex, side: THREE.DoubleSide }));
  awn.position.set(3.4, 1.95, -4.4); awn.rotation.x = -0.45; streetSet.add(awn);
  // street lights
  [-2.2, 2.2].forEach((x) => {
    streetSet.add(cyl(0.05, 0.06, 3.4, std(0x2a2018), x, 1.7, -3.5));
    streetSet.add(sph(0.12, bas({ color: 0xffe9a8 }), x, 3.45, -3.5));
  });
  streetSet.add(makeTree(-4.6, -4, 0.9));
}
scene.add(streetSet);

// 6. house exterior (shot 10)
const houseSet = grp();
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(13, 6), std(0xffffff));
  wall.material.map = plasterTex('#e8a0a8', '#b07078'); wall.position.set(0, 2.6, -3.4); houseSet.add(wall);
  houseSet.add(ground(tileTex(), 12, 10, 0, 1));
  // doorway (dark opening + frame)
  houseSet.add(box(1.5, 2.6, 0.15, std(0x4a2a18), -1.2, 1.3, -3.3));
  houseSet.add(box(1.1, 2.3, 0.1, bas({ color: 0x1a0f08 }), -1.2, 1.15, -3.28));
  // window
  houseSet.add(box(1.2, 1.2, 0.1, std(0x7a5a3a), 1.8, 2.2, -3.3));
  houseSet.add(box(0.9, 0.9, 0.12, bas({ color: 0x87ceeb }), 1.8, 2.2, -3.28));
  houseSet.add(box(0.06, 0.9, 0.13, std(0x7a5a3a), 1.8, 2.2, -3.27));
  // pots by the door
  houseSet.add(cyl(0.22, 0.16, 0.4, std(0xb0512b), -0.2, 0.2, -2.9));
  houseSet.add(sph(0.3, std(0x3a9e4f), -0.2, 0.55, -2.9));
}
scene.add(houseSet);

// 7. Dubai site (shot 11)
const dubaiSet = grp();
{
  dubaiSet.add(skyPlane(skyTex('#7fb8e8', '#cfe8f8', '#f7e0a8', '#fff3c4', 300, 220, 60)));
  const sand = ground(ctex(512, 512, (c, w, h) => {
    c.fillStyle = '#e0c48f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) { c.fillStyle = `rgba(120,90,40,${Math.random() * 0.2})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  }), 14, 14, 0, 0);
  dubaiSet.add(sand);
  const tower = box(3.2, 7.0, 2.4, std(0xffffff), -1.6, 3.5, -6.0);
  tower.material.map = glassTex; dubaiSet.add(tower);
  const tower2 = box(2.2, 5.0, 2.0, std(0xffffff), 2.2, 2.5, -7.0);
  tower2.material.map = glassTex; dubaiSet.add(tower2);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), bas({ map: dubaiSignTex }));
  sign.position.set(0, 3.1, -3.6); dubaiSet.add(sign);
  dubaiSet.add(cyl(0.04, 0.04, 2.6, bas({ color: 0x8a8a8a }), 1.4, 1.3, -1.2)); // pole in hand area
}
scene.add(dubaiSet);

// 8. doorway photo (shot 14)
const doorwaySet = grp();
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(13, 6), std(0xffffff));
  wall.material.map = plasterTex('#f7d774', '#c9a83e'); wall.position.set(0, 2.6, -3.4); doorwaySet.add(wall);
  doorwaySet.add(ground(tileTex(), 12, 10, 0, 1));
  doorwaySet.add(box(1.6, 2.7, 0.15, std(0x8a5a2b), 1.4, 1.35, -3.3));
  const field = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), bas({ map: fieldTex() }));
  field.position.set(1.4, 1.2, -3.28); doorwaySet.add(field);
  doorwaySet.add(box(0.9, 0.9, 0.1, std(0x7a5a3a), -2.0, 2.2, -3.3));
  doorwaySet.add(box(0.7, 0.7, 0.12, bas({ color: 0x87ceeb }), -2.0, 2.2, -3.28));
}
scene.add(doorwaySet);

// 9. courtyard (shots 16, 17)
const courtSet = grp();
{
  // low green hedge band on the horizon (NOT a full backdrop — sky stays visible)
  const hedge = new THREE.Mesh(new THREE.PlaneGeometry(34, 1.6), bas({ map: fieldTex() }));
  hedge.position.set(0, 0.8, -11); courtSet.add(hedge);
  courtSet.add(skyPlane(skyTex('#a8d8f0', '#d8ecf7', '#f7e8b8', '#fff3c4', 300, 200, 55)));
  const gnd = ground(ctex(512, 512, (c, w, h) => {
    c.fillStyle = '#d9b96a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(120,90,30,${Math.random() * 0.15})`; c.fillRect(Math.random() * w, Math.random() * h, 4, 3); }
  }), 14, 12, 0, 1);
  courtSet.add(gnd);
  courtSet.add(makeTree(4.4, -6.5, 0.9));
  courtSet.add(makeTree(-4.4, -6.5, 0.9));
  courtSet.add(makeTree(-2.6, -4.5, 1.25)); // left-edge tree — fills the empty sky in shot 16
}
scene.add(courtSet);

// 10. Surat market (shot 18)
const suratSet = grp();
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), std(0xffffff));
  wall.material.map = plasterTex('#d9c9a8', '#a89878'); wall.position.set(0, 3.0, -3.4); suratSet.add(wall);
  suratSet.add(ground(tileTex(), 12, 10, 0, 1));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), bas({ map: suratSignTex }));
  sign.position.set(0, 3.4, -3.3); suratSet.add(sign);
  // shelves of coloured cloth bolts (horizontal cylinders)
  [-2.6, 2.6].forEach((sx) => {
    [1.2, 2.0].forEach((sy) => {
      suratSet.add(box(2.6, 0.06, 0.5, std(0x8a5a2b), sx, sy, -3.0));
      [0xe2622b, 0x2b7de2, 0x3a9e4f, 0xe2a72b, 0x8e44ad].forEach((c, i) => {
        const bolt = cyl(0.11, 0.11, 0.42, std(c), sx - 1.0 + i * 0.5, sy + 0.14, -3.0);
        bolt.rotation.z = Math.PI / 2; suratSet.add(bolt);
      });
    });
  });
}
scene.add(suratSet);

// 11. home interior (shot 20)
const homeIntSet = grp();
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(13, 6), std(0xffffff));
  wall.material.map = plasterTex('#a87a4a', '#7a5a30'); wall.position.set(0, 2.6, -3.4); homeIntSet.add(wall);
  homeIntSet.add(ground(tileTex(), 12, 10, 0, 1));
  homeIntSet.add(box(1.5, 2.6, 0.15, std(0x4a2a18), 2.6, 1.3, -3.3));
  homeIntSet.add(box(1.1, 2.3, 0.1, bas({ color: 0x2a1a08 }), 2.6, 1.15, -3.28));
  const star = mesh(new THREE.CircleGeometry(0.22, 12), bas({ color: 0xffe14d }), 0, 3.6, -3.3);
  homeIntSet.add(star);
  const bang = mesh(new THREE.PlaneGeometry(0.07, 0.2), bas({ color: 0x14100c }), 0, 3.6, -3.29);
  homeIntSet.add(bang);
}
scene.add(homeIntSet);

// 12. office (shot 24)
const officeSet = grp();
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), std(0xffffff));
  wall.material.map = plasterTex('#8a9ab5', '#5f7080'); wall.position.set(0, 3.0, -3.6); officeSet.add(wall);
  officeSet.add(ground(tileTex(), 12, 10, 0, 1));
  // window with buildings
  officeSet.add(box(2.2, 1.8, 0.1, std(0x5a6a7a), -2.6, 2.6, -3.5));
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), bas({ map: glassTex }));
  win.position.set(-2.6, 2.6, -3.44); officeSet.add(win);
  // desk + monitor + chair
  officeSet.add(box(2.4, 0.08, 1.0, std(0x8a6a40), 0.6, 0.75, -2.2));
  officeSet.add(box(0.08, 0.75, 0.9, std(0x6b4a28), -0.5, 0.38, -2.2));
  officeSet.add(box(0.08, 0.75, 0.9, std(0x6b4a28), 1.7, 0.38, -2.2));
  officeSet.add(box(0.9, 0.55, 0.05, bas({ color: 0x1e3a5f }), 0.6, 1.35, -2.6));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.45), bas({ color: 0x4a90d9 }));
  scr.position.set(0.6, 1.35, -2.57); officeSet.add(scr);
  officeSet.add(box(0.7, 0.9, 0.08, std(0x374151), 0.6, 0.45, -1.2)); // chair back
  officeSet.add(box(0.7, 0.1, 0.7, std(0x374151), 0.6, 0.05, -1.2)); // chair seat
  // desk calendar
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.55), bas({ map: officeCalTex }));
  cal.position.set(1.5, 1.05, -2.2); cal.rotation.x = -0.4; officeSet.add(cal);
  // marigold garland framing doorway (orange dots arc)
  const gar = grp(); gar.position.set(-3.6, 1.6, -3.4);
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    gar.add(sph(0.07, bas({ color: i % 2 ? 0xea580c : 0xfacc15 }), Math.cos(a) * 1.1, Math.sin(a) * 1.4, 0));
  }
  officeSet.add(gar);
}
scene.add(officeSet);

// ---------- extra props (shot-specific) ----------
const boxStack = grp(); // tall stack of yellow boxes, shot 6 (right side)
{
  const cols = [0xfacc15, 0xfacc15, 0xfacc15, 0xfacc15];
  const bands = [0xdc2626, 0x3a9e4f, 0x2b7de2, 0xdc2626];
  cols.forEach((c, i) => {
    boxStack.add(box(0.9, 0.55, 0.6, std(c), 0, 0.28 + i * 0.57, 0));
    boxStack.add(box(0.92, 0.10, 0.62, std(bands[i]), 0, 0.42 + i * 0.57, 0));
  });
  boxStack.add(box(0.9, 0.55, 0.6, std(0xfacc15), 0, 2.56, 0));
  shadowify(boxStack);
}
scene.add(boxStack);
const udharSign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.4), bas({ map: udharTex }));
scene.add(udharSign);
const walkStick = cyl(0.025, 0.025, 1.15, std(0x8a6a40), 0, 0, 0); scene.add(walkStick);
const longPole = cyl(0.03, 0.03, 2.8, bas({ color: 0x9aa0a6 }), 0, 0, 0); scene.add(longPole);
const ammaBag = makeBag(0xd9c9a8); ammaBag.scale.setScalar(0.7); scene.add(ammaBag);

// ---------- CAPTIONS (burned in, every shot) ----------
const capCanvas = document.createElement('canvas'); capCanvas.width = 1024; capCanvas.height = 200;
const capCtx = capCanvas.getContext('2d');
const capTex = new THREE.CanvasTexture(capCanvas); capTex.colorSpace = THREE.SRGBColorSpace;
const capMat = new THREE.MeshBasicMaterial({ map: capTex, transparent: true, depthTest: false });
const capPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.117), capMat);
capPlane.position.set(0, -0.45, -1.05); capPlane.renderOrder = 999;
camera.add(capPlane);
function drawCaption(text) {
  const c = capCtx, W2 = 1024, H2 = 200;
  c.clearRect(0, 0, W2, H2);
  let size = 54, lines = [];
  const words = text.split(' ');
  for (let attempt = 0; attempt < 4; attempt++) {
    c.font = `bold ${size}px ${DEV}`;
    lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (c.measureText(t).width > 940 && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    if (lines.length <= 2) break;
    size -= 6;
  }
  if (lines.length > 2) { // hard truncate to 2 lines
    lines = [lines[0], lines.slice(1).join(' ')];
    while (c.measureText(lines[1]).width > 940 && lines[1].length > 4) lines[1] = lines[1].slice(0, -2);
  }
  const boxH = lines.length * (size + 12) + 28;
  const boxY = (H2 - boxH) / 2;
  c.fillStyle = 'rgba(0,0,0,0.88)';
  rr(c, 8, boxY, W2 - 16, boxH, 18); c.fill();
  c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `bold ${size}px ${DEV}`;
  lines.forEach((ln, i) => c.fillText(ln, W2 / 2, boxY + 14 + (size + 12) * i + size / 2));
  capTex.needsUpdate = true;
}

// ---------- SHOT TABLE (original seconds; scaled by SCALE) ----------
const SHOTS = [
  { s: 0, e: 1, cap: 'इस लड़के की गांव वाली किराना दुकान के' },
  { s: 1, e: 3, cap: 'आधे ग्राहक गांव में रहते ही नहीं।' },
  { s: 3, e: 5, cap: 'कोई दिल्ली में है, कोई सूरत में,' },
  { s: 5, e: 6, cap: 'कोई दुबई में।' },
  { s: 6, e: 8, cap: 'फिर भी हर महीने की पहली तारीख को' },
  { s: 8, e: 11, cap: 'इसकी दुकान से सबसे बड़े ऑर्डर्स उन्हीं के आते हैं।' },
  { s: 11, e: 14, cap: 'गांव की बाकी दुकानों जैसा ही था इसका भी हाल।' },
  { s: 14, e: 15, cap: 'उधार की कॉपी, धीमी बिक्री और शाम को खाली गल्ला।' },
  { s: 15, e: 18, cap: 'फिर इसने एक चीज नोटिस की।' },
  { s: 18, e: 20, cap: 'गांव के आधे घरों में अब सिर्फ बुजुर्ग मां-बाप बचे हैं।' },
  { s: 20, e: 22, cap: 'बेटे शहर में कमा रहे हैं। पैसे भेजते हैं पर' },
  { s: 22, e: 24, cap: 'मां को घुटनों के दर्द में भी खुद बाजार जाना पड़ता है।' },
  { s: 24, e: 30, cap: 'तो इसने बेटों को फोन किया। भैया, आप हर महीने यूपीआई से पैसे भेजिए।' },
  { s: 30, e: 34, cap: 'अम्मा का पूरा राशन, उनकी पसंद का मैं घर पहुंचाऊंगा।' },
  { s: 34, e: 36, cap: 'पर शुरुआत में गड़बड़ हुई।' },
  { s: 36, e: 39, cap: 'एक घर में इसने बड़ी कंपनी का महंगा तेल पहुंचा दिया।' },
  { s: 39, e: 41, cap: 'अम्मा नाराज — 20 साल से यही वाला तेल खाते हैं।' },
  { s: 41, e: 44, cap: 'बेटे का फोन आया और आर्डर रुक गया।' },
  { s: 44, e: 47, cap: 'उस दिन से नियम बदला। हर घर का एक छोटा सा पर्चा।' },
  { s: 47, e: 50, cap: 'अम्मा का तेल, बाबूजी की बीड़ी नहीं, दवा वाला बिस्किट।' },
  { s: 50, e: 52, cap: 'राशन बेटे की पसंद से नहीं, मां की आदत से।' },
  { s: 52, e: 55, cap: "अब देखो 60 परिवार। हर महीने पक्का पूरा राशन।" },
  { s: 55, e: 59, cap: "अब कई बेटे राशन से पहले यही पूछते हैं, 'अम्मा ठीक है ना?'" },
  { s: 59, e: 64, cap: '2 साल पहले यह लड़का खुद शहर में नौकरी करता था।' },
  { s: 64, e: 69, cap: 'और इसकी अपनी मां गांव में अकेली राशन के लिए 2 कि.मी. पैदल जाती थी।' },
  { s: 69, e: 70, cap: '2 कि.मी. पैदल...' },
];
const ALL_SETS = [roadSet, boardSet, shopExtSet, shopIntSet, streetSet, houseSet, dubaiSet, doorwaySet, courtSet, suratSet, homeIntSet, officeSet];
const ALL_PEOPLE = [hero, amma, babuji, babujiCap, sonDubai, sonSurat, officeHero];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function hold(parent, obj, x, y, z, rx = 0, ry = 0, rz = 0) {
  parent.add(obj); obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); obj.visible = true;
}
function place(P, x, y, z, ry = 0) {
  P.root.visible = true; P.root.position.set(x, y, z); P.root.rotation.set(0, ry, 0);
}
function resetAll() {
  ALL_SETS.forEach((s) => { s.visible = false; });
  ALL_PEOPLE.forEach((P) => {
    P.root.visible = false;
    P.armL.rotation.set(0, 0, 0); P.armR.rotation.set(0, 0, 0);
    P.legL.rotation.set(0, 0, 0); P.legR.rotation.set(0, 0, 0);
    P.head.rotation.set(0, 0, 0);
    P.setFace({ eyes: 'open', mouth: 'neutral', brows: 'normal' });
  });
  hero.topM.color.set(0xf97316);
  hero.vestParts.forEach((v) => { v.visible = true; });
  amma.torso.material.color.set(0xf97316);
  if (amma.headCoverM) amma.headCoverM.color.set(0xf97316);
  [phoneUPI, phonePlain, oilBottle, oilBottle2, envelope, parcha, walkStick, longPole, ammaBag, boxStack, udharSign, goat, hen, bicycle].forEach((o) => {
    scene.add(o); o.visible = false; o.rotation.set(0, 0, 0);
  });
  bagL.visible = false; bagR.visible = false; // stay parented to hero's arms — never reparent
  upiStand.visible = false;
  boardSet.userData.b1.visible = true; boardSet.userData.b57.visible = false;
  shopIntSet.userData.calMat.map = cal1Tex; shopIntSet.userData.calMat.needsUpdate = true;
  shopIntSet.userData.upi.visible = true; // set-clone UPI stand (hidden in shot 6 only)
  sun.color.set(0xffe0b0); sun.intensity = 2.2; sun.position.set(-6, 12, 8);
  hemi.intensity = 0.9; fill.intensity = 0.6; lampPt.intensity = 0;
  scene.background = new THREE.Color(0x9ab8d8);
  scene.fog = null;
}
function sunsetLight() {
  sun.color.set(0xffb36b); sun.intensity = 1.7; hemi.intensity = 0.7;
  scene.background = new THREE.Color(0xe2803a);
}
function dayLight() {
  sun.color.set(0xfff2cc); sun.intensity = 2.2; hemi.intensity = 1.0;
  scene.background = new THREE.Color(0x9ab8d8);
}
function duskLight() {
  sun.color.set(0x8a6bbf); sun.intensity = 0.5; hemi.intensity = 0.55; fill.intensity = 0.4;
  scene.background = new THREE.Color(0x3b2d5e);
}

window.renderFrame = (f) => {
  resetAll();
  const t = f / FPS / SCALE;
  let idx = SHOTS.findIndex((s) => t >= s.s && t < s.e);
  if (idx < 0) idx = SHOTS.length - 1;
  const sh = SHOTS[idx];
  const p = Math.min(1, Math.max(0, (t - sh.s) / (sh.e - sh.s)));
  drawCaption(sh.cap);
  let cp, la;
  const i = idx + 1; // 1-based shot number
  if (i === 1) { // sunset road, hero front, goat right, bags in both hands
    roadSet.visible = true; sunsetLight();
    place(hero, 0, 0, 0, 0);
    hero.setFace({ eyes: 'closed', mouth: 'smile', blush: true });
    hero.armL.rotation.x = 0.25; hero.armR.rotation.x = 0.25;
    bagL.visible = true; bagR.visible = true;
    goat.visible = true; goat.position.set(0.75, 0, -0.1); goat.rotation.y = -0.5; // nose clear of right edge
    cp = V3(0, 1.7, 5.4); la = V3(0, 1.3, 0);
  } else if (i === 2) { // board close-up — FIX (layout): camera lowered + pulled back so the 5 jars sit ABOVE the caption bar (were half-hidden behind it)
    boardSet.visible = true; dayLight(); scene.background = new THREE.Color(0x8a9aa8);
    cp = V3(0, 2.3, 1.8); la = V3(0, 2.3, -3.1);
  } else if (i === 3) { // shop exterior high angle, hero from behind, goat bottom right
    shopExtSet.visible = true; dayLight();
    place(hero, 0, 0, -0.4, Math.PI);
    hero.armL.rotation.x = 0.25; hero.armR.rotation.x = 0.25;
    bagL.visible = true; bagR.visible = true;
    goat.visible = true; goat.position.set(1.9, 0, 0.9); goat.rotation.y = 0.6;
    cp = V3(0.6, 4.4, 4.6); la = V3(0, 1.2, -2.2);
  } else if (i === 4) { // hero from behind, low, shutter front
    shopExtSet.visible = true; dayLight();
    place(hero, 0, 0, 0.4, Math.PI);
    hero.armL.rotation.x = 0.15; hero.armR.rotation.x = 0.15;
    cp = V3(0, 1.0, 4.4); la = V3(0, 1.5, -2.5);
  } else if (i === 5) { // calendar close-up under lamp
    shopIntSet.visible = true; dayLight(); lampPt.intensity = 18; lampPt.position.set(-0.6, 3.4, -2.0);
    cp = V3(0.55, 2.9, 0.0); la = V3(0.55, 2.9, -3.3); // tracks the moved calendar
  } else if (i === 6) { // hero surprised in shop, small phone in left hand, box stack right
    shopIntSet.visible = true; dayLight();
    place(hero, -0.5, 0, -1.0, 0.35); // in FRONT of the counter — legs must not clip through its face
    hero.setFace({ eyes: 'open', mouth: 'open' });
    hold(hero.armL, phonePlain, 0, -0.48, 0.04, -0.4, 0, 0);
    hero.armL.rotation.x = -0.7;
    hero.armR.rotation.x = -0.3;
    boxStack.visible = true; boxStack.position.set(1.7, 0, -2.9); boxStack.scale.setScalar(0.7);
    shopIntSet.userData.upi.visible = false; // NO UPI stand in shot 6 (breakdown) — it was cut at the right edge
    cp = V3(0.1, 1.75, 2.8); la = V3(0.1, 1.5, -2.0);
  } else if (i === 7) { // sad hero, grey shirt, no vest
    shopIntSet.visible = true; dayLight();
    hero.topM.color.set(0x9ca3af);
    hero.vestParts.forEach((v) => { v.visible = false; });
    place(hero, 0, 0, -1.0, 0.1);
    hero.setFace({ eyes: 'half', mouth: 'flat', brows: 'sad' });
    hero.armL.rotation.x = 0.2; hero.armR.rotation.x = 0.2;
    cp = V3(0, 1.7, 2.8); la = V3(0, 1.4, -1.5);
  } else if (i === 8) { // behind counter, tired, hand on chin, calendar 14, UPI stand
    shopIntSet.visible = true; dayLight();
    hero.topM.color.set(0x9ca3af);
    hero.vestParts.forEach((v) => { v.visible = false; });
    shopIntSet.userData.calMat.map = cal14Tex; shopIntSet.userData.calMat.needsUpdate = true;
    place(hero, 0, 0, -2.1, 0);
    hero.setFace({ eyes: 'closed', mouth: 'flat', brows: 'sad' });
    hero.armR.rotation.x = -1.7; hero.armR.rotation.z = -0.4; // hand on chin
    hero.armL.rotation.x = -0.5;
    upiStand.visible = true; upiStand.position.set(1.3, 1.12, -1.35); upiStand.rotation.set(-0.15, 0, 0);
    cp = V3(0, 1.9, 0.9); la = V3(0, 1.5, -2.2);
  } else if (i === 9) { // bicycle at dusk, side profile
    streetSet.visible = true; duskLight();
    hero.topM.color.set(0xd1d5db);
    hero.vestParts.forEach((v) => { v.visible = false; });
    bicycle.visible = true; bicycle.position.set(-0.4, 0, -0.2);
    place(hero, -0.4, 0.05, -0.2, Math.PI / 2); // side profile, facing +x
    hero.setFace({ eyes: 'half', mouth: 'worried', brows: 'sad' });
    hero.armL.rotation.x = -1.1; hero.armR.rotation.x = -1.1; // hands to handlebar
    hero.legL.rotation.x = 0.5; hero.legR.rotation.x = -0.5;
    cp = V3(0, 1.6, 4.8); la = V3(-0.2, 1.2, -0.5);
  } else if (i === 10) { // elderly parents two-shot
    houseSet.visible = true; dayLight();
    place(babuji, -0.75, 0, -1.0, 0.25);
    babuji.setFace({ eyes: 'half', mouth: 'worried', brows: 'sad' });
    place(amma, 0.75, 0, -1.0, -0.25);
    amma.torso.material.color.set(0xf97316);
    amma.setFace({ eyes: 'open', mouth: 'worried', brows: 'sad' });
    cp = V3(0, 1.7, 3.2); la = V3(0, 1.4, -1.2);
  } else if (i === 11) { // Dubai construction son
    dubaiSet.visible = true; dayLight();
    place(sonDubai, 0, 0, -0.6, 0);
    sonDubai.setFace({ eyes: 'open', mouth: 'neutral' });
    hold(sonDubai.armR, longPole, 0, -0.9, 0.05, 0, 0, 0);
    sonDubai.armR.rotation.x = -0.2;
    sonDubai.armL.rotation.x = -0.4;
    cp = V3(0, 1.8, 3.4); la = V3(0, 1.5, -0.8);
  } else if (i === 12) { // hero ECU + UPI phone success screen
    shopIntSet.visible = true; dayLight();
    place(hero, 0, 0, -1.0, 0);
    hero.setFace({ eyes: 'open', mouth: 'smile', blush: true });
    hold(hero.armR, phoneUPI, 0, -0.52, 0.02, 1.5, 0, -0.1); // counter-rotate so the UPI screen faces the camera
    hero.armR.rotation.x = -1.9; hero.armR.rotation.z = 0.35;
    hero.armL.rotation.x = 0.2;
    cp = V3(0.15, 1.8, 1.3); la = V3(0, 1.65, -1.2);
  } else if (i === 13) { // hero phone to ear + envelope, calendar 1
    shopIntSet.visible = true; dayLight();
    place(hero, 0, 0, -1.2, 0);
    hero.setFace({ eyes: 'closed', mouth: 'smile' });
    hold(hero.armR, phonePlain, 0, -0.5, 0.04, -0.3, 0, 0.3);
    hero.armR.rotation.x = -1.9; hero.armR.rotation.z = 0.5; // phone to ear
    hold(hero.armL, envelope, 0, -0.5, 0.05, -0.4, 0, 0);
    hero.armL.rotation.x = -0.6;
    cp = V3(0, 1.8, 1.7); la = V3(0, 1.6, -1.4);
  } else if (i === 14) { // Amma at doorway, hero arm+phone foreground photographing
    doorwaySet.visible = true; dayLight();
    place(amma, 1.2, 0, -2.2, -0.15);
    amma.torso.material.color.set(0xec4899); // pink sari
    amma.headCoverM.color.set(0xec4899);
    amma.setFace({ eyes: 'closed', mouth: 'smile', blush: true });
    hold(amma.armR, ammaBag, 0, -0.5, 0.03);
    amma.armR.rotation.x = 0.2;
    place(hero, -1.7, 0, 1.0, 0.9);
    hold(hero.armL, phonePlain, 0, -0.5, 0.04, -0.9, 0, 0);
    hero.armL.rotation.x = -1.2; hero.armL.rotation.z = 0.4; // phone raised to photograph
    cp = V3(-0.2, 1.7, 2.4); la = V3(0.7, 1.4, -2.2);
  } else if (i === 15) { // hero ECU, starburst, oil bottle in hand bottom right
    shopIntSet.visible = true; dayLight();
    place(hero, 0, 0, -0.8, 0);
    hero.setFace({ eyes: 'open', mouth: 'open', star: true });
    hold(hero.armL, oilBottle, 0, -0.55, 0.06);
    hero.armL.rotation.x = 0.5; hero.armL.rotation.z = -0.3;
    cp = V3(0, 1.72, 0.55); la = V3(0, 1.68, -1.0);
  } else if (i === 16) { // courtyard, hero holds oil bottle up, smug, hen
    courtSet.visible = true; dayLight();
    place(hero, 0, 0, 0, 0);
    hero.setFace({ eyes: 'half', mouth: 'flat' });
    hold(hero.armR, oilBottle, 0, -0.55, 0.06, 1.4, 0, -0.5); // counter-rotate: bottle stays UPRIGHT while arm is raised
    hero.armR.rotation.x = -1.4; hero.armR.rotation.z = 0.5; // bottle held up OUT to the side, clear of the face
    hero.armL.rotation.x = 0.2;
    hen.visible = true; hen.position.set(0.6, 0, 1.0); hen.rotation.y = -0.8;
    cp = V3(0, 1.55, 4.4); la = V3(0, 0.35, -0.5); // tilted down: sky ~25%, not ~40%
  } else if (i === 17) { // SAME courtyard, NO close-up — hero head bowed, bottle lowered
    courtSet.visible = true; dayLight();
    place(hero, 0, 0, 0, 0.1);
    hero.setFace({ eyes: 'half', mouth: 'worried', brows: 'sad' });
    hero.head.rotation.x = 0.28; // bowed head
    hold(hero.armR, oilBottle, 0, -0.55, 0.06);
    hero.armR.rotation.x = 0.15; // bottle hanging low at side
    hero.armL.rotation.x = 0.15;
    hen.visible = true; hen.position.set(0.6, 0, 1.0); hen.rotation.y = -0.8;
    cp = V3(0.3, 2.0, 5.0); la = V3(0, 1.2, -0.5);
  } else if (i === 18) { // Surat son angry on phone
    suratSet.visible = true; dayLight();
    place(sonSurat, 0, 0, -0.8, 0);
    sonSurat.setFace({ eyes: 'open', mouth: 'flat', brows: 'angry', anger: true });
    hold(sonSurat.armR, phonePlain, 0, -0.5, 0.04, -0.3, 0, 0.3);
    sonSurat.armR.rotation.x = -1.9; sonSurat.armR.rotation.z = 0.5;
    cp = V3(0, 1.8, 2.1); la = V3(0, 1.6, -1.0);
  } else if (i === 19) { // grumpy hero behind counter under lamp, UPI stand
    shopIntSet.visible = true; dayLight(); lampPt.intensity = 22; lampPt.position.set(-0.6, 3.4, -2.0);
    place(hero, 0, 0, -2.1, 0);
    hero.setFace({ eyes: 'half', mouth: 'flat', brows: 'angry' });
    hero.armL.rotation.x = -0.9; hero.armR.rotation.x = -0.9; // arms on counter
    upiStand.visible = true; upiStand.position.set(1.3, 1.12, -1.35); upiStand.rotation.set(-0.15, 0, 0);
    cp = V3(0, 1.9, 0.9); la = V3(0, 1.5, -2.2);
  } else if (i === 20) { // Babuji (cap) + Amma (purple) with parcha
    homeIntSet.visible = true; dayLight();
    place(babujiCap, -0.75, 0, -1.0, 0.25);
    babujiCap.setFace({ eyes: 'half', mouth: 'worried', brows: 'sad' });
    place(amma, 0.75, 0, -1.0, -0.25);
    amma.torso.material.color.set(0x8e44ad); // purple sari
    amma.headCoverM.color.set(0x8e44ad);
    amma.setFace({ eyes: 'half', mouth: 'flat', brows: 'angry' });
    hold(amma.armR, parcha, 0, -0.5, 0.06, -0.5, 0, 0);
    amma.armR.rotation.x = -0.7;
    cp = V3(0, 1.7, 3.2); la = V3(0, 1.4, -1.2);
  } else if (i === 21) { // grumpy hero, oil on counter, UPI left, red sign half-visible
    shopIntSet.visible = true; dayLight();
    place(hero, 0, 0, -2.1, 0);
    hero.setFace({ eyes: 'half', mouth: 'flat', brows: 'angry' });
    hero.armL.rotation.x = -0.9; hero.armR.rotation.x = -0.9;
    oilBottle2.visible = true; oilBottle2.position.set(1.5, 1.17, -1.6);
    upiStand.visible = true; upiStand.position.set(-1.3, 1.12, -1.35); upiStand.rotation.set(-0.15, 0, 0);
    udharSign.visible = true; udharSign.position.set(2.0, 0.75, -3.25); udharSign.rotation.z = -0.06;
    cp = V3(0, 1.85, 1.0); la = V3(0, 1.5, -2.2);
  } else if (i === 22) { // board again + "57 परिवार" — FIX (layout): hero moved back (0.55,0,0.2 -> 0.62,0,-1.3) so the whole head fits with margin; camera raised to y=2.5 so the hair clears the "57 परिवार" label
    boardSet.visible = true; dayLight(); scene.background = new THREE.Color(0x8a9aa8);
    boardSet.userData.b1.visible = false; boardSet.userData.b57.visible = true;
    place(hero, 0.62, 0, -1.3, -0.7);
    hero.setFace({ eyes: 'closed', mouth: 'smile', blush: true });
    hero.head.rotation.y = 0.35; // looking at the board
    cp = V3(0.1, 2.5, 2.8); la = V3(0.1, 2.5, -3.1);
  } else if (i === 23) { // hero + Amma cheek-to-cheek
    doorwaySet.visible = true; dayLight();
    place(hero, -0.4, 0, -1.2, 0.25);
    hero.setFace({ eyes: 'closed', mouth: 'smile', blush: true });
    hero.head.rotation.y = 0.35;
    place(amma, 0.5, 0, -1.2, -0.3);
    amma.torso.material.color.set(0xec4899); // pink sari
    amma.headCoverM.color.set(0xec4899);
    amma.setFace({ eyes: 'closed', mouth: 'smile', blush: true });
    amma.head.rotation.y = -0.35;
    cp = V3(0.3, 1.75, 2.4); la = V3(0.15, 1.6, -1.3); // pulled back + right: both heads inside the frame with margin
  } else if (i === 24) { // office flashback, cold light
    officeSet.visible = true;
    sun.color.set(0xbfd4ff); sun.intensity = 1.3; hemi.intensity = 0.75;
    scene.background = new THREE.Color(0x8a9ab5);
    place(officeHero, 0.6, 0, -1.5, 0.15);
    officeHero.setFace({ eyes: 'half', mouth: 'flat', brows: 'sad' });
    officeHero.armL.rotation.x = 0.2; officeHero.armR.rotation.x = -0.4;
    cp = V3(0.6, 1.7, 1.9); la = V3(0.6, 1.3, -2.2);
  } else if (i === 25) { // Amma from behind walking away, sunset road
    roadSet.visible = true; sunsetLight();
    place(amma, 0, 0, -0.5, Math.PI); // back to camera
    amma.torso.material.color.set(0x0f766e); // teal sari
    amma.headCoverM.color.set(0x0f766e);
    amma.setFace({ eyes: 'open', mouth: 'neutral' });
    hold(amma.armR, walkStick, 0, -0.5, 0.03);
    amma.armR.rotation.x = 0.15;
    hold(amma.armL, ammaBag, 0, -0.5, 0.03);
    amma.armL.rotation.x = 0.2;
    amma.legL.rotation.x = 0.25; amma.legR.rotation.x = -0.25;
    cp = V3(0, 1.7, 3.8); la = V3(0, 1.4, -1.0);
  } else { // 26 — TILT UP to sky (only camera move)
    roadSet.visible = true; sunsetLight();
    place(amma, -1.3, 0, -2.5, Math.PI);
    amma.torso.material.color.set(0x0f766e);
    cp = V3(0, 1.6, 3.2);
    la = V3(0, 1.3 + p * 5.5, -1 - p * 5); // tilt up to sky as p goes 0→1
  }
  camera.position.copy(cp); camera.lookAt(la);
  camera.fov = 55; camera.updateProjectionMatrix();
  renderer.render(scene, camera);
};
window.ready = (async () => {
  try {
    await document.fonts.load('bold 64px "Noto Sans Devanagari"');
    await document.fonts.load('bold 54px "Noto Sans Devanagari"');
    await document.fonts.ready;
  } catch (e) { console.log('font load: ' + e.message); }
})();
