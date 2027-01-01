// A reusable 3D night city: street, towers, cars, people, trees, lamps, loose objects, dust and a seafront.
// Units are metres. The street runs along z, the camera usually looks towards -z.
import * as THREE from 'three';
import { createCinema, std, surface, normalFrom, texture, fbm, noise } from './cinema.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE, std };
export const FLOOR = 3.2, EMBER3 = 0xff7a2e;
const hashAt = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const glow = (color, k = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: true });
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };

// Brick walls with set-in windows: colour, glow, normal and roughness all line up.
let facades = 0;
function facade(r, base) {
  const W = 8, H = 8, S = 128, N = W * S, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, a = mk(), b = mk(), x = a.getContext('2d'), e = b.getContext('2d'), seed = 20 + 7 * facades++, height = new Float32Array(N * N), rough = new Uint8Array(N * N * 4);
  const col = new THREE.Color(base), img = x.createImageData(N, N), rgb = [col.r, col.g, col.b].map((v) => Math.pow(v, 1 / 2.2) * 255);
  for (let y = 0; y < N; y++) for (let X = 0; X < N; X++) {
    const row = Math.floor(y / 8), bx = X + (row % 2) * 12, mortar = y % 8 < 1.2 || bx % 24 < 1.4, tone = noise(Math.floor(bx / 24), row, 4096, seed), big = fbm((X / N) * 5, (y / N) * 5, 5, 5, seed), fine = fbm((X / N) * 96, (y / N) * 96, 96, 2, seed + 3), streak = fbm((X / N) * 40, (y / N) * 3, 40, 3, seed + 5), i = (N - 1 - y) * N + X, q = y * N + X;
    const wx = X % S, wy = y % S, glass = wx > 27 && wx < 101 && wy > 35 && wy < 105, frame = !glass && wx > 20 && wx < 108 && wy > 28 && wy < 112, sill = wy >= 110 && wy < 120 && wx > 14 && wx < 114, band = wy < 9;
    const shade = (glass ? 0.2 : mortar && !frame && !band ? 0.62 : 0.80 + 0.36 * tone) * (0.62 + 0.75 * big) * (1 - 0.35 * Math.max(0, streak - 0.5) * 2) + (sill || band ? 0.18 : 0);
    img.data.set([rgb[0] * shade, rgb[1] * shade, rgb[2] * shade, 255], q * 4);
    height[i] = glass ? 0 : frame ? 0.45 : sill ? 1.5 : band ? 1.35 : (mortar ? 0.72 : 0.95 + 0.10 * tone) + 0.22 * fine;
    const ro = glass ? 0.07 + 0.10 * big : 0.66 + 0.5 * (fine - 0.4) + 0.2 * (big - 0.5); rough[i * 4] = rough[i * 4 + 1] = rough[i * 4 + 2] = Math.max(0, Math.min(1, ro)) * 255; rough[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0); e.fillStyle = '#000'; e.fillRect(0, 0, N, N);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = i * S + 28, Y = j * S + 36, w = 73, h = 69; if (r() < 0.36) {
      const warm = r() < 0.8, g = e.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, warm ? '#ffcf8f' : '#bcd6ff'); g.addColorStop(1, warm ? '#a9581b' : '#456599'); e.globalAlpha = 0.35 + 0.65 * r(); e.fillStyle = g; e.fillRect(X, Y, w, h); e.globalAlpha = 1;
      const cw = w * (0.12 + 0.24 * r()); if (r() < 0.6) for (const side of [0, 1]) for (let k = 0; k < 5; k++) { e.fillStyle = `rgba(20,8,4,${0.35 + 0.35 * (k % 2)})`; e.fillRect(side ? X + w - cw + (k * cw) / 5 : X + (k * cw) / 5, Y, cw / 5 + 1, h); }
      e.fillStyle = 'rgba(0,0,0,.72)'; const m = r(); if (m < 0.2) { e.beginPath(); e.arc(X + w * 0.58, Y + h * 0.52, 9, 0, 7); e.fill(); e.beginPath(); e.ellipse(X + w * 0.58, Y + h, 17, 24, 0, 0, 7); e.fill(); } else if (m < 0.5) { e.fillRect(X + w * 0.2, Y + h * 0.72, w * 0.5, 4); e.fillRect(X + w * 0.3, Y + h * 0.5, 4, h * 0.25); e.beginPath(); e.arc(X + w * 0.32, Y + h * 0.48, 8, Math.PI, 0); e.fill(); }
    }
    for (const c of [x, e]) { c.fillStyle = c === e ? '#000' : 'rgba(6,7,10,.9)'; c.fillRect(X + w / 2 - 2, Y, 5, h); c.fillRect(X, Y + h * 0.36, w, 4); }
  }
  const [map, glowMap] = [a, b].map((c) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  return { map, emissiveMap: glowMap, normalMap: normalFrom(height, N, N, 1.5), roughnessMap: texture(rough, N, N) };
}

export function makeCar(color, kind = 0) {
  const g = new THREE.Group(), L = kind === 1 ? 4.9 : 4.3, paint = std(color, { physical: true, metalness: 0.45, roughness: 0.55, clearcoat: 1, clearcoatRoughness: 0.09, bump: 0.10, tile: 0.7 }), dark = std(0x0a0d12, { metalness: 0.5, roughness: 0.12, bump: 0.03 }), trim = std(0x111318);
  const prof = (pts, w, bevel, mat) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const e = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }); e.translate(0, 0, -(w - bevel * 2) / 2); e.rotateY(Math.PI / 2); return mesh(e, mat); };
  const h = L / 2, top = kind === 1 ? 1.72 : 1.42;
  g.add(prof([[-h, 0.38], [h, 0.38], [h + 0.02, 0.66], [h - 0.18, 0.80], [h - 1.15, 0.92], [-h + 0.5, 0.95], [-h, 0.86]], 1.78, 0.09, paint));
  g.add(prof([[h - 1.25, 0.88], [h - 2.0, top - 0.06], [-h + (kind === 1 ? 0.35 : 1.15), top - 0.04], [-h + (kind === 1 ? 0.12 : 0.45), 0.92]], 1.5, 0.08, dark));
  g.add(mesh(new RoundedBoxGeometry(1.36, 0.07, kind === 1 ? 2.3 : 1.35, 3, 0.03), paint, 0, top + 0.03, kind === 1 ? 0.42 : 0.22));
  const wheel = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 22), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.25, 10); wheel.rotateZ(Math.PI / 2); hub.rotateZ(Math.PI / 2);
  for (const x of [-0.82, 0.82]) for (const z of [-h + 0.82, h - 0.82]) { g.add(mesh(wheel, trim, x, 0.34, z), mesh(hub, std(0x8d949e, { metalness: 0.8, roughness: 0.3 }), x, 0.34, z)); }
  const head = glow(0xfff0d0, 5), tail = glow(0xff1a08, 3.2), blink = glow(0xff7a1a, 0);
  for (const x of [-0.62, 0.62]) { g.add(mesh(new THREE.BoxGeometry(0.34, 0.11, 0.05), head, x, 0.70, -h - 0.10, false), mesh(new THREE.BoxGeometry(0.38, 0.10, 0.05), tail, x, 0.78, h + 0.10, false)); for (const z of [-h - 0.08, h + 0.09]) g.add(mesh(new THREE.BoxGeometry(0.12, 0.10, 0.07), blink, x * 1.32, 0.74, z, false)); }
  g.userData = { head, tail, blink, on: 1, lights(on, hazard = 0) { spin.userData.on = on; head.color.set(0xfff0d0).multiplyScalar(on * 5 + 0.03); tail.color.set(0xff1a08).multiplyScalar(on * 3.2 + 0.05); blink.color.set(0xff7a1a).multiplyScalar(hazard * 9 + 0.02); } };
  const spin = new THREE.Group(); g.position.y = -0.75; spin.add(g); spin.userData = g.userData; return spin; // turns around its middle
}

export function makePerson({ coat = 0x2c3646, legs = 0x14181f, skin = 0xc98f68, hair = 0x16100c, long = false }) {
  const g = new THREE.Group(), cap = (r, l, m) => { const c = new THREE.CapsuleGeometry(r, l, 5, 12); c.translate(0, -l / 2, 0); return mesh(c, m); }, C = std(coat, { bump: 0.9, tile: 5, roughness: 1.1 }), K = std(legs, { bump: 0.9, tile: 6, roughness: 1.1 }), S = std(skin, { roughness: 0.7, bump: 0.25 }), H = std(hair), J = {};
  const torso = new THREE.Group(); torso.position.y = 0.95; g.add(torso); torso.add(mesh(new THREE.CapsuleGeometry(0.165, 0.34, 6, 14).scale(1.12, 1, 0.78), C, 0, 0.27, 0)); if (long) torso.add(mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.42, 14).scale(1, 1, 0.8), C, 0, -0.06, 0));
  const neck = new THREE.Group(); neck.position.y = 0.58; torso.add(neck); neck.add(mesh(new THREE.SphereGeometry(0.118, 18, 14).scale(0.92, 1.12, 1), S, 0, 0.125, 0), mesh(new THREE.SphereGeometry(0.127, 18, 14, 0, 7, 0, 1.75).scale(0.95, 1.08, 1.02), H, 0, 0.142, 0.016)); J.neck = neck;
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.215, 0.47, 0); torso.add(sh); sh.add(cap(0.056, 0.26, C)); const el = new THREE.Group(); el.position.y = -0.28; sh.add(el); el.add(cap(0.046, 0.22, C), mesh(new THREE.SphereGeometry(0.052, 10, 8), S, 0, -0.27, 0)); J[s < 0 ? 'armL' : 'armR'] = sh; J[s < 0 ? 'elbowL' : 'elbowR'] = el;
    const hip = new THREE.Group(); hip.position.set(s * 0.095, 0.0, 0); torso.add(hip); hip.add(cap(0.082, 0.36, K)); const kn = new THREE.Group(); kn.position.y = -0.43; hip.add(kn); kn.add(cap(0.066, 0.36, K), mesh(new RoundedBoxGeometry(0.11, 0.09, 0.27, 2, 0.035), std(0x0c0d10), 0, -0.46, -0.05)); J[s < 0 ? 'legL' : 'legR'] = hip; J[s < 0 ? 'kneeL' : 'kneeR'] = kn;
  }
  const mix = (a, b, k) => a + (b - a) * k;
  // step: walking phase. float 0..1: loses footing. leap 0..1: mid-jump. look: head up.
  g.userData.pose = ({ step = 0, stride = 0, float = 0, leap = 0, t = 0, look = 0 }) => {
    const s = Math.sin(step) * stride, w = (k, f) => Math.sin(t * f + k);
    J.legL.rotation.x = mix(mix(s * 0.55, 0.35 + 0.18 * w(1, 1.3), float), 1.05, leap); J.legR.rotation.x = mix(mix(-s * 0.55, -0.15 + 0.2 * w(3, 1.1), float), -0.75, leap);
    J.kneeL.rotation.x = -mix(mix(Math.max(0, -Math.sin(step - 0.6)) * stride * 0.9, 0.7 + 0.25 * w(2, 1.2), float), 0.55, leap); J.kneeR.rotation.x = -mix(mix(Math.max(0, Math.sin(step - 0.6)) * stride * 0.9, 0.45 + 0.25 * w(4, 1), float), 0.75, leap);
    J.armL.rotation.set(mix(mix(-s * 0.5, 0.5 + 0.3 * w(5, 1.7), float), -0.9, leap), 0, mix(mix(-0.07, -1.25 + 0.25 * w(6, 1.5), float), -0.9, leap)); J.armR.rotation.set(mix(mix(s * 0.5, 0.3 + 0.3 * w(7, 1.4), float), 1.1, leap), 0, mix(mix(0.07, 1.35 + 0.25 * w(8, 1.6), float), 0.9, leap));
    J.elbowL.rotation.x = J.elbowR.rotation.x = mix(0.25, 0.55, float); J.neck.rotation.x = look;
  };
  g.userData.pose({}); return g;
}

export async function createCity(canvas, { seed = 11, length = 190, mood = {} } = {}) {
  const r = rng(seed), scene = new THREE.Scene(), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(1080, 1920, false); renderer.setPixelRatio(1); renderer.toneMappingExposure = 1.18;
  const camera = new THREE.PerspectiveCamera(58, 1080 / 1920, 0.1, 900), fogColor = new THREE.Color(0x141c30); scene.fog = new THREE.FogExp2(fogColor, 0.0085);

  const moon = new THREE.DirectionalLight(0x9db8ff, 1.5); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 34, bottom: -26, near: 1, far: 160 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.04; scene.add(moon, moon.target);
  scene.add(new THREE.HemisphereLight(0x50699f, 0x2a1a12, 0.55));
  const cinema = createCinema(renderer, scene, camera, moon, { mood }); scene.environmentIntensity = 1.25;

  const town = new THREE.Group(); scene.add(town);
  // wet asphalt: stones, cracks, tyre wear, paint and puddles all come from noise
  const asphalt = surface(1024, 2048, 1.7, (u, v) => {
    const X = u * 11, Z = v * 22, stone = fbm(u * 150, v * 300, 300, 2, 2), big = fbm(u * 4, v * 8, 8, 5, 7), crack = Math.abs(fbm(u * 6, v * 12, 12, 4, 13) - 0.5), cr = Math.max(0, 1 - crack * 90) * (big > 0.47 ? 1 : 0), pool = Math.max(0, Math.min(1, (fbm(u * 5, v * 10, 10, 5, 31) - 0.575) * 22)), tyre = Math.exp(-(((Math.abs(X - 5.5) - 2.5) ** 2 - 0.55) ** 2) * 6) * 0.18;
    const line = (Math.abs(X - 5.5) < 0.08 && Z % 5.5 < 2.8) || Math.abs(Math.abs(X - 5.5) - 5.0) < 0.06, paint = line && stone > 0.33 ? 1 : 0, k = (0.085 + 0.075 * stone + 0.05 * (big - 0.5) - tyre * 0.12 - cr * 0.06) * (1 - 0.72 * pool) * 2.1;
    return { h: (stone * 0.55 + paint * 0.18 - cr * 0.9) * (1 - pool), r: (0.80 + 0.35 * (stone - 0.5) - tyre * 0.7 - 0.25 * (1 - big)) * (1 - pool) + 0.035 * pool, c: paint ? [0.60 + 0.2 * stone, 0.61 + 0.2 * stone, 0.63 + 0.2 * stone].map((q) => q * (1 - 0.6 * pool)) : [k, k * 1.03, k * 1.12] };
  });
  for (const t of Object.values(asphalt)) t.repeat.set(1, length / 22);
  const road = mesh(new THREE.PlaneGeometry(11, length).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...asphalt, normalScale: new THREE.Vector2(0.9, 0.9), metalness: 0 }), 0, 0, -length / 2 + 25, false); town.add(road);
  const paving = surface(512, 512, 2.4, (u, v) => { const X = (u * 4) % 1, Y = (v * 4) % 1, id = hashAt(Math.floor(u * 4), Math.floor(v * 4)), gap = Math.min(X, 1 - X, Y, 1 - Y) < 0.018, n = fbm(u * 24, v * 24, 24, 4, 5), st = fbm(u * 5, v * 5, 5, 4, 6), k = gap ? 0.10 : 0.30 + 0.07 * id + 0.14 * (n - 0.5) - 0.20 * Math.max(0, st - 0.55); return { h: gap ? 0 : 0.8 + 0.12 * id + 0.3 * n, r: gap ? 1 : 0.55 + 0.45 * n - 0.35 * Math.max(0, st - 0.5), c: [k, k * 1.01, k * 1.06] }; });
  const slab = (w, l) => { const o = {}; for (const [k, t] of Object.entries(paving)) { o[k] = t.clone(); o[k].repeat.set(w / 2.4, l / 2.4); o[k].needsUpdate = true; } return new THREE.MeshStandardMaterial(o); };
  for (const s of [-1, 1]) { town.add(mesh(new THREE.BoxGeometry(5, 0.15, length), std(0x3a3e48), s * 8, 0.075, -length / 2 + 25, false)); town.add(mesh(new THREE.PlaneGeometry(5, length).rotateX(-Math.PI / 2), slab(5, length), s * 8, 0.16, -length / 2 + 25, false)); }
  for (let i = 0; i < 8; i++) town.add(mesh(new THREE.BoxGeometry(0.62, 0.012, 3.2), std(0xb9bdc6), -4.6 + i * 1.32, 0.008, -13, false));

  const skins = ['#3d3a44', '#4b3a34', '#2f3b4a', '#54504c', '#3a3030'].map((c) => facade(r, c)), towers = [];
  for (const s of [-1, 1]) {
    let z = 24;
    while (z > -length + 20) {
      const w = 9 + r() * 7, floors = 9 + Math.floor(r() * 6) + (z < -45 ? Math.floor(r() * 14) : 0), h = floors * FLOOR + 1, d = 14, skin = skins[r() * skins.length | 0], geo = new THREE.BoxGeometry(d, h, w), uv = geo.attributes.uv, ou = r() * 8 | 0;
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const n = f * 4 + k; if (f === 2 || f === 3) { uv.setXY(n, 0.02, 0.01); continue; } uv.setXY(n, (uv.getX(n) * Math.round((f < 2 ? w : d) / 2.3) + ou) / 8, (uv.getY(n) * floors) / 8); }
      const mat = new THREE.MeshStandardMaterial({ ...skin, emissive: 0xffffff, emissiveIntensity: 1.15, normalScale: new THREE.Vector2(1.1, 1.1) }), cx = s * (10.5 + d / 2), cz = z - w / 2; town.add(mesh(geo, mat, cx, h / 2, cz));
      town.add(mesh(new THREE.BoxGeometry(d + 0.5, 0.5, w + 0.1), std(0x23262e), cx, h, cz), mesh(new THREE.BoxGeometry(0.5, 0.28, w), std(0x2b2e37), s * 10.4, FLOOR + 0.55, cz));
      // shop front: glass, sign and awning
      const warm = r() < 0.72, col = warm ? 0xffa452 : 0x86b6ff, lit = r() < 0.75; town.add(mesh(new THREE.BoxGeometry(0.06, 2.35, w - 2.2), lit ? glow(col, 0.95) : std(0x0c1017, { roughness: 0.15, metalness: 0.4 }), s * 10.48, 1.45, cz, false));
      for (let k = 0; k <= 4; k++) town.add(mesh(new THREE.BoxGeometry(0.12, 2.5, 0.10), std(0x0d0f14), s * 10.42, 1.45, cz - (w - 2.2) / 2 + (k * (w - 2.2)) / 4, false)); town.add(mesh(new THREE.BoxGeometry(0.1, 0.1, w - 2.2), std(0x0d0f14), s * 10.42, 2.05, cz, false));
      if (lit) { const a = mesh(new THREE.BoxGeometry(1.25, 0.07, w - 2), std([0x7a2f1c, 0x24414a, 0x5a4a2a][r() * 3 | 0]), s * 9.85, 2.95, cz); a.rotation.z = s * 0.28; town.add(a); }
      if (r() < 0.45) town.add(mesh(new THREE.BoxGeometry(0.9, 2.6, 0.16), glow(warm ? 0xff6a24 : 0x5d8dff, 1.5), s * 9.95, 5.6 + r() * 2, z - 1, false));
      for (let k = 0; k < 3; k++) town.add(mesh(new THREE.BoxGeometry(1.2 + r() * 2, 0.9 + r() * 1.4, 1.2 + r() * 2), std(0x24272f), cx + (r() - 0.5) * 7, h + 0.7, cz + (r() - 0.5) * (w - 3)));
      towers.push({ x: cx, z: cz, w, h, side: s }); z -= w + (r() < 0.14 ? 3.5 : 0.25);
    }
  }
  town.add(mesh(new THREE.BoxGeometry(60, 52, 12), new THREE.MeshStandardMaterial({ ...skins[2], emissive: 0xffffff, emissiveIntensity: 0.5 }), 0, 0, -length + 2 - 40, false));

  const lamps = [];
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, z = 8 - i * 9.5, g = new THREE.Group(), bulb = glow(0xffb066, 7), pole = std(0x14171d, { metalness: 0.6, roughness: 0.4 }); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.1, 6.2, 10), pole, 0, 3.1, 0), mesh(new THREE.BoxGeometry(1.7, 0.07, 0.07), pole, -s * 0.8, 6.2, 0), mesh(new THREE.BoxGeometry(0.6, 0.06, 0.24), bulb, -s * 1.45, 6.13, 0, false)); g.position.set(s * 6.1, 0.1, z); town.add(g); let light = null; if (i < 7) { light = new THREE.PointLight(0xff9a4d, 46, 17, 1.7); light.position.set(s * 6.1 - s * 1.45, 5.7, z); town.add(light); } lamps.push({ bulb, light, at: new THREE.Vector3(s * 6.1 - s * 1.45, 6.0, z) }); }

  const leafG = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 9; i++) { const s = i % 2 ? -1 : 1, z = 3 - i * 10.5, g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.09, 0.15, 3, 8), std(0x2a211b), 0, 1.5, 0)); for (let k = 0; k < 7; k++) { const b = mesh(leafG, std(k % 2 ? 0x22382b : 0x2c4632, { roughness: 1.1, bump: 1.6, tile: 3, flatShading: true }), (r() - 0.5) * 1.7, 3.3 + r() * 1.5, (r() - 0.5) * 1.7); b.scale.setScalar(0.6 + r() * 0.5); b.rotation.set(r() * 3, r() * 3, 0); g.add(b); } g.position.set(s * 6.5, 0.1, z); town.add(g); }

  // instanced helper: place(i, position, rotation, scale)
  const many = (geo, mat, n, parent = scene) => { const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; parent.add(m); m.place = (i, p, e, s) => { o.position.set(...p); o.rotation.set(...e); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }; m.done = () => { m.instanceMatrix.needsUpdate = true; }; return m; };

  // soft dust
  const dc = document.createElement('canvas'); dc.width = dc.height = 128; const dx = dc.getContext('2d'); for (let i = 0; i < 26; i++) { const X = 64 + (r() - 0.5) * 56, Y = 64 + (r() - 0.5) * 56, R = 14 + r() * 22, g = dx.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = g; dx.fillRect(0, 0, 128, 128); }
  const dustTex = new THREE.CanvasTexture(dc), dust = []; for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0x6e5a4c, transparent: true, depthWrite: false, opacity: 0, rotation: r() * 6 })); s.visible = false; scene.add(s); dust.push(s); }

  const key = new THREE.PointLight(0xffd2a6, 0, 12, 1.5); scene.add(key); // soft light for whoever the shot is about
  const look = new THREE.Vector3();
  return {
    THREE, scene, camera, renderer, town, towers, lamps, dust, many, moon, cinema, bloom: cinema.bloom, grade: cinema.grade, rng: r, cars3d: [], extraLamps: [], lampPower: 1,
    view(pos, at, { fov = 58, roll = 0, shake = 0, t = 0 } = {}) { camera.fov = fov; camera.position.set(pos[0] + Math.sin(t * 83) * shake, pos[1] + Math.cos(t * 71) * shake, pos[2]); camera.up.set(Math.sin(roll), Math.cos(roll), 0); look.set(...at); camera.lookAt(look); camera.updateProjectionMatrix(); moon.target.position.set(at[0], 0, at[2]); moon.position.set(at[0] + 34, 62, at[2] + 26); },
    // Where a 3D point lands on the 1080 x 1920 picture, for labels.
    project(p) { const v = new THREE.Vector3(...p).project(camera); return [(v.x + 1) * 540, (1 - v.y) * 960, v.z < 1]; },
    key(pos, k) { key.position.set(...pos); key.intensity = k; },
    power(k) { this.lampPower = k; for (const l of lamps) { l.bulb.color.set(0xffb066).multiplyScalar(7 * k + 0.04); if (l.light) l.light.intensity = 46 * k; } },
    // Hands the nearest street lamps and headlights to the haze, then exposes one frame.
    draw(t, o) {
      const a = new THREE.Vector3(), d = new THREE.Vector3(), inView = (p) => { d.copy(p).sub(camera.position); return d.length() + (d.dot(camera.getWorldDirection(a)) < -3 ? 60 : 0); };
      cinema.draw(t, { ...o, lights: (u, LN, BN) => {
        const L = (this.town.visible ? lamps.map((l) => ({ p: l.at, k: 9 * this.lampPower })) : []).concat(this.extraLamps.filter((l) => l.on())).sort((p, q) => inView(p.p) - inView(q.p)); u.lamp.value.forEach((v, i) => (L[i] ? v.set(...L[i].p, L[i].k) : v.set(0, -99, 0, 0)));
        const B = this.cars3d.filter((c) => c.userData.on > 0.1 && c.visible).map((c) => ({ p: new THREE.Vector3(0, -0.05, -2.3).applyMatrix4(c.matrixWorld), d: new THREE.Vector3(0, -0.02, -1).transformDirection(c.matrixWorld), k: 2.4 * c.userData.on })).sort((p, q) => inView(p.p) - inView(q.p)); u.beam.value.forEach((v, i) => { if (B[i]) { v.set(...B[i].p, B[i].k); u.beamDir.value[i].copy(B[i].d); } else v.set(0, -99, 0, 0); });
      } });
    },
  };
}
