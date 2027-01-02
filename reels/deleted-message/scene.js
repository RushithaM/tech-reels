// The deleted message. Two phones, one message, and the giant bin that was never there.
// Every screen is made up. The shelf stands for WhatsApp's servers; see the README for what is simplified.
import { clamp, ease, lerp } from '/src/stage/stage.js';
import { theme, counter, peg, ROOMS, INKS, WORD, ACCENT } from '/src/stage/look.js';
import { THREE, std, mesh, box, glow, panel, createStudio, ready, makePhone, metal, woodMaterial, INK, FONT } from '/src/stage/studio3d.js';
export { theme };

const A3 = 0xf2681c, CREAM = 0xf3ead6, TEAL3 = 0x2f9486, TAU = Math.PI * 2;
const out = (x) => 1 - (1 - clamp(x)) ** 3, back = (x) => { const k = clamp(x) - 1; return 1 + 2.4 * k ** 3 + 1.4 * k * k; };
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const sign = (w, h, text, { size = 120, color = '#fff', px = 260 } = {}) => panel(w, h, px, (c, W, H) => { c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(size, 800); c.fillText(text, W / 2, H / 2 + size * 0.04); }, { clear: true, lit: 1 });

const BY = 1.72, BW = 1.34, BH = 0.8; // the message bubble: height above the table, width and height
function chat(c, W, H, s) {
  rr(c, 0, 0, W, H, 44); c.clip(); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f4f8fb'); g.addColorStop(1, '#dce7ee'); c.fillStyle = g; c.fillRect(0, 0, W, H); if (s.lit) { const q = c.createRadialGradient(W / 2, 347, 60, W / 2, 347, 360); q.addColorStop(0, `rgba(255,120,30,${0.95 * s.lit})`); q.addColorStop(0.45, `rgba(255,140,60,${0.55 * s.lit})`); q.addColorStop(1, 'rgba(255,170,110,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); }
  c.fillStyle = s.mine ? '#2f9486' : '#16233f'; c.fillRect(0, 0, W, 138); c.fillStyle = '#f3ead6'; c.beginPath(); c.arc(62, 84, 31, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = FONT(44, 800); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(s.mine ? 'You' : 'Them', 112, 87);
  const bar = (x, y, w, h, col) => { rr(c, x, y, w, h, 24); c.fillStyle = col; c.fill(); }; const a = 'rgba(22,35,63,.13)', b = 'rgba(47,148,134,.30)';
  bar(s.mine ? 24 : W - 224, 158, 200, 54, a); bar(s.mine ? W - 264 : 24, 474, 240, 54, b); bar(s.mine ? 24 : W - 184, H - 226, 160, 54, a); rr(c, 24, H - 112, W - 48, 70, 35); c.fillStyle = '#fff'; c.fill();
  if (s.gone) { c.strokeStyle = 'rgba(22,35,63,.45)'; c.lineWidth = 7; c.setLineDash([20, 15]); rr(c, 30, 263, W - 60, 168, 42); c.stroke(); }
}
function makeBubble(side) { // side 1: the tail points right (sent), -1: left (received)
  const g = new THREE.Group(), s = new THREE.Shape(), w = BW / 2, h = BH / 2, r = 0.2; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const tail = new THREE.Shape(); tail.moveTo(side * (w - 0.34), -h + 0.05); tail.lineTo(side * (w + 0.02), -h - 0.2); tail.lineTo(side * (w - 0.04), -h + 0.2); tail.closePath();
  const mat = std(A3, { roughness: 0.42, bump: 0.3, tile: 1, emissive: A3, emissiveIntensity: 0 }), opt = { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 12 };
  g.add(mesh(new THREE.ExtrudeGeometry(s, opt), mat), mesh(new THREE.ExtrudeGeometry(tail, { ...opt, depth: 0.1 }), mat));
  const t = panel(BW, BH, 260, (c, W, H) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(70, 800); c.fillText('Oops,', W / 2, H * 0.32); c.fillText('wrong chat', W / 2, H * 0.7, W - 36); }, { clear: true, lit: 1 }); t.position.z = 0.178; g.add(t);
  g.userData = { mat }; return g;
}
function makeEnvelope() {
  const g = new THREE.Group(), paper = std(A3, { roughness: 0.75, bump: 0.7 }), flap = std(0xff8a4a, { roughness: 0.75, bump: 0.7 }); g.add(box(1.16, 0.78, 0.12, 0.04, paper, 0, 0, 0));
  const s = new THREE.Shape(); s.moveTo(-0.54, 0.35); s.lineTo(0.54, 0.35); s.lineTo(0, -0.1); s.closePath(); g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 }), flap, 0, 0, 0.065), mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 28).rotateX(Math.PI / 2), std(CREAM), 0, -0.05, 0.11)); return g;
}
function makeTorch() { // a torch with its own soft beam, pointing along +z
  const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 18).rotateX(Math.PI / 2), std(INK)), mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.12, 20).rotateX(Math.PI / 2), metal(0xe2b254), 0, 0, 0.2), mesh(new THREE.CircleGeometry(0.085, 20), glow(0xfff0c0, 3), 0, 0, 0.265, false));
  const fade = panel(0.1, 1, 128, (c, W, H) => { const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,1)'); c.fillStyle = q; c.fillRect(0, 0, W, H); }).material.map;
  const beam = mesh(new THREE.CylinderGeometry(0.62, 0.08, 2.6, 40, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd070, map: fade, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 1.57, false); beam.receiveShadow = false; fade.flipY = true; g.add(beam); g.userData.beam = beam; return g;
}

export async function world(canvas) {
  await ready(); const w = createStudio(canvas, { backdrop: ROOMS.versus }), { scene } = w, set = (n) => { const g = new THREE.Group(); scene.add(g); w[n] = g; return g; };

  // ---- the split room: two phones, two bubbles
  const room = set('room'); room.add(box(40, 0.4, 9, 0.08, woodMaterial(), 0, -0.2, 1.5)); for (const s of [-1, 1]) room.add(box(14, 26, 0.1, 0.02, std(s < 0 ? ROOMS.versus : ROOMS.versusRight, { bump: 0.35, tile: 9 }), s * 7, 10, -4.6));
  const pair = set('pair'); w.ph = [0, 1].map((i) => { const g = new THREE.Group(), p = makePhone(chat, { accent: A3, body: i ? INK : TEAL3 }); p.position.y = 1.56; const b = makeBubble(i ? -1 : 1); b.position.set(0, BY, 0.2); g.add(p, b); pair.add(g); g.userData = { p, b, screen: p.userData.screen }; return g; });
  const shardMat = std(A3, { roughness: 0.35, bump: 0.3, side: THREE.DoubleSide, emissive: A3, emissiveIntensity: 0.15 }); w.shards = []; for (let i = 0; i < 46; i++) { const r = 0.07 + rnd(i) * 0.13, sh = new THREE.Shape(); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + rnd(i * 3 + k) * 1.1, x = Math.cos(a) * r, y = Math.sin(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath(); const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), shardMat); w.ph[0].add(m); w.shards.push(m); }

  // ---- computer towers as tall as buildings
  const city = set('city'); city.add(box(30, 0.4, 40, 0.05, std(0xdfe6ea, { roughness: 0.6, bump: 0.6, tile: 3 }), 0, -0.2, -6)); const shells = [std(INK, { roughness: 0.5 }), std(0x2a3c60, { roughness: 0.5 }), std(TEAL3, { roughness: 0.55 }), std(CREAM, { roughness: 0.6 })], slot = std(0x0d1628, { roughness: 0.35 }), slotL = std(0x35486b, { roughness: 0.4 }), rail = metal(0xaab4c2);
  const leds = []; for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const g = new THREE.Group(), shell = (j * 2 + (s > 0 ? 1 : 0)) % 4, H = 8.6 + rnd(j + s * 9) * 3; g.add(box(2.3, H, 1.9, 0.08, shells[shell], 0, H / 2, 0)); for (let k = 0; k < Math.floor((H - 0.6) / 0.56); k++) { const y = 0.5 + k * 0.56; g.add(box(0.06, 0.42, 1.56, 0.03, shell < 2 ? slotL : slot, -s * 1.15, y, 0)); for (let q = 0; q < 4; q++) leds.push([s * 3.05 - s * 1.19, y, 3.2 - j * 2.3 - 0.55 + q * 0.17, rnd(k * 7 + q + j * 31)]); g.add(box(0.05, 0.06, 0.4, 0.02, rail, -s * 1.19, y, 0.42)); } put(g, s * 3.05, 0, 3.2 - j * 2.3); city.add(g); }
  w.leds = w.many(new THREE.BoxGeometry(0.05, 0.09, 0.09), glow(0xffffff, 1.6), leds.length, city); leds.forEach(([x, y, z, r], i) => { w.leds.place(i, [x, y, z]); w.leds.setColorAt(i, new THREE.Color(r > 0.8 ? 0xff8a3a : r > 0.35 ? 0x3fe0b0 : 0x8fd0ff)); }); w.leds.done(); w.leds.castShadow = false;
  const post = new THREE.Group(); post.add(box(3.5, 1.15, 0.16, 0.08, std(A3, { roughness: 0.5 }), 0, 0, 0)); const arrow = sign(3.3, 1.05, 'BIN  ↑', { size: 190, px: 220 }); arrow.position.z = 0.09; post.add(arrow); for (const x of [-1.3, 1.3]) post.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 9, 10), metal(), x, 5, 0)); put(post, 0, 2.14, -6.4); city.add(post);

  // ---- the crew: the orange one leads
  const crew = set('gang'); w.crew = [A3, TEAL3, INK, CREAM, INK].map((c, i) => { const g = new THREE.Group(), q = peg(c, { arms: i < 3 ? [-1.25, 0.1, 0.0, 0.2] : [-0.5, 0.3, 0, 0.05] }), t = i < 3 ? makeTorch() : null; if (t) { t.position.set(0.25, 0.72, 0.5); g.add(t); } g.add(q); g.userData = { t }; crew.add(g); return g; });

  // ---- the shelf: a dusty cabinet between the two phones
  const shelf = set('shelf'), ink = std(INK, { roughness: 0.55 }), ch = new THREE.Group(); shelf.add(ch); w.cab = ch; ch.add(box(1.9, 3.3, 0.12, 0.04, std(0x5b6b86, { roughness: 0.8 }), 0, 1.65, -0.55), box(0.16, 3.3, 1.2, 0.05, ink, -0.95, 1.65, 0), box(0.16, 3.3, 1.2, 0.05, ink, 0.95, 1.65, 0), box(2.06, 0.18, 1.26, 0.05, ink, 0, 3.3, 0), box(1.9, 0.14, 1.2, 0.03, woodMaterial(0xffffff, 0.5), 0, 1.5, 0.02), box(1.82, 1.36, 1.1, 0.05, std(TEAL3, { roughness: 0.55 }), 0, 0.74, 0));
  const tag = panel(1.66, 1.1, 260, (c, W, H) => { rr(c, 0, 0, W, H, 34); c.fillStyle = '#fbf5e8'; c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4d5c75'; c.font = FONT(72, 750); c.fillText('up to', W / 2, H * 0.26); c.fillStyle = INKS; c.font = FONT(112, 800); c.fillText('30 days', W / 2, H * 0.64, W - 30); }, { rough: 0.8 }); tag.position.set(0, 0.76, 0.562); ch.add(tag);
  w.dust = panel(1.72, 1.62, 200, (c, W, H) => { c.fillStyle = 'rgba(214,205,188,.80)'; c.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { const d = rnd(i * 2.3); c.fillStyle = d > 0.5 ? 'rgba(246,240,228,.55)' : 'rgba(150,140,124,.35)'; c.fillRect(rnd(i) * W, rnd(i + 0.37) * H, 1 + d * 3, 1 + d * 3); } c.globalCompositeOperation = 'destination-out'; c.filter = 'blur(2px)'; c.fillStyle = '#000'; c.fillRect(W / 2 - 122, H - 164, 244, 164); }, { rough: 1 }); w.dust.position.set(0, 2.38, -0.48); ch.add(w.dust);
  w.env = makeEnvelope(); scene.add(w.env); const puffM = std(0xe9dfcc, { roughness: 1, transparent: true, bump: 1 }); w.puffM = puffM; w.puff = Array.from({ length: 44 }, (_, i) => { const m = mesh(new THREE.IcosahedronGeometry(0.02 + rnd(i) ** 2 * 0.045, 1), puffM); scene.add(m); return m; });

  // ---- the bin: a huge door, and nothing at all behind it
  const bin = set('bin'), wall = std(0x9fd0ee, { bump: 0.7, tile: 2 }), white = std(0xfffaf0, { roughness: 0.85, bump: 0.4, emissive: 0xfff3dc, emissiveIntensity: 0.06 }); bin.add(box(30, 0.4, 24, 0.05, std(0xe6ddcc, { bump: 0.8, tile: 3 }), 0, -0.2, 0), box(9, 20, 0.5, 0.05, wall, -6.25, 10, -1), box(9, 20, 0.5, 0.05, wall, 6.25, 10, -1), box(3.6, 16, 0.5, 0.05, wall, 0, 11.8, -1));
  bin.add(box(3.9, 0.1, 5, 0.02, white, 0, 0.05, -3.6), box(3.9, 4.2, 0.1, 0.02, white, 0, 2, -6), box(0.1, 4.2, 5, 0.02, white, -1.9, 2, -3.6), box(0.1, 4.2, 5, 0.02, white, 1.9, 2, -3.6), box(3.9, 0.1, 5, 0.02, white, 0, 4, -3.6)); const fr = metal(0x8fa0b8); bin.add(box(0.22, 4, 0.72, 0.05, fr, -1.78, 1.95, -0.95), box(0.22, 4, 0.72, 0.05, fr, 1.78, 1.95, -0.95), box(3.78, 0.22, 0.72, 0.05, fr, 0, 3.86, -0.95));
  const door = new THREE.Group(); door.add(box(3.3, 3.7, 0.34, 0.08, std(0x2a3c60, { roughness: 0.45, bump: 0.5 }), 1.65, 1.86, 0)); for (const y of [0.35, 1.72, 3.3]) door.add(box(2.9, 0.16, 0.1, 0.03, fr, 1.65, y, 0.2)); const wheel = new THREE.Group(); wheel.add(mesh(new THREE.TorusGeometry(0.42, 0.07, 14, 40), metal(0xe2b254))); for (let i = 0; i < 3; i++) { const b = box(0.84, 0.07, 0.07, 0.02, metal(0xe2b254)); b.rotation.z = i * TAU / 6; wheel.add(b); } wheel.position.set(1.65, 1.02, 0.36); door.add(wheel); door.position.set(-1.65, 0.02, -0.72); bin.add(door); w.door = door; w.wheel = wheel;
  const bt = sign(2.9, 0.9, 'THE BIN', { size: 165 }); bt.position.set(1.65, 2.4, 0.262); door.add(bt); const bulb = mesh(new THREE.SphereGeometry(0.13, 24, 18), glow(0xfff0c8, 3), 0, 3.0, -3.2, false); bin.add(bulb, mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 8), std(INK), 0, 3.55, -3.2));

  // ---- walls that topple aside in shot 6
  w.walls = [-1, 1].map((s) => { const g = new THREE.Group(); g.add(box(2.7, 4.6, 0.22, 0.04, std(0x9fd0ee, { bump: 0.7, tile: 2 }), -s * 1.35, 2.3, 0), box(2.5, 0.16, 0.06, 0.02, std(0xffffff), -s * 1.35, 0.3, 0.13)); scene.add(g); return g; });

  // ---- the eraser on wheels
  const er = new THREE.Group(), body = new THREE.Group(); er.add(body); scene.add(er); w.er = er; w.erBody = body; body.add(box(1.9, 0.82, 0.86, 0.14, std(A3, { roughness: 0.85, bump: 1.1, tile: 1 }), 0, 0.72, 0), box(1.0, 0.86, 0.9, 0.05, std(INK, { roughness: 0.6 }), -0.28, 0.72, 0)); const lab = sign(0.94, 0.5, 'DELETE', { size: 62 }); lab.position.set(-0.28, 0.72, 0.456); body.add(lab);
  w.tyres = []; for (const x of [-0.6, 0.6]) for (const z of [-0.42, 0.42]) { const q = new THREE.Group(); q.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 30).rotateX(Math.PI / 2), std(0x1b2740, { roughness: 0.9 })), mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 20).rotateX(Math.PI / 2), metal(0xe2b254)), box(0.04, 0.2, 0.19, 0.01, std(CREAM), 0, 0, 0)); q.position.set(x, 0.25, z); body.add(q); w.tyres.push(q); }
  w.crumbs = Array.from({ length: 22 }, (_, i) => { const m = mesh(new THREE.CapsuleGeometry(0.035, 0.08 + rnd(i) * 0.08, 4, 8), std(i % 3 ? 0xff9a5c : A3, { bump: 0.8 })); scene.add(m); return m; });

  w.only = (...on) => { for (const k of ['room', 'pair', 'city', 'gang', 'shelf', 'bin', 'env', 'er']) w[k].visible = on.includes(k); w.walls.forEach((q) => (q.visible = on.includes('walls'))); w.puff.forEach((q) => (q.visible = false)); w.crumbs.forEach((q) => (q.visible = false)); w.back.position.y = on.includes('room') ? -0.45 : on.includes('city') || on.includes('bin') ? -0.4 : 0; w.lights = []; w.key([0, -50, 0], 0); w.shards.forEach((m) => (m.visible = false)); w.crew.forEach((g) => { g.visible = true; g.rotation.set(0, 0, 0); g.scale.setScalar(1); }); };
  // pose one phone: on = bubble size (0 hides it), lit = how strongly it glows
  w.phone = (i, { x, z = 0, ry = 0, s = 1, on = 1, lit = 0, pop = 0 }) => { const g = w.ph[i], { b, screen } = g.userData; put(g, x, 0, z, ry); g.scale.setScalar(s); b.visible = on > 0.01; b.scale.setScalar(Math.max(0.001, on)); b.position.z = 0.2 + pop; b.userData.mat.emissiveIntensity = 0.05 * lit; screen.redraw({ mine: i === 0, gone: on <= 0.01, lit: Math.round(lit * 20) / 20 }); };
  w.shatter = (age) => w.shards.forEach((m, i) => { m.visible = age >= 0 && age < 3.5; const x0 = (rnd(i + 70) - 0.5) * BW, y0 = (rnd(i + 90) - 0.5) * BH, v = 1.5 + rnd(i + 20) * 1.9, a = Math.max(age, 0), drag = (1 - Math.exp(-a * 1.9)) / 1.9; m.position.set(x0 + (x0 * 2.4 + (rnd(i + 5) - 0.5)) * v * drag, Math.max(0.03, BY + y0 + (y0 * 2 + 1.1) * v * drag - 2.6 * a * a), 0.3 + (0.5 + rnd(i + 40)) * v * 0.8 * drag); const spin = Math.min(a, 1.1); m.rotation.set(spin * (rnd(i) * 9 - 4), spin * (rnd(i + 8) * 9 - 4), i + spin * 3); });
  return w;
}

export function shots(line, timeline) {
  const L = Object.fromEntries(timeline.lines.map((l) => [l.id, l])), at = (id, q) => (L[id].words.find((k) => k.text.toLowerCase().startsWith(q)) ?? L[id]).start, cut = { fadeIn: 0, fadeOut: 0 }, POP = 0.06;
  const warm = (w, x, z, k) => { w.key([x, BY - 1.1, z + 1.3], 0.9 * k, 0xffa266); w.lights = [{ p: [x, BY + 0.5, z + 0.9], k: 0.28 * k }]; };
  const home = (w, t, k = 0) => w.view([lerp(0, 0.35, k), lerp(4.0, 3.7, k), lerp(17.3, 16.2, k)], [lerp(0, 0.2, k), lerp(0.26, 0.42, k), 0], { fov: 33.5, t });
  const look = at('hook', 'look');
  return [
    { // 1. Your copy shatters. Theirs glows on.
      start: 0, blur: 2,
      frame: ({ world: w, t }) => { w.only('room', 'pair'); const g = ease(look - 0.2, look + 0.5, t), pulse = 1 + 0.03 * Math.sin(t * 5) * g; w.phone(0, { x: -1.36, ry: 0.12, on: t < POP ? 1 : 0 }); w.phone(1, { x: 1.36, ry: -0.12, on: pulse, lit: 0.25 + 0.75 * g, pop: 0.18 * g }); w.shatter(t - POP + 0.03); warm(w, 1.36, 0, 0.2 + 0.8 * g); home(w, t, out((t - look) / 1.8)); },
      overlay: ({ ctx, t }) => counter(ctx, 'Copies left', t < POP ? '2' : '1', WORD),
    },
    { // 2. Suddenly tiny, hunting for the bin between towers
      start: L.where.start - 0.15, blur: 2,
      frame: ({ world: w, since, t }) => { w.only('city', 'gang'); const run = since * 1.15; w.crew.forEach((g, i) => { const hop = Math.abs(Math.sin(t * 8 + i * 1.3)); g.scale.setScalar(0.92); g.position.set([0.1, -0.85, 0.95, -0.35, 0.55][i], hop * 0.13, [0.9, 1.6, 1.8, 2.7, 2.9][i] - run); g.rotation.set(0.14, Math.PI + Math.sin(t * 1.9 + i * 2.2) * 0.8, Math.sin(t * 8 + i * 1.3) * 0.1, 'YXZ'); }); w.lights = w.crew.slice(0, 3).map((g) => ({ p: [g.position.x, 1.1, g.position.z - 1.2], k: 0.18 })); w.key([0, 2.2, 1.2 - run], 4, 0xffe2b0); w.view([0.5 * Math.sin(since * 0.4), 2.3, 12.9 - run], [0, 0.0, 0 - run], { fov: 42, t }); },
      overlay: ({ ctx }) => counter(ctx, 'Copies left', '?', WORD),
    },
    { // 3. Rewind: the message folds into an envelope and waits on a shelf
      start: L.sealed.start - 0.15,
      frame: ({ world: w, since, t }) => {
        w.only('room', 'pair', 'shelf', 'env'); w.ph[1].visible = false; w.phone(0, { x: -1.55, z: 0.5, ry: 0.42, s: 0.92 }); put(w.cab, 1.0, 0, -0.3, -0.12); w.cab.scale.setScalar(0.9); w.dust.visible = false;
        const a = L.sealed.start, lift = ease(0.2, 1.0, since), fly = ease(1.1, 2.9, since), land = back((since - 2.75) / 0.4), e = w.env, from = [-1.3, 1.65, 1.0], to = [1.0, 1.81, -0.18]; e.visible = since > 0.2; e.scale.setScalar(0.3 + 0.7 * lift); e.position.set(lerp(from[0], to[0], fly), lerp(from[1] + lift * 0.5, to[1], fly) + Math.sin(fly * Math.PI) * 0.7, lerp(from[2] + lift * 0.5, to[2], fly) + Math.sin(fly * Math.PI) * 1.0); e.rotation.set(-0.08 * fly, lerp(0.42, -0.12, fly) + (1 - lift) * 3, Math.sin(fly * Math.PI) * -0.25 + (1 - land) * 0.05 * (since > 2.75 ? 1 : 0));
        w.view([-1.6 + since * 0.22, 4.6, 16.6 - since * 0.25], [-0.05, 0.5, 0], { fov: 33.5, t });
      },
      overlay: ({ ctx, since }) => counter(ctx, 'Copies', since < 2.9 ? '1' : '2', WORD),
    },
    { // 4. Their phone picks it up, and the shelf copy disappears
      start: L.picked.start - 0.15,
      frame: ({ world: w, t }) => {
        w.only('room', 'pair', 'shelf', 'env'); w.ph[1].visible = true; w.dust.visible = true; const got = back((t - at('picked', 'picks')) / 0.4), gone = at('picked', 'gone'), g = clamp((t - gone) / 0.16); w.phone(0, { x: -1.98, z: 0.2, ry: 0.2, s: 0.78 }); w.phone(1, { x: 1.98, z: 0.2, ry: -0.2, s: 0.78, on: t < at('picked', 'picks') ? 0 : got, lit: clamp(got) }); put(w.cab, 0, 0, -0.35); w.cab.scale.setScalar(1);
        w.env.visible = g < 1; w.env.scale.setScalar(1 - 0.9 * g); w.env.position.set(0, 1.97 + g * 0.1, -0.2); w.env.rotation.set(-0.06, 0, 0); const a = t - gone; w.puffM.opacity = 0.85 * clamp(1.3 - a * 0.9); w.puff.forEach((m, i) => { m.visible = a > 0.05 && a < 1.4; const k = out(a / 0.9), q = rnd(i + 3) * TAU; m.position.set(Math.cos(q) * (0.25 + k * (0.3 + 0.7 * rnd(i + 31))), 2.0 + Math.sin(q) * (0.2 + k * 0.6 * rnd(i + 17)) + a * 0.15, 0.3 + k * 0.8 * rnd(i + 9)); m.scale.setScalar(1 + k); });
        if (t > at('picked', 'picks')) warm(w, 1.98, 0.2, clamp(got) * (1 - g * 0.5)); w.view([0.7 - (t - L.picked.start) * 0.2, 4.3, 17.8], [0, 0.58, 0], { fov: 33.5, t });
      },
      overlay: ({ ctx, t }) => counter(ctx, 'Copies', t < at('picked', 'picks') ? '2' : t < at('picked', 'gone') + 0.1 ? '3' : '2', WORD),
    },
    { // 5. The huge door opens on nothing
      start: L.bin.start - 0.15,
      frame: ({ world: w, since, t }) => {
        w.only('bin', 'gang'); const o = ease(at('bin', 'open'), at('bin', 'and'), t), sad = ease(at('bin', 'empty') - 0.1, at('bin', 'empty') + 0.5, t); w.door.rotation.y = -1.92 * o; w.wheel.rotation.z = -ease(0.1, 0.9, since) * 5; w.crew.forEach((g, i) => { g.scale.setScalar(0.95); g.position.set([0.15, -0.95, 1.2, -1.7, 2.0][i], 0, [0.9, 1.4, 1.3, 0.5, 0.6][i]); g.rotation.set(0, Math.PI + [-0.95, 0.3, -0.3, 0.5, -0.5][i], 0); if (g.userData.t) g.userData.t.rotation.x = (i ? 0.05 : 0.02) + sad * (i ? 0.45 : 1.15); });
        w.key([0, 2.6, -2.6], 3.2 * (0.3 + 0.7 * o), 0xfff0d8); w.lights = [{ p: [0, 3.0, -3.2], k: 0.5 * o }]; w.view([0.9 - since * 0.1, 4.4, 23.5 - since * 0.35], [0, 0.4, -1], { fov: 33.5, t });
      },
      overlay: ({ ctx, t }) => counter(ctx, 'In the bin', t < at('bin', 'empty') - 0.1 ? '?' : '0', WORD),
    },
    { // 6. The walls fall away: it only ever lived on the two phones
      start: L.phones.start - 0.15, blur: 2,
      frame: ({ world: w, since, t }) => { w.only('room', 'pair', 'gang', 'walls'); w.ph[1].visible = true; const f = clamp(since / 1.35) ** 2.4, b = since > 1.35 ? 0.05 * Math.exp(-(since - 1.35) * 5) * Math.abs(Math.sin((since - 1.35) * 14)) : 0; w.walls.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * 2.7, 0, 1.0); g.rotation.z = -s * (Math.PI / 2) * (f - b); }); const q = ease(at('phones', 'lived') - 0.2, at('phones', 'lived') + 0.4, t); w.phone(0, { x: -1.3, ry: 0.14, s: 1.06, lit: q, pop: 0.12 * q }); w.phone(1, { x: 1.3, ry: -0.14, s: 1.06, lit: q, pop: 0.12 * q }); w.crew.forEach((g, i) => { g.scale.setScalar(0.5); g.position.set([0, -0.5, 0.55, -1.0, 1.05][i], 0, [1.0, 1.2, 1.3, 1.1, 1.2][i]); g.rotation.y = Math.PI + [0, 0.3, -0.3, 0.5, -0.5][i]; if (g.userData.t) g.userData.t.rotation.x = -0.5; }); w.key([0, 0.9, 1.6], 0.9 * q, 0xffa266); w.lights = [-1.3, 1.3].map((x) => ({ p: [x, 2.3, 1], k: 0.22 * q })); const k = out(since / 3.5); w.view([lerp(-1.8, 0.6, k), lerp(2.6, 3.4, k), lerp(17.0, 17.6, k)], [0, 0.55, 0], { fov: 33.5, t }); },
      overlay: ({ ctx }) => counter(ctx, 'Copies', '2', WORD),
    },
    { // 7. Delete for everyone: an eraser that has to get there
      start: L.eraser.start - 0.15, blur: 2,
      frame: ({ world: w, since, t }) => {
        w.only('room', 'pair', 'er'); w.ph[1].visible = true; const rub = clamp((since - 0.1) / 0.75), go = clamp((since - 1.05) / 2.6), run = go * go * (1.9 - 0.9 * go), P0 = [-1.3, 0.85], P1 = [1.05, -1.3], hop = Math.sin(clamp(since / 1.15) * Math.PI); w.phone(0, { x: -1.55, z: -0.3, ry: 0.35, s: 0.98, on: since < 0.55 ? 1 - ease(0.25, 0.55, since) : 0 }); w.phone(1, { x: 1.45, z: -2.5, ry: -0.18, s: 1.05, lit: 0.35 });
        w.er.position.set(lerp(P0[0], P1[0], run), hop * 1.05 * (since < 1.15 ? 1 : 0) + 0.02 * Math.abs(Math.sin(t * 30)) * (go > 0 ? 1 : 0), lerp(P0[1], P1[1], run)); w.er.rotation.set(0, Math.atan2(-(P1[1] - P0[1]), P1[0] - P0[0]) * ease(0.7, 1.2, since), (since < 1 ? Math.sin(since * 26) * 0.14 * hop : 0) + 0.10 * ease(0, 0.2, go) * (1 - go), 'YXZ'); w.er.scale.setScalar(0.85); w.erBody.rotation.set(0, 0, 0); w.erBody.position.set(0, 0, 0); w.tyres.forEach((q) => (q.rotation.z = -run * 16));
        w.crumbs.forEach((m, i) => { const a = since - 0.25 - rnd(i) * 0.5; m.visible = a > 0; const h = 1.9 + rnd(i + 4) * 0.4 + a * 0.8 - 4 * a * a; m.position.set(-1.35 + (rnd(i + 11) - 0.4) * 1.6 * Math.min(a, 0.9), Math.max(0.04, h), 0.5 + rnd(i + 17) * 1.5 * Math.min(a, 0.9)); m.rotation.set(i, i * 2, Math.min(a, 0.8) * 6); });
        warm(w, 1.45, -2.5, 0.4); w.view([-3.4 + since * 0.35, 4.4, 17.2 - since * 0.12], [0.05, 0.62, -0.2], { fov: 33.5, t });
      },
      overlay: ({ ctx, since }) => counter(ctx, 'Copies left', since < 0.55 ? '2' : '1', WORD),
    },
    { // 8. It falls over just short, and nobody tells you. Back to the first picture.
      start: L.fail.start - 0.15,
      frame: ({ world: w, since, t }) => {
        w.only('room', 'pair', 'er'); w.ph[1].visible = true; const roll = out(since / 0.5), tip = back((since - 0.35) / 0.55), g = ease(at('fail', 'whatsapp') - 0.3, at('fail', 'whatsapp') + 0.5, t), fresh = back((t - (timeline.duration - 0.4)) / 0.3); w.phone(0, { x: -1.36, ry: 0.12, on: t > timeline.duration - 0.4 ? fresh : 0 }); w.phone(1, { x: 1.36, ry: -0.12, on: 1 + 0.03 * Math.sin(t * 5) * g, lit: 0.25 + 0.75 * g, pop: 0.18 * g });
        w.er.scale.setScalar(0.78); w.er.position.set(lerp(-1.9, -0.1, roll), 0, 0.72); w.er.rotation.set(0, 0.25, 0); const over = since < 0.35 ? 0 : clamp(tip, 0, 1.1); w.erBody.position.set(0, 1.14 * clamp(over) + 0.35 * Math.sin(Math.PI * clamp(over)), 0); w.erBody.rotation.set(-Math.PI * over, 0, 0.07 * Math.sin(since * 6) * Math.exp(-since * 0.7)); w.tyres.forEach((q, i) => (q.rotation.z = -6 * roll - 7 * out((since - 0.35) / (2 + i * 0.3)))); warm(w, 1.36, 0, 0.2 + 0.8 * g); home(w, t, 0.9 * (1 - ease(at('fail', 'tell') - 0.3, timeline.duration - 0.1, t)) * out(since / 0.8));
      },
      overlay: ({ ctx }) => counter(ctx, 'Copies left', '1', WORD),
    },
  ].map((s) => ({ ...cut, ...s }));
}
