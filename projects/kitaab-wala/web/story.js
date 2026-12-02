// "Kitaab Wala" — v2 REBUILD (18 lines, 64.19 s, 33 shots, 1925f @30fps).
// Gullak comparison rebuild (2 Dec): v1 was rejected wholesale — same frontal
// angle in 15/17 shots, faces 6-19%, hero only stood and gestured, book/cash
// floated at the end of a stick-arm, 28-55% empty floor, process never live.
// v2: angle at EVERY cut (front/high/low/left/right/close/foreground — never two
// consecutive the same), 1-3 s shots (long lines split into two angles of the
// same moment), big-face close-ups (50%+) at hook/discovery/mistake/twist,
// hero WORKS every shot (page flip, weighing, cash counting, money changing
// hands), books genuinely HELD (grip hands + two-handed chest hold), world
// full and closed, light day -> evening at the twist. Camera STATIC inside
// each shot — Gullak's camera does NOT glide; energy comes from the cut +
// the hero's action. NO captions. Numbers ONLY as objects (tags, cash, tally).
// Sets: THELA (0) + GALI (+32) + DUKAAN (-32) + SCHOOL (+64) + GHAR (-64).
// Colour: one main colour per place, places distinct (thela cream+green,
// gali cream+terracotta, dukaan cream+deep green, school cream+blue,
// ghar warm cream+orange evening). Voice says "sarkari kitaab" (not NCERT) —
// on-screen text must match the VOICE; tags show numbers only, so no conflict.
// COORDS: HERO + CAST + CAMS are ALL in WORLD coords.
import { clamp } from './motion.js';

export const FPS = 30;

// ---------- LINES: [line, startSec, endSec, set, env] ----------
// From timing.py (proportional word timings, 18/18 lines, contiguous,
// first 0.0, last 64.19).
export const LINES = [
  [1, 0.00, 2.32, 'thela', 'day'],
  [2, 2.32, 4.63, 'thela', 'day'],
  [3, 4.63, 8.42, 'gali', 'day'],
  [4, 8.42, 12.21, 'thela', 'day'],
  [5, 12.21, 15.57, 'thela', 'day'],
  [6, 15.57, 19.78, 'thela', 'day'],
  [7, 19.78, 24.20, 'dukaan', 'day'],
  [8, 24.20, 27.57, 'school', 'day'],
  [9, 27.57, 29.89, 'school', 'day'],
  [10, 29.89, 33.25, 'school', 'day'],
  [11, 33.25, 37.04, 'dukaan', 'day'],
  [12, 37.04, 41.67, 'thela', 'day'],
  [13, 41.67, 45.25, 'dukaan', 'day'],
  [14, 45.25, 48.62, 'gali', 'day'],
  [15, 48.62, 51.98, 'gali', 'day'],
  [16, 51.98, 55.77, 'dukaan', 'day'],
  [17, 55.77, 60.40, 'ghar', 'evening'],
  [18, 60.40, 64.19, 'ghar', 'evening'],
];
export const TOTAL_FRAMES = 1925;

// ---------- SHOTS: [id, line, u0, u1, set, env] ----------
// 33 shots: short lines (2.3 s) stay whole; lines >= 3.3 s split into two
// angles of the same moment (u0-u1 fractions of the line). Total stays 1925f.
const SHOT_DEFS = [
  ['s01a', 1, 0, 1, 'thela', 'day'],
  ['s01b', 2, 0, 1, 'thela', 'day'],
  ['s02a', 3, 0, 0.5, 'gali', 'day'],
  ['s02b', 3, 0.5, 1, 'gali', 'day'],
  ['s03a', 4, 0, 0.5, 'thela', 'day'],
  ['s03b', 4, 0.5, 1, 'thela', 'day'],
  ['s04a', 5, 0, 0.5, 'thela', 'day'],
  ['s04b', 5, 0.5, 1, 'thela', 'day'],
  ['s05a', 6, 0, 0.5, 'thela', 'day'],
  ['s05b', 6, 0.5, 1, 'thela', 'day'],
  ['s06a', 7, 0, 0.5, 'dukaan', 'day'],
  ['s06b', 7, 0.5, 1, 'dukaan', 'day'],
  ['s07a', 8, 0, 0.5, 'school', 'day'],
  ['s07b', 8, 0.5, 1, 'school', 'day'],
  ['s08', 9, 0, 1, 'school', 'day'],
  ['s09a', 10, 0, 0.5, 'school', 'day'],
  ['s09b', 10, 0.5, 1, 'school', 'day'],
  ['s10a', 11, 0, 0.5, 'dukaan', 'day'],
  ['s10b', 11, 0.5, 1, 'dukaan', 'day'],
  ['s11a', 12, 0, 0.5, 'thela', 'day'],
  ['s11b', 12, 0.5, 1, 'thela', 'day'],
  ['s12a', 13, 0, 0.5, 'dukaan', 'day'],
  ['s12b', 13, 0.5, 1, 'dukaan', 'day'],
  ['s13a', 14, 0, 0.5, 'gali', 'day'],
  ['s13b', 14, 0.5, 1, 'gali', 'day'],
  ['s14a', 15, 0, 0.5, 'gali', 'day'],
  ['s14b', 15, 0.5, 1, 'gali', 'day'],
  ['s15a', 16, 0, 0.5, 'dukaan', 'day'],
  ['s15b', 16, 0.5, 1, 'dukaan', 'day'],
  ['s16a', 17, 0, 0.5, 'ghar', 'evening'],
  ['s16b', 17, 0.5, 1, 'ghar', 'evening'],
  ['s17a', 18, 0, 0.5, 'ghar', 'evening'],
  ['s17b', 18, 0.5, 1, 'ghar', 'evening'],
];
export const SHOTS = [];
for (const [id, ln, u0, u1, set, env] of SHOT_DEFS) {
  const L = LINES[ln - 1];
  const a = Math.round((L[1] + (L[2] - L[1]) * u0) * FPS);
  const b = u1 === 1 && ln === LINES.length ? TOTAL_FRAMES : Math.round((L[1] + (L[2] - L[1]) * u1) * FPS);
  SHOTS.push([id, a, b, set, env, ln]);
}
// Contiguity guard: each shot starts where the previous ended.
for (let i = 1; i < SHOTS.length; i++) SHOTS[i][1] = SHOTS[i - 1][2];
export const TOTAL = SHOTS[SHOTS.length - 1][2];
const SHOTMAP = {};
SHOTS.forEach(([id, a, b, set, env, ln]) => { SHOTMAP[id] = { id, a, b, set, env, line: ln, len: b - a }; });
export const shotAt = (f) => {
  for (const [id, a, b] of SHOTS) if (f >= a && f < b) { const s = SHOTMAP[id]; return { ...s, u: clamp((f - a) / s.len) }; }
  const s = SHOTMAP[SHOTS[SHOTS.length - 1][0]]; return { ...s, u: 1 };
};
export const SPANS = {};

// ---------- CAMERA PRESETS (world coords) — ALL STATIC ----------
// S(pos, look, fov): same pose twice → camFor returns a constant (locked-off).
// Gullak's camera is static inside a shot too — the angle changes AT the cut.
// Angle per shot (never two consecutive the same):
// s01a FRONT-CLOSE (face ~50%) · s01b HIGH-WIDE · s02a FRONT-MED ·
// s02b FG (hero big foreground, men beyond) · s03a HIGH · s03b LOW ·
// s04a RIGHT · s04b CLOSE · s05a FRONT-MED · s05b BIG-CLOSE (face ~50%) ·
// s06a FRONT-MED · s06b CLOSE (flip) · s07a FRONT-MED · s07b FG (kid
// foreground, hero beyond) · s08 CLOSE (₹100 handover) · s09a LEFT ·
// s09b RIGHT · s10a BIG-CLOSE (face ~50%) · s10b LEFT · s11a CLOSE (refund) ·
// s11b HIGH · s12a FRONT-MED · s12b CLOSE (tags, no hero) · s13a LEFT ·
// s13b HIGH · s14a FRONT-MED · s14b LOW · s15a CLOSE (counting, high) ·
// s15b FRONT-MED (tally) · s16a FRONT-WIDE · s16b LOW · s17a BIG-CLOSE
// (face ~50%) · s17b RIGHT-CLOSE.
// Face math: head ~0.56 m at s=1.3. 50% face -> frame height ~1.15 m ->
// camera ~1.5 m from the hero at fov 42. CLOSE (~35%) -> ~2.1 m.
const S = (pos, look, fov) => [pos, look, fov, 0, pos, look, fov, 0];

export const CAMS = {
  // s01a — HOOK first frame: hero BIG at the thela, book at his chest, face ~50%.
  // v2 fix: camera x = look x = hero's mid-x (-0.15) — pehle camera 0.25 m
  // right tha, isliye chehra left kinare kata tha. Face ~44% (book + face
  // dono poore frame me — 50% par book neeche kat jaata hai).
  s01a: S([-0.15, 1.7, 2.1], [-0.15, 1.42, 0.5], 42),
  // s01b — HIGH-WIDE: the whole thela, hero small, books everywhere.
  s01b: S([0.5, 4.2, 7.5], [0, 0.6, -0.5], 54),
  // s02a — gali FRONT-MED: two mohalla men talking, hero at the edge listening.
  s02a: S([33.1, 1.9, 5.0], [32.6, 1.4, -0.5], 50),
  // s02b — FG: hero big in the lower foreground, men talking beyond him.
  s02b: S([32.6, 1.7, 4.2], [32.9, 1.35, -0.4], 50),
  // s03a — HIGH: looking down at the thela, hero walks to the tarazu.
  s03a: S([0.3, 3.6, 5.2], [-0.6, 0.8, -0.9], 52),
  // s03b — LOW: hero bends over the scale, beam tips, book on the pan.
  // v2 fix: camera/look left (tarazu poora frame me) + tilt 2-3 (pehle 6-8 =
  // sir 48° tedha, hero girta hua lagta tha).
  s03b: S([-1.2, 0.8, 4.2], [-0.9, 1.4, -0.7], 50),
  // s04a — RIGHT: thela from the right, hero behind the cart showing the piles.
  s04a: S([2.6, 1.9, 4.4], [-0.2, 1.3, -0.5], 50),
  // s04b — CLOSE: hero grins, book piles behind him.
  s04b: S([0.2, 1.8, 2.6], [-0.1, 1.5, 0.4], 44),
  // s05a — FRONT-MED: hero reaches into the pile, finds the torn-cover book.
  s05a: S([0.6, 1.9, 4.6], [-0.1, 1.3, -0.3], 48),
  // s05b — BIG-CLOSE: book at his chest, shock -> grin, face ~50%.
  // v2 fix: camera x = look x = hero's mid-x (0.0) — pehle 0.15 m right tha.
  s05b: S([0.0, 1.7, 2.1], [0.0, 1.42, 0.45], 42),
  // s06a — dukaan FRONT-MED: hero behind the counter opens the book.
  s06a: S([-31.6, 1.9, 4.8], [-32.1, 1.3, -0.9], 50),
  // s06b — CLOSE: open book in two hands, the page FLIPS (text lines visible).
  s06b: S([-31.9, 1.8, 0.6], [-32.05, 1.4, -1.5], 42),
  // s07a — school FRONT-MED: kid asks the price, hero listens.
  s07a: S([64.6, 1.9, 4.4], [63.9, 1.4, -0.3], 50),
  // s07b — FG: kid big in the lower foreground, hero answering beyond him.
  s07b: S([63.0, 1.6, 3.6], [63.8, 1.3, -0.2], 50),
  // s08 — CLOSE: hero extends the ₹100 book toward the kid (handover).
  // v2 fix: camera hero aur bachche ke BEECH me — pehle sirf hero par tha,
  // isliye kitaab + bachcha left kinare se bahar the.
  // v2 fix (round 2): camera 2.5 -> 3.4 m back — pehle hero ka chehra right
  // edge par kata tha aur ₹100 kitaab left edge par; ab dono poore frame me.
  s08: S([63.85, 1.8, 3.4], [63.85, 1.42, 0.3], 46),
  // s09a — LEFT: kid laughing big.
  s09a: S([63.8, 1.9, 5.0], [64.2, 1.4, 0.2], 48),
  // s09b — RIGHT: hero laughing, kid at the edge.
  s09b: S([65.6, 1.9, 4.4], [64.2, 1.4, 0.2], 48),
  // s10a — BIG-CLOSE: torn pages, shock -> pained, face ~50%.
  // v2 fix: camera x = look x = hero's mid-x (-32.2).
  s10a: S([-32.2, 1.7, 2.1], [-32.2, 1.42, 0.45], 42),
  // s10b — LEFT: seller takes the money, hero pained.
  s10b: S([-33.6, 1.9, 4.6], [-32.2, 1.3, -1.0], 50),
  // s11a — CLOSE: hero returns the cash to the kid — the note passes hand to hand.
  // v2 fix: camera/look left — pehle bachcha + note left kinare se bahar the.
  // v2 fix (round 2): camera 2.6 -> 3.8 m back, fov 50 — pehle bachcha left
  // edge par aadha kata tha aur hero ki kohni right edge par; ab dono poore.
  s11a: S([0.0, 1.8, 3.8], [-0.35, 1.4, 0.3], 50),
  // s11b — HIGH: hero flips the pages of the next book, checking them.
  s11b: S([0.4, 3.8, 5.4], [-0.1, 0.8, -0.3], 52),
  // s12a — dukaan FRONT-MED: hero behind the counter points at the two books.
  s12a: S([-31.8, 1.9, 4.8], [-32.1, 1.3, -0.9], 50),
  // s12b — CLOSE (no hero): the two books on the counter, tags ₹170 / ₹400 BIG.
  // v2 fix: look y 1.25 (counter aadha frame na khaaye, shelves dikhein).
  s12b: S([-32.0, 1.7, 1.8], [-32.0, 1.35, -0.9], 44),
  // s13a — LEFT: houses, book piles at the doors.
  s13a: S([30.6, 1.9, 4.6], [32.3, 1.3, -1.0], 52),
  // s13b — HIGH: the lane from above, hero walks with a book.
  s13b: S([33.6, 3.8, 6.0], [32.0, 0.8, -0.5], 54),
  // s14a — FRONT-MED: people carrying books toward the thela.
  s14a: S([32.1, 1.9, 5.0], [31.5, 1.3, -0.3], 50),
  // s14b — LOW: hero receives a book from the seller, from below.
  s14b: S([31.6, 0.8, 5.4], [31.7, 1.6, -0.2], 50),
  // s15a — CLOSE (high, looking down): cash counted on the counter, notes moving.
  // v2 fix: camera neeche + look upar (hero ka sir frame ke andar).
  s15a: S([-32.0, 2.4, 1.6], [-32.1, 1.45, -0.9], 44),
  // s15b — FRONT-MED: tally board ₹40,000 + cash stacks, hero grins.
  s15b: S([-31.8, 1.9, 4.8], [-32.0, 1.3, -0.9], 50),
  // s16a — FRONT-WIDE: ghar interior, empty shelf, hero alone, evening.
  s16a: S([-63.6, 1.9, 5.6], [-64.1, 1.3, -0.5], 54),
  // s16b — LOW: hero at the shelf, pained, evening light.
  s16b: S([-64.8, 0.9, 4.4], [-64.0, 1.6, -0.5], 50),
  // s17a — BIG-CLOSE: the twist — book to his chest, sad, face ~50%.
  // v2 fix: camera x = look x = hero's mid-x (-64.1).
  s17a: S([-64.1, 1.7, 2.1], [-64.1, 1.42, 0.4], 42),
  // s17b — RIGHT-CLOSE: same moment from the right, slight smile, last line.
  s17b: S([-63.1, 1.7, 1.7], [-64.05, 1.45, 0.4], 42),
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (the book man, green kurta + moustache) — BEAT TRACKS ----------
// Har shot = 2-5 beats, beat har ~0.9 s. Beat: [u, x, z, R, L, expr, lift, tilt]
// x/z/lift/tilt beats ke beech LINEAR interpolate (har frame badlav);
// R/L/expr beat par switch. step = walk phase (legs beat par planted).
// Split lines: shot A = action ka pehla aadha, shot B = dusra aadha (continuous).
export const HERO = {
  // s01a hook CLOSE — thela ke saamne, kitaab seene par, proud, face ~50%.
  s01a: { s: 1.3, beats: [[0.00, -0.35, 0.55, 'belly', 'belly', 'smile', 0, 2], [0.50, -0.15, 0.50, 'belly', 'belly', 'grin', 0, -2], [1.00, 0.05, 0.45, 'belly', 'belly', 'grin', 0, 0]] },
  // s01b HIGH-WIDE — thela dikhata hai, kitaabon ke dher ki taraf ishara.
  s01b: { s: 1.0, beats: [[0.00, -0.40, 0.55, 'hang', 'point', 'grin', 0, 3], [0.50, -0.25, 0.50, 'hang', 'point', 'grin', 0, -3], [1.00, -0.10, 0.45, 'hang', 'point', 'smile', 0, 0]] },
  // s02a gali FRONT-MED — mohalla ki baat sunta hai, kinare khada, nervous.
  s02a: { s: 1.0, beats: [[0.00, 32.20, 0.90, 'hang', 'hang', 'nervous', 0, 3], [0.50, 32.30, 0.70, 'hang', 'hang', 'nervous', 0, -3], [1.00, 32.40, 0.50, 'hang', 'hang', 'stern', 0, 0]] },
  // s02b FG — aage badhta hai, unki taraf dekhta hai, stern.
  s02b: { s: 1.0, beats: [[0.00, 32.70, 0.55, 'hang', 'hang', 'stern', 0, 2], [0.50, 32.80, 0.65, 'hang', 'hang', 'stern', 0, -2], [1.00, 32.85, 0.70, 'hang', 'hang', 'smile', 0, 0]] },
  // s03a HIGH — tarazu ki taraf chalta hai, kitaab haath me.
  // v2 fix (round 2): kitaab LEFT haath me (tarazu screen-left hai) — pehle
  // RIGHT haath me thi, isliye haath tarazu se ulta disha me ja raha tha.
  s03a: { s: 1.0, beats: [[0.00, -0.70, 0.70, 'hang', 'reach', 'smile', 0.2, 3], [0.50, -0.55, 0.60, 'hang', 'reach', 'smile', 0.5, -3], [1.00, -0.45, 0.50, 'hang', 'reach', 'neutral', 0.7, 0]] },
  // s03b LOW — tarazu par jhukta hai, kitaab palde par rakhta hai, beam tips.
  // v2 fix (round 2): LEFT haath tarazu ki taraf; tilt negative (tarazu ki
  // taraf jhukna) — pehle positive tilt se hero ulta jhuk raha tha.
  s03b: { s: 1.0, beats: [[0.00, -0.50, 0.50, 'hang', 'reach', 'neutral', 0.8, -2], [0.50, -0.55, 0.45, 'hang', 'reach', 'neutral', 1.0, -3], [1.00, -0.60, 0.45, 'hang', 'reach', 'grin', 1.0, -2]] },
  // s04a RIGHT — thela ke peeche khada, kitaabon ka dher dikhata hai.
  s04a: { s: 1.0, beats: [[0.00, -0.50, 0.60, 'hang', 'point', 'grin', 0, 3], [0.50, -0.30, 0.50, 'hang', 'point', 'grin', 0, -3], [1.00, -0.10, 0.45, 'hang', 'point', 'grin', 0, 0]] },
  // s04b CLOSE — chehra + dher, grin.
  s04b: { s: 1.3, beats: [[0.00, -0.10, 0.50, 'hang', 'point', 'grin', 0, 2], [0.50, 0.00, 0.45, 'hang', 'point', 'grin', 0, -2], [1.00, 0.10, 0.45, 'hang', 'point', 'smile', 0, 0]] },
  // s05a FRONT-MED — dher me se phata-cover kitaab nikaalta hai, shock.
  s05a: { s: 1.0, beats: [[0.00, -0.30, 0.60, 'belly', 'belly', 'neutral', 0.3, 3], [0.50, -0.20, 0.55, 'belly', 'belly', 'shock', 0.7, -2], [1.00, -0.10, 0.50, 'belly', 'belly', 'shock', 1.0, 0]] },
  // s05b BIG-CLOSE — kitaab seene par, shock se grin, face ~50%.
  s05b: { s: 1.3, beats: [[0.00, -0.05, 0.50, 'belly', 'belly', 'shock', 0, 2], [0.50, 0.00, 0.45, 'belly', 'belly', 'grin', 0, -2], [1.00, 0.05, 0.45, 'belly', 'belly', 'grin', 0, 0]] },
  // s06a dukaan FRONT-MED — counter ke peeche kitaab kholta hai.
  s06a: { s: 1.3, beats: [[0.00, -32.30, -1.50, 'belly', 'belly', 'shock', 0.2, 3], [0.50, -32.20, -1.50, 'belly', 'belly', 'smile', 0.5, -2], [1.00, -32.10, -1.50, 'belly', 'belly', 'smile', 0.7, 0]] },
  // s06b CLOSE — dono haathon me khuli kitaab, PAGE FLIPS, samajh aata hai.
  s06b: { s: 1.3, beats: [[0.00, -32.15, -1.50, 'belly', 'belly', 'smile', 0, 2], [0.50, -32.10, -1.50, 'belly', 'belly', 'smile', 0, -2], [1.00, -32.05, -1.50, 'belly', 'belly', 'grin', 0, 0]] },
  // s07a school FRONT-MED — bachche ka sawaal sunta hai.
  s07a: { s: 1.0, beats: [[0.00, 63.70, 0.70, 'hang', 'hang', 'smile', 0, 2], [0.50, 63.85, 0.55, 'hang', 'hang', 'smile', 0, -3], [1.00, 64.00, 0.45, 'hang', 'hang', 'smile', 0, 0]] },
  // s07b FG — bachche ke peeche se, hero jawaab deta hai.
  s07b: { s: 1.0, beats: [[0.00, 64.10, 0.40, 'hang', 'hang', 'smile', 0, 2], [0.50, 64.15, 0.35, 'hang', 'hang', 'grin', 0, -2], [1.00, 64.20, 0.30, 'hang', 'hang', 'grin', 0, 0]] },
  // s08 CLOSE — ₹100 wali kitaab bachche ki taraf badhata hai (handover).
  // v2 fix (round 2): L lift 0.3/0.4/0.5 (pehle 0.3/0.7/1.0 — kitaab sir ke
  // upar hawa me tairti lagti thi); ab kitaab seene ki height par hai.
  // v2 fix (round 3): L 'belly' — kitaab seene par, haath kitaab ke paas;
  // pehle 'reach' se haath upar-left ja raha tha jabki kitaab neeche thi.
  s08: { s: 1.3, beats: [[0.00, 63.90, 0.55, 'hang', 'belly', 'grin', 0, -3], [0.50, 64.00, 0.45, 'hang', 'belly', 'grin', 0, 3], [1.00, 64.10, 0.40, 'hang', 'belly', 'grin', 0, 0]] },
  // s09a LEFT — bachche ki hansi par khud hasta hai.
  s09a: { s: 1.0, beats: [[0.00, 64.10, 0.55, 'hang', 'hang', 'laugh', 0, 3], [0.50, 64.20, 0.45, 'hang', 'hang', 'laugh', 0, -3], [1.00, 64.30, 0.40, 'hang', 'hang', 'grin', 0, 0]] },
  // s09b RIGHT — hasta hai, bachcha kinare.
  s09b: { s: 1.3, beats: [[0.00, 64.25, 0.50, 'hang', 'hang', 'laugh', 0, 3], [0.50, 64.30, 0.45, 'hang', 'hang', 'laugh', 0, -3], [1.00, 64.35, 0.40, 'hang', 'hang', 'grin', 0, 0]] },
  // s10a BIG-CLOSE — phate page dekh kar shock, phir pained, face ~50%.
  s10a: { s: 1.3, beats: [[0.00, -32.30, 0.55, 'belly', 'belly', 'shock', 0, 2], [0.50, -32.20, 0.50, 'belly', 'belly', 'nervous', 0, -2], [1.00, -32.10, 0.45, 'belly', 'belly', 'pained', 0, 0]] },
  // s10b LEFT — dukaan-daar paise leta hai, hero pained, jeb ki taraf haath.
  s10b: { s: 1.0, beats: [[0.00, -32.20, 0.50, 'belly', 'hang', 'pained', 0, 3], [0.50, -32.15, 0.45, 'belly', 'hang', 'pained', 0, -3], [1.00, -32.10, 0.40, 'belly', 'hang', 'nervous', 0, 0]] },
  // s11a CLOSE — bachche ko cash lautata hai (note haath se haath jaata hai).
  // v2 fix (round 3): L 'up' se note chehre ke upar se ud raha tha (f1145
  // me note aankh par tha) — ab L 'belly' (dono haath kitaab par, seene par)
  // aur note seene se bachche ke haath tak jaata hai, chehre se neeche.
  s11a: { s: 1.3, beats: [[0.00, -0.30, 0.60, 'belly', 'belly', 'stern', 0, 3], [0.50, -0.15, 0.50, 'belly', 'belly', 'stern', 0, -3], [1.00, 0.00, 0.45, 'belly', 'belly', 'smile', 0, 0]] },
  // s11b HIGH — agli kitaab ke page palat kar check karta hai.
  s11b: { s: 1.0, beats: [[0.00, -0.10, 0.55, 'belly', 'belly', 'smile', 0, 2], [0.50, 0.00, 0.50, 'belly', 'belly', 'smile', 0, -2], [1.00, 0.10, 0.45, 'belly', 'belly', 'grin', 0, 0]] },
  // s12a FRONT-MED — counter ke peeche, dono kitaabon ki taraf ishara.
  s12a: { s: 1.0, beats: [[0.00, -32.20, -1.50, 'hang', 'point', 'smile', 0, 3], [0.50, -32.10, -1.50, 'hang', 'point', 'smile', 0, -3], [1.00, -32.00, -1.50, 'hang', 'point', 'grin', 0, 0]] },
  // s12b — NO HERO (object close-up: tags ₹170 / ₹400).
  // s13a LEFT — gharon ki taraf ishara, darwazon par kitaabon ke dher.
  s13a: { s: 1.0, beats: [[0.00, 31.50, 0.70, 'hang', 'point', 'smile', 0, 3], [0.50, 31.80, 0.55, 'hang', 'point', 'smile', 0, -3], [1.00, 32.00, 0.45, 'hang', 'point', 'grin', 0, 0]] },
  // s13b HIGH — gali me chalta hai, kitaab haath me, log aate hain.
  s13b: { s: 1.0, beats: [[0.00, 31.50, 0.90, 'reach', 'hang', 'grin', 0.3, 3], [0.50, 31.90, 0.60, 'reach', 'hang', 'grin', 0.6, -3], [1.00, 32.20, 0.40, 'reach', 'hang', 'grin', 0.9, 0]] },
  // s14a FRONT-MED — log kitaabein leke aate hain, hero leta hai.
  s14a: { s: 1.0, beats: [[0.00, 31.60, 0.90, 'reach', 'hang', 'grin', 0.3, 3], [0.50, 31.90, 0.60, 'reach', 'hang', 'grin', 0.6, -3], [1.00, 32.10, 0.45, 'reach', 'hang', 'grin', 0.9, 0]] },
  // s14b LOW — aurat se kitaab leta hai, neeche se angle.
  s14b: { s: 1.0, beats: [[0.00, 32.00, 0.60, 'reach', 'hang', 'grin', 0.5, 4], [0.50, 32.10, 0.50, 'reach', 'hang', 'grin', 0.8, -3], [1.00, 32.20, 0.40, 'reach', 'hang', 'laugh', 1.0, 0]] },
  // s15a CLOSE — counter ke peeche cash gin-ta hai (notes move karte hain).
  // v2: haath counter par (belly) — reach+lift se haath sir se upar uth ke
  // cut ho rahe the, ginna nahi lagta tha.
  s15a: { s: 1.3, beats: [[0.00, -32.25, -1.50, 'belly', 'belly', 'grin', 0, -3], [0.50, -32.15, -1.50, 'belly', 'belly', 'grin', 0, 3], [1.00, -32.05, -1.50, 'belly', 'belly', 'laugh', 0, 0]] },
  // s15b FRONT-MED — tally board ₹40,000 + cash, grin.
  s15b: { s: 1.0, beats: [[0.00, -32.20, -1.50, 'belly', 'belly', 'grin', 0, -3], [0.50, -32.10, -1.50, 'belly', 'belly', 'grin', 0, 3], [1.00, -32.00, -1.50, 'belly', 'belly', 'laugh', 0, 0]] },
  // s16a FRONT-WIDE — ghar me akela, khaali shelf aur matka, shaam.
  s16a: { s: 1.0, beats: [[0.00, -64.70, 0.70, 'hang', 'hang', 'neutral', 0, 2], [0.50, -64.40, 0.55, 'hang', 'hang', 'neutral', 0, -3], [1.00, -64.20, 0.45, 'hang', 'hang', 'pained', 0, 0]] },
  // s16b LOW — shelf ke paas, akela book dekhta hai, pained.
  s16b: { s: 1.0, beats: [[0.00, -64.30, 0.60, 'hang', 'hang', 'pained', 0, 3], [0.50, -64.15, 0.50, 'hang', 'hang', 'pained', 0, -3], [1.00, -64.00, 0.40, 'hang', 'hang', 'smile', 0, 0]] },
  // s17a BIG-CLOSE — twist: kitaab seene se lagata hai, sad, face ~50%.
  s17a: { s: 1.3, beats: [[0.00, -64.20, 0.55, 'belly', 'belly', 'smile', 0, 2], [0.50, -64.10, 0.50, 'belly', 'belly', 'pained', 0, -2], [1.00, -64.00, 0.45, 'belly', 'belly', 'smile', 0, 0]] },
  // s17b RIGHT-CLOSE — halki smile, aakhri line, face ~45%.
  s17b: { s: 1.3, beats: [[0.00, -64.10, 0.50, 'belly', 'belly', 'smile', 0, 2], [0.50, -64.00, 0.45, 'belly', 'belly', 'grin', 0, -2], [1.00, -63.90, 0.40, 'belly', 'belly', 'smile', 0, 0]] },
};

// ---------- CAST (hero ke alawa) — BEAT TRACKS (same format as HERO) ----------
// Cast hero se door khada hota hai — kabhi seedha hero ke peeche nahi.
export const CAST = {
  s02a: [
    { who: 'mohalla', s: 1.0, beats: [[0.00, 33.00, -0.80, 'point', 'hang', 'stern', 0, 3], [0.50, 33.05, -0.75, 'point', 'hang', 'stern', 0, -3], [1.00, 33.10, -0.70, 'point', 'hang', 'smile', 0, 0]] },
    { who: 'mohalla2', s: 1.0, beats: [[0.00, 33.40, -0.40, 'hang', 'hang', 'smile', 0, -2], [1.00, 33.45, -0.35, 'hang', 'hang', 'grin', 0, 2]] },
  ],
  s02b: [
    { who: 'mohalla', s: 1.0, beats: [[0.00, 33.00, -0.70, 'point', 'hang', 'stern', 0, 3], [1.00, 33.05, -0.65, 'point', 'hang', 'smile', 0, 0]] },
    { who: 'mohalla2', s: 1.0, beats: [[0.00, 33.45, -0.35, 'hang', 'hang', 'grin', 0, -2], [1.00, 33.50, -0.30, 'hang', 'hang', 'grin', 0, 2]] },
  ],
  s07a: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, 63.30, 0.30, 'point', 'hang', 'smile', 0, 3], [0.50, 63.40, 0.25, 'point', 'hang', 'smile', 0, -3], [1.00, 63.50, 0.20, 'point', 'hang', 'smile', 0, 0]] },
  ],
  s07b: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, 63.30, 0.55, 'hang', 'hang', 'smile', 0, 3], [0.50, 63.35, 0.60, 'hang', 'hang', 'smile', 0, -3], [1.00, 63.40, 0.65, 'hang', 'hang', 'grin', 0, 0]] },
  ],
  s08: [
    // v2 fix (round 2): bachcha 0.15 m hero ke paas (63.45) — pehle door tha,
    // isliye hero ka chehra right edge par aur bachcha left edge par kata tha.
    { who: 'bachcha', s: 0.75, beats: [[0.00, 63.45, 0.30, 'hang', 'hang', 'smile', 0, 3], [0.50, 63.50, 0.25, 'reach', 'hang', 'grin', 0.6, -3], [1.00, 63.55, 0.20, 'reach', 'hang', 'grin', 0.9, 0]] },
  ],
  s09a: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, 63.60, 0.30, 'hang', 'hang', 'laugh', 0, 4], [0.50, 63.70, 0.25, 'hang', 'hang', 'laugh', 0, -4], [1.00, 63.80, 0.20, 'hang', 'hang', 'grin', 0, 0]] },
    { who: 'bachcha2', s: 0.72, beats: [[0.00, 64.70, 0.60, 'hang', 'hang', 'laugh', 0, -3], [1.00, 64.75, 0.55, 'hang', 'hang', 'smile', 0, 3]] },
  ],
  s09b: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, 63.35, 0.25, 'hang', 'hang', 'laugh', 0, 3], [1.00, 63.45, 0.20, 'hang', 'hang', 'grin', 0, 0]] },
    { who: 'bachcha2', s: 0.72, beats: [[0.00, 65.10, 0.60, 'hang', 'hang', 'laugh', 0, -3], [1.00, 65.15, 0.55, 'hang', 'hang', 'smile', 0, 3]] },
  ],
  s10a: [
    { who: 'seller', s: 1.0, beats: [[0.00, -33.20, -1.60, 'hang', 'hang', 'neutral', 0, 3], [1.00, -33.15, -1.55, 'hang', 'hang', 'smile', 0, 0]] },
  ],
  s10b: [
    { who: 'seller', s: 1.0, beats: [[0.00, -33.15, -1.55, 'reach', 'hang', 'smile', 0.3, 3], [0.50, -33.10, -1.50, 'reach', 'hang', 'smile', 0.5, -3], [1.00, -33.05, -1.50, 'reach', 'hang', 'grin', 0.7, 0]] },
  ],
  s11a: [
    // v2 fix (round 3): bachche ka haath lift 1.0/1.4/1.4 — haath khuli
    // kitaab ke upar (1.32 m) rehta hai, isliye note kitaab ke peeche nahi chhupta.
    { who: 'bachcha', s: 0.75, beats: [[0.00, -0.80, 0.30, 'hang', 'hang', 'smile', 0, 3], [0.50, -0.70, 0.25, 'reach', 'hang', 'grin', 1.4, -3], [1.00, -0.60, 0.20, 'reach', 'hang', 'grin', 1.4, 0]] },
  ],
  s11b: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, -0.70, 0.30, 'hang', 'up', 'smile', 0, 3], [1.00, -0.60, 0.25, 'hang', 'up', 'grin', 0, 0]] },
  ],
  s13a: [
    { who: 'mohalla', s: 1.0, beats: [[0.00, 33.60, 0.90, 'hang', 'hang', 'smile', 0, 2], [1.00, 33.65, 0.85, 'hang', 'hang', 'smile', 0, -2]] },
    { who: 'seller', s: 1.0, beats: [[0.00, 31.20, 0.80, 'hang', 'hang', 'smile', 0.3, -2], [1.00, 31.25, 0.75, 'hang', 'hang', 'grin', 0.6, 2]] },
  ],
  s13b: [
    { who: 'mohalla', s: 1.0, beats: [[0.00, 31.00, 1.20, 'reach', 'hang', 'smile', 0.3, 3], [0.50, 31.30, 0.80, 'reach', 'hang', 'smile', 0.6, -3], [1.00, 31.60, 0.50, 'reach', 'hang', 'grin', 0.9, 0]] },
  ],
  s14a: [
    { who: 'mohalla', s: 1.0, beats: [[0.00, 30.90, 1.20, 'reach', 'hang', 'smile', 0.3, 3], [0.50, 31.30, 0.80, 'reach', 'hang', 'smile', 0.6, -3], [1.00, 31.60, 0.50, 'reach', 'hang', 'grin', 0.9, 0]] },
    { who: 'bachcha', s: 0.75, beats: [[0.00, 33.80, 1.00, 'reach', 'hang', 'grin', 0.3, -3], [1.00, 33.95, 0.70, 'reach', 'hang', 'grin', 0.6, 2]] },
  ],
  s14b: [
    { who: 'seller', s: 1.0, beats: [[0.00, 31.20, 0.90, 'reach', 'hang', 'smile', 0.3, 3], [0.50, 31.25, 0.70, 'reach', 'hang', 'smile', 0.6, -3], [1.00, 31.30, 0.50, 'reach', 'hang', 'grin', 0.9, 0]] },
  ],
};

// HAND PROPS: book / bookTorn / bookOpen / book100 / cashSingle / cashStack.
// Two-handed chest hold = 'belly'/'belly' (book covers both hands — genuine grip).
// s08: the book is extended with the LEFT hand toward the kid (kid is screen-left).
export const HAND_PROPS = {
  s01a: [{ side: 'R', kind: 'book' }],
  s03a: [{ side: 'L', kind: 'book' }],
  s03b: [{ side: 'L', kind: 'book' }],
  s05a: [{ side: 'R', kind: 'bookTorn' }],
  s05b: [{ side: 'R', kind: 'bookTorn' }],
  s06a: [{ side: 'R', kind: 'bookOpen' }],
  s06b: [{ side: 'R', kind: 'bookOpen' }],
  s08: [{ side: 'L', kind: 'book100' }],
  s10a: [{ side: 'R', kind: 'bookTorn' }],
  s10b: [{ side: 'R', kind: 'bookTorn' }],
  s11a: [{ side: 'R', kind: 'bookOpen' }],
  s11b: [{ side: 'R', kind: 'bookOpen' }],
  s15a: [{ side: 'R', kind: 'cashStack' }, { side: 'L', kind: 'book' }],
  s15b: [{ side: 'R', kind: 'cashStack' }, { side: 'L', kind: 'book' }],
  s17a: [{ side: 'R', kind: 'book' }],
  s17b: [{ side: 'R', kind: 'book' }],
};

// SPEAK — dialogue shots: whose mouth moves with the voice envelope.
// (Narration shots me munh nahi hilta — voiceover hai, Gullak jaisa.)
// hero speaks: s08 (₹100 offer), s17a/s17b (last line). kid speaks: s07a/s07b, s09a/s09b.
// mohalla speaks: s02a/s02b.
export const SPEAK = {
  hero: ['s08', 's17a', 's17b'],
  bachcha: ['s07a', 's07b', 's09a', 's09b'],
  mohalla: ['s02a', 's02b'],
};

// Per-shot set props (main.js toggles) — numbers as objects, only in their shot.
export const PROP_SHOTS = {
  tagBooks: ['s12a', 's12b'],   // counter par do kitaabein: tags ₹170 (sarkari) aur ₹400 (private)
  cashPileDukaan: ['s15a', 's15b'], // hisaab — counter par cash ka dher + kitaabein
  bookPileGali: ['s13a', 's13b', 's14a', 's14b'], // gali me gharon ke darwaze par kitaabon ke dher
  scaleThela: ['s03a', 's03b'], // raddi past — thela par tarazu (USED: beam tips, book on the pan)
  tallyBoard: ['s15b'],         // hisaab tally — counter par khada board: ₹40,000
  countNotes: ['s15a'],         // cash counting — counter par ek-ek note gin-ta hai
  passingNote: ['s11a', 's11b'],        // refund — note hero ke haath se bachche ke haath jaata hai
};

// ---------- BEAT-TRACK INTERPRETER (Bottle jaisa, FIX 1 Dec) ----------
// Beat: [u, x, z, R, L, expr, lift, tilt]. x/z/lift/tilt = LINEAR interp
// (har frame badlav); R/L/expr = latest beat (switch at beat). step = walk phase.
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
