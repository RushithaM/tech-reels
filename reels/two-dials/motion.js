// When everything happens in the ten-second loop. Pictures and sound both read this, so they always match.
export const LOOP = 10;
// Neighbouring test codes published in RFC 6238 (times 1111111109 and 1111111111), last six digits.
const A = [0, 8, 1, 8, 0, 4], B = [0, 5, 0, 4, 7, 1];
const clamp = (x) => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const wrap = (t) => ((t % LOOP) + LOOP) % LOOP;

// The first spin runs through the join of the loop: it starts at 8.6 s and lands at 1.2 s of the next round.
export const SPINS = [{ from: 4.55, land: 6, a: A, b: B, turns: 3 }, { from: 8.6, land: 11.2, a: B, b: A, turns: 5 }];
export const SNIP = 3.5, JOIN = 8.4;
export const landing = (s, i) => s.land - (5 - i) * 0.07; // left wheel stops first
// quick start, steady run, soft stop with a small bounce
const travel = (k) => { const p = 0.12, q = 0.25, v = 1 / (1 - p / 2 - q / 2); if (k <= 0) return 0; if (k < p) return (v * k * k) / (2 * p); if (k < 1 - q) return v * (k - p / 2); if (k < 1) return 1 - (v * (1 - k) ** 2) / (2 * q); return 1; };
export function wheel(i, time) {
  let t = wrap(time); if (t < 4) t += LOOP; // 4 to 14: one whole round, starting at rest on code A
  const [one, two] = SPINS, run = (s) => { const end = landing(s, i), go = s.from + i * 0.02, steps = s.turns * 10 + s.b[i] - s.a[i], late = t - end; return s.a[i] + steps * travel((t - go) / (end - go)) + (late > 0 ? 0.13 * Math.sin(late * 32) * Math.exp(-late * 13) : 0); };
  return t < two.from ? run(one) : run(two);
}
// lit pegs: fill when a code lands, then run out faster and faster
export function pegs(time) {
  const t = wrap(time), drain = (a, b) => 30 * (1 - clamp((t - a) / (b - a)) ** 1.5);
  if (t < 1.2) return 0; if (t < 4) return Math.ceil(Math.min(30 * clamp((t - 1.2) / 0.3), drain(1.5, 3.95)));
  if (t < 6) return 0; return Math.ceil(Math.min(30 * clamp((t - 6) / 0.3), drain(6.5, 8.5)));
}
export function scissors(time) {
  const t = wrap(time), x = 7 - 6.05 * smooth(2, 2.7, t) + 6.05 * smooth(3.75, 4.35, t);
  const open = t < SNIP - 0.1 ? 0.24 + 0.12 * smooth(2.8, 3.35, t) : 0.36 * (1 - smooth(SNIP - 0.1, SNIP, t)) + 0.16 * smooth(3.65, 3.9, t);
  return { x, open };
}
// 0 = the wire is whole, 1 = both ends hang loose
export function slack(time) {
  const t = wrap(time); if (t < SNIP) return 0;
  if (t < JOIN - 0.25) { const s = t - SNIP; return 1 - Math.exp(-s * 6) * Math.cos(s * 13); }
  return 1 - smooth(JOIN - 0.25, JOIN, t);
}
// the boxes squash a little as the code lands
export function thump(time) { const t = wrap(time); let y = 0; for (const s of SPINS) { const d = t - wrap(s.land); if (d > 0 && d < 1) y -= 0.05 * Math.sin(d * 26) * Math.exp(-d * 9); } return y; }
