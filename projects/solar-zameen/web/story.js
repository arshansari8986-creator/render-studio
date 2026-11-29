// "Solar Zameen" — FULL story (L1–L16, 44.73 s, 28 shots, 1342f @30fps).
// GULLAK PACE (fresh research 2026-11-29, supersedes the old ≤1.5s rule):
// cut har ~2–3 sec, shot ~2s; zyada tar STATIC medium + slow push-in,
// orbit/handheld/whip-pan NAHI. Ek signature shot: L16 top-down aerial
// pull-back over the whole field. Shot boundaries from REAL Jovial voice
// word timings (audio/word_timings.json). Sets: field (origin 0,0,0) +
// house courtyard (origin +32,0,0) + meter/substation (origin -32,0,0).
// Boards ONLY — NO captions. Hero numbers: "₹1.5 LAKH / SAAL" (field, L1),
// "₹30,000 / ACRE / SAAL" (field, L13), "PM-KUSUM — DISCOM SE POOCHHO"
// (house, L15), "25 SAAL / ₹37.5 LAKH" (field, L16).
// LIVING TALLY: meter dial ticking up (L11) + rent envelopes stacking (L14) +
// final board (L16) + plot flags marking the 5 acres (L3). SPINE: the LEASE
// PAPER (cream + red seal) — signed L7, held up L15, in hero's hand L16.
// Hero NEVER speaks dialogue (voiceover); mouth stays closed, expression acts.
// Env: morning (L1–4) → day (L5–10) → evening (L11–16).
// Colour-coded locations: FIELD dry gold/brown + black panels; HOUSE warm
// brick/terracotta; SUBSTATION cool blue-grey (concrete pad + grey steel).
// Close-up recipe (LAYOUT LOCK): s=2.0, camera ~4.4 in front at face height
// (~2.6), fov 40 — whole face with margin. No expression morph in engine
// (toon.js has no expr blend) — expression changes per shot.
// COORDS: HERO + CAST + CAMS are ALL in WORLD coords.
import { clamp } from './motion.js';

export const FPS = 30;

// ---------- LINES: [line, startSec, endSec, set, env] ----------
// PHASE B (real): windows from audio/word_timings.json on voice_final.wav
// (44.73 s, 1342f). Gaps between lines (L10→L11 0.26s, L12→L13 0.46s,
// L13→L14 0.38s) are covered by the OUTGOING shot holding — shot generation
// below extends each line to the next line's start, last line to 1342f.
export const LINES = [
  [1, 0.00, 3.06, 'field', 'morning'],
  [2, 3.06, 5.74, 'field', 'morning'],
  [3, 5.74, 8.28, 'field', 'morning'],
  [4, 8.28, 10.54, 'field', 'morning'],
  [5, 10.54, 13.24, 'house', 'day'],
  [6, 13.24, 16.02, 'house', 'day'],
  [7, 16.02, 18.22, 'house', 'day'],
  [8, 18.22, 21.14, 'field', 'day'],
  [9, 21.14, 24.16, 'field', 'day'],
  [10, 24.16, 26.24, 'house', 'day'],
  [11, 26.50, 29.10, 'meter', 'evening'],
  [12, 29.10, 31.94, 'meter', 'evening'],
  [13, 32.40, 34.72, 'field', 'evening'],
  [14, 35.10, 37.64, 'house', 'evening'],
  [15, 37.64, 40.56, 'house', 'evening'],
  [16, 40.56, 44.50, 'field', 'evening'],
];
// Shots per line (Gullak pace: 1–2 per line, ~2s each; 4 single-shot lines
// are continuous actions — L2 push-in 2.67s, L3 walk+count 2.53s, L4 group
// walk-past 2.27s, L14 envelope stack 2.53s — all inside the 2–3s cut pace).
const SHOTS_PER_LINE = { 1: 2, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2, 10: 2, 11: 2, 12: 2, 13: 2, 14: 1, 15: 2, 16: 2 };

const SUF = ['a', 'b', 'c', 'd'];
export const TOTAL_FRAMES = 1342;
export const SHOTS = [];
for (let li = 0; li < LINES.length; li++) {
  const [ln, s0, s1, set, env] = LINES[li];
  const a = Math.round(s0 * FPS);
  // extend to the next line's start (gap = outgoing shot holds) or to 1342f.
  const b = li + 1 < LINES.length ? Math.round(LINES[li + 1][1] * FPS) : TOTAL_FRAMES;
  const n = SHOTS_PER_LINE[ln];
  for (let i = 0; i < n; i++) {
    const sa = a + Math.round((b - a) * i / n), sb = a + Math.round((b - a) * (i + 1) / n);
    SHOTS.push([`s${String(ln).padStart(2, '0')}${SUF[i]}`, sa, sb, set, env, ln]);
  }
}
export const TOTAL = SHOTS[SHOTS.length - 1][2];
// Per-shot set overrides: L12 cuts between the meter pole and the panel field,
// so its first shot lives in the field (line set is only the default).
const SET_OVERRIDES = { s12a: 'field' };
for (const s of SHOTS) if (SET_OVERRIDES[s[0]]) s[3] = SET_OVERRIDES[s[0]];
const SHOTMAP = {};
SHOTS.forEach(([id, a, b, set, env, ln]) => { SHOTMAP[id] = { id, a, b, set, env, line: ln, len: b - a }; });
export const shotAt = (f) => {
  for (const [id, a, b] of SHOTS) if (f >= a && f < b) { const s = SHOTMAP[id]; return { ...s, u: clamp((f - a) / s.len) }; }
  const s = SHOTMAP[SHOTS[SHOTS.length - 1][0]]; return { ...s, u: 1 };
};
// Frame spans the main.js dynamic props read directly (install / meter / envelopes).
// Real windows: install L8 18.22–21.14, meter L11 26.50–29.10,
// envelopes L14 35.10–37.64, calendar L10 24.16–26.24.
export const SPANS = {
  install: [Math.round(18.22 * FPS), Math.round(21.14 * FPS)],
  meter: [Math.round(26.50 * FPS), Math.round(29.10 * FPS)],
  envelopes: [Math.round(35.10 * FPS), Math.round(37.64 * FPS)],
  calendar: [Math.round(24.16 * FPS), Math.round(26.24 * FPS)],
};

// ---------- CAMERA PRESETS (world coords) ----------
// Each returns [pos0, look0, fov0, roll0, pos1, look1, fov1, roll1].
// Field: hero home (0,0,0.8); panel rows z -5..-21; hook board (5.2,1.35,-4.5).
const fWide = () => [[2.6, 2.1, 8.6], [0, 1.3, -5], 55, 0, [2.4, 2.0, 8.0], [0, 1.3, -5], 55, 0];
const fWalk = (hx, hz) => [[2.2, 1.8, 5.2], [hx, 1.2, hz], 50, 0, [2.0, 1.75, 4.8], [hx, 1.2, hz], 50, 0];
const fClose = (hx, hz) => [[hx + 0.35, 2.8, hz + 4.4], [hx, 2.85, hz], 40, 0, [hx + 0.35, 2.75, hz + 4.2], [hx, 2.85, hz], 40, 0];
const fLow = () => [[1.8, 0.7, 5.2], [0, 1.2, -4], 54, 0, [1.6, 0.65, 4.9], [0, 1.2, -4], 54, 0];
const fBoard = () => [[2.6, 1.6, 0.2], [2.6, 1.3, -3.2], 50, 0, [2.6, 1.55, 0.0], [2.6, 1.3, -3.2], 50, 0];
const fDetail = () => [[1.4, 1.3, 2.8], [0, 0.4, -0.6], 44, 0, [1.3, 1.25, 2.6], [0, 0.4, -0.6], 44, 0];
const fRows = () => [[-2.5, 1.5, 3.0], [0, 0.9, -10], 52, 0, [-2.3, 1.45, 2.7], [0, 0.9, -10], 52, 0];
const fGroup = (hx, hz) => [[0.5, 2.2, 9.5], [hx, 1.2, hz], 58, 0, [0.4, 2.15, 9.0], [hx, 1.2, hz], 58, 0];
const fPull = () => [[0, 3.2, 10.0], [0, 1.2, -8], 55, 0, [0, 4.5, 13.0], [0, 1.2, -8], 55, 0];
// Push-in (L2, single 80f shot): medium-wide → medium-close on the hero's
// wonder face. The ONE camera move in the video besides the L16 aerial.
const fPushIn = () => [[2.4, 1.7, 7.5], [0, 1.4, 0.5], 52, 0, [0.9, 2.0, 4.0], [0, 1.4, 0.5], 48, 0];
// Finale medium (s16a): hero + final board in ONE frame, slow push-in.
const fFinal = () => [[2.7, 1.7, 2.5], [2.1, 1.2, -3.0], 52, 0, [2.6, 1.65, 2.2], [2.1, 1.2, -3.0], 52, 0];
// SIGNATURE SHOT (s16b): top-down / aerial pull-back over the whole solar
// field at golden hour — the final frame, hook ki image dobara.
const fAerial = () => [[0, 26, 8], [0, 0, -4], 55, 0, [0, 34, 14], [0, 0, -4], 55, 0];
// House (HX=32): table (32,0,0.6); wall z=-2.5; door (33.8,0,-2.5); calendar (30.4,1.7,-2.45).
const hWide = () => [[35.6, 1.7, 6.2], [32, 0.8, -1], 52, 0, [35.4, 1.65, 5.8], [32, 0.8, -1], 52, 0];
const hMed = () => [[33.9, 1.8, 3.9], [32, 1.2, 0.5], 48, 0, [33.8, 1.75, 3.7], [32, 1.2, 0.5], 48, 0];
const hClose = () => [[32.35, 2.8, 5.3], [32.35, 2.85, 0.9], 40, 0, [32.35, 2.75, 5.1], [32.35, 2.85, 0.9], 40, 0];
const hTable = () => [[33.4, 1.7, 2.9], [32, 0.9, 0.6], 44, 0, [33.3, 1.65, 2.7], [32, 0.9, 0.6], 44, 0];
const hBoard = () => [[29.4, 1.65, 2.6], [29.4, 1.55, -2.3], 48, 0, [29.4, 1.6, 2.4], [29.4, 1.55, -2.3], 48, 0];
const hDoor = () => [[34.6, 1.8, 4.4], [33.6, 1.2, -2.4], 48, 0, [34.5, 1.75, 4.2], [33.6, 1.2, -2.4], 48, 0];
// Refusal (s05a): wide enough for buyer (30.8) + hero (32.0) + cash.
// Looked DOWN so the roof underside stays out of the frame top.
const hRefuse = () => [[34.5, 1.7, 4.6], [31.4, 0.8, 0.6], 50, 0, [34.4, 1.65, 4.4], [31.4, 0.8, 0.6], 50, 0];
// Signing (s07a): from the front-left so the paper (31.3) shows left of the hero.
const hSign = () => [[30.0, 1.7, 3.2], [32.0, 0.8, 0.6], 46, 0, [30.1, 1.65, 3.0], [32.0, 0.8, 0.6], 46, 0];
// Meter (MX=-32): pole (-32,0,-1); meter box (-32,1.5,-0.82); transformer (-29.5,0,-3.5).
const mWide = () => [[-28.6, 2.0, 5.4], [-31.5, 1.4, -2], 52, 0, [-28.8, 1.95, 5.0], [-31.5, 1.4, -2], 52, 0];
const mMed = () => [[-29.9, 1.8, 3.1], [-32, 1.3, -1], 48, 0, [-30.0, 1.75, 2.9], [-32, 1.3, -1], 48, 0];
const mDial = () => [[-32, 1.6, 1.3], [-32, 1.5, -0.85], 40, 0, [-32, 1.58, 1.1], [-32, 1.5, -0.85], 40, 0];
const mClose = () => [[-31.1, 2.8, 4.7], [-31.1, 2.85, 0.3], 40, 0, [-31.1, 2.75, 4.5], [-31.1, 2.85, 0.3], 40, 0];
const mPole = () => [[-28.0, 2.2, 4.5], [-30.5, 2.5, -3.5], 50, 0, [-28.2, 2.1, 4.2], [-30.5, 2.5, -3.5], 50, 0];
// Meter hero (s11b): off-axis so BOTH the hero (x -32.2) and the dial
// (x -32, z -0.85) stay in frame — hero right, dial left.
const mHero = () => [[-29.7, 2.2, 3.5], [-31.9, 1.8, -0.3], 44, 0, [-29.8, 2.15, 3.3], [-31.9, 1.8, -0.3], 44, 0];

export const CAMS = {
  // L1 — hook: banjar zameen, dedh lakh.
  s01a: fWide(),            // wide: barren field + panel rows + board in the distance
  s01b: fBoard(),           // hook board reveal: "₹1.5 LAKH / SAAL"
  // L2 — na kheti, solar se kamai. ONE shot: slow push-in to the wonder face.
  s02a: fPushIn(),          // medium-wide → medium-close, hero looks up, wonder
  // L3 — paanch acre khaali. ONE shot: boundary walk, counting the plot flags.
  s03a: fWalk(-1.0, 1.2),   // walks the flagged boundary, counting on fingers
  // L4 — gaon wale: iska kuch nahi hoga. ONE shot: neighbours walk past.
  s04a: fGroup(0, 1.2),     // neighbours walk past, hero still, pained
  // L5 — bechne se mana. Courtyard, cash refused.
  s05a: hRefuse(),          // buyer holds out cash, hero palm-push
  s05b: hClose(),           // hero stern close-up, head shake
  // L6 — bechta to ek baar milta, phir kuch nahi.
  s06a: hMed(),             // fist closes, then empty palm opens
  s06b: hWide(),            // buyer walks away through the doorway, hero watches
  // L7 — kiraye par de deta hai. Signing + handshake (lease paper = spine).
  s07a: hSign(),            // signs the lease paper on the table
  s07b: hWide(),             // handshake with company man
  // L8 — company aati hai, panel lagne lagte hain.
  s08a: fWide(),            // rows rising, installers at work
  s08b: fWalk(0.6, -1.2),   // installer bolting, hero reaching toward the row
  // L9 — log bole: bijli kaise banegi. Neighbours laugh.
  s09a: fGroup(0, -1.5),    // neighbours point + laugh at the panels
  s09b: fClose(0, -2.0),    // hero unfazed close-up
  // L10 — mahine beet gaye, ek rupaya nahi aaya. (set: house — pocket + calendar)
  s10a: hClose(),           // empty pocket close-up, worried
  s10b: hMed(),             // calendar pages flip (house wall)
  // L11 — meter chalna shuru ho gaya.
  s11a: mDial(),            // dial macro: numbers ticking up
  s11b: mHero(),            // hero smiles at the meter, dial visible beside him
  // L12 — DISCOM se samjhauta, panel hi fasal.
  s12a: fWalk(0, -2.6),     // hand along a panel row like stroking a crop (on the path)
  s12b: mPole(),            // DISCOM pole + transformer + humming wires
  // L13 — har acre tees hazaar kiraya.
  s13a: fBoard(),           // rent board: "₹30,000 / ACRE / SAAL"
  s13b: fWalk(0, -2.5),     // walks the rows on the path, touching each frame
  // L14 — saal bhar me dedh lakh ghar aate hain. ONE shot: envelopes stack 1→5.
  s14a: hTable(),           // envelopes stack on the table, hero counts them
  // L15 — PM-KUSUM: DISCOM se poochho.
  s15a: hBoard(),           // PM-KUSUM board whole
  s15b: hMed(),             // hero holds the lease paper up toward camera
  // L16 — pachees saal, saintees lakh pachaas hazaar. Golden hour finale.
  s16a: fFinal(),           // hero + final board in one frame: "25 SAAL / ₹37.5 LAKH"
  s16b: fAerial(),          // SIGNATURE: top-down pull-back over the whole field
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (farmer) per shot: pos (WORLD), scale, expr, arms ----------
// walk: [x1,z1] — shot ke u se (x,z) se (x1,z1) tak chalta hai.
// FEEL FIX (2026-11-30): hero HAR shot me kuch KARE — khada hokar bolna = fail.
// Har shot ka arm pose uski beat ki action hai (reach/up/hip/point/tilt).
export const HERO = {
  s01a: { x: -1.5, z: 2.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', walk: [0.5, 0.8] },
  s01b: { x: 1.2, z: -2.6, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s02a: { x: 0, z: 0.8, s: 1.0, expr: 'wonder', R: 'up', L: 'hang' },
  s03a: { x: -2.5, z: 2.0, s: 1.0, expr: 'relief', R: 'up', L: 'hang', walk: [-0.5, 1.0] },
  s04a: { x: 0, z: 1.2, s: 1.0, expr: 'pained', R: 'hang', L: 'belly' },
  s05a: { x: 32.0, z: 0.9, s: 1.0, expr: 'stern', R: 'shield', L: 'hang' },
  s05b: { x: 32.0, z: 0.9, s: 2.0, expr: 'stern', R: 'hang', L: 'hang', tilt: 1 },
  s06a: { x: 32.0, z: 0.9, s: 1.0, expr: 'relief', R: 'reach', L: 'hang' },
  s06b: { x: 32.0, z: 0.9, s: 1.0, expr: 'pained', R: 'hip', L: 'hang' },
  s07a: { x: 32.0, z: 0.9, s: 1.0, expr: 'neutral', R: 'belly', L: 'reach' },
  s07b: { x: 32.0, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s08a: { x: 0, z: -1.5, s: 1.0, expr: 'smile', R: 'hip', L: 'hip' },
  s08b: { x: 1.2, z: -1.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s09a: { x: 0, z: -2.0, s: 1.0, expr: 'stern', R: 'hip', L: 'hip' },
  s09b: { x: 0, z: -2.0, s: 2.0, expr: 'stern', R: 'hang', L: 'hang', tilt: -1 },
  s10a: { x: 32.0, z: 0.9, s: 2.0, expr: 'nervous', R: 'belly', L: 'hang' },
  s10b: { x: 32.0, z: 0.9, s: 1.0, expr: 'pained', R: 'hang', L: 'hang', tilt: 1 },
  s11a: { x: -31.2, z: 0.3, s: 1.0, expr: 'wonder', R: 'reach', L: 'hang' },
  s11b: { x: -32.2, z: 0.3, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s12a: { x: 1.2, z: -2.6, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s12b: { x: -30.5, z: -1.5, s: 1.0, expr: 'smile', R: 'up', L: 'hang' },
  s13a: { x: 1.2, z: -2.6, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s13b: { x: -1.0, z: -2.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang', walk: [1.0, -3.5] },
  s14a: { x: 32.0, z: 0.9, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s15a: { x: 32.0, z: 0.9, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s15b: { x: 32.6, z: 0.9, s: 1.0, expr: 'smile', R: 'hang', L: 'up' },
  s16a: { x: 1.6, z: -2.6, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s16b: { x: 0, z: -2.0, s: 1.0, expr: 'smile', R: 'up', L: 'up' },
};

// ---------- CAST (hero ke alawa) — WORLD coords ----------
export const CAST = {
  s01a: [
    { who: 'walkman', x: -1.5, z: -1.0, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -0.5, z2: -1.5 },
    { who: 'walkaunty', x: 1.2, z: -0.5, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: 0.6, z2: -1.0 },
  ],
  s02a: [
    { who: 'installer1', x: -1.8, z: -3.2, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  ],
  s03a: [
    { who: 'walkman', x: -2.5, z: 0.5, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -1.5, z2: 0.0 },
  ],
  s04a: [
    { who: 'neighbour1', x: -1.0, z: 1.6, s: 1.0, expr: 'grin', R: 'hang', L: 'hang', x2: -1.8, z2: 2.0 },
    { who: 'neighbour2', x: 1.6, z: 1.6, s: 1.0, expr: 'grin', R: 'hang', L: 'hang', x2: 2.4, z2: 2.0 },
  ],
  s05a: [
    { who: 'buyer', x: 30.8, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  ],
  s06b: [
    { who: 'buyer', x: 31.5, z: 0.9, s: 1.0, expr: 'pained', R: 'hang', L: 'hang', x2: 33.0, z2: -1.0 },
  ],
  s07b: [
    { who: 'companym', x: 33.0, z: 0.9, s: 1.0, expr: 'smile', R: 'belly', L: 'hang' },
  ],
  s08a: [
    { who: 'installer1', x: -3.0, z: -5.0, s: 1.0, expr: 'neutral', R: 'lift', L: 'hang' },
    { who: 'installer2', x: 3.0, z: -7.0, s: 1.0, expr: 'neutral', R: 'lift', L: 'hang' },
  ],
  s08b: [
    { who: 'installer1', x: 0.2, z: -1.2, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  ],
  s09a: [
    { who: 'neighbour1', x: -1.2, z: -1.0, s: 1.0, expr: 'laugh', R: 'point', L: 'hang' },
    { who: 'neighbour2', x: 1.4, z: -1.0, s: 1.0, expr: 'laugh', R: 'point', L: 'hang' },
  ],
  s12b: [
    { who: 'installer1', x: -29.0, z: -1.0, s: 1.0, expr: 'neutral', R: 'up', L: 'hang' },
  ],
  s13b: [
    { who: 'walkman', x: -1.8, z: -1.5, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -0.8, z2: -2.5 },
  ],
  s14a: [], // hero + envelope stack only — companym was cut at the right edge in hTable
  s15b: [], // hero + held paper only — companym would be cut at the right edge in hMed
  s16b: [
    { who: 'neighbour1', x: -2.2, z: 1.0, s: 0.95, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'neighbour2', x: 2.2, z: 1.0, s: 0.95, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'walkman', x: -2.0, z: 3.5, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -1.0, z2: 3.5 },
  ],
};

// Boards visible only in their own shots (number kabhi pehle reveal na ho).
export const BOARD_SHOTS = {
  hook: ['s01a', 's01b'],
  rent: ['s13a'],
  pmkusum: ['s15a', 's15b'],
  final: ['s16a'],
};
// Per-shot props (main.js toggles): cash in buyer's hand, lease paper on table,
// held lease paper (spine — held up L15, in hero's hand L16),
// calendar on the house wall, meter dial — all driven by shot id here.
export const PROP_SHOTS = {
  cash: ['s05a'], // FEEL FIX 2026-11-30: s06a me buyer ja chuka — uska cash hawa me latka + left edge kata dikhta tha; ab sirf s05a (buyer ke haath me)
  leasePaper: ['s07a', 's07b'],
  heldPaper: ['s15b', 's16a'],
  calendar: ['s10b'],
};
