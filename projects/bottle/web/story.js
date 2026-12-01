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

// ---------- HERO ("tum", teal shirt) — BEAT TRACKS (FIX 1 Dec: slow video) ----------
// Har shot = 2-4 beats, beat har ~0.9 s. Beat: [u, x, z, R, L, expr, lift, tilt]
// x/z/lift/tilt beats ke beech SMOOTH interpolate hote hain (har frame badlav);
// R/L/expr beat par switch hote hain. lift sirf 'reach' arm ko uthata hai.
// step (legs) chalne ki doori se aata hai — beat par dono paanv zameen par (integer).
// 'up' pose ki jagah 'reach'+lift use karo (up me lift kaam nahi karta).
export const HERO = {
  // L1 hook — walk-in, bottle upar (reach+lift). Bottle board ke left me rahe: end x -0.30.
  s01a: { s: 1.0, beats: [[0.00, -1.05, 0.55, 'reach', 'hang', 'smile', 0.0, 0], [0.33, -0.68, 0.50, 'reach', 'hang', 'smile', 0.33, -3], [0.66, -0.46, 0.50, 'reach', 'hang', 'grin', 0.66, -5], [1.00, -0.30, 0.50, 'reach', 'hang', 'grin', 1.0, 0]] },
  // L2 bottle haath me, close — aage badho, bottle upar.
  s02a: { s: 1.3, beats: [[0.00, -0.25, 0.55, 'reach', 'hang', 'smile', 0.2, 0], [0.50, 0.00, 0.45, 'reach', 'hang', 'grin', 0.6, -4], [1.00, 0.15, 0.40, 'reach', 'hang', 'grin', 0.8, 2]] },
  // L3 dukaan — counter ki taraf chalo, ₹20 cash badhao.
  s03a: { s: 1.0, beats: [[0.00, 0.55, 0.65, 'reach', 'hang', 'smile', 0.0, 0], [0.50, 0.30, 0.30, 'reach', 'hang', 'smile', 0.6, -3], [1.00, 0.25, 0.15, 'reach', 'hang', 'grin', 1.0, -5]] },
  // L4 station — stall ki taraf, ₹50 do.
  s04a: { s: 1.0, beats: [[0.00, 33.55, 0.75, 'reach', 'hang', 'smile', 0.0, 0], [0.50, 33.80, 0.40, 'reach', 'hang', 'smile', 0.6, -3], [1.00, 33.85, 0.15, 'reach', 'hang', 'grin', 1.0, -5]] },
  // L5 airport — ₹200 do.
  s05a: { s: 1.0, beats: [[0.00, -32.30, 0.75, 'reach', 'hang', 'smile', 0.0, 0], [0.50, -32.05, 0.40, 'reach', 'hang', 'smile', 0.6, -3], [1.00, -32.00, 0.15, 'reach', 'hang', 'grin', 1.0, -5]] },
  // L6 hotel — ₹500, shock.
  s06a: { s: 1.0, beats: [[0.00, 63.70, 0.75, 'reach', 'hang', 'shock', 0.0, 0], [0.50, 64.00, 0.40, 'reach', 'hang', 'shock', 0.5, -3], [1.00, 64.05, 0.15, 'reach', 'hang', 'shock', 0.9, -6]] },
  // L7 judge close — dono haath (bottle + cash) upar, jhoolo.
  s07a: { s: 1.3, beats: [[0.00, 63.80, 0.55, 'reach', 'reach', 'shock', 0.3, -4], [0.50, 64.00, 0.40, 'reach', 'reach', 'shock', 0.7, 4], [1.00, 64.15, 0.35, 'reach', 'reach', 'grin', 1.0, -2]] },
  // L8 dukaan dobara — baayein se walk-in, ₹20 do.
  s08a: { s: 1.0, beats: [[0.00, -0.60, 0.60, 'reach', 'hang', 'smile', 0.0, 0], [0.33, -0.10, 0.45, 'reach', 'hang', 'smile', 0.4, -3], [0.67, 0.25, 0.25, 'reach', 'hang', 'smile', 0.8, -4], [1.00, 0.30, 0.15, 'reach', 'hang', 'grin', 1.0, -5]] },
  // L9 station jaldi — tez walk, nervous.
  s09a: { s: 1.0, beats: [[0.00, 33.30, 0.90, 'reach', 'hang', 'nervous', 0.0, 3], [0.50, 33.70, 0.50, 'reach', 'hang', 'nervous', 0.6, -3], [1.00, 33.85, 0.20, 'reach', 'hang', 'nervous', 1.0, -5]] },
  // L10 airport pyaas — chalo, cash do, relief.
  s10a: { s: 1.0, beats: [[0.00, -32.35, 0.80, 'reach', 'belly', 'nervous', 0.0, 4], [0.50, -32.10, 0.45, 'reach', 'belly', 'nervous', 0.6, -3], [1.00, -32.00, 0.15, 'reach', 'belly', 'relief', 1.0, -5]] },
  // L11 hotel aaram — dheere chalo, ₹500 do.
  s11a: { s: 1.0, beats: [[0.00, 63.60, 0.80, 'reach', 'hang', 'relief', 0.0, 2], [0.50, 63.90, 0.45, 'reach', 'hang', 'relief', 0.5, -3], [1.00, 64.20, 0.15, 'reach', 'hang', 'relief', 0.9, -5]] },
  // L12a ladder wide — seedhi ke saath chalo, baayein ishara.
  s12a: { s: 1.0, beats: [[0.00, -1.05, 0.60, 'hang', 'point', 'grin', 0, 3], [0.50, -0.40, 0.50, 'hang', 'point', 'grin', 0, -3], [1.00, 0.25, 0.45, 'hang', 'point', 'grin', 0, 2]] },
  // L12b ladder close ₹500 — paas jao, upar ishara.
  s12b: { s: 1.3, beats: [[0.00, -0.10, 0.60, 'hang', 'point', 'grin', 0, 3], [0.50, 0.10, 0.50, 'hang', 'point', 'grin', 0, -3], [1.00, 0.25, 0.45, 'hang', 'point', 'grin', 0, 2]] },
  // L13 dukaan ki taraf ishara, stern, close.
  s13a: { s: 1.3, beats: [[0.00, -0.30, 0.60, 'point', 'hang', 'stern', 0, 4], [0.50, 0.00, 0.50, 'point', 'hang', 'stern', 0, -4], [1.00, 0.15, 0.45, 'point', 'hang', 'stern', 0, 0]] },
  // L14a mandir wide — shrine ki taraf lamba walk.
  s14a: { s: 1.0, beats: [[0.00, -64.60, 2.00, 'hang', 'hang', 'smile', 0, 0], [0.50, -64.30, 1.20, 'hang', 'hang', 'smile', 0, -3], [1.00, -64.00, 0.50, 'hang', 'hang', 'grin', 0, 3]] },
  // L14b mandir closer — shrine ki taraf ishara, aage badho.
  s14b: { s: 1.0, beats: [[0.00, -64.30, 0.70, 'point', 'hang', 'grin', 0, 3], [0.50, -64.10, 0.55, 'point', 'hang', 'grin', 0, -3], [1.00, -63.95, 0.45, 'point', 'hang', 'grin', 0, 0]] },
  // L15 pyaau — tap ki taraf badho, paani lo.
  s15a: { s: 1.0, beats: [[0.00, -62.50, 0.35, 'reach', 'hang', 'smile', 0.0, 3], [0.50, -62.30, 0.10, 'reach', 'hang', 'smile', 0.5, -4], [1.00, -62.10, -0.10, 'reach', 'hang', 'relief', 0.9, -6]] },
  // L16a do bottle — muft wali upar uthao.
  s16a: { s: 1.0, beats: [[0.00, -63.30, 0.60, 'reach', 'hang', 'grin', 0.3, 3], [0.50, -63.10, 0.50, 'reach', 'hang', 'grin', 0.7, -3], [1.00, -62.90, 0.45, 'reach', 'hang', 'grin', 1.0, 0]] },
  // L16b ₹0 close — board ki taraf ishara.
  s16b: { s: 1.3, beats: [[0.00, -62.45, 0.35, 'point', 'hang', 'smile', 0, 3], [0.50, -62.25, 0.20, 'point', 'hang', 'smile', 0, -3], [1.00, -62.10, 0.10, 'point', 'hang', 'grin', 0, 0]] },
  // L17 peena + relief, close — bottle upar, aaram.
  s17a: { s: 1.3, beats: [[0.00, -63.30, 0.60, 'reach', 'hang', 'relief', 0.4, 4], [0.33, -63.10, 0.50, 'reach', 'hang', 'relief', 0.8, -4], [0.67, -62.95, 0.45, 'reach', 'hang', 'relief', 1.0, 3], [1.00, -62.85, 0.40, 'reach', 'hang', 'relief', 0.9, 0]] },
  // L18 hotel ki taraf ishara.
  s18a: { s: 1.0, beats: [[0.00, 63.60, 0.60, 'hang', 'point', 'grin', 0, 3], [0.50, 64.00, 0.40, 'hang', 'point', 'grin', 0, -3], [1.00, 64.30, 0.30, 'hang', 'point', 'grin', 0, 0]] },
  // L19a judge wide — camera ki taraf badho, ishara.
  s19a: { s: 1.0, beats: [[0.00, -0.50, 0.60, 'hang', 'point', 'grin', 0, 3], [1.00, 0.10, 0.45, 'hang', 'point', 'grin', 0, -3]] },
  // L19b judge close — camera ki taraf ishara.
  s19b: { s: 1.3, beats: [[0.00, -0.25, 0.60, 'point', 'hang', 'smile', 0, 4], [1.00, 0.15, 0.45, 'point', 'hang', 'grin', 0, -2]] },
  // L20 khud check — seedhi ke saath chalo, ishara.
  s20a: { s: 1.0, beats: [[0.00, -1.00, 0.60, 'hang', 'point', 'smile', 0, 8], [0.33, -0.55, 0.50, 'hang', 'point', 'smile', 0, 6], [0.66, -0.10, 0.45, 'hang', 'point', 'grin', 0, -6], [1.00, 0.10, 0.45, 'hang', 'point', 'grin', 0, 0]] },
  // L21 bottle haath me, close — muskurate hue aage badho.
  s21a: { s: 1.3, beats: [[0.00, -0.25, 0.60, 'reach', 'hang', 'smile', 0.3, 3], [0.50, 0.00, 0.50, 'reach', 'hang', 'smile', 0.7, -3], [1.00, 0.15, 0.45, 'reach', 'hang', 'grin', 0.9, 0]] },
  // L22 loop — L1 jaisa frame, bottle upar. Aakhri segment me bada tilt swing (antim 0.47s window bhi hile).
  s22a: { s: 1.0, beats: [[0.00, -0.95, 0.55, 'reach', 'hang', 'grin', 0.4, -3], [0.33, -0.70, 0.50, 'reach', 'hang', 'grin', 0.7, -5], [0.66, -0.45, 0.50, 'reach', 'hang', 'grin', 0.9, -5], [1.00, -0.30, 0.50, 'reach', 'hang', 'grin', 1.0, 4]] },
};

// ---------- CAST (hero ke alawa) — BEAT TRACKS (same format as HERO) ----------
// Cast stands 1.2 m to the hero's LEFT of the counter centre — never directly
// behind the hero (else only their cap peeks over his head).
// Payment shots me cast bhi haath badhata hai (reach + lift) — lena-dena dikhe.
export const CAST = {
  s03a: [
    { who: 'shopkeeper', s: 1.0, beats: [[0.00, -0.60, -1.90, 'hang', 'hang', 'smile', 0, 0], [0.50, -0.55, -1.85, 'reach', 'hang', 'smile', 0.4, -3], [1.00, -0.50, -1.80, 'reach', 'hang', 'grin', 0.8, -5]] },
  ],
  s04a: [
    { who: 'stallman', s: 1.0, beats: [[0.00, 34.40, -1.90, 'hang', 'hang', 'smile', 0, 0], [0.50, 34.35, -1.85, 'reach', 'hang', 'smile', 0.4, -3], [1.00, 34.30, -1.80, 'reach', 'hang', 'grin', 0.8, -5]] },
  ],
  s05a: [
    { who: 'airport', s: 1.0, beats: [[0.00, -33.20, -1.90, 'hang', 'hang', 'smile', 0, 0], [0.50, -33.15, -1.85, 'reach', 'hang', 'smile', 0.4, -3], [1.00, -33.10, -1.80, 'reach', 'hang', 'grin', 0.8, -5]] },
  ],
  s06a: [
    { who: 'receptionist', s: 1.0, beats: [[0.00, 62.80, -1.90, 'hang', 'hang', 'smile', 0, 0], [0.50, 62.85, -1.85, 'reach', 'hang', 'smile', 0.4, -3], [1.00, 62.90, -1.80, 'reach', 'hang', 'grin', 0.8, -5]] },
  ],
  s08a: [
    { who: 'shopkeeper', s: 1.0, beats: [[0.00, -0.60, -1.90, 'hang', 'hang', 'smile', 0, 0], [0.50, -0.55, -1.85, 'reach', 'hang', 'smile', 0.4, -3], [1.00, -0.50, -1.80, 'reach', 'hang', 'grin', 0.8, -5]] },
  ],
  s09a: [
    { who: 'stallman', s: 1.0, beats: [[0.00, 34.40, -1.90, 'hang', 'hang', 'smile', 0, 0], [0.50, 34.35, -1.85, 'reach', 'hang', 'smile', 0.4, -3], [1.00, 34.30, -1.80, 'reach', 'hang', 'grin', 0.8, -5]] },
  ],
  s10a: [
    { who: 'airport', s: 1.0, beats: [[0.00, -33.20, -1.90, 'hang', 'hang', 'smile', 0, 0], [0.50, -33.15, -1.85, 'reach', 'hang', 'smile', 0.4, -3], [1.00, -33.10, -1.80, 'reach', 'hang', 'grin', 0.8, -5]] },
  ],
  s11a: [
    { who: 'receptionist', s: 1.0, beats: [[0.00, 62.80, -1.90, 'hang', 'hang', 'smile', 0, 0], [0.50, 62.85, -1.85, 'reach', 'hang', 'smile', 0.4, -3], [1.00, 62.90, -1.80, 'reach', 'hang', 'grin', 0.8, -5]] },
  ],
  s14a: [
    { who: 'priest', s: 1.0, beats: [[0.00, -64.80, -0.80, 'hang', 'hang', 'smile', 0, 0], [0.50, -64.75, -0.75, 'point', 'hang', 'smile', 0, -3], [1.00, -64.70, -0.70, 'point', 'hang', 'grin', 0, -5]] },
  ],
  s14b: [
    { who: 'priest', s: 1.0, beats: [[0.00, -64.80, -0.80, 'point', 'hang', 'smile', 0, 0], [0.50, -64.75, -0.75, 'point', 'hang', 'smile', 0, -3], [1.00, -64.70, -0.70, 'point', 'hang', 'grin', 0, -5]] },
  ],
  s15a: [
    { who: 'priest', s: 1.0, beats: [[0.00, -65.00, -0.50, 'hang', 'hang', 'smile', 0, 0], [0.50, -64.95, -0.45, 'hang', 'hang', 'smile', 0, -3], [1.00, -64.90, -0.40, 'hang', 'hang', 'grin', 0, -3]] },
  ],
  s16a: [
    { who: 'priest', s: 1.0, beats: [[0.00, -65.00, -0.50, 'hang', 'hang', 'smile', 0, 0], [1.00, -64.90, -0.40, 'hang', 'hang', 'smile', 0, -3]] },
  ],
  s17a: [
    { who: 'priest', s: 1.0, beats: [[0.00, -65.00, -0.50, 'hang', 'hang', 'smile', 0, 0], [1.00, -64.90, -0.40, 'hang', 'hang', 'smile', 0, -3]] },
  ],
  s18a: [
    { who: 'receptionist', s: 1.0, beats: [[0.00, 62.80, -1.90, 'hang', 'hang', 'smile', 0, 0], [1.00, 62.90, -1.80, 'reach', 'hang', 'grin', 0.6, -4]] },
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

// ---------- BEAT-TRACK INTERPRETER (FIX 1 Dec) ----------
// Beat: [u, x, z, R, L, expr, lift, tilt]. x/z/lift/tilt = LINEAR interp
// (har frame badlav — smootherstep beat-boundary par ruk jaata tha, wahi 3 fail
// steps ki wajah thi); R/L/expr = latest beat (switch at beat). step = walk phase:
// har segment me poore chakkar (legs beat par planted), chalne par hi badhta hai.
function trackState(beats, u) {
  const B = beats;
  let i = 0;
  while (i < B.length - 2 && u >= B[i + 1][0]) i++;
  const a = B[i], b = B[i + 1] || a;
  const span = (b[0] - a[0]) || 1;
  const t = clamp((u - a[0]) / span);
  const L = (k) => a[k] + (b[k] - a[k]) * t;
  let step = 0;
  for (let j = 0; j < i; j++) {
    const d = Math.hypot(B[j + 1][1] - B[j][1], B[j + 1][2] - B[j][2]);
    if (d > 0.05) step += Math.max(1, Math.round(d / 0.5));
  }
  const dSeg = Math.hypot(b[1] - a[1], b[2] - a[2]);
  if (dSeg > 0.05) step += Math.max(1, Math.round(dSeg / 0.5)) * t;
  let di = 0;
  for (let j = 0; j < B.length; j++) if (B[j][0] <= u + 1e-6) di = j;
  const d = B[di];
  return { x: L(1), z: L(2), R: d[3], L: d[4], expr: d[5], lift: L(6), tilt: L(7), step };
}
export const heroState = (id, u) => trackState(HERO[id].beats, u);
export const castState = (id, who, u) => {
  const c = (CAST[id] || []).find((e) => e.who === who);
  if (!c) return null;
  const st = trackState(c.beats, u);
  st.s = c.s ?? 1;
  return st;
};
