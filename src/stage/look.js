// The page's approved look, shared by every new reel: colours, rooms, caption style, counter and the crew.
import { font } from './stage.js';
import { THREE, std, mesh, woodMaterial } from './studio3d.js';

// Orange marks the one thing to look at. Deep orange is for caption words, where plain orange is too pale to read.
export const ACCENT = '#f2681c', WORD = '#c2410c', INKS = '#16233f', GREEN = '#16a06a', RED = '#d23a2c', TEAL = '#2f9486', CREAM = '#f3ead6';
// Backdrop of each format: createStudio(canvas, { backdrop: ROOMS.toy }). "versus" also needs a peach wall on the right half.
export const ROOMS = { lies: 0x9fd0ee, broke: 0x8fb4d6, worst: 0xf3cf7a, versus: 0x9fd0ee, versusRight: 0xf4b99a, toy: 0xa9d8c6 };
// Text stays inside this box. Instagram covers the rest.
export const CLEAR = { top: 270, bottom: 1250, left: 65, right: 1015 };
export const theme = { accent: WORD, glow: 'rgba(255,255,255,.95)', ink: INKS, halo: 'rgba(255,255,255,.95)', dip: '#eef4f7', captionY: 1150, captionSize: 96, band: '244,249,251' };

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
// the crew: wooden peg people. One wears orange, the rest wear ink, teal or cream.
export function peg(color, { s = 1, lean = 0, arms = null } = {}) {
  const g = new THREE.Group(), skin = woodMaterial(0xffe2bd, 1.2), cloth = std(color, { roughness: 0.75, bump: 0.5, tile: 1 }), p = [[0, 0], [0.3, 0], [0.32, 0.05], [0.3, 0.3], [0.2, 0.72], [0.13, 0.84], [0, 0.86]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(p, 36), cloth), mesh(new THREE.SphereGeometry(0.235, 32, 24), skin, 0, 1.03, 0));
  if (arms) for (const q of [-1, 1]) { const a = mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 14), cloth, q * 0.25, 0.68, 0.06); a.rotation.set(arms[0], 0, q * arms[1]); a.position.y += arms[2] ?? 0; a.position.z += arms[3] ?? 0; g.add(a); }
  g.scale.setScalar(s); g.rotation.z = lean; return g;
}

function plate(c) { c.shadowColor = 'rgba(22,35,63,.20)'; c.shadowBlur = 30; c.shadowOffsetY = 8; rr(c, 150, 270, 780, 150, 48); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); c.shadowColor = 'transparent'; c.textBaseline = 'middle'; }
// White plate at y 270 to 420. gauge() adds a progress bar, k from 0 to 1.
export function counter(c, label, value, col = INKS) { c.save(); plate(c); c.textAlign = 'left'; c.fillStyle = '#4d5c75'; c.font = font(42, 700); c.fillText(label, 204, 348); c.textAlign = 'right'; c.fillStyle = col; c.font = font(86, 800); c.fillText(value, 878, 351); c.restore(); }
export function gauge(c, label, value, k) { counter(c, label, value, WORD); c.save(); rr(c, 204, 392, 672, 12, 6); c.fillStyle = '#d5dee8'; c.fill(); rr(c, 204, 392, 672 * k, 12, 6); c.fillStyle = ACCENT; c.fill(); c.restore(); }
export function badge(c, text, x, y) { c.save(); c.font = font(54, 800); const W = c.measureText(text).width + 70; rr(c, x - W / 2, y - 48, W, 96, 48); c.fillStyle = INKS; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 3); c.restore(); }
