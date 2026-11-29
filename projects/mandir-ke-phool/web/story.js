// "Mandir ke Phool" — FULL story (L1–L20, 33 shots, 1603f @30fps = 53.42 s).
// Shot boundaries from REAL Jovial voice word timings (audio/word_timings.json):
// L1 0–2.52s, L2 2.78–6.20s, L3 6.30–8.46s, L4 8.90–11.66s, L5 11.66–13.44s,
// L6 13.86–15.82s, L7 16.22–18.20s, L8 18.62–20.70s, L9 21.08–23.20s, L10 23.20–26.28s,
// L11 26.40–27.64s, L12 27.92–29.46s, L13 29.90–31.88s, L14 32.18–34.20s,
// L15 34.64–37.78s, L16 ~37.90–41.70s (Whisper ne ye line drop ki — estimate),
// L17 ~41.70–44.72s, L18 44.98–47.12s, L19 47.46–51.24s, L20 51.52–53.32s.
// Sets: mandir (origin 0,0,0) + dukaan (origin -28,0,0). Boards ONLY — NO captions.
// Hero numbers: "50 TONNE" (mandir, L2/L15), "2017" (dukaan, L16), "8.4 TONNE" (dukaan, L19).
// BORI (sack) is the LIVING TALLY — bharte hue dikhao. Agarbatti = reveal (L14).
// Close-up recipe (LAYOUT LOCK): s=2.0, camera ~4.4 in front at face height (~2.6),
// fov 40 — whole face with margin (Muft Zameen s=2.2 @ 2.4 cropped the face — never again).
// PHOOL WALA never speaks dialogue (voiceover); his mouth stays closed, expression acts.
// No expression morph in engine (toon.js has no expr blend) — expression changes per shot.
// COORDS: HERO + CAST + CAMS are ALL in WORLD coords. Dukaan world x = local x - 28.
// (Mandir world = local; dukaan local (0,0.9) = world (-28,0.9).)
import { clamp } from './motion.js';

export const FPS = 30;
export const TOTAL = 1603;

// ---------- shots: [id, a, b, set, env, beat, sub] ----------
// b1 hook/world L1–L3 · b2 routine L4–L6 · b3 sack/doubt L7–L10 · b4 secret/reveal L11–L14
// b5 company L15–L16 · b6 payoff L17–L20
export const SHOTS = [
  ['s01a', 0, 40, 'mandir', 'morning', 'b1', 0],
  ['s01b', 40, 83, 'mandir', 'morning', 'b1', 0],
  ['s02a', 83, 135, 'mandir', 'morning', 'b1', 0],
  ['s02b', 135, 189, 'mandir', 'morning', 'b1', 0],
  ['s03a', 189, 222, 'dukaan', 'day', 'b1', 0],
  ['s03b', 222, 267, 'dukaan', 'day', 'b1', 0],
  ['s04a', 267, 308, 'dukaan', 'day', 'b2', 0],
  ['s04b', 308, 350, 'dukaan', 'evening', 'b2', 0],
  ['s05a', 350, 403, 'dukaan', 'evening', 'b2', 0],
  ['s06a', 403, 475, 'dukaan', 'evening', 'b2', 0],
  ['s07a', 475, 546, 'dukaan', 'evening', 'b3', 0],
  ['s08a', 546, 590, 'dukaan', 'evening', 'b3', 0],
  ['s08b', 590, 632, 'dukaan', 'evening', 'b3', 0],
  ['s09a', 632, 664, 'dukaan', 'evening', 'b3', 0],
  ['s09b', 664, 696, 'dukaan', 'evening', 'b3', 0],
  ['s10a', 696, 742, 'dukaan', 'evening', 'b3', 0],
  ['s10b', 742, 792, 'dukaan', 'evening', 'b3', 0],
  ['s11a', 792, 838, 'dukaan', 'evening', 'b4', 0],
  ['s12a', 838, 897, 'dukaan', 'evening', 'b4', 0],
  ['s13a', 897, 956, 'dukaan', 'evening', 'b4', 0],
  ['s14a', 956, 996, 'dukaan', 'evening', 'b4', 0],
  ['s14b', 996, 1039, 'dukaan', 'evening', 'b4', 0],
  ['s15a', 1039, 1086, 'mandir', 'morning', 'b5', 0],
  ['s15b', 1086, 1137, 'mandir', 'morning', 'b5', 0],
  ['s16a', 1137, 1194, 'dukaan', 'day', 'b5', 0],
  ['s16b', 1194, 1251, 'dukaan', 'day', 'b5', 0],
  ['s17a', 1251, 1296, 'dukaan', 'evening', 'b6', 0],
  ['s17b', 1296, 1349, 'dukaan', 'evening', 'b6', 0],
  ['s18a', 1349, 1382, 'mandir', 'evening', 'b6', 0],
  ['s18b', 1382, 1424, 'mandir', 'evening', 'b6', 0],
  ['s19a', 1424, 1480, 'dukaan', 'day', 'b6', 0],
  ['s19b', 1480, 1546, 'dukaan', 'day', 'b6', 0],
  ['s20a', 1546, 1603, 'mandir', 'morning', 'b6', 0],
];
export const BEAT_OF = {}; SHOTS.forEach(([id, , , , , beat]) => { BEAT_OF[id] = beat; });
export const BEAT_SPAN = { b1: [0, 267], b2: [267, 475], b3: [475, 792], b4: [792, 1039], b5: [1039, 1251], b6: [1251, 1603] };
const SHOTMAP = {}; SHOTS.forEach(([id, a, b, set, env, beat, sub]) => { SHOTMAP[id] = { id, a, b, set, env, beat, sub, len: b - a }; });
export const shotAt = (f) => {
  for (const [id, a, b] of SHOTS) if (f >= a && f < b) { const s = SHOTMAP[id]; return { ...s, u: clamp((f - a) / s.len) }; }
  const s = SHOTMAP[SHOTS[SHOTS.length - 1][0]]; return { ...s, u: 1 };
};
export const beatU = (f) => { const s = shotAt(f), [a, b] = BEAT_SPAN[s.beat]; return clamp((f - a) / (b - a)); };
export const FLASH = {};

// ---------- CAMS: [pos0, look0, fov0, roll0, pos1, look1, fov1, roll1] (WORLD coords) ----------
// mandir: shrine z=-2.6, shikhara up to y~5.3, steps z=-0.95..-1.6,
// baskets (-1.7/1.7,0.45,-1.3), 50 TONNE board (2.3,1.35,-0.9), parapet x=±3.6.
// dukaan (world = local - 28): counter (0,0.9,0.3)→(-28,0.9,0.3), sack (1.5,0,1.1)→(-26.5,0,1.1),
// agarbatti basket (-1.5,0,1.1)→(-29.5,0,1.1), 8.4 TONNE board (2.6,1.35,-1.2)→(-25.4,1.35,-1.2),
// 2017 board (-2.6,1.35,-1.2)→(-30.6,1.35,-1.2).
export const CAMS = {
  // s01a mandir wide — mandir + shikhara + devotee chadha raha; gentle push-in.
  s01a: [[1.4, 2.0, 8.0], [-0.4, 1.8, -1.5], 55, 0, [1.35, 1.98, 7.8], [-0.4, 1.8, -1.5], 55, 0],
  // s01b close-up (s 2.0) — phool wale ka chehra, kachre ki taraf dekh raha; poora chehra, margin.
  s01b: [[0.85, 2.6, 4.7], [0.85, 2.8, 0.3], 40, 0, [0.85, 2.6, 4.6], [0.85, 2.8, 0.3], 40, 0],
  // s02a 50 TONNE board wide — board + mandir; board poora frame me.
  s02a: [[1.6, 1.8, 5.0], [1.9, 1.6, -1.0], 54, 0, [1.55, 1.78, 4.8], [1.9, 1.6, -1.0], 54, 0],
  // s02b board push-in — "50 TONNE" bada, phool wala dayein (board ke peeche nahi).
  s02b: [[1.8, 1.7, 4.2], [1.9, 1.3, -0.5], 48, 0, [1.9, 1.68, 4.0], [1.9, 1.3, -0.5], 48, 0],
  // s03a dukaan wide — stall + tokriyan + bori + sign; gali + ghar peeche.
  s03a: [[-26.6, 1.8, 6.5], [-27.5, 1.1, -0.5], 52, 0, [-26.7, 1.78, 6.3], [-27.5, 1.1, -0.5], 52, 0],
  // s03b dukaan medium — phool wala counter par mala sajata.
  s03b: [[-27.2, 1.7, 3.4], [-28, 1.2, 0.3], 48, 0, [-27.3, 1.68, 3.2], [-28, 1.2, 0.3], 48, 0],
  // s04a morning selling — mala haath me, grahak ki taraf.
  s04a: [[-27.4, 1.7, 3.0], [-28, 1.2, 0.6], 48, 0, [-27.5, 1.68, 2.9], [-28, 1.2, 0.6], 48, 0],
  // s04b evening throwing — phool girte (fallingPetals), phool wala jhuka.
  s04b: [[-27.0, 1.6, 3.4], [-28, 0.9, 0.8], 50, 0, [-27.1, 1.58, 3.2], [-28, 0.9, 0.8], 50, 0],
  // s05a tired face close-up (s 2.0) — das saal se yehi; thaka chehra.
  s05a: [[-27.15, 2.35, 5.4], [-28, 2.35, 0.9], 40, 0, [-27.15, 2.35, 5.3], [-28, 2.35, 0.9], 40, 0],
  // s06a stops throwing — phool wala phool pakde, faisla (medium, wonder).
  s06a: [[-27.3, 1.7, 3.2], [-28, 1.2, 0.7], 48, 0, [-27.4, 1.68, 3.0], [-28, 1.2, 0.7], 48, 0],
  // s07a filling the sack — phool wala bori me phool daalta (medium, reach).
  s07a: [[-26.5, 1.8, 4.5], [-27.2, 1.0, 1.0], 50, 0, [-26.6, 1.78, 4.3], [-27.2, 1.0, 1.0], 50, 0],
  // s08a neighbour doubts — mohalle wala haste hue, phool wala bayein.
  s08a: [[-27.0, 1.7, 3.6], [-28.4, 1.3, 0.8], 50, 0, [-27.1, 1.68, 3.4], [-28.4, 1.3, 0.8], 50, 0],
  // s08b phool wala reaction — close-up (s 2.0), determined.
  s08b: [[-27.15, 2.35, 5.4], [-28, 2.35, 0.9], 40, 0, [-27.15, 2.35, 5.3], [-28, 2.35, 0.9], 40, 0],
  // s09a sack close-up — bori me sookhe phool (dried, brown).
  s09a: [[-26.6, 1.5, 3.6], [-26.8, 0.7, 1.1], 40, 0, [-26.6, 1.48, 3.5], [-26.8, 0.7, 1.1], 40, 0],
  // s09b phool wala + sack — medium, bori ki taraf dekh raha.
  s09b: [[-26.8, 1.6, 3.4], [-26.8, 1.0, 1.0], 48, 0, [-26.9, 1.58, 3.2], [-26.8, 1.0, 1.0], 48, 0],
  // s10a neighbours laughing — wide, do mohalle wale haste hue.
  s10a: [[-27.0, 1.8, 4.2], [-28.2, 1.3, 0.8], 52, 0, [-27.1, 1.78, 4.0], [-28.2, 1.3, 0.8], 52, 0],
  // s10b phool wala unfazed — close-up (s 2.0), shaant.
  s10b: [[-27.15, 2.35, 5.4], [-28, 2.35, 0.9], 40, 0, [-27.15, 2.35, 5.3], [-28, 2.35, 0.9], 40, 0],
  // s11a keeps filling — bori me phool daalta (medium, reach).
  s11a: [[-26.5, 1.8, 4.5], [-27.2, 1.0, 1.0], 50, 0, [-26.6, 1.78, 4.3], [-27.2, 1.0, 1.0], 50, 0],
  // s12a knows something — close-up (s 2.0), thoughtful → halki smile.
  s12a: [[-27.15, 2.35, 5.4], [-28, 2.35, 0.9], 40, 0, [-27.15, 2.35, 5.3], [-28, 2.35, 0.9], 40, 0],
  // s13a smells dried flowers — close-up, sookhe phool sunghta, smile.
  s13a: [[-27.15, 2.35, 5.4], [-28, 2.35, 0.9], 40, 0, [-27.15, 2.35, 5.3], [-28, 2.35, 0.9], 40, 0],
  // s14a REVEAL — agarbatti bundle haath me (agarHand), close-up.
  s14a: [[-27.4, 1.7, 4.2], [-27.9, 1.4, 0.9], 46, 0, [-27.5, 1.68, 4.0], [-27.9, 1.4, 0.9], 46, 0],
  // s14b agarbatti + sack — medium, bundle + bori dono.
  s14b: [[-26.8, 1.7, 3.4], [-27.2, 1.0, 1.0], 48, 0, [-26.9, 1.68, 3.2], [-27.2, 1.0, 1.0], 48, 0],
  // s15a 50 TONNE board wide (morning) — board + mandir, loop jaisa.
  s15a: [[1.6, 1.8, 5.0], [1.9, 1.6, -1.0], 54, 0, [1.55, 1.78, 4.8], [1.9, 1.6, -1.0], 54, 0],
  // s15b phool wala + board — medium, board ki taraf ishaara.
  s15b: [[1.8, 1.7, 4.2], [1.9, 1.3, -0.5], 48, 0, [1.9, 1.68, 4.0], [1.9, 1.3, -0.5], 48, 0],
  // s16a 2017 board wide — "KANPUR PHOOL CO. • 2017" poora frame me.
  s16a: [[-30.6, 1.6, 4.5], [-30.6, 1.3, -1.2], 50, 0, [-30.6, 1.58, 4.3], [-30.6, 1.3, -1.2], 50, 0],
  // s16b phool wala pointing — medium, board ki taraf.
  s16b: [[-30.1, 1.7, 3.8], [-30.2, 1.3, -1.0], 48, 0, [-30.0, 1.68, 3.6], [-30.2, 1.3, -1.0], 48, 0],
  // s17a agarbatti sack — medium, bori + bundles.
  s17a: [[-26.8, 1.6, 3.4], [-27.0, 0.9, 1.0], 48, 0, [-26.9, 1.58, 3.2], [-27.0, 0.9, 1.0], 48, 0],
  // s17b phool wala + sack — close-up, garv/smile.
  s17b: [[-27.15, 2.35, 5.4], [-28, 2.35, 0.9], 40, 0, [-27.15, 2.35, 5.3], [-28, 2.35, 0.9], 40, 0],
  // s18a river memory — mandir, phool wala tokri liye, shaam.
  s18a: [[1.2, 1.95, 5.0], [-0.2, 1.55, -0.8], 54, 0, [1.15, 1.93, 4.8], [-0.2, 1.55, -0.8], 54, 0],
  // s18b flowers close-up — tokri me phool, shaam ki roshni.
  s18b: [[0.4, 1.5, 3.0], [-0.9, 0.6, -0.75], 44, 0, [0.4, 1.48, 2.9], [-0.9, 0.6, -0.75], 44, 0],
  // s19a 8.4 TONNE board wide — poora frame me.
  s19a: [[-25.4, 1.6, 4.5], [-25.4, 1.3, -1.2], 50, 0, [-25.4, 1.58, 4.3], [-25.4, 1.3, -1.2], 50, 0],
  // s19b phool wala + board — medium, smile.
  s19b: [[-25.7, 1.7, 3.8], [-25.8, 1.3, -1.0], 48, 0, [-25.6, 1.68, 3.6], [-25.8, 1.3, -1.0], 48, 0],
  // s20a LOOP-BACK wide — mandir + shikhara + phool wala muskurata (s01a jaisa, subah).
  s20a: [[1.4, 2.0, 8.0], [-0.4, 1.8, -1.5], 55, 0, [1.35, 1.98, 7.8], [-0.4, 1.8, -1.5], 55, 0],
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (phool wala) per shot: pos (WORLD), scale, expr, arms ----------
// walk: [x1,z1] — shot ke u se (x,z) se (x1,z1) tak chalta hai.
export const HERO = {
  s01a: { x: 0.0, z: 0.6, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s01b: { x: 0.85, z: 0.3, s: 2.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s02b: { x: 1.3, z: 0.3, s: 1.0, expr: 'wonder', R: 'point', L: 'hang' },
  s03a: { x: -28.0, z: 0.9, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s03b: { x: -28.0, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s04a: { x: -28.0, z: 0.9, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s04b: { x: -28.0, z: 0.9, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s05a: { x: -28.0, z: 0.9, s: 2.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s06a: { x: -28.0, z: 0.9, s: 1.0, expr: 'wonder', R: 'up', L: 'hang' },
  s07a: { x: -27.3, z: 1.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s08a: { x: -27.8, z: 0.9, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s08b: { x: -28.0, z: 0.9, s: 2.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s09b: { x: -27.0, z: 1.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s10a: { x: -27.8, z: 0.9, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s10b: { x: -28.0, z: 0.9, s: 2.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s11a: { x: -26.8, z: 1.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s12a: { x: -28.0, z: 0.9, s: 2.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s13a: { x: -28.0, z: 0.9, s: 2.0, expr: 'smile', R: 'hang', L: 'hang' },
  s14a: { x: -28.0, z: 0.9, s: 1.0, expr: 'wonder', R: 'up', L: 'hang' },
  s14b: { x: -27.5, z: 1.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s15b: { x: 1.3, z: 0.5, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s16b: { x: -29.7, z: 0.6, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s17a: { x: -26.8, z: 1.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s17b: { x: -28.0, z: 0.9, s: 2.0, expr: 'smile', R: 'hang', L: 'hang' },
  s18a: { x: 0.0, z: 0.6, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s18b: { x: -0.5, z: 0.0, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s19b: { x: -26.3, z: 0.6, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s20a: { x: 0.0, z: 0.6, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
};

// ---------- CAST (phool wale ke alawa) — WORLD coords ----------
// mandir CAST: world = local. dukaan CAST: world x = local x - 28.
export const CAST = {
  s01a: [
    { who: 'devotee', x: -1.6, z: -0.7, s: 0.95, expr: 'neutral', R: 'reach', L: 'hang' },
    { who: 'walkaunty', x: -2.8, z: 1.8, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -2.0, z2: 1.8 },
  ],
  s02a: [
    { who: 'devotee', x: -1.2, z: 0.8, s: 0.95, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s03a: [
    { who: 'walkaunty', x: -30.5, z: -3.6, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -29, z2: -3.6 },
    { who: 'walkman', x: -27, z: -3.2, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -25.5, z2: -3.2 },
  ],
  s04a: [
    { who: 'devotee', x: -29.2, z: 1.2, s: 0.95, expr: 'smile', R: 'hang', L: 'hang' },
  ],
  s08a: [
    { who: 'neighbour', x: -28.9, z: 0.9, s: 1.0, expr: 'grin', R: 'hang', L: 'hang' },
  ],
  s10a: [
    { who: 'neighbour', x: -28.9, z: 0.9, s: 1.0, expr: 'grin', R: 'hang', L: 'hang' },
    { who: 'walkman', x: -27.2, z: 1.2, s: 0.95, expr: 'grin', R: 'hang', L: 'hang' },
  ],
  s15b: [
    { who: 'devotee', x: -0.8, z: 0.8, s: 0.95, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s18a: [
    { who: 'devotee', x: -1.0, z: -0.4, s: 0.95, expr: 'neutral', R: 'reach', L: 'hang' },
  ],
};

// NO captions — captionAt hamesha khaali (boards only).
export const captionAt = () => '';
