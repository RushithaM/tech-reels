import { ease, lerp, clamp, label, EMBER } from '../../src/stage/stage.js';

/* ---------- 1. Night sea: the Moon, and then no Moon ---------- */
const SEA = `
uniform float uMoon, uFlash, uRing, uStar, uZoom; uniform vec2 uShake;
const float HZ=-.06; const vec2 MC=vec2(0.,.40);
vec3 sky(vec2 p){
  float d=length(p-MC), h=max(p.y-HZ,0.);
  vec3 c=mix(vec3(.010,.018,.040),vec3(.002,.004,.012),smoothstep(0.,.9,h));
  c+=uMoon*(vec3(.030,.046,.090)*exp(-d*2.2)+vec3(.13,.16,.25)*exp(-max(d-.33,0.)*11.)*.55);
  c+=stars(p,mix(.35,1.7,uStar))*smoothstep(0.,.12,h)*(1.-uMoon*smoothstep(.75,.3,d))+milkyway(p)*uStar*smoothstep(0.,.3,h);
  vec4 m=moonDisc(p,MC,.33); c=mix(c,m.rgb*1.15*(1.+uFlash*3.),m.a*uMoon);
  float cl=fbm(p*vec2(1.7,5.)+vec2(uTime*.02,3.)); cl=smoothstep(.5,.85,cl)*smoothstep(-.1,.2,h)*smoothstep(1.,.3,h);
  c=mix(c,vec3(.012,.018,.032)+uMoon*vec3(.12,.15,.22)*exp(-d*2.6),cl*.6);
  float ring=abs(d-.33-uRing*1.5); c+=EMBER*exp(-ring*ring*mix(5000.,300.,uRing))*(1.-uRing)*step(.001,uRing)*1.6;
  return c;
}
float ridge(float x,float s,float a){ return HZ+a*(fbm(vec2(x*s,s))-.28); }
vec3 shade(vec2 p){
  p=p*uZoom+uShake; vec3 c;
  if(p.y>HZ){ c=sky(p); float r=max(ridge(p.x,2.6,.10)*step(.0,abs(p.x)),HZ);
    float land=fill(p.y-r,.0012)*smoothstep(.16,.34,abs(p.x)); c=mix(c,vec3(.004,.006,.012)+uMoon*vec3(.008,.011,.02),land); }
  else {
    float y=HZ-p.y, z=.11/(y+.006); vec2 w=vec2(p.x*z*9.,z*16.);
    float n1=fbm(w*vec2(1.2,1.)+vec2(uTime*.35,uTime*1.1))-.5, n2=fbm(w*vec2(3.1,2.6)-vec2(uTime*.5,-uTime*1.7))-.5;
    vec2 n=vec2(n1*.5+n2*.55,n1*.7+n2*.9); float a=smoothstep(0.,.06,y);
    vec2 r=vec2(p.x+n.x*.34*a,2.*HZ-p.y+abs(n.y)*.75*a+.02*a);
    c=sky(r)*mix(.80,.16,smoothstep(0.,.42,y)); c+=vec3(.002,.005,.010);
    c+=uMoon*vec3(.8,.85,1.)*smoothstep(.16,.36,n2+n1*.5)*smoothstep(.75,.1,y)*exp(-pow(p.x/(.12+y*.34),2.))*.55;
  }
  vec2 b=vec2(-.20,-.155+.005*sin(uTime*1.25)); float yb=b.y-.03-p.y;
  if(yb>0.) c+=EMBER*.55*exp(-pow((p.x-b.x-.03+.016*sin(p.y*130.+uTime*4.))/.022,2.))*exp(-yb*9.)*(.5+.5*noise(vec2(p.x*30.,p.y*120.+uTime*3.)));
  boat(c,p,b,.17,.03*sin(uTime*1.1));
  return c;
}`;

/* ---------- 2. Cutaway of a harbour: the tide shrinks ---------- */
const TIDE = `
uniform float uLevel;
vec3 shade(vec2 p){
  vec3 c=mix(vec3(.010,.020,.042),vec3(.002,.004,.012),smoothstep(0.,1.,p.y))+stars(p,1.5)+milkyway(p)*.9;
  float s=uLevel+.007*sin(p.x*17.+uTime*2.1)+.005*sin(p.x*31.-uTime*2.9);
  float cliff=.30-.10*fbm(vec2(p.y*3.,2.))-.09*fbm(vec2(p.y*11.,8.))+.10*smoothstep(.45,-.9,-p.y+.1)*.0;
  float top=.50+.05*fbm(vec2(p.x*9.,1.)); float rock=min(p.x-cliff,top-p.y);
  float rt=fbm(p*vec2(9.,22.)); vec3 rc=vec3(.020,.026,.040)*(.35+1.5*rt); rc*=mix(1.,.5,smoothstep(.42,.05,p.y+.12*rt));
  rc+=vec3(.05,.07,.10)*exp(-abs(p.x-cliff)*26.)*rt;
  c=mix(c,rc,smoothstep(-.002,.002,rock));
  // pier
  for(int i=0;i<3;i++){ float x=-.52+float(i)*.15; float d=max(abs(p.x-x)-.014,p.y-.44); c=mix(c,vec3(.016,.02,.03)+vec3(.04,.05,.07)*smoothstep(.006,.014,p.x-x)*step(abs(p.x-x),.014),fill(d,.0015)); }
  c=mix(c,vec3(.02,.025,.036),fill(max(abs(p.y-.45)-.018,p.x+.18),.0015));
  float under=s-p.y;
  if(under>0.){
    vec3 w=mix(vec3(.012,.060,.088),vec3(.001,.004,.011),smoothstep(0.,.42,under));
    float ray=pow(fbm(vec2(p.x*5.+p.y*1.4+uTime*.12,uTime*.2)),2.)*exp(-under*3.); w+=vec3(.10,.30,.36)*ray;
    float bed=-.72+.10*fbm(vec2(p.x*4.,5.)); w=mix(w,vec3(.006,.009,.014)*(1.+fbm(p*20.)),smoothstep(0.,-.03,p.y-bed));
    c=mix(c*.06+w*.95,w,smoothstep(0.,.5,under)); }
  c+=vec3(.35,.55,.65)*exp(-abs(under)*330.)*step(p.x,cliff+.01)*.55;
  boat(c,p,vec2(.0,uLevel+.030),.20,.045*sin(uTime*1.9));
  return c;
}`;

/* ---------- 3. Tide pools drying out ---------- */
const POOLS = `
uniform float uWater, uLife;
float ht(vec2 q){ return fbm(q*2.1)+.10*fbm(q*9.); }
vec3 shade(vec2 p){
  float per=1./(1.55-.45*p.y); vec2 q=vec2(p.x*per*2.1,(p.y*per)*2.9)+vec2(2.3,uTime*.10+4.);
  float e=.006,h=ht(q); vec2 g=vec2(ht(q+vec2(e,0))-h,ht(q+vec2(0,e))-h)/e;
  vec3 n=normalize(vec3(-g*.55,1.)); float l=max(dot(n,normalize(vec3(-.55,.6,.35))),0.);
  vec3 rock=vec3(.075,.092,.125)*(.12+1.5*l*l)*(.5+fbm(q*14.)); float wet=smoothstep(.10,.0,h-uWater-.03);
  rock+=vec3(.25,.34,.45)*pow(l,18.)*wet*.8;
  float d=uWater-h, m=smoothstep(0.,.010,d);
  vec2 rp=n.xy*.05+.0035*vec2(sin(q.y*40.+uTime*2.),cos(q.x*38.-uTime*1.6));
  vec3 w=mix(vec3(.016,.080,.100),vec3(.002,.013,.024),smoothstep(0.,.16,d));
  w+=stars(vec2(p.x,-p.y)+rp*.5,1.7)+milkyway(vec2(p.x*1.,.7-p.y)+rp)*.55+vec3(.07,.15,.19)*exp(-d*85.);
  vec3 c=mix(rock,w,m);
  vec2 k=q*7.,id=floor(k),o=hash2(id)*.6+.2; float live=step(.66,hash(id+4.)), r=length(fract(k)-o), a=atan(fract(k).y-o.y,fract(k).x-o.x);
  float die=smoothstep(hash(id+8.)*.75,hash(id+8.)*.75+.22,1.-uLife); float wob=.10*(1.+.35*cos(a*7.+uTime*1.3+hash(id)*6.));
  float inw=smoothstep(.50,.44,ht((id+o)/7.));
  c+=EMBER*live*inw*(1.-die)*(smoothstep(wob,wob*.3,r)*.95+.20*exp(-r*7.));
  c*=mix(.55,1.,uLife); c*=1.-.55*smoothstep(-.1,-.9,p.y);
  return c;
}`;

/* ---------- 4. Earth loses its balance ---------- */
const EARTH = `
uniform float uTilt, uSpin, uIce, uMoon; uniform vec2 uC; uniform float uR;
vec3 shade(vec2 p){
  vec3 c=stars(p,1.5)+milkyway(p*vec2(-1.,1.)+vec2(0.,.35))*.8;
  vec4 m=moonDisc(p,vec2(.40,.80),.075); c=mix(c,m.rgb*1.1,m.a*uMoon); c+=uMoon*vec3(.2,.24,.33)*exp(-length(p-vec2(.40,.80))*14.)*.5;
  vec2 q=(p-uC)/uR; float d=length(q); vec3 sun=normalize(vec3(-.80,.28,.50));
  float rim=max(dot(normalize(vec3(q,.25)),sun),0.);
  c+=vec3(.16,.38,.85)*exp(-max(d-1.,0.)*13.)*step(1.,d)*(.06+.8*rim*rim);
  if(d<1.005){
    float z=sqrt(max(0.,1.-d*d)); vec3 n=vec3(q,z); float s=sin(-uTilt),k=cos(-uTilt);
    vec3 o=vec3(k*n.x+s*n.y,-s*n.x+k*n.y,n.z);  // undo the tilt: o.y is distance from the equator
    float lat=asin(clamp(o.y,-1.,1.)),lon=atan(o.x,o.z)+uSpin; vec2 uv=vec2(.5+lon/6.28318,.5+lat/3.14159);
    vec3 raw=textureLod(uEarthTex,uv,1.).rgb, day=pow(raw,vec3(1.9))*1.9, nx=textureLod(uNightTex,uv,1.).rgb, nt=vec3(smoothstep(.12,.75,min(nx.r,nx.g)))*1.2;
    float al=abs(lat)*57.2958+ (fbm(vec2(lon*3.,lat*5.))-.5)*16.;
    float ocean=smoothstep(1.15,1.45,raw.b/(raw.r+.015));
    day=mix(day,vec3(.30,.19,.095)*(.45+day.g*1.6),uIce*(1.-ocean)*smoothstep(42.,20.,al)*.8);
    day=mix(day,vec3(.80,.88,.98),uIce*smoothstep(54.,61.,al)*.93);
    float cl=smoothstep(.50,.78,fbm(vec2(lon*2.6+uTime*.03,lat*5.)+fbm(vec2(lon*4.,lat*7.))*.9)); day=mix(day,vec3(.85,.9,1.),cl*.6);
    float L=dot(n,sun),li=smoothstep(-.10,.55,L);
    vec3 e=day*li*1.5+nt*vec3(1.1,.62,.28)*smoothstep(.06,-.16,L)*(1.-cl*.6)*1.3;
    vec3 hv=normalize(sun+vec3(0,0,1)); e+=vec3(.6,.72,.85)*pow(max(dot(n,hv),0.),55.)*ocean*(1.-cl)*.55;
    e+=vec3(.14,.36,.85)*pow(1.-z,2.8)*(.05+li)*1.1;
    c=mix(c,e,1.-smoothstep(.997,1.003,d));
  }
  return c;
}`;

const TAU = Math.PI * 2, NOW = 23.4;
const py = (y) => (1 - y) * 960, px = (x) => 540 + x * 960;

export function shots(line) {
  const gone = line('gone').start - 0.12;
  const back = line('awe').start + 0.9;

  const sea = (returning) => ({
    shader: SEA,
    uniforms: ({ t, since }) => {
      const k = t - gone, moon = returning ? ease(back, back + 1.6, t) : k < 0 ? 1 : 1 - ease(0.07, 0.2, k);
      const q = returning ? 0 : k > 0 ? Math.exp(-k * 6) * 0.013 : 0;
      return {
        uMoon: moon, uStar: 1 - moon, uFlash: !returning && k > 0 && k < 0.2 ? 1 - k / 0.2 : 0,
        uRing: !returning && k > 0 ? clamp(k / 1.5) : 0,
        uZoom: returning ? lerp(0.93, 1, ease(0, 5, since)) : k < 0 ? lerp(1, 0.9, ease(0, gone, t)) : lerp(0.9, 0.97, ease(0, 5, k)),
        uShake: [Math.sin(t * 91) * q, Math.cos(t * 77) * q],
      };
    },
  });

  const range = (t) => lerp(0.30, 0.10, ease(line('tides').start + 1.35, line('tides').end - 0.4, t));
  return [
    { start: 0, fadeIn: 0.01, ...sea(false) },
    {
      start: line('tides').start - 0.18, shader: TIDE,
      uniforms: ({ t, since }) => ({ uLevel: 0.07 + range(t) * Math.sin(since * 2.9 + 0.6) }),
      overlay: ({ ctx, t, since }) => {
        const r = range(t), a = ease(0.15, 0.5, since), hi = py(0.07 + r), lo = py(0.07 - r), pct = Math.round((r / 0.30) * 100), x = 905;
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = EMBER; ctx.lineWidth = 5; ctx.shadowColor = EMBER; ctx.shadowBlur = 26;
        for (const y of [hi, lo]) { ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(90 + 820 * ease(0.1, 0.7, since), y); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(x, hi); ctx.lineTo(x, lo); ctx.stroke(); ctx.restore();
        label(ctx, 'High tide', 96, hi - 36, { size: 38, alpha: a }); label(ctx, 'Low tide', 96, lo + 38, { size: 38, alpha: a });
        label(ctx, `${pct}%`, 540, 330, { size: 210, weight: 850, align: 'center', color: EMBER, alpha: a });
        label(ctx, "of today's tide", 540, 465, { size: 50, align: 'center', alpha: a });
      },
    },
    {
      start: line('coast').start - 0.15, shader: POOLS,
      uniforms: ({ p }) => ({ uWater: lerp(0.56, 0.33, ease(0.05, 1, p)), uLife: 1 - ease(0.25, 1, p) }),
    },
    {
      start: line('danger').start - 0.17, fadeOut: 0.5, shader: EARTH,
      uniforms: ({ t, since }) => ({ uTilt: (tilt(t) * Math.PI) / 180, uSpin: -1.1 + since * 0.10, uIce: ease(line('tip').start + 0.8, line('tip').end + 0.3, t), uMoon: 1 - ease(line('tip').start, line('tip').start + 0.6, t), uC: [0, 0.24], uR: lerp(0.34, 0.39, ease(0, 9, since)) }),
      overlay: ({ ctx, t, since }) => {
        const R = lerp(0.34, 0.39, ease(0, 9, since)) * 960, cx = px(0), cy = py(0.24), a = ease(0.5, 1.1, since);
        const pole = (deg, r) => [cx + Math.sin((deg * Math.PI) / 180) * r, cy - Math.cos((deg * Math.PI) / 180) * r];
        const axis = (deg, color, width, glow, dash) => {
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.shadowColor = color; ctx.shadowBlur = glow; ctx.setLineDash(dash);
          for (const s of [0, 180]) { ctx.beginPath(); ctx.moveTo(...pole(deg + s, R + 4)); ctx.lineTo(...pole(deg + s, R + 4 + 100 * a)); ctx.stroke(); } ctx.restore();
        };
        const now = tilt(t), moved = ease(1.5, 5, now - NOW);
        axis(NOW, `rgba(255,255,255,${0.6 * moved})`, 4, 0, [10, 14]); axis(now, EMBER, 9, 34, []);
        if (moved > 0) { ctx.save(); ctx.globalAlpha = moved; ctx.strokeStyle = EMBER; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, R + 80, ((NOW - 90) * TAU) / 360, ((now - 90) * TAU) / 360); ctx.stroke(); ctx.restore(); }
        const m = ease(line('tip').start + 0.5, line('tip').start + 1, t);
        label(ctx, "Earth's tilt today: 23.4°", 470, 205, { size: 48, align: 'center', alpha: a * (1 - m) });
        label(ctx, 'Millions of years later', 470, 205, { size: 48, align: 'center', alpha: m });
      },
    },
    { start: line('awe').start - 0.25, fadeIn: 0.5, fadeOut: 0.01, ...sea(true) },
  ];
  function tilt(t) {
    const s = line('tip'), k = ease(s.start + 0.7, s.end + 0.2, t);
    return NOW + k * 10 + Math.sin(t * 2.2) * 0.35 * ease(s.start, s.start + 1, t);
  }
}
