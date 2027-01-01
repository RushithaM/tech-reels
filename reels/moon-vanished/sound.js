import { ramp } from '../../src/sound.js';

// line(id) gives { start, end } in seconds.
export default function sound(mix, line) {
  const gone = line('gone').start - 0.12, back = line('awe').start + 0.9, T = mix.duration;
  const sea = (t) => (t < gone ? 1 : 0) + ramp(line('tides').start - 0.3, line('tides').start, t) * (1 - ramp(line('tides').start + 1.2, line('coast').start, t)) * 0.8 + ramp(back, back + 1.5, t) * 0.9;
  const swell = (t) => 0.6 + 0.4 * Math.sin(t * 1.25 + 0.5);

  mix.noise((t) => 1.1 * sea(t) * swell(t), (t) => 500 + 500 * swell(t));
  mix.drone((t) => (t < gone ? 0.8 * ramp(0, 0.8, t) : 0.1 + 0.9 * ramp(line('dark').start, line('tides').start, t)) * (1 - 0.5 * ramp(back, back + 1, t)));
  mix.drone((t) => ramp(back - 0.6, back + 1, t), [110, 164.8, 220, 277.2, 329.6]);
  mix.noise((t) => 2.6 * ramp(line('danger').start, line('tip').end, t) * (1 - ramp(line('tip').end, line('tip').end + 0.5, t)), () => 130);

  mix.riser(gone, 1.15, 1.1);
  mix.boom(gone, 1.1);
  [0, 1, 2].forEach((i) => mix.tone(line('dark').start + 0.5 + i * 0.9, [1244, 1480, 1108][i], 0.05, 1.4, [-0.6, 0.5, -0.2][i]));
  mix.tone(line('tides').end - 0.35, 196, 0.22, 1.2);
  mix.heartbeat(line('danger').start - 0.1, line('tip').end, 0.38);
  mix.riser(line('tip').end + 0.1, 1.3, 0.6);
  mix.boom(line('tip').end + 0.1, 0.8, 110, 32);
  mix.tone(back, 440, 0.07, 2, -0.3); mix.tone(back + 0.35, 659, 0.05, 2, 0.3);
}
