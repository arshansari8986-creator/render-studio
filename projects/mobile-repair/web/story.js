// "Mobile Repair" — FULL story (L1–L22, 69.72 s, 40 shots, 2092f @30fps).
// PURANA TARIKA (Mirror kit) + Gullak craft: shots 3–5s feel via 1–2 shots/line,
// mostly STATIC medium + slow push-in, moves rare + meaningful (L16 push-in,
// L22 aerial pull-back). Shot boundaries from REAL Jovial voice word timings
// (audio/lines.json). Sets: SHOP (origin 0,0,0) + STREET (+32,0,0) + BENCH (-32,0,0).
// Boards ONLY — NO captions. Hero UNNAMED ("is ladka"), blue shirt + apron.
// LIVING TALLY: 5-phone row (L10/L17) + 3 parts trays (L11–13) + cash stacks
// growing (L15/L17/L18) + calendar flip (L18) + 3 ON phones loop (L22).
// Env: morning (L1–4) → day (L5–14) → evening GOLDEN HOUR (L15–22).
// Close-up recipe (LAYOUT LOCK): s=2.0, camera ~4.4 in front at face height
// (~2.6), fov 40 — whole face with margin. Expression changes per shot.
// COORDS: HERO + CAST + CAMS are ALL in WORLD coords.
import { clamp } from './motion.js';

export const FPS = 30;

// ---------- LINES: [line, startSec, endSec, set, env] ----------
// From audio/lines.json (real Jovial voice timings, 69.72 s, 2092f).
export const LINES = [
  [1, 0.00, 3.54, 'shop', 'morning'],
  [2, 3.80, 7.14, 'street', 'morning'],
  [3, 7.14, 10.62, 'street', 'morning'],
  [4, 10.92, 14.52, 'shop', 'morning'],
  [5, 14.76, 16.30, 'street', 'day'],
  [6, 16.82, 20.44, 'bench', 'day'],
  [7, 21.40, 22.96, 'shop', 'day'],
  [8, 23.24, 26.68, 'bench', 'day'],
  [9, 27.00, 29.84, 'shop', 'day'],
  [10, 30.04, 33.04, 'street', 'day'],
  [11, 33.30, 35.94, 'bench', 'day'],
  [12, 36.34, 39.32, 'bench', 'day'],
  [13, 39.84, 42.06, 'bench', 'day'],
  [14, 42.06, 44.86, 'shop', 'day'],
  [15, 45.08, 47.98, 'shop', 'evening'],
  [16, 48.16, 50.28, 'shop', 'evening'],
  [17, 50.74, 53.58, 'shop', 'evening'],
  [18, 53.94, 57.92, 'shop', 'evening'],
  [19, 57.92, 60.96, 'shop', 'evening'],
  [20, 61.38, 63.84, 'shop', 'evening'],
  [21, 63.84, 66.20, 'shop', 'evening'],
  [22, 66.20, 69.58, 'shop', 'evening'],
];
// Shots per line (from audio/lines.json SHOTS_PER_LINE).
const SHOTS_PER_LINE = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 1, 6: 2, 7: 1, 8: 2, 9: 2, 10: 2, 11: 2, 12: 2, 13: 1, 14: 2, 15: 2, 16: 1, 17: 2, 18: 2, 19: 2, 20: 2, 21: 2, 22: 2 };

const SUF = ['a', 'b', 'c', 'd'];
export const TOTAL_FRAMES = 2092;
export const SHOTS = [];
for (let li = 0; li < LINES.length; li++) {
  const [ln, s0, s1, set, env] = LINES[li];
  const a = Math.round(s0 * FPS);
  const b = li + 1 < LINES.length ? Math.round(LINES[li + 1][1] * FPS) : TOTAL_FRAMES;
  const n = SHOTS_PER_LINE[ln];
  for (let i = 0; i < n; i++) {
    const sa = a + Math.round((b - a) * i / n), sb = a + Math.round((b - a) * (i + 1) / n);
    SHOTS.push([`s${String(ln).padStart(2, '0')}${SUF[i]}`, sa, sb, set, env, ln]);
  }
}
export const TOTAL = SHOTS[SHOTS.length - 1][2];
// Per-shot set overrides: s10b cuts to the counter (5 phones in a row) —
// that lives in the SHOP, not the street.
const SET_OVERRIDES = { s10b: 'shop' };
for (const s of SHOTS) if (SET_OVERRIDES[s[0]]) s[3] = SET_OVERRIDES[s[0]];
const SHOTMAP = {};
SHOTS.forEach(([id, a, b, set, env, ln]) => { SHOTMAP[id] = { id, a, b, set, env, line: ln, len: b - a }; });
export const shotAt = (f) => {
  for (const [id, a, b] of SHOTS) if (f >= a && f < b) { const s = SHOTMAP[id]; return { ...s, u: clamp((f - a) / s.len) }; }
  const s = SHOTMAP[SHOTS[SHOTS.length - 1][0]]; return { ...s, u: 1 };
};
// Frame spans the main.js dynamic props read directly.
export const SPANS = {
  phones: [Math.round(30.04 * FPS), Math.round(33.04 * FPS)],
  cash17: [Math.round(50.74 * FPS), Math.round(53.58 * FPS)],
  calendar: [Math.round(53.94 * FPS), Math.round(57.92 * FPS)],
};

// ---------- CAMERA PRESETS (world coords) ----------
// FIX ROUND (30 Nov raat, QA_FINDINGS A–I): cameras tight + look-targets centred
// so the clock, boards and hero all fit with margin; close-ups use s=1.3 not 2.0;
// heroes stand IN FRONT of the counter (z 0.5), never behind it (z<0 hid the torso).
const shWide = () => [[1.2, 1.7, 5.6], [-0.1, 1.4, -1], 52, 0, [1.1, 1.65, 5.3], [-0.1, 1.4, -1], 52, 0];
const shMed = () => [[1.9, 1.85, 4.2], [0, 1.25, 0.2], 56, 0, [1.8, 1.8, 4.0], [0, 1.25, 0.2], 56, 0];
const shClose = (hx, hz) => [[hx + 0.35, 2.8, hz + 4.4], [hx, 2.85, hz], 40, 0, [hx + 0.35, 2.75, hz + 4.2], [hx, 2.85, hz], 40, 0];
// Medium close-up (FIX: s=2.0 close-ups cut the face/arms — this + s=1.3 fits face + arms).
const shCloseMed = (hx, hz) => [[hx + 0.3, 2.2, hz + 4.6], [hx, 1.9, hz], 48, 0, [hx + 0.3, 2.15, hz + 4.4], [hx, 1.9, hz], 48, 0];
const shBoard = () => [[0, 1.6, 3.2], [0.2, 1.25, -2.0], 50, 0, [0, 1.55, 3.0], [0.2, 1.25, -2.0], 50, 0];
// Board + hero in one frame (FIX: tight shBoard cut the hero's arms at the edge).
const shBoardHero = () => [[0, 1.7, 5.4], [0.1, 1.3, -2.0], 56, 0, [0, 1.65, 5.1], [0.1, 1.3, -2.0], 56, 0];
const shCounter = () => [[0.5, 1.6, 4.6], [-0.2, 1.05, -0.9], 50, 0, [0.45, 1.55, 4.4], [-0.2, 1.05, -0.9], 50, 0];
// High down-angle shot for the drawer opening (FIX: from shCounter the front panel
// hid the phones inside the tray — a steep look-down clears the panel top).
const shDrawer = () => [[0.7, 2.7, 3.2], [0.7, 0.55, -0.1], 52, 0, [0.65, 2.5, 3.0], [0.7, 0.55, -0.1], 52, 0];
// Wide counter shot for the 5-phone row (FIX: hero in front of the row hid its middle).
const shCounterWide = () => [[0.5, 1.7, 5.6], [-0.3, 1.0, -0.9], 56, 0, [0.45, 1.65, 5.3], [-0.3, 1.0, -0.9], 56, 0];
const shFront = () => [[0, 1.9, 8.5], [0, 1.35, 0], 52, 0, [0, 1.85, 8.0], [0, 1.35, 0], 52, 0];
const shCash = () => [[1.2, 1.7, 4.2], [0, 1.1, -0.5], 48, 0, [1.1, 1.65, 4.0], [0, 1.1, -0.5], 48, 0];
// L16 "ruko" — the ONE push-in besides the finale: medium → close on the wonder face.
const shPushIn = () => [[1.6, 1.9, 5.2], [0, 1.6, 0.5], 50, 0, [0.7, 2.15, 4.2], [0, 1.95, 0.5], 48, 0];
// L22 finale medium: hero + 3 ON phones + final board in ONE frame.
const shFinal = () => [[0.4, 1.7, 4.6], [-0.2, 1.2, -1.0], 62, 0, [0.35, 1.65, 4.4], [-0.2, 1.2, -1.0], 62, 0];
// SIGNATURE (s22b): aerial pull-back over the whole shop at golden hour.
// FIX: was y 14 / z 8 (shop tiny, dirt everywhere) — now low + tight.
const shAerial = () => [[0, 9, 4.5], [0, 0.6, -0.8], 50, 0, [0, 10, 5.5], [0, 0.6, -0.8], 50, 0];
// STREET (SX=32): hero (32,0,1.0); shop front wall z=-2.5; thela (35,0,-1).
const stWide = () => [[33.0, 1.7, 5.6], [31.6, 1.4, -0.5], 52, 0, [32.9, 1.65, 5.3], [31.6, 1.4, -0.5], 52, 0];
const stMed = () => [[33.2, 1.8, 4.2], [32, 1.3, 0.5], 52, 0, [33.1, 1.75, 4.0], [32, 1.3, 0.5], 52, 0];
const stGroup = (hx) => [[32.8, 1.9, 7.0], [hx, 1.35, 0.8], 52, 0, [32.7, 1.85, 6.6], [hx, 1.35, 0.8], 52, 0];
const stClose = () => [[32.35, 2.8, 5.4], [32, 2.85, 1.0], 40, 0, [32.35, 2.75, 5.2], [32, 2.85, 1.0], 40, 0];
const stRow = () => [[29.0, 2.1, 9.5], [31.8, 1.2, 0.8], 60, 0, [29.2, 2.05, 9.0], [31.8, 1.2, 0.8], 60, 0];
// BENCH (BX=-32): bench (-32,0,-0.6); hero behind it (-32,0,-1.5); wall z=-2.5.
const bnMed = () => [[-30.6, 1.95, 2.5], [-32, 1.2, -0.8], 48, 0, [-30.7, 1.9, 2.3], [-32, 1.2, -0.8], 48, 0];
const bnDetail = () => [[-31.3, 1.9, 2.6], [-32.1, 1.15, -1.0], 50, 0, [-31.4, 1.85, 2.4], [-32.1, 1.15, -1.0], 50, 0];
const bnClose = () => [[-31.65, 2.6, 3.5], [-32, 2.5, -1.5], 44, 0, [-31.65, 2.55, 3.3], [-32, 2.5, -1.5], 44, 0];
const bnWide = () => [[-30.8, 1.9, 4.4], [-31.8, 1.25, -1.2], 48, 0, [-30.9, 1.85, 4.2], [-31.8, 1.25, -1.2], 48, 0];

export const CAMS = {
  // L1 — hook: ₹500 ka toota phone, ₹2,000 kamaye.
  s01a: shWide(),           // hero holds up cracked phone + cash
  s01b: shBoardHero(),       // hook board: "TOOTA PHONE ₹500" + hero beside it, whole
  // L2 — chhoti si dukaan, bazaar ke kone me.
  s02a: stWide(),           // shutter opens, hero walks in
  s02b: stMed(),            // wipes the shop board
  // L3 — roz subah log aate hain, toota phone leke.
  s03a: stGroup(32),        // 3 customers walk in, phones in hand
  s03b: stMed(),            // hero takes each phone, sets it on the counter
  // L4 — screen tooti, battery phuli.
  s04a: shCounter(),        // cracked screen close-up on the counter
  s04b: shCloseMed(0, 0.5), // hero nervous; customer waves "naya le lo"
  // L5 — log kehte: toota phone kachra hai.
  s05a: stWide(),           // gesture toward the dustbin; hero rescues the phone
  // L6 — pehle theek karta tha: 1 phone, 2 ghante, ₹300.
  s06a: bnDetail(),         // screwdriver opens the phone, clock ticks
  s06b: bnWide(),           // repair board: "1 PHONE — 2 GHANTE — ₹300"
  // L7 — dukaan khaali rehti thi.
  s07a: shMed(),            // empty counter, drumming fingers, empty street
  // L8 — ginna shuru kiya: waqt zyada, paisa kam.
  s08a: bnMed(),            // paper: clock (time) vs small cash (money)
  s08b: bnClose(),          // tears the paper — stern
  // L9 — faisla: theek karna band, kholna shuru.
  s09a: shWide(),           // pulls the REPAIR board down
  s09b: shMed(),            // screwdriver up, determined
  // L10 — roz 5 toote phone aate hain, bechne.
  s10a: stRow(),            // 5 people in a row hand over their phones
  s10b: shCounterWide(),   // 5 phones in a row on the counter, countable
  // L11 — kholta hai: screen, battery, board alag.
  s11a: bnDetail(),         // 3 trays: SCREEN / BATTERY / BOARD
  s11b: bnMed(),            // fast hands, parts sorted
  // L12 — screen ₹800, dusre phone me lagti hai, phone ON.
  s12a: bnDetail(),         // screen fits, phone lights up
  s12b: bnWide(),           // board: "SCREEN ₹800"
  // L13 — battery ₹400, board ₹800.
  s13a: bnDetail(),         // battery + board fit, both phones ON
  // L14 — log usi se lete hain, rate pehle se tay.
  s14a: shMed(),            // happy customers pay
  s14b: shBoardHero(),      // rate board whole + hero beside it (was shBoard: head hid FIXED RATE)
  // L15 — ek phone: ₹500 ka liya, ₹2,000 ka becha.
  s15a: shCash(),           // ₹500 one hand, ₹2,000 the other
  s15b: shCash(),           // proud face MEDIUM + cash in both hands (was shClose s=2.0: no board, body cut)
  // L16 — lekin ruko: asli khel abhi baaki hai. ONE shot: push-in.
  s16a: shPushIn(),         // "ruko" hand up, wide eyes, camera pushes in
  // L17 — roz 5 phone, ₹7,500 roz.
  s17a: shCounterWide(),   // counts 5 phones 1-2-3-4-5
  s17b: shBoardHero(),      // scale board whole + hero beside it (was shCash: board cut at right edge)
  // L18 — mahine ke 25 din, ₹1,87,500 mahina.
  s18a: shMed(),            // calendar pages flip
  s18b: shBoardHero(),      // month board whole + hero beside it (was shCash: same cut)
  // L19 — board laga hai: "Toota phone yahan bikta hai".
  s19a: shFront(),          // hammers the new board up
  s19b: shBoardHero(),      // shop board whole + hero beside it
  // L20 — khud check karo: tumhare ghar me kitne toote phone?
  s20a: shCounter(),        // points at the camera (at YOU) + drawer visible (was shClose s=2.0: no drawer)
  s20b: shDrawer(),        // drawer opens: 3-4 broken phones inside
  // L21 — tum batao: kachra hai, ya khazana?
  s21a: shMed(),            // weighs both hands: broken phone vs cash+parts
  s21b: shCloseMed(0, 0.5), // head tilt, both hands forward, smile
  // L22 — wo ₹500 ka phone aaj bhi 3 phone me chal raha hai.
  s22a: shFinal(),          // 3 ON phones + final board in one frame
  s22b: shAerial(),         // SIGNATURE: aerial pull-back, golden hour
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (mobile repair ladka) per shot: pos (WORLD), scale, expr, arms ----------
// walk: [x1,z1] — shot ke u se (x,z) se (x1,z1) tak chalta hai.
// Hero HAR shot me kuch KARE — khada hokar bolna = fail.
export const HERO = {
  // FIX ROUND: 'pained'/'stern' read as ANGRY in close-up → nervous/wonder/proud;
  // heroes stand IN FRONT of the counter (z 0.5) so the torso shows (z<0 = floating head);
  // close-ups s=1.3 not 2.0; walks added s02b/s10a/s19a (motion).
  s01a: { x: -0.3, z: 0.5, s: 1.0, expr: 'proud', R: 'up', L: 'reach' },
  s01b: { x: 0.9, z: 0.5, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s02a: { x: 32, z: 2.6, s: 1.0, expr: 'smile', R: 'up', L: 'hang', walk: [32, 0.8] },
  s02b: { x: 32.8, z: 1.4, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', walk: [32.4, 0.5] },
  s03a: { x: 32, z: 2.2, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s03b: { x: 32.4, z: 0.5, s: 1.0, expr: 'smile', R: 'reach', L: 'belly' },
  s04a: { x: -0.3, z: 0.5, s: 1.0, expr: 'nervous', R: 'point', L: 'hang' }, // x -0.3: head no longer covers the SCREEN box label
  s04b: { x: 0, z: 0.5, s: 1.3, expr: 'nervous', R: 'hang', L: 'hang', tilt: 1 },
  s05a: { x: 32.6, z: 1.6, s: 1.0, expr: 'nervous', R: 'reach', L: 'belly' },
  s06a: { x: -31.8, z: -1.5, s: 1.0, expr: 'nervous', R: 'reach', L: 'belly' },
  s06b: { x: -31.6, z: -1.5, s: 1.0, expr: 'relief', R: 'point', L: 'hang' },
  s07a: { x: 0, z: 0.5, s: 1.0, expr: 'nervous', R: 'belly', L: 'hang' },
  s08a: { x: -31.5, z: -1.5, s: 1.0, expr: 'nervous', R: 'belly', L: 'reach' },
  s08b: { x: -32, z: -1.5, s: 1.3, expr: 'nervous', R: 'up', L: 'hang', tilt: -1 },
  s09a: { x: 0, z: 0.5, s: 1.0, expr: 'proud', R: 'reach', L: 'hang' }, // reach: REPAIR board held forward, clear of the face
  s09b: { x: 0, z: 0.5, s: 1.0, expr: 'proud', R: 'up', L: 'hang' },
  s10a: { x: 30.8, z: 2.4, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', walk: [32, 1.2] },
  s10b: { x: 0.9, z: 0.5, s: 0.8, expr: 'smile', R: 'hang', L: 'point' }, // right edge, LEFT arm points across the row
  s11a: { x: -31.8, z: -1.5, s: 1.0, expr: 'smile', R: 'belly', L: 'reach' },
  s11b: { x: -31.5, z: -1.5, s: 1.0, expr: 'smile', R: 'reach', L: 'belly' },
  s12a: { x: -31.8, z: -1.5, s: 1.0, expr: 'smile', R: 'belly', L: 'reach' },
  s12b: { x: -31.6, z: -1.5, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s13a: { x: -32.0, z: -1.5, s: 1.0, expr: 'grin', R: 'belly', L: 'reach' },
  s14a: { x: 0, z: 0.5, s: 1.0, expr: 'grin', R: 'reach', L: 'hang' },
  s14b: { x: 0.9, z: 0.5, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
  s15a: { x: 0.4, z: 0.5, s: 1.0, expr: 'proud', R: 'reach', L: 'reach' },
  s15b: { x: 0.4, z: 0.5, s: 1.0, expr: 'proud', R: 'reach', L: 'reach' },
  s16a: { x: 0, z: 0.5, s: 1.3, expr: 'wonder', R: 'up', L: 'hang' },
  s17a: { x: 0.9, z: 0.5, s: 0.8, expr: 'laugh', R: 'hang', L: 'point' }, // right edge, LEFT arm points across the row
  s17b: { x: 0.9, z: 0.5, s: 1.0, expr: 'laugh', R: 'point', L: 'hang' },
  s18a: { x: 0.9, z: 0.5, s: 1.0, expr: 'grin', R: 'point', L: 'hang' }, // x 0.9: hero no longer hides the calendar at -1.05
  s18b: { x: 0.9, z: 0.5, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
  s19a: { x: 0, z: 2.6, s: 1.0, expr: 'proud', R: 'up', L: 'hang', walk: [0, 1.2] },
  s19b: { x: 0.9, z: 0.5, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s20a: { x: 0, z: 0.5, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s20b: { x: 0.35, z: 0.5, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' }, // x 0.35: hero clears the drawer's sightline in shDrawer
  s21a: { x: 0, z: 0.5, s: 1.0, expr: 'stern', R: 'reach', L: 'reach' },
  s21b: { x: 0, z: 0.5, s: 1.3, expr: 'smile', R: 'reach', L: 'reach', tilt: 1 },
  s22a: { x: 0.9, z: 0.5, s: 0.9, expr: 'smile', R: 'reach', L: 'reach' },
  s22b: { x: 0, z: -0.6, s: 1.0, expr: 'smile', R: 'up', L: 'up' },
};

// ---------- CAST (hero ke alawa) — WORLD coords ----------
export const CAST = {
  s02a: [
    { who: 'walker', x: 34.0, z: 2.5, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: 33.2, z2: 1.5 },
  ],
  s03a: [
    { who: 'customer1', x: 31.6, z: 2.8, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', x2: 31.2, z2: 1.4 },
    { who: 'customer2', x: 32.4, z: 3.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', x2: 32.2, z2: 1.6 },
    { who: 'customer3', x: 33.4, z: 2.8, s: 0.9, expr: 'smile', R: 'reach', L: 'hang', x2: 33.1, z2: 1.4 },
  ],
  s03b: [
    { who: 'customer1', x: 31.8, z: -0.3, s: 0.9, expr: 'smile', R: 'reach', L: 'hang' },
    { who: 'customer2', x: 33.0, z: -0.3, s: 0.9, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s04b: [
    { who: 'customer1', x: -0.8, z: 0.2, s: 0.9, expr: 'grin', R: 'wave', L: 'hang' },
  ],
  s05a: [
    { who: 'neighbour1', x: 31.6, z: 0.4, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
    { who: 'neighbour2', x: 33.2, z: 0.4, s: 0.9, expr: 'laugh', R: 'point', L: 'hang' },
  ],
  s07a: [
    { who: 'walker', x: 34.5, z: 1.0, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: 30.0, z2: 1.0 },
  ],
  s10a: [
    { who: 'customer1', x: 30.1, z: 2.2, s: 0.9, expr: 'smile', R: 'reach', L: 'hang', x2: 30.3, z2: 1.2 },
    { who: 'customer2', x: 30.8, z: 2.4, s: 0.9, expr: 'smile', R: 'reach', L: 'hang', x2: 31.2, z2: 1.3 },
    { who: 'customer3', x: 31.7, z: 2.4, s: 0.9, expr: 'smile', R: 'reach', L: 'hang', x2: 32.1, z2: 1.3 },
    { who: 'customer4', x: 32.6, z: 2.2, s: 0.9, expr: 'smile', R: 'reach', L: 'hang', x2: 33.0, z2: 1.2 },
    { who: 'customer5', x: 33.4, z: 2.0, s: 0.9, expr: 'smile', R: 'reach', L: 'hang', x2: 33.9, z2: 1.1 },
  ],
  s14a: [
    { who: 'customer1', x: -0.7, z: 0.4, s: 0.9, expr: 'grin', R: 'reach', L: 'hang' },
    { who: 'customer2', x: 0.9, z: 0.4, s: 0.9, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s14b: [
    { who: 'buyer', x: -1.0, z: 0.2, s: 0.85, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s19a: [
    { who: 'neighbour1', x: -1.4, z: 1.8, s: 0.9, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'walker', x: 2.2, z: 2.2, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: 1.4, z2: 1.2 },
  ],
  s22b: [
    { who: 'customer1', x: -1.9, z: 1.0, s: 0.95, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'customer2', x: 1.9, z: 1.0, s: 0.95, expr: 'smile', R: 'hang', L: 'hang' },
  ],
};

// HAND PROPS (FIX D): small 3D props placed at the hero's hand in renderFrame
// (main.js computes the hand from the arm pose + camera direction).
// cashStack = ₹2,000 stack, cashSingle = single ₹500 note, phone = cracked phone,
// screw = screwdriver, board = small REPAIR board.
export const HAND_PROPS = {
  s01a: [{ side: 'L', kind: 'cashStack' }],
  s06a: [{ side: 'R', kind: 'screw' }],
  s09a: [{ side: 'R', kind: 'board' }],
  s09b: [{ side: 'R', kind: 'screw' }],
  s15a: [{ side: 'R', kind: 'cashStack' }, { side: 'L', kind: 'cashSingle' }],
  s15b: [{ side: 'R', kind: 'cashStack' }, { side: 'L', kind: 'cashSingle' }],
  s21a: [{ side: 'R', kind: 'phone' }, { side: 'L', kind: 'cashStack' }],
  s21b: [{ side: 'R', kind: 'phone' }, { side: 'L', kind: 'cashStack' }],
};

// Boards visible only in their own shots (number kabhi pehle reveal na ho).
export const BOARD_SHOTS = {
  hook: ['s01a', 's01b'],
  repair: ['s06b'],
  partsScreen: ['s12b'],
  partsBatt: ['s13a'],
  scale: ['s17b'],
  scaleMonth: ['s18b'],
  shopboard: ['s19a', 's19b'],
  final: ['s22a', 's22b'],
  rate: ['s14b'],
};
// Per-shot props (main.js toggles).
export const PROP_SHOTS = {
  crackedPhone: ['s01a', 's04a', 's05a', 's21a'],
  phoneRow: ['s10b', 's17a'],
  trays: ['s11a', 's11b', 's12a', 's12b', 's13a'],
  cashSmall: ['s01a'], // FIX: s15a cash is in the hero's HANDS now (HAND_PROPS), not on the counter
  cashBig: ['s17b', 's18b'],
  calendar: ['s18a', 's18b'],
  phonesOn: ['s12a', 's13a', 's22a', 's22b'],
  drawer: ['s20b'],
  clock: ['s06a', 's06b', 's08a'],
};
