// STORYBOARDS ONLY for the Silent Toy format: three desk toys, four still pictures each.
// Nothing here is a finished reel. Each whole second is one picture: 0-3 two dials, 4-7 no yellow, 8-11 twenty cuts.
import { clamp, lerp } from '../../src/stage/stage.js';
import { THREE, std, mesh, box, metal, woodMaterial, createStudio, ready, FONT } from '../../src/stage/studio3d.js';

const ACCENT = 0xf2681c, INK = '#16233f';
export const theme = { accent: '#f2681c', glow: 'rgba(255,255,255,.95)', ink: INK, halo: 'rgba(255,255,255,.95)', dip: '#eef4f7' };
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- toy 1: a box of six number wheels ---------- */
function numberBox() {
  const g = new THREE.Group(), body = std(ACCENT, { roughness: 0.45, bump: 0.5, tile: 1.2 }), dark = std(0x16233f, { roughness: 0.6 }), W = 3.3, R = 0.52, w = 0.4;
  const c = document.createElement('canvas'); c.width = 2560; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fbf4e6'; x.fillRect(0, 0, 2560, 256); x.fillStyle = INK; x.font = FONT(215, 800); x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let d = 0; d < 10; d++) { x.save(); x.translate(d * 256 + 128, 128); x.rotate(-Math.PI / 2); x.fillText(d, 0, 12); x.restore(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = std(0xffffff, { map: tex, roughness: 0.55, bump: 0.25 }), side = std(0xfbf4e6), geo = new THREE.CylinderGeometry(R, R, w, 60).rotateZ(-Math.PI / 2);
  const wheels = Array.from({ length: 6 }, (_, i) => { const m = mesh(geo, [face, side, side], (i - 2.5) * 0.43 + (i > 2 ? 0.07 : -0.07), 0.95, 0.2); g.add(m); return m; });
  g.add(box(W, 0.74, 1.5, 0.12, body, 0, 0.37, 0), box(W, 0.6, 1.5, 0.12, body, 0, 1.59, 0), box(0.24, 1.7, 1.5, 0.1, body, -W / 2 + 0.12, 0.95, 0), box(0.24, 1.7, 1.5, 0.1, body, W / 2 - 0.12, 0.95, 0), box(W - 0.2, 1.3, 0.3, 0.05, dark, 0, 0.95, -0.55));
  // thirty pegs: one for each second a code lasts
  const on = std(0xffffff, { roughness: 0.4 }), off = std(0xb9450c, { roughness: 0.7 }), peg = new THREE.CylinderGeometry(0.034, 0.034, 0.08, 14).rotateX(Math.PI / 2), pegs = Array.from({ length: 30 }, (_, i) => { const m = mesh(peg, on, (i - 14.5) * 0.1, 0.36, 0.76); g.add(m); return m; });
  g.userData.set = (digits, left, spin = 0) => { wheels.forEach((m, i) => { m.rotation.x = -((+digits[i] + 0.5) / 10) * Math.PI * 2 + OFFSET + spin * (1 + 0.35 * rnd(i + 3)); }); pegs.forEach((p, i) => { p.material = i < left ? on : off; }); };
  return g;
}
const OFFSET = Math.PI / 2 + 1.4 * Math.PI + 0.17;

function scissors() {
  const g = new THREE.Group(), steel = metal(0xc6cfda), grip = std(0x1f8f84, { roughness: 0.5 }), sh = new THREE.Shape(); sh.moveTo(0, -0.1); sh.lineTo(-1.75, -0.0); sh.lineTo(-1.7, 0.05); sh.lineTo(0, 0.14); sh.closePath();
  const half = (s) => { const h = new THREE.Group(), b = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), steel, 0, 0, s * 0.03 - 0.025); b.scale.y = s; const arm = box(0.9, 0.14, 0.08, 0.04, grip, 0.42, -s * 0.1, s * 0.03); arm.rotation.z = -s * 0.2; const ring = mesh(new THREE.TorusGeometry(0.34, 0.085, 16, 40), grip, 1.1, -s * 0.34, s * 0.03); h.add(b, arm, ring); g.add(h); return h; };
  const a = half(1), b = half(-1); g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 20).rotateX(Math.PI / 2), metal(0xe0b050), 0, 0, 0)); g.userData.open = (k) => { a.rotation.z = -k; b.rotation.z = k; }; return g;
}
const tube = (pts, mat) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 60, 0.045, 10), mat);

/* ---------- toy 2: a toy screen made of red, green and blue beads ---------- */
const PX = 44, PY = 54;
function beadScreen(many) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = PX; c.height = PY; const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#3fb0ff'; x.fillRect(0, 0, PX, PY); x.fillStyle = '#1f6fe0'; x.fillRect(0, 41, PX, 13);
  const el = (a, b, r, s, col, rot = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(a, b, r, s, rot, 0, 7); x.fill(); };
  el(23, 34, 16, 10.5, '#ffe000'); el(36, 27, 5, 7, '#ffe000', 0.5); el(15, 18, 9.5, 9.5, '#ffe000'); el(27, 34, 7.5, 4.5, '#e8b800', -0.15); el(4.5, 20, 4.5, 2.4, '#ff6a00'); el(12.5, 15.5, 1.7, 1.9, '#05070c');
  const d = x.getImageData(0, 0, PX, PY).data, s = 0.066, mat = std(0xffffff, { roughness: 0.22, bump: 0.05 }); const glowU = { value: 1 };
  mat.onBeforeCompile = (sh) => { sh.uniforms.uGlow = glowU; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uGlow;\nvoid main() {').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * vColor.rgb * uGlow;'); }; mat.customProgramCacheKey = () => 'bead';
  const m = many(new THREE.CapsuleGeometry(s * 0.145, s * 0.56, 4, 10), mat, PX * PY * 3, g), col = new THREE.Color(), base = [[1, 0.004, 0.004], [0.004, 0.8, 0.02], [0.0, 0.14, 1]];
  for (let j = 0, n = 0; j < PY; j++) for (let i = 0; i < PX; i++) for (let k = 0; k < 3; k++, n++) { const v = (d[(j * PX + i) * 4 + k] / 255) ** 1.6, q = 0.05 + 0.95 * v; m.place(n, [(i - PX / 2 + (k + 0.5) / 3) * s, (PY / 2 - j - 0.5) * s, 0.05], [0, 0, 0]); m.setColorAt(n, col.setRGB(...base[k].map((b) => b * q))); } m.done(); m.castShadow = false;
  const W = PX * s, H = PY * s, shell = std(0xfbf4e6, { roughness: 0.5, bump: 0.5 }); g.add(box(W, H, 0.1, 0.02, std(0x0a0f1c, { roughness: 0.6 }), 0, 0, -0.04));
  for (const e of [-1, 1]) g.add(box(0.3, H + 0.56, 0.42, 0.1, shell, e * (W / 2 + 0.14), 0, 0), box(W + 0.56, 0.3, 0.42, 0.1, shell, 0, e * (H / 2 + 0.14), 0));
  g.add(box(1.7, 0.5, 1.2, 0.12, woodMaterial(), 0, -H / 2 - 0.45, 0)); g.userData = { glow: glowU, H }; return g;
}

/* ---------- toy 3: a tower of cards, halved again and again ---------- */
const CARDS = 96;
function tower(many) {
  const g = new THREE.Group(), card = many(new THREE.BoxGeometry(1.9, 0.029, 1.25), std(0xffffff, { roughness: 0.75, bump: 0.5 }), CARDS, g), hit = box(2.12, 0.05, 1.33, 0.012, std(ACCENT, { roughness: 0.45 }), 0, 0, 0), tones = [0xfff1dc, 0x8fd0c6, 0xf4d79a, 0xa9c6ee, 0xf3f5f7].map((c) => new THREE.Color(c)); g.add(hit);
  for (let i = 0; i < CARDS; i++) card.setColorAt(i, tones[Math.floor(rnd(i + 2) * 5)]);
  // lift 0..1 carries the top half away. count = how many cards to show. target = which one is the wanted card.
  g.userData.set = (count, target, lift = 0) => { for (let i = 0; i < CARDS; i++) { const top = i >= count / 2 && lift > 0, y = 0.02 + i * 0.033, j = (rnd(i + 40) - 0.5) * 0.05; card.place(i, [j + (top ? -lift * 2.1 : 0), y + (top ? lift * 0.75 + (i - count / 2) * 0.02 * lift : 0), (rnd(i + 70) - 0.5) * 0.04], [0, 0, top ? lift * 0.3 + (rnd(i) - 0.5) * 0.12 * lift : 0], i < count && i !== target ? 1 : 0); } card.done(); hit.position.set(0.02, 0.02 + target * 0.033, 0); };
  return g;
}

export async function world(canvas) {
  await ready(); const w = createStudio(canvas), { scene, many } = w;
  const t1 = new THREE.Group(), a = numberBox(), b = numberBox(), cut = scissors(), cord = std(0xffffff, { roughness: 0.9, bump: 1.5, tile: 0.3 }), stand = box(3.9, 2.9, 1.9, 0.1, woodMaterial(), 0, 1.45, -1.3);
  a.position.set(0, 2.9, -1.3); b.position.set(0, 0, 1.7); t1.add(stand, a, b, cut);
  const whole = tube([[0, 3.05, -0.5], [0, 2.75, 0.1], [0, 2.3, 0.8], [0, 1.95, 1.5], [0, 1.88, 1.7]], cord), cutA = tube([[0, 3.05, -0.5], [0, 2.9, -0.28], [0.05, 2.6, -0.2], [-0.03, 2.3, -0.22]], cord), cutB = tube([[0, 1.88, 1.7], [0.1, 1.98, 1.85], [0.45, 1.94, 2.1], [0.75, 1.93, 2.0]], cord); t1.add(whole, cutA, cutB);
  const t2 = beadScreen(many), t3 = new THREE.Group(), tw = tower(many), blade = new THREE.Group(); blade.add(box(3.0, 0.045, 1.7, 0.01, metal(0xc6cfda), 0, 0, 0), box(1.0, 0.28, 0.34, 0.12, woodMaterial(), 1.9, 0, 0)); t3.add(tw, blade, box(3.2, 0.3, 2.2, 0.08, woodMaterial(), 0, -0.15, 0)); t2.position.set(0, 2.5, 0); t3.position.y = 0.3;
  scene.add(t1, t2, t3); Object.assign(w, { t1, t2, t3, a, b, cut, whole, cutA, cutB, tw, blade, only(t) { for (const k of [t1, t2, t3]) k.visible = k === t; } }); return w;
}

// one calm line of words, in the same place as every caption
const say = ({ ctx }, lines, light = false, y = 1325, size = 84) => { ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '-2px'; ctx.font = FONT(size); ctx.fillStyle = light ? '#fff' : INK; ctx.shadowColor = light ? '#05070c' : 'rgba(255,255,255,.95)'; ctx.shadowBlur = light ? 60 : 30; lines.forEach((l, i) => { for (let k = 0; k < (light ? 5 : 2); k++) ctx.fillText(l, 540, y + i * size * 1.08); }); ctx.restore(); };
const count = ({ ctx }, big, small) => { ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = 26; ctx.fillStyle = '#f2681c'; ctx.font = FONT(150); ctx.letterSpacing = '-4px'; ctx.fillText(big, 540, 330); ctx.fillStyle = INK; ctx.font = FONT(52, 700); ctx.letterSpacing = '0px'; ctx.fillText(small, 540, 440); ctx.restore(); };

// The two codes are neighbouring test values published in RFC 6238 (times 1111111109 and 1111111111), last six digits.
const A = '081804', B = '050471';
const dials = (digits, left, { spin = 0, snip = null, tied = true, cam = [[3.2, 6.0, 15.4], [0.15, 0.55, 0]] } = {}) => ({ world: w, t }) => { w.only(w.t1); const s = spin ? spin + t * 24 : 0; w.a.userData.set(digits, left, s); w.b.userData.set(digits, left, s); w.whole.visible = tied; w.cutA.visible = w.cutB.visible = !tied; w.cut.visible = snip !== null; if (snip !== null) { w.cut.position.set(0.95, 2.52, 0.55); w.cut.rotation.set(-0.7, 0, 0.0); w.cut.userData.open(snip); } w.view(...cam, { t, fov: 40 }); };
const beads = (z, glow, x = 0.35, y = 2.9) => ({ world: w, t }) => { w.only(w.t2); w.t2.userData.glow.value = glow; w.view([x + z * 0.05, y + z * 0.05, z], [x, y, 0], { t, fov: 40 }); };
const cards = (n, target, lift, slide) => ({ world: w, t }) => { w.only(w.t3); w.tw.userData.set(n, target, lift); w.blade.visible = slide !== null; if (slide !== null) w.blade.position.set(lerp(3.6, 0.2, slide), 0.02 + (n / 2 - 0.5) * 0.033, 0.1); w.view([3.1, 5.4, 13.6], [0, 1.15, 0], { t, fov: 38 }); };

export const shots = () => [
  { frame: dials(A, 4), overlay: (c) => say(c, ['Same login code.']) },
  { frame: dials(A, 1, { snip: 0.24 }), overlay: (c) => say(c, ['Cut the wire.']) },
  { frame: dials(A, 0, { spin: 2, tied: false }) },
  { frame: dials(B, 30, { tied: false }), overlay: (c) => say(c, ['They never talk', 'to each other.']) },
  { frame: beads(13.5, 6.5, 0, 1.15), overlay: (c) => say(c, ['A yellow duck.']) },
  { frame: beads(3.2, 2.6, -0.45, 2.95) },
  { frame: beads(0.95, 0.55, -0.3, 2.9), overlay: (c) => say(c, ['There is no yellow.'], true) },
  { frame: beads(13.5, 6.5, 0, 1.15), overlay: (c) => say(c, ['Your eyes made it.']) },
  { frame: cards(96, 30, 0, 0.0), overlay: (c) => { count(c, '1,048,576', 'names. Find the orange one.'); } },
  { frame: cards(96, 30, 0.55, 1), overlay: (c) => { count(c, '524,288', 'left after 1 cut'); } },
  { frame: cards(48, 9, 0.6, 1), overlay: (c) => { count(c, '1,024', 'left after 10 cuts'); } },
  { frame: cards(1, 0, 0, null), overlay: (c) => { count(c, '1', 'left after 20 cuts'); } },
].map((s, i) => ({ ...s, start: i, fadeIn: 0.001, fadeOut: 0.001 }));
