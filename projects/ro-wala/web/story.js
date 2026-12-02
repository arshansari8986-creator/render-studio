// "RO Wala" — FULL story (L1–L25, 69.63 s, 18 shots, 2089f @30fps).
// PURANA TARIKA (Mirror kit) + Gullak Short craft: hook = ajeeb kaam (muft me paani
// jaanchta hai), shak, notice, dialogue, pehli galti + "us din se niyam", hisaab ant
// me (2-3 line), aakhri twist (uske ghar me RO nahi — matka). NO CAPTIONS (user order
// 2 Dec). NO number boards — numbers ONLY as objects (TDS machine screen, filter in
// hand, cash note in hand). ONE colour: halka neela (water blue) + safed, Gullak-like
// grading — NOT rainbow, NOT brown-brick-orange. Cameras STATIC locked-off, angle
// variety per shot (front / high / low / left / right). Shot boundaries from voice
// word counts (tts_input_v2.txt, 309 words, contiguous 0.00 -> 69.63).
// Sets: GHAR1 (0, neela-safed) + DUKAAN (+32, halka neela-grey) + GHAR2 (-32, aqua) +
// SADAK (+64, khula aasmaan) + GHARHERO (-64, safed-neela).
// COORDS: HERO + CAST + CAMS are ALL in WORLD coords.
import { clamp } from './motion.js';

export const FPS = 30;

// ---------- LINES: [line, startSec, endSec, set, env] ----------
// From voice word counts (309 words / 69.63 s), contiguous, first 0.0, last 69.63.
export const LINES = [
  [1, 0.00, 2.25, 'ghar1', 'morning'],
  [2, 2.25, 4.28, 'ghar1', 'morning'],
  [3, 4.28, 6.08, 'ghar1', 'morning'],
  [4, 6.08, 9.46, 'sadak', 'morning'],
  [5, 9.46, 10.82, 'sadak', 'morning'],
  [6, 10.82, 12.84, 'sadak', 'day'],
  [7, 12.84, 15.55, 'sadak', 'day'],
  [8, 15.55, 18.25, 'dukaan', 'day'],
  [9, 18.25, 19.83, 'dukaan', 'day'],
  [10, 19.83, 22.31, 'ghar1', 'day'],
  [11, 22.31, 25.01, 'ghar1', 'day'],
  [12, 25.01, 27.49, 'ghar2', 'day'],
  [13, 27.49, 30.65, 'ghar2', 'day'],
  [14, 30.65, 34.25, 'ghar2', 'day'],
  [15, 34.25, 35.60, 'ghar1', 'day'],
  [16, 35.60, 37.63, 'ghar1', 'day'],
  [17, 37.63, 41.91, 'ghar1', 'day'],
  [18, 41.91, 46.19, 'ghar2', 'day'],
  [19, 46.19, 49.57, 'ghar1', 'day'],
  [20, 49.57, 52.95, 'ghar2', 'day'],
  [21, 52.95, 55.88, 'dukaan', 'day'],
  [22, 55.88, 59.94, 'sadak', 'day'],
  [23, 59.94, 61.29, 'sadak', 'day'],
  [24, 61.29, 66.25, 'gharHero', 'day'],
  [25, 66.25, 69.63, 'gharHero', 'day'],
];
// Shots: [id, firstLine, lastLine] — each shot stays in ONE set, 2.25–5.41 s.
const SHOT_DEFS = [
  ['s01a', 1, 1], ['s02a', 2, 3], ['s03a', 4, 5], ['s04a', 6, 7],
  ['s05a', 8, 9], ['s06a', 10, 11], ['s07a', 12, 12], ['s08a', 13, 13],
  ['s09a', 14, 14], ['s10a', 15, 16], ['s11a', 17, 17], ['s12a', 18, 18],
  ['s13a', 19, 19], ['s14a', 20, 20], ['s15a', 21, 21], ['s16a', 22, 23],
  ['s17a', 24, 24], ['s18a', 25, 25],
];
export const TOTAL_FRAMES = 2089;
export const SHOTS = [];
for (const [id, l0, l1] of SHOT_DEFS) {
  const a = Math.round(LINES[l0 - 1][1] * FPS);
  const b = l1 === LINES.length ? TOTAL_FRAMES : Math.round(LINES[l1][1] * FPS);
  const set = LINES[l0 - 1][3], env = LINES[l0 - 1][4];
  SHOTS.push([id, a, b, set, env, l0]);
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

// ---------- CAMERA PRESETS (world coords) — ALL STATIC, ANGLE VARIETY ----------
// S(pos, look, fov): same pose twice → camFor returns a constant (locked-off).
// Angles: s01 front-close · s02 front-low · s03 HIGH · s04 LEFT side · s05 front-wide
// s06 front-medium-wide · s07 front-close · s08 close-up (ECU-ish) · s09 front-medium
// s10 LOW · s11 front-medium · s12 LOW-close · s13 front-close · s14 RIGHT side
// s15 front-close · s16 HIGH-ish · s17 front-medium · s18 front-close (bookend s01).
const S = (pos, look, fov) => [pos, look, fov, 0, pos, look, fov, 0];

export const CAMS = {
  // s01 — HOOK first frame: hero BIG centre, machine up, front eye-level close.
  s01a: S([0.3, 1.85, 4.6], [-0.2, 1.45, 0], 46),
  // s02 — machine dips into glass, front, slightly low + close. (Camera pulled
  // back + widened + look shifted left: the glass in the left hand was cut at
  // the left frame edge in the first stills.)
  s02a: S([0.2, 1.7, 4.9], [-0.3, 1.3, -0.2], 50),
  // s03 — street walk, HIGH angle looking down the lane. (Camera lowered +
  // closer so the hero is bigger; machine held UP from the first beat — at
  // 'hang' it was hidden behind his body from the high camera.)
  s03a: S([64.3, 2.9, 4.6], [64, 1.1, 0], 50),
  // s04 — shak: neighbours point, LEFT side angle. (Look lowered a touch —
  // the top 40% of the frame was empty sky.)
  s04a: S([60.5, 1.9, 3.0], [64, 1.2, -0.5], 50),
  // s05 — old dukaan, empty chair + phone, front wide. (Slight left angle so
  // the empty chair fits in the frame; the phone was hidden behind the hero.)
  s05a: S([31.0, 1.9, 5.5], [32.2, 1.2, -1.0], 54),
  // s06 — RO repair, front-medium-wide. (Was RIGHT side from x=2.8: the hero
  // was cut at the left edge for the first half of the shot and the RO unit —
  // the very thing being repaired — was almost entirely out of frame. The
  // RIGHT-side variety is kept by s14a.)
  s06a: S([0.5, 1.9, 4.8], [0.1, 1.3, -0.8], 52),
  // s07 — sweet water surprise, front close.
  s07a: S([-31.7, 1.9, 4.4], [-32, 1.5, 0], 46),
  // s08 — thinking, CLOSE-UP (hero ~70% of frame height).
  s08a: S([-31.8, 2.0, 3.4], [-32, 1.7, 0.3], 44),
  // s09 — dialogue "filter kab badalna hai?", front medium.
  s09a: S([-32.4, 1.9, 4.8], [-32, 1.4, -0.5], 48),
  // s10 — galti: filter badal diya, LOW angle.
  s10a: S([0.4, 1.1, 4.6], [0, 1.5, -0.3], 50),
  // s11 — angry graahak + hero pays from pocket, front medium.
  s11a: S([0.5, 1.9, 5.0], [0, 1.3, -0.8], 50),
  // s12 — niyam: machine <200, hand stops, LOW angle close.
  s12a: S([-32.2, 1.15, 4.2], [-32, 1.55, 0], 46),
  // s13 — TDS 80 clean glass, front close. (Camera pulled back + widened +
  // look shifted left: the glass in the left hand was cut at the left edge —
  // the painter's hand sits ~0.15 m further left than the prop math says.)
  s13a: S([0.3, 1.8, 5.0], [-0.45, 1.2, -0.3], 50),
  // s14 — TDS 800 dirty glass + BIS line, RIGHT side. (Camera pulled back +
  // look shifted further left: the glass was still at the frame edge.)
  s14a: S([-29.5, 1.9, 5.0], [-32.6, 1.3, -0.5], 50),
  // s15 — two filters in hand, front close. (Camera pulled back + widened +
  // look shifted left: both filters were at the frame edges.)
  s15a: S([32.3, 1.9, 5.0], [31.8, 1.4, -0.5], 50),
  // s16 — hisaab: counts notes, HIGH-ish front. (Camera lowered + closer:
  // from the old high angle the lane read as an empty dirt field.)
  s16a: S([64.3, 2.4, 4.6], [64, 1.2, 0], 52),
  // s17 — TWIST: matka, drinks from steel glass, front medium.
  s17a: S([-63.7, 1.9, 4.8], [-64, 1.3, -0.5], 50),
  // s18 — last line: machine up, front close (bookend of s01).
  s18a: S([-63.7, 1.85, 4.6], [-64, 1.45, 0], 46),
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO ("tum", water-blue shirt) — BEAT TRACKS ----------
// Har shot = 2-4 beats, beat har ~0.9 s. Beat: [u, x, z, R, L, expr, lift, tilt]
// x/z/lift/tilt beats ke beech LINEAR interpolate (har frame badlav);
// R/L/expr beat par switch. step = walk phase (legs beat par planted).
export const HERO = {
  // s01 hook — walk-in, machine up (reach+lift). End x 0.10 (centre).
  s01a: { s: 1.3, beats: [[0.00, -0.90, 0.60, 'reach', 'hang', 'smile', 0.2, 0], [0.50, -0.30, 0.50, 'reach', 'hang', 'grin', 0.7, -3], [1.00, 0.10, 0.45, 'reach', 'hang', 'grin', 1.0, 0]] },
  // s02 machine paani me daalo — dono haath (machine + glass), number dekho.
  s02a: { s: 1.3, beats: [[0.00, -0.50, 0.60, 'reach', 'reach', 'smile', 0.3, 0], [0.33, -0.20, 0.50, 'reach', 'reach', 'neutral', 0.8, -3], [0.66, 0.00, 0.45, 'reach', 'reach', 'neutral', 1.0, -5], [1.00, 0.15, 0.40, 'reach', 'hang', 'grin', 0.6, 0]] },
  // s03 street walk — machine held UP from the first beat (at 'hang' it was
  // hidden behind his body from the high camera), then the question.
  s03a: { s: 1.0, beats: [[0.00, 63.00, 2.00, 'reach', 'hang', 'smile', 0, 0], [0.33, 63.60, 1.30, 'reach', 'hang', 'smile', 0, -3], [0.66, 64.00, 0.70, 'reach', 'hang', 'shock', 0.5, 3], [1.00, 64.10, 0.50, 'reach', 'hang', 'shock', 0.9, 0]] },
  // s04 shak — neighbours bolte hain, hero shaant sunta hai.
  s04a: { s: 1.0, beats: [[0.00, 64.60, 0.50, 'hang', 'hang', 'neutral', 0, 0], [0.50, 64.30, 0.45, 'hang', 'hang', 'neutral', 0, -3], [1.00, 64.10, 0.40, 'hang', 'hang', 'smile', 0, 2]] },
  // s05 purani dukaan — intezaar, phir uth khada ho. (Hero shifted right so
  // he never walks through the empty chair at the left.)
  s05a: { s: 1.0, beats: [[0.00, 31.50, 0.80, 'hang', 'hang', 'neutral', 0, 0], [0.50, 31.80, 0.60, 'hang', 'hang', 'dazed', 0, -3], [1.00, 32.10, 0.40, 'hang', 'hang', 'smile', 0, 0]] },
  // s06 RO theek karo — machine RO ki taraf, graahak paani chakh ta hai.
  s06a: { s: 1.0, beats: [[0.00, -0.60, 0.70, 'reach', 'hang', 'smile', 0.3, 0], [0.33, -0.20, 0.40, 'reach', 'hang', 'neutral', 0.7, -3], [0.66, 0.10, 0.30, 'reach', 'hang', 'neutral', 1.0, -5], [1.00, 0.20, 0.25, 'reach', 'hang', 'grin', 0.8, 0]] },
  // s07 meetha paani — hairani, phir khushi.
  s07a: { s: 1.3, beats: [[0.00, -32.30, 0.60, 'reach', 'hang', 'shock', 0.4, 3], [1.00, -32.00, 0.45, 'reach', 'hang', 'grin', 0.8, -2]] },
  // s08 sochta hai — bada chehra, samajh wala expression (close-up).
  s08a: { s: 1.45, beats: [[0.00, -32.20, 0.60, 'hang', 'hang', 'neutral', 0, 4], [0.50, -32.00, 0.50, 'hang', 'hang', 'shock', 0, -4], [1.00, -31.90, 0.45, 'hang', 'hang', 'grin', 0, 0]] },
  // s09 dialogue — machine dikhao, "200 paar kare".
  s09a: { s: 1.1, beats: [[0.00, -32.40, 0.60, 'reach', 'hang', 'smile', 0.3, 0], [0.50, -32.10, 0.45, 'reach', 'hang', 'grin', 0.7, -3], [1.00, -32.00, 0.40, 'reach', 'hang', 'grin', 1.0, 0]] },
  // s10 galti — bina dekhe filter badal diya, nervous.
  s10a: { s: 1.2, beats: [[0.00, -0.50, 0.70, 'reach', 'hang', 'neutral', 0.3, 0], [0.50, -0.10, 0.40, 'reach', 'hang', 'nervous', 0.8, -3], [1.00, 0.10, 0.30, 'reach', 'hang', 'nervous', 1.0, -5]] },
  // s11 gussa graahak — hero jeb se paise deta hai (haar beat).
  s11a: { s: 1.1, beats: [[0.00, -0.40, 0.60, 'hang', 'hang', 'nervous', 0, 3], [0.33, -0.10, 0.45, 'reach', 'hang', 'pained', 0.5, -3], [0.66, 0.10, 0.35, 'reach', 'hang', 'pained', 0.8, -5], [1.00, 0.20, 0.30, 'reach', 'hang', 'pained', 1.0, 0]] },
  // s12 niyam — machine 200 se neeche, haath rokta hai (stern).
  s12a: { s: 1.3, beats: [[0.00, -32.30, 0.60, 'reach', 'hang', 'stern', 0.4, 3], [0.50, -32.00, 0.45, 'reach', 'hang', 'stern', 0.8, -3], [1.00, -31.90, 0.40, 'reach', 'hang', 'smile', 1.0, 0]] },
  // s13 TDS 80 — saaf glass, machine + glass dono haath.
  s13a: { s: 1.2, beats: [[0.00, -0.40, 0.60, 'reach', 'reach', 'smile', 0.4, 0], [0.50, -0.10, 0.45, 'reach', 'reach', 'grin', 0.8, -3], [1.00, 0.10, 0.40, 'reach', 'hang', 'grin', 1.0, 0]] },
  // s14 TDS 800 — ganda glass, shock phir stern.
  s14a: { s: 1.2, beats: [[0.00, -32.40, 0.60, 'reach', 'reach', 'shock', 0.4, 3], [0.50, -32.10, 0.45, 'reach', 'reach', 'nervous', 0.8, -3], [1.00, -32.00, 0.40, 'reach', 'hang', 'stern', 1.0, 0]] },
  // s15 do filter haath me — 3 mahine vs 9 mahine.
  s15a: { s: 1.3, beats: [[0.00, 31.70, 0.60, 'reach', 'reach', 'smile', 0.3, 0], [0.50, 32.00, 0.45, 'reach', 'reach', 'grin', 0.7, -3], [1.00, 32.20, 0.40, 'reach', 'reach', 'grin', 1.0, 0]] },
  // s16 hisaab — note gin-ta hai, khushi.
  s16a: { s: 1.0, beats: [[0.00, 63.20, 0.80, 'reach', 'hang', 'smile', 0.3, 0], [0.33, 63.70, 0.60, 'reach', 'hang', 'grin', 0.7, -3], [0.66, 64.00, 0.50, 'reach', 'hang', 'grin', 1.0, 3], [1.00, 64.20, 0.45, 'reach', 'hang', 'laugh', 1.0, 0]] },
  // s17 twist — matka se paani peeta hai, halki hansi. (Hero shifted right so
  // the matka is not hidden behind his body.)
  s17a: { s: 1.1, beats: [[0.00, -64.40, 0.70, 'reach', 'hang', 'smile', 0.4, 0], [0.33, -64.10, 0.50, 'reach', 'hang', 'laugh', 0.8, -3], [0.66, -63.90, 0.45, 'reach', 'hang', 'laugh', 1.0, 3], [1.00, -63.80, 0.40, 'reach', 'hang', 'grin', 0.9, 0]] },
  // s18 last line — machine upar, loop wala chehra (s01 jaisa frame).
  s18a: { s: 1.3, beats: [[0.00, -64.50, 0.60, 'reach', 'hang', 'grin', 0.4, -3], [0.50, -64.20, 0.50, 'reach', 'hang', 'grin', 0.8, 3], [1.00, -64.00, 0.45, 'reach', 'hang', 'laugh', 1.0, 0]] },
};

// ---------- CAST (hero ke alawa) — BEAT TRACKS (same format as HERO) ----------
// Cast hero ke peeche kabhi seedha nahi khada — hamesha side me, poora dikhe.
export const CAST = {
  s04a: [
    { who: 'neighbour1', s: 1.0, beats: [[0.00, 62.60, 0.30, 'point', 'hang', 'stern', 0, 4], [0.50, 62.70, 0.25, 'point', 'hang', 'stern', 0, -3], [1.00, 62.80, 0.20, 'point', 'hang', 'stern', 0, 0]] },
    { who: 'neighbour2', s: 1.0, beats: [[0.00, 64.90, -1.10, 'point', 'hang', 'stern', 0, -4], [0.50, 64.70, -1.24, 'point', 'hang', 'stern', 0, 3], [1.00, 64.50, -1.35, 'point', 'hang', 'stern', 0, 0]] },
  ],
  s06a: [
    { who: 'graahak1', s: 1.0, beats: [[0.00, 0.90, -0.60, 'hang', 'hang', 'neutral', 0, 0], [0.33, 0.85, -0.55, 'belly', 'hang', 'pained', 0, -3], [0.66, 0.80, -0.50, 'belly', 'hang', 'pained', 0, 3], [1.00, 0.75, -0.45, 'hang', 'hang', 'neutral', 0, 0]] },
  ],
  s07a: [
    { who: 'graahak2', s: 1.0, beats: [[0.00, -31.10, -0.40, 'hang', 'hang', 'smile', 0, 0], [1.00, -31.00, -0.35, 'hang', 'hang', 'grin', 0, -3]] },
  ],
  s09a: [
    { who: 'graahak2', s: 1.0, beats: [[0.00, -31.20, -0.30, 'point', 'hang', 'neutral', 0, 3], [0.50, -31.10, -0.25, 'point', 'hang', 'neutral', 0, -3], [1.00, -31.00, -0.20, 'point', 'hang', 'smile', 0, 0]] },
  ],
  s11a: [
    { who: 'graahak1', s: 1.0, beats: [[0.00, 0.90, -0.50, 'point', 'hang', 'stern', 0, 4], [0.33, 0.85, -0.45, 'point', 'hang', 'stern', 0, -3], [0.66, 0.80, -0.40, 'point', 'hang', 'stern', 0, 3], [1.00, 0.75, -0.35, 'point', 'hang', 'neutral', 0, 0]] },
  ],
};

// HAND PROPS: machine / glass / filter / cash / steelGlass placed at the hero's
// hand in renderFrame (same system as Bottle).
export const HAND_PROPS = {
  s01a: [{ side: 'R', kind: 'machine' }],
  s02a: [{ side: 'R', kind: 'machine' }, { side: 'L', kind: 'glass' }],
  s03a: [{ side: 'R', kind: 'machine' }],
  s06a: [{ side: 'R', kind: 'machine' }],
  s07a: [{ side: 'R', kind: 'machine' }],
  s09a: [{ side: 'R', kind: 'machine' }],
  s10a: [{ side: 'R', kind: 'filter' }],
  s11a: [{ side: 'R', kind: 'cashSingle' }],
  s12a: [{ side: 'R', kind: 'machine' }],
  s13a: [{ side: 'R', kind: 'machine' }, { side: 'L', kind: 'glass' }],
  s14a: [{ side: 'R', kind: 'machine' }, { side: 'L', kind: 'glass' }],
  s15a: [{ side: 'R', kind: 'filter' }, { side: 'L', kind: 'filter2' }],
  s16a: [{ side: 'R', kind: 'cashStack' }],
  s17a: [{ side: 'R', kind: 'steelGlass' }],
  s18a: [{ side: 'R', kind: 'machine' }],
};

// TDS MACHINE SCREEN — number sirf object (machine ki screen) par, kabhi board par nahi.
// Screen ka number shot ke hisaab se badalta hai (main.js redraw karta hai).
export const MACHINE_NUMBERS = {
  s01a: '80', s02a: '80', s03a: '80', s06a: '450', s07a: '120', s09a: '200',
  s12a: '180', s13a: '80', s14a: '800', s18a: '80',
};
// Glass ka paani — s13 saaf (halka neela), s14 ganda (bhoora).
export const GLASS_WATER = { s02a: 0x9fd4ff, s13a: 0x9fd4ff, s14a: 0x8a6a3a };

// Per-shot set props (main.js toggles). RO unit + filters + matka set dressing
// hain — apne set me hamesha dikhte hain; yahan sirf shot-specific cheezein.
export const PROP_SHOTS = {
  machineOnTable: ['s02a'],
  filterOnCounter: ['s10a', 's15a'],
};

// ---------- BEAT-TRACK INTERPRETER (Bottle 1 Dec fix — linear interp) ----------
// Beat: [u, x, z, R, L, expr, lift, tilt]. x/z/lift/tilt = LINEAR interp
// (har frame badlav); R/L/expr = latest beat (switch at beat). step = walk phase:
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
