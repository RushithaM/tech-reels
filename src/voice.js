// Turns story.json into an acted voice track plus a timeline of when each word is said.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT } from './paths.js';

const MODEL = path.join(ROOT, 'models', 'kokoro-en-v0_19');
export const RATE = 44100;

// Each mood mixes two voices: "bella" is the narrator, "nicole" is a near-whisper.
// whisper 0..1, speed 1 = normal, pitch in semitones, gain 1 = normal, room 0..1, pause = beat between sentences.
export const MOODS = {
  neutral: { whisper: 0.0, speed: 0.95, pitch: 0.0, gain: 1.0, room: 0.06, pause: 0.22 },
  hush:    { whisper: 0.5, speed: 0.86, pitch: -0.6, gain: 0.95, room: 0.22, pause: 0.40 },
  shock:   { whisper: 0.0, speed: 0.9, pitch: 1.6, gain: 1.2, room: 0.4, pause: 0.15 },
  dread:   { whisper: 0.35, speed: 0.88, pitch: -1.2, gain: 1.0, room: 0.2, pause: 0.32 },
  tense:   { whisper: 0.15, speed: 1.04, pitch: 0.2, gain: 1.0, room: 0.1, pause: 0.22 },
  sad:     { whisper: 0.35, speed: 0.91, pitch: -0.8, gain: 0.95, room: 0.16, pause: 0.3 },
  alarm:   { whisper: 0.0, speed: 1.08, pitch: 1.0, gain: 1.12, room: 0.08, pause: 0.2 },
  awe:     { whisper: 0.42, speed: 0.87, pitch: 0.4, gain: 0.98, room: 0.28, pause: 0.3 },
  // Lighter moods for the tech page: little or no whisper, a dry room and quicker beats.
  bright:  { whisper: 0.0, speed: 1.12, pitch: 1.3, gain: 1.06, room: 0.05, pause: 0.16 },
  curious: { whisper: 0.08, speed: 1.02, pitch: 1.5, gain: 1.0, room: 0.07, pause: 0.26 },
  delight: { whisper: 0.0, speed: 1.06, pitch: 2.2, gain: 1.18, room: 0.1, pause: 0.22 },
  secret:  { whisper: 0.55, speed: 0.9, pitch: -1.0, gain: 0.95, room: 0.16, pause: 0.45 },
  wonder:  { whisper: 0.15, speed: 1.02, pitch: 1.2, gain: 1.05, room: 0.14, pause: 0.28 },
};

const BELLA = 1, NICOLE = 2, VOICES = 11, FIRST_FREE = 3;

// Writes a copy of the voice file where the slots we don't use hold our mood blends.
function blendVoices(moodNames) {
  const raw = fs.readFileSync(path.join(MODEL, 'voices.bin'));
  const all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const size = all.length / VOICES, out = new Float32Array(all), slot = {};
  moodNames.forEach((name, i) => {
    const s = FIRST_FREE + i, w = MOODS[name].whisper;
    if (s >= VOICES) throw new Error('A reel can use at most 8 different moods.');
    for (let k = 0; k < size; k++) out[s * size + k] = all[BELLA * size + k] * (1 - w) + all[NICOLE * size + k] * w;
    slot[name] = s;
  });
  const file = path.join(ROOT, 'build', 'voices-blend.bin');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(out.buffer));
  return { file, slot };
}

const resample = (x, ratio) => {
  const n = Math.floor(x.length / ratio), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = i * ratio, a = p | 0, f = p - a; y[i] = x[a] * (1 - f) + (x[a + 1] ?? 0) * f; }
  return y;
};
function trim(x, rate) {
  const th = 0.012; let a = 0, b = x.length - 1;
  while (a < b && Math.abs(x[a]) < th) a++;
  while (b > a && Math.abs(x[b]) < th) b--;
  a = Math.max(0, a - rate * 0.02 | 0); b = Math.min(x.length, b + rate * 0.07 | 0);
  const y = x.slice(a, b), f = rate * 0.008 | 0;
  for (let i = 0; i < f; i++) { y[i] *= i / f; y[y.length - 1 - i] *= i / f; }
  return y;
}

export function makeVoice(story) {
  const sherpa = createRequire(import.meta.url)('sherpa-onnx-node');
  for (const l of story.lines) if (!MOODS[l.mood ?? 'neutral']) throw new Error(`Unknown mood "${l.mood}" in line "${l.id}". Use: ${Object.keys(MOODS).join(', ')}`);
  const { file, slot } = blendVoices([...new Set(story.lines.map((l) => l.mood ?? 'neutral'))]);
  const tts = new sherpa.OfflineTts({
    model: { kokoro: { model: `${MODEL}/model.onnx`, voices: file, tokens: `${MODEL}/tokens.txt`, dataDir: `${MODEL}/espeak-ng-data` }, numThreads: 2, provider: 'cpu' },
    maxNumSentences: 1,
  });

  const pieces = [], lines = [];
  let t = story.leadIn ?? 0.35;
  for (const l of story.lines) {
    const start = t, words = [];
    const sentences = l.say.match(/[^.!?]+(?:[.!?]+\*?|$)/g).map((s) => s.trim()).filter(Boolean);
    sentences.forEach((s, i) => {
      // "voice" can be one set of changes for the line, or a list with one set per sentence.
      const m = { ...MOODS[l.mood ?? 'neutral'], ...(Array.isArray(l.voice) ? l.voice[i] : l.voice) };
      if (i) t += m.pause;
      const ratio = 2 ** (m.pitch / 12);
      // Speak slower by the pitch ratio, then play back faster: pitch moves, length stays.
      const a = tts.generate({ text: s.replaceAll('*', '').replace(/\.{3}$/, ','), sid: slot[l.mood ?? 'neutral'], speed: m.speed / ratio, enableExternalBuffer: false });
      const x = trim(resample(a.samples, (a.sampleRate / RATE) * ratio), RATE), dur = x.length / RATE;
      let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
      pieces.push({ at: t, samples: x.map((v) => (v / peak) * 0.7 * m.gain), room: m.room });
      // Share the sentence's time between its words by length.
      const ws = s.split(/\s+/), cost = ws.map((w) => w.replace(/[^\w]/g, '').length + 1.6 + (/,/.test(w) ? 3 : 0));
      const sum = cost.reduce((p, c) => p + c, 0); let w0 = t, hot = false;
      ws.forEach((w, k) => {
        if (w.startsWith('*')) hot = true;
        const end = w0 + (dur * cost[k]) / sum;
        words.push({ text: w.replaceAll('*', ''), hot, start: +w0.toFixed(3), end: +end.toFixed(3), stop: k === ws.length - 1 });
        if (/\*[.,:;!?]*$/.test(w)) hot = false;
        w0 = end;
      });
      t += dur;
    });
    lines.push({ id: l.id, mood: l.mood ?? 'neutral', start: +start.toFixed(3), end: +t.toFixed(3), words });
    t += l.after ?? 0.25;
  }
  return { pieces, timeline: { title: story.title, duration: +t.toFixed(3), lines } };
}
