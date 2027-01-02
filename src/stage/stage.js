// Draws one exact moment of a reel: seek(t) always gives the same picture, so preview and export match.
import { MAIN } from './kit.js';
export const W = 1080, H = 1920, EMBER = '#ff8240';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const font = (size, weight = 800, width = 112) => `${weight} ${size}px "Archivo"`;

const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`Could not load ${src}`)); i.src = src; });

export async function createStage(glCanvas, overlay, scene, timeline, canvas3d) {
  const world = scene.world ? await scene.world(canvas3d) : null; // only reels with 3D scenes pay for one
  const gl = glCanvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('This browser has no WebGL2.');
  const ctx = overlay.getContext('2d');
  await document.fonts.load(font(80), 'Moon'); await document.fonts.load(font(40, 600), 'Moon');

  const textures = {};
  for (const [name, src] of [['uMoonTex', '/assets/moon.jpg'], ['uEarthTex', '/assets/earth-blue-marble.jpg'], ['uNightTex', '/assets/earth-night.jpg']]) {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, await image(src)); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    textures[name] = tex;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const programs = new Map();
  const program = (src) => {
    if (!programs.has(src)) {
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main(){ gl_Position=vec4(a,0,1); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, MAIN(src)));
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      programs.set(src, p);
    }
    return programs.get(src);
  };
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const line = (id) => timeline.lines.find((l) => l.id === id) ?? (() => { throw new Error(`No line called "${id}" in story.json`); })();
  const word = (id, text) => line(id).words.find((w) => w.text.toLowerCase().startsWith(text.toLowerCase())) ?? line(id);
  const shots = scene.shots(line, timeline).map((s, i, all) => ({ ...s, end: all[i + 1]?.start ?? timeline.duration }));
  const captions = chunk(timeline), theme = { accent: EMBER, glow: 'rgba(255,110,40,.75)', ink: '#fff', halo: 'rgba(0,2,8,.95)', dip: '#020308', captionY: 1325, captionSize: 104, band: null, ...scene.theme };

  const soft = document.createElement('canvas'); soft.width = W; soft.height = H; const softCtx = soft.getContext('2d');
  // blur = how many instants are averaged into each frame. 1 is quick for previews, 6 or more for the real thing.
  function seek(t, blur = 1) {
    const shot = shots.findLast((s) => t >= s.start) ?? shots[0], at = (t) => ({ world, t, p: clamp((t - shot.start) / (shot.end - shot.start)), since: t - shot.start, line, word, ctx, W, H }), c = at(t);
    canvas3d.style.visibility = shot.frame ? 'visible' : 'hidden';
    if (shot.frame) { world.draw(t, { samples: Math.round(blur * (blur > 1 ? shot.blur ?? 1 : 1)), from: timeline.loop ? -1 : shot.start, loop: timeline.loop ? timeline.duration : 0, pose: (s) => shot.frame(at(s)) }); return finish(shot, c, t); }
    const n = Math.min(blur, 4); for (let k = 0; k < n; k++) { shade(shot, at(Math.max(shot.start, t - (1 / 60) * (1 - (k + 1) / n)))); softCtx.globalAlpha = 1 / (k + 1); softCtx.drawImage(glCanvas, 0, 0); }
    finish(shot, c, t, soft);
  }
  function shade(shot, c) {
    const prog = program(shot.shader); gl.useProgram(prog); gl.viewport(0, 0, W, H);
    const set = (n, v) => { const u = gl.getUniformLocation(prog, n); if (u) Array.isArray(v) ? gl[`uniform${v.length}fv`](u, v) : gl.uniform1f(u, v); };
    set('uRes', [W, H]); set('uTime', c.t); set('uP', c.p);
    Object.entries(textures).forEach(([n, tex], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); const u = gl.getUniformLocation(prog, n); if (u) gl.uniform1i(u, i); });
    for (const [n, v] of Object.entries(shot.uniforms?.(c) ?? {})) set(n, v);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  }
  function finish(shot, c, t, picture) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); if (picture) ctx.drawImage(picture, 0, 0);
    shot.overlay?.(c);
    const dip = Math.max(1 - (t - shot.start) / (shot.fadeIn ?? 0.14), 1 - (shot.end - t) / (shot.fadeOut ?? 0.14));
    if (dip > 0 && !timeline.loop) { ctx.globalAlpha = clamp(dip); ctx.fillStyle = theme.dip; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    drawCaption(ctx, captions, t, theme);
  }
  return { seek, duration: timeline.duration };
}

// Splits speech into short phrases of up to four words.
function chunk(timeline) {
  // A voiceless loop shows each line whole, for exactly the time it gives.
  if (timeline.loop) return timeline.lines.map((l) => ({ words: l.words, mood: l.mood, start: l.start, end: l.end, until: l.end }));
  const out = [];
  for (const l of timeline.lines) {
    let cur = [];
    const push = () => { if (cur.length) out.push({ words: cur, mood: l.mood, start: cur[0].start, end: cur.at(-1).end }); cur = []; };
    l.words.forEach((w, i) => {
      cur.push(w); const left = l.words.length - i - 1;
      if (w.stop || /[,:;]$/.test(w.text) || (cur.length >= 3 && left > 1 && !l.words[i + 1]?.stop) || cur.length >= 4) push();
    });
    push();
  }
  out.forEach((c, i) => { c.until = Math.min(out[i + 1]?.start ?? 1e9, c.end + 0.55); });
  return out;
}

// Captions stay in the middle band, clear of Instagram's buttons, name and description.
function drawCaption(ctx, captions, t, theme) {
  const c = captions.find((k) => t >= k.start - 0.04 && t < k.until - 0.04); if (!c) return;
  const loud = c.mood === 'shock' || c.mood === 'alarm', age = t - c.start + 0.04;
  let size = c.mood === 'shock' && c.words.length === 1 ? theme.captionSize * 2 : theme.captionSize;
  ctx.font = font(size); ctx.letterSpacing = '-2px';
  const MAXW = 860, text = (w) => w.text.replace(/\.{3}|[.,:;]$/g, '');
  const lay = () => { const sp = size * 0.24, rows = [[]]; let x = 0; for (const w of c.words) { const m = ctx.measureText(text(w)).width; if (x && (w.br || x + m > MAXW)) { rows.push([]); x = 0; } rows.at(-1).push({ w, x, m }); x += m + sp; } return rows; };
  const widest = Math.max(...c.words.map((w) => ctx.measureText(text(w)).width)); if (widest > MAXW) { size *= MAXW / widest; ctx.font = font(size); }
  const rows = lay(), lh = size * 1.06, cy = theme.captionY, pop = loud ? 1 + 0.22 * Math.exp(-age * 14) : 1;
  const shake = loud ? Math.exp(-age * 7) * 14 : 0;
  if (theme.band) { const h = rows.length * lh / 2 + 75, g = ctx.createLinearGradient(0, cy - h, 0, cy + h); [[0, 0], [0.35, 1], [0.65, 1], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(${theme.band},${a * 0.62})`)); ctx.fillStyle = g; ctx.fillRect(0, cy - h, W, h * 2); }
  ctx.save(); ctx.translate(W / 2 + Math.sin(age * 90) * shake, cy + Math.cos(age * 77) * shake); ctx.scale(pop, pop);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  rows.forEach((r, i) => {
    const w = r.at(-1).x + r.at(-1).m, y = (i - (rows.length - 1) / 2) * lh;
    for (const k of r) {
      const on = clamp((t - k.w.start + 0.05) / 0.1); ctx.globalAlpha = on;
      ctx.shadowColor = k.w.hot ? theme.glow : theme.halo; ctx.shadowBlur = k.w.hot ? 46 : 30;
      ctx.fillStyle = k.w.hot ? theme.accent : theme.ink; ctx.fillText(text(k.w), k.x - w / 2, y + (1 - on) * 16);
      if (!k.w.hot) ctx.fillText(text(k.w), k.x - w / 2, y + (1 - on) * 16);
    }
  });
  ctx.restore(); ctx.letterSpacing = '0px';
}

// Small label used on diagrams.
export function label(ctx, text, x, y, { size = 40, align = 'left', color = '#fff', alpha = 1, weight = 650 } = {}) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = font(size, weight); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.shadowColor = 'rgba(0,2,8,.9)'; ctx.shadowBlur = 16; ctx.fillText(text, x, y); ctx.restore();
}
