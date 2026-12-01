// "Bottle Wahi, Daam ₹20 Se ₹500!" — FULL story (L1–L22, 56.31 s, 26 shots, 1689f @30fps).
// PURANA TARIKA (Mirror kit) + Gullak craft: 1–2 shots/line, STATIC locked-off
// cameras (no drift/pan/zoom), first shot of each place = full wide of the complete
// place, then closer shots inside it. Shot boundaries from REAL Jovial voice word
// timings (audio/timing.json). Sets: DUKAAN (0, hara) + STATION (+32, grey-peela) +
// AIRPORT (-32, neela-safed) + HOTEL (+64, sunehra) + MANDIR (-64, kesariya-safed).
// Boards ONLY — NO captions, NO paper maths. Hero UNNAMED ("tum"), teal shirt.
// Env: morning (L1–3) → day (L4–5, L8–10, L12–13) → evening golden hour (L6–7, L11, L14–22).
// COORDS: HERO + CAST + CAMS are ALL in WORLD coords.
import { clamp } from './motion.js';

export const FPS = 30;

// ---------- LINES: [line, startSec, endSec, set, env] ----------
// From audio/timing.json (real Jovial voice timings, 22/22 lines, contiguous,
// first 0.0, last 56.31). Least-verified boundary: L9 = 18.48 (no silence gap,
// whisper word timestamp only) — see audio/timing_notes.json.
export const LINES = [
  [1, 0.00, 2.91, 'dukaan', 'morning'],
  [2, 2.91, 4.66, 'dukaan', 'morning'],
  [3, 4.66, 6.49, 'dukaan', 'morning'],
  [4, 6.49, 8.77, 'station', 'day'],
  [5, 8.77, 10.99, 'airport', 'day'],
  [6, 10.99, 13.24, 'hotel', 'evening'],
  [7, 13.24, 15.60, 'hotel', 'evening'],
  [8, 15.60, 18.48, 'dukaan', 'day'],
  [9, 18.48, 20.23, 'station', 'day'],
  [10, 20.23, 22.86, 'airport', 'day'],
  [11, 22.86, 25.25, 'hotel', 'evening'],
  [12, 25.25, 28.80, 'dukaan', 'day'],
  [13, 28.80, 31.20, 'dukaan', 'day'],
  [14, 31.20, 34.38, 'mandir', 'evening'],
  [15, 34.38, 36.64, 'mandir', 'evening'],
  [16, 36.64, 39.99, 'mandir', 'evening'],
  [17, 39.99, 43.32, 'mandir', 'evening'],
  [18, 43.32, 46.23, 'hotel', 'evening'],
  [19, 46.23, 48.45, 'dukaan', 'evening'],
  [20, 48.45, 51.14, 'dukaan', 'evening'],
  [21, 51.14, 53.81, 'dukaan', 'evening'],
  [22, 53.81, 56.31, 'dukaan', 'evening'],
];
// Shots per line: 1 per line, 2 on L12 (ladder wide+close), L14 (mandir wide+walk),
// L16 (2 bottles + ₹0 close), L19 (judge wide+close) = 26 shots.
const SHOTS_PER_LINE = { 12: 2, 14: 2, 16: 2, 19: 2 };

const SUF = ['a', 'b', 'c', 'd'];
export const TOTAL_FRAMES = 1689;
export const SHOTS = [];
for (let li = 0; li < LINES.length; li++) {
  const [ln, s0, s1, set, env] = LINES[li];
  const a = Math.round(s0 * FPS);
  const b = li + 1 < LINES.length ? Math.round(LINES[li + 1][1] * FPS) : TOTAL_FRAMES;
  const n = SHOTS_PER_LINE[ln] || 1;
  for (let i = 0; i < n; i++) {
    const sa = a + Math.round((b - a) * i / n), sb = a + Math.round((b - a) * (i + 1) / n);
    SHOTS.push([`s${String(ln).padStart(2, '0')}${SUF[i]}`, sa, sb, set, env, ln]);
  }
}
export const TOTAL = SHOTS[SHOTS.length - 1][2];
const SHOTMAP = {};
SHOTS.forEach(([id, a, b, set, env, ln]) => { SHOTMAP[id] = { id, a, b, set, env, line: ln, len: b - a }; });
export const shotAt = (f) => {
  for (const [id, a, b] of SHOTS) if (f >= a && f < b) { const s = SHOTMAP[id]; return { ...s, u: clamp((f - a) / s.len) }; }
  const s = SHOTMAP[SHOTS[SHOTS.length - 1][0]]; return { ...s, u: 1 };
};
// Frame spans the main.js dynamic props read directly.
export const SPANS = {};

// ---------- CAMERA PRESETS (world coords) — ALL STATIC ----------
// S(pos, look, fov): same pose twice → camFor returns a constant (locked-off).
const S = (pos, look, fov) => [pos, look, fov, 0, pos, look, fov, 0];

export const CAMS = {
  // L1 — hook: bottle up + "₹20 → ₹500" board, dukaan wide (hero BIG, board whole).
  s01a: S([0.5, 1.9, 6.6], [0.2, 1.25, -1.0], 52),
  // L2 — bottle in hand, close.
  s02a: S([0.35, 2.0, 4.6], [0, 1.6, 0.5], 46),
  // L3 — pays ₹20 at the counter, ₹20 board + shopkeeper.
  s03a: S([0.8, 1.9, 5.2], [0.8, 1.3, -1.2], 54),
  // L4 — station stall, ₹50 board + stallman.
  s04a: S([33.5, 1.9, 4.6], [33.8, 1.3, -1.2], 52),
  // L5 — airport counter, ₹200 board + staff.
  s05a: S([-31.5, 1.9, 4.6], [-32.5, 1.3, -1.2], 52),
  // L6 — hotel desk, ₹500 board + receptionist.
  s06a: S([64.5, 1.9, 4.8], [64, 1.3, -1.0], 52),
  // L7 — judge: bottle in one hand, cash in the other, close.
  s07a: S([64.35, 2.0, 4.4], [64, 1.6, 0.3], 46),
  // L8 — dukaan, pays ₹20.
  s08a: S([0.8, 1.9, 5.2], [0.8, 1.3, -1.2], 54),
  // L9 — station, hurrying with ₹50.
  s09a: S([33.5, 1.9, 5.0], [33.8, 1.3, -0.5], 52),
  // L10 — airport, thirsty with ₹200.
  s10a: S([-31.5, 1.9, 5.0], [-32.5, 1.3, -0.5], 52),
  // L11 — hotel, relaxed with ₹500.
  s11a: S([64.5, 1.9, 5.0], [64, 1.3, -0.5], 52),
  // L12 — ladder: 4 boards rising, wide (hero INSIDE the frame, pointing left).
  s12a: S([0.2, 1.8, 6.5], [-1.0, 1.15, -1.8], 56),
  // L12b — close on the ₹500 ladder board.
  s12b: S([-0.2, 1.9, 3.8], [-0.25, 1.7, -2.3], 48),
  // L13 — points at the shop (the place), close.
  s13a: S([0.35, 2.0, 4.6], [0, 1.6, 0.5], 46),
  // L14 — mandir wide: hero walks toward the shrine.
  s14a: S([-64.5, 2.2, 8.0], [-64, 1.3, -1.0], 52),
  // L14b — closer, hero points at the shrine.
  s14b: S([-63.8, 1.9, 5.0], [-64, 1.3, -1.2], 52),
  // L15 — pyaau: drinks free water, ₹0 board (pulled back — hero + board both whole).
  s15a: S([-60.6, 1.9, 4.2], [-61.9, 1.2, -0.8], 52),
  // L16 — two bottles side by side (muft vs ₹500).
  s16a: S([-63.5, 1.9, 5.2], [-63, 1.2, -0.5], 52),
  // L16b — close on the ₹0 board + free bottle.
  s16b: S([-61.2, 1.9, 3.8], [-61.7, 1.4, -1.2], 48),
  // L17 — drinks (thirsty), then relief, close.
  s17a: S([-63.0, 2.0, 4.6], [-63, 1.6, 0.5], 46),
  // L18 — points at the hotel (the place that sells), punchline.
  s18a: S([64.5, 1.9, 5.0], [64, 1.3, -0.5], 52),
  // L19 — points at the camera (at YOU).
  s19a: S([0.2, 1.8, 6.5], [-1.0, 1.15, -1.8], 56),
  // L19b — close, same question.
  s19b: S([0.35, 2.0, 4.6], [0, 1.6, 0.5], 46),
  // L20 — khud check karo: points at the 4-board ladder.
  s20a: S([0.2, 1.8, 6.5], [-1.0, 1.15, -1.8], 56),
  // L21 — bottle in hand, calm smile, close.
  s21a: S([0.35, 2.0, 4.6], [0, 1.6, 0.5], 46),
  // L22 — loop: same framing as s01a (bookend).
  s22a: S([0.5, 1.9, 6.6], [0.2, 1.25, -1.0], 52),
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO ("tum", teal shirt) per shot: pos (WORLD), scale, expr, arms ----------
// walk: [x1,z1] — shot ke u se (x,z) se (x1,z1) tak chalta hai.
// Hero HAR shot me kuch KARE — khada hokar bolna = fail.
export const HERO = {
  s01a: { x: 0, z: 0.5, s: 1.0, expr: 'grin', R: 'up', L: 'hang' },
  s02a: { x: 0, z: 0.5, s: 1.3, expr: 'smile', R: 'up', L: 'hang' },
  s03a: { x: 0.3, z: 0.5, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s04a: { x: 33.8, z: 0.3, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s05a: { x: -32, z: 0.3, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s06a: { x: 64, z: 0.3, s: 1.0, expr: 'shock', R: 'reach', L: 'hang' },
  s07a: { x: 64, z: 0.3, s: 1.3, expr: 'shock', R: 'reach', L: 'reach' },
  s08a: { x: 0.3, z: 0.5, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s09a: { x: 33.8, z: 0.8, s: 1.0, expr: 'nervous', R: 'reach', L: 'hang', walk: [33.8, 0.3] },
  s10a: { x: -32, z: 0.3, s: 1.0, expr: 'nervous', R: 'reach', L: 'belly' },
  s11a: { x: 64, z: 0.3, s: 1.0, expr: 'relief', R: 'reach', L: 'hang' },
  s12a: { x: -0.1, z: 0.5, s: 1.0, expr: 'grin', R: 'hang', L: 'point' },
  s12b: { x: 0.2, z: 0.5, s: 1.3, expr: 'grin', R: 'hang', L: 'point' },
  s13a: { x: 0, z: 0.5, s: 1.3, expr: 'stern', R: 'point', L: 'hang' },
  s14a: { x: -64, z: 2.0, s: 1.0, expr: 'smile', R: 'hang', L: 'hang', walk: [-64, 0.5] },
  s14b: { x: -64, z: 0.5, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
  s15a: { x: -62.2, z: 0.2, s: 1.0, expr: 'relief', R: 'reach', L: 'hang' },
  s16a: { x: -63, z: 0.5, s: 1.0, expr: 'grin', R: 'up', L: 'hang' },
  s16b: { x: -62.2, z: 0.2, s: 1.3, expr: 'smile', R: 'point', L: 'hang' },
  s17a: { x: -63, z: 0.5, s: 1.3, expr: 'relief', R: 'reach', L: 'hang' },
  s18a: { x: 64, z: 0.3, s: 1.0, expr: 'grin', R: 'hang', L: 'point' },
  s19a: { x: 0, z: 0.5, s: 1.0, expr: 'grin', R: 'hang', L: 'point' },
  s19b: { x: 0, z: 0.5, s: 1.3, expr: 'smile', R: 'point', L: 'hang' },
  s20a: { x: -0.1, z: 0.5, s: 1.0, expr: 'smile', R: 'hang', L: 'point' },
  s21a: { x: 0, z: 0.5, s: 1.3, expr: 'smile', R: 'up', L: 'hang' },
  s22a: { x: 0, z: 0.5, s: 1.0, expr: 'grin', R: 'up', L: 'hang' },
};

// ---------- CAST (hero ke alawa) — WORLD coords ----------
// Cast stands 1.2 m to the hero's LEFT of the counter centre — never directly
// behind the hero (else only their cap peeks over his head).
export const CAST = {
  s03a: [
    { who: 'shopkeeper', x: -0.6, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s04a: [
    { who: 'stallman', x: 34.4, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s05a: [
    { who: 'airport', x: -33.2, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s06a: [
    { who: 'receptionist', x: 62.8, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s08a: [
    { who: 'shopkeeper', x: -0.6, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s09a: [
    { who: 'stallman', x: 34.4, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s10a: [
    { who: 'airport', x: -33.2, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s11a: [
    { who: 'receptionist', x: 62.8, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s14a: [
    { who: 'priest', x: -64.8, z: -0.8, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  ],
  s14b: [
    { who: 'priest', x: -64.8, z: -0.8, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  ],
  s15a: [
    { who: 'priest', x: -65, z: -0.5, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  ],
  s16a: [
    { who: 'priest', x: -65, z: -0.5, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  ],
  s17a: [
    { who: 'priest', x: -65, z: -0.5, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  ],
  s18a: [
    { who: 'receptionist', x: 62.8, z: -1.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
};

// HAND PROPS: bottle / cashStack / cashSingle placed at the hero's hand in renderFrame.
export const HAND_PROPS = {
  s01a: [{ side: 'R', kind: 'bottle' }],
  s02a: [{ side: 'R', kind: 'bottle' }],
  s03a: [{ side: 'R', kind: 'cashSingle' }],
  s04a: [{ side: 'R', kind: 'cashSingle' }],
  s05a: [{ side: 'R', kind: 'cashSingle' }],
  s06a: [{ side: 'R', kind: 'cashStack' }],
  s07a: [{ side: 'R', kind: 'bottle' }, { side: 'L', kind: 'cashSingle' }],
  s08a: [{ side: 'R', kind: 'cashSingle' }],
  s09a: [{ side: 'R', kind: 'cashSingle' }],
  s10a: [{ side: 'R', kind: 'cashSingle' }],
  s11a: [{ side: 'R', kind: 'cashSingle' }],
  s16a: [{ side: 'R', kind: 'bottle' }],
  s17a: [{ side: 'R', kind: 'bottle' }],
  s21a: [{ side: 'R', kind: 'bottle' }],
  s22a: [{ side: 'R', kind: 'bottle' }],
};

// Boards visible only in their own shots (number kabhi pehle reveal na ho).
export const BOARD_SHOTS = {
  hook: ['s01a', 's22a'],
  price20: ['s03a', 's08a'],
  price50: ['s04a', 's09a'],
  price200: ['s05a', 's10a'],
  price500: ['s06a', 's11a'],
  price0: ['s15a', 's16b'],
};
// Per-shot props (main.js toggles).
export const PROP_SHOTS = {
  ladder: ['s12a', 's12b', 's19a', 's20a'],
  bottleCounter: ['s02a', 's03a', 's08a'],
  bottleStall: ['s04a', 's09a'],
  bottleAirport: ['s05a', 's10a'],
  bottleHotel: ['s06a', 's11a'],
  bottleBasin: ['s16a', 's16b'],
  cashDukaan: ['s03a', 's08a'],
  cashStation: ['s04a', 's09a'],
  cashAirport: ['s05a', 's10a'],
  cashHotel: ['s06a', 's11a'],
  waterStream: ['s15a', 's17a'],
};
