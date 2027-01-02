// Silent Toy 1: two boxes show the same login code with nothing joining them. STORYBOARD PICTURES ONLY so far:
// each whole second is one shot. Look and text positions follow the page style (mint room, words at y 1150).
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
  const wheels = Array.from({ length: 6 }, (_, i) => { const m = mesh(geo, [face, side, side], (i - 2.5) * 0.43 + (i > 2 ? 0.07 : -0.07), 0.79, 0.17); g.add(m); return m; });
  g.add(box(W, 0.6, 1.4, 0.12, body, 0, 0.3, 0), box(W, 0.42, 1.4, 0.12, body, 0, 1.3, 0), box(0.24, 1.46, 1.4, 0.1, body, -W / 2 + 0.12, 0.77, 0), box(0.24, 1.46, 1.4, 0.1, body, W / 2 - 0.12, 0.77, 0), box(W - 0.2, 1.1, 0.3, 0.05, dark, 0, 0.77, -0.5));
  // thirty pegs: one for each second a code lasts
  const on = std(0xffffff, { roughness: 0.4 }), off = std(0xb9450c, { roughness: 0.7 }), peg = new THREE.CylinderGeometry(0.034, 0.034, 0.08, 14).rotateX(Math.PI / 2), pegs = Array.from({ length: 30 }, (_, i) => { const m = mesh(peg, on, (i - 14.5) * 0.1, 0.25, 0.71); g.add(m); return m; });
  g.userData.set = (digits, left, spin = 0) => { wheels.forEach((m, i) => { m.rotation.x = -((+digits[i] + 0.5) / 10) * Math.PI * 2 + OFFSET + spin * (1 + 0.35 * rnd(i + 3)); }); pegs.forEach((p, i) => { p.material = i < left ? on : off; }); };
  return g;
}
const OFFSET = Math.PI / 2 + 1.4 * Math.PI + 0.1;

function scissors() {
  const g = new THREE.Group(), steel = metal(0xc6cfda), grip = std(0x1f8f84, { roughness: 0.5 }), sh = new THREE.Shape(); sh.moveTo(0, -0.1); sh.lineTo(-1.75, -0.0); sh.lineTo(-1.7, 0.05); sh.lineTo(0, 0.14); sh.closePath();
  const half = (s) => { const h = new THREE.Group(), b = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), steel, 0, 0, s * 0.03 - 0.025); b.scale.y = s; const arm = box(0.9, 0.14, 0.08, 0.04, grip, 0.42, -s * 0.1, s * 0.03); arm.rotation.z = -s * 0.2; const ring = mesh(new THREE.TorusGeometry(0.34, 0.085, 16, 40), grip, 1.1, -s * 0.34, s * 0.03); h.add(b, arm, ring); g.add(h); return h; };
  const a = half(1), b = half(-1); g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 20).rotateX(Math.PI / 2), metal(0xe0b050), 0, 0, 0)); g.userData.open = (k) => { a.rotation.z = -k; b.rotation.z = k; }; return g;
}
const tube = (pts, mat) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 60, 0.045, 10), mat);

export async function world(canvas) {
  await ready(); const w = createStudio(canvas, { backdrop: 0xa9d8c6 }), { scene } = w, toy = new THREE.Group(); scene.add(toy); w.back.position.y = -0.45;
  toy.add(box(15, 0.45, 7.5, 0.08, woodMaterial(), 0, -0.225, -0.6));
  const a = numberBox(), b = numberBox(), cut = scissors(), cord = std(0xf3ead6, { roughness: 0.9, bump: 1.5, tile: 0.3 }), step = box(3.9, 1.75, 1.8, 0.1, std(0x2f9486, { roughness: 0.6, bump: 0.6 }), 0, 0.875, -1.5);
  a.position.set(0, 1.75, -1.4); b.position.set(0, 0, 1.2); toy.add(step, a, b, cut);
  const whole = tube([[0, 1.95, -0.66], [0, 1.78, -0.3], [0, 1.62, 0.3], [0, 1.47, 0.95], [0, 1.42, 1.1]], cord), up = tube([[0, 1.95, -0.66], [0, 1.85, -0.5], [0.06, 1.6, -0.46], [-0.04, 1.3, -0.48]], cord), down = tube([[0, 1.42, 1.1], [0.1, 1.58, 1.15], [0.42, 1.57, 1.3], [0.8, 1.56, 1.2]], cord); toy.add(whole, up, down);
  // digits and pegs are always the same on both boxes: that is the whole idea
  w.pose = ({ digits, left, spin = 0, tied = true, snip = null }, t) => { const s = spin ? spin + t * 24 : 0; for (const q of [a, b]) q.userData.set(digits, left, s); whole.visible = tied; up.visible = down.visible = !tied; cut.visible = snip !== null; if (snip !== null) { cut.position.set(0.95, 1.95, 0.35); cut.rotation.set(-0.95, 0, 0); cut.scale.setScalar(0.8); cut.userData.open(snip); } w.view([1.6, 6.6, 15.8], [0.02, -0.35, 0], { t, fov: 36 }); };
  return w;
}

// Words: 96 px, centred on y 1150, over a soft light band, as in the page style.
const say = ({ ctx }, lines) => { const size = 96, lh = 100, half = 64 + (lines.length * lh) / 2, g = ctx.createLinearGradient(0, 1150 - half, 0, 1150 + half); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, 'rgba(255,252,245,.8)'); g.addColorStop(0.7, 'rgba(255,252,245,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 1150 - half, 1080, half * 2); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '-2px'; ctx.font = FONT(size); lines.forEach((l, i) => { const parts = l.split('*'), w = ctx.measureText(parts.join('')).width; let x = 540 - w / 2; parts.forEach((p, k) => { ctx.fillStyle = k % 2 ? '#c2410c' : INK; ctx.fillText(p, x, 1150 + (i - (lines.length - 1) / 2) * lh); x += ctx.measureText(p).width; }); }); ctx.restore(); };

// The two codes are neighbouring test values published in RFC 6238 (times 1111111109 and 1111111111), last six digits.
const A = '081804', B = '050471', shot = (state, words) => ({ frame: ({ world: w, t }) => w.pose(state, t), overlay: words && ((c) => say(c, words)) });
export const shots = () => [
  shot({ digits: A, left: 12 }, ['Same *login code.*']),
  shot({ digits: A, left: 2, snip: 0.24 }, ['Cut the *wire.*']),
  shot({ digits: A, left: 0, spin: 2, tied: false }),
  shot({ digits: B, left: 30, tied: false }, ['They *never talk*', 'to each other.']),
  shot({ digits: B, left: 0, spin: 5 }),
].map((s, i) => ({ ...s, start: i, fadeIn: 0.001, fadeOut: 0.001 }));
