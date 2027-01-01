import { ease, lerp, clamp, label, font, EMBER, W } from '../../src/stage/stage.js';

/* 1. Falling into Jupiter */
const POV = `
uniform float uDeep;
vec3 shade(vec2 p){
  vec2 q=p-vec2(.03*sin(uTime*2.3),.18+.03*cos(uTime*1.7)); float a=.12*sin(uTime*.9); q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
  vec3 hi=mix(vec3(.46,.27,.14),vec3(.26,.055,.015),uDeep), lo=mix(vec3(.085,.035,.025),vec3(.018,.004,.005),uDeep);
  vec3 c=lo*.35; float tt=uTime*.55;
  for(int j=8;j>=0;j--){ float k=(float(j)+1.-fract(tt*3.))/9.; float id=float(j)+floor(tt*3.);
    vec2 u=q*(k*7.+.25)+hash2(vec2(id,3.))*30.; float n=fbm(u*.8+fbm(u*.5)*1.4), hole=smoothstep(.0,.55,length(q)*(k*3.+.5));
    float al=smoothstep(.40,.72,n)*smoothstep(0.,.18,k)*smoothstep(1.,.75,k)*mix(.25,1.,hole);
    vec3 cc=mix(lo,hi,smoothstep(.4,.85,n+.25*noise(u*2.)))*mix(1.15,.45,k); c=mix(c,cc,al*.85); }
  float fl=step(.90,hash(vec2(floor(uTime*9.),2.)))*uDeep; c+=vec3(.55,.65,1.)*fl*exp(-length(q-vec2(.2,.1))*3.)*1.3;
  float st=pow(noise(vec2(atan(q.y,q.x)*60.,length(q)*3.-uTime*22.)),9.); c+=vec3(1.,.85,.65)*st*smoothstep(.15,.7,length(q))*.55;
  vec2 v=abs(p-vec2(0.,-.02))-vec2(.36,.74); float vis=length(max(v,0.))+min(max(v.x,v.y),0.)-.16;
  c*=1.-smoothstep(-.10,.0,vis)*.45; c+=vec3(.25,.30,.38)*exp(-abs(vis+.02)*70.)*.35;
  return mix(c,vec3(.008,.009,.012),smoothstep(-.004,.004,vis));
}`;

/* 2. A 3D city and something falling */
const CITY = `
uniform float uT, uFall, uBlast;
float H(vec2 c){ float h=hash(c+.5); return abs(c.x)<1.?0.:(.6+3.4*h*h*h+ 1.9*step(.90,h))*(.55+.07*min(abs(c.x),9.)); }
vec3 shade(vec2 p){
  float sh=uBlast>0.?exp(-uBlast*2.2)*.02:0.; p+=sh*vec2(sin(uTime*95.),cos(uTime*83.));
  vec3 ro=vec3(.5,2.15,uT*.55), rd=normalize(vec3(p.x+.03*sin(uTime*.4),p.y*.95-.02,1.25));
  vec2 mp=mix(vec2(.50,1.05),vec2(.06,.10),uFall); vec2 dir=normalize(vec2(.44,.95)); vec2 m=p-mp; float along=dot(m,dir), side=abs(dot(m,vec2(-dir.y,dir.x)));
  float glow=mix(.25,1.5,uFall)*(uBlast>0.?exp(-uBlast*1.6)*2.2:1.);
  vec3 sky=mix(vec3(.030,.045,.085),vec3(.003,.006,.016),smoothstep(-.1,.9,p.y))+stars(p,1.)+EMBER*.20*glow*exp(-length(m)*3.6);
  if(uBlast<=0.){ sky+=vec3(1.,.55,.2)*exp(-side*mix(70.,38.,uFall))*exp(-max(along,0.)*3.)*step(0.,along)*1.7+vec3(1.,.9,.7)*exp(-length(m)*mix(60.,26.,uFall))*3.; }
  float t=0.; vec3 c=sky; float hitT=1e3; vec2 cell=floor(ro.xz), st=sign(rd.xz), inv=1./abs(rd.xz);
  vec2 tm=(st*(cell-ro.xz)+.5+.5*st)*inv; vec3 N=vec3(0),P=vec3(0);
  for(int i=0;i<54;i++){ float h=H(cell); if(h>0.){ vec3 mn=vec3(cell.x+.10,0.,cell.y+.10),mx=vec3(cell.x+.90,h,cell.y+.90); vec3 a=(mn-ro)/rd,b=(mx-ro)/rd,lo=min(a,b),hi=max(a,b); float n=max(lo.x,max(lo.y,lo.z)),f=min(hi.x,min(hi.y,hi.z));
      if(n<f&&n>0.){ hitT=n; P=ro+rd*n; N=lo.x>lo.y&&lo.x>lo.z?vec3(-sign(rd.x),0,0):lo.y>lo.z?vec3(0,1,0):vec3(0,0,-1); break; } }
    if(tm.x<tm.y){ tm.x+=inv.x; cell.x+=st.x; } else { tm.y+=inv.y; cell.y+=st.y; } }
  float gT=-ro.y/rd.y; vec3 L=normalize(vec3(mp.x*.8,.55,1.));
  if(hitT<900.){ vec2 w=abs(N.x)>.5?P.zy:P.xy; vec2 g=w*vec2(9.,11.),id=floor(g),f=fract(g); float lit=step(.62,hash(id+cell*7.3))*step(.22,f.x)*step(f.x,.78)*step(.25,f.y)*step(f.y,.75);
    float far=exp(-hitT*.05); c=vec3(.012,.016,.026)*(1.+N.y*2.)+EMBER*.13*glow*max(dot(N,L),0.)+EMBER*.07*glow*max(N.x*-sign(p.x),0.);
    if(N.y<.5) c+=mix(vec3(1.,.62,.28),vec3(.55,.72,1.),step(.8,hash(id+3.)))*lit*.75*mix(.5,1.,far)*(1.-smoothstep(.25,.3,uBlast)); }
  else if(gT>0.){ hitT=gT; P=ro+rd*gT; float car=P.z*1.3; c=vec3(.010,.012,.018)+EMBER*.10*glow*exp(-abs(P.x-.5-mp.x)*1.5);
    float l1=exp(-pow((P.x-.15)*14.,2.)),l2=exp(-pow((P.x-.85)*14.,2.)); float s1=smoothstep(.80,.9,fract(car*.5+uTime*.9)),s2=smoothstep(.80,.9,fract(car*.5-uTime*.8)); if(uBlast<=0.) c+=(vec3(1.,.9,.7)*l1*s1+vec3(1.,.08,.04)*l2*s2)*1.5*exp(-gT*.05); }
  float fog=1.-exp(-hitT*.045); c=mix(c,vec3(.016,.024,.045)+EMBER*.035*glow,hitT>900.?0.:fog);
  if(uBlast>0.){ float front=34.*exp(-uBlast*1.15)+.6; vec3 q=ro+rd*min(hitT,front+6.); float n=fbm(vec2(q.x*.5+uTime*.3,q.y*.7-uTime*1.1)+fbm(p*4.-uTime*.6)*1.5);
    float top=3.5+6.*(1.-exp(-uBlast*2.))*(.5+n); float dust=smoothstep(front-1.,front+5.,hitT)*smoothstep(top,top*.35,q.y); vec3 dc=mix(vec3(.16,.035,.012),vec3(1.7,.72,.22),smoothstep(.35,.8,n))*mix(1.2,.55,smoothstep(0.,1.6,uBlast));
    c=mix(c,dc,dust); c+=vec3(1.,.85,.65)*exp(-uBlast*6.)*3.+EMBER*exp(-length(p-vec2(.06,.05))*2.2)*exp(-uBlast*1.1)*1.6; }
  return c;
}`;

/* 3. True-scale size comparison */
const SIZE = `
uniform vec3 uB0,uB1,uB2,uB3; uniform float uGround;
vec4 ball(vec2 p,vec3 b,int k){
  vec2 q=(p-b.xy)/b.z; float d=length(q),w=1.6/(uRes.y*b.z); if(d>1.+w||b.z<.0006) return vec4(0);
  float z=sqrt(max(0.,1.-d*d)); vec3 n=vec3(q,z),c; float li=smoothstep(-.15,.9,dot(n,normalize(vec3(-.6,.5,.65)))); float lon=atan(n.x,n.z)+uTime*.12,lat=asin(clamp(n.y,-1.,1.)); vec2 uv=vec2(.5+lon/6.28318,.5+lat/3.14159); float lod=clamp(log2(.35/b.z)+.5,0.,9.);
  if(k==0) c=pow(textureLod(uMoonTex,uv,lod).rgb,vec3(1.8))*1.5*li;
  else if(k==1){ c=pow(textureLod(uEarthTex,uv,lod).rgb,vec3(1.8))*2.1*li; c+=vec3(.14,.36,.85)*pow(1.-z,2.5)*(.1+li); }
  else if(k==2){ float y=lat*6.5+(fbm(vec2(lon*3.,lat*16.))-.5)*.75; float s=.5+.5*sin(y*2.6+1.5*sin(y*.9)); c=mix(vec3(.42,.20,.10),vec3(.92,.76,.56),s); c=mix(c,vec3(.70,.38,.20),smoothstep(.55,.8,fbm(vec2(lon*5.+y,lat*26.)))*.6);
    vec2 sp=vec2((mod(lon+.2,6.28318)-1.1)*1.0,(lat+.36)*2.1); c=mix(c,vec3(.72,.20,.08),smoothstep(.24,.14,length(sp))); c=pow(c,vec3(1.5))*1.25*li; }
  else { float g=fbm(vec2(lon*11.,lat*11.)+uTime*.1),g2=fbm(vec2(lon*40.,lat*40.)); c=mix(vec3(1.,.28,.03),vec3(1.9,1.05,.35),g*.8+g2*.5)*mix(.40,1.15,pow(z,.6)); }
  return vec4(c,1.-smoothstep(1.-w,1.+w,d));
}
vec3 shade(vec2 p){
  vec3 c=stars(p,1.)+milkyway(p)*.6; float ds=length(p-uB3.xy)-uB3.z; c+=EMBER*exp(-max(ds,0.)*6.)*.8*smoothstep(.1,.35,uB3.z);
  vec4 b=ball(p,uB3,3); c=mix(c,b.rgb,b.a); b=ball(p,uB2,2); c=mix(c,b.rgb,b.a); b=ball(p,uB1,1); c=mix(c,b.rgb,b.a); b=ball(p,uB0,0); c=mix(c,b.rgb,b.a);
  return c;
}`;

const NIGHT = `
uniform float uWarm;
vec3 shade(vec2 p){ vec3 c=mix(vec3(.014,.020,.045),vec3(.003,.005,.014),smoothstep(-.6,1.,p.y)); c=mix(c,vec3(.050,.022,.085)*(1.15-.5*p.y),uWarm); return c+stars(p,1.2)*smoothstep(-.3,.2,p.y)+milkyway(p)*.45; }`;
const ROOM = `
vec3 shade(vec2 p){ vec3 c=vec3(.004,.006,.012)+vec3(.05,.07,.13)*exp(-length((p-vec2(0.,.15))*vec2(1.2,.8))*1.7);
  for(int i=0;i<9;i++){ vec2 o=(hash2(vec2(i,7.))-.5)*vec2(1.3,2.2)+.03*sin(uTime*.3+float(i)); float r=.04+.07*hash(vec2(i,2.)),d=length(p-o); c+=mix(EMBER,vec3(.3,.45,1.),step(.5,hash(vec2(i,5.))))*smoothstep(r,r*.85,d)*.035; } return c; }`;

const num = (v) => Math.round(v).toLocaleString('en-US');
function tag(ctx, n, name, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = font(44, 750); const w = ctx.measureText(name).width, x = (W - w - 92) / 2;
  ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 20; ctx.fillStyle = EMBER; ctx.beginPath(); ctx.arc(x + 34, 180, 34, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#120600'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(44, 850); ctx.fillText(n, x + 34, 183);
  ctx.shadowBlur = 20; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = font(44, 750); ctx.fillText(name, x + 92, 183); ctx.restore();
}

export function shots(line, timeline) {
  const at = (id) => (id === 'pov' ? 0 : line(id).start - 0.3), hit = line('city').end + 0.45, drop = line('race').start + 1.5;
  const make = (n, id, name, shot) => ({ start: at(id), ...shot, overlay: (c) => { shot.overlay?.(c); tag(c.ctx, n, name, 1); } });
  const R = [1737, 6371, 69911, 695700], NAMES = ['Moon', 'Earth', 'Jupiter', 'Sun'], X = [0]; for (let i = 1; i < 4; i++) X[i] = X[i - 1] + 2.1 * Math.sqrt(R[i - 1] * R[i]);
  const hot = line('size').words.filter((w) => w.hot).map((w) => w.start);
  const view = (t) => { let k = 0; for (let i = 1; i < 4; i++) k += ease(hot[i] - 0.45, hot[i] + 0.3, t); const i = Math.min(2, Math.floor(k)), f = k - i; const r = Math.exp(lerp(Math.log(R[i]), Math.log(R[i + 1]), f)); const s = 0.37 / r, g = (r / R[i] - 1) / (R[i + 1] / R[i] - 1); return { s, x: lerp(X[i], X[i + 1], g), k }; };
  return [
    make(1, 'pov', "You're inside it", {
      fadeIn: 0.01, shader: POV, uniforms: ({ p }) => ({ uDeep: p }),
      overlay: ({ ctx, p, t }) => {
        const j = Math.sin(t * 40) * 1.5, row = (k, v, x, al) => { label(ctx, k, x, 300 + j, { size: 32, align: al, alpha: 0.8 }); label(ctx, v, x, 356 + j, { size: 58, weight: 800, align: al, color: '#fff' }); };
        row('Depth', `${num(150 * p)} km`, 165, 'left'); row('Pressure', `${num(1 + 21 * p)}x`, 915, 'right'); row('Heat', `${num(-108 + 261 * p)}°C`, 540, 'center');
      },
    }),
    make(2, 'city', '3D disaster scene', { shader: CITY, uniforms: ({ t, since }) => ({ uT: since, uFall: ease(at('city') - 0.5, hit, t) ** 1.6, uBlast: Math.max(0, t - hit) }) }),
    make(3, 'size', 'Size comparison', {
      shader: SIZE, uniforms: ({ t }) => { const v = view(t); return Object.fromEntries(R.map((r, i) => [`uB${i}`, [(X[i] - v.x) * v.s + 0.08, -0.22 + r * v.s, r * v.s]])); },
      overlay: ({ ctx, t }) => { const v = view(t), i = Math.round(v.k), a = 1 - ease(0.1, 0.4, Math.abs(v.k - i)); label(ctx, NAMES[i], 540, 310, { size: 96, weight: 850, align: 'center', alpha: a }); label(ctx, `${num([3475, 12742, 139822, 1391400][i])} km wide`, 540, 385, { size: 44, align: 'center', alpha: a }); },
    }),
    make(4, 'race', 'Physics race', {
      shader: NIGHT, uniforms: () => ({ uWarm: 0 }),
      overlay: ({ ctx, t }) => {
        const T = t - drop, floor = 1120, top = 420, H = 10, scale = (floor - top) / H;
        const pos = (g, s) => { if (s <= 0) return [H, 0]; const d = Math.sqrt((2 * H) / g); if (s < d) return [H - 0.5 * g * s * s, 0]; s -= d; let v = g * d * 0.55, n = 1; while (v > 0.35) { const f = (2 * v) / g; if (s < f) return [v * s - 0.5 * g * s * s, n]; s -= f; v *= 0.55; n++; } return [0, n]; };
        [['Moon', 1.62, '#c9d2e2'], ['Earth', 9.81, '#5aa2ff'], ['Jupiter', 24.79, EMBER]].forEach(([name, g, col], i) => {
          const x = 220 + i * 320, d = Math.sqrt((2 * H) / g), r = 46;
          ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 3; for (let m = 0; m <= 10; m += 2) { ctx.beginPath(); ctx.moveTo(x - 110, floor - m * scale); ctx.lineTo(x - 82, floor - m * scale); ctx.stroke(); }
          ctx.fillStyle = col; ctx.globalAlpha = 0.9; ctx.fillRect(x - 130, floor, 260, 10); ctx.restore();
          const since = T - d; if (since > 0 && since < 0.7) { ctx.save(); ctx.globalAlpha = 1 - since / 0.7; ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(x, floor, 60 + since * 190, 10 + since * 34, 0, Math.PI, 0); ctx.stroke(); for (let k = 0; k < 14; k++) { const a = Math.PI * (1 + (k + 0.5) / 14), q = since * (260 + ((k * 73) % 90)); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + Math.cos(a) * q, floor + Math.sin(a) * q + since * since * 420, 7, 0, 7); ctx.fill(); } ctx.restore(); }
          for (let k = 14; k >= 0; k--) { const [h] = pos(g, T - k * 0.016), y = floor - h * scale - r; ctx.save(); ctx.globalAlpha = k ? 0.10 * (1 - k / 15) + 0.02 : 1; if (!k) { ctx.shadowColor = col; ctx.shadowBlur = 50; } const gr = ctx.createRadialGradient(x - 15, y - 18, 4, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, col); gr.addColorStop(1, '#10131c'); ctx.fillStyle = k ? col : gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); }
          label(ctx, name, x, floor + 52, { size: 44, align: 'center', weight: 750 }); label(ctx, `${clamp(T, 0, d).toFixed(2)} s`, x, 320, { size: 58, align: 'center', weight: 800, color: T >= d ? col : '#fff' });
        });
      },
    }),
    make(5, 'toon', 'Funny cartoon', {
      shader: NIGHT, uniforms: () => ({ uWarm: 1 }),
      overlay: ({ ctx, t, since }) => {
        const go = line('toon').words.find((w) => w.hot).start - 0.9, k = t - go, free = Math.max(0, k), panic = ease(0.25, 0.5, k);
        const P = (fn, fill, stroke, lw = 9) => { ctx.beginPath(); fn(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(); } }, INK = '#1d1230';
        P(() => ctx.ellipse(540, 1900, 1100, 810, 0, 0, 7), '#8d86b8'); P(() => ctx.ellipse(540, 1925, 1100, 810, 0, 0, 7), '#6f689c');
        for (const [x, y, r] of [[180, 1210, 70], [860, 1190, 90], [700, 1500, 120], [250, 1560, 90]]) { P(() => ctx.ellipse(x, y, r, r * 0.32, 0, 0, 7), '#575083'); P(() => ctx.ellipse(x, y + 8, r * 0.9, r * 0.24, 0, 0, 7), '#4a4374'); }
        const hop = Math.abs(Math.sin(t * 13)) * 26 * panic, bx = 430, by = 1000 - hop + Math.sin(t * 3) * 5, hand = [lerp(640, 700, panic), by + lerp(-90, -260, panic)];
        const ex = 720 + Math.sin(t * 1.8) * 22 + free * 30, ey = 560 - free * free * 62 - free * 40, er = 130 * (1 - Math.min(0.35, free * 0.1));
        const sx = k > 0 ? ex - 30 * Math.sin(t * 7) : hand[0], sy = k > 0 ? ey + er + 230 : hand[1];
        P(() => { ctx.moveTo(ex, ey + er); ctx.quadraticCurveTo(ex + 40 * Math.sin(t * 4), (ey + er + sy) / 2, sx, sy); }, null, '#fff', 6);
        ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fillStyle = '#3d8bff'; ctx.fill(); ctx.clip(); ctx.translate(ex, ey); ctx.scale(er / 130, er / 130);
        P(() => { ctx.moveTo(-120, -60); ctx.quadraticCurveTo(-40, -130, 10, -60); ctx.quadraticCurveTo(0, 0, -50, 0); ctx.quadraticCurveTo(-20, 50, -50, 100); ctx.quadraticCurveTo(-110, 40, -120, -60); }, '#62d08a'); P(() => ctx.ellipse(85, 10, 50, 75, 0.3, 0, 7), '#62d08a'); P(() => ctx.ellipse(0, -128, 70, 26, 0, 0, 7), '#fff'); P(() => ctx.ellipse(50, 30, 150, 150, 0, 0, 7), 'rgba(0,0,0,0)'); ctx.restore();
        P(() => ctx.arc(ex, ey, er, 0, 7), null, INK, 10);
        const limb = (...a) => { P(() => { ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(...a.slice(2)); }, null, INK, 86); P(() => { ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(...a.slice(2)); }, null, '#f4efe6', 66); };
        limb(bx - 50, by + 130, bx - 66, by + 190, bx - 64, 1210 - hop * 0.6); limb(bx + 50, by + 130, bx + 66, by + 190, bx + 64, 1210 - hop * 0.6);
        P(() => ctx.roundRect(bx - 130, by - 90, 260, 230, 60), '#c9c2d6', INK); P(() => ctx.roundRect(bx - 105, by - 80, 210, 250, 80), '#f4efe6', INK); P(() => ctx.roundRect(bx - 52, by + 30, 104, 62, 14), EMBER, INK, 7);
        limb(bx - 90, by - 20, bx - 190, by + lerp(40, -60, panic), bx - lerp(150, 215, panic), by + lerp(110, -210, panic)); limb(bx + 90, by - 20, bx + 190, by + lerp(20, -60, panic), ...hand);
        P(() => ctx.arc(bx, by - 215, 172, 0, 7), '#f4efe6', INK); P(() => ctx.roundRect(bx - 130, by - 315, 260, 210, 96), '#2b2150', INK);
        const lx = clamp((ex - bx) / 400, -1, 1) * 22, ly = clamp((ey - by + 215) / 500, -1, 1) * 24, blink = since % 1.9 < 0.1 && !panic ? 0.1 : 1, e = lerp(34, 48, panic);
        for (const s of [-1, 1]) { P(() => ctx.ellipse(bx + s * 54, by - 228, e, e * blink, 0, 0, 7), '#fff'); P(() => ctx.ellipse(bx + s * 54 + lx, by - 228 + ly, lerp(18, 12, panic), lerp(18, 12, panic) * blink, 0, 0, 7), '#120a24'); }
        P(() => { if (panic > 0.3) ctx.ellipse(bx, by - 145, 26, 30 * panic * (0.8 + 0.2 * Math.sin(t * 20)), 0, 0, 7); else ctx.arc(bx, by - 172, 24, 0.2, Math.PI - 0.2); }, panic > 0.3 ? '#ff5d5d' : null, '#fff', 8);
        P(() => { ctx.arc(bx, by - 215, 150, 3.6, 4.2); }, null, 'rgba(255,255,255,.55)', 12);
        if (panic) for (const s of [-1, 1]) P(() => { ctx.moveTo(bx + s * 185, by - 340); ctx.lineTo(bx + s * 225, by - 385); ctx.moveTo(bx + s * 205, by - 290); ctx.lineTo(bx + s * 260, by - 305); }, null, EMBER, 12);
      },
    }),
    make(6, 'chat', 'Chat thriller', {
      fadeOut: 0.3, shader: ROOM,
      overlay: ({ ctx, t }) => {
        const c0 = line('chat').start, buzz = [0.75, 2.0, 3.1].reduce((s, d) => { const q = t - c0 - d; return s + (q > 0 && q < 0.35 ? Math.sin(q * 130) * 9 * (1 - q / 0.35) : 0); }, 0);
        ctx.save(); ctx.translate(buzz, 0); ctx.shadowColor = 'rgba(70,110,220,.45)'; ctx.shadowBlur = 90; ctx.fillStyle = '#0c0f18'; ctx.beginPath(); ctx.roundRect(150, 290, 780, 900, 64); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#2c3346'; ctx.lineWidth = 6; ctx.stroke();
        label(ctx, '3:00', 215, 345, { size: 36, weight: 700 }); ctx.fillStyle = EMBER; ctx.beginPath(); ctx.arc(250, 440, 42, 0, 7); ctx.fill(); label(ctx, '?', 250, 443, { size: 48, weight: 850, align: 'center', color: '#120600' }); label(ctx, 'You', 318, 422, { size: 46, weight: 800 }); label(ctx, 'Sent tomorrow, 3:00', 318, 468, { size: 30, color: '#9aa6c0' });
        ctx.fillStyle = '#232a3b'; ctx.fillRect(180, 515, 720, 3);
        const say = (d, y, text, mine) => { const a = t - c0 - d; if (a < 0) return; const s = 1 + 0.25 * Math.exp(-a * 12) - 0.25 * Math.exp(-a * 26); ctx.font = font(44, 600); const w = ctx.measureText(text).width + 72, x = mine ? 890 - w : 190; ctx.save(); ctx.globalAlpha = clamp(a * 10); ctx.translate(mine ? 890 : 190, y); ctx.scale(s, s); ctx.translate(mine ? -890 : -190, -y); ctx.fillStyle = mine ? '#28406e' : '#242b3c'; ctx.beginPath(); ctx.roundRect(x, y - 48, w, 96, 40); ctx.fill(); label(ctx, text, x + 36, y + 2, { size: 44, weight: 600 }); ctx.restore(); };
        say(0.75, 610, "Don't look outside."); say(1.45, 735, 'Who is this??', true); say(2.0, 860, "You. Don't wake them."); say(3.1, 985, 'It can hear you typing.');
        if (t - c0 > 3.7) { ctx.fillStyle = '#242b3c'; ctx.beginPath(); ctx.roundRect(190, 1055, 150, 76, 38); ctx.fill(); for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * Math.max(0, Math.sin(t * 8 - i))})`; ctx.beginPath(); ctx.arc(232 + i * 33, 1093, 9, 0, 7); ctx.fill(); } }
        ctx.restore();
      },
    }),
  ];
}
