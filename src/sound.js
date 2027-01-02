// Makes every sound from maths, mixes it under the voice and writes a WAV. Nothing is sampled, so nothing needs a licence.
import fs from 'node:fs';
import { RATE } from './voice.js';

export function makeRng(seed = 7) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const TAU = Math.PI * 2, clamp = (x) => Math.max(0, Math.min(1, x));
export const ramp = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

export class Mix {
  constructor(duration, { loop = false } = {}) { this.loop = loop;  this.n = Math.ceil(duration * RATE); this.duration = duration; this.duckBy = 0.5; this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); this.rng = makeRng(); }
  add(i, l, r = l) { if (this.loop) i = ((i % this.n) + this.n) % this.n; if (i >= 0 && i < this.n) { this.L[i] += l; this.R[i] += r; } }

  // Slow chord that never resolves. level(t) is its volume over time.
  drone(level, notes = [55, 82.4, 110.3, 164.2, 220.9]) {
    for (let i = 0; i < this.n; i++) {
      const t = i / RATE, g = level(t); if (g < 1e-4) continue;
      let l = 0, r = 0;
      notes.forEach((f, k) => {
        const a = (0.5 + 0.5 * Math.sin(TAU * (0.05 + 0.017 * k) * t + k * 2)) * 0.5 ** (k * 0.55);
        l += a * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2.003 * t + k));
        r += a * (Math.sin(TAU * f * 1.0023 * t + 1) + 0.35 * Math.sin(TAU * f * 1.997 * t));
      });
      this.add(i, l * 0.07 * g, r * 0.07 * g);
    }
  }
  // Filtered noise: waves, wind, rumble. cut(t) is brightness in Hz.
  noise(level, cut) {
    for (const ch of [this.L, this.R]) {
      let a = 0, b = 0;
      for (let i = 0; i < this.n; i++) {
        const t = i / RATE, k = 1 - Math.exp((-TAU * cut(t)) / RATE);
        a += k * (this.rng() * 2 - 1 - a); b += k * (a - b);
        ch[i] += b * level(t);
      }
    }
  }
  // Deep hit that falls in pitch, with a click so phone speakers catch it.
  boom(at, gain = 1, from = 130, to = 36, len = 2.2) {
    let ph = 0;
    for (let i = 0; i < len * RATE; i++) {
      const t = i / RATE, f = to + (from - to) * Math.exp(-t * 9); ph += (TAU * f) / RATE;
      const v = Math.tanh(Math.sin(ph) * 2.2) * Math.exp(-t * 2.1) * 0.5 + (this.rng() * 2 - 1) * Math.exp(-t * 55) * 0.35;
      this.add((at * RATE | 0) + i, v * gain);
    }
  }
  // Rising rush that ends exactly at "at".
  riser(at, len = 1, gain = 1) {
    const s = (at - len) * RATE | 0; let a = 0, ph = 0;
    for (let i = 0; i < len * RATE; i++) {
      const k = i / (len * RATE), e = k ** 2.6; a += (0.02 + 0.4 * k * k) * (this.rng() * 2 - 1 - a);
      ph += (TAU * (180 + 520 * k * k)) / RATE;
      const v = (a * 0.55 + Math.sin(ph) * 0.07) * e * gain * ramp(1, 0.985, k); this.add(s + i, v * (1 - 0.3 * k), v * (0.7 + 0.3 * k));
    }
  }
  // Metal and glass hitting the ground.
  crash(at, gain = 1, pan = 0) {
    let a = 0, b = 0; const s = at * RATE | 0, f = [311, 467, 743, 1187, 1913].map((x) => x * (0.85 + 0.3 * this.rng()));
    for (let i = 0; i < 1.5 * RATE; i++) {
      const t = i / RATE, n = this.rng() * 2 - 1; a += 0.35 * (n - a); b += 0.03 * (n - b);
      let v = b * 3.2 * Math.exp(-t * 6) + a * 0.55 * Math.exp(-t * 9); f.forEach((q, k) => { v += Math.sin(TAU * q * t) * 0.05 * Math.exp(-t * (7 + k * 3)); });
      if (this.rng() < 0.0035 * Math.exp(-t * 2.2)) a += 1.3 * (this.rng() - 0.5);
      v *= gain; this.add(s + i, v * (1 - pan), v * (1 + pan));
    }
  }
  tone(at, freq, gain = 0.2, decay = 1.6, pan = 0) {
    for (let i = 0; i < decay * 3 * RATE; i++) {
      const t = i / RATE, v = (Math.sin(TAU * freq * t) + 0.3 * Math.sin(TAU * freq * 2.76 * t) * Math.exp(-t * 5)) * Math.exp((-t * 3) / decay) * Math.min(1, t * 200) * gain;
      this.add((at * RATE | 0) + i, v * (1 - pan) * 0.7, v * (1 + pan) * 0.7);
    }
  }
  // Soft wooden note, for light music and small pops.
  pluck(at, freq, gain = 0.12, pan = 0, decay = 0.28) {
    for (let i = 0; i < decay * 5 * RATE; i++) {
      const t = i / RATE, v = (Math.sin(TAU * freq * t) * Math.exp(-t / decay) + 0.35 * Math.sin(TAU * freq * 3.93 * t) * Math.exp(-t / (decay * 0.18)) + 0.12 * Math.sin(TAU * freq * 9.2 * t) * Math.exp(-t * 90)) * Math.min(1, t * 600) * gain;
      this.add((at * RATE | 0) + i, v * (1 - pan), v * (1 + pan));
    }
  }
  // Air rushing past: swells and fades, moving from one side to the other.
  whoosh(at, len = 0.5, gain = 0.5, from = -0.6, to = 0.6) {
    let a = 0, b = 0; for (let i = 0; i < len * RATE; i++) { const k = i / (len * RATE), e = Math.sin(Math.PI * k) ** 2, c = 0.04 + 0.22 * e; a += c * (this.rng() * 2 - 1 - a); b += 0.02 * (a - b); const v = (a - b) * e * gain, p = from + (to - from) * k; this.add((at * RATE | 0) + i, v * (1 - p), v * (1 + p)); }
  }
  // Paper tearing: many tiny crackles.
  rip(at, len = 0.7, gain = 0.5, pan = 0.25) {
    let a = 0, e = 0; for (let i = 0; i < len * RATE; i++) { const k = i / (len * RATE); if (this.rng() < 0.012 + 0.02 * k) e = 0.4 + 0.6 * this.rng(); e *= 0.9965; const n = this.rng() * 2 - 1; a += 0.3 * (n - a); const v = (n - a) * e * gain * Math.min(1, k * 20) * (1 - k ** 4); this.add((at * RATE | 0) + i, v * (1 - pan), v * (1 + pan)); }
  }
  heartbeat(from, to, gain = 0.5, gap = 0.95) { for (let t = from; t < to; t += gap) { this.boom(t, gain, 90, 44, 0.5); this.boom(t + 0.2, gain * 0.65, 80, 42, 0.5); } }

  // Lowers the background while someone speaks, then lays the voice on top with its room echo.
  voice(pieces) {
    const duck = new Float32Array(this.n);
    for (const p of pieces) { const s = p.at * RATE | 0; for (let i = -0.08 * RATE | 0; i < p.samples.length; i++) if (s + i >= 0 && s + i < this.n) duck[s + i] = 1; }
    let g = 0;
    for (let i = 0; i < this.n; i++) { g += (duck[i] - g) * (duck[i] > g ? 0.0006 : 0.00008); const k = 1 - this.duckBy * g; this.L[i] *= k; this.R[i] *= k; }
    const taps = [0.023, 0.041, 0.067, 0.097, 0.139, 0.193, 0.271, 0.367, 0.491];
    for (const p of pieces) {
      const s = p.at * RATE | 0, x = p.samples; let lp = 0;
      for (let i = 0; i < x.length; i++) {
        this.add(s + i, x[i]); lp += 0.25 * (x[i] - lp);
        taps.forEach((d, k) => { const v = lp * p.room * 0.8 * Math.exp(-d * 4.5), j = s + i + (d * RATE | 0); k % 2 ? this.add(j, v, v * 0.35) : this.add(j, v * 0.35, v); });
      }
    }
  }
  save(file) {
    const b = Buffer.alloc(44 + this.n * 4), fade = 0.25 * RATE;
    b.write('RIFF', 0); b.writeUInt32LE(36 + this.n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
    b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(this.n * 4, 40);
    for (let i = 0; i < this.n; i++) {
      const f = this.loop ? 1 : Math.min(1, (this.n - i) / fade); // a loop keeps its tail, which wraps round to the start
      b.writeInt16LE(Math.tanh(this.L[i] * 0.85 * f) * 32000 | 0, 44 + i * 4); b.writeInt16LE(Math.tanh(this.R[i] * 0.85 * f) * 32000 | 0, 46 + i * 4);
    }
    fs.writeFileSync(file, b);
  }
}
