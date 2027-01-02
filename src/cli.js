import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './paths.js';
import { makeVoice } from './voice.js';
import { Mix } from './sound.js';
import { render, serve, stills } from './render.js';

const [cmd, reel, ...rest] = process.argv.slice(2), home = path.join(ROOT, 'reels', reel ?? '');
if (!reel || !fs.existsSync(path.join(home, 'story.json'))) { console.error(`Which reel? Try: npm run ${cmd ?? 'render'} ${fs.readdirSync(path.join(ROOT, 'reels'))[0]}`); process.exit(1); }
const out = path.join(ROOT, 'build', reel), timelineFile = path.join(out, 'timeline.json'); fs.mkdirSync(out, { recursive: true });

// A reel with "loop": seconds has no narrator. Each line gives the words on screen ("show"), when they come ("at") and go ("until").
// *stars* mark the key words and / starts a new row.
function silent(story) {
  const lines = story.lines.map((l) => { let hot = false, br = false; const words = []; for (const w of l.show.split(/\s+/)) { if (w === '/') { br = true; continue; } if (w.startsWith('*')) hot = true; words.push({ text: w.replaceAll('*', ''), hot, br, start: l.at, end: l.until, stop: false }); br = false; if (/\*[.,:;!?]*$/.test(w)) hot = false; } return { id: l.id, mood: 'neutral', start: l.at, end: l.until, words }; });
  return { pieces: [], timeline: { title: story.title, duration: story.loop, loop: true, lines } };
}
async function audio() {
  console.log('Recording voice and sound...');
  const story = JSON.parse(fs.readFileSync(path.join(home, 'story.json'), 'utf8')), { pieces, timeline } = story.loop ? silent(story) : makeVoice(story);
  const line = (id) => timeline.lines.find((l) => l.id === id) ?? (() => { throw new Error(`sound.js asks for a line called "${id}", but story.json has none.`); })();
  const mix = new Mix(timeline.duration, { loop: !!timeline.loop });
  if (fs.existsSync(path.join(home, 'sound.js'))) (await import(pathToFileURL(path.join(home, 'sound.js')))).default(mix, line);
  mix.voice(pieces); mix.save(path.join(out, 'audio.wav')); fs.writeFileSync(timelineFile, JSON.stringify(timeline, null, 1));
  console.log(`  ${timeline.duration.toFixed(1)} seconds`);
}
const timeline = async () => { if (!fs.existsSync(timelineFile)) await audio(); return JSON.parse(fs.readFileSync(timelineFile, 'utf8')); };

if (cmd === 'voice') { await audio(); console.log(`Listen: build/${reel}/audio.wav`); }
else if (cmd === 'preview') { await timeline(); const { url } = await serve(4321); console.log(`Open ${url}/?reel=${reel}   (Ctrl+C to stop)`); }
else if (cmd === 'stills') { const t = await timeline(); console.log('Saved in', await stills(reel, rest.length ? rest.map(Number) : t.lines.map((l) => (l.start + l.end) / 2))); }
else if (cmd === 'clip') { const t = await timeline(), [from, to] = rest.map(Number); if (!(to > from)) { console.error(`Give a start and end in seconds: npm run clip ${reel} 4 7`); process.exit(1); } console.log('Done:', path.relative(ROOT, await render(reel, t.duration, { from, to, loop: t.loop }))); }
else if (cmd === 'render') { await audio(); const t = await timeline(); console.log('Drawing frames...'); console.log('Done:', path.relative(ROOT, await render(reel, t.duration, { loop: t.loop }))); }
