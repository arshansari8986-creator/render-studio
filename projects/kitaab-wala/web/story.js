// "Kitaab Wala" — FULL story (18 lines, 64.19 s, 17 shots, 1925f @30fps).
// PURANA TARIKA (Mirror kit) + Gullak Short craft: STATIC locked-off cameras,
// angle variety (front / high / low / left / right), first shot of each place =
// full wide of the complete place, then closer shots inside it. Shot boundaries
// from REAL Jovial voice word timings (proportional: words/line / 305 x 64.19 s,
// contiguous 0.00 -> 64.19). NO captions. Numbers ONLY as objects (price tag on
// the book in hand, cash notes, the book itself) — NEVER on a board, NO paper maths.
// Sets: THELA (0, warm cream + deep green) + GALI (+32, street) + DUKAAN (-32,
// indoor bookshop) + SCHOOL (+64, school gate) + GHAR (-64, house, evening).
// Colour: ONE main colour — warm old-paper cream + deep green. Bright daylight.
// Hero: the book man (green kurta, moustache). Lip-sync: mouth from ENV on
// dialogue shots only (SPEAK). Voice says "sarkari kitaab" (not NCERT) — on-screen
// text must match the VOICE; tags show numbers only, so no conflict.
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

// ---------- SHOTS: [id, firstLine, lastLine, set, env] ----------
// s01 spans L1+L2 (hook wide). s08 is the short price-tag insert (2.32 s).
const SHOT_DEFS = [
  ['s01', 1, 2, 'thela', 'day'],
  ['s02', 3, 3, 'gali', 'day'],
  ['s03', 4, 4, 'thela', 'day'],
  ['s04', 5, 5, 'thela', 'day'],
  ['s05', 6, 6, 'thela', 'day'],
  ['s06', 7, 7, 'dukaan', 'day'],
  ['s07', 8, 8, 'school', 'day'],
  ['s08', 9, 9, 'school', 'day'],
  ['s09', 10, 10, 'school', 'day'],
  ['s10', 11, 11, 'dukaan', 'day'],
  ['s11', 12, 12, 'thela', 'day'],
  ['s12', 13, 13, 'dukaan', 'day'],
  ['s13', 14, 14, 'gali', 'day'],
  ['s14', 15, 15, 'gali', 'day'],
  ['s15', 16, 16, 'dukaan', 'day'],
  ['s16', 17, 17, 'ghar', 'evening'],
  ['s17', 18, 18, 'ghar', 'evening'],
];
export const SHOTS = [];
for (const [id, l0, l1, set, env] of SHOT_DEFS) {
  const a = Math.round(LINES[l0 - 1][1] * FPS);
  const b = l1 + 1 <= LINES.length ? Math.round(LINES[l1][1] * FPS) : TOTAL_FRAMES;
  SHOTS.push([id, a, b, set, env, l0]);
}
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
// Angle variety: s01 front eye-level · s02 front · s03 HIGH · s04 LOW ·
// s05 front close · s06 front · s07 front · s08 front close · s09 RIGHT close ·
// s10 LEFT · s11 RIGHT close · s12 front · s13 LEFT · s14 HIGH · s15 front close ·
// s16 front · s17 front close.
const S = (pos, look, fov) => [pos, look, fov, 0, pos, look, fov, 0];

export const CAMS = {
  // s01 — hook: thela full of old books, hero BIG centre, front eye-level wide.
  s01: S([0.3, 1.85, 5.4], [0, 1.35, -0.5], 48),
  // s02 — gali: mohalla men talking, hero listening at the edge.
  s02: S([33.4, 2.0, 5.0], [32.9, 1.45, -1.2], 52),
  // s03 — HIGH: looking down at the thela (raddi past — weighing books).
  s03: S([0.5, 3.4, 5.6], [0, 0.7, -0.8], 54),
  // s04 — LOW: thela + book pile towering, hero from below.
  s04: S([-0.8, 1.1, 5.8], [0.3, 1.6, -1.0], 50),
  // s05 — front close: hero holds up the torn-cover book (discovery).
  // FIX 2 Dec: camera lowered + fov 42 (sky was ~30%) and tilt beats zeroed —
  // body tilt rotated the drawn 'reach' hand off the card edge, so the book
  // floated 0.16 above the visible hand. Tilt 0 keeps the hand on-canvas.
  s05: S([0.75, 1.9, 4.4], [0.35, 1.5, 0.3], 42),
  // s06 — dukaan: hero at the counter examining the book, close.
  s06: S([-31.5, 1.9, 5.2], [-32.2, 1.3, -1.0], 52),
  // s07 — school gate: kid asks the price, hero answers.
  s07: S([64.6, 1.9, 4.4], [63.9, 1.4, -0.5], 50),
  // s08 — school close: the ₹100 tag on the book in the hero's hand.
  s08: S([64.35, 2.0, 4.2], [64, 1.6, 0.3], 46),
  // s09 — school close from the RIGHT: kid laughs.
  s09: S([63.6, 1.9, 4.6], [64.4, 1.5, 0.2], 46),
  // s10 — dukaan from the LEFT: the torn-pages mistake.
  s10: S([-33.4, 1.9, 5.0], [-32.2, 1.3, -0.5], 52),
  // s11 — thela close from the RIGHT: refund + flipping pages (the rule).
  s11: S([0.9, 1.9, 4.8], [0.2, 1.4, -0.6], 50),
  // s12 — dukaan: two books on the counter, tags ₹170 and ₹400.
  s12: S([-31.8, 1.9, 4.8], [-32.2, 1.3, -1.0], 50),
  // s13 — gali from the LEFT: houses, books piled at doors.
  s13: S([30.8, 1.9, 5.2], [32.5, 1.3, -1.0], 52),
  // s14 — gali HIGH: people carrying books toward the thela.
  s14: S([33.8, 2.6, 6.2], [32.0, 1.0, -0.5], 54),
  // s15 — dukaan close: cash stack in one hand, book in the other (hisaab).
  s15: S([-32.6, 2.0, 4.4], [-32.0, 1.4, -0.8], 48),
  // s16 — ghar: hero alone at home, empty shelf + matka.
  s16: S([-63.5, 1.9, 5.2], [-64.2, 1.3, -1.0], 52),
  // s17 — ghar close: the twist — "main kitaabein padh nahi sakta".
  s17: S([-64.2, 2.0, 4.4], [-64, 1.6, 0.3], 46),
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (the book man, green kurta + moustache) — BEAT TRACKS ----------
// Har shot = 3-6 beats, beat har ~0.9 s. Beat: [u, x, z, R, L, expr, lift, tilt]
// x/z/lift/tilt beats ke beech SMOOTH interpolate hote hain (har frame badlav);
// R/L/expr beat par switch hote hain. lift sirf 'reach' arm ko uthata hai.
export const HERO = {
  // s01 hook — thela ke saamne, kitaabon ki taraf ishara, proud.
  s01: { s: 1.0, beats: [[0.00, -0.60, 0.55, 'hang', 'point', 'smile', 0, 3], [0.25, -0.40, 0.50, 'hang', 'point', 'smile', 0, -3], [0.50, -0.25, 0.50, 'hang', 'point', 'grin', 0, 3], [0.75, -0.05, 0.45, 'hang', 'point', 'grin', 0, -2], [1.00, 0.15, 0.45, 'hang', 'point', 'grin', 0, 0]] },
  // s02 gali — mohalla ki baat sunta hai, nervous phir stern.
  s02: { s: 1.0, beats: [[0.00, 32.00, 0.90, 'hang', 'hang', 'nervous', 0, 3], [0.33, 32.20, 0.60, 'hang', 'hang', 'nervous', 0, -3], [0.66, 32.30, 0.40, 'hang', 'hang', 'stern', 0, 2], [1.00, 32.40, 0.30, 'hang', 'hang', 'stern', 0, 0]] },
  // s03 HIGH — thela par kitaabein tolta hai (raddi past), tarazu ki taraf jhukna.
  s03: { s: 1.0, beats: [[0.00, -0.60, 0.60, 'reach', 'hang', 'smile', 0.2, 4], [0.33, -0.30, 0.50, 'reach', 'hang', 'smile', 0.5, -3], [0.66, -0.05, 0.45, 'reach', 'hang', 'neutral', 0.8, 2], [1.00, 0.15, 0.40, 'reach', 'hang', 'neutral', 1.0, 0]] },
  // s04 LOW — thela ke peeche khada, kitaabon ka dher dikhata hai.
  s04: { s: 1.0, beats: [[0.00, -0.50, 0.60, 'hang', 'point', 'grin', 0, 3], [0.50, -0.10, 0.50, 'hang', 'point', 'grin', 0, -3], [1.00, 0.20, 0.45, 'hang', 'point', 'grin', 0, 0]] },
  // s05 discovery — phata-cover kitaab upar uthata hai, shock se grin.
  // FIX 2 Dec: tilt beats 0 (see CAMS s05) — tilt rotated the raised hand off
  // the card edge and the book floated above it. Expression + lift carry it.
  s05: { s: 1.3, beats: [[0.00, -0.25, 0.55, 'reach', 'hang', 'shock', 0.2, 0], [0.33, -0.05, 0.50, 'reach', 'hang', 'shock', 0.6, 0], [0.66, 0.10, 0.45, 'reach', 'hang', 'grin', 0.9, 0], [1.00, 0.20, 0.40, 'reach', 'hang', 'grin', 1.0, 0]] },
  // s06 dukaan — counter par kitaab khol kar dekhta hai, samajh aata hai.
  s06: { s: 1.0, beats: [[0.00, -32.60, 0.60, 'reach', 'hang', 'shock', 0.2, 3], [0.33, -32.35, 0.50, 'reach', 'hang', 'smile', 0.5, -3], [0.66, -32.15, 0.45, 'reach', 'hang', 'smile', 0.7, 2], [1.00, -32.00, 0.40, 'reach', 'hang', 'grin', 0.9, 0]] },
  // s07 school — bachche ka sawaal sunta hai, jawaab deta hai.
  s07: { s: 1.0, beats: [[0.00, 63.60, 0.70, 'hang', 'hang', 'smile', 0, 2], [0.50, 63.90, 0.50, 'hang', 'hang', 'smile', 0, -3], [1.00, 64.10, 0.40, 'hang', 'hang', 'smile', 0, 0]] },
  // s08 price tag close — ₹100 wali kitaab aage badhata hai.
  s08: { s: 1.3, beats: [[0.00, 63.80, 0.55, 'reach', 'hang', 'grin', 0.3, -3], [0.50, 64.00, 0.45, 'reach', 'hang', 'grin', 0.7, 3], [1.00, 64.15, 0.40, 'reach', 'hang', 'grin', 1.0, 0]] },
  // s09 laugh — bachche ki hansi par khud hasta hai.
  s09: { s: 1.3, beats: [[0.00, 64.10, 0.55, 'hang', 'hang', 'laugh', 0, 3], [0.50, 64.25, 0.45, 'hang', 'hang', 'laugh', 0, -3], [1.00, 64.35, 0.40, 'hang', 'hang', 'grin', 0, 0]] },
  // s10 galti — phate page dekh kar nervous, phir pained.
  s10: { s: 1.0, beats: [[0.00, -32.60, 0.60, 'reach', 'hang', 'nervous', 0.2, 3], [0.33, -32.35, 0.50, 'reach', 'hang', 'nervous', 0.5, -3], [0.66, -32.15, 0.45, 'reach', 'hang', 'pained', 0.7, 2], [1.00, -32.00, 0.40, 'reach', 'hang', 'pained', 0.9, 0]] },
  // s11 niyam — paise lautata hai (left hand cash), kitaab palat ta hai (right).
  s11: { s: 1.3, beats: [[0.00, -0.30, 0.60, 'reach', 'reach', 'stern', 0.3, 3], [0.33, -0.05, 0.50, 'reach', 'reach', 'stern', 0.6, -3], [0.66, 0.15, 0.45, 'reach', 'reach', 'smile', 0.9, 2], [1.00, 0.25, 0.40, 'reach', 'reach', 'smile', 1.0, 0]] },
  // s12 two books — dono kitaabon ki taraf ishara, ek-ek karke.
  s12: { s: 1.0, beats: [[0.00, -32.00, 0.60, 'hang', 'point', 'smile', 0, 3], [0.50, -31.90, 0.50, 'hang', 'point', 'smile', 0, -3], [1.00, -31.80, 0.45, 'hang', 'point', 'grin', 0, 0]] },
  // s13 gali — gharon ki taraf ishara, kitaabein dher par.
  s13: { s: 1.0, beats: [[0.00, 31.50, 0.70, 'hang', 'point', 'smile', 0, 3], [0.50, 31.90, 0.50, 'hang', 'point', 'smile', 0, -3], [1.00, 32.20, 0.40, 'hang', 'point', 'grin', 0, 0]] },
  // s14 gali HIGH — log kitaabein leke aate hain, hero unhe leta hai.
  s14: { s: 1.0, beats: [[0.00, 31.40, 0.90, 'reach', 'hang', 'grin', 0.3, 3], [0.33, 31.80, 0.60, 'reach', 'hang', 'grin', 0.6, -3], [0.66, 32.10, 0.45, 'reach', 'hang', 'grin', 0.9, 2], [1.00, 32.30, 0.35, 'reach', 'hang', 'grin', 1.0, 0]] },
  // s15 hisaab — ek haath me cash, ek me kitaab, gin-ta hai.
  s15: { s: 1.3, beats: [[0.00, -32.50, 0.55, 'reach', 'reach', 'grin', 0.3, -3], [0.33, -32.25, 0.50, 'reach', 'reach', 'grin', 0.6, 3], [0.66, -32.05, 0.45, 'reach', 'reach', 'grin', 0.9, -2], [1.00, -31.90, 0.40, 'reach', 'reach', 'laugh', 1.0, 0]] },
  // s16 ghar — akela, khaali shelf aur matka, neutral se pained.
  s16: { s: 1.0, beats: [[0.00, -64.80, 0.70, 'hang', 'hang', 'neutral', 0, 2], [0.25, -64.50, 0.55, 'hang', 'hang', 'neutral', 0, -3], [0.50, -64.25, 0.50, 'hang', 'hang', 'pained', 0, 3], [0.75, -64.05, 0.45, 'hang', 'hang', 'pained', 0, -2], [1.00, -63.90, 0.40, 'hang', 'hang', 'smile', 0, 0]] },
  // s17 twist close — kitaab seene se lagata hai, halki smile.
  s17: { s: 1.3, beats: [[0.00, -64.30, 0.55, 'belly', 'belly', 'smile', 0, 3], [0.33, -64.15, 0.50, 'belly', 'belly', 'smile', 0, -3], [0.66, -64.00, 0.45, 'belly', 'belly', 'grin', 0, 2], [1.00, -63.90, 0.40, 'belly', 'belly', 'smile', 0, 0]] },
};

// ---------- CAST (hero ke alawa) — BEAT TRACKS (same format as HERO) ----------
// Cast hero se door khada hota hai — kabhi seedha hero ke peeche nahi.
export const CAST = {
  s02: [
    { who: 'mohalla', s: 1.0, beats: [[0.00, 33.00, -0.80, 'point', 'hang', 'stern', 0, 3], [0.50, 33.05, -0.75, 'point', 'hang', 'stern', 0, -3], [1.00, 33.10, -0.70, 'point', 'hang', 'smile', 0, 0]] },
    { who: 'mohalla2', s: 1.0, beats: [[0.00, 33.55, -0.40, 'hang', 'hang', 'smile', 0, -2], [1.00, 33.60, -0.35, 'hang', 'hang', 'grin', 0, 2]] },
  ],
  s07: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, 63.30, 0.30, 'point', 'hang', 'smile', 0, 3], [0.50, 63.45, 0.25, 'point', 'hang', 'smile', 0, -3], [1.00, 63.55, 0.20, 'point', 'hang', 'smile', 0, 0]] },
  ],
  s08: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, 63.30, 0.30, 'reach', 'hang', 'smile', 0.3, 3], [1.00, 63.45, 0.25, 'reach', 'hang', 'grin', 0.6, -2]] },
  ],
  s09: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, 63.30, 0.30, 'hang', 'hang', 'laugh', 0, 4], [0.50, 63.45, 0.25, 'hang', 'hang', 'laugh', 0, -4], [1.00, 63.55, 0.20, 'hang', 'hang', 'grin', 0, 0]] },
    { who: 'bachcha2', s: 0.72, beats: [[0.00, 65.10, 0.60, 'hang', 'hang', 'laugh', 0, -3], [1.00, 65.15, 0.55, 'hang', 'hang', 'smile', 0, 3]] },
  ],
  s10: [
    { who: 'seller', s: 1.0, beats: [[0.00, -33.20, -1.60, 'reach', 'hang', 'smile', 0.3, 3], [0.50, -33.15, -1.55, 'reach', 'hang', 'smile', 0.5, -3], [1.00, -33.10, -1.50, 'reach', 'hang', 'grin', 0.7, 0]] },
  ],
  s11: [
    { who: 'bachcha', s: 0.75, beats: [[0.00, -0.80, 0.30, 'reach', 'hang', 'smile', 0.3, 3], [0.50, -0.65, 0.25, 'reach', 'hang', 'grin', 0.6, -3], [1.00, -0.55, 0.20, 'reach', 'hang', 'grin', 0.8, 0]] },
  ],
  s13: [
    { who: 'mohalla', s: 1.0, beats: [[0.00, 33.60, 0.90, 'hang', 'hang', 'smile', 0, 2], [1.00, 33.65, 0.85, 'hang', 'hang', 'smile', 0, -2]] },
    { who: 'seller', s: 1.0, beats: [[0.00, 31.20, 0.80, 'reach', 'hang', 'smile', 0.3, -2], [1.00, 31.25, 0.75, 'reach', 'hang', 'grin', 0.6, 2]] },
  ],
  s14: [
    { who: 'mohalla', s: 1.0, beats: [[0.00, 30.90, 1.20, 'reach', 'hang', 'smile', 0.3, 3], [0.50, 31.30, 0.80, 'reach', 'hang', 'smile', 0.6, -3], [1.00, 31.60, 0.50, 'reach', 'hang', 'grin', 0.9, 0]] },
    { who: 'bachcha', s: 0.75, beats: [[0.00, 33.80, 1.00, 'reach', 'hang', 'grin', 0.3, -3], [1.00, 33.95, 0.70, 'reach', 'hang', 'grin', 0.6, 2]] },
  ],
};

// HAND PROPS: book / bookTorn / bookOpen / book100 / cashSingle / cashStack.
// 'book' left hand on s15, 'cashStack' right hand on s15.
export const HAND_PROPS = {
  s05: [{ side: 'R', kind: 'bookTorn' }],
  s06: [{ side: 'R', kind: 'bookOpen' }],
  s08: [{ side: 'R', kind: 'book100' }],
  s10: [{ side: 'R', kind: 'bookTorn' }],
  s11: [{ side: 'R', kind: 'bookOpen' }, { side: 'L', kind: 'cashSingle' }],
  s15: [{ side: 'R', kind: 'cashStack' }, { side: 'L', kind: 'book' }],
  s17: [{ side: 'R', kind: 'book' }],
};

// SPEAK — dialogue shots: whose mouth moves with the voice envelope.
// (Narration shots me munh nahi hilta — voiceover hai, Gullak jaisa.)
// hero speaks: s08 (₹100 offer), s17 (last line). kid speaks: s07, s09.
// mohalla speaks: s02.
export const SPEAK = {
  hero: ['s08', 's17'],
  bachcha: ['s07', 's09'],
  mohalla: ['s02'],
};

// Per-shot set props (main.js toggles) — numbers as objects, only in their shot.
export const PROP_SHOTS = {
  tagBooks: ['s12'],        // counter par do kitaabein: tags ₹170 (sarkari) aur ₹400 (private)
  cashPileDukaan: ['s15'],  // hisaab — counter par cash ka dher + kitaabein
  bookPileGali: ['s13', 's14'], // gali me gharon ke darwaze par kitaabon ke dher
  scaleThela: ['s03'],      // raddi past — thela par tarazu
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
