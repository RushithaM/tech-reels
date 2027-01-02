// Still pictures that test the look of the five formats. Not a reel: no story, voice or sound.
// The peg crew, twin safes, dials, plug and city blocks here can be reused in real reels.
// To draw one: make reels/<name>/scene.js with  export { theme, shots } from '../style-frames/looks.js';
// import { make } from '../style-frames/looks.js'; export const world = make('a');   (a to e)
import { clamp, font } from '/src/stage/stage.js';
import { THREE, std, mesh, box, glow, panel, createStudio, ready, makePhone, makeVault, glass, metal, woodMaterial, INK, FONT, RoundedBoxGeometry } from '/src/stage/studio3d.js';
const ACC = '#f2681c', A3 = 0xf2681c, TXT = '#c2410c', INKS = '#16233f', GREEN = '#16a06a', RED = 0xd23a2c, CREAM = 0xf3ead6;
export const theme = { accent: TXT, glow: 'rgba(255,255,255,.95)', ink: INKS, halo: 'rgba(255,255,255,.95)', dip: '#eef4f7' };
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
// the crew: wooden peg people. One wears orange, the rest wear ink, teal or cream.
function peg(color, { s = 1, lean = 0, arms = null } = {}) {
  const g = new THREE.Group(), skin = woodMaterial(0xffe2bd, 1.2), cloth = std(color, { roughness: 0.75, bump: 0.5, tile: 1 }), p = [[0, 0], [0.3, 0], [0.32, 0.05], [0.3, 0.3], [0.2, 0.72], [0.13, 0.84], [0, 0.86]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(p, 36), cloth), mesh(new THREE.SphereGeometry(0.235, 32, 24), skin, 0, 1.03, 0));
  if (arms) for (const q of [-1, 1]) { const a = mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 14), cloth, q * 0.25, 0.68, 0.06); a.rotation.set(arms[0], 0, q * arms[1]); a.position.y += arms[2] ?? 0; a.position.z += arms[3] ?? 0; g.add(a); }
  g.scale.setScalar(s); g.rotation.z = lean; return g;
}
const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const counterTop = (w, z = 1, d = 7) => box(40, 0.4, d, 0.08, woodMaterial(), 0, -0.2, z);
const build = {
  a(w) { // polite lies: round the back of the screen
    w.back.material.color.set(0x9fd0ee); w.scene.add(counterTop(w));
    const scr = (c, W, H) => { rr(c, 0, 0, W, H, 44); c.clip(); c.fillStyle = '#eef6f2'; c.fillRect(0, 0, W, H); c.fillStyle = GREEN; c.beginPath(); c.arc(W / 2, H * 0.36, 105, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 26; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(W / 2 - 46, H * 0.36 + 4); c.lineTo(W / 2 - 10, H * 0.36 + 40); c.lineTo(W / 2 + 52, H * 0.36 - 36); c.stroke(); c.fillStyle = INKS; c.textAlign = 'center'; c.font = FONT(92, 800); c.fillText('Sent!', W / 2, H * 0.60); };
    const ph = makePhone(scr, { accent: A3 }); ph.scale.setScalar(1.08); put(ph, -1.1, 1.68, 0.2, 0.52); w.scene.add(ph);
    const beam = woodMaterial(0xffffff, 0.6); for (const [x, r] of [[-0.75, 0.42], [0.1, 0.42]]) { const b = box(0.13, 2.9, 0.13, 0.03, beam, x, 1.3, -0.95); b.rotation.x = r; w.scene.add(b); }
    const env = new THREE.Group(); env.add(box(1.15, 0.78, 0.12, 0.04, std(CREAM, { bump: 0.6 }))); const fl = mesh(new THREE.ConeGeometry(0.6, 0.42, 3), std(0xe2d5b8, { bump: 0.5 }), 0, 0.14, 0.05); fl.rotation.set(Math.PI, 0, 0); fl.scale.set(1, 1, 0.06); env.add(fl, mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 24).rotateX(Math.PI / 2), std(A3), 0, 0.0, 0.09)); put(env, 1.72, 0.98, 1.5, -0.25); w.scene.add(env);
    const cart = new THREE.Group(); cart.add(box(1.4, 0.12, 0.8, 0.04, std(0x2f9486), 0, 0.42, 0)); for (const x of [-0.5, 0.5]) for (const z of [-0.3, 0.3]) cart.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 24).rotateX(Math.PI / 2), std(INK), x, 0.2, z)); put(cart, 1.72, 0, 1.5, -0.25); w.scene.add(cart);
    w.scene.add(put(peg(A3, { s: 1.2, arms: [-1.1, 0.25, 0.05, 0.16] }), 2.62, 0, 1.15, -1.3), put(peg(INK, { s: 1.15, arms: [0, 2.6, 0.25] }), 0.62, 0, -0.9, 0.2));
    w.pose = (t) => w.view([5.2, 4.6, 16.2], [0.5, 0.2, 0.2], { fov: 36, t });
    w.ov = (c) => { counter(c, 'What you see', 'Sent', GREEN); }; w.cap = [['It says', 0], ['sent.', 1], ['It isn’t.', 0]];
  },
  b(w) { // the day it broke: one tiny cause, a dimmed world, one gauge
    w.back.material.color.set(0x8fb4d6); w.scene.add(counterTop(w, 0, 14));
    const walls = [0xfff1dc, 0xf3a77c, 0x6fc4b6, 0xf4d79a, 0x9fb4e6, 0xf3f5f7].map((c) => std(c, { bump: 0.6 })), dark = std(0x33425e, { roughness: 0.25 }), lit = std(0xffe2a0, { emissive: 0xffc860, emissiveIntensity: 1.1 });
    w.scene.add(box(8.4, 0.12, 6.4, 0.05, std(0xe9e1d0, { bump: 0.8 }), 0, 0.05, -1.6)); let n = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { n++; const x = (i - 2.5) * 1.3, z = -3.9 + j * 1.35, h = 0.7 + rnd(n + 9) * 1.1 * (1 - j * 0.17), on = i < 2 && j < 3; w.scene.add(box(0.82, h, 0.82, 0.04, walls[n * 7 % 6], x, 0.1 + h / 2, z)); for (let a = 0; a < 3; a++) for (let b = 0; b < Math.floor(h / 0.32); b++) w.scene.add(mesh(new THREE.BoxGeometry(0.14, 0.16, 0.03), on ? lit : dark, x - 0.25 + a * 0.25, 0.34 + b * 0.32, z + 0.41)); }
    const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.9, 0.2, 1.7], [-1.4, 0.16, 2.3], [-0.6, 0.15, 2.9], [0.15, 0.2, 2.75]].map((p) => new THREE.Vector3(...p))), 80, 0.07, 14); w.scene.add(mesh(cable, std(INK, { roughness: 0.5 })));
    const plug = new THREE.Group(), red = std(A3, { roughness: 0.45 }); plug.add(box(0.5, 0.34, 0.34, 0.08, red)); for (const z of [-0.08, 0.08]) plug.add(box(0.2, 0.05, 0.05, 0.01, metal(0xe2b254), 0.33, 0, z)); put(plug, 0.35, 0.22, 2.68, 0.25); w.scene.add(plug); const sock = new THREE.Group(); sock.add(box(0.34, 0.6, 0.6, 0.08, std(CREAM))); for (const z of [-0.1, 0.1]) sock.add(box(0.03, 0.08, 0.08, 0.01, std(0x111a2c), -0.17, 0, z)); put(sock, 1.5, 0.32, 2.45, 0.25); w.scene.add(sock);
    w.scene.add(put(peg(0x2f9486, { s: 0.62, arms: [0, 2.7, 0.25] }), 2.15, 0, 2.5, -0.9)); w.sun.intensity = 2.1;
    w.pose = (t) => w.view([0.6, 7.4, 12.4], [0.1, -0.75, 1.5], { fov: 36, t });
    w.ov = (c) => { gauge(c, 'Buildings offline', '18', 0.75); }; w.cap = [['One', 0], ['tiny', 1], ['plug.', 0]];
  },
  c(w) { // the worst way: peg crew, obvious plan, pile-up
    w.back.material.color.set(0xf3cf7a); w.scene.add(counterTop(w, 0, 12));
    const arch = new THREE.Group(), teal = std(0x2f9486, { bump: 0.6 }); arch.add(box(0.55, 3.0, 0.9, 0.06, teal, -0.72, 1.5, 0), box(0.55, 3.0, 0.9, 0.06, teal, 0.72, 1.5, 0), box(2.5, 0.6, 1.0, 0.06, teal, 0, 3.2, 0)); const sg = panel(1.9, 0.42, 260, (c, W, H) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(80, 800); c.fillText('ONE DOOR', W / 2, H / 2 + 4); }, { clear: true, lit: 1 }); sg.position.set(0, 3.2, 0.52); arch.add(sg); arch.scale.setScalar(0.78); put(arch, 0, 0, -2.3); w.scene.add(arch);
    const cols = [INK, 0x2f9486, 0xfff1dc, 0x6f93d6, INK, 0xfff1dc]; let n = 0; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { n++; const spread = 0.34 + j * 0.06, x = (i - 4) * spread * 1.25 + (rnd(n) - 0.5) * 0.14, z = -1.45 + j * 0.56 + (rnd(n + 50) - 0.5) * 0.2; if (Math.abs(x) > 3.2) continue; if (j === 6 && i === 4) continue; const q = peg(cols[n * 5 % 6], { s: 0.78 }); q.rotation.set((rnd(n + 7) - 0.3) * 0.28, 0, (rnd(n + 3) - 0.5) * 0.34); q.position.set(x, 0, z); w.scene.add(q); }
    for (const [x, y, z, r] of [[-0.35, 0.95, -1.5, 1.2], [0.3, 1.15, -1.3, -1.0], [0, 1.6, -1.75, 0.3]]) { const q = peg(cols[Math.round(y * 5) % 6], { s: 0.78 }); q.position.set(x, y, z); q.rotation.set(-1.1, 0, r); w.scene.add(q); }
    w.scene.add(put(peg(A3, { s: 0.86, arms: [0, 2.6, 0.25] }), 0.05, 0.0, 2.0, 0)); 
    w.pose = (t) => w.view([0.8, 7.0, 13.6], [0, -1.15, 0.2], { fov: 36, t });
    w.ov = (c) => { counter(c, 'Through the door', '0', INKS); }; w.cap = [['Everyone,', 0], ['one', 1], ['door!', 1]];
  },
  d(w) { // spot the difference: split set, twin objects, one hiding something
    w.scene.add(counterTop(w)); w.back.material.color.set(0x9fd0ee); w.scene.add(box(12, 24, 0.1, 0.02, std(0xf4b99a, { bump: 0.35, tile: 9 }), 6.0, 10, -3.2), box(12, 24, 0.1, 0.02, std(0x9fd0ee, { bump: 0.35, tile: 9 }), -6.0, 10, -3.2));
    for (const s of [-1, 1]) { const g = new THREE.Group(), steel = metal(0x8fa0b8, { roughness: 0.5 }), sh = std(INK, { roughness: 0.55 }); g.add(box(2.0, 0.2, 1.7, 0.06, sh, 0, 0.1, 0), box(2.0, 0.2, 1.7, 0.06, sh, 0, 2.5, 0), box(0.18, 2.5, 1.7, 0.05, sh, -0.92, 1.3, 0), box(0.18, 2.5, 1.7, 0.05, sh, 0.92, 1.3, 0), box(2.0, 2.5, 0.14, 0.05, std(CREAM), 0, 1.3, -0.78)); const d = new THREE.Group(); d.add(box(1.7, 2.1, 0.16, 0.05, sh, -s * 0.85, 0, 0), mesh(new THREE.TorusGeometry(0.28, 0.06, 14, 36), steel, -s * 0.85, 0, 0.16)); d.position.set(s * 0.86, 1.3, 0.85); d.rotation.y = s * 1.95; g.add(d);
      const geos = [new THREE.IcosahedronGeometry(0.24, 0), new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.ConeGeometry(0.22, 0.42, 28), new THREE.TorusGeometry(0.17, 0.075, 14, 30), new THREE.SphereGeometry(0.2, 28, 20), new THREE.CylinderGeometry(0.16, 0.16, 0.36, 28)], cs = [0x2f9486, 0xf4d79a, 0x6f93d6, 0xfff1dc, 0xf3a77c];
      for (let i = 0; i < 12; i++) { const k = i * 7 + (s > 0 ? 31 : 2), r = Math.floor(i / 4), m = mesh(geos[Math.floor(rnd(k) * 6)], std(s > 0 && i === 5 ? A3 : cs[Math.floor(rnd(k + 5) * 5)], { roughness: 0.55 }), -0.58 + (i % 4) * 0.39, 0.42 + r * 0.62, 0.1); m.rotation.set(rnd(k + 2) * 0.5, rnd(k + 3) * 2, 0); g.add(m); } for (const y of [0.83, 1.45]) g.add(box(1.68, 0.05, 1.3, 0.02, std(CREAM), 0, y - 0.03, -0.05));
      put(g, s * 1.3, 0, 0, s * -0.06); g.scale.setScalar(1.05); w.scene.add(g); w.scene.add(put(peg(s > 0 ? A3 : 0x2f9486, { s: 0.85, arms: [-1.2, 0.3, 0.02, 0.18] }), s * 1.3, 0, 2.1, Math.PI)); }
    w.pose = (t) => w.view([0, 4.2, 17.5], [0, 0.05, 0], { fov: 33.5, t });
    w.ov = (c) => { badge(c, 'Same password', 540, 282); }; w.cap = [['Different', 1], ['secrets.', 0]];
  },
  e(w) { // silent toy: one object, one shot, one line
    w.back.material.color.set(0xa9d8c6); w.scene.add(counterTop(w));
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.add(box(2.1, 1.5, 1.1, 0.2, std(A3, { roughness: 0.5, bump: 0.35 }), 0, 0.85, 0), box(2.3, 0.16, 1.3, 0.06, woodMaterial(0xffffff, 0.5), 0, 0.08, 0)); [4, 8, 2].forEach((_, i) => { const tile = panel(0.5, 0.78, 260, (c, W, H) => { rr(c, 0, 0, W, H, 24); c.fillStyle = '#fbf5e8'; c.fill(); c.fillStyle = 'rgba(22,35,63,.12)'; c.fillRect(0, H / 2 - 2, W, 4); c.fillStyle = INKS; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(170, 800); c.fillText('482'[i], W / 2, H / 2 + 10); }, { rough: 0.8 }); tile.position.set((i - 1) * 0.58, 0.92, 0.57); g.add(tile); }); const k = mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.24, 32).rotateZ(Math.PI / 2), metal(0xe2b254), s * 1.16, 0.9, 0); g.add(k); put(g, s * 1.42, 0, 0.1, s * -0.16); w.scene.add(g); }
    const str = (pts) => w.scene.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 60, 0.035, 10), std(CREAM, { bump: 1 }))); str([[-0.75, 0.25, 0.75], [-0.6, 0.06, 1.1], [-0.38, 0.05, 1.5], [-0.2, 0.05, 1.45]]); str([[0.75, 0.25, 0.75], [0.62, 0.06, 1.15], [0.4, 0.05, 1.3], [0.16, 0.05, 1.62]]);
    w.pose = (t) => w.view([0, 5.2, 17], [0, -0.1, 0.2], { fov: 33, t });
    w.ov = () => {}; w.cap = [['They never talk to each other.', 0]];
  },
};
export const make = (k) => async (canvas) => { await ready(); const w = createStudio(canvas); build[k](w); w.back.position.y = -0.45; w.kind = k; return w; };
function plate(c) { c.shadowColor = 'rgba(22,35,63,.20)'; c.shadowBlur = 30; c.shadowOffsetY = 8; rr(c, 150, 270, 780, 150, 48); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); c.shadowColor = 'transparent'; c.textBaseline = 'middle'; }
function counter(c, label, value, col = INKS) { c.save(); plate(c); c.textAlign = 'left'; c.fillStyle = '#4d5c75'; c.font = font(42, 700); c.fillText(label, 204, 348); c.textAlign = 'right'; c.fillStyle = col; c.font = font(86, 800); c.fillText(value, 878, 351); c.restore(); }
function gauge(c, label, value, k) { counter(c, label, value, TXT); c.save(); rr(c, 204, 392, 672, 12, 6); c.fillStyle = '#d5dee8'; c.fill(); rr(c, 204, 392, 672 * k, 12, 6); c.fillStyle = ACC; c.fill(); c.restore(); }
function badge(c, text, x, y) { y += 60; c.save(); c.font = font(54, 800); const W = c.measureText(text).width + 70; rr(c, x - W / 2, y - 48, W, 96, 48); c.fillStyle = INKS; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 3); c.restore(); }
export const shots = () => [{ start: 0, fadeIn: 0, fadeOut: 0, frame: ({ world: w, t }) => w.pose(t), overlay: ({ ctx, world: w }) => {
  const vg = ctx.createLinearGradient(0, 1040, 0, 1290); vg.addColorStop(0, 'rgba(244,249,251,0)'); vg.addColorStop(0.35, 'rgba(244,249,251,.62)'); vg.addColorStop(0.65, 'rgba(244,249,251,.62)'); vg.addColorStop(1, 'rgba(244,249,251,0)'); ctx.fillStyle = vg; ctx.fillRect(0, 1040, 1080, 250); w.ov(ctx); ctx.save(); let size = 96; ctx.font = font(size); ctx.letterSpacing = '-2px'; const sp = 26, all = () => w.cap.reduce((s, [t]) => s + ctx.measureText(t).width + sp, -sp); while (all() > 860) ctx.font = font(--size); let x = 540 - all() / 2; ctx.textBaseline = 'middle'; for (const [t, hot] of w.cap) { ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = 34; ctx.fillStyle = hot ? TXT : INKS; for (let i = 0; i < 2; i++) ctx.fillText(t, x, 1160); x += ctx.measureText(t).width + sp; } ctx.restore(); } }];
