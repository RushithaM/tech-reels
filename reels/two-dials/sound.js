import { LOOP, SPINS, SNIP, JOIN, wheel, pegs, landing } from './motion.js';

export default function sound(mix) {
  const STEP = 1 / 240;
  for (let t = 0; t < LOOP; t += STEP) {
    // a wooden click each time the outer wheels pass a digit
    for (const i of [0, 3, 5]) { const a = Math.floor(wheel(i, t) + 0.5), b = Math.floor(wheel(i, t + STEP) + 0.5); if (a !== b && Math.abs(wheel(i, t + STEP) - wheel(i, t)) > 0.008) mix.pluck(t, 1500 + i * 190 + ((b * 37) % 5) * 60, 0.085, (i - 2.5) * 0.2, 0.022); }
    // soft ticks as the pegs run out
    const p = pegs(t), q = pegs(t + STEP); if (q < p && q % 2 === 0) mix.pluck(t, q < 8 ? 1175 : 880, 0.11, (q / 30 - 0.5) * 0.7, 0.035);
  }
  for (const s of SPINS) {
    for (let i = 0; i < 6; i++) mix.pluck(landing(s, i), 420 + i * 30, 0.2, (i - 2.5) * 0.2, 0.05);
    mix.boom(s.land, 0.6, 210, 70, 0.5); mix.pluck(s.land, 196, 0.45, 0, 0.16); // both boxes at once: one clunk
  }
  mix.whoosh(2, 0.65, 0.5, 0.8, 0.1); // scissors slide in
  mix.rip(SNIP - 0.1, 0.12, 0.5, 0.1); mix.tone(SNIP, 2950, 0.16, 0.10, 0.1); mix.tone(SNIP + 0.012, 4100, 0.09, 0.07, 0.1); mix.boom(SNIP, 0.25, 300, 120, 0.2); // snip
  mix.whoosh(3.72, 0.5, 0.22, 0.1, 0.8);
  // 4.05 to 4.55 is silent: will they still match?
  [261.6, 392, 523.3, 659.3].forEach((f, i) => mix.pluck(6.06 + i * 0.06, f, 0.26, (i - 1.5) * 0.25, 0.6)); // they do
  for (let i = 0; i < 9; i++) mix.pluck(JOIN - 0.25 + i * 0.028, 500 * 2 ** (i / 6), 0.12, 0, 0.03); mix.pluck(JOIN, 1568, 0.2, 0, 0.09); // zip, click
}
