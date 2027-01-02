// Shared toy town for any reel: cars, buildings, a street map, arrow signs and a cinema.
// The cab reel keeps its own copy, because its city is tied to a hexagon grid.
import { clamp } from './stage.js';
import { THREE, std, surface, fbm, mesh, box, panel, glow, metal, woodMaterial, INK, FONT, RoundedBoxGeometry } from './studio3d.js';

export const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const TONES = [0xfff1dc, 0xf3a77c, 0x6fc4b6, 0xf4d79a, 0x9fb4e6, 0xf3f5f7];
export const PAINTS = [0xffffff, 0xf7d254, 0x52b6a8, 0xdfe5ec, 0x6f93d6].map((c) => new THREE.Color(c));

// n toy cars. put(i, x, z, turn, scale, colour, y): turn 0 drives towards +x, -PI/2 towards the viewer.
export function makeCars(w, n, parent) {
  const paint = std(0xffffff, { roughness: 0.35, bump: 0.08 }), shell = w.many(new RoundedBoxGeometry(0.4, 0.1, 0.19, 3, 0.04), paint, n, parent), cab = w.many(new RoundedBoxGeometry(0.22, 0.09, 0.165, 3, 0.035), std(0x2a3a55, { roughness: 0.2, bump: 0.03 }), n, parent), lid = w.many(new RoundedBoxGeometry(0.17, 0.02, 0.15, 2, 0.01), paint, n, parent), wheel = w.many(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 14).rotateX(Math.PI / 2), std(0x1c2433, { roughness: 0.8 }), n * 4, parent);
  return {
    put(i, x, z, turn, s = 1, col = PAINTS[i % PAINTS.length], y = 0) { const c = Math.cos(turn), d = -Math.sin(turn), e = [0, turn, 0]; shell.place(i, [x, y + 0.09 * s, z], e, s); cab.place(i, [x - 0.02 * c * s, y + 0.165 * s, z - 0.02 * d * s], e, s); lid.place(i, [x - 0.02 * c * s, y + 0.212 * s, z - 0.02 * d * s], e, s); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b], k) => { const lx = a * 0.12 * s, lz = b * 0.09 * s; wheel.place(i * 4 + k, [x + lx * c - lz * d, y + 0.042 * s, z + lx * d + lz * c], e, s); }); shell.setColorAt(i, col); lid.setColorAt(i, col); },
    done() { [shell, cab, lid, wheel].forEach((m) => m.done()); },
  };
}

let parts; // walls with recessed windows, shared by every building
const kit = () => { if (parts) return parts; const maps = surface(128, 128, 5, (u, v) => { const inside = u > 0.24 && u < 0.76 && v > 0.22 && v < 0.78, n = fbm(u * 16, v * 16, 16, 3, 5); return { h: (inside ? 0 : 0.8) + n * 0.1, r: inside ? 0.25 : 0.8 + 0.2 * n, c: inside ? [0.36, 0.52, 0.66].map((c) => c * (0.9 + 0.2 * v)) : [0.94 + 0.08 * n, 0.94 + 0.08 * n, 0.93 + 0.08 * n] }; }); return (parts = { walls: TONES.map((c) => new THREE.MeshStandardMaterial({ ...maps, color: c, normalScale: new THREE.Vector2(0.8, 0.8) })), roofs: TONES.map((c) => std(new THREE.Color(c).multiplyScalar(0.9), { bump: 0.6, tile: 0.6 })), leaf: std(0x6fae5a, { bump: 2, tile: 1.2 }), bark: std(0x8a6a4c) }); };
export function building(floors, tone = 0, W = 0.5) { const k = kit(), h = floors * 0.17, geo = new THREE.BoxGeometry(W, h, W), uv = geo.attributes.uv, g = new THREE.Group(); for (let m = 0; m < uv.count; m++) uv.setXY(m, uv.getX(m) * Math.round(W / 0.12), uv.getY(m) * floors); const wall = k.walls[tone], roof = k.roofs[tone], b = new THREE.Mesh(geo, [wall, wall, roof, roof, wall, wall]); b.castShadow = b.receiveShadow = true; b.position.y = h / 2; g.add(b, box(W + 0.04, 0.04, W + 0.04, 0.01, roof, 0, h + 0.01, 0)); return g; }
export function tree(s = 0.2) { const k = kit(), g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(s * 0.15, s * 0.2, s * 1.2, 8), k.bark, 0, s * 0.6, 0), mesh(new THREE.IcosahedronGeometry(s, 3), k.leaf, 0, s * 1.8, 0)); return g; }

// A flat ground with a picture on it: draw(ctx, X, s) where X(v) turns world units into pixels and s is pixels per unit.
export function ground(W, D, px, draw, thick = 0.16) {
  const c = document.createElement('canvas'); c.width = W * px; c.height = D * px; const g = c.getContext('2d'); draw(g, (x) => (x + W / 2) * px, (z) => (z + D / 2) * px, px);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const x = (i / 4) % c.width, y = Math.floor(i / 4 / c.width), n = 0.95 + 0.05 * rnd((x >> 1) * 0.37 + (y >> 1) * 1.91) + 0.03 * Math.sin(x * 0.013) * Math.sin(y * 0.017); d[i] *= n; d[i + 1] *= n; d[i + 2] *= n; } g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = new THREE.Group(), face = mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), std(0xffffff, { map: t, bump: 0.35, tile: 10, roughness: 0.9 }), 0, 0.002, 0, false); o.add(box(W, thick, D, 0.03, std(0xd8cdb8, { bump: 0.6 }), 0, -thick / 2, 0), face); return o;
}

// An arrow sign on a post. dir 1 points right, -1 left. lines = [big, small].
export function arrowSign(lines, { color = 0xf2681c, w = 2, h = 0.8, post = 1.6, dir = 1, sizes = [0.42, 0.24], font = '#fff', plain = false } = {}) {
  const g = new THREE.Group(), board = new THREE.Group(), s = new THREE.Shape(), tip = h * 0.55, a = -w / 2, b = w / 2; s.moveTo(dir * a, -h / 2); s.lineTo(dir * (b - tip), -h / 2); s.lineTo(dir * b, 0); s.lineTo(dir * (b - tip), h / 2); s.lineTo(dir * a, h / 2); s.closePath();
  const wood = std(color, { roughness: 0.7, bump: 0.9, tile: 0.8 }), T = Math.min(0.12, h * 0.16); board.add(mesh(new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelSize: h * 0.03, bevelThickness: h * 0.03, bevelSegments: 2 }), wood, 0, 0, -T / 2));
  if (!plain) { const pw = w - tip * 1.25, p = panel(pw, h, Math.min(420, 900 / w), (c, W, H) => { c.fillStyle = font; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((t, i) => { let z = H * (sizes[i] ?? sizes[0]); c.font = FONT(z, 800); while (c.measureText(t).width > W * 0.94) c.font = FONT(--z, 800); c.fillText(t, W / 2, H * (lines.length === 1 ? 0.53 : i ? 0.76 : 0.36)); }); }, { clear: true, lit: 1 }); p.position.set(-dir * tip * 0.38, 0, T / 2 + h * 0.03 + 0.004); board.add(p); for (const x of [a + h * 0.11, b - tip * 1.05]) board.add(mesh(new THREE.SphereGeometry(h * 0.035, 12, 8), metal(0xe2b254), dir * x, h * 0.38, T / 2 + h * 0.03)); }
  board.position.y = post; g.add(mesh(new THREE.CylinderGeometry(h * 0.075, h * 0.085, post + h * 0.62, 16), woodMaterial(0xffffff, 0.8), 0, (post + h * 0.62) / 2, -T / 2 - h * 0.1), board); g.userData = { board }; return g;
}

// A small cinema, front towards the viewer. bulbs(k) sets how bright the marquee lamps are.
export function cinema(name, color = 0x2f9486) {
  const g = new THREE.Group(), cream = std(0xf3ead6, { bump: 0.7 }), body = std(color, { bump: 0.7 }), brass = metal(0xe2b254), dark = std(0x1a243c, { roughness: 0.25 }); g.add(box(3.0, 2.2, 1.6, 0.06, body, 0, 1.1, 0), box(3.2, 0.18, 1.8, 0.04, cream, 0, 2.26, 0), box(1.3, 0.55, 1.2, 0.06, body, 0, 2.55, 0), box(1.4, 0.1, 1.3, 0.03, cream, 0, 2.86, 0)); for (const x of [-1.38, -0.62, 0.62, 1.38]) g.add(box(0.16, 1.15, 0.16, 0.03, cream, x, 0.57, 0.86)); for (const x of [-0.27, 0.27]) g.add(box(0.48, 0.95, 0.06, 0.02, dark, x, 0.49, 0.82), box(0.03, 0.3, 0.05, 0.01, brass, x - Math.sign(x) * 0.17, 0.5, 0.87)); for (const x of [-1, 1]) g.add(box(0.5, 0.72, 0.05, 0.02, std(0xf4d79a, { bump: 0.4 }), x, 0.62, 0.82));
  g.add(box(2.7, 0.72, 0.5, 0.05, std(INK, { roughness: 0.5 }), 0, 1.55, 0.98)); const p = panel(2.4, 0.5, 300, (c, W, H) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(118, 800); c.fillText(name, W / 2, H * 0.55); }, { clear: true, lit: 1.1 }); p.position.set(0, 1.55, 1.235); g.add(p);
  const lamp = glow(0xffd28a, 1.5); for (let i = 0; i < 17; i++) for (const y of [1.24, 1.86]) g.add(mesh(new THREE.SphereGeometry(0.035, 12, 8), lamp, -1.28 + i * 0.16, y, 1.22, false)); g.userData = { bulbs(k) { lamp.color.set(0xffd28a).multiplyScalar(k); } }; return g;
}
export const fract = (x) => x - Math.floor(x);
export { clamp };
