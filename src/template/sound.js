import { ramp } from '../../src/sound.js';
export default function sound(mix, line) {
  const hit = line('hit').start - 0.1;
  mix.drone((t) => 0.9 * ramp(0, 0.8, t));
  mix.riser(hit, 1); mix.boom(hit);
}
