// Silent Toy 1: two boxes show the same login code, the only wire between them is cut, and they still match.
// One held shot, ten seconds, seamless. All timing is in motion.js, which the sound uses too.
import { THREE, std, mesh, box, metal, woodMaterial, createStudio, ready, FONT } from '../../src/stage/studio3d.js';
import { ACCENT as ORANGE, INKS as INK, ROOMS, theme } from '../../src/stage/look.js';
import { wheel, pegs, scissors as snip, slack, thump } from './motion.js';
export { theme };

const ACCENT = new THREE.Color(ORANGE).getHex();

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
  // value(i) = where wheel i stands, in digits. left = pegs still lit.
  g.userData.set = (value, left) => { wheels.forEach((m, i) => { m.rotation.x = -((value(i) + 0.5) / 10) * Math.PI * 2 + OFFSET; }); pegs.forEach((p, i) => { p.material = i < left ? on : off; }); };
  return g;
}
const OFFSET = Math.PI / 2 + 1.4 * Math.PI + 0.1;

function scissors() {
  const g = new THREE.Group(), steel = metal(0xc6cfda), grip = std(0x1f8f84, { roughness: 0.5 }), sh = new THREE.Shape(); sh.moveTo(0, -0.1); sh.lineTo(-1.75, -0.0); sh.lineTo(-1.7, 0.05); sh.lineTo(0, 0.14); sh.closePath();
  const half = (s) => { const h = new THREE.Group(), b = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), steel, 0, 0, s * 0.03 - 0.025); b.scale.y = s; const arm = box(0.9, 0.14, 0.08, 0.04, grip, 0.42, -s * 0.1, s * 0.03); arm.rotation.z = -s * 0.2; const ring = mesh(new THREE.TorusGeometry(0.34, 0.085, 16, 40), grip, 1.1, -s * 0.34, s * 0.03); h.add(b, arm, ring); g.add(h); return h; };
  const a = half(1), b = half(-1); g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 20).rotateX(Math.PI / 2), metal(0xe0b050), 0, 0, 0)); g.userData.open = (k) => { a.rotation.z = -k; b.rotation.z = k; }; return g;
}
// half of the wire: k = 0 reaches the middle, k = 1 hangs loose
function wire(taut, loose, mat) {
  const g = new THREE.Group(), m = mesh(new THREE.BufferGeometry(), mat), tip = mesh(new THREE.SphereGeometry(0.045, 12, 8), mat); g.add(m, tip);
  g.userData.set = (k) => { const pts = taut.map((p, i) => new THREE.Vector3(...p).lerp(new THREE.Vector3(...loose[i]), k)); m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.045, 10); tip.position.copy(pts.at(-1)); }; return g;
}

export async function world(canvas) {
  await ready(); const w = createStudio(canvas, { backdrop: ROOMS.toy }), { scene } = w, toy = new THREE.Group(); scene.add(toy); w.back.position.y = -0.45;
  toy.add(box(15, 0.45, 7.5, 0.08, woodMaterial(), 0, -0.225, -0.6));
  const a = numberBox(), b = numberBox(), cut = scissors(), cord = std(0xf3ead6, { roughness: 0.9, bump: 1.5, tile: 0.3 }), step = box(3.9, 1.75, 1.8, 0.1, std(0x2f9486, { roughness: 0.6, bump: 0.6 }), 0, 0.875, -1.5);
  a.position.set(0, 1.75, -1.4); b.position.set(0, 0, 1.2); toy.add(step, a, b, cut);
  const up = wire([[0, 1.95, -0.66], [0, 1.82, -0.38], [0, 1.72, -0.08], [0, 1.64, 0.22]], [[0, 1.95, -0.66], [0, 1.85, -0.5], [0.06, 1.6, -0.46], [-0.04, 1.3, -0.48]], cord), down = wire([[0, 1.42, 1.1], [0, 1.48, 0.9], [0, 1.56, 0.56], [0, 1.64, 0.22]], [[0, 1.42, 1.1], [0.1, 1.58, 1.15], [0.42, 1.57, 1.3], [0.8, 1.56, 1.2]], cord); toy.add(up, down);
  // both boxes always get the same values: that is the whole idea
  w.pose = (t) => {
    for (const q of [a, b]) { q.userData.set((i) => wheel(i, t), pegs(t)); q.scale.y = 1 + thump(t); }
    up.userData.set(slack(t)); down.userData.set(slack(t));
    const s = snip(t); cut.visible = s.x < 7; cut.position.set(s.x, 1.95, 0.35); cut.rotation.set(-0.95, 0, 0); cut.scale.setScalar(0.8); cut.userData.open(s.open);
    w.view([1.6, 6.6, 15.8], [0.02, -0.35, 0], { fov: 36 });
  };
  return w;
}

export const shots = () => [{ start: 0, blur: 2, frame: ({ world: w, t }) => w.pose(t) }];
