// Light wooden music under the city, silence after "Found you one!", then it returns for the pentagons.
export default function sound(mix, line) {
  const w = (id, text) => line(id).words.find((q) => q.text.toLowerCase().startsWith(text)).start, T = mix.duration, tap = w('hook', 'book') + 0.1, found = w('found', 'found'), quiet = line('found').end + 0.15;
  const beat = 60 / 108, chords = [[293.7, 370, 440, 587.3], [246.9, 370, 493.9, 587.3], [196, 392, 493.9, 587.3], [220, 440, 554.4, 659.3]], tune = [0, 2, 1, 3, 2, 1, 3, 2];
  const music = (from, to, gain) => { for (let i = 0; from + i * beat / 2 < to - 0.05; i++) { const c = chords[Math.floor(i / 8) % 4], at = from + i * beat / 2; mix.pluck(at, c[tune[i % 8]] * (i % 16 > 11 ? 2 : 1), gain * (i % 2 ? 0.6 : 1), (i % 4 - 1.5) * 0.25, 0.22); if (i % 4 === 0) mix.pluck(at, c[0] / 2, gain * 1.5, 0, 0.4); } };
  mix.duckBy = 0.66;
  music(0.05, quiet, 0.14); music(line('pent').start, T, 0.14);
  // 1. the tap, and a few cars passing
  mix.boom(tap, 0.25, 240, 120, 0.15); mix.pluck(tap, 1174.7, 0.18); mix.pluck(tap + 0.09, 1760, 0.14); mix.whoosh(1.9, 0.9, 0.3, -0.8, 0.8); mix.whoosh(3.0, 0.8, 0.25, 0.8, -0.8);
  // 2. the tiles pop up, ring after ring
  const s = line('hex').words.find((q) => q.text === 'So').start + 0.5; mix.riser(s, 0.7, 0.3); for (let d = 0; d < 5; d++) { const at = s + d * 0.16; mix.boom(at, 0.3 - d * 0.03, 190 + d * 20, 80, 0.3); for (let i = 0; i < 1 + d * 2; i++) mix.pluck(at + i * 0.018, 440 * 2 ** ([0, 2, 4, 7, 9][(i + d) % 5] / 12), 0.07, ((i % 5) - 2) * 0.3, 0.08); }
  // 3. seven tiles light up, the counter runs down to six
  const n = line('near').start - 0.15; mix.whoosh(n + 0.5, 0.6, 0.45, -0.5, 0.5); [587.3, 740, 880].forEach((f, i) => mix.pluck(n + 0.95 + i * 0.05, f, 0.17, (i - 1) * 0.4, 0.4)); const few = w('near', 'now'); for (let i = 0; i < 16; i++) mix.pluck(few - 0.3 + 0.95 * (i / 16) ** 0.8, 1300 - i * 45, 0.05, (i % 3 - 1) * 0.3, 0.04); mix.pluck(few + 0.7, 587.3, 0.2, 0, 0.4);
  // 4. closest pops up, then the wrong-answer notes and a long drive round
  const r = line('river').start - 0.15, no = w('river', 'nope'); mix.whoosh(r - 0.25, 0.5, 0.45, 0.6, -0.3); mix.pluck(r + 0.4, 880, 0.16); mix.tone(no, 233, 0.12, 0.3); mix.tone(no + 0.16, 185, 0.14, 0.45); for (let i = 0; i < 12; i++) mix.pluck(no + 0.25 + i * 0.09, 392 - i * 9, 0.05, -0.4 + i * 0.07, 0.05);
  // 5. six times appear, one wins
  const f = line('found').start - 0.15; mix.whoosh(f - 0.25, 0.5, 0.4, -0.5, 0.5); for (let i = 0; i < 6; i++) mix.pluck(f + 0.52 + i * 0.16, 587.3 * 2 ** ([0, 2, 4, 5, 7, 9][i] / 12), 0.13, [0, -0.5, -0.6, 0.6, 0.5, 0.3][i], 0.12); mix.riser(found, 0.6, 0.35); mix.boom(found, 0.4, 170, 60, 0.8); [587.3, 740, 880, 1174.7].forEach((q, i) => mix.pluck(found + 0.05 + i * 0.07, q, 0.2, (i - 1.5) * 0.25, 0.5));
  // 6. quiet: one low note when the gap shows
  const g = w('globe', 'globe'); mix.tone(g, 98, 0.28, 1.5); mix.tone(g, 146.8, 0.11, 1.5);
  // 7. twelve clicks climbing the scale
  const p = line('pent').start - 0.15; for (let i = 0; i < 12; i++) { const at = p + 0.25 + i * 0.14 + 0.35; mix.pluck(at, 293.7 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5)), 0.16, ((i % 4) - 1.5) * 0.35, 0.16); mix.boom(at, 0.12, 220, 110, 0.15); }
  // 8. zoom in, splash, and back to the city
  const o = line('ocean').start - 0.15, end = line('ocean').end + 0.35; mix.whoosh(o, 1.0, 0.5, 0.5, -0.3); mix.riser(o + 1.0, 0.7, 0.4); mix.boom(o + 1.0, 0.5, 150, 50, 1.2); mix.whoosh(o + 0.95, 0.9, 0.7, -0.2, 0.2); [587.3, 740, 880, 1174.7, 1480].forEach((q) => mix.pluck(o + 1.0, q, 0.11, 0, 0.7)); mix.whoosh(end - 0.35, 0.6, 0.55, -0.6, 0.6);
}
