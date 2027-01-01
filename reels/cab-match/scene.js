import { ease, lerp, clamp, font } from '../../src/stage/stage.js';
import { THREE, std, surface, fbm, mesh, box, glow, panel, createStudio, ready, makePhone, INK, FONT, RoundedBoxGeometry } from '../../src/stage/studio3d.js';

export const ACCENT = '#f2681c';
const A3 = new THREE.Color(ACCENT).getHex(), INKS = '#16233f', GREEN = '#16a06a';
export const theme = { accent: ACCENT, glow: 'rgba(255,255,255,.95)', ink: INKS, halo: 'rgba(255,255,255,.95)', dip: '#eef4f7' };

const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const out = (x) => 1 - (1 - clamp(x)) ** 3, back = (x) => { const k = clamp(x) - 1; return 1 + 2.4 * k ** 3 + 1.4 * k * k; };

/* ---------- the toy city: streets every P, a river between two streets, one bridge ---------- */
const P = 1.7, ROW0 = -0.25, RIVER = -1.1, RW = 0.5, BRIDGE = 3.4, R = 1.5, RINGS = 4, SIZE = 27, TH = 0.5;
const river = (x) => RIVER + 0.09 * Math.sin(x * 0.9), YOU = [0.45, 0.14];
const hexes = []; for (let q = -RINGS; q <= RINGS; q++) for (let r = -RINGS; r <= RINGS; r++) if (Math.abs(q + r) <= RINGS) hexes.push({ q, r, x: Math.sqrt(3) * R * (q + r / 2), z: 1.5 * R * r, d: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) });
const inHex = (x, z, rad = R) => { const a = Math.abs(x), b = Math.abs(z), s = Math.sqrt(3) / 2; return a <= rad * s && a * 0.5 + b * s <= rad * s; };
const hexAt = (x, z) => hexes.find((h) => inHex(x - h.x, z - h.z, R * 1.001));
// The six cars near you. min = made-up minutes by road.
const NEAR = [{ x: 0.55, z: ROW0 - P, min: 15, first: true }, { x: -2.0, z: ROW0 - P, min: 18 }, { x: -2.6, z: ROW0 + P, min: 4, win: true }, { x: 2.85, z: ROW0, min: 7 }, { x: 2.5, z: ROW0 + P, min: 6 }, { x: 1.7, z: 2.75, min: 8, v: true }];

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function drawMap(px) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), s = px / SIZE, X = (v) => (v + SIZE / 2) * s;
  g.fillStyle = '#e9e1d0'; g.fillRect(0, 0, px, px);
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (rnd(i * 31 + j * 7) > 0.74) { g.fillStyle = '#9fca86'; rr(g, X(i * P + 0.28), X(ROW0 + j * P + 0.28), (P - 0.56) * s, (P - 0.56) * s, 0.12 * s); g.fill(); }
  for (const [w, col] of [[0.66, '#d9d2c4'], [0.52, '#8c97a8']]) { g.fillStyle = col; for (let i = -8; i <= 8; i++) { g.fillRect(X(i * P - w / 2), 0, w * s, px); g.fillRect(0, X(ROW0 + i * P - w / 2), px, w * s); } }
  g.fillStyle = '#f4f6f8'; for (let i = -8; i <= 8; i++) for (let k = 0; k < SIZE / 0.3; k++) { const a = -SIZE / 2 + k * 0.3; if (Math.abs((((a - ROW0) % P) + P) % P - P / 2) < 0.52) g.fillRect(X(i * P - 0.012), X(a), 0.024 * s, 0.15 * s); if (Math.abs(((a % P) + P) % P - P / 2) < 0.52) g.fillRect(X(a), X(ROW0 + i * P - 0.012), 0.15 * s, 0.024 * s); }
  const band = (w, col) => { g.strokeStyle = col; g.lineWidth = w * s; g.beginPath(); for (let x = -14; x <= 14; x += 0.2) g.lineTo(X(x), X(river(x))); g.stroke(); }; band(RW * 2 + 0.14, '#f3ead6'); band(RW * 2, '#3aa3d6');
  // speckle, so that no large surface is flat
  const im = g.getImageData(0, 0, px, px), d = im.data; for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) { const i = (y * px + x) * 4, n = 0.94 + 0.09 * SPECK[((y >> 1) & 255) * 256 + ((x >> 1) & 255)]; d[i] *= n; d[i + 1] *= n; d[i + 2] *= n; } g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const SPECK = new Float32Array(65536); for (let i = 0; i < 65536; i++) SPECK[i] = fbm((i & 255) / 256 * 24, (i >> 8) / 256 * 24, 24, 4, 31);

export async function world(canvas) {
  await ready(); const w = createStudio(canvas), { scene, many } = w; Object.assign(w.sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13 }); w.sun.shadow.camera.updateProjectionMatrix(); w.sun.shadow.mapSize.set(4096, 4096);
  const city = new THREE.Group(); scene.add(city); w.city = city;

  // ---- ground: 61 hexagon blocks that fit together as one map
  const top = std(0xffffff, { map: drawMap(4096), bump: 0.35, tile: 10, roughness: 0.9 }), side = std(0x2f9486, { bump: 0.5, tile: 0.8, roughness: 0.7 });
  const hot = std(A3, { roughness: 0.5, bump: 0.3, tile: 0.8 });
  const hexShape = (rad) => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; i ? s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); } s.closePath(); return s; };
  const bodyG = new THREE.ExtrudeGeometry(hexShape(R), { depth: TH, bevelEnabled: false }).rotateX(Math.PI / 2), topG = new THREE.ShapeGeometry(hexShape(R)).rotateX(-Math.PI / 2);
  const rimS = hexShape(R * 1.0); rimS.holes.push(hexShape(R * 0.91)); const rimG = new THREE.ExtrudeGeometry(rimS, { depth: 0.07, bevelEnabled: false }).rotateX(-Math.PI / 2);
  w.tiles = hexes.map((h) => {
    const g = new THREE.Group(); g.position.set(h.x, 0, h.z); city.add(g); const tg = topG.clone(), p = tg.attributes.position, uv = tg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + h.x) / SIZE + 0.5, 0.5 - (p.getZ(i) + h.z) / SIZE);
    const body = mesh(bodyG, side, 0, -0.004, 0), rim = mesh(rimG, hot, 0, 0.0, 0); g.add(body, mesh(tg, top, 0, 0, 0, false), rim); rim.visible = false; return { ...h, g, body, rim };
  });
  w.rise = (x, z) => { const h = hexAt(x, z); return h ? w.tiles[hexes.indexOf(h)].g.position.y : 0; };

  // ---- buildings with real recessed windows; each stands wholly on one tile, so it can lift with it
  const win = (shade) => surface(128, 128, 5, (u, v) => { const inside = u > 0.24 && u < 0.76 && v > 0.22 && v < 0.78, n = fbm(u * 16, v * 16, 16, 3, 5); return { h: (inside ? 0 : 0.8) + n * 0.1, r: inside ? 0.25 : 0.8 + 0.2 * n, c: inside ? shade.map((c) => c * (0.9 + 0.2 * v)) : [0.94 + 0.08 * n, 0.94 + 0.08 * n, 0.93 + 0.08 * n] }; });
  const maps = win([0.36, 0.52, 0.66]), tones = [0xfff1dc, 0xf3a77c, 0x6fc4b6, 0xf4d79a, 0x9fb4e6, 0xf3f5f7], walls = tones.map((c) => new THREE.MeshStandardMaterial({ ...maps, color: c, normalScale: new THREE.Vector2(0.8, 0.8) })), roofs = tones.map((c) => std(new THREE.Color(c).multiplyScalar(0.9), { bump: 0.6, tile: 0.6 })), leaf = std(0x6fae5a, { bump: 2, tile: 1.2 }), bark = std(0x8a6a4c), vent = std(0xdfe5ea);
  const fits = (h, x, z, a) => [[-a, -a], [a, -a], [-a, a], [a, a]].every(([i, j]) => inHex(x + i - h.x, z + j - h.z, R * 0.97)); let n = 0;
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { if (ROW0 + j * P + P / 2 > RIVER - 0.5 && ROW0 + j * P + P / 2 < RIVER + 0.5) continue; const park = rnd(i * 31 + j * 7) > 0.74;
    for (const [a, b] of [[0.58, 0.58], [1.12, 0.58], [0.58, 1.12], [1.12, 1.12]]) { n++; const x = i * P + a, z = ROW0 + j * P + b, k = w.tiles.find((t) => fits(t, x, z, 0.22)); if (!k) continue; if (Math.hypot(x - YOU[0], z - YOU[1]) < 0.55) continue;
      if (park || rnd(n) > 0.86) { const t = new THREE.Group(), s = 0.16 + rnd(n + 3) * 0.08; t.add(mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.2, 8), bark, 0, 0.1, 0), mesh(new THREE.IcosahedronGeometry(s, 3), leaf, 0, 0.2 + s * 0.8, 0)); t.position.set(x - k.x, 0, z - k.z); k.g.add(t); continue; }
      const near = clamp((6.5 - Math.hypot(x, z)) / 3), front = z > 1.2 && Math.abs(x) < 3.5 ? 0.55 : 1, fl = Math.max(2, Math.round((3 + rnd(n + 9) * 5 + (1 - near) * 3) * front)), hh = fl * 0.15, q = Math.floor(rnd(n + 5) * 6), W = 0.44, bg = new THREE.BoxGeometry(W, hh, W), uv = bg.attributes.uv; for (let m = 0; m < uv.count; m++) uv.setXY(m, uv.getX(m) * 4, uv.getY(m) * fl);
      const b2 = new THREE.Mesh(bg, [walls[q], walls[q], roofs[q], roofs[q], walls[q], walls[q]]); b2.castShadow = b2.receiveShadow = true; b2.position.set(x - k.x, hh / 2, z - k.z); k.g.add(b2, box(W + 0.03, 0.035, W + 0.03, 0.01, roofs[q], x - k.x, hh + 0.01, z - k.z)); if (rnd(n + 2) > 0.4) k.g.add(box(0.14, 0.1, 0.12, 0.015, vent, x - k.x + 0.06, hh + 0.07, z - k.z - 0.05));
    } }
  // bridge
  const br = new THREE.Group(), stone = std(0xf2ece0, { bump: 0.8 }); br.position.set(BRIDGE, 0, RIVER); br.add(box(0.62, 0.08, 1.35, 0.02, std(0x8c97a8), 0, 0.05, 0), box(0.06, 0.2, 1.35, 0.02, stone, -0.31, 0.12, 0), box(0.06, 0.2, 1.35, 0.02, stone, 0.31, 0.12, 0)); for (const s of [-1, 1]) for (const e of [-0.5, 0.5]) br.add(box(0.1, 0.5, 0.1, 0.02, hot, s * 0.31, 0.25, e)); city.add(br); w.bridge = br;

  // ---- cars
  const fleet = []; for (let i = 0; i < 230; i++) { const horiz = rnd(i + 400) < 0.62, lane = rnd(i + 90) < 0.5 ? 1 : -1, k = Math.floor(rnd(i * 3 + 1) * 13) - 6, a = rnd(i * 5 + 2) * 20 - 10; fleet.push({ horiz, lane, k, a, v: 0.35 + rnd(i + 7) * 0.35, c: rnd(i + 55) }); }
  const N = fleet.length + NEAR.length, paint = std(0xffffff, { roughness: 0.35, bump: 0.08 }), shell = many(new RoundedBoxGeometry(0.4, 0.1, 0.19, 3, 0.04), paint, N, city), cab = many(new RoundedBoxGeometry(0.22, 0.09, 0.165, 3, 0.035), std(0x2a3a55, { roughness: 0.2, bump: 0.03 }), N, city), lid = many(new RoundedBoxGeometry(0.17, 0.02, 0.15, 2, 0.01), paint, N, city), wheel = many(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 14).rotateX(Math.PI / 2), std(0x1c2433, { roughness: 0.8 }), N * 4, city);
  const cols = [0xffffff, 0xf7d254, 0x52b6a8, 0xdfe5ec, 0x6f93d6].map((c) => new THREE.Color(c)), orange = new THREE.Color(A3), grey = new THREE.Color(0xc7cfd9), red = new THREE.Color(0xd23a2c), tmp = new THREE.Color();
  const put = (i, x, z, turn, s, col) => { const y = w.rise(x, z) + (Math.abs(x - BRIDGE) < 0.3 && Math.abs(z - RIVER) < 0.66 ? 0.09 : 0), c = Math.cos(turn), d = -Math.sin(turn); shell.place(i, [x, y + 0.09 * s, z], [0, turn, 0], s); cab.place(i, [x - 0.02 * c * s, y + 0.165 * s, z - 0.02 * d * s], [0, turn, 0], s); lid.place(i, [x - 0.02 * c * s, y + 0.212 * s, z - 0.02 * d * s], [0, turn, 0], s); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b], k) => { const lx = a * 0.12 * s, lz = b * 0.09 * s; wheel.place(i * 4 + k, [x + lx * c - lz * d, y + 0.042 * s, z + lx * d + lz * c], [0, turn, 0], s); }); shell.setColorAt(i, col); lid.setColorAt(i, col); };
  // crowd 0..1 = how many of the far cars are still shown. hero(i) styles the six near ones.
  w.cars = (t, crowd, hero = () => ({})) => {
    fleet.forEach((f, i) => { let x, z, turn; if (f.horiz) { x = ((((f.a + f.lane * f.v * t) + 11) % 22) + 22) % 22 - 11; z = ROW0 + f.k * P + f.lane * 0.13; turn = f.lane > 0 ? 0 : Math.PI; } else { x = f.k * P - f.lane * 0.13; z = f.a * 0.9 + f.lane * 0.25 * Math.sin(t * 0.3 + i); turn = f.lane > 0 ? -Math.PI / 2 : Math.PI / 2; }
      const wet = Math.abs(z - RIVER) < 0.85, clash = crowd < 1 && hexAt(x, z)?.d < 2, h = hexAt(x, z), ok = h && inHex(x - h.x, z - h.z, R * (h.d === RINGS ? 0.86 : 1.01)) && !wet && !clash, q = clamp(crowd * 1.3 - f.c * 0.3); put(i, x, z, turn, ok ? 1.0 * q || 0.001 : 0.001, cols[i % cols.length]); });
    NEAR.forEach((c, j) => { const h = hero(j, c), turn = h.turn ?? (c.v ? Math.PI / 2 : c.x < YOU[0] ? 0 : Math.PI); put(fleet.length + j, h.x ?? c.x, (h.z ?? c.z) + (c.v || h.x !== undefined ? 0 : 0.13 * (c.x < YOU[0] ? 1 : -1)), turn, h.s ?? 1, tmp.copy(cols[(j * 2) % 5]).lerp(h.col === 'grey' ? grey : h.col === 'red' ? red : orange, h.hot ?? 0)); }); [shell, cab, lid, wheel].forEach((m) => m.done());
  };

  // ---- you: a map pin
  const pin = new THREE.Group(); const prof = []; for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + (i / 24) * Math.PI; prof.push(a < -0.45 ? new THREE.Vector2(0.27 * Math.cos(-0.45) * ((a + Math.PI / 2) / (Math.PI / 2 - 0.45)) ** 0.8, lerp(0, 0.52, (a + Math.PI / 2) / (Math.PI / 2 - 0.45))) : new THREE.Vector2(0.27 * Math.cos(a), 0.64 + 0.27 * Math.sin(a))); } pin.add(mesh(new THREE.LatheGeometry(prof, 40), std(A3, { roughness: 0.35, bump: 0.1 })), mesh(new THREE.SphereGeometry(0.13, 24, 18), std(0xffffff, { roughness: 0.4 }), 0, 0.66, 0.19)); city.add(pin); w.pin = pin;

  // ---- routes, drawn as raised ribbons along the street
  const way = (pts, color) => { const g = new THREE.Group(), m = std(color, { roughness: 0.45, bump: 0.2, emissive: color, emissiveIntensity: 0.25 }), segs = []; let L = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = box(1, 0.05, 0.11, 0.02, m, 0, 0, 0); g.add(q); segs.push({ a, b, l, s: L, q }); L += l; } city.add(g);
    g.userData.grow = (k) => { const at = k * L; for (const e of segs) { const f = clamp((at - e.s) / e.l); e.q.visible = f > 0.01; if (!e.q.visible) continue; const x = lerp(e.a[0], e.b[0], f / 2), z = lerp(e.a[1], e.b[1], f / 2); e.q.scale.set(f * e.l + 0.11, 1, 1); e.q.rotation.y = -Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]); e.q.position.set(x, 0.035 + w.lift + (Math.abs(e.a[0] - BRIDGE) < 0.01 && e.a[0] === e.b[0] ? 0.08 : 0), z); } };
    g.userData.at = (k) => { const at = clamp(k) * L, e = segs.find((q) => at <= q.s + q.l + 1e-6) ?? segs.at(-1), f = (at - e.s) / e.l; return { x: lerp(e.a[0], e.b[0], f), z: lerp(e.a[1], e.b[1], f), turn: -Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]) }; }; return g; };
  w.lift = 0; w.long = way([[0.55, ROW0 - P], [BRIDGE, ROW0 - P], [BRIDGE, ROW0], [YOU[0], ROW0]], 0x5b6b84); w.short = way([[-2.6, ROW0 + P], [0, ROW0 + P], [0, ROW0], [YOU[0], ROW0]], A3);

  // ---- phone with a made-up app
  const screen = (c, W, H, s) => { rr(c, 0, 0, W, H, 44); c.clip(); c.fillStyle = '#e9f0f3'; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H * 0.36); c.rotate(-0.25); c.strokeStyle = '#fff'; c.lineWidth = 20; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 92, -600); c.lineTo(i * 92, 600); c.moveTo(-600, i * 92); c.lineTo(600, i * 92); c.stroke(); } c.restore(); for (let i = 0; i < 26; i++) { c.fillStyle = ['#16233f', '#52b6a8', '#e3b21f'][i % 3]; c.save(); c.translate(rnd(i) * W, rnd(i + 50) * H * 0.66); c.rotate(rnd(i + 9) > 0.5 ? -0.25 : 1.32); rr(c, -17, -9, 34, 18, 6); c.fill(); c.restore(); }
    c.fillStyle = ACCENT; c.beginPath(); c.arc(W / 2, H * 0.34, 26, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, H * 0.34, 10, 0, 7); c.fill(); c.fillStyle = '#fff'; rr(c, 0, H * 0.68, W, H * 0.4, 36); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INKS; c.font = FONT(34, 800); c.fillText('Your cab', W / 2, H * 0.745); const k = 1 - 0.07 * s.press; c.save(); c.translate(W / 2, H * 0.86); c.scale(k, k); rr(c, -W * 0.41, -50, W * 0.82, 100, 30); c.fillStyle = s.press ? '#cf4f0b' : ACCENT; c.fill(); c.fillStyle = '#fff'; c.font = FONT(54, 800); c.fillText('Book', 0, 4); c.restore(); };
  w.phone = makePhone(screen, { accent: A3 }); scene.add(w.phone);

  // ---- the globe: Uber's real H3 grid (842 cells, 12 of them pentagons), from cells.json
  const cells = await (await fetch('/reels/cab-match/cells.json')).json(), img = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = '/assets/earth-blue-marble.jpg'; }), ec = document.createElement('canvas'); ec.width = 2048; ec.height = 1024; const eg = ec.getContext('2d'); eg.drawImage(img, 0, 0, 2048, 1024); const im = eg.getImageData(0, 0, 2048, 1024), dd = im.data;
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 2048; x++) { const i = (y * 2048 + x) * 4, [r, g, b] = [dd[i], dd[i + 1], dd[i + 2]], sp = SPECK[(y & 255) * 256 + (x & 255)], lum = (r + g + b) / 3, land = clamp((Math.max(r, g) * 1.12 - b) / 14 + (lum > 150 ? 1 : 0)), dry = clamp((r - g + 6) / 40), ice = clamp((lum - 165) / 50), L = [lerp(lerp(118, 232, dry), 250, ice), lerp(lerp(178, 203, dry), 252, ice), lerp(lerp(98, 140, dry), 255, ice)], O = [54, 158, 214]; for (let k = 0; k < 3; k++) dd[i + k] = lerp(O[k], L[k], land) * (0.9 + 0.2 * sp); } eg.putImageData(im, 0, 0);
  const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace; et.wrapS = THREE.RepeatWrapping; et.anisotropy = 8;
  const GR = 2.7, sph = ([la, lo], r = 1) => { const a = la * Math.PI / 180, b = lo * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * Math.sin(b) * r, Math.sin(a) * r, Math.cos(a) * Math.cos(b) * r); };
  const skin = std(0xffffff, { map: et, roughness: 0.6, bump: 0.5, tile: 30 }), edge = std(0xeaf1f5, { bump: 0.4 }), globe = new THREE.Group(); scene.add(globe); w.globe = globe; globe.add(mesh(new THREE.SphereGeometry(GR * 0.945, 96, 64), std(0x24406b, { roughness: 0.7, bump: 0.8, tile: 8 })));
  const tileGeo = (c, inset) => { const o = sph(c.c), pos = [], uvs = [], sides = [], su = [], ring = c.b.map((q) => sph(q).lerp(o, inset).normalize()), UV = (v) => { let u = Math.atan2(v.x, v.z) / (2 * Math.PI) + 0.5; const u0 = c.c[1] / 360 + 0.5; if (u - u0 > 0.5) u -= 1; if (u - u0 < -0.5) u += 1; return [u, Math.asin(v.y) / Math.PI + 0.5]; }; const tri = (a, b, d, m) => { if (m === 0) { for (const v of [a, b, d]) { pos.push(v.x, v.y, v.z); uvs.push(...UV(v)); } return; } const e = [a, b, d].map((v) => v.clone().normalize()), q = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => e[i].clone().add(e[j]).normalize()); tri(e[0], q[0], q[2], m - 1); tri(q[0], e[1], q[1], m - 1); tri(q[2], q[1], e[2], m - 1); tri(q[0], q[1], q[2], m - 1); };
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; tri(o.clone().normalize(), a, b, 2); const A = a.clone().multiplyScalar(0.945), B = b.clone().multiplyScalar(0.945); for (const v of [A, B, b, A, b, a]) { sides.push(v.x, v.y, v.z); su.push(0, 0); } }); const G = (p, u) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; }; const g = G(pos, uvs); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)); return [g, G(sides, su), o.normalize()]; };
  const merge = (list, uv) => { const g = new THREE.BufferGeometry(), cat = (k, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(list.flatMap((q) => [...q.attributes[k].array]), n)); cat('position', 3); cat('normal', 3); cat('uv', 2); return g; }; const hx = cells.filter((c) => !c.p).map((c) => tileGeo(c, 0.055)), all = new THREE.Group(); all.add(mesh(merge(hx.map((q) => q[0])), skin), mesh(merge(hx.map((q) => q[1])), edge)); all.scale.setScalar(GR); globe.add(all);
  const pm = std(A3, { roughness: 0.45, bump: 0.3, tile: 0.02, emissive: A3, emissiveIntensity: 0.02 }); pm.normalMap.repeat.set(20, 20); pm.roughnessMap.repeat.set(20, 20);
  w.pents = cells.filter((c) => c.p).map((c) => { const [a, b, o] = tileGeo(c, 0.055), g = new THREE.Group(); g.add(mesh(a, pm), mesh(b, pm)); g.scale.setScalar(GR); globe.add(g); return { g, o, c: c.c }; });
  const ringM = glow(0xffffff, 1.3); ringM.transparent = true; w.rings = [0, 1, 2].map(() => { const r = mesh(new THREE.TorusGeometry(1, 0.018, 8, 60), ringM.clone(), 0, 0, 0, false); globe.add(r); return r; });
  // turn the globe so that a latitude and longitude face the camera
  w.face = (lat, lon) => globe.rotation.set(lat * Math.PI / 180, -lon * Math.PI / 180, 0, 'XYZ');

  w.show = (what, { phone = false, pin = true } = {}) => { const c = what === 'city'; city.visible = c; globe.visible = !c; w.phone.visible = phone; pin && c; w.pin.visible = pin; w.long.visible = w.short.visible = false; w.lights = []; w.key([0, -50, 0], 0); w.grade.uniforms.cold.value = 0; w.cinema.volU.haze.value = c ? 0.4 : 0.6; w.back.position.set(0, c ? -TH - 0.02 : -0.4, c ? -5 : 0); };
  // pop(h) gives each tile its height; gap pulls them apart; lit 0..1 raises the orange rim
  w.tile = (pop = () => 0, gap = 0, lit = () => 0) => { for (const q of w.tiles) { const s = 1 - gap * 0.07; q.g.position.y = pop(q); q.g.scale.set(s, 1, s); const l = lit(q); q.rim.visible = l > 0.02; q.rim.scale.y = Math.max(0.05, l); } w.bridge.position.y = w.rise(BRIDGE, RIVER - 0.4); w.pin.position.set(YOU[0], w.rise(...YOU), YOU[1]); };
  return w;
}

/* ---------- on-screen counter: cars left to check, then pentagons found ---------- */
const penta = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; i ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };
function counter(ctx, label, value, { hint = true, t = 0, hot = false } = {}) {
  ctx.save(); ctx.shadowColor = 'rgba(22,35,63,.20)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8; rr(ctx, 150, 196, 780, 168, 52); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; ctx.fillStyle = '#5f6f88'; ctx.font = font(38, 700); ctx.fillText(label, 204, 282); ctx.textAlign = 'right'; ctx.fillStyle = hot ? ACCENT : INKS; ctx.font = font(92, 800); ctx.fillText(value, hint ? 776 : 878, 286);
  if (hint) { const k = 1 + 0.06 * Math.sin(t * 6); ctx.fillStyle = ACCENT; penta(ctx, 850, 284, 46 * k); ctx.fill(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = font(46, 800); ctx.fillText('?', 850, 288); } ctx.restore();
}
function badge(ctx, text, x, y, { bg = INKS, fg = '#fff', size = 46, a = 1 } = {}) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = font(size, 800); const w = ctx.measureText(text).width + size * 1.1; ctx.shadowColor = 'rgba(22,35,63,.28)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6; rr(ctx, x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.5); ctx.fillStyle = bg; ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 14, y + size * 0.78); ctx.lineTo(x + 14, y + size * 0.78); ctx.lineTo(x, y + size * 0.78 + 18); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 3); ctx.restore(); }

export function shots(line, timeline) {
  const L = Object.fromEntries(timeline.lines.map((l) => [l.id, l])), at = (id, w) => (L[id].words.find((q) => q.text.toLowerCase().startsWith(w)) ?? L[id]).start, tap = at('hook', 'book') + 0.1, slow = L.hex.words.find((q) => q.text === 'So').start, few = at('near', 'now'), nope = at('river', 'nope'), found = at('found', 'found'), H = 0.55;
  const city = new Set([0, 1, 2, 3, 4, 7, 8]), veil = (ctx) => { const g = ctx.createLinearGradient(0, 1130, 0, 1520); g.addColorStop(0, 'rgba(244,249,251,0)'); g.addColorStop(0.3, 'rgba(244,249,251,.66)'); g.addColorStop(0.7, 'rgba(244,249,251,.66)'); g.addColorStop(1, 'rgba(244,249,251,0)'); ctx.fillStyle = g; ctx.fillRect(0, 1130, 1080, 390); };
  const cut = { fadeIn: 0, fadeOut: 0 }, popped = (q) => (q.d < 2 ? H : 0), lit = (q) => (q.d < 2 ? 1 : 0);
  const phoneAt = (w, t) => { w.phone.position.set(-0.52, 5.15 + 0.04 * Math.sin(t * 2), 6.0); w.phone.rotation.set(-0.5, 0.3, 0.07); w.phone.scale.setScalar(0.84); w.phone.userData.open(0); w.phone.userData.screen.redraw({ press: +clamp(1 - Math.abs(t - tap) / 0.16).toFixed(1) }); };
  const bob = (w, t) => { w.pin.position.y += 0.05 + 0.05 * Math.sin(t * 4); w.pin.scale.setScalar(1.35); };
  const hook = (w, t, k) => { w.show('city', { phone: true }); w.tile(); w.cars(t, 1); bob(w, t); phoneAt(w, t); w.view([1.2, 11.2 - 0.5 * k, 15.2 - 0.6 * k], [0.25, 0.7, 0.2], { fov: 38, t }); };
  return [
    { start: 0, frame: ({ world: w, t }) => hook(w, t, out(t / 4)), overlay: ({ ctx, t }) => counter(ctx, 'Cars to check', '2,000', { t }) },
    { start: L.hex.start - 0.15, blur: 2, // the map splits into hexagons in a wave from you outwards
      frame: ({ world: w, since, t }) => { const s = slow - L.hex.start + 0.15; w.show('city'); const wave = (q) => { const a = since - s - 0.5 - q.d * 0.16; return a < 0 ? 0 : back(a / 0.4) * (0.12 + 0.34 * rnd(q.q * 7 + q.r * 13 + 40)); }; w.tile(wave, ease(s + 0.4, s + 1.1, since)); w.cars(t, 1); bob(w, t); const k = out(since / 4.5); w.view([lerp(-4.5, 3.4, k), lerp(9, 11.4, k), lerp(15.5, 14.2, k)], [0, 0.4, 0.4], { fov: 40 }); },
      overlay: ({ ctx, t }) => counter(ctx, 'Cars to check', '2,000', { t }) },
    { start: L.near.start - 0.15, // only the seven tiles around you stay lit
      frame: ({ world: w, since, t }) => { w.show('city'); const k = back((since - 0.9) / 0.5); w.tile((q) => lerp(0.12 + 0.34 * rnd(q.q * 7 + q.r * 13 + 40), q.d < 2 ? H : -0.12, clamp(k * 1)), 1, (q) => (q.d < 2 ? clamp(k) : 0)); w.cars(t, 1 - ease(few - 0.4 - L.near.start, few + 0.5 - L.near.start, since), () => ({ s: 1.25 })); bob(w, t); w.view([-2.2 + since * 0.35, 13 - since * 0.3, 13.4], [0.1, 0.3, 0.3], { fov: 36 }); },
      overlay: ({ ctx, t, since }) => { const k = ease(few - 0.3 - L.near.start, few + 0.7 - L.near.start, since), n = Math.round(6 + 1994 * (1 - k) ** 3); counter(ctx, 'Cars to check', n.toLocaleString('en-US'), { t, hot: n < 7 }); } },
    { start: L.river.start - 0.15, // the closest car is over the water, and the bridge is far
      frame: ({ world: w, since, t }) => { w.show('city'); w.tile(popped, 1, lit); w.lift = H; const k = ease(nope - L.river.start, nope - L.river.start + 1.3, since); w.long.visible = k > 0; w.long.userData.grow(k); w.cars(t, 0, (j, c) => ({ s: c.first ? 1.6 : 1.15, hot: c.first ? 1 : 0, col: 'red' })); bob(w, t); w.view([lerp(-1.8, 1.0, out(since / 2)), 9.6, lerp(9.6, 10.6, k)], [lerp(0.5, 1.75, k), 0.5, -0.5], { fov: lerp(34, 38, k) }); },
      overlay: ({ ctx, t, world: w, since }) => { counter(ctx, 'Cars to check', '6', { t, hot: true }); const n = nope - L.river.start + 0.15, p = w.project([0.55, H + 0.5, ROW0 - P]); if (since < n) badge(ctx, 'Closest', p[0], p[1] - 40, { size: 52, a: ease(0.3, 0.5, since) }); else badge(ctx, '15 min', p[0], p[1] - 40, { size: 60, bg: '#c8362b', a: ease(n, n + 0.15, since) }); const q = w.project([BRIDGE, H + 0.45, RIVER]); badge(ctx, 'Only bridge', q[0], q[1] - 30, { size: 36, a: ease(n + 0.7, n + 0.9, since) }); } },
    { start: L.found.start - 0.15, blur: 2, // everyone gets a time; the shortest wins and drives over
      frame: ({ world: w, since, t }) => { const f = found - L.found.start + 0.15; w.show('city'); w.tile(popped, 1, lit); w.lift = H; const g = ease(f - 0.35, f + 0.1, since), go = ease(f + 0.1, f + 2.1, since) * 0.94; w.short.visible = g > 0; w.short.userData.grow(g); const p = w.short.userData.at(go); w.cars(t, 0, (j, c) => (c.win ? { s: lerp(1.15, 1.6, g), hot: g, ...(go > 0 ? p : {}) } : { s: 1.15, hot: g, col: 'grey' })); bob(w, t); if (g > 0) w.key([0, 2.5, 1.6], 5 * g, 0xffc79a); w.view([lerp(2.6, -1.4, out(since / 3)), lerp(11.4, 9.6, g), lerp(11.6, 10.6, g)], [lerp(0.2, -1.05, g), 0.5, 0.2], { fov: lerp(43, 37, g) }); },
      overlay: ({ ctx, t, since, world: w }) => { const f = found - L.found.start + 0.15, g = ease(f - 0.1, f + 0.1, since); counter(ctx, g > 0.5 ? 'Your driver' : 'Cars to check', g > 0.5 ? '1' : '6', { t, hot: true }); NEAR.forEach((c, j) => { const q = w.project([c.x, H + 0.4, c.z]), a = ease(0.5 + j * 0.16, 0.65 + j * 0.16, since); if (c.win && since > f) { const e = w.short.userData.at(ease(f + 0.1, f + 2.1, since) * 0.94), z = w.project([e.x, H + 0.5, e.z]); badge(ctx, '4 min', z[0], z[1] - 36, { size: 64, bg: GREEN }); } else badge(ctx, `${c.min} min`, q[0], q[1] - 26, { size: 40, a: a * (c.win ? 1 : 1 - g) }); }); } },
    { start: L.globe.start - 0.25, fadeIn: 0.25, // quiet: a whole planet of hexagons, with holes left over
      frame: ({ world: w, since, t }) => { w.show('globe', { pin: false }); w.globe.position.set(0, 3.1, 0); w.globe.scale.setScalar(1); w.face(14, lerp(20, 58, out(since / 4.4))); w.pents.forEach((p) => (p.g.visible = false)); w.rings.forEach((r) => (r.visible = false)); w.grade.uniforms.cold.value = 0.25; w.view([0, 4.0, lerp(13.5, 16.6, out(since / 3))], [0, 2.1, 0], { fov: 38 }); },
      overlay: ({ ctx, t, since, world: w }) => { counter(ctx, 'Gaps left', '12', { t, hot: true }); const o = gapPoint(w); badge(ctx, 'A gap', o[0], o[1] - 84, { size: 50, bg: ACCENT, a: ease(at('globe', 'globe') - 0.3 - L.globe.start, at('globe', 'globe') - L.globe.start, since) }); } },
    { start: L.pent.start - 0.15, blur: 2, // twelve pentagons fly in and click into the gaps
      frame: ({ world: w, since, t }) => { w.show('globe', { pin: false }); w.globe.position.set(0, 3.1, 0); w.face(lerp(14, -4, out(since / 1.5)), 58 - since * 6); w.rings.forEach((r) => (r.visible = false)); w.pents.forEach((p, i) => { const k = out((since - 0.25 - i * 0.14) / 0.45); p.g.visible = k > 0; const e = (1 - k) * 2.4 * 2.7; p.g.position.set(p.o.x * e, p.o.y * e, p.o.z * e); p.g.rotation.set(0, 0, 0); }); w.view([0.6, 4.3, 16.6], [0, 2.1, 0], { fov: 38 }); },
      overlay: ({ ctx, t, since }) => counter(ctx, 'Pentagons', String(clamp(Math.floor((since - 0.45) / 0.14) + 1, 0, 12)), { hint: false, hot: true }) },
    { start: L.ocean.start - 0.15, // close on the Arabian Sea: the pentagon sits in the water, far from any city
      frame: ({ world: w, since, t }) => { w.show('globe', { pin: false }); w.globe.position.set(0, 3.1, 0); const k = out(since / 1.6), p = w.pents.reduce((a, b) => (Math.hypot(b.c[0] - 10, b.c[1] - 60) < Math.hypot(a.c[0] - 10, a.c[1] - 60) ? b : a)); w.face(lerp(-4, p.c[0], k), lerp(44, p.c[1] + 7, k)); const dip = Math.exp(-(((since - 1.0) / 0.25) ** 2)); w.pents.forEach((q) => { q.g.visible = true; const e = q === p ? 0.14 * clamp(1 - since / 1.0) * 2.7 - 0.04 * dip : 0; q.g.position.set(q.o.x * e, q.o.y * e, q.o.z * e); }); w.rings.forEach((r, i) => { const a = (since - 1.0) * 0.8 - i * 0.28; r.visible = a > 0 && a < 1; if (!r.visible) return; r.material.opacity = 0.85 * (1 - a); const s = 0.25 + a * 0.55; r.scale.setScalar(s); r.position.copy(p.o).multiplyScalar(Math.sqrt(Math.max(0, (2.7 * 1.012) ** 2 - s * s))); r.lookAt(w.globe.localToWorld(p.o.clone().multiplyScalar(9))); }); w.view([0, lerp(4.3, 3.6, k), lerp(16.6, 10, k)], [0, lerp(2.1, 2.55, k), 0], { fov: 38 }); },
      overlay: ({ ctx }) => counter(ctx, 'In the ocean', '12', { hint: false, hot: true }) },
    { start: L.ocean.end + 0.35, frame: ({ world: w, t, since }) => hook(w, t - timeline.duration, 0), overlay: ({ ctx, t }) => counter(ctx, 'Cars to check', '2,000', { t }) },
  ].map((s, i) => ({ ...cut, ...s, overlay: (c) => { if (city.has(i)) veil(c.ctx); s.overlay(c); } }));
}
// where the Arabian Sea gap is on screen
function gapPoint(w) { const p = w.pents.reduce((a, b) => (Math.hypot(b.c[0] - 10, b.c[1] - 60) < Math.hypot(a.c[0] - 10, a.c[1] - 60) ? b : a)); w.globe.updateMatrixWorld(true); const v = w.globe.localToWorld(p.o.clone().multiplyScalar(2.7)); return w.project([v.x, v.y, v.z]); }
