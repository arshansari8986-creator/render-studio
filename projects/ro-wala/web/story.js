// "RO Wala" — FULL story v3 (L1–L25, 69.63 s, 35 shots, 2089f @30fps).
// v3 (2 Dec): HAR BEAT KI APNI TASVEER — har narration line ka apna visual,
// turant naye cut/angle se (Gullak ke 5 Shorts se seekha: blueprint 'na ek ent
// lgai' par, dukaanwalo ki line '60 dukaan' par, counter 0 → 30, receipt ka
// dher, EMI tick, chaabi handover). Mechanism = cut per beat + bhari duniya +
// bade board — camera shot ke andar KABHI nahi hilta, board live gadha nahi
// jata, ent girti nahi. v2 ke saare fix carry over (pehla frame, probe dip,
// filter seated, cup honthon par, tally board, ghadi monotonic).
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
  [22, 55.88, 59.94, 'sadak', 'evening'],
  [23, 59.94, 61.29, 'sadak', 'evening'],
  [24, 61.29, 66.25, 'gharHero', 'evening'],
  [25, 66.25, 69.63, 'gharHero', 'evening'],
];
// Shots: [id, firstLine, lastLine] (whole lines) or [id, line, frac0, line, frac1]
// (mid-line split — long lines become two angles of the same moment).
// v2: 35 shots, every line its own shot + the 10 lines over 3 s split in two.
// All 1.35–2.93 s — Gullak cuts every 1–3 s. Total stays 2089 frames.
const SHOT_DEFS = [
  ['s01', 1, 1], ['s02', 2, 2], ['s03', 3, 3],
  ['s04', 4, 0, 4, 0.5], ['s05', 4, 0.5, 4, 1],
  ['s06', 5, 5], ['s07', 6, 6], ['s08', 7, 7], ['s09', 8, 8], ['s10', 9, 9],
  ['s11', 10, 10], ['s12', 11, 11], ['s13', 12, 12],
  ['s14', 13, 0, 13, 0.5], ['s15', 13, 0.5, 13, 1],
  ['s16', 14, 0, 14, 0.5], ['s17', 14, 0.5, 14, 1],
  ['s18', 15, 15], ['s19', 16, 16],
  ['s20', 17, 0, 17, 0.5], ['s21', 17, 0.5, 17, 1],
  ['s22', 18, 0, 18, 0.5], ['s23', 18, 0.5, 18, 1],
  ['s24', 19, 0, 19, 0.5], ['s25', 19, 0.5, 19, 1],
  ['s26', 20, 0, 20, 0.5], ['s27', 20, 0.5, 20, 1],
  ['s28', 21, 21],
  ['s29', 22, 0, 22, 0.5], ['s30', 22, 0.5, 22, 1],
  ['s31', 23, 23],
  ['s32', 24, 0, 24, 0.5], ['s33', 24, 0.5, 24, 1],
  ['s34', 25, 0, 25, 0.5], ['s35', 25, 0.5, 25, 1],
];
export const TOTAL_FRAMES = 2089;
export const SHOTS = [];
for (const d of SHOT_DEFS) {
  const id = d[0];
  let a, b, l0;
  if (d.length === 5) {
    const [, la, fa, lb, fb] = d;
    const t = (l, fr) => LINES[l - 1][1] + fr * (LINES[l - 1][2] - LINES[l - 1][1]);
    a = Math.round(t(la, fa) * FPS);
    b = (lb === LINES.length && fb === 1) ? TOTAL_FRAMES : Math.round(t(lb, fb) * FPS);
    l0 = la;
  } else {
    const [, la, lb] = d;
    a = Math.round(LINES[la - 1][1] * FPS);
    b = lb === LINES.length ? TOTAL_FRAMES : Math.round(LINES[lb][1] * FPS);
    l0 = la;
  }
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
  // v2: 35 shots — angle at EVERY cut, camera STATIC inside each shot.
  // FRONT CLOSE (face ~35%) · CLOSE-UP (face ~50%) · ECU (face ~58%) · MEDIUM · WIDE · HIGH · LOW · SIDE · OTS-style.
  s01: S([0.0, 1.7, 3.1], [0.0, 1.65, 0.5], 50), // hook, front close (machine at chest; fov 50 + pan 0.1 so the RO unit is fully in frame)
  s02: S([-1.9, 1.1, 3.6], [-1.85, 1.3, 0.4], 52), // dip, low close (stand glass)
  s03: S([-1.6, 0.9, 2.8], [0.0, 1.5, 0.5], 50), // v3 LOW — "bechne nahi aata": shake head + steps off (door + RO unit behind)
  s04: S([61.5, 3.4, 4.5], [64.5, 0.8, 0.0], 50), // street walk, high diagonal (lane + facades)
  s05: S([64.2, 0.9, 3.8], [64.2, 1.4, 0.6], 50), // street walk, low (hero arrives x=64.2 by u=0.5)
  s06: S([64.0, 2.15, 2.8], [64.0, 2.05, 0.5], 40), // ECU face (v3: d=2.3 — tilt swung the head out of frame at d=2.0; face whole now)
  s07: S([66.5, 1.9, 3.5], [63.5, 1.4, 0.2], 50), // OTS-style two-shot (hero fg, neighbours bg)
  s08: S([61.0, 1.8, 3.6], [63.8, 1.4, 0.3], 50), // side left (v3 round 2: wider — neighbour1's point landed on the hero's chest, neighbour2 cut)
  s09: S([32.0, 1.9, 4.49], [32.0, 1.3, 0.6], 52), // dukaan, wide
  s10: S([32.0, 2.10, 2.28], [32.0, 2.05, 0.5], 42), // close-up, dazed
  s11: S([0.6, 1.2, 0.6], [0.8, 1.0, -2.1], 46), // RO unit, low (feet in frame)
  s12: S([0.0, 1.7, 3.1], [0.0, 1.65, 0.5], 46), // front close, bitter water (machine at chest)
  s13: S([-32.0, 1.7, 3.1], [-32.0, 1.65, 0.5], 46), // front close, sweet water (machine at chest)
  s14: S([-32.0, 2.15, 2.8], [-32.0, 2.05, 0.5], 40), // ECU, thinking (v3: d=2.3, same as s06)
  s15: S([-32.0, 1.6, 2.28], [-32.0, 2.1, 0.5], 42), // low close-up, understands
  s16: S([-32.0, 1.9, 2.95], [-32.0, 1.4, 0.5], 48), // medium, graahak asks
  s17: S([-31.6, 1.7, 3.6], [-31.6, 1.4, 0.4], 48), // v3 TWO-SHOT — graahak leans in to the machine "200"
  s18: S([0.0, 1.1, 2.6], [0.0, 1.9, 0.5], 46), // low close, face falls
  s19: S([2.6, 1.6, 0.2], [0.8, 1.1, -2.0], 46), // side, filter fit
  s20: S([0.0, 1.9, 2.95], [0.0, 1.4, 0.5], 48), // front medium, scolding
  s21: S([0.0, 1.7, 3.1], [0.0, 1.65, 0.5], 46), // front close, pays 500 (note at chest)
  s22: S([-32.0, 1.1, 2.6], [-32.0, 1.9, 0.5], 46), // low close, niyam
  s23: S([-31.7, 1.7, 3.5], [-31.7, 1.5, 0.5], 48), // v3 TWO-SHOT — graahak nods, machine 180 (at chest)
  s24: S([-1.9, 3.0, 2.8], [-1.85, 1.2, 0.4], 50), // dip clean glass, high
  s25: S([0.0, 1.7, 3.1], [0.0, 1.65, 0.5], 46), // front close, grins, glass up (at chest)
  s26: S([-32.0, 2.4, 3.6], [-32.0, 1.2, 0.5], 50), // v3 lower/closer — HIGH was mostly empty floor + rug slab (v3 round 2: pulled back — machine "800" half-cut at the right edge)
  s27: S([-32.0, 2.8, 3.0], [-32.0, 1.2, 0.5], 50), // v3 HIGH — machine held UP, BIS shock (800)
  s28: S([32.0, 1.7, 3.1], [32.0, 1.7, 0.5], 46), // front close, two filters
  s29: S([64.5, 2.8, 4.2], [65.2, 1.0, -0.3], 52), // high, hisaab + tally chart (hero+chart in frame)
  s30: S([64.0, 1.7, 3.1], [64.0, 1.65, 0.5], 46), // front close, cash 12000 (at chest)
  s31: S([64.0, 1.9, 4.39], [64.0, 1.3, 0.5], 52), // wide, waves
  s32: S([-64.7, 1.9, 3.5], [-63.98, 1.35, 0.5], 50), // v3 PICKUP — hero left, cup pedestal right, matka behind-left
  s33: S([-64.35, 2.0, 3.1], [-64.35, 1.95, 0.5], 42), // v3 close-up, drinks (d=2.6 — hand+cup at the cheek need the width)
  s34: S([-64.0, 1.7, 3.1], [-64.0, 1.65, 0.5], 46), // front close, machine 80 (at chest)
  s35: S([-64.7, 2.0, 4.3], [-64.7, 1.3, 0.0], 50), // v3 ENDING WIDE — hero left of the pedestal (it blocked his right side)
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
  // v2: 35 shots, 2 beats each (walk/action shots move). Tilt 0 on the process
  // shots (dip s02/s24, RO unit s11/s19) so the hand lands on the set prop.
  // s01 hook — first frame x=-0.30 (v1: -0.90, hero half out of frame).
  s01: { s: 1.4, beats: [[0.00, -0.30, 0.60, 'cross', 'hang', 'smile', 0.5, 0], [0.50, 0.10, 0.45, 'cross', 'hang', 'grin', 1.0, 0]] },
  // s02 DIP — machine lowers ONTO the stand, probe dips into the glass
  // (lift 0.4→-0.5: machine bottom rests on the stand top 1.275; probe tip
  // passes through the glass, hidden in the stand column below it).
  s02: { s: 1.2, beats: [[0.00, -2.22, 0.42, 'reach', 'hang', 'smile', 0.4, 0], [0.50, -2.22, 0.42, 'reach', 'hang', 'grin', -0.5, 0]] },
  // v3 s03 — "bechne nahi aata": shakes head (tilt 2 -> -2, gentle — 4 swung
  // the machine to the ceiling) then STEPS OFF toward the street — LOW camera.
  s03: { s: 1.2, beats: [[0.00, -0.40, 0.60, 'cross', 'hang', 'neutral', 0.3, 2], [0.50, 0.30, 0.30, 'cross', 'hang', 'smile', 0.5, -2]] }, // v3 round 2: machine at the CHEST — 'reach' + LOW camera put it cut at the top-right corner
  // s04 street walk HIGH — machine up, walks down the lane.
  s04: { s: 1.0, beats: [[0.00, 63.00, 2.00, 'reach', 'hang', 'smile', 0, 0], [0.50, 63.80, 1.20, 'reach', 'hang', 'smile', 0, -3]] },
  // s05 street walk LOW — keeps walking, looks up (shock).
  s05: { s: 1.1, beats: [[0.00, 63.80, 1.20, 'reach', 'hang', 'smile', 0, 0], [0.50, 64.20, 0.60, 'reach', 'hang', 'shock', 0.5, 0]] },
  // s06 ECU — "machine karta kya hai?" face fills the frame (v3: tilt 0 —
  // tilt 4 swung the head out of the tight ECU frame, cheek cut).
  s06: { s: 1.6, beats: [[0.00, 64.00, 0.60, 'hang', 'hang', 'shock', 0, 0], [0.50, 64.00, 0.50, 'hang', 'hang', 'grin', 0, 0]] },
  // s07 OTS-style — neighbours point, hero foreground (v3: tilt 0 — the lean read as drunk).
  s07: { s: 1.0, beats: [[0.00, 64.60, 0.90, 'hang', 'hang', 'neutral', 0, 0], [0.50, 64.30, 0.80, 'hang', 'hang', 'smile', 0, 0]] },
  // s08 side left — shows the machine, neighbours react (v3: tilt 0).
  s08: { s: 1.1, beats: [[0.00, 64.20, 0.60, 'reach', 'hang', 'smile', 0.3, 0], [0.50, 64.00, 0.50, 'reach', 'hang', 'grin', 0.7, 0]] },
  // s09 dukaan wide — waits, empty chair, dazed.
  s09: { s: 1.0, beats: [[0.00, 31.50, 0.80, 'hang', 'hang', 'neutral', 0, 0], [0.50, 32.10, 0.40, 'hang', 'hang', 'dazed', 0, -3]] },
  // s10 close-up — dazed, then neutral (v3: tilt 0 — ECU-cut risk, same as s06).
  s10: { s: 1.5, beats: [[0.00, 32.00, 0.60, 'hang', 'hang', 'dazed', 0, 0], [0.50, 32.00, 0.50, 'hang', 'hang', 'neutral', 0, 0]] },
  // s11 RO unit LOW — hand at the canister, filter descends onto it
  // (lift 0.5→0.3: hand 1.18→1.11, filter top cap overlaps the unit bottom
  // so it reads as seated into the canister, not floating beside it).
  s11: { s: 0.8, beats: [[0.00, 0.55, -1.90, 'reach', 'point', 'smile', 0.5, 0], [0.50, 0.55, -1.90, 'reach', 'point', 'grin', 0.3, 0]] },
  // v3 s12 — bitter water: machine "800" in R, BROWN glass in L (tastes, frowns; tilt 0 — the lean cocked the head 20 deg).
  s12: { s: 1.5, beats: [[0.00, 0.00, 0.60, 'cross', 'belly', 'shock', 0.4, 0], [0.50, 0.00, 0.50, 'cross', 'belly', 'pained', 0.8, 0]] },
  // v3 s13 — sweet water: machine "80" in R, CLEAR glass in L (drinks, smiles; tilt 0).
  s13: { s: 1.5, beats: [[0.00, -32.00, 0.60, 'cross', 'belly', 'shock', 0.4, 0], [0.50, -32.00, 0.50, 'cross', 'belly', 'grin', 0.8, 0]] },
  // s14 ECU — thinking, taps the machine (v3: tilt 0 — ECU-cut risk, same as s06).
  s14: { s: 1.6, beats: [[0.00, -32.00, 0.60, 'hang', 'hang', 'neutral', 0, 0], [0.50, -32.00, 0.50, 'hang', 'hang', 'shock', 0, 0]] },
  // s15 low close-up — understands, grins (v3: tilt 0 — close-up lean).
  s15: { s: 1.5, beats: [[0.00, -32.00, 0.60, 'hang', 'hang', 'grin', 0, 0], [0.50, -32.00, 0.50, 'hang', 'hang', 'laugh', 0, 0]] },
  // s16 medium — graahak asks "filter kab badalna hai?" (v3: tilt 0).
  s16: { s: 1.2, beats: [[0.00, -32.20, 0.60, 'hang', 'hang', 'neutral', 0, 0], [0.50, -32.00, 0.50, 'hang', 'hang', 'smile', 0, 0]] },
  // s17 close-up — shows machine "200".
  s17: { s: 1.5, beats: [[0.00, -32.00, 0.60, 'cross', 'hang', 'grin', 0.5, 0], [0.50, -32.00, 0.50, 'cross', 'hang', 'grin', 1.0, 0]] },
  // s18 low close — face falls, nervous (galti; v3: tilt 0 — close-up lean).
  s18: { s: 1.4, beats: [[0.00, 0.00, 0.60, 'hang', 'hang', 'nervous', 0, 0], [0.50, 0.00, 0.50, 'hang', 'hang', 'pained', 0, 0]] },
  // s19 side — FITS the filter without checking (lift 1→0.3: filter descends
  // onto the canister and seats, the galti in action).
  s19: { s: 0.8, beats: [[0.00, 0.55, -1.90, 'reach', 'hang', 'smile', 1.0, 0], [0.50, 0.55, -1.90, 'reach', 'hang', 'nervous', 0.3, 0]] },
  // s20 front medium — graahak scolds, hero stern then pained (v3: tilt 0).
  s20: { s: 1.2, beats: [[0.00, 0.00, 0.60, 'hang', 'hang', 'stern', 0, 0], [0.50, 0.00, 0.50, 'hang', 'hang', 'pained', 0, 0]] },
  // s21 close-up — pays ₹500 from his pocket (cashSingle in hand).
  s21: { s: 1.5, beats: [[0.00, 0.00, 0.60, 'cross', 'hang', 'pained', 0.5, 0], [0.50, 0.00, 0.50, 'cross', 'hang', 'pained', 1.0, 0]] },
  // s22 low close — "pehle jaanch, phir filter" (stern, hand raised; v3: tilt 0).
  s22: { s: 1.4, beats: [[0.00, -32.00, 0.60, 'up', 'hang', 'stern', 0, 0], [0.50, -32.00, 0.50, 'up', 'hang', 'stern', 0, 0]] }, // v3 round 2: 'up' not 'reach' — the raised hand was out of frame right
  // s23 close-up — shows machine "180" (below 200).
  s23: { s: 1.5, beats: [[0.00, -32.00, 0.60, 'cross', 'hang', 'smile', 0.5, 0], [0.50, -32.00, 0.50, 'cross', 'hang', 'grin', 1.0, 0]] },
  // s24 DIP clean glass HIGH — machine descends onto the stand again
  // (lift 0.4→-0.5, same as s02: machine rests on the stand, probe in glass).
  s24: { s: 1.2, beats: [[0.00, -2.22, 0.42, 'reach', 'hang', 'neutral', 0.4, 0], [0.50, -2.22, 0.42, 'reach', 'hang', 'grin', -0.5, 0]] },
  // s25 close-up — grins, glass up (clean water).
  s25: { s: 1.5, beats: [[0.00, 0.00, 0.60, 'cross', 'belly', 'grin', 0.5, 0], [0.50, 0.00, 0.50, 'cross', 'belly', 'laugh', 1.0, 0]] },
  // s26 — dirty glass held up, both arms out (brown water; v3: tilt 0 + lower camera).
  s26: { s: 1.0, beats: [[0.00, -32.00, 0.60, 'reach', 'reach', 'shock', 0.4, 0], [0.50, -32.00, 0.50, 'reach', 'reach', 'nervous', 0.8, 0]] },
  // v3 s27 — BIS shock: machine held UP high (R 'up', screen "800") — the number
  // itself is the shot, HIGH camera looking down at him.
  s27: { s: 1.4, beats: [[0.00, -32.00, 0.60, 'up', 'hang', 'shock', 0.5, 0], [0.50, -32.00, 0.50, 'up', 'hang', 'stern', 1.0, 0]] },
  // s28 front close — two filters at the chest (cross+belly, hands together).
  s28: { s: 1.3, beats: [[0.00, 32.00, 0.60, 'cross', 'cross', 'smile', 0, 0], [0.50, 32.00, 0.50, 'cross', 'cross', 'grin', 0, 0]] },
  // s29 high hisaab — counts the 4-note stack, tally chart in frame.
  s29: { s: 1.0, beats: [[0.00, 64.30, 0.80, 'reach', 'hang', 'smile', 0.3, 0], [0.50, 64.50, 0.50, 'reach', 'hang', 'grin', 0.7, -3]] },
  // s30 close-up — stack is now 3 notes, the 4th in the other hand (counted).
  s30: { s: 1.5, beats: [[0.00, 64.00, 0.60, 'cross', 'belly', 'grin', 0.5, 0], [0.50, 64.00, 0.50, 'cross', 'belly', 'laugh', 1.0, 0]] },
  // s31 wide — waves, "na dukaan, na board, na intezaar".
  s31: { s: 1.0, beats: [[0.00, 64.00, 0.60, 'wave', 'hang', 'grin', 0, 0], [0.50, 64.00, 0.50, 'wave', 'hang', 'laugh', 0, 0]] },
  // v3 s32 PICKUP (re-staged — v2 nit: hand reached right, cup sat left, pickup
  // never showed). Hero stands LEFT of centre; the steel cup sits on a TALL
  // pedestal at his RIGHT, under his reaching hand. Beat 1 (u=0): hand AT the
  // cup (lift 0.12). Beat 2 (u=0.5): hand LIFTS the cup (lift 0.6); the set cup
  // hides and the hand-prop cup appears (HAND_PROPS from: 0.5) — one real grab.
  s32: { s: 1.2, beats: [[0.00, -64.35, 0.55, 'reach', 'hang', 'smile', 0.12, 0], [0.50, -64.35, 0.55, 'reach', 'hang', 'grin', 0.6, 0]] },
  // s33 close-up — DRINKS: cup to the mouth (reach→cheek). Same x as s32 (continuity).
  s33: { s: 1.5, beats: [[0.00, -64.35, 0.60, 'reach', 'hang', 'smile', 0, 0], [0.50, -64.35, 0.50, 'cheek', 'hang', 'laugh', 0, 0]] },
  // s34 low close-up — machine "80" up.
  s34: { s: 1.5, beats: [[0.00, -64.00, 0.60, 'cross', 'hang', 'grin', 0.5, 0], [0.50, -64.00, 0.50, 'cross', 'hang', 'laugh', 1.0, 0]] },
  // s35 front close — bookend of s01, last line (v3: x=-64.70, left of the pedestal).
  s35: { s: 1.4, beats: [[0.00, -64.70, 0.60, 'cross', 'hang', 'laugh', 0.5, 0], [0.50, -64.70, 0.50, 'cross', 'hang', 'laugh', 1.0, 0]] },
};

// ---------- CAST (hero ke alawa) — BEAT TRACKS (same format as HERO) ----------
// Cast hero ke peeche kabhi seedha nahi khada — hamesha side me, poora dikhe.
export const CAST = {
  // v3 s04 — mohalla watches: neighbour points at the hero as he walks past
  // (v3: (65.30,-0.60) — (62.20,-0.80) was 26 deg off-axis, out of frame).
  s04: [
    { who: 'neighbour1', s: 1.0, beats: [[0.00, 65.30, -0.60, 'hang', 'hang', 'neutral', 0, 0], [0.50, 65.30, -0.60, 'point', 'hang', 'neutral', 0, 0]] },
  ],
  // v3 s07 — neighbours point (v3: both moved clear of the tree foliage that
  // covered neighbour1's head; neighbour2 was out of frame right; tilt 0).
  s07: [
    { who: 'neighbour1', s: 1.0, beats: [[0.00, 63.00, 0.60, 'point', 'hang', 'stern', 0, 0], [0.50, 63.00, 0.60, 'point', 'hang', 'stern', 0, 0], [0.50, 63.00, 0.60, 'point', 'hang', 'stern', 0, 0]] }, // v3 round 3: (62.5, 0.8) was half-cut at the left edge — in 0.5 m
    { who: 'neighbour2', s: 1.0, beats: [[0.00, 62.00, -1.00, 'point', 'hang', 'stern', 0, 0], [0.50, 62.00, -1.00, 'point', 'hang', 'stern', 0, 0], [0.50, 62.00, -1.00, 'point', 'hang', 'stern', 0, 0]] }, // v3 round 2: spread left/back — she hid behind the hero
  ],
  // v3 round 3 — neighbour1 in 0.7 m (his point landed on the hero's chest);
  // neighbour2 REMOVED (she hid behind neighbour1 — the frame is too tight
  // for three; the crowd lives in s07/s31).
  s08: [
    { who: 'neighbour1', s: 1.0, beats: [[0.00, 62.80, 0.50, 'point', 'hang', 'stern', 0, 0], [0.50, 62.80, 0.50, 'point', 'hang', 'stern', 0, 0]] },
  ],
  s16: [
    { who: 'graahak2', s: 1.0, beats: [[0.00, -31.20, -0.30, 'point', 'hang', 'neutral', 0, 0], [0.50, -31.10, -0.25, 'point', 'hang', 'neutral', 0, 0], [0.50, -31.00, -0.20, 'point', 'hang', 'smile', 0, 0]] },
  ],
  s17: [
    // v3: graahak points WITH his LEFT arm (toward the machine) — R 'point'
    // pointed off-frame right, away from the machine. Tilt 0.
    { who: 'graahak2', s: 1.0, beats: [[0.00, -31.00, -0.20, 'hang', 'point', 'smile', 0, 0], [0.50, -31.30, -0.10, 'hang', 'point', 'grin', 0, 0]] },
  ],
  // v3 s23 — graahak nods/laughs at the "180" (two-shot with the hero).
  s23: [
    { who: 'graahak2', s: 1.0, beats: [[0.00, -31.00, -0.20, 'hang', 'hang', 'grin', 0, 0], [0.50, -31.00, -0.20, 'hang', 'hang', 'laugh', 0, 0]] },
  ],
  // v3 s29 — onlooker REMOVED: no free space in the tight tally frame without
  // blocking the board (he was hidden behind the hero). Crowd lives in s04/s07/s08/s31.
  // v3 s31 — neighbours wave back: "na dukaan, na board, na intezaar".
  s31: [
    { who: 'neighbour1', s: 1.0, beats: [[0.00, 63.20, 0.00, 'wave', 'hang', 'grin', 0, 0], [0.50, 63.20, 0.00, 'wave', 'hang', 'laugh', 0, 0]] },
    { who: 'neighbour2', s: 1.0, beats: [[0.00, 64.80, -0.60, 'hang', 'hang', 'smile', 0, 0], [0.50, 64.80, -0.60, 'hang', 'hang', 'grin', 0, 0]] },
  ],
  // v3 round 2 — graahak smaller (s 0.85) and right, so he stands NEXT to the hero instead of hiding behind him (his face was half-covered by the hero's head).
  s20: [
    { who: 'graahak1', s: 0.85, beats: [[0.00, 0.50, -0.30, 'point', 'hang', 'stern', 0, 0], [0.33, 0.47, -0.30, 'point', 'hang', 'stern', 0, 0], [0.66, 0.45, -0.30, 'point', 'hang', 'stern', 0, 0], [0.50, 0.43, -0.30, 'point', 'hang', 'neutral', 0, 0]] },
  ],
  // v3 round 2 — same fix as s20.
  s21: [
    { who: 'graahak1', s: 0.85, beats: [[0.00, 0.50, -0.30, 'point', 'hang', 'neutral', 0, 0], [0.50, 0.45, -0.30, 'hang', 'hang', 'neutral', 0, 0]] },
  ],
};

// HAND PROPS: machine / glass / filter / cash / steelGlass placed at the hero's
// hand in renderFrame (same system as Bottle).
export const HAND_PROPS = {
  s01: [{ side: 'R', kind: 'machine' }],
  s02: [{ side: 'R', kind: 'machine' }],
  s03: [{ side: 'R', kind: 'machine' }],
  s04: [{ side: 'R', kind: 'machine' }],
  s05: [{ side: 'R', kind: 'machine' }],
  s08: [{ side: 'R', kind: 'machine' }],
  s11: [{ side: 'R', kind: 'filter' }],
  s12: [{ side: 'R', kind: 'machine' }, { side: 'L', kind: 'glass' }],
  s13: [{ side: 'R', kind: 'machine' }, { side: 'L', kind: 'glass' }],
  s17: [{ side: 'R', kind: 'machine' }],
  s19: [{ side: 'R', kind: 'filter' }],
  s21: [{ side: 'R', kind: 'cashSingle' }],
  s23: [{ side: 'R', kind: 'machine' }],
  s24: [{ side: 'R', kind: 'machine' }],
  s25: [{ side: 'R', kind: 'machine' }, { side: 'L', kind: 'glass' }],
  s26: [{ side: 'R', kind: 'machine' }, { side: 'L', kind: 'glass' }],
  s27: [{ side: 'R', kind: 'machine' }],
  s28: [{ side: 'R', kind: 'filter' }, { side: 'L', kind: 'filter2' }],
  s29: [{ side: 'R', kind: 'cashStack' }],
  s30: [{ side: 'R', kind: 'cashStack3' }, { side: 'L', kind: 'cashSingle' }],
  s32: [{ side: 'R', kind: 'steelGlass', from: 0.5 }], // v3 pickup: hand cup appears only at the grab (u>=0.5); before that the set cup sits on the pedestal
  s33: [{ side: 'R', kind: 'steelGlass' }], // v3 round 3: cup at the MOUTH (roman.js 'cheek' now ends at the lips; the round-2 yOff is no longer needed)
  s34: [{ side: 'R', kind: 'machine' }],
  s35: [{ side: 'R', kind: 'machine' }],
};

// TDS MACHINE SCREEN — number sirf object (machine ki screen) par, kabhi board par nahi.
// Screen ka number shot ke hisaab se badalta hai (main.js redraw karta hai).
// v2 VERIFIED against the script: 80 clean, 800 dirty (v1 showed a stray '450'
// at s06a and '120' at s07a — neither is in the script; both fixed here).
export const MACHINE_NUMBERS = {
  s01: '80', s02: '80', s03: '80', s04: '80', s05: '80', s08: '80',
  s12: '800', s13: '80', s17: '200', s23: '180',
  s24: '80', s25: '80', s26: '800', s27: '800', s34: '80', s35: '80',
};
// Glass ka paani — saaf (halka neela) vs ganda (bhoora). s02/s24 = dip-stand glass.
// v3: s12 = kadwa (brown, tastes + frowns), s13 = meetha (clear, drinks + smiles).
export const GLASS_WATER = { s02: 0x9fd4ff, s12: 0x8a6a3a, s13: 0x9fd4ff, s24: 0x9fd4ff, s25: 0x9fd4ff, s26: 0x8a6a3a };

// Per-shot set props (main.js toggles). RO unit + filters + matka set dressing
// hain — apne set me hamesha dikhte hain; yahan sirf shot-specific cheezein.
export const PROP_SHOTS = {
  machineOnTable: ['s02'],
  filterOnCounter: ['s11', 's19', 's28'],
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
