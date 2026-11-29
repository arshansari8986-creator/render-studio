// "Chaar Makaan" — FULL story (L1–L16, 45.80 s, 28 shots, 1374f @30fps).
// GULLAK PACE: cut har ~2–3 sec, shot ~2s; zyada tar STATIC medium + slow
// push-in, orbit/handheld/whip-pan NAHI. Ek signature shot: L16 top-down aerial
// pull-back over the finished building + plot. Shot boundaries from REAL Jovial
// voice word timings (audio/word_timings.json). Sets: plot (origin 0,0,0) +
// builder office (origin +32,0,0) + construction site (origin -32,0,0).
// Boards ONLY — NO captions. Hero numbers: "₹1 CRORE / PLOT" (plot, L1–2),
// "10 FLAT / ₹45 LAKH EACH" (office, L6), "4 MAKAN / ₹1.8 CRORE" (site, L16),
// "4 CHABIYAN" keys board (site, L13 + L16).
// LIVING TALLY: building rises floor by floor (L10→L11) + 4 flat-number plates
// appear one by one (L12: 101, 102, 201, 202) + 4 gold keys appear one by one
// (L13). SPINE: the AGREEMENT PAPER (cream + red seal) — signed L7, on the desk
// L8 + L14, held up L15, in hero's hand L16 — + the ₹1 CRORE plot board.
// Hero NEVER speaks dialogue (voiceover); mouth stays closed, expression acts.
// Env: morning (L1–4) → day (L5–10) → evening (L11–16).
// Colour-coded locations: PLOT dusty gold/brown + brick boundary wall; OFFICE
// warm brick/wood; SITE cool grey concrete + safety-yellow crane.
// Close-up recipe (LAYOUT LOCK): s=2.0, camera ~4.4 in front at face height
// (~2.6), fov 40 — whole face with margin. No expression morph in engine
// (toon.js has no expr blend) — expression changes per shot.
// COORDS: HERO + CAST + CAMS are ALL in WORLD coords.
import { clamp } from './motion.js';

export const FPS = 30;

// ---------- LINES: [line, startSec, endSec, set, env] ----------
// Real windows from audio/word_timings.json on voice_final.wav (45.80 s, 1374f).
// Gaps between lines (L3→L4 0.37s) are covered by the OUTGOING shot holding —
// shot generation below extends each line to the next line's start, last to 1374f.
export const LINES = [
  [1, 0.00, 2.48, 'plot', 'morning'],
  [2, 2.48, 4.86, 'plot', 'morning'],
  [3, 4.86, 7.96, 'plot', 'morning'],
  [4, 8.33, 10.68, 'plot', 'morning'],
  [5, 10.68, 12.82, 'office', 'day'],
  [6, 12.82, 15.84, 'office', 'day'],
  [7, 15.84, 18.50, 'office', 'day'],
  [8, 18.50, 21.32, 'office', 'day'],
  [9, 21.32, 24.16, 'plot', 'day'],
  [10, 24.16, 27.10, 'site', 'day'],
  [11, 27.10, 29.78, 'site', 'evening'],
  [12, 29.78, 32.70, 'site', 'evening'],
  [13, 32.70, 35.70, 'site', 'evening'],
  [14, 35.70, 38.76, 'office', 'evening'],
  [15, 38.76, 42.34, 'site', 'evening'],
  [16, 42.34, 45.64, 'site', 'evening'],
];
// Shots per line (Gullak pace: 1–2 per line, ~2s each).
const SHOTS_PER_LINE = { 1: 2, 2: 1, 3: 2, 4: 1, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2, 10: 2, 11: 2, 12: 2, 13: 2, 14: 2, 15: 2, 16: 2 };

const SUF = ['a', 'b', 'c', 'd'];
export const TOTAL_FRAMES = 1374;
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
// Frame spans the main.js dynamic props read directly (build / plates / keys).
export const SPANS = {
  // FEEL fix: the building rises ONLY during L11 ("ek din site par dus flat
  // khade the") — during L10 the plot is still just a dug pit.
  build: [Math.round(27.10 * FPS), Math.round(29.78 * FPS)],
  plates: [Math.round(29.78 * FPS), Math.round(32.70 * FPS)],
  keys: [Math.round(32.70 * FPS), Math.round(35.70 * FPS)],
};

// ---------- CAMERA PRESETS (world coords) ----------
// Each returns [pos0, look0, fov0, roll0, pos1, look1, fov1, roll1].
// Plot: hero home (0,0,0.8); crore board (2.6,1.35,-3.2); gate (0,0,5.2).
const pWide = () => [[1.2, 2.3, 6.2], [0, 1.3, -5], 55, 0, [1.1, 2.2, 5.9], [0, 1.3, -5], 55, 0];
const pWalk = (hx, hz) => [[2.2, 1.8, 5.2], [hx, 1.2, hz], 50, 0, [2.0, 1.75, 4.8], [hx, 1.2, hz], 50, 0];
const pClose = (hx, hz) => [[hx + 0.35, 2.8, hz + 4.0], [hx - 0.5, 2.85, hz], 40, 0, [hx + 0.35, 2.75, hz + 3.8], [hx - 0.5, 2.85, hz], 40, 0];
const pBoard = () => [[1.2, 1.7, 0.8], [0.9, 1.3, -3.0], 50, 0, [1.2, 1.65, 0.6], [0.9, 1.3, -3.0], 50, 0];
const pGroup = (hx, hz) => [[0.5, 2.4, 6.2], [hx, 1.2, hz], 58, 0, [0.4, 2.35, 5.9], [hx, 1.2, hz], 58, 0];
const pPushIn = () => [[2.4, 1.8, 6.0], [-0.3, 1.4, 0.5], 52, 0, [0.9, 2.0, 4.2], [-0.3, 1.4, 0.5], 48, 0];
// Office (OX=32): desk (32,0,0.6); wall z=-2.5; rate board (29.4,1.6,-2.28).
const oWide = () => [[35.6, 1.7, 6.2], [32, 0.8, -1], 52, 0, [35.4, 1.65, 5.8], [32, 0.8, -1], 52, 0];
const oMed = () => [[34.1, 1.85, 4.3], [31.9, 1.2, 0.5], 48, 0, [34.0, 1.8, 4.1], [31.9, 1.2, 0.5], 48, 0];
const oClose = () => [[32.35, 2.8, 5.3], [32.35, 2.85, 0.9], 40, 0, [32.35, 2.75, 5.1], [32.35, 2.85, 0.9], 40, 0];
const oTable = () => [[33.8, 1.8, 3.6], [31.9, 0.9, 0.7], 52, 0, [33.7, 1.75, 3.4], [31.9, 0.9, 0.7], 52, 0];
const oBoard = () => [[29.4, 1.65, 2.6], [29.4, 1.55, -2.3], 48, 0, [29.4, 1.6, 2.4], [29.4, 1.55, -2.3], 48, 0];
const oSign = () => [[29.6, 1.9, 3.6], [31.6, 0.9, 0.7], 46, 0, [29.7, 1.85, 3.4], [31.6, 0.9, 0.7], 46, 0];
// Site (SX=-32): building front z=-5.2 (top ~6.6); final board (-29.4,1.35,-0.6);
// keys board (-34.6,1.35,-0.6); pit (-32,0,-3.0).
const sWide = () => [[-28.6, 2.0, 5.4], [-31.5, 1.4, -2], 52, 0, [-28.8, 1.95, 5.0], [-31.5, 1.4, -2], 52, 0];
const sMed = (hx, hz) => [[hx + 2.1, 1.8, hz + 2.6], [hx, 1.3, hz], 48, 0, [hx + 2.0, 1.75, hz + 2.4], [hx, 1.3, hz], 48, 0];
const sClose = (hx, hz) => [[hx + 0.9, 2.8, hz + 4.4], [hx, 2.85, hz], 40, 0, [hx + 0.9, 2.75, hz + 4.2], [hx, 2.85, hz], 40, 0];
const sBuild = () => [[-28.0, 2.4, 6.0], [-32, 2.5, -5.2], 54, 0, [-28.2, 2.3, 5.6], [-32, 2.5, -5.2], 54, 0];
const sPlates = () => [[-32, 1.8, 2.5], [-32, 1.6, -5.2], 48, 0, [-32, 1.75, 2.3], [-32, 1.6, -5.2], 48, 0];
const sKeys = () => [[-34.6, 1.6, 2.6], [-34.6, 1.3, -0.6], 50, 0, [-34.6, 1.55, 2.4], [-34.6, 1.3, -0.6], 50, 0];
const sBoard = () => [[-29.4, 1.6, 2.6], [-29.4, 1.3, -0.6], 50, 0, [-29.4, 1.55, 2.4], [-29.4, 1.3, -0.6], 50, 0];
const sPaper = () => [[-30.0, 2.0, 4.6], [-31.2, 1.5, 0.8], 42, 0, [-30.1, 1.95, 4.4], [-31.2, 1.5, 0.8], 42, 0];
const sFinal = () => [[-30.1, 2.2, 7.5], [-30.1, 1.3, -0.4], 56, 0, [-30.1, 2.15, 7.1], [-30.1, 1.3, -0.4], 56, 0];
// SIGNATURE SHOT (s16b): top-down / aerial pull-back over the finished building + plot.
const sAerial = () => [[-27.5, 10, 9.5], [-31.5, 1.2, -1.5], 55, 0, [-26.5, 11.5, 10.5], [-31.5, 1.2, -1.5], 55, 0];

export const CAMS = {
  // L1 — hook: khaali plot se chaar makaan.
  s01a: pWide(),            // wide: empty plot + boundary wall + ₹1 CRORE board
  s01b: pBoard(),           // crore board reveal: "₹1 CRORE / PLOT"
  // L2 — ek crore ka plot, saal bhar khaali. ONE shot: slow push-in.
  s02a: pPushIn(),          // medium-wide → medium-close, hero looks over his plot
  // L3 — khariddaar: bech do. TWO shots: buyer offers → hero thinks.
  s03a: pGroup(0, 1.2),     // buyer offers, hero still, thinking
  s03b: pClose(0, 1.2),     // hero close-up — bechun ya na bechun?
  // L4 — ek sawal jo koi nahi poochhta. ONE shot: close-up, the question forms.
  s04a: pClose(0, 1.2),     // hero wonder close-up
  // L5 — is zameen par kitne flat banenge? Office, hero asks the builder.
  s05a: oMed(),             // hero asks, builder listens across the desk
  s05b: oClose(),           // hero close-up — the pivot question lands
  // L6 — builder: dus flat, paintalis lakh ke.
  s06a: oBoard(),           // rate board: "10 FLAT / ₹45 LAKH EACH"
  s06b: oMed(),             // builder explains, arm up
  // L7 — plot bechta nahi, builder ko de deta hai. Signing.
  s07a: oSign(),            // signs the agreement paper on the desk
  s07b: oWide(),            // handshake with the builder
  // L8 — ek rupaya nahi liya, kagaz par samjhauta.
  s08a: oTable(),           // agreement paper on the desk, pen beside it
  s08b: oClose(),           // hero proud close-up — ₹0, no money taken
  // L9 — ghar wale hase. Plot, family laughs.
  s09a: pGroup(0, 1.2),     // wife + neighbour laugh, hero still
  s09b: pClose(0, 1.2),     // hero pained close-up
  // L10 — mahine beet gaye, plot khuda pada, paisa nahi aaya. Site, dug pit.
  s10a: sWide(),            // dug foundation pit + earth piles, hero worried
  s10b: sMed(-32, 0.9),      // hero checks his empty pocket, nervous
  // L11 — ek din site par dus flat khade the. Building rises.
  s11a: sBuild(),           // floors rise one by one, workers at work
  s11b: sMed(-31.5, 0.5),   // hero smiles at the rising building
  // L12 — Joint Development, chaar flat malik ke hisse. Plates appear.
  s12a: sPlates(),          // flat-number plates 101/102/201/202 appear
  s12b: sClose(-32, 0.5),   // hero proud close-up
  // L13 — ek rehne ko, ek behen ke naam, do kiraye par. Keys appear.
  s13a: sKeys(),            // "4 CHABIYAN" board + 4 gold keys on the table
  s13b: sMed(-31.5, 0.9),   // builder hands over, hero smiles
  // L14 — teen cheezein kagaz me likhwayi thi. TWO shots: paper → hero+builder.
  s14a: oTable(),           // hero points at the paper's three lines
  s14b: oMed(),             // hero + builder, the safeguards hold
  // L15 — tum bhi poochho. Site, hero holds the agreement up.
  s15a: sMed(-31.5, 0.5),   // hero + finished building behind
  s15b: sPaper(),           // held agreement paper close-up, face clear
  // L16 — plot becha nahi, chaar makaan, ek crore assi lakh ke. Finale.
  s16a: sFinal(),           // hero + final board in one frame: "4 MAKAN / ₹1.8 CRORE"
  s16b: sAerial(),          // SIGNATURE: top-down pull-back over the building + plot
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (owner) per shot: pos (WORLD), scale, expr, arms ----------
// walk: [x1,z1] — shot ke u se (x,z) se (x1,z1) tak chalta hai.
export const HERO = {
  s01a: { x: 0, z: 2.0, s: 1.0, expr: 'smile', R: 'hang', L: 'hang', walk: [0.6, 0.8] },
  s01b: { x: 0.5, z: -2.2, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s02a: { x: 0, z: 0.8, s: 1.0, expr: 'smile', R: 'hip', L: 'hip' },
  s03a: { x: 0.1, z: 1.0, s: 1.0, expr: 'neutral', R: 'cheek', L: 'hang' },
  s03b: { x: 0, z: 1.2, s: 2.0, expr: 'wonder', R: 'cheek', L: 'hang' },
  s04a: { x: 0, z: 1.2, s: 2.0, expr: 'wonder', R: 'up', L: 'hang' },
  s05a: { x: 33.8, z: 1.8, s: 1.0, expr: 'wonder', R: 'point', L: 'hang', walk: [32.0, 0.9] },
  s05b: { x: 32.0, z: 0.9, s: 2.0, expr: 'wonder', R: 'hang', L: 'hang' },
  s06a: { x: 30.4, z: 0.2, s: 1.0, expr: 'wonder', R: 'point', L: 'hang' },
  s06b: { x: 32.0, z: 0.9, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s07a: { x: 32.0, z: 0.9, s: 1.0, expr: 'neutral', R: 'belly', L: 'hang' },
  s07b: { x: 32.0, z: 0.9, s: 1.0, expr: 'smile', R: 'belly', L: 'hang' },
  s08a: { x: 32.0, z: 0.9, s: 1.0, expr: 'stern', R: 'belly', L: 'hang' },
  s08b: { x: 32.0, z: 0.9, s: 2.0, expr: 'proud', R: 'hang', L: 'hang' },
  s09a: { x: 0, z: 1.0, s: 1.0, expr: 'pained', R: 'hang', L: 'hang' },
  s09b: { x: 0, z: 1.2, s: 2.0, expr: 'pained', R: 'hang', L: 'hang' },
  s10a: { x: -31.2, z: 0.3, s: 1.0, expr: 'nervous', R: 'hang', L: 'hang' },
  s10b: { x: -32.0, z: 0.9, s: 1.0, expr: 'nervous', R: 'belly', L: 'hang' },
  s11a: { x: -30.5, z: -1.5, s: 1.0, expr: 'wonder', R: 'up', L: 'hang', walk: [-31.8, -0.2] },
  s11b: { x: -31.5, z: 0.5, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s12a: { x: -32.0, z: 0.5, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s12b: { x: -32.0, z: 0.5, s: 2.0, expr: 'smile', R: 'hang', L: 'hang' },
  s13a: { x: -33.5, z: 0.3, s: 1.0, expr: 'smile', R: 'point', L: 'hang', walk: [-32.8, 0.6] },
  s13b: { x: -32.0, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s14a: { x: 32.0, z: 0.9, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s14b: { x: 32.0, z: 0.9, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s15a: { x: -31.5, z: 0.5, s: 1.0, expr: 'smile', R: 'point', L: 'hang', walk: [-31.0, 0.9] },
  s15b: { x: -31.2, z: 0.8, s: 1.0, expr: 'smile', R: 'up', L: 'hang' },
  s16a: { x: -30.8, z: 0.2, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s16b: { x: -32.0, z: -1.0, s: 1.0, expr: 'smile', R: 'up', L: 'up' },
};

// ---------- CAST (hero ke alawa) — WORLD coords ----------
export const CAST = {
  s03a: [
    { who: 'buyer', x: -0.8, z: 1.6, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s05a: [
    { who: 'builder', x: 32.5, z: 0.5, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s06a: [
    { who: 'builder', x: 30.8, z: -0.6, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  ],
  s06b: [
    { who: 'builder', x: 33.0, z: 0.9, s: 1.0, expr: 'smile', R: 'up', L: 'hang' },
  ],
  s07b: [
    { who: 'builder', x: 33.0, z: 0.9, s: 1.0, expr: 'smile', R: 'belly', L: 'hang' },
  ],
  s09a: [
    { who: 'wife', x: -0.8, z: 1.5, s: 1.0, expr: 'laugh', R: 'point', L: 'hang' },
    { who: 'neighbour1', x: 0.75, z: 2.0, s: 1.0, expr: 'laugh', R: 'hang', L: 'hang' },
  ],
  s11a: [
    { who: 'worker1', x: -33.5, z: -2.0, s: 1.0, expr: 'neutral', R: 'lift', L: 'hang', x2: -32.5, z2: -1.0 },
    { who: 'worker2', x: -30.5, z: -2.5, s: 1.0, expr: 'neutral', R: 'lift', L: 'hang', x2: -31.5, z2: -1.2 },
  ],
  s13b: [
    { who: 'builder', x: -31.0, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s14a: [
    { who: 'builder', x: 32.6, z: 0.6, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  ],
  s14b: [
    { who: 'builder', x: 33.0, z: 0.9, s: 1.0, expr: 'smile', R: 'belly', L: 'hang' },
  ],
  s16b: [
    { who: 'builder', x: -34.2, z: 1.0, s: 0.95, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'wife', x: -29.8, z: 1.0, s: 0.95, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'worker1', x: -33.5, z: 3.5, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -32.5, z2: 3.5 },
  ],
};

// Boards visible only in their own shots (number kabhi pehle reveal na ho).
// The ₹1 CRORE board is the plot's permanent sign — visible in every plot shot.
export const BOARD_SHOTS = {
  crore: ['s01a', 's01b', 's02a', 's03a', 's04a', 's09a', 's09b'],
  rate: ['s06a', 's06b'],
  final: ['s16a'],
  keys: ['s13a', 's16a'],
};
// Per-shot props (main.js toggles): agreement paper on the desk, held paper
// (spine — held up L15, in hero's hand L16).
export const PROP_SHOTS = {
  agreeDesk: ['s07a', 's07b', 's08a', 's14a'],
  heldPaper: ['s15b', 's16a'],
};
