// "Baal Wala" — FULL story (L1–L22, 41 shots, 1937f @30fps = 64.55 s).
// Shot boundaries from REAL Jovial voice word timings (audio/word_timings.json):
// L1 0–3.74s, L2 4.20–6.64s, L3 6.64–9.06s, L4 9.06–12.84s, L5 12.84–15.88s,
// L6 16.24–17.74s, L7 17.74–20.14s, L8 20.54–22.62s, L9 22.62–25.86s,
// L10 26.20–28.66s, L11 29.04–31.40s, L12 31.54–34.20s, L13 34.58–36.20s,
// L14 36.62–38.14s, L15 38.56–40.82s, L16 41.00–44.66s, L17 44.66–48.24s,
// L18 48.60–52.96s, L19 52.96–56.52s, L20 57.08–59.56s, L21 59.90–61.64s,
// L22 62.00–64.12s (tail to 1937f).
// Sets: saloon (origin 0,0,0) + gali (origin -28,0,0). Boards ONLY — NO captions.
// Hero numbers: ₹84,314 (gold board, saloon back wall), ₹137 (L17 board),
// ₹119.5 CRORE (L18 high banner), 3 SEPTEMBER 2026 (L19 notice, left wall).
// Boxes (dibbe) are the LIVING TALLY — L20 shows THREE full boxes (2 counter + 1 floor).
// Close-up recipe (LAYOUT LOCK): s=2.0, camera ~3.8 in front at face height (~2.9),
// fov 40 — whole face with margin (Muft Zameen s=2.2 @ 2.4 cropped the face — never again).
// NAAI never speaks dialogue (voiceover); his mouth stays closed, expression acts.
// No expression morph in engine (toon.js has no expr blend) — expression changes per shot.
import { clamp } from './motion.js';

export const FPS = 30;
export const TOTAL = 1937;

// ---------- shots: [id, a, b, set, env, beat, sub] ----------
// b1 hook L1 · b2 world L2–L3 · b3 routine L4–L6 · b4 strange act L7–L9
// b5 doubt L10–L12 · b6 realisation L13–L15 · b7 REVEAL L16–L17
// b8 PROOF L18–L19 · b9 LOOP ending L20–L22
export const SHOTS = [
  // --- sample shots (QA'd, unchanged) ---
  ['s01a', 0, 56, 'saloon', 'morning', 'b1', 0],
  ['s01b', 56, 112, 'saloon', 'morning', 'b1', 0],
  ['s02a', 112, 160, 'gali', 'day', 'b2', 0],
  ['s02b', 160, 199, 'gali', 'day', 'b2', 0],
  ['s03a', 199, 245, 'gali', 'day', 'b2', 0],
  ['s03b', 245, 272, 'saloon', 'day', 'b2', 0],
  ['s04a', 272, 328, 'saloon', 'day', 'b3', 0],
  ['s04b', 328, 385, 'saloon', 'day', 'b3', 0],
  ['s05a', 385, 432, 'saloon', 'evening', 'b3', 0],
  ['s05b', 432, 476, 'saloon', 'evening', 'b3', 0],
  ['s06a', 476, 532, 'saloon', 'evening', 'b3', 0],
  ['s07a', 532, 580, 'saloon', 'evening', 'b4', 0],
  ['s07b', 580, 604, 'saloon', 'evening', 'b4', 0],
  ['s08a', 604, 652, 'saloon', 'evening', 'b4', 0],
  ['s08b', 652, 679, 'saloon', 'evening', 'b4', 0],
  ['s09a', 679, 728, 'saloon', 'evening', 'b4', 0],
  ['s09b', 728, 776, 'saloon', 'evening', 'b4', 0],
  // --- NEW: b5 doubt L10–L12 ---
  ['s10a', 776, 820, 'gali', 'evening', 'b5', 0],
  ['s10b', 820, 860, 'saloon', 'evening', 'b5', 0],
  ['s11a', 860, 905, 'saloon', 'evening', 'b5', 0],
  ['s11b', 905, 942, 'saloon', 'evening', 'b5', 0],
  ['s12a', 942, 985, 'gali', 'evening', 'b5', 0],
  ['s12b', 985, 1026, 'saloon', 'evening', 'b5', 0],
  // --- NEW: b6 realisation L13–L15 ---
  ['s13a', 1026, 1086, 'saloon', 'evening', 'b6', 0],
  ['s14a', 1086, 1144, 'saloon', 'evening', 'b6', 0],
  ['s15a', 1144, 1190, 'saloon', 'evening', 'b6', 0],
  ['s15b', 1190, 1225, 'saloon', 'evening', 'b6', 0],
  // --- NEW: b7 REVEAL L16–L17 ---
  ['s16a', 1225, 1285, 'saloon', 'evening', 'b7', 0],
  ['s16b', 1285, 1340, 'saloon', 'evening', 'b7', 0],
  ['s17a', 1340, 1395, 'saloon', 'evening', 'b7', 0],
  ['s17b', 1395, 1447, 'saloon', 'evening', 'b7', 0],
  // --- NEW: b8 PROOF L18–L19 ---
  ['s18a', 1447, 1505, 'saloon', 'day', 'b8', 0],
  ['s18b', 1505, 1560, 'saloon', 'day', 'b8', 0],
  ['s18c', 1560, 1589, 'saloon', 'day', 'b8', 0],
  ['s19a', 1589, 1645, 'saloon', 'day', 'b8', 0],
  ['s19b', 1645, 1696, 'saloon', 'day', 'b8', 0],
  // --- NEW: b9 LOOP ending L20–L22 ---
  ['s20a', 1696, 1745, 'saloon', 'morning', 'b9', 0],
  ['s20b', 1745, 1787, 'saloon', 'morning', 'b9', 0],
  ['s21a', 1787, 1849, 'saloon', 'morning', 'b9', 0],
  ['s22a', 1849, 1900, 'saloon', 'morning', 'b9', 0],
  ['s22b', 1900, 1937, 'saloon', 'morning', 'b9', 0],
];
export const BEAT_OF = {}; SHOTS.forEach(([id, , , , , beat]) => { BEAT_OF[id] = beat; });
export const BEAT_SPAN = {
  b1: [0, 112], b2: [112, 272], b3: [272, 532], b4: [532, 776],
  b5: [776, 1026], b6: [1026, 1225], b7: [1225, 1447], b8: [1447, 1696], b9: [1696, 1937],
};
const SHOTMAP = {}; SHOTS.forEach(([id, a, b, set, env, beat, sub]) => { SHOTMAP[id] = { id, a, b, set, env, beat, sub, len: b - a }; });
export const shotAt = (f) => {
  for (const [id, a, b] of SHOTS) if (f >= a && f < b) { const s = SHOTMAP[id]; return { ...s, u: clamp((f - a) / s.len) }; }
  const s = SHOTMAP[SHOTS[SHOTS.length - 1][0]]; return { ...s, u: 1 };
};
export const beatU = (f) => { const s = shotAt(f), [a, b] = BEAT_SPAN[s.beat]; return clamp((f - a) / (b - a)); };
export const FLASH = {};

// ---------- CAMS: [pos0, look0, fov0, roll0, pos1, look1, fov1, roll1] ----------
// saloon (world=local): back wall z=-2.0, hero board (-1.5,1.35,-1.88), ₹137 board (-2.6,1.35,-1.88),
// ₹119.5 CRORE high banner (0,2.6,-1.88), 3 SEPT 2026 notice (-3.13,1.9,-0.5, left wall),
// mirror (0,1.7,-1.88), chair (0,0,-0.9), counter (2.2,0,0.6), boxes (1.85/2.55,0.94,0.55),
// third box floor (1.2,0,1.2), bench (-2.4,0,1.2).
// gali (world = local + (-28,0,0)): shopfront (-28,0,-2.0), sign (-28,3.1,-1.88),
// lane z=-3.6, scooter (-30.5,0,-2.8), stall (-24.2,0,-2.0), kirana (-31.8,0,-2.0).
export const CAMS = {
  // s01a wide — board ₹84,314 (left) + naai (right-centre) + mirror; gentle push-in.
  s01a: [[1.4, 1.8, 6.0], [-0.4, 1.25, -1.2], 50, 0, [1.35, 1.78, 5.8], [-0.4, 1.25, -1.2], 50, 0],
  // s01b close-up (s 2.0) — naai ka garv bhara chehra, poora chehra, margin ke saath.
  s01b: [[0.85, 2.6, 5.0], [0.85, 2.85, 0.3], 42, 0, [0.85, 2.6, 4.9], [0.85, 2.85, 0.3], 42, 0],
  // s02a gali wide — kone wali saloon, dukaan + gali + ghar + scooter.
  s02a: [[-28, 2.0, 5.0], [-28, 1.5, -2.0], 52, 0, [-28, 1.95, 4.6], [-28, 1.5, -2.0], 52, 0],
  // s02b gali doorway medium — naai darwaze me, dukaan ki taraf ishaara.
  s02b: [[-27.0, 1.7, 1.5], [-28, 1.3, -1.9], 48, 0, [-27.1, 1.7, 1.3], [-28, 1.3, -1.9], 48, 0],
  // s03a gali track — camera gali me aage badhta, saloon ki taraf.
  s03a: [[-30, 1.9, 2.5], [-28, 1.7, -2.0], 50, 0, [-29, 1.9, 1.5], [-28, 1.7, -2.0], 50, 0],
  // s03b saloon interior wide — sheesha, kursi, counter, dibbe, bench.
  s03b: [[1.8, 1.8, 4.5], [-0.5, 1.3, -1.0], 52, 0, [1.7, 1.8, 4.3], [-0.5, 1.3, -1.0], 52, 0],
  // s04a cutting medium — grahak kursi me, naai SIDE me khada kaat-ta.
  s04a: [[2.0, 1.6, 2.2], [0.7, 1.2, -0.8], 48, 0, [1.9, 1.6, 2.1], [0.7, 1.2, -0.8], 48, 0],
  // s04b hands medium-close — haath + girte baal.
  s04b: [[1.6, 1.8, 1.4], [0.25, 1.35, -0.8], 44, 0, [1.6, 1.8, 1.35], [0.25, 1.35, -0.8], 44, 0],
  // s05a sweeping medium — naai jhaadu lagata (broomHand).
  s05a: [[0.3, 1.6, 3.4], [-0.9, 0.9, 0.3], 50, 0, [0.25, 1.6, 3.2], [-0.9, 0.9, 0.3], 50, 0],
  // s05b dustbin medium — naai + kachre ka dibba + baal ka dher.
  // V2 FIX (f_15s: naai ka chehra dayein kinare par kata tha) — camera peeche (z 4.2→4.6),
  // look naai ki taraf (x -1.0→-0.55), fov 54→56 — naai + dibba dono poore frame me.
  s05b: [[-0.2, 1.6, 4.6], [-0.55, 0.7, 0.9], 56, 0, [-0.25, 1.6, 4.4], [-0.55, 0.7, 0.9], 56, 0],
  // s06a tired face close-up (s 2.0) — das saal se yehi; thaka chehra.
  s06a: [[0.85, 2.6, 5.0], [0.85, 2.85, 0.3], 42, 0, [0.85, 2.6, 4.9], [0.85, 2.85, 0.3], 42, 0],
  // s07a idea medium — naai seedha khada, scale uthata.
  s07a: [[1.6, 1.8, 4.0], [0.9, 1.3, -0.2], 48, 0, [1.55, 1.8, 3.8], [0.9, 1.3, -0.2], 48, 0],
  // s07b scale medium — ruler haath me upar.
  s07b: [[1.7, 1.7, 2.8], [1.5, 1.3, 0.6], 42, 0, [1.7, 1.7, 2.7], [1.5, 1.3, 0.6], 42, 0],
  // s08a measuring medium — naai counter par baal naap-ta (ruler + hairLock).
  s08a: [[0.8, 1.7, 3.0], [1.5, 1.1, 0.6], 48, 0, [0.85, 1.7, 2.9], [1.5, 1.1, 0.6], 48, 0],
  // s08b ruler close-up — camera peeche (z 3.0) + fov 45 taaki ruler + box kate nahi.
  // Sample me ruler left edge par kata tha — ab poora frame me aayega.
  s08b: [[1.85, 1.5, 3.0], [1.85, 1.0, 0.6], 45, 0, [1.85, 1.5, 2.9], [1.85, 1.0, 0.6], 45, 0],
  // s09a boxes medium push-in — DO DIBBE (living tally) + naai haath badhata.
  s09a: [[0.6, 1.7, 3.2], [2.0, 1.0, 0.6], 48, 0, [0.7, 1.65, 2.9], [2.0, 1.0, 0.6], 48, 0],
  // s09b LOOP-BACK wide — s01a jaisa (shaam): board ₹84,314 + naai muskurata + sheesha.
  s09b: [[1.4, 1.8, 6.0], [-0.4, 1.25, -1.2], 50, 0, [1.35, 1.78, 5.8], [-0.4, 1.25, -1.2], 50, 0],
  // --- b5 doubt ---
  // s10a gali medium — do dukaan wale haste hue (laughers), naai darwaze me.
  // Camera peeche + chauda (fov 55) + upar dekhta (look y 1.8) taaki SALOON sign + dono laughers + naai sab frame me aayein.
  // Look x -28.3 (bayein) taaki customer (left) poora frame me aaye.
  s10a: [[-26.0, 2.0, 3.5], [-28.3, 1.8, -1.9], 55, 0, [-26.0, 2.0, 3.3], [-28.3, 1.8, -1.9], 55, 0],
  // s10b saloon close-up (s 2.0) — naai ka determined chehra (hasne walon se bekhabar).
  s10b: [[0.85, 2.6, 5.0], [0.85, 2.85, 0.3], 42, 0, [0.85, 2.6, 4.9], [0.85, 2.85, 0.3], 42, 0],
  // s11a saloon medium — naai tarazu/scale par do kilo baal tolta.
  s11a: [[1.6, 1.7, 3.2], [1.5, 1.1, 0.6], 48, 0, [1.55, 1.7, 3.0], [1.5, 1.1, 0.6], 48, 0],
  // s11b boxes close-up — dibbe lagbhag khaali (sirf thode baal) — "sirf do kilo".
  s11b: [[1.9, 1.5, 2.2], [2.1, 1.0, 0.55], 42, 0, [1.9, 1.5, 2.1], [2.1, 1.0, 0.55], 42, 0],
  // s12a gali medium — dukaan wala (waiter) ungli uthakar bolta/hasta.
  // Camera s10a jaisa (peeche + chauda) taaki sign + laugher + naai sab frame me aayein.
  s12a: [[-26.0, 2.0, 3.5], [-28.0, 1.8, -1.9], 55, 0, [-26.0, 2.0, 3.3], [-28.0, 1.8, -1.9], 55, 0],
  // s12b saloon medium — naai sar hilata, phir naapna jaari rakhta.
  s12b: [[1.4, 1.7, 3.4], [0.9, 1.3, 0.3], 48, 0, [1.35, 1.7, 3.2], [0.9, 1.3, 0.3], 48, 0],
  // --- b6 realisation ---
  // s13a saloon medium — naai lagatar naap-ta, determined, haath chalte hue.
  s13a: [[1.2, 1.7, 3.2], [1.5, 1.1, 0.6], 48, 0, [1.25, 1.7, 3.0], [1.5, 1.1, 0.6], 48, 0],
  // s14a saloon close-up (s 2.0) — "jaan li" moment: wonder se knowing look.
  s14a: [[0.85, 2.6, 5.0], [0.85, 2.85, 0.3], 42, 0, [0.85, 2.6, 4.9], [0.85, 2.85, 0.3], 42, 0],
  // s15a saloon medium — naai lamba baal uthakar dikhata (lambai = keemat).
  s15a: [[1.5, 1.7, 3.0], [1.2, 1.2, 0.5], 48, 0, [1.45, 1.7, 2.8], [1.2, 1.2, 0.5], 48, 0],
  // s15b ruler close-up — camera peeche (z 3.0) + fov 45 taaki ruler + box + haath kate nahi.
  s15b: [[1.7, 1.5, 3.0], [1.7, 1.0, 0.6], 45, 0, [1.7, 1.5, 2.9], [1.7, 1.0, 0.6], 45, 0],
  // --- b7 REVEAL ---
  // s16a DRAMATIC push-in — ₹84,314 board + lamba baal, camera tez andar.
  s16a: [[1.4, 1.8, 6.0], [-0.6, 1.3, -1.5], 50, 0, [0.9, 1.7, 4.2], [-0.9, 1.3, -1.5], 50, 0],
  // s16b close-up — lamba baal + board, naai proud/grin.
  s16b: [[0.6, 1.9, 3.2], [-0.6, 1.3, -1.2], 46, 0, [0.55, 1.9, 3.0], [-0.6, 1.3, -1.2], 46, 0],
  // s17a CHHOTE box medium — chhote baal ke guchhe, contrast.
  // V2 FIX (round-1: naai ko dayein shift kiya tha to wo box/label ko dhakne laga) —
  // naai wapas x 2.0 par; camera peeche (z 2.4→3.0) + chauda (fov 44→50), look bayein (2.55→2.35)
  // taaki chehra poora frame me aaye AUR box/label saaf dikhe.
  // Round-3: look 2.35→2.25 (naai ka bayein kaan frame edge ko chhoo raha tha).
  s17a: [[2.2, 1.6, 3.0], [2.25, 1.0, 0.55], 50, 0, [2.2, 1.6, 2.9], [2.25, 1.0, 0.55], 50, 0],
  // s17b ₹137 board reveal — WIDE shot: ₹137 + hero board DONO poore frame me.
  // Camera peeche + chauda (fov 52) taaki dono board kate nahi. Naai dayein, board ko occlude nahi karta.
  s17b: [[0.0, 1.8, 4.5], [-1.8, 1.3, -1.5], 52, 0, [0.0, 1.8, 4.3], [-1.8, 1.3, -1.5], 52, 0],
  // --- b8 PROOF ---
  // s18a WIDE proof shot — banner + hero board + ₹137 board + naai, SAB poore frame me.
  // Camera bahut peeche (z 6.8) + chauda (fov 55) + look bayein (x -0.9).
  // Banner aur hero board x me overlap karte hain, isliye dono ko poora dikhane ke liye wide shot hi ek tareeka hai.
  // V2: look -0.9→-0.7 (naai ka dayein haath right edge par kata tha).
  s18a: [[0, 2.0, 6.8], [-0.7, 1.9, -1.5], 55, 0, [0, 2.0, 6.6], [-0.7, 1.9, -1.5], 55, 0],
  // s18b WIDE (thoda kareeb) — naai banner ki taraf point karta, sab boards poore frame me.
  // V2: look -0.9→-0.7 (s18a jaisa).
  s18b: [[0, 2.0, 6.5], [-0.7, 1.9, -1.5], 55, 0, [0, 2.0, 6.3], [-0.7, 1.9, -1.5], 55, 0],
  // s18c close-up (s 2.0) — naai ka awe/shock chehra (itna bada number).
  s18c: [[0.85, 2.6, 5.0], [0.85, 2.85, 0.3], 42, 0, [0.85, 2.6, 4.9], [0.85, 2.85, 0.3], 42, 0],
  // s19a notice ONLY (board IS the shot) — camera seedha notice par, naai is shot me nahi.
  // Notice poora frame me, margin ke saath.
  s19a: [[0.0, 1.9, 1.2], [-3.0, 1.9, -0.5], 48, 0, [0.0, 1.9, 1.1], [-3.0, 1.9, -0.5], 48, 0],
  // s19b medium — naai notice ki taraf ishaara karta ("khud dekh lo"), notice background me.
  // V2 FIX (f_55s: ₹137 naai ke sar ke peeche dhaka tha, ₹84,314 dayein kinare par kata tha) —
  // camera peeche (z 2.5→3.5) + chauda (fov 50→53), look dayein (x -2.0→-1.8);
  // naai bayein shift (x -1.2→-1.9) taaki ₹137 board ki line se hat jaye.
  // Round-4 REVERT: round-3 (z 3.9) se ₹84,314 board ko margin mila lekin naai ka sar ₹137 board ke "C" ko dhakne laga
  // + banner ka kata kona upar-dayein aa gaya. Round-2 (z 3.5) behtar tha — ₹137 poora, ₹84,314 ka text poora (sirf right border edge par).
  s19b: [[0.5, 1.8, 3.5], [-1.8, 1.6, -0.4], 53, 0, [0.5, 1.8, 3.3], [-1.8, 1.6, -0.4], 53, 0],
  // --- b9 LOOP ending ---
  // s20a THREE boxes wide — camera peeche + look dayein: CHHOTE box poora frame me.
  // Banner top-left me aa sakta hai (background) — boxes + naai focus hain.
  // Round-4: z 7.0→7.4 (banner ka left margin ~0px tha, hero board sirf sliver dikhta tha — dono ko thoda margin mile).
  s20a: [[-0.3, 1.8, 7.4], [0.9, 0.8, 0.8], 55, 0, [-0.3, 1.8, 7.2], [0.9, 0.8, 0.8], 55, 0],
  // s20b boxes close-up — teenon dibbe bhare hue, baal bahar jhaankte.
  s20b: [[1.8, 1.6, 2.6], [2.1, 0.9, 0.6], 44, 0, [1.8, 1.6, 2.5], [2.1, 0.9, 0.6], 44, 0],
  // s21a saloon medium — naai + dibbe, smile ("baal wahi, keemat lambai ki").
  s21a: [[1.4, 1.7, 3.4], [1.2, 1.2, 0.5], 48, 0, [1.35, 1.7, 3.2], [1.2, 1.2, 0.5], 48, 0],
  // s22a LOOP-BACK wide — s01a jaisa (subah): board ₹84,314 + naai muskurata + sheesha.
  s22a: [[1.4, 1.8, 6.0], [-0.4, 1.25, -1.2], 50, 0, [1.35, 1.78, 5.8], [-0.4, 1.25, -1.2], 50, 0],
  // s22b final close-up (s 2.0) — naai smile, board kinare par, ant tak hold.
  s22b: [[0.85, 2.6, 5.0], [0.85, 2.85, 0.3], 42, 0, [0.85, 2.6, 4.9], [0.85, 2.85, 0.3], 42, 0],
};
export const camFor = (shot, u) => {
  const c = CAMS[shot.id];
  const e = u * u * (3 - 2 * u);
  const L = (a, b) => a + (b - a) * e;
  const L3 = (a, b) => a.map((v, i) => L(v, b[i]));
  return { pos: L3(c[0], c[4]), look: L3(c[1], c[5]), fov: L(c[2], c[6]), roll: L(c[3], c[7]) };
};

// ---------- HERO (naai) per shot: pos, scale, expr, arms ----------
// walk: [x1,z1] — shot ke u se (x,z) se (x1,z1) tak chalta hai.
export const HERO = {
  s01a: { x: 0.85, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s01b: { x: 0.85, z: 0.3, s: 2.0, expr: 'grin', R: 'hang', L: 'hang' },
  s03b: { x: 0.5, z: 0.3, s: 1.0, expr: 'neutral', R: 'wave', L: 'hang' },
  s04a: { x: 0.8, z: -0.5, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s04b: { x: 0.8, z: -0.5, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s05a: { x: -0.5, z: 0.5, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s05b: { x: -0.2, z: 0.6, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s06a: { x: 0.85, z: 0.3, s: 2.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s07a: { x: 0.85, z: 0.3, s: 1.0, expr: 'wonder', R: 'up', L: 'hang' },
  s07b: { x: 1.4, z: 0.5, s: 1.0, expr: 'wonder', R: 'up', L: 'hang' },
  s08a: { x: 1.5, z: 0.3, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s08b: { x: 1.0, z: 0.3, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s09a: { x: 1.35, z: 1.0, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s09b: { x: 0.85, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  // --- b5 doubt ---
  s10b: { x: 0.85, z: 0.3, s: 2.0, expr: 'neutral', R: 'hang', L: 'hang' },
  s11a: { x: 1.5, z: 0.3, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s11b: { x: 1.2, z: 0.8, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s12b: { x: 0.85, z: 0.3, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  // --- b6 realisation ---
  s13a: { x: 1.5, z: 0.3, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' },
  s14a: { x: 0.85, z: 0.3, s: 2.0, expr: 'wonder', R: 'hang', L: 'hang' },
  s15a: { x: 1.2, z: 0.3, s: 1.0, expr: 'smile', R: 'up', L: 'hang' },
  s15b: { x: 1.45, z: 0.3, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' }, // V2: x 1.0→1.45 (f_40s: chehra bayein kinare par kata tha)
  // --- b7 REVEAL ---
  s16a: { x: 0.85, z: 0.3, s: 1.0, expr: 'grin', R: 'hang', L: 'hang' },
  s16b: { x: 0.6, z: 0.3, s: 1.0, expr: 'grin', R: 'up', L: 'hang' },
  s17a: { x: 2.0, z: 0.8, s: 1.0, expr: 'neutral', R: 'reach', L: 'hang' }, // V2 round-2: wapas x 2.0 (camera fix se chehra + box dono saaf)
  // s17b: naai hero board ke dayein (x -0.3), board ko occlude nahi karta, ₹137 ki taraf point.
  s17b: { x: -0.3, z: 0.5, s: 1.0, expr: 'neutral', R: 'point', L: 'hang' },
  // --- b8 PROOF ---
  s18a: { x: 0.85, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s18b: { x: 0.6, z: 0.3, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  s18c: { x: 0.85, z: 0.3, s: 2.0, expr: 'wonder', R: 'hang', L: 'hang' },
  // s19a: notice-only shot — naai is shot me nahi (HERO entry nahi hai).
  // s19b: naai bayein (x -1.9), notice ki taraf ishaara — ₹137 board ki line se door (V2 fix).
  s19b: { x: -1.9, z: 0.3, s: 1.0, expr: 'smile', R: 'point', L: 'hang' },
  // --- b9 LOOP ending ---
  s20a: { x: 0.5, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s20b: { x: 1.2, z: 0.8, s: 1.0, expr: 'smile', R: 'reach', L: 'hang' },
  s21a: { x: 1.2, z: 0.5, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s22a: { x: 0.85, z: 0.3, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
  s22b: { x: 0.85, z: 0.3, s: 2.0, expr: 'grin', R: 'hang', L: 'hang' },
};

// ---------- CAST (naai ke alawa) ----------
// gali shots me naai CAST se aata hai (darwaze me); saloon shots me HERO table se.
export const CAST = {
  s02a: [
    { who: 'barber', x: -28, z: -1.9, s: 1.0, expr: 'smile', R: 'wave', L: 'hang' },
    { who: 'walkaunty', x: -32, z: -3.6, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -30, z2: -3.6 },
    { who: 'walkman', x: -24, z: -3.2, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -26, z2: -3.2 },
  ],
  s02b: [
    { who: 'barber', x: -28, z: -1.9, s: 1.2, expr: 'smile', R: 'point', L: 'hang' },
  ],
  s03a: [
    { who: 'barber', x: -28, z: -1.9, s: 1.0, expr: 'smile', R: 'hang', L: 'hang' },
    { who: 'walkaunty', x: -31, z: -3.6, s: 0.9, expr: 'neutral', R: 'hang', L: 'hang', x2: -29, z2: -3.6 },
  ],
  s03b: [
    { who: 'waiter', x: -2.4, z: 1.2, s: 0.95, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s04a: [
    { who: 'customer', x: 0, z: -0.9, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'waiter', x: -2.4, z: 1.2, s: 0.95, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  s04b: [
    { who: 'customer', x: 0, z: -0.9, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
  ],
  // --- b5 doubt: laughers (dookaan wale) gali me haste hue ---
  // Laughers darwaze ke saamne, gali me (z -0.5) — naai ko gher kar haste hue.
  s10a: [
    { who: 'barber', x: -28, z: -1.9, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'waiter', x: -27.0, z: -0.5, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
    { who: 'customer', x: -28.3, z: -0.5, s: 1.0, expr: 'grin', R: 'hang', L: 'hang' },
  ],
  s12a: [
    { who: 'barber', x: -28, z: -1.9, s: 1.0, expr: 'neutral', R: 'hang', L: 'hang' },
    { who: 'waiter', x: -27.0, z: -0.5, s: 1.0, expr: 'grin', R: 'point', L: 'hang' },
  ],
};

// NO captions — captionAt hamesha khaali (boards only).
export const captionAt = () => '';
