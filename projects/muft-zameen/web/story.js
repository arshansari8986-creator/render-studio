// "Muft Zameen" — FULL story (45 shots, 2026f @30fps = 67.5 s — re-fit to real Jovial voice).
// Shot boundaries RE-FIT to real Jovial voice timings (audio/shot_boundaries.json,
// energy-refined faster-whisper). Tail: frames 1994-2025 hold s22 (loop frame, u=1).
// CAMS/HERO/CAST unchanged by the re-fit.
// Sets: plot (finished house for hook) + room + street + office.
// NO captions — boards only (locked 2026-11-29).
// Close-up recipe (LAYOUT LOCK): Raju s=2.0, camera ~3.2 in front at face height (~2.8),
// fov 40 — whole face with margin. The sample's s=2.2 @ 2.4 cropped the face — never again.
// Speak shots (lip-sync, ENV): s09b (gaonwala), s13b (laugher1) — CAST entries with speak:true.
// Raju never speaks dialogue; his mouth stays closed (voiceover), expression acts.
// Expression morph is NOT implemented in the engine (toon.js has no expr blend) —
// expression changes per shot instead (s06c shock, s15b grin). Do not pretend a morph exists.
import { clamp } from './motion.js';

export const FPS = 30;
export const TOTAL = 2026;

// ---------- shots: [id, a, b, set, env, beat, sub] ----------
export const SHOTS = [
  ['s01a', 0, 44, 'plot', 'morning', 'b1', 0],
  ['s01b', 44, 88, 'plot', 'morning', 'b1', 0],
  ['s01c', 88, 132, 'plot', 'morning', 'b1', 0],
  ['s01d', 132, 176, 'plot', 'morning', 'b1', 0],
  ['s02a', 176, 218, 'room', 'day', 'b2', 0],
  ['s02b', 218, 260, 'room', 'day', 'b2', 0],
  ['s03a', 260, 297, 'street', 'day', 'b2', 0],
  ['s03b', 297, 333, 'street', 'day', 'b2', 0],
  ['s04', 333, 374, 'street', 'day', 'b2', 0],
  ['s05a', 374, 411, 'street', 'day', 'b2', 0],
  ['s05b', 411, 447, 'street', 'day', 'b2', 0],
  ['s06a', 447, 489, 'street', 'day', 'b3', 0],
  ['s06b', 489, 531, 'street', 'day', 'b3', 0],
  ['s06c', 531, 573, 'street', 'day', 'b3', 0],
  ['s07a', 573, 623, 'street', 'day', 'b3', 0],
  ['s07b', 623, 673, 'street', 'day', 'b3', 0],
  ['s08a', 673, 729, 'office', 'day', 'b3', 0],
  ['s08b', 729, 785, 'office', 'day', 'b3', 0],
  ['s09a', 785, 840, 'street', 'day', 'b4', 0],
  ['s09b', 840, 895, 'street', 'day', 'b4', 0],
  ['s10a', 895, 937, 'street', 'day', 'b4', 0],
  ['s10b', 937, 978, 'street', 'day', 'b4', 0],
  ['s11a', 978, 1030, 'plot', 'evening', 'b5', 0],
  ['s11b', 1030, 1082, 'plot', 'evening', 'b5', 0],
  ['s12a', 1082, 1127, 'plot', 'evening', 'b5', 0],
  ['s12b', 1127, 1171, 'plot', 'evening', 'b5', 0],
  ['s13a', 1171, 1211, 'plot', 'evening', 'b5', 0],
  ['s13b', 1211, 1251, 'plot', 'evening', 'b5', 0],
  ['s14a', 1251, 1290, 'plot', 'evening', 'b6', 0],
  ['s14b', 1290, 1329, 'plot', 'evening', 'b6', 0],
  ['s15a', 1329, 1382, 'plot', 'evening', 'b6', 0],
  ['s15b', 1382, 1435, 'plot', 'evening', 'b6', 0],
  ['s16a', 1435, 1478, 'plot', 'evening', 'b6', 0],
  ['s16b', 1478, 1521, 'plot', 'evening', 'b6', 0],
  ['s17a', 1521, 1556, 'plot', 'evening', 'b6', 0],
  ['s17b', 1556, 1591, 'plot', 'evening', 'b6', 0],
  ['s18a', 1591, 1630, 'plot', 'morning', 'b7', 0],
  ['s18b', 1630, 1668, 'plot', 'morning', 'b7', 0],
  ['s19a', 1668, 1717, 'street', 'morning', 'b7', 0],
  ['s19b', 1717, 1766, 'street', 'morning', 'b7', 0],
  ['s20a', 1766, 1822, 'street', 'morning', 'b7', 0],
  ['s20b', 1822, 1878, 'street', 'morning', 'b7', 0],
  ['s21a', 1878, 1908, 'plot', 'morning', 'b7', 0],
  ['s21b', 1908, 1938, 'plot', 'morning', 'b7', 0],
  ['s22', 1938, 1994, 'plot', 'morning', 'b7', 0],
];
export const BEAT_OF = {}; SHOTS.forEach(([id, , , , , beat]) => { BEAT_OF[id] = beat; });
export const BEAT_SPAN = { b1: [0, 176], b2: [176, 447], b3: [447, 785], b4: [785, 978], b5: [978, 1251], b6: [1251, 1591], b7: [1591, 2026] };
const SHOTMAP = {}; SHOTS.forEach(([id, a, b, set, env, beat, sub]) => { SHOTMAP[id] = { id, a, b, set, env, beat, sub, len: b - a }; });
export const shotAt = (f) => {
  for (const [id, a, b] of SHOTS) if (f >= a && f < b) { const s = SHOTMAP[id]; return { ...s, u: clamp((f - a) / s.len) }; }
  const s = SHOTMAP[SHOTS[SHOTS.length - 1][0]]; return { ...s, u: 1 };
};
export const beatU = (f) => { const s = shotAt(f), [a, b] = BEAT_SPAN[s.beat]; return clamp((f - a) / (b - a)); };
export const FLASH = {};

// ---------- CAMS: [pos0, look0, fov0, roll0, pos1, look1, fov1, roll1] ----------
// Plot: finished house front wall z=-1.55, door (0,1.0,-1.52), finBoard (-1.1,1.25,-0.9),
// hero board (-1.15,1.25,-2.4), Raju hook pos (0.9,0.3), wallWork (1.0,-0.9).
// Room: group at (14,0,0), local coords +14x (charpai local (-0.5,0.8), tally board local (0.7,1.9,-1.38),
// window local (-1.2,2.0,-1.38)).
// Street: group at (-28,0,0), local layout mirrors plot (notice board local (-1.15,1.25,-2.4),
// lane local z=-3.6, chai stall local (2.5,0,-2)). Cameras below use WORLD coords (local - 28x).
// Office: group at (+28,0,0); counter local (0,0,-1), officer local (0,0,-2),
// Raju local (-0.5,0.5), eligibility board local (0.5,1.8,-2.5). Cameras use WORLD coords (+28x).
// Every shot has a small move (push-in / drift / track) — no parked camera.
// Board ECU shots (s14b, s17b) aim at the plot hero-board position — VERIFY against SETS.md.
export const CAMS = {
  // b1 hook — finished house + board + Raju (morning)
  // V2 — s01a/s22 hook+loop wide: camera neeche+paas, look neeche (aasmaan/mitti band kam ho)
  s01a: [[1.5, 1.85, 5.8], [-0.3, 1.05, -1.8], 52, 0, [1.45, 1.8, 5.5], [-0.3, 1.05, -1.8], 50, 0],
  s01b: [[2.2, 1.8, 5.8], [0.0, 1.2, -1.0], 48, 0, [2.1, 1.75, 5.5], [0.0, 1.15, -0.6], 46, 0],
  s01c: [[0.9, 2.8, 4.1], [0.9, 2.78, 0.3], 40, 0, [0.9, 2.8, 4.0], [0.9, 2.78, 0.3], 40, 0],
  s01d: [[1.6, 0.7, 4.6], [0.6, 1.6, -2.6], 50, 0, [1.5, 0.75, 4.3], [0.6, 1.6, -2.6], 46, 0],
  // b2 struggle — room (day)
  s02a: [[14.2, 1.6, 6.0], [14.8, 1.6, -0.5], 56, 0, [14.2, 1.6, 5.8], [14.8, 1.6, -0.5], 56, 0],
  s02b: [[12.8, 2.8, 2.4], [12.8, 2.78, -0.8], 40, 0, [12.8, 2.8, 2.3], [12.8, 2.78, -0.8], 40, 0],
  // b2 struggle — street (day)
  // V2 — s03a gaon wide: camera peeche+upar, look neeche (mitti/aasmaan band kam ho).
  // NOTE: tracking (camera purab) NAHI — chai stall (world -25.5,-2.0) Raju ko block karta hai.
  // Raju shot ke ant me frame se bahar chalta hai (V1 jaisa walk-out, agla shot cut karta hai).
  s03a: [[-27.0, 2.1, -6.8], [-28.0, 1.15, -3.5], 54, 0, [-27.5, 2.0, -6.3], [-28.0, 1.1, -3.5], 52, 0],
  s03b: [[-20.0, 2.5, 0.0], [-28.0, 1.2, -3.5], 52, 0, [-21.0, 2.4, -0.5], [-28.5, 1.2, -3.5], 50, 0],
  s04: [[-25.7, 1.6, 2.6], [-27.0, 0.9, -1.0], 50, 0, [-26.0, 1.55, 2.4], [-27.0, 0.85, -1.0], 48, 0],
  // V2 — s05a chaupal: camera neeche, look neeche (mitti band kam ho)
  s05a: [[-22.6, 1.6, 2.1], [-24.5, 1.05, -2.0], 48, 0, [-22.8, 1.55, 1.9], [-24.5, 1.0, -2.0], 48, 0],
  s05b: [[-24.5, 2.8, 2.3], [-24.5, 2.78, -1.5], 40, 0, [-24.5, 2.8, 2.2], [-24.5, 2.78, -1.5], 40, 0],
  // b3 pivot — street notice board + office (day)
  // V2 — s06a: camera pos0 z 3.5→2.7 (camera south house ke ANDAR start hoti thi — start frame me
  // neeche aadha frame dark band tha, Raju ka shareer chhupa tha); Raju board ke daayein kinare
  // tak chalta hai (board ke saamne se nahi guzarta — board kabhi occlude nahi hota)
  s06a: [[-26.0, 2.0, 2.7], [-28.5, 1.4, -2.0], 52, 0, [-26.5, 1.9, 2.8], [-28.8, 1.35, -2.2], 50, 0],
  s06b: [[-27.6, 1.7, 2.0], [-29.3, 1.4, -2.0], 48, 0, [-27.8, 1.65, 1.7], [-29.3, 1.4, -2.0], 46, 0],
  s06c: [[-29.5, 2.8, 2.9], [-29.5, 2.78, -1.0], 40, 0, [-29.5, 2.8, 2.8], [-29.5, 2.78, -1.0], 40, 0],
  // V2 — s07a gold board: camera peeche (board frame se bada nahi) + fov upar
  s07a: [[-27.25, 1.6, 2.6], [-27.25, 1.35, -2.4], 46, 0, [-27.25, 1.55, 1.8], [-27.25, 1.3, -2.4], 42, 0],
  s07b: [[-27.5, 1.7, 2.5], [-29.0, 1.3, -1.8], 50, 0, [-27.8, 1.65, 2.2], [-29.0, 1.3, -1.8], 48, 0],
  s08a: [[30.0, 1.7, 3.5], [27.7, 1.3, -0.5], 54, 0, [29.8, 1.65, 3.2], [27.7, 1.3, -0.5], 52, 0],
  s08b: [[28.0, 2.6, 5.8], [28.0, 2.2, -0.8], 50, 0, [28.0, 2.6, 5.6], [28.0, 2.2, -0.8], 50, 0],
  // b4 doubt — street (day)
  s09a: [[-24.5, 1.7, 3.5], [-28.0, 1.3, 0.0], 54, 0, [-24.8, 1.65, 3.2], [-28.0, 1.3, 0.0], 52, 0],
  s09b: [[-27.5, 3.1, 3.9], [-27.5, 3.05, 0.0], 40, 0, [-27.5, 3.1, 3.8], [-27.5, 3.05, 0.0], 40, 0],
  s10a: [[-25.5, 1.7, 2.7], [-27.8, 1.3, -0.5], 52, 0, [-25.8, 1.65, 3.2], [-27.8, 1.3, -0.5], 50, 0], // V2 — pos0 z 3.5→2.7 (camera south house ke andar start hoti thi)
  s10b: [[-28.5, 3.5, 3.9], [-28.5, 2.78, 0.0], 40, 0, [-28.5, 3.5, 3.8], [-28.5, 2.78, 0.0], 40, 0],
  // b5 refusal + habit — plot (evening)
  // V2 — s11a: camera peeche (gaonwala ka chehra frame me poora aaye) + look daayein
  s11a: [[2.1, 1.75, 5.2], [0.4, 1.0, -0.5], 52, 0, [2.0, 1.7, 4.9], [0.4, 1.0, -0.5], 50, 0],
  s11b: [[2.0, 1.7, 4.5], [0.5, 1.2, -0.5], 50, 0, [1.8, 1.65, 4.2], [0.5, 1.2, -0.5], 48, 0],
  s12a: [[1.5, 1.8, 6.0], [0.1, 1.1, -1.5], 54, 0, [1.3, 1.75, 5.5], [0.1, 1.1, -1.5], 52, 0],
  s12b: [[1.8, 2.0, 2.2], [0.9, 1.5, -0.5], 42, 0, [1.75, 2.0, 2.1], [0.9, 1.5, -0.5], 42, 0],
  // V2 — s13a: camera paas+neeche (mitti band kam ho)
  s13a: [[2.4, 1.75, 4.1], [0.8, 1.0, 0.0], 48, 0, [2.3, 1.7, 3.8], [0.8, 1.0, 0.0], 48, 0],
  s13b: [[1.5, 3.1, 4.4], [1.5, 3.05, 0.5], 40, 0, [1.5, 3.1, 4.3], [1.5, 3.05, 0.5], 40, 0],
  // b6 reveal — plot (evening)
  s14a: [[2.2, 1.8, 5.2], [0.3, 1.4, -0.8], 52, 0, [1.6, 1.7, 3.8], [0.4, 1.5, -0.5], 46, 0],
  s14b: [[0.45, 1.5, 1.6], [0.45, 0.95, -2.4], 40, 0, [0.45, 1.5, 1.2], [0.45, 0.95, -2.4], 40, 0],
  s15a: [[2.0, 1.7, 4.6], [0.5, 1.2, -0.5], 50, 0, [1.9, 1.65, 4.3], [0.5, 1.2, -0.5], 48, 0],
  s15b: [[0.7, 2.8, 3.9], [0.7, 2.78, 0.0], 40, 0, [0.7, 2.8, 3.8], [0.7, 2.78, 0.0], 40, 0],
  s16a: [[2.0, 1.7, 5.0], [-0.3, 1.3, -1.5], 50, 0, [1.8, 1.65, 4.5], [-0.3, 1.3, -1.5], 48, 0],
  s16b: [[0.5, 2.4, 5.2], [0.4, 2.0, -1.8], 48, 0, [0.5, 2.4, 5.0], [0.4, 2.0, -1.8], 48, 0],
  // V2 — s17a: camera paas (8.5→6.8, mitti band kam) + look baayein (stamp board centre me, Raju bhi fit)
  s17a: [[-1.4, 1.9, 6.8], [-1.0, 1.1, 1.0], 58, 0, [-1.4, 1.85, 6.4], [-1.0, 1.1, 1.0], 56, 0],
  s17b: [[2.05, 1.5, 1.6], [2.05, 1.25, -3.0], 40, 0, [2.05, 1.5, 1.2], [2.05, 1.25, -3.0], 40, 0],
  // b7 payoff — plot/street (morning)
  // V2 — s18a: look baayein+neeche (finBoard poora dikhe, aasmaan kam)
  s18a: [[2.0, 1.85, 6.2], [-0.5, 1.25, -2.6], 50, 0, [1.9, 1.8, 5.9], [-0.5, 1.2, -2.6], 48, 0],
  s18b: [[1.8, 1.7, 3.5], [0.0, 1.3, -1.5], 50, 0, [1.7, 1.65, 3.2], [0.0, 1.3, -1.5], 48, 0],
  // V2 — s19a drone: camera neeche+peeche (9m→5m, khaali mitti kam, gate+Raju dono frame me)
  s19a: [[-32.0, 5.0, 1.0], [-24.0, 1.5, -3.5], 56, 0, [-31.5, 4.5, 0.5], [-24.0, 1.5, -3.5], 54, 0],
  // V2 — s19b: camera gali ke DAKSHIN taraf se (uttar wala black roof bar khatm), Raju+log frame me
  s19b: [[-29.5, 2.6, -0.5], [-26.5, 1.3, -3.5], 54, 0, [-29.5, 2.6, -0.5], [-26.5, 1.3, -3.5], 54, 0],
  s20a: [[-26.0, 1.7, 2.7], [-28.0, 1.3, 0.0], 50, 0, [-26.3, 1.65, 3.2], [-28.0, 1.3, 0.0], 48, 0], // V2 — pos0 z 3.5→2.7 (camera south house ke andar start hoti thi)
  // V2 — s20b: end camera peeche + fov upar (PMAY board ke kinare margin mile)
  s20b: [[-31.75, 1.6, 2.0], [-31.75, 1.3, -2.4], 42, 0, [-31.75, 1.55, 1.7], [-31.75, 1.3, -2.4], 44, 0],
  // V2 — s21a payoff: s01b jaisa (camera peeche + look baayein)
  s21a: [[2.2, 1.8, 5.8], [0.0, 1.3, -1.0], 48, 0, [2.1, 1.75, 5.5], [0.0, 1.3, -0.6], 46, 0],
  s21b: [[0.9, 2.8, 4.1], [0.9, 2.78, 0.3], 40, 0, [0.9, 2.8, 4.0], [0.9, 2.78, 0.3], 40, 0],
  // V2 — s22 loop-back: s01a jaisa
  s22: [[1.5, 1.85, 5.8], [-0.3, 1.05, -1.8], 52, 0, [1.45, 1.8, 5.5], [-0.3, 1.05, -1.8], 50, 0],
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (Raju) per shot: pos, scale, expr, arms, step, lift, tilt ----------
// walk: [x1,z1] — Raju u ke saath (x,z) se (x1,z1) tak chalta hai.
// expr names (toon.js): neutral, smile, grin, proud, determined, sad, nervous, shock, curious.
// Raju kabhi dialogue nahi bolta (voiceover) — isliye HERO me speak kabhi nahi; bolne wale
// CAST me speak:true hai (s09b gaonwala, s13b laugher1).
export const HERO = {
  s01a: { x: 0.9, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s01b: { x: 0.9, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang', walk: [0.7, 1.0] },
  s01c: { x: 0.9, z: 0.3, s: 2.0, expr: 'grin', R: 'hang', L: 'hang' },
  s01d: { x: 0.9, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s02a: { x: 14.8, z: 1.5, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang', tilt: 4 },
  s02b: { x: 12.8, z: -0.8, s: 1.7, expr: 'neutral', R: 'hang', L: 'hang' },
  s03a: { x: -30.0, z: -3.5, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang', walk: [-26.0, -3.5] },
  s03b: { x: -28.0, z: -3.5, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang', walk: [-26.5, -3.5] },
  s04: { x: -27.0, z: -1.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang', lift: -0.55 },
  s05a: { x: -24.5, z: -1.5, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s05b: { x: -24.5, z: -1.5, s: 2.0, expr: 'determined', R: 'hip', L: 'hip' },
  // V2 — s06a: Raju board ke daayein kinare tak chalta hai (board ke saamne se nahi guzarta — board kabhi occlude nahi hota)
  s06a: { x: -27.0, z: -1.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang', walk: [-27.5, -1.0] }, // V2 — walk end -27.8→-27.5: Raju ka sar board ke 'T' ko dhakta tha
  s06b: { x: -29.4, z: -1.0, s: 1.0, expr: 'shock', R: 'hang', L: 'hang' },
  s06c: { x: -29.5, z: -1.0, s: 2.0, expr: 'shock', R: 'hang', L: 'hang' },
  s07a: { x: -29.5, z: -1.0, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
  s07b: { x: -29.5, z: -1.0, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
  s08a: { x: 27.5, z: 0.5, s: 1.0, expr: 'nervous', R: 'reach', L: 'hang' },
  s08b: { x: 27.5, z: 0.5, s: 2.0, expr: 'smile', R: 'hang', L: 'hang' },
  s09a: { x: -28.5, z: 0.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s09b: { x: -28.5, z: 0.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s10a: { x: -28.5, z: 0.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s10b: { x: -28.5, z: 0.0, s: 2.0, expr: 'determined', R: 'hang', L: 'hang' },
  s11a: { x: 0.5, z: 0.0, s: 1.0, expr: 'determined', R: 'hang', L: 'hang' },
  s11b: { x: 0.5, z: 0.0, s: 1.0, expr: 'determined', R: 'hang', L: 'hang', walk: [0.8, -0.5] },
  s12a: { x: 0.7, z: 0.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang', lift: -0.55 },
  s12b: { x: 0.7, z: 0.0, s: 2.0, expr: 'neutral', R: 'reach', L: 'hang', lift: -0.55 },
  s13a: { x: 0.5, z: 0.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s13b: { x: 0.5, z: 0.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s14a: { x: 0.5, z: 0.0, s: 1.0, expr: 'grin', R: 'reach', L: 'hang' },
  s14b: { x: 1.8, z: 0.5, s: 1.0, expr: 'grin', R: 'hang', L: 'hang' },
  s15a: { x: 0.7, z: 0.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s15b: { x: 0.7, z: 0.0, s: 2.0, expr: 'grin', R: 'hang', L: 'hang' },
  s16a: { x: 0.5, z: 0.0, s: 1.0, expr: 'proud', R: 'hang', L: 'hang' },
  s16b: { x: 0.5, z: 0.0, s: 1.4, expr: 'grin', R: 'hang', L: 'hang' },
  s17a: { x: 0.0, z: 1.0, s: 1.0, expr: 'proud', R: 'point', L: 'hang' },
  s17b: { x: 0.0, z: 1.0, s: 1.0, expr: 'proud', R: 'hang', L: 'hang' },
  s18a: { x: 0.9, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s18b: { x: 0.9, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang', walk: [0.0, -1.2] },
  // V2 — s19a: Raju purab ki taraf (gate ki ore) chalta hai, frame ke andar rahe
  s19a: { x: -27.0, z: -3.5, s: 1.0, expr: 'smile', R: 'hang', L: 'hang', walk: [-25.0, -3.5] },
  s19b: { x: -28.0, z: -3.5, s: 1.0, expr: 'smile', R: 'hang', L: 'hang', walk: [-26.0, -3.5] },
  s20a: { x: -28.5, z: 0.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s20b: { x: -28.5, z: 0.0, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s21a: { x: 0.9, z: 0.3, s: 1.0, expr: 'proud', R: 'reach', L: 'hang' },
  s21b: { x: 0.9, z: 0.3, s: 2.0, expr: 'proud', R: 'hang', L: 'hang' },
  s22: { x: 0.9, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
};

// ---------- CAST (Raju ke alawa — main.js inhe CAST[shot.id] se draw karta hai) ----------
// who: gaonwala / officer / laugher1 / laugher2 / crowd1 / crowd2 / walkaunty / walkman.
// speak:true wale ki lip-sync ENV se chalti hai (s09b gaonwala, s13b laugher1).
export const CAST = {
  s03a: [
    { who: 'walkaunty', x: -32.0, z: -4.5, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'walkman', x: -24.0, z: -4.5, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s03b: [
    { who: 'tempo', x: -34, z: -4.3, x2: -22, z2: -4.3 },
  ],
  s04: [
    { who: 'crowd1', x: -25.0, z: -2.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
    { who: 'crowd2', x: -29.0, z: -2.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  ],
  // V2 — s06a: bheed board ke saamne NAHI — crowd1 board ke baayein kinare par (sar board se saaf), baaki bheed s06b me hai
  s06a: [
    { who: 'crowd1', x: -30.2, z: -1.2, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s06b: [
    { who: 'crowd1', x: -30.3, z: -1.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'crowd2', x: -27.8, z: -1.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  // V2 — s07b: bheed hata di (crowd1 baayein kinare par kata hua sliver tha, crowd2 frame se bahar tha) — Raju + notice board saaf
  s07b: [
  ],
  s08a: [
    { who: 'officer', x: 28.0, z: -2.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s08b: [
    { who: 'officer', x: 28.0, z: -2.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  ],
  s09a: [
    { who: 'gaonwala', x: -27.5, z: 0.0, s: 1.0, expr: 'determined', R: 'point', L: 'hang' },
  ],
  s09b: [
    { who: 'gaonwala', x: -27.5, z: 0.0, s: 2.0, expr: 'determined', R: 'point', L: 'hang', speak: true },
  ],
  s10a: [
    { who: 'crowd1', x: -27.0, z: -1.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'crowd2', x: -26.0, z: -1.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'gaonwala', x: -27.5, z: 0.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s11a: [
    { who: 'gaonwala', x: 1.2, z: 0.4, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' }, // V2 — (1.5,0.5) par chehra right edge se kata tha
  ],
  s13a: [
    { who: 'laugher1', x: 1.5, z: 0.5, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
    { who: 'laugher2', x: 2.0, z: -0.5, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
  ],
  s13b: [
    { who: 'laugher1', x: 1.5, z: 0.5, s: 2.0, expr: 'grin', R: 'point', L: 'hang', speak: true },
  ],
  s19a: [
    { who: 'walkaunty', x: -30.0, z: -4.0, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'walkman', x: -26.0, z: -4.0, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'crowd1', x: -27.0, z: -2.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'crowd2', x: -29.0, z: -2.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s19b: [
    { who: 'walkaunty', x: -30.0, z: -4.0, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'walkman', x: -26.0, z: -4.0, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'crowd1', x: -27.0, z: -2.0, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s20a: [
    { who: 'gaonwala', x: -27.5, z: 0.0, s: 1.0, expr: 'curious', R: 'hang', L: 'hang' },
  ],
};

// NO captions is video me — captionAt hamesha khaali (boards only).
export const captionAt = () => '';
