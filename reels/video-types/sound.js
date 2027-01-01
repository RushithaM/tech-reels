import { ramp } from '../../src/sound.js';
export default function sound(mix, line) {
  const on = (a, b) => (t) => ramp(a - 0.15, a + 0.1, t) * (1 - ramp(b - 0.15, b + 0.05, t)), s = (id) => line(id).start - 0.3;
  const pov = on(0, s('city')), city = on(s('city'), s('size')), size = on(s('size'), s('race')), chat = on(s('chat'), mix.duration);
  const hit = line('city').end + 0.45, drop = line('race').start + 1.5;
  mix.noise((t) => 1.9 * pov(t), (t) => 700 + 300 * Math.sin(t * 5));
  mix.noise((t) => t < hit ? 0 : 7 * Math.exp(-(t - hit) * 1.1) * city(t), () => 260);
  mix.drone((t) => city(t) * (t < hit ? 0.8 : 0.2) + 1.0 * size(t) + 0.8 * chat(t) + 0.6 * pov(t));
  mix.riser(hit, 2, 0.9); mix.boom(hit, 1.5, 150, 28, 3);
  line('size').words.filter((w) => w.hot).forEach((w, i) => mix.boom(w.start, 0.45 + i * 0.3, 120, 60 - i * 9, 1.2 + i * 0.5));
  [24.79, 9.81, 1.62].forEach((g, i) => { let t = drop, d = Math.sqrt(20 / g), v = g * d; t += d; for (let n = 0; n < 5 && t < s('toon'); n++) { mix.tone(t, [330, 440, 587][i], 0.3 * 0.6 ** n, 0.5, (i - 1) * 0.5); v *= 0.55; t += (2 * v) / g; } });
  [0, 1, 2, 3, 4, 5].forEach((i) => mix.tone(s('toon') + 0.1 + i * 0.28, [392, 494, 587, 494, 440, 587][i], 0.09, 0.3, i % 2 ? 0.4 : -0.4));
  for (let i = 0; i < 9; i++) mix.tone(line('toon').end - 0.3 + i * 0.09, 500 + i * 90, 0.07, 0.25);
  const c = line('chat'); [c.start + 0.75, c.start + 2.0, c.start + 3.1].forEach((t) => { mix.tone(t, 988, 0.16, 0.35); mix.tone(t + 0.09, 1319, 0.12, 0.35); });
  mix.heartbeat(c.start + 1.4, mix.duration - 0.3, 0.4);
}
