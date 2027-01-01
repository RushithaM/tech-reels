// Light wooden music under the journey, silence after "Paid!", then it comes back for the repair.
export default function sound(mix, line) {
  const w = (id, text) => line(id).words.find((q) => q.text.toLowerCase().startsWith(text)).start, paid = w('paid', 'paid!'), missing = w('missing', 'missing'), phone = w('rebuild', 'phone'), built = line('rebuild').end, T = mix.duration;
  const beat = 60 / 104, chords = [[261.6, 329.6, 392, 523.3], [220, 329.6, 440, 523.3], [174.6, 349.2, 440, 523.3], [196, 392, 493.9, 587.3]], tune = [0, 2, 3, 1, 2, 3, 1, 2];
  const music = (from, to, gain) => { for (let i = 0; from + i * beat / 2 < to - 0.05; i++) { const c = chords[Math.floor(i / 8) % 4], at = from + i * beat / 2; mix.pluck(at, c[tune[i % 8]] * (i % 16 > 11 ? 2 : 1), gain * (i % 2 ? 0.6 : 1), (i % 4 - 1.5) * 0.25, 0.22); if (i % 4 === 0) mix.pluck(at, c[0] / 2, gain * 1.5, 0, 0.4); } };
  mix.duckBy = 0.66;
  music(0.35, paid, 0.15); music(line("rebuild").start, T, 0.14);

  // 1. rip, scan beep, tick
  mix.rip(0, 0.85, 0.55); mix.tone(0.45, 1760, 0.10, 0.12); const tick = w('hook', 'payment'); mix.pluck(tick, 1046.5, 0.16); mix.pluck(tick + 0.09, 1568, 0.16);
  // 2. three squares, then the grid snaps
  const sq = w('find', 'squares'); mix.whoosh(line('find').start - 0.4, 0.55, 0.5); [392, 493.9, 587.3].forEach((f, i) => { mix.pluck(sq - 0.72 + i * 0.22, f, 0.22, (i - 1) * 0.5); mix.boom(sq - 0.72 + i * 0.22, 0.12, 200, 90, 0.25); }); mix.pluck(sq + 0.3, 1174.7, 0.15); mix.whoosh(sq + 0.05, 0.45, 0.35, 0.6, -0.6);
  // 3. tiles flip into place, with one wrong note on the glitch
  const r = line('read').start - 0.15; for (let i = 0; i < 21; i++) mix.pluck(r + 0.3 + i * 0.03, 900 + 70 * (i % 7), 0.05, (i % 5 - 2) * 0.25, 0.05); mix.tone(r + 1.35, 233, 0.10, 0.25); mix.tone(r + 1.35, 247, 0.10, 0.25);
  // 4. layers open, PIN drops in, lock shuts, money leaves
  const b = line('bank').start - 0.15, v = w('bank', 'bank') - 0.25; mix.whoosh(b - 0.3, 0.5, 0.45, -0.3, 0.5); for (let i = 0; i < 4; i++) mix.pluck(b + 0.7 + i * 0.1, 330 - i * 20, 0.16, 0.3, 0.08); mix.boom(b + 1.12, 0.35, 220, 80, 0.4); for (let i = 0; i < 12; i++) mix.pluck(b + 1.15 + i * 0.05, 700 + ((i * 7) % 5) * 180, 0.045, 0.3, 0.04);
  mix.whoosh(v - 0.35, 0.5, 0.5, 0.5, -0.3); for (let i = 0; i < 8; i++) mix.pluck(v + 0.45 + i * 0.06, 880 - i * 45, 0.07, -0.2, 0.05);
  // 5. money arrives, "Paid!"
  const s = line('paid').start - 0.12; mix.whoosh(s - 0.3, 0.45, 0.6, -0.7, 0.5); for (let i = 0; i < 8; i++) mix.pluck(s + 0.5 + i * 0.06, 560 + i * 45, 0.07, 0.2, 0.05); [523.3, 659.3, 784, 1046.5].forEach((f, i) => mix.pluck(paid + 0.32 + i * 0.07, f, 0.2, (i - 1.5) * 0.25, 0.1)); // short ring, so the next second is truly quiet
  // 6. quiet, then one low note
  mix.tone(missing, 98, 0.30, 1.6); mix.tone(missing, 146.8, 0.12, 1.6);
  // 7. spare squares light up, the hole fills, bright hit
  const sp = w('rebuild', 'spare'); for (let i = 0; i < 10; i++) mix.pluck(sp + i * 0.06, 523.3 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5)), 0.08, (i % 3 - 1) * 0.5, 0.15);
  for (let i = 0; i < 20; i++) mix.pluck(phone + ((built + 0.1 - phone) * i) / 20, 440 * 2 ** (i / 14), 0.06, (i % 3 - 1) * 0.4, 0.06); mix.riser(built + 0.18, 0.9, 0.45); mix.boom(built + 0.2, 0.55, 160, 55, 1.2); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f) => mix.pluck(built + 0.2, f, 0.12, 0, 0.7));
  // 8. three codes, three ticks, then the next rip
  for (let i = 0; i < 3; i++) { const at = line('third').start - 0.15 + 0.35 + i * 0.45; mix.pluck(at, [659.3, 784, 1046.5][i], 0.18, (i - 1) * 0.5); } mix.rip(T - 0.24, 0.3, 0.4);
}
