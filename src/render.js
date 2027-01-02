import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { ROOT } from './paths.js';

export const FPS = 30;
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wav': 'audio/wav' };

export function serve(port = 0) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x').pathname, file = path.join(ROOT, url === '/' ? 'src/stage/index.html' : decodeURIComponent(url));
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
    const size = fs.statSync(file).size, head = { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store', 'accept-ranges': 'bytes' };
    const r = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
    if (r) { const a = +r[1], b = r[2] ? +r[2] : size - 1; res.writeHead(206, { ...head, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 }); fs.createReadStream(file, { start: a, end: b }).pipe(res); }
    else { res.writeHead(200, { ...head, 'content-length': size }); fs.createReadStream(file).pipe(res); }
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}` })));
}

export function findChrome() {
  const list = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env.PROGRAMFILES}\\Microsoft\\Edge\\Application\\msedge.exe`, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const hit = list.find((p) => p && fs.existsSync(p)); if (!hit) throw new Error('Chrome was not found. Install it, or set CHROME_PATH to its location.'); return hit;
}
export const run = (args, stdin = 'ignore') => {
  const p = spawn(FFMPEG, ['-v', 'error', '-y', ...args], { stdio: [stdin, 'ignore', 'inherit'] });
  return { p, done: new Promise((ok, no) => { p.on('error', () => no(new Error('ffmpeg was not found. Install it, or set FFMPEG_PATH.'))); p.on('close', (c) => (c ? no(new Error(`ffmpeg stopped with code ${c}`)) : ok())); }) };
};

async function openPage(browser, url, reel) {
  const page = await browser.newPage(); await page.setViewport({ width: 1080, height: 1920 });
  await page.goto(`${url}/?reel=${reel}&render=1&blur=${process.env.BLUR || 6}`); await page.waitForFunction('window.ready||window.failed', { timeout: 120000 });
  const bad = await page.evaluate('window.failed'); if (bad) throw new Error(bad); return page;
}
const shoot = async (page, t, quality = 92) => { await page.evaluate((x) => window.seekTo(x), t); return page.screenshot({ type: 'jpeg', quality, optimizeForSpeed: true }); };
const launch = () => puppeteer.launch({ executablePath: findChrome(), headless: true, protocolTimeout: 300000, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });

export async function stills(reel, times) {
  const { server, url } = await serve(), browser = await launch(), dir = path.join(ROOT, 'build', reel, 'stills'); fs.mkdirSync(dir, { recursive: true });
  try { const page = await openPage(browser, url, reel); for (const t of times) fs.writeFileSync(path.join(dir, `${t.toFixed(2).padStart(5, '0')}s.jpg`), await shoot(page, t)); } finally { await browser.close(); server.close(); }
  return dir;
}

// How many dB bring a sound file to -14 LUFS, at most 12.
const loopGain = (file) => new Promise((ok, no) => { const p = spawn(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-']); let log = ''; p.stderr.on('data', (d) => { log += d; }); p.on('error', no); p.on('close', () => { const m = [...log.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1); m ? ok(Math.min(12, -14 - m[1]).toFixed(1)) : no(new Error('Could not measure the loudness')); }); });

// from and to (seconds) render only part of the reel.
export async function render(reel, duration, { from: begin = 0, to: finish = duration, loop = false } = {}) {
  const dir = path.join(ROOT, 'build', reel), first = Math.round(begin * FPS), total = Math.round(Math.min(finish, duration) * FPS) - first, name = total === Math.round(duration * FPS) ? reel : `${reel}-clip`, workers = Math.max(1, Math.min(4, +process.env.WORKERS || Math.floor(os.cpus().length / 2) || 1));
  const { server, url } = await serve(), parts = [], started = Date.now(); let done = 0;
  try {
    await Promise.all(Array.from({ length: workers }, async (_, w) => {
      const from = Math.floor((total * w) / workers), to = Math.floor((total * (w + 1)) / workers), tmp = path.join(dir, `part${w}.tmp.mp4`), out = path.join(dir, `part${w}.mp4`); parts[w] = out;
      const browser = await launch();
      try {
        const page = await openPage(browser, url, reel), { p, done: finished } = run(['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', `${FPS}`, '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '19', '-maxrate', '14M', '-bufsize', '28M', '-preset', 'medium', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', tmp], 'pipe');
        finished.catch(() => {});
        for (let f = from; f < to; f++) { const jpg = await shoot(page, (first + f) / FPS); if (!p.stdin.write(jpg)) await new Promise((r) => p.stdin.once('drain', r)); if (++done % 30 === 0 || done === total) console.log(`  ${done}/${total} frames, ${((Date.now() - started) / 1000).toFixed(0)} s`); }
        p.stdin.end(); await finished; fs.renameSync(tmp, out);
      } finally { await browser.close(); }
    }));
  } finally { server.close(); }
  const list = path.join(dir, 'parts.txt'), final = path.join(dir, `${name}.mp4`); fs.writeFileSync(list, parts.map((p) => `file '${path.basename(p)}'`).join('\n'));
  // Loudness matching that changes over time would make a loop's join audible, so a loop gets one fixed gain and a limiter.
  const level = loop ? `volume=${await loopGain(path.join(dir, 'audio.wav'))}dB,alimiter=limit=0.84:level=false` : 'loudnorm=I=-14:TP=-1.5:LRA=11';
  await run(['-f', 'concat', '-safe', '0', '-i', list, '-ss', `${first / FPS}`, '-i', path.join(dir, 'audio.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', level, '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', final]).done;
  [...parts, list].forEach((f) => fs.rmSync(f)); return final;
}
