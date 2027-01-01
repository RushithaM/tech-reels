import { ramp } from '../../src/sound.js';
export default function sound(mix, line) {
  const off = line('off').start, back = line('count').end + 0.55, T = mix.duration, on = (a, b, x = 0.25) => (t) => ramp(a - x, a + x, t) * (1 - ramp(b - x, b + x, t));
  const city = (t) => (t < off ? 1 : 0) + 0.22 * ramp(back + 3, back + 4, t), air = on(off + 0.3, back - 0.1), seaAt = line('cars').words.find((w) => w.text === 'The').start;
  mix.noise((t) => 1.2 * city(t) * (0.8 + 0.2 * Math.sin(t * 2)), () => 420); mix.noise((t) => 0.55 * air(t), (t) => 260 + 200 * Math.sin(t * 0.7)); mix.noise((t) => 1.7 * on(seaAt, line('back').start - 0.3)(t), (t) => 380 + 260 * Math.sin(t * 1.9));
  mix.drone((t) => 0.75 * ramp(0, 0.8, t) * (t < off ? 1 : 0)); mix.drone((t) => 0.95 * air(t) * (1 - 0.5 * ramp(line('count').start, back, t)), [110, 164.8, 246.9, 329.6, 493.9]); mix.drone((t) => 0.9 * ramp(line('back').start, line('count').end, t) * (t < back ? 1 : 0)); mix.drone((t) => 0.7 * ramp(back + 3, line('end').start + 0.5, t), [55, 82.4, 98, 164.8, 196]);
  mix.riser(off - 0.02, 0.9, 0.8); mix.boom(off - 0.02, 1.0, 170, 40, 1.6);
  for (let i = 0; i < 14; i++) mix.tone(off + 0.5 + i * 0.95, [988, 1319, 1480, 1175, 1760][i % 5], 0.028, 1.4, (i % 3 - 1) * 0.6);
  const j = line('jump'); for (let i = 0; i < 8; i++) mix.tone(j.start + ((i + 0.6) * (j.end - j.start + 0.4)) / 8, 330 * 2 ** (i / 7), 0.085, 0.35, 0.2);
  line('count').words.forEach((w, i) => { mix.boom(w.start, 0.55 + i * 0.12, 120, 50, 0.9); mix.tone(w.start, 880, 0.10, 0.4); });
  mix.heartbeat(line('back').start, line('count').start, 0.45, 0.8);
  // matches the landing times in scene.js: cars fall for about 1.1 to 1.6 seconds
  mix.riser(back + 1.12, 0.95, 0.7); [1.1, 1.17, 1.22, 1.28, 1.33, 1.39, 1.44, 1.5, 1.56, 1.63].forEach((d, i) => { mix.crash(back + d, [0.85, 0.5, 0.7, 0.45, 0.6][i % 5], (i % 3 - 1) * 0.5); if (i % 3 === 0) mix.boom(back + d, 0.95, 120, 30, 2); });
  for (let i = 0; i < 9; i++) mix.crash(back + 1.9 + i * 0.16 + (i % 2) * 0.07, 0.11, (i % 2) - 0.5);
  for (let i = 0; i < 12; i++) mix.tone(back + 2.7 + i * 0.42, i % 2 ? 622 : 784, 0.022, 0.3, 0.5); // a distant car alarm
  mix.riser(T - 0.05, 1.3, 0.5);
}
