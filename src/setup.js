// One-time setup: checks ffmpeg and Chrome, then downloads the free narrator voice (about 320 MB).
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { execFileSync } from 'node:child_process';
import { ROOT } from './paths.js';
import { findChrome } from './render.js';

const URL_ = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-en-v0_19.tar.bz2';
const dir = path.join(ROOT, 'models'), model = path.join(dir, 'kokoro-en-v0_19', 'model.onnx');
let ok = true;
try { execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-version'], { stdio: 'ignore' }); console.log('ffmpeg: found'); } catch { ok = false; console.log('ffmpeg: MISSING. Mac: brew install ffmpeg. Windows: winget install ffmpeg. Linux: sudo apt install ffmpeg'); }
try { console.log('Chrome: found at', findChrome()); } catch (e) { ok = false; console.log('Chrome: MISSING.', e.message); }
if (fs.existsSync(model)) console.log('Voice: already here');
else {
  fs.mkdirSync(dir, { recursive: true }); const file = path.join(dir, 'voice.tar.bz2');
  console.log('Voice: downloading about 320 MB...');
  const res = await fetch(URL_); if (!res.ok) throw new Error(`Download failed (${res.status}): ${URL_}`);
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(file));
  execFileSync('tar', ['xjf', 'voice.tar.bz2'], { cwd: dir, stdio: 'inherit' }); fs.rmSync(file); console.log('Voice: ready');
}
console.log(ok ? '\nAll set. Try: npm run preview moon-vanished' : '\nInstall what is missing, then run npm run setup again.');
