import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './paths.js';
const name = process.argv[2];
if (!/^[a-z0-9-]+$/.test(name ?? '')) { console.error('Give the reel a short name, such as: npm run new sun-goes-out'); process.exit(1); }
const dir = path.join(ROOT, 'reels', name); if (fs.existsSync(dir)) { console.error(`reels/${name} already exists.`); process.exit(1); }
fs.cpSync(path.join(ROOT, 'src', 'template'), dir, { recursive: true });
console.log(`Made reels/${name}. Edit story.json first, then: npm run preview ${name}`);
