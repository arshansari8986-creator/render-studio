// "Darzi" — FULL story (L1–L22, 66.72 s, 41 shots, 2002f @30fps).
// GULLAK PACE: cut har ~2s, shot ~2s; zyada tar STATIC medium + slow push-in,
// orbit/handheld/whip-pan NAHI. Shot boundaries from REAL Jovial voice
// timings (audio/timing.json). Sets: dukaan interior (origin 0,0,0) +
// gali exterior (+32,0,0) + almari/home (-32,0,0).
// Boards ONLY — NO captions. Hero numbers: "₹3,000 / ROZ" (L1),
// "₹150 / 20 MINUTE" (L13), "₹75,000 / MAHINA" (L18),
// "FITTING YAHAN THEEK HOTI HAI" (L19), "GAYA?" / "BADAL GAYA?" (L21).
// LIVING TALLY: 20 shirt ki row (L15, ginne layak) + paise ka dher (L15) +
// calendar 25 din (L18) + lifafa (L22). SPINE: INCH TAPE — phone side
// rakh kar tape uthata hai L9 (idea), chalk+tape haath me L11 (faisla).
// Hero NEVER speaks dialogue (voiceover); mouth stays closed, expression acts.
// Env: dopahar (L1–6) → dhalti dopahar (L7–10) → sunahri (L11–16) →
// shaam (L17–22, dukaan ki peeli batti + garam roshni, bahar andhera).
// Colour-coded locations: SHOP warm wood/cream + colourful kapde;
// STREET dusty gold + thela + hanging kapde; HOME cool mauve + almari.
// Close-up recipe (LAYOUT LOCK): s=2.0, camera ~4.4 in front at face height
// (~2.8), fov 40 — whole face with margin. Expression changes per shot.
// COORDS: HERO + CAST + CAMS are ALL in WORLD coords.
import { clamp } from './motion.js';

export const FPS = 30;

// ---------- LINES: [line, startSec, endSec, set, env] ----------
// Windows from audio/timing.json on voice_final.wav (66.72 s, 2002f).
// Gaps between lines are covered by the OUTGOING shot holding — shot
// generation below extends each line to the next line's start, last to 2002f.
export const LINES = [
  [1, 0.00, 3.30, 'shop', 'noon'],
  [2, 3.30, 6.00, 'street', 'noon'],
  [3, 6.00, 9.05, 'shop', 'noon'],
  [4, 9.05, 12.30, 'shop', 'noon'],
  [5, 12.30, 15.80, 'shop', 'noon'],
  [6, 15.80, 19.00, 'shop', 'noon'],
  [7, 19.00, 22.50, 'shop', 'late'],
  [8, 22.50, 25.30, 'shop', 'late'],
  [9, 25.30, 28.70, 'shop', 'late'],
  [10, 28.70, 32.30, 'shop', 'late'],
  [11, 32.30, 35.30, 'shop', 'golden'],
  [12, 35.30, 38.20, 'shop', 'golden'],
  [13, 38.20, 41.10, 'shop', 'golden'],
  [14, 41.10, 44.30, 'shop', 'golden'],
  [15, 44.30, 47.60, 'shop', 'golden'],
  [16, 47.60, 51.00, 'shop', 'golden'],
  [17, 51.00, 53.00, 'shop', 'evening'],
  [18, 53.00, 55.60, 'shop', 'evening'],
  [19, 55.60, 57.80, 'street', 'evening'],
  [20, 57.80, 60.60, 'home', 'evening'],
  [21, 60.60, 63.30, 'shop', 'evening'],
  [22, 63.30, 66.72, 'shop', 'evening'],
];
// Shots per line (Gullak pace: 1–2 per line, ~2s each; L17 + L19 single
// continuous actions — raaz pose 2.0s, board taangna 2.2s).
const SHOTS_PER_LINE = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2, 10: 2, 11: 2, 12: 2, 13: 2, 14: 2, 15: 2, 16: 2, 17: 1, 18: 2, 19: 1, 20: 2, 21: 2, 22: 2 };

const SUF = ['a', 'b', 'c', 'd'];
export const TOTAL_FRAMES = 2002;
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
const SHOTMAP = {};
SHOTS.forEach(([id, a, b, set, env, ln]) => { SHOTMAP[id] = { id, a, b, set, env, line: ln, len: b - a }; });
export const shotAt = (f) => {
  for (const [id, a, b] of SHOTS) if (f >= a && f < b) { const s = SHOTMAP[id]; return { ...s, u: clamp((f - a) / s.len) }; }
  const s = SHOTMAP[SHOTS[SHOTS.length - 1][0]]; return { ...s, u: 1 };
};
// Frame spans the main.js dynamic props read directly.
export const SPANS = {
  shirts15: [Math.round(44.30 * FPS), Math.round(47.60 * FPS)],
  money15: [Math.round(44.30 * FPS), Math.round(47.60 * FPS)],
  calendar25: [Math.round(53.00 * FPS), Math.round(55.60 * FPS)],
};

// ---------- CAMERA PRESETS (world coords) ----------
// Each returns [pos0, look0, fov0, roll0, pos1, look1, fov1, roll1].
// SHOP: hero home (0,0,0.9); work table (-1.6,0,-0.6) + machine;
// back wall z=-2.5; rail z=-2.2; mirror (3.4,1.6,-2.32);
// rate board (2.2,1.7,-2.32); big board posts (2.2,1.35,-1.0).
const shWide = () => [[2.4, 1.9, 7.2], [0, 1.25, -1], 54, 0, [2.3, 1.85, 6.9], [0, 1.25, -1], 54, 0];
const shMed = () => [[1.2, 1.8, 7.0], [-0.2, 1.2, 0.3], 52, 0, [1.1, 1.75, 6.7], [-0.2, 1.2, 0.3], 52, 0];
const shClose = (hx, hz) => [[hx + 0.35, 2.8, hz + 4.4], [hx, 2.85, hz], 40, 0, [hx + 0.35, 2.75, hz + 4.2], [hx, 2.85, hz], 40, 0];
const shTable = () => [[1.6, 1.7, 3.2], [-1.4, 0.9, -0.5], 44, 0, [1.5, 1.65, 3.0], [-1.4, 0.9, -0.5], 44, 0];
const shBoard = () => [[1.57, 1.65, 5.2], [1.57, 1.3, -1.0], 50, 0, [1.57, 1.6, 5.0], [1.57, 1.3, -1.0], 50, 0];
const shRail = () => [[-0.5, 1.7, 5.2], [0, 1.3, -2.0], 52, 0, [-0.4, 1.65, 5.0], [0, 1.3, -2.0], 52, 0];
const shMirror = () => [[-1.2, 1.9, 3.6], [2.8, 1.8, -1.8], 48, 0, [-1.1, 1.85, 3.4], [2.8, 1.8, -1.8], 48, 0];
const shRow20 = () => [[0, 1.9, 5.6], [0, 1.35, -1.8], 56, 0, [0, 1.85, 5.4], [0, 1.35, -1.8], 56, 0];
const shLine = () => [[0.3, 1.9, 5.6], [0, 1.1, 1.0], 54, 0, [0.2, 1.85, 5.3], [0, 1.1, 1.0], 54, 0];
const shCal = () => [[-0.6, 1.9, 3.6], [-2.4, 2.0, -2.3], 48, 0, [-0.7, 1.85, 3.4], [-2.4, 2.0, -2.3], 48, 0];
const shBoard75 = () => [[1.2, 1.65, 5.2], [1.2, 1.3, -1.0], 50, 0, [1.2, 1.6, 5.0], [1.2, 1.3, -1.0], 50, 0];
const shRate = () => [[1.3, 1.7, 4.4], [1.3, 1.9, -2.2], 50, 0, [1.3, 1.65, 4.2], [1.3, 1.9, -2.2], 50, 0];
// STREET (SX=32): facade wall z=-2.5; door (32,0,-2.5); DARZI sign (32,2.5,-2.4);
// thela (35.5,0,1.5); clothes line x 28.5..30, z=-1.0.
const stWide = () => [[35.6, 1.9, 6.4], [32, 1.2, -1], 54, 0, [35.4, 1.85, 6.0], [32, 1.2, -1], 54, 0];
const stMed = () => [[34.2, 1.8, 4.2], [32, 1.2, 0.5], 48, 0, [34.1, 1.75, 4.0], [32, 1.2, 0.5], 48, 0];
const stSign = () => [[32.4, 1.9, 4.6], [32.4, 1.7, -2.0], 52, 0, [32.4, 1.85, 4.4], [32.4, 1.7, -2.0], 52, 0];
const stBoard19 = () => [[32.9, 1.9, 6.6], [32.9, 1.5, -2.0], 52, 0, [32.9, 1.85, 6.4], [32.9, 1.5, -2.0], 52, 0];
const stClose = (hx, hz) => [[hx + 0.35, 2.8, hz + 4.4], [hx, 2.85, hz], 40, 0, [hx + 0.35, 2.75, hz + 4.2], [hx, 2.85, hz], 40, 0];
// HOME (AX=-32): wardrobe (-32,0,-2.0); hero (-32,0,0.9).
const hmWide = () => [[-28.4, 1.9, 5.6], [-32, 1.2, -1], 52, 0, [-28.6, 1.85, 5.3], [-32, 1.2, -1], 52, 0];
const hmMed = () => [[-30.0, 1.8, 3.9], [-32, 1.2, -0.8], 48, 0, [-30.1, 1.75, 3.7], [-32, 1.2, -0.8], 48, 0];
const hmClose = (hx, hz) => [[hx + 0.35, 2.8, hz + 4.4], [hx, 2.85, hz], 40, 0, [hx + 0.35, 2.75, hz + 4.2], [hx, 2.85, hz], 40, 0];
const hmWardrobe = () => [[-31.2, 1.8, 4.4], [-32, 1.3, -2.0], 48, 0, [-31.3, 1.75, 4.2], [-32, 1.3, -2.0], 48, 0];
// FIX R10-2: s20b judge shot — medium (ECU nahi): hero (s=1.0) + khuli almari
// + andar kapde, teeno dikhein; chehra poora, baahein frame ke andar.
const hmJudge = () => [[-30.6, 1.9, 4.6], [-32, 1.25, -1.2], 50, 0, [-30.7, 1.85, 4.4], [-32, 1.25, -1.2], 50, 0];

export const CAMS = {
  // L1 — hook: silna band, phir bhi ₹3,000 roz.
  s01a: shWide(),           // wide dukaan: machine, rail, hero machine se haath hatata
  s01b: shBoard(),          // hook board reveal: "₹3,000 / ROZ" + hero point
  // L2 — chhoti si dukaan, gali ke mod par.
  s02a: stWide(),           // gali wide: hero jhaadu, log aate-jaate, thela
  s02b: stSign(),           // DARZI sign + hero upar ishara
  // L3 — subah log aate hain, kapde leke.
  s03a: shMed(),            // customer shirt leke aata, hero tape nikaalta
  s03b: shClose(0, 0.9),    // hero swagat close-up, muskaan
  // L4 — darzi ka kaam mar gaya, sab online.
  s04a: shMed(),            // padosi phone dikhata, hero phone dekhta
  s04b: shClose(0.4, 0.9),  // hero pareshan close-up
  // L5 — online shirt ₹999, fitting kharab.
  s05a: shMed(),            // customer tight shirt pehne, hero chalk nishan
  s05b: shClose(-0.6, 0.9), // hero dhyaan close-up
  // L6 — chhoti shirt, lambi pant, return kar do.
  s06a: shRail(),           // rail: chhoti shirt + lambi pant side-by-side
  s06b: shMed(),            // return parcel side rakhta
  // L7 — pehle suit silta tha: 1 suit, 3 din, ₹2,000.
  s07a: shTable(),          // machine par slow silai
  s07b: shCal(),            // calendar 3 din + ₹2,000 tag
  // L8 — dukaan khaali, hafte me 2-3 suit.
  s08a: shWide(),           // khaali dukaan, ghadi dekhta
  s08b: shMed(),            // 2-3 suit ginta, kursi par intezar
  // L9 — fitting online se nahi hoti. IDEA.
  s09a: shMed(),            // phone side rakhta, tape uthata
  s09b: shClose(0, 0.9),    // IDEA close-up: aankhein badi, tape upar
  // L10 — ginna shuru: waqt zyada, customer kam.
  s10a: shMed(),            // ungliyon par ginta, ghadi + 2-3 customer
  s10b: shClose(0, 0.9),    // soch me close-up
  // L11 — faisla: silna band, sirf fitting.
  s11a: shTable(),          // kaichi table par, chalk + tape uthata
  s11b: shClose(0, 0.9),    // faisla close-up, determined
  // L12 — sirf fitting theek karta hai.
  s12a: shMirror(),         // mirror me fitting: pin + chalk
  s12b: shMed(),            // chalk nishan, busy khush
  // L13 — ₹150, 20 minute.
  s13a: shRate(),          // rate board: "₹150 / 20 MINUTE" (wall board, upar)
  s13b: shTable(),          // timer 20 min + aakhri pin
  // L14 — suit 3 din vs fitting 20 minute.
  s14a: shTable(),          // left: slow machine + 3-din calendar
  s14b: shMed(),            // right: tez fitting + timer
  // L15 — 1 shirt ₹150, roz 20 shirt ₹3,000. MATHS.
  s15a: shRow20(),          // 20 shirt ki row bhar jaati hai, gin raha hai
  s15b: shBoard(),          // paise ka dher + ₹3,000 board
  // L16 — log usi se karate hain, rate pehle se tay.
  s16a: shLine(),           // customers ki line, ek ke baad ek fitting
  s16b: shRate(),           // rate board ki taraf ishara (wall board)
  // L17 — lekin ruko, ek aur raaz hai. ONE shot.
  s17a: shClose(0, 0.9),    // raaz close-up: ungli upar, muskaan
  // L18 — 25 din, ₹75,000 mahina.
  s18a: shCal(),            // calendar ke 25 din par nishan
  s18b: shBoard75(),        // bada board: "₹75,000 / MAHINA"
  // L19 — board laga hai: 'Fitting yahan theek hoti hai.' ONE shot, street, shaam.
  s19a: stBoard19(),        // hero board taangta, board chamakta, batti
  // L20 — khud check karo: almari me kitne kapde?
  s20a: hmWardrobe(),       // almari khulti, kharab fitting wale kapde
  s20b: hmJudge(),        // FIX R10-2: medium — hero + khuli almari + kapde
  // L21 — darzi ka kaam gaya, ya badal gaya?
  s21a: shWide(),           // do boards: "GAYA?" aur "BADAL GAYA?"
  s21b: shClose(0, 0.9),    // judge close-up, shrug
  // L22 — loop: aaj bhi silta nahi, phir bhi kamata hai.
  s22a: shWide(),           // bookend wide: lifafa + paise ginta, batti jalti
  s22b: shMed(),            // muskaan, loop
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (darzi) per shot: pos (WORLD), scale, expr, arms ----------
// walk: [x1,z1] — shot ke u se (x,z) se (x1,z1) tak chalta hai.
// SEEKH 1: hero HAR shot me kuch KARE — khada hokar bolna = fail.
// Expression arc: L1 garv (hook) → L2–L3 muskaan → L4–L8 pareshan/thaka →
// L9–L11 idea/faisla → L12–L16 busy+khush → L17–L19 garv → L20–L22 dostana.
export const HERO = {
  s01a: { x: -0.8, z: 0.6, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', walk: [0.8, -0.2] },
  s01b: { x: 1.2, z: -0.4, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s02a: { x: 32.0, z: 1.2, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', walk: [33.2, 1.0] },
  s02b: { x: 32.8, z: 0.6, s: 1.0, expr: 'smile', R: 'up', L: 'hang' },
  s03a: { x: 0, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s03b: { x: 0, z: 0.9, s: 2.0, expr: 'smile', R: 'hang', L: 'hang' },
  s04a: { x: 0.4, z: 0.9, s: 1.0, expr: 'nervous', R: 'hang', L: 'belly' },
  s04b: { x: 0.4, z: 0.9, s: 2.0, expr: 'pained', R: 'hang', L: 'hang', tilt: 1 },
  s05a: { x: -0.6, z: 0.9, s: 1.0, expr: 'nervous', R: 'reach', L: 'hang' },
  s05b: { x: -0.6, z: 0.9, s: 2.0, expr: 'nervous', R: 'hang', L: 'hang' },
  s06a: { x: 0, z: 0.9, s: 1.0, expr: 'nervous', R: 'reach', L: 'hang' },
  s06b: { x: 0.6, z: 1.2, s: 1.0, expr: 'nervous', R: 'reach', L: 'hang' },
  s07a: { x: -1.6, z: 0.2, s: 1.0, expr: 'pained', R: 'hang', L: 'belly' },
  s07b: { x: -1.8, z: 0.6, s: 1.0, expr: 'pained', R: 'point', L: 'hang' },
  s08a: { x: 0, z: 0.9, s: 1.0, expr: 'pained', R: 'hang', L: 'belly', tilt: 1 },
  s08b: { x: 0, z: 0.9, s: 1.0, expr: 'pained', R: 'hip', L: 'hang' },
  s09a: { x: 0, z: 0.9, s: 1.0, expr: 'wonder', R: 'reach', L: 'hang' },
  s09b: { x: 0, z: 0.9, s: 2.0, expr: 'wonder', R: 'up', L: 'hang' },
  s10a: { x: 0, z: 0.9, s: 1.0, expr: 'nervous', R: 'belly', L: 'reach' },
  s10b: { x: 0, z: 0.9, s: 2.0, expr: 'nervous', R: 'hang', L: 'hang', tilt: -1 },
  s11a: { x: -1.2, z: 0.4, s: 1.0, expr: 'smile_closed', R: 'reach', L: 'hang' },
  s11b: { x: 0, z: 0.9, s: 2.0, expr: 'smile_closed', R: 'up', L: 'hang' },
  s12a: { x: 1.8, z: -0.6, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s12b: { x: 0.6, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s13a: { x: 0.9, z: 0.2, s: 1.0, expr: 'proud', R: 'up', L: 'hang' },
  s13b: { x: -0.8, z: 0.6, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s14a: { x: -1.6, z: 0.2, s: 1.0, expr: 'pained', R: 'hang', L: 'belly' },
  s14b: { x: 0.6, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', walk: [1.2, 0.6] },
  s15a: { x: 0, z: 0.2, s: 1.0, expr: 'grin', R: 'reach', L: 'hang', walk: [0.8, 0.0] },
  s15b: { x: 1.3, z: 0.9, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
  s16a: { x: 0, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s16b: { x: 1.4, z: -0.2, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s17a: { x: 0, z: 0.9, s: 2.0, expr: 'grin', R: 'up', L: 'hang' },
  s18a: { x: -2.0, z: 0.2, s: 1.0, expr: 'proud', R: 'reach', L: 'hang' },
  s18b: { x: 0.6, z: -0.2, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s19a: { x: 33.4, z: 0.2, s: 1.0, expr: 'proud', R: 'up', L: 'hang' },
  s20a: { x: -31.0, z: 0.6, s: 1.0, expr: 'smile', R: 'hang', L: 'reach' },
  s20b: { x: -32, z: 0.9, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s21a: { x: 0, z: 0.9, s: 1.0, expr: 'smile', R: 'hip', L: 'hip' },
  s21b: { x: 0, z: 0.9, s: 2.0, expr: 'nervous', R: 'hang', L: 'hang', tilt: 1 },
  s22a: { x: 0.4, z: 0.9, s: 1.0, expr: 'grin', R: 'belly', L: 'hang' },
  s22b: { x: 0, z: 0.9, s: 1.0, expr: 'smile', R: 'up', L: 'hang' },
};

// ---------- CAST (hero ke alawa) — WORLD coords ----------
export const CAST = {
  s02a: [
    { who: 'walkman', x: 30.5, z: -1.5, s: 0.9, expr: 'smile', R: 'hang', L: 'hang', x2: 33.5, z2: -1.5 },
    { who: 'walkaunty', x: 33.8, z: -1.5, s: 0.9, expr: 'smile', R: 'hang', L: 'hang', x2: 30.8, z2: -1.5 },
  ],
  s03a: [
    { who: 'cust1', x: -1.3, z: 1.4, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s04a: [
    { who: 'padosi', x: -1.2, z: 1.2, s: 1.0, expr: 'grin', R: 'reach', L: 'hang' },
  ],
  s05a: [
    { who: 'cust1', x: -1.4, z: 1.0, s: 1.0, expr: 'nervous', R: 'hang', L: 'hang' },
  ],
  s10a: [
    { who: 'cust1', x: -1.3, z: 1.4, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'cust2', x: 1.3, z: 1.4, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s12a: [
    { who: 'cust2', x: 3.2, z: -1.0, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  ],
  s13b: [
    { who: 'cust1', x: -1.3, z: 1.2, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  ],
  s14b: [
    { who: 'cust1', x: -1.3, z: 1.2, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  ],
  s16a: [
    { who: 'cust1', x: -1.1, z: 1.5, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'cust2', x: -0.1, z: 1.7, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'cust3', x: 0.9, z: 1.5, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s19a: [
    { who: 'walkman', x: 31.0, z: -0.5, s: 0.9, expr: 'smile', R: 'hang', L: 'hang', x2: 34.0, z2: -0.5 },
  ],
  s21a: [
    { who: 'cust2', x: 1.4, z: 1.4, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  ],
};

// Boards visible only in their own shots (number kabhi pehle reveal na ho).
// DARZI sign (street facade) is set dressing — always visible in street shots.
export const BOARD_SHOTS = {
  b3000: ['s01b', 's15b'],
  rate: ['s13a', 's13b', 's16b'],
  b75000: ['s18b'],
  fitting: ['s19a'],
  gaya: ['s21a'],
  badal: ['s21a'],
};
// Per-shot props (main.js toggles by shot id).
export const PROP_SHOTS = {
  phone: ['s04a', 's09a'],
  tag999: ['s05a', 's05b'],
  tag2000: ['s07b'],
  parcel: ['s06a', 's06b'],
  calendar3: ['s07b', 's14a'],
  calendar25: ['s18a'],
  timer20: ['s13b', 's14b'],
  money: ['s15b', 's22a', 's22b'],
  lifafa: ['s22a', 's22b'],
};
