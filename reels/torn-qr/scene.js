import { ease, lerp, clamp, font } from '../../src/stage/stage.js';
import { THREE, std, mesh, box, glass, metal, glow, panel, woodMaterial, createStudio, ready, makePhone, makeVault, INK, FONT, RoundedBoxGeometry } from '../../src/stage/studio3d.js';

// The page's accent colour.
export const ACCENT = '#f2681c';
const A3 = new THREE.Color(ACCENT).getHex(), GREEN = '#16a06a', INKS = '#16233f';
export const theme = { accent: ACCENT, glow: 'rgba(255,255,255,.95)', ink: INKS, halo: 'rgba(255,255,255,.95)', dip: '#eef4f7' };

const U = 0.09, QY = 2.95, TAU = Math.PI * 2;
// The same damage shapes that were tested with a real QR decoder (see README).
const rag = (i) => Math.sin(i * 1.7) * 0.5 + Math.sin(i * 0.63 + 1) * 0.7, rag2 = (i) => Math.sin(i * 1.7) * 0.9 + Math.sin(i * 0.63 + 1) * 1.1;
const finder = (x, y) => (x < 8 && y < 8) || (x > 32 && y < 8) || (x < 8 && y > 32);
const edge = (y) => 41 - 9 * Math.sqrt(Math.max(0, 1 - ((y - 20) / 10) ** 2)) - rag(y) * 0.8;
const DAMAGE = {
  none: { gone: () => false },
  side: { gone: (x, y) => !finder(x, y) && y > 10 && y < 30 && x > edge(y) },
  left: { gone: (x, y) => !finder(x, y) && Math.hypot(x - 12.3, y - 21.32) + rag2(Math.atan2(y - 21.32, x - 12.3) * 4) * 0.5 < 8, hole: [12.3, 21.32, 8, rag2] },
  mid: { gone: (x, y) => !finder(x, y) && Math.hypot(x - 25, y - 20.5) + rag(Math.atan2(y - 20.5, x - 25) * 4) * 0.5 < 10.5, hole: [25, 20.5, 10.5, rag] },
};
const X = (x) => (x - 20) * U, Y = (y) => QY + (20 - y) * U;

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const tick = (c, x, y, s, color = '#fff', k = 1) => { c.save(); c.strokeStyle = color; c.lineWidth = s * 0.24; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.02); c.lineTo(x - s * 0.13, y + s * 0.38); if (k > 0.4) c.lineTo(x + s * 0.52, y - s * 0.36); c.stroke(); c.restore(); };

export async function world(canvas) {
  await ready(); const w = createStudio(canvas), { scene, many } = w, qr = await (await fetch('/reels/torn-qr/qr.json')).json(), N = qr.N, set = (name) => { const g = new THREE.Group(); scene.add(g); w[name] = g; return g; };
  const paper = std(0xfbf7ee, { bump: 0.5, tile: 0.7, roughness: 1 }), fibre = std(0xe6dccb, { bump: 1.6, tile: 1.4, roughness: 1.1 }), ink = std(0xffffff, { roughness: 0.55, bump: 0.3, tile: 1 }), stand = std(0x2f9486, { roughness: 0.6, bump: 0.3, tile: 0.5 }), cInk = new THREE.Color(INK), cHot = new THREE.Color(A3), cDim = new THREE.Color(0xb9c4d2);

  // ---- one QR code on its stand. Every square is a real block, and the code really scans.
  w.makeCode = (kind, { base = true } = {}) => {
    const g = new THREE.Group(), d = DAMAGE[kind], W = 2.12, T = 5.05, B = 0.3, outline = (grow) => { const s = new THREE.Shape(); s.moveTo(-W, B); s.lineTo(W, B); if (kind === 'side') { s.lineTo(W, Y(30.6)); for (let y = 30.2; y >= 9.8; y -= 0.4) s.lineTo(X(Math.min(42.6, edge(y) + Math.sin(y * 9.7) * 0.25)) + grow, Y(y)); s.lineTo(W, Y(9.4)); } s.lineTo(W, T); s.lineTo(-W, T); s.closePath(); if (d.hole) { const [cx, cy, r, f] = d.hole, h = new THREE.Path(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU - Math.PI, R = r - f(a * 4) * 0.5 + Math.sin(i * 2.9) * 0.15; const p = [X(cx - 0.0 + Math.cos(a) * (R - grow / U)), Y(cy + Math.sin(a) * (R - grow / U))]; i ? h.lineTo(...p) : h.moveTo(...p); } s.holes.push(h); } return s; };
    const sheet = (grow, z, mat, depth) => mesh(new THREE.ExtrudeGeometry(outline(grow), { depth, bevelEnabled: false }), mat, 0, 0, z);
    if (base) g.add(box(4.5, 5.2, 0.24, 0.1, stand, 0, 2.62, 0)); g.add(sheet(0.07, 0.121, fibre, 0.012), sheet(0, 0.133, paper, 0.028));
    const list = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (qr.rows[y][x] === '1' && !d.gone(x, y)) list.push({ x, y, f: finder(x, y), spare: qr.words[y][x] >= 60, s: Math.sin(x * 12.9 + y * 78.2) * 0.5 + 0.5 });
    const m = many(new RoundedBoxGeometry(U * 0.985, U * 0.985, 0.05, 1, 0.006), ink, list.length, g); list.forEach((_, i) => m.setColorAt(i, cInk));
    // rise(q) gives each square its lift, turn and colour
    g.userData = { list, m, pose(f = () => 0, hot = () => 0) { list.forEach((q, i) => { const r = f(q), o = typeof r === 'number' ? { z: r } : r; m.place(i, [X(q.x) + (o.x ?? 0), Y(q.y) + (o.y ?? 0), 0.165 + (o.z ?? 0)], [o.a ?? 0, o.b ?? 0, 0], [1, 1, o.tall ?? 1]); const h = hot(q); m.setColorAt(i, h < 0 ? tmp.copy(cInk).lerp(cDim, -h) : tmp.copy(cInk).lerp(cHot, h)); }); m.done(); } }; const tmp = new THREE.Color(); g.userData.pose();
    const t = panel(3.7, 0.5, 260, (c, a, b) => { c.fillStyle = INKS; c.font = FONT(78, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CHAI SHOP', a / 2, b * 0.55); }); t.position.set(0, 0.68, 0.163); g.add(t); return g;
  };
  // the strip that comes off, with its own squares
  const strip = new THREE.Group(), ss = new THREE.Shape(); ss.moveTo(2.12, Y(9.4)); for (let y = 9.8; y <= 30.2; y += 0.4) ss.lineTo(X(Math.min(42.6, edge(y) + Math.sin(y * 9.7) * 0.25)), Y(y)); ss.lineTo(2.12, Y(30.6)); ss.closePath();
  const inner = new THREE.Group(); inner.position.set(-1.75, -Y(20), -0.147); strip.add(inner); inner.add(mesh(new THREE.ExtrudeGeometry(ss, { depth: 0.028, bevelEnabled: false }), paper, 0, 0, 0.133)); const sl = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (qr.rows[y][x] === '1' && DAMAGE.side.gone(x, y)) sl.push([x, y]); const sm = many(new RoundedBoxGeometry(U * 0.985, U * 0.985, 0.05, 1, 0.006), std(INK, { roughness: 0.55 }), sl.length, inner); sl.forEach(([x, y], i) => sm.place(i, [X(x), Y(y), 0.165])); sm.done(); w.strip = strip;

  // ---- counter: the torn code, a glass of chai and the shop's speaker
  const shop = set('shop'); shop.add(box(11, 0.5, 5, 0.06, woodMaterial(), 0, -0.25, 0.6)); w.code = w.makeCode('side'); w.code.rotation.x = -0.05; w.fresh = w.makeCode('none'); w.fresh.rotation.x = -0.05; shop.add(w.code, w.fresh, strip);
  const chai = new THREE.Group(), prof = [[0, 0], [0.34, 0], [0.37, 0.06], [0.40, 0.5], [0.50, 1.15], [0.47, 1.15], [0.37, 0.5], [0.33, 0.12], [0, 0.12]].map((p) => new THREE.Vector2(...p)); chai.add(mesh(new THREE.LatheGeometry([[0, 0.13], [0.325, 0.13], [0.365, 0.5], [0.44, 0.95], [0, 0.95]].map((p) => new THREE.Vector2(...p)), 48), std(0x9c5222, { roughness: 0.35, bump: 0.1 })), mesh(new THREE.LatheGeometry(prof, 48), glass(0xffffff, { opacity: 0.16 }), 0, 0, 0, false)); for (let i = 0; i < 9; i++) { const b = mesh(new THREE.SphereGeometry(0.025 + (i % 3) * 0.01, 10, 8), std(0xe0b184), Math.cos(i * 2.1) * 0.36, 0.955, Math.sin(i * 2.1) * 0.36); chai.add(b); } shop.add(chai); w.chai = chai;
  w.makeSpeaker = () => { const g = new THREE.Group(); g.add(box(1.5, 1.25, 0.9, 0.2, std(0xf3f5f7, { roughness: 0.55, bump: 0.25 }), 0, 0.625, 0)); const hole = many(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 12).rotateX(Math.PI / 2), std(0x26324a), 61, g); let n = 0; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < 4.45 && n < 61) hole.place(n++, [x * 0.095, 0.72 + y * 0.095, 0.452]); hole.done(); const led = mesh(new RoundedBoxGeometry(0.9, 0.07, 0.03, 2, 0.015), glow(0x22d38a, 1), 0, 0.17, 0.45, false); g.add(led); g.userData.led = led; return g; }; w.speaker = w.makeSpeaker(); shop.add(w.speaker);

  const screen = (c, W, H, s) => {
    rr(c, 0, 0, W, H, 44); c.clip(); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f6f9fb'); g.addColorStop(1, '#dfe9ef'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (s.mode === 'scan') { c.fillStyle = INKS; c.font = FONT(34, 800); c.fillText('Scan to pay', W / 2, 80); rr(c, 34, 150, W - 68, W - 68, 26); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip(); const u = (W - 120) / 41; c.fillStyle = INKS; for (let y = 0; y < 41; y++) for (let x = 0; x < 41; x++) if (qr.rows[y][x] === '1' && !DAMAGE.side.gone(x, y)) c.fillRect(60 + x * u, 176 + y * u, u + 0.5, u + 0.5); c.restore(); c.strokeStyle = ACCENT; c.lineWidth = 12; c.lineCap = 'round'; const a = 44, b = W - 44, t = 160, e = t + W - 88, q = 54; for (const [x, y, dx, dy] of [[a, t, 1, 1], [b, t, -1, 1], [a, e, 1, -1], [b, e, -1, -1]]) { c.beginPath(); c.moveTo(x + dx * q, y); c.lineTo(x, y); c.lineTo(x, y + dy * q); c.stroke(); } if (s.done) { const y = 176 + (W - 120) / 2; c.fillStyle = 'rgba(255,255,255,.72)'; c.globalAlpha = s.done > 1 ? 1 : s.done; c.fillRect(34, 150, W - 68, W - 68); c.fillStyle = GREEN; c.beginPath(); c.arc(W / 2, y, 92 * s.done, 0, 7); c.fill(); if (s.done > 0.7) tick(c, W / 2, y, 86); c.fillStyle = INKS; c.font = FONT(42, 800); c.fillText('₹20 paid', W / 2, 580); } else { c.fillStyle = '#5b6b84'; c.font = FONT(30, 600); c.fillText('Chai Shop', W / 2, 640); } }
    if (s.mode === 'pin') { c.fillStyle = INKS; c.font = FONT(36, 800); c.fillText('Enter PIN', W / 2, 110); c.font = FONT(66, 800); c.fillText('₹20', W / 2, 200); for (let i = 0; i < 4; i++) { c.fillStyle = ACCENT; c.beginPath(); c.arc(W / 2 + (i - 1.5) * 64, 300, 17, 0, 7); c.fill(); } for (let i = 0; i < 12; i++) { const x = W / 2 + ((i % 3) - 1) * 104, y = 430 + Math.floor(i / 3) * 92; rr(c, x - 44, y - 36, 88, 72, 16); c.fillStyle = '#fff'; c.fill(); } }
  };
  w.phone = makePhone(screen, { accent: A3 }); scene.add(w.phone);

  // ---- grid of light for "lines everything up"
  const gridM = glow(A3, 1.3); gridM.transparent = true; w.gridM = gridM; w.grid = new THREE.Group(); for (let i = 0; i <= 8; i++) { const p = (i - 4) * 41 * U / 8; w.grid.add(mesh(new THREE.BoxGeometry(41 * U, 0.016, 0.016), gridM, 0, QY + p, 0.5, false), mesh(new THREE.BoxGeometry(0.016, 41 * U, 0.016), gridM, p, QY, 0.5, false)); } shop.add(w.grid);

  // ---- the address, one tile per letter
  const card = set('card'); w.tiles = []; const rows = ['chai-shop', '@example', 'bank'], tileMat = std(0xffffff, { roughness: 0.7, bump: 0.35, tile: 0.6 }), slab = box(5.0, 2.7, 0.22, 0.14, std(0x2f9486, { roughness: 0.6, bump: 0.3 }), 0, QY, -0.1); card.add(slab);
  rows.forEach((r, j) => [...r].forEach((ch, i) => { const g = new THREE.Group(), x = (i - 4) * 0.51, y = QY + (1 - j) * 0.76; g.add(box(0.47, 0.64, 0.16, 0.06, tileMat, 0, 0, 0)); const p = panel(0.46, 0.62, 260, (c, a, b) => { c.fillStyle = INKS; c.font = FONT(112, 750); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, a / 2, b * 0.5); }); p.position.z = 0.083; g.add(p); const lost = (j === 0 && i >= 6) || (j === 1 && i >= 6); const slot = mesh(new RoundedBoxGeometry(0.45, 0.62, 0.02, 2, 0.01), std(0x1d5f57, { roughness: 1 }), x, y, 0.015); slot.visible = lost; card.add(g, slot); w.tiles.push({ g, x, y, lost, i, j }); }));

  // ---- lockbox, scrambled code, vaults
  const bank = set('bank'), sign = (c, W, H, s) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#a9bad2'; c.font = FONT(46, 700); c.fillText(s.name, W / 2, H * 0.24); c.fillStyle = s.hot ?? '#fff'; c.font = FONT(112, 800); c.fillText(s.money ?? '', W / 2, H * 0.66); }; w.mine = makeVault('Your bank', A3, sign); w.theirs = makeVault("Shop's bank", 0x2f9486, sign); bank.add(w.mine, w.theirs); w.speaker2 = w.makeSpeaker(); bank.add(w.speaker2);
  const lock = new THREE.Group(), steel = metal(0xa9b4c4), sh = mesh(new THREE.TorusGeometry(0.36, 0.09, 16, 40, Math.PI), metal(0xd5dbe4), 0, 0.5, 0); lock.add(box(1.25, 1.0, 0.7, 0.12, std(A3, { roughness: 0.5, bump: 0.25, metalness: 0.15 }), 0, 0, 0), sh, mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 28).rotateX(Math.PI / 2), steel, 0, 0.06, 0.35), box(0.08, 0.26, 0.05, 0.02, std(INK), 0, -0.04, 0.38)); scene.add(lock); w.lock = lock;
  w.dots = [0, 1, 2, 3].map(() => { const d = mesh(new THREE.SphereGeometry(0.13, 28, 20), std(INK, { roughness: 0.35 })); scene.add(d); return d; });
  w.bits = [...'7#K%x9@Q&2mZ$4Wd'].map((ch, i) => { const g = new THREE.Group(); g.add(box(0.34, 0.34, 0.12, 0.05, std(i % 3 ? 0xffffff : A3, { roughness: 0.6 }), 0, 0, 0)); const p = panel(0.3, 0.3, 300, (c, a, b) => { c.fillStyle = i % 3 ? INKS : '#fff'; c.font = FONT(68, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, a / 2, b / 2); }); p.position.z = 0.063; g.add(p); scene.add(g); return g; });
  const beamM = glow(A3, 1.4); beamM.transparent = true; beamM.depthWrite = false; w.beamM = beamM; w.beams = many(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).rotateX(Math.PI / 2), beamM, 60); w.beams.castShadow = false;

  const row = set('row'); w.tough = [['side', -1.75, -2.6, 0.22, 12], ['left', 1.9, -2.3, -0.22, 19], ['mid', 0, 0.3, 0, 30]].map(([k, x, z, r, pct]) => { const g = w.makeCode(k); g.position.set(x, 0, z); g.rotation.y = r; g.userData.pct = pct; row.add(g); return g; }); row.add(box(11, 0.5, 8, 0.06, woodMaterial(), 0, -0.25, 0));

  w.show = (...on) => { for (const k of ['shop', 'card', 'bank', 'row']) w[k].visible = on.includes(k); w.phone.visible = on.includes('phone'); w.lock.visible = on.includes('lock'); w.dots.forEach((d) => (d.visible = on.includes('lock'))); w.bits.forEach((d) => (d.visible = on.includes('lock'))); w.beams.visible = on.includes('beams'); w.grid.visible = on.includes('grid'); w.strip.visible = on.includes('strip'); w.code.visible = !on.includes('fresh'); w.fresh.visible = on.includes('fresh'); w.lights = []; if (w.filled) w.filled.visible = false; w.key([0, -50, 0], 0); w.grade.uniforms.cold.value = 0; w.back.position.y = w.shop.visible || w.row.visible ? -0.5 : 0; w.speaker.visible = w.chai.visible = !on.includes('beams') && !on.includes('grid'); };
  w.qr = qr; return w;
}

/* ---------- on-screen step counter ---------- */
const STEPS = ['Find', 'Read', 'Your bank', 'Paid'];
function steps(ctx, n, { q = 0, repair = false, t = 0, a = 1 } = {}) {
  const x0 = 190, dx = 233, y = 268; ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(22,35,63,.20)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8; rr(ctx, 78, 196, 924, 176, 52); ctx.fillStyle = 'rgba(255,255,255,.90)'; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.strokeStyle = '#d5dee8'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx * 3, y); ctx.stroke(); if (n > 1) { ctx.strokeStyle = ACCENT; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx * (n - 1), y); ctx.stroke(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; STEPS.forEach((s, i) => {
    const x = x0 + dx * i, on = i < n, now = i === n - 1, mystery = i === 1 && q > 0; ctx.fillStyle = on ? ACCENT : '#eef2f6'; ctx.beginPath(); ctx.arc(x, y, now ? 38 : 31, 0, 7); ctx.fill(); if (!on) { ctx.strokeStyle = '#d5dee8'; ctx.lineWidth = 5; ctx.stroke(); }
    if (i < n - 1 && !mystery) tick(ctx, x, y, 30); else { ctx.fillStyle = on ? '#fff' : '#8b9ab0'; ctx.font = font(now ? 42 : 34, 800); ctx.fillText(mystery && on ? '?' : i + 1, x, y + 3); }
    if (mystery) { const k = 1 + 0.10 * Math.sin(t * 7), r = (on ? 0 : 19) * k; if (r) { ctx.fillStyle = INKS; ctx.beginPath(); ctx.arc(x + 31, y - 29, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = font(27, 800); ctx.fillText('?', x + 31, y - 27); } }
    ctx.fillStyle = now ? INKS : '#5f6f88'; ctx.font = font(31, now ? 800 : 650); ctx.fillText(repair && i === 1 ? 'Repair' : s, x, y + 69);
  }); ctx.restore();
}
function badge(ctx, text, x, y, { bg = INKS, fg = '#fff', size = 46, a = 1, tk = false } = {}) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = font(size, 800); const w = ctx.measureText(text).width + size * (tk ? 2.3 : 1.2); ctx.shadowColor = 'rgba(22,35,63,.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6; rr(ctx, x - w / 2, y - size * 0.85, w, size * 1.7, size * 0.85); ctx.fillStyle = bg; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + (tk ? size * 0.5 : 0), y + 3); if (tk) tick(ctx, x - w / 2 + size * 1.0, y, size * 0.75, fg); ctx.restore(); }

const out = (x) => 1 - (1 - clamp(x)) ** 3, back = (x) => { const k = clamp(x) - 1; return 1 + 2.4 * k ** 3 + 1.4 * k * k; };

export function shots(line, timeline) {
  const L = Object.fromEntries(timeline.lines.map((l) => [l.id, l])), at = (id, w) => (L[id].words.find((q) => q.text.toLowerCase().startsWith(w)) ?? L[id]).start, bankAt = L.bank.words.find((q) => q.text === 'bank').start - 0.25, ticked = at('hook', 'payment');
  const tear = (w, k, t) => { const e = out(k); w.strip.position.set(1.75 + e * 0.55, Y(20) - 0.1 * e - 0.25 * e * e, 0.16 + e * 1.5); w.strip.rotation.set(0.25 * e, -0.95 * e + 0.04 * Math.sin(t * 2), -0.42 * e + 0.03 * Math.sin(t * 1.7)); };
  const shop = (w) => { w.chai.position.set(-2.35, 0, 2.0); w.speaker.position.set(2.1, 0, 2.3); w.speaker.rotation.y = -0.35; w.speaker.userData.led.material.color.set(0x22d38a).multiplyScalar(0.5); };
  const cut = { fadeIn: 0, fadeOut: 0 }; // straight cuts: no pale flash between shots
  return [
    { // 1. The rip, mid-scan
      start: 0, fadeIn: 0,
      frame: ({ world: w, t }) => { w.show('shop', 'strip', 'phone'); shop(w); w.code.userData.pose(); tear(w, 0.12 + t / 1.1, t); const d = back((t - ticked) / 0.3); w.phone.position.set(-1.45, 1.5 + 0.04 * Math.sin(t * 2), 3.6); w.phone.rotation.set(-0.16, 0.32, 0.06); w.phone.scale.setScalar(0.72); w.phone.userData.open(0); w.phone.userData.screen.redraw({ mode: 'scan', done: t > ticked ? +Math.max(0.01, d).toFixed(2) : 0 }); const k = out(t / 1.2); w.view([1.5 - 0.3 * k, 4.3, 18.4 - k * 0.6], [0.2, 1.75, 0], { fov: 40, shake: 0.03 * Math.exp(-t * 6), t }); },
      overlay: ({ ctx, t }) => steps(ctx, 1, { q: 1, t }),
    },
    { // 2. Three corner squares rise, a grid snaps between them
      start: L.find.start - 0.15, blur: 2,
      frame: ({ world: w, since, t }) => { w.show('shop', 'grid'); shop(w); const s = at('find', 'squares') - L.find.start + 0.15; w.code.userData.pose((q) => { if (!q.f) return 0; const n = q.x > 20 ? 1 : q.y > 20 ? 2 : 0, k = back((since - s + 0.75 - n * 0.22) / 0.3); return { z: 0.3 * k, tall: 1 + 12 * k }; }, (q) => (q.f ? clamp((since - s + 0.75 - (q.x > 20 ? 0.22 : q.y > 20 ? 0.44 : 0)) / 0.2) : 0)); const g = ease(s, s + 0.45, since); w.gridM.opacity = 0.8 * g; w.grid.scale.set(0.2 + 0.8 * g, 1, 1); const k = out(since / 1.1); w.view([lerp(3.2, -2.5, k), lerp(6.2, 4.8, k), lerp(17.5, 16, k)], [0, 2.05, 0.2], { fov: 38, roll: lerp(-0.08, 0.02, k) }); },
      overlay: ({ ctx, t }) => steps(ctx, 1, { q: 1, t }),
    },
    { // 3. The squares turn into an address
      start: L.read.start - 0.15,
      frame: ({ world: w, since, t }) => { w.show('card'); const gl = Math.exp(-(((since - 1.35) / 0.16) ** 2)); w.tiles.forEach((q, n) => { const k = back((since - 0.03 * n) / 0.5); q.g.visible = true; q.g.position.set(q.x + (1 - k) * Math.sin(n * 9) * 2, q.y + (1 - k) * Math.cos(n * 5) * 2, 0.11 + (1 - k) * 3 + 0.03 * Math.sin(t * 2 + n) + (q.lost ? gl * 0.25 : 0)); q.g.rotation.set((1 - k) * 4, (1 - k) * 3 + (q.lost ? gl * 0.5 : 0), q.lost ? gl * 0.18 * Math.sin(n * 3) : 0); }); w.view([2.2 - since * 0.35, 4.0, 14.2], [0, 2.2, 0], { fov: 40 }); },
      overlay: ({ ctx, t, world: w, since }) => { steps(ctx, 2, { q: 1, t }); const p = w.project([0, QY + 1.75, 0]); badge(ctx, 'PAY TO', p[0], p[1], { size: 40, a: ease(0.3, 0.6, since) }); },
    },
    { // 4a. Inside the phone: PIN goes into the lockbox
      start: L.bank.start - 0.15,
      frame: ({ world: w, since, t }) => { w.show('phone', 'lock'); const k = out(since / 0.55); w.phone.scale.setScalar(1.18); w.phone.position.set(-1.25, 2.6, -1.0); w.phone.rotation.set(0.08, 0.62 * k + 0.1, 0.0); w.phone.userData.open(k); w.phone.userData.screen.redraw({ mode: 'pin' }); w.lock.position.set(1.45, 3.0, 1.1); w.lock.scale.setScalar(1.05); w.lock.rotation.set(0.1, -0.35 + 0.05 * Math.sin(t * 3), 0); w.dots.forEach((d, i) => { const q = clamp((since - 0.25 - i * 0.1) / 0.45); d.visible = q < 1; d.position.set(lerp(-0.1 + i * 0.14, 1.45, q), lerp(3.6, 3.5, q) + Math.sin(q * Math.PI) * 0.9, lerp(1.6, 1.2, q)); }); w.bits.forEach((b, i) => { const q = since * 1.1 - 0.35 - i * 0.045; b.visible = q > 0; const a = i * 0.72 + t * 1.2; b.position.set(1.45 + Math.cos(a) * (0.5 + 0.35 * (i % 3)) * out(q), 2.25 - out(q) * (0.25 + (i % 5) * 0.28), 1.5 + Math.sin(a) * 0.5); b.rotation.set(0.1, Math.sin(a) * 0.4, Math.sin(i * 4 + t * 2) * 0.3); }); w.key([1.5, 4, 4], 8); w.view([0.9, 3.7, 13.6], [0.1, 1.75, 0], { fov: 40 }); },
      overlay: ({ ctx, t }) => steps(ctx, 3, { q: 1, t }),
    },
    { // 4b. Your bank takes off twenty
      start: bankAt,
      frame: ({ world: w, since, t }) => { w.show('bank'); w.mine.visible = true; w.theirs.visible = w.speaker2.visible = false; w.mine.position.set(0, 0, 0); w.mine.scale.setScalar(1.0); w.mine.rotation.y = 0.32 - since * 0.12; w.mine.userData.turn(t * 2.4); const k = ease(0.45, 0.95, since); w.mine.userData.plate.redraw({ name: 'Your bank', money: `₹${Math.round(lerp(500, 480, k))}`, hot: k > 0 ? '#ffb27d' : '#fff' }); w.key([0, 2.0, 3.6], 7, 0xffe9cf); w.view([-0.9 + since * 0.3, 3.4, 15.4 - since * 0.4], [0, 1.45, 0], { fov: 38 }); },
      overlay: ({ ctx, t, since, world: w }) => { steps(ctx, 3, { q: 1, t }); const p = w.project([1.45, 3.0, 1]); badge(ctx, '− ₹20', p[0], p[1] - 46 * out((since - 0.45) / 0.5), { bg: ACCENT, size: 66, a: ease(0.45, 0.6, since) }); },
    },
    { // 5. The shop's bank adds twenty, and the speaker calls it out
      start: L.paid.start - 0.12, blur: 2,
      frame: ({ world: w, since, t }) => { w.show('bank'); w.mine.visible = false; w.theirs.visible = w.speaker2.visible = true; w.theirs.position.set(-0.35, 0, -0.9); w.theirs.scale.setScalar(1.0); w.theirs.rotation.y = -0.22; w.theirs.userData.turn(-Math.min(t, L.paid.end + 0.1) * 2.4); const k = ease(0.5, 1.0, since), on = t > at('paid', 'paid'); w.theirs.userData.plate.redraw({ name: "Shop's bank", money: `₹${Math.round(lerp(1240, 1260, k)).toLocaleString('en-IN')}`, hot: k > 0 ? '#8df0c2' : '#fff' }); const pop = on ? Math.exp(-(t - at('paid', 'paid')) * 5) : 0; w.speaker2.position.set(1.2, 0, 1.1); w.speaker2.scale.setScalar(1.0 + 0.12 * pop); w.speaker2.rotation.y = -0.25; w.speaker2.userData.led.material.color.set(0x22d38a).multiplyScalar(on ? 2.4 : 0.4); if (on) w.lights = [{ p: [1.2, 0.5, 1.9], k: 0.25 }]; const e = out(since / 0.4); w.view([lerp(-5, 0.7, e), 3.5, 15.4], [lerp(-3, 0.1, e), 1.4, 0], { fov: 39 }); },
      overlay: ({ ctx, t, since, world: w }) => { const on = at('paid', 'paid'); steps(ctx, 4, { q: 1, t }); const p = w.project([-1.75, 2.5, 0.3]); badge(ctx, '+ ₹20', p[0], p[1] - 46 * out((since - 0.5) / 0.5), { bg: GREEN, size: 66, a: ease(0.5, 0.65, since) }); if (t > on) { const s = w.project([1.2, 1.35, 1.5]); ctx.save(); ctx.strokeStyle = GREEN; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = ((t - on) * 1.5 + i / 3) % 1; ctx.globalAlpha = (1 - q) * clamp((L.paid.end + 0.35 - t) * 4); ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(s[0], s[1] + 20, 60 + q * 130, -Math.PI * 0.8, -Math.PI * 0.2); ctx.stroke(); } ctx.restore(); } },
    },
    { // 6. Rewind. Part of the address was never there.
      start: L.missing.start - 0.2, fadeIn: 0.25,
      frame: ({ world: w, since, t }) => { w.show('card'); const g = ease(0.5, 1.4, since); w.tiles.forEach((q, n) => { q.g.visible = !q.lost; q.g.position.set(q.x, q.y, 0.11 + 0.015 * Math.sin(t * 1.3 + n)); q.g.rotation.set(0, 0, 0); }); w.grade.uniforms.cold.value = 0.35; w.key([1.2, 3.4, 2.2], 5 * g, 0xffe0c0); w.view([0.5 + since * 0.05, 3.7, 15 - since * 0.35], [0.0, 2.2, 0], { fov: 38 }); },
      overlay: ({ ctx, t, since, world: w }) => { steps(ctx, 2, { q: 1, t }); const a = ease(at('missing', 'missing') - L.missing.start, at('missing', 'missing') - L.missing.start + 0.4, since); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = ACCENT; ctx.lineWidth = 9; ctx.setLineDash([24, 16]); ctx.lineDashOffset = -t * 30; ctx.lineCap = 'round'; const A = w.project([0.74, QY + 1.15, 0.2]), B = w.project([2.34, QY - 0.38, 0.2]); rr(ctx, A[0], A[1], B[0] - A[0], B[1] - A[1], 30); ctx.stroke(); ctx.restore(); badge(ctx, 'Missing', (A[0] + B[0]) / 2, A[1] - 62, { bg: ACCENT, size: 44, a }); },
    },
    { // 7. Spare clues light up and rebuild the hole
      start: L.rebuild.start - 0.15,
      frame: ({ world: w, since, t }) => {
        w.grade.uniforms.cold.value = 0; w.show('shop', 'beams'); shop(w); const s = at('rebuild', 'spare') - L.rebuild.start, lit = ease(s, s + 0.7, since), r0 = at('rebuild', 'phone') - L.rebuild.start, k = ease(r0, at('rebuild', 'it') - L.rebuild.start + 0.3, since), list = w.code.userData.list; w.code.userData.pose((q) => (q.spare && !q.f ? 0.22 * lit * (0.6 + 0.4 * Math.sin(t * 4 + q.s * 6)) : 0), (q) => (q.spare && !q.f ? lit : -0.45 * lit));
        const src = list.filter((q) => q.spare && !q.f); w.beamM.opacity = 0.75 * ease(r0 - 0.2, r0 + 0.2, since); const v = new THREE.Vector3(); for (let i = 0; i < 60; i++) { const q = src[(i * 37) % src.length], h = gone[(i * 13) % gone.length], a = [X(q.x), Y(q.y), 0.42], b = [X(h[0]), Y(h[1]), 0.3], g = clamp(k * 1.6 - (i / 60) * 0.6); v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = v.length() * g; w.beams.place(i, [a[0] + v.x * g * 0.5, a[1] + v.y * g * 0.5, a[2] + v.z * g * 0.5], [-Math.atan2(v.y, Math.hypot(v.x, v.z)), Math.atan2(v.x, v.z), 0], [1, 1, Math.max(0.001, len)]); } w.beams.done();
        w.lights = [{ p: [1.4, QY, 1.0], k: 0.35 * k }]; w.key([1.5, QY, 1.6], 7 * k, 0xffb27d); rebuilt(w, k, t); const e = out(since / 1.4); w.view([lerp(-2.6, 2.2, e), 4.2, lerp(17, 16, e)], [0.1, 2.05, 0], { fov: 38 });
      },
      overlay: ({ ctx, t, since }) => steps(ctx, 2, { q: since < 1.2 ? 1 : 0, repair: since >= 1.2, t }),
    },
    { // 8a. Tougher codes, each missing more, all still scanning
      start: L.third.start - 0.15,
      frame: ({ world: w, since }) => { w.show('row'); const e = out(since / 1.8); w.view([lerp(-3.4, 0.6, e), 6.4, lerp(21, 20, e)], [0, 1.95, -0.6], { fov: 41 }); },
      overlay: ({ ctx, t, since, world: w }) => { steps(ctx, 4, { repair: true, t }); w.tough.forEach((g, i) => { const p = w.project([g.position.x, i === 2 ? 0.72 : 5.45, g.position.z + (i === 2 ? 0.6 : 0)]); badge(ctx, `${g.userData.pct}% data lost`, p[0], p[1], { bg: GREEN, size: i === 2 ? 52 : 38, tk: true, a: ease(0.3 + i * 0.45, 0.5 + i * 0.45, since) }); }); },
    },
    { // 8b. A fresh code starts to tear: back to the beginning
      start: L.third.end + 0.12, fadeOut: 0,
      frame: ({ world: w, since, t }) => { w.show('shop', 'fresh', 'phone'); shop(w); w.phone.position.set(-1.45, 1.5, 3.6); w.phone.rotation.set(-0.16, 0.32, 0.06); w.phone.scale.setScalar(0.72); w.phone.userData.open(0); w.phone.userData.screen.redraw({ mode: 'scan', done: 0 }); w.code.userData.pose(); if (since > 0.33) { w.code.visible = true; w.fresh.visible = false; w.strip.visible = true; tear(w, (since - 0.33) * 0.35, t); } w.view([1.5, 4.3, 18.4], [0.2, 1.75, 0], { fov: 40 }); },
      overlay: ({ ctx, t }) => steps(ctx, 1, { q: 1, t }),
    },
  ].map((s) => ({ ...cut, ...s }));
}

const gone = []; for (let y = 11; y < 30; y++) for (let x = 30; x < 41; x++) if (DAMAGE.side.gone(x, y)) gone.push([x, y]);
// The missing squares come back one by one, in the accent colour.
function rebuilt(w, k, t) {
  if (!w.filled) { w.filled = w.many(new RoundedBoxGeometry(U * 0.985, U * 0.985, 0.05, 1, 0.006), std(A3, { roughness: 0.45, emissive: A3, emissiveIntensity: 0.35 }), gone.length, w.shop); }
  w.filled.visible = true; gone.forEach(([x, y], i) => { const on = w.qr.rows[y][x] === '1', q = clamp(k * 1.5 - (i % 17) / 34); w.filled.place(i, [X(x), Y(y), 0.19 + (1 - q) * 1.2], [(1 - q) * 3, 0, 0], q > 0 && on ? 1 : 0.001); }); w.filled.done();
}
