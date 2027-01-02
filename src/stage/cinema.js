// The house look. Every 3D reel goes through this file, so these five things are always on:
// 1 procedural noise   2 normal + roughness maps   3 HDR sky light + shadows
// 4 volumetric light + particles   5 filmic grade + motion blur
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/* ---------- 1. Procedural noise (tiles seamlessly) ---------- */
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, period, seed = 1) {
  const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (n) => ((n % period) + period) % period;
  const p = hash(m(X), m(Y), seed), q = hash(m(X + 1), m(Y), seed), r = hash(m(X), m(Y + 1), seed), s = hash(m(X + 1), m(Y + 1), seed); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}
export function fbm(x, y, period, octaves = 5, seed = 1) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < octaves; i++) { s += a * noise(x, y, period, seed + i); n += a; x *= 2; y *= 2; period *= 2; a *= 0.5; } return s / n; }

/* ---------- 2. Normal + roughness maps, made from a height field ---------- */
export function texture(data, w, h, color = false) { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
export function normalFrom(height, w, h, strength) {
  const d = new Uint8Array(w * h * 4), H = (x, y) => height[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (H(x - 1, y) - H(x + 1, y)) * strength, b = (H(x, y - 1) - H(x, y + 1)) * strength, l = 1 / Math.hypot(a, b, 1), i = (y * w + x) * 4; d[i] = (a * l * 0.5 + 0.5) * 255; d[i + 1] = (b * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = 255; }
  return texture(d, w, h);
}
// f(u, v) returns { h: height 0..1, r: roughness 0..1, c: optional [r,g,b] 0..1 }
export function surface(w, h, strength, f) {
  const H = new Float32Array(w * h), R = new Uint8Array(w * h * 4); let C = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = f(x / w, y / h), i = y * w + x; H[i] = o.h; R[i * 4] = R[i * 4 + 1] = R[i * 4 + 2] = Math.max(0, Math.min(1, o.r)) * 255; R[i * 4 + 3] = 255; if (o.c) { C ??= new Uint8Array(w * h * 4); for (let k = 0; k < 3; k++) C[i * 4 + k] = Math.max(0, Math.min(1, o.c[k])) * 255; C[i * 4 + 3] = 255; } }
  return { normalMap: normalFrom(H, w, h, strength), roughnessMap: texture(R, w, h), ...(C && { map: texture(C, w, h, true) }) };
}
let grain;
// The default material: nothing in a scene is perfectly smooth or evenly shiny.
export function std(color, { bump = 0.5, tile = 2, physical = false, ...o } = {}) {
  grain ??= surface(256, 256, 2.2, (u, v) => { const a = fbm(u * 8, v * 8, 8, 5, 3), b = fbm(u * 40, v * 40, 40, 2, 9); return { h: a * 0.6 + b * 0.5, r: 0.62 + 0.55 * (a - 0.2) }; });
  const clone = (t) => { const c = t.clone(); c.repeat.set(tile, tile); c.needsUpdate = true; return c; };
  return new (physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color, roughness: 0.85, normalMap: clone(grain.normalMap), normalScale: new THREE.Vector2(bump, bump), roughnessMap: clone(grain.roughnessMap), ...o });
}

/* ---------- 3. HDR sky: one sky both fills the background and lights the scene ---------- */
const NOISE3 = `
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float f3(vec3 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }`;
const SKY = `${NOISE3}
uniform vec3 zenith,horizon,warm,moonDir,cityGlow; uniform float time,cloud,stars,softbox;
vec3 sky(vec3 n,float crisp){
  float y=max(n.y,0.), f=smoothstep(.35,-1.,n.z);
  vec3 c=mix(horizon,zenith,pow(y,.42))+warm*f*(exp(-y*8.)*.62+exp(-y*3.)*.20);
  vec3 g=n*190.,i=floor(g); float s=h13(i); c+=crisp*stars*step(.9968,s)*smoothstep(.45,.05,length(fract(g)-.5))*vec3(.8,.88,1.)*smoothstep(.12,.5,y)*(s-.9968)*600.;
  vec2 q=n.xz/(y+.18); float a=f3(vec3(q*1.15+time*.012,time*.01)), b=f3(vec3(q*3.1+a*1.6,4.+time*.01)), d=smoothstep(.50-.22*cloud,.80-.10*cloud,a*.72+b*.34)*smoothstep(.02,.20,y)*min(1.,cloud*1.6);
  float md=max(dot(n,moonDir),0.); vec3 lit=horizon*1.1+warm*f*(.50*exp(-y*3.2)+.10)+vec3(.55,.66,.95)*(.05+.9*pow(md,8.));
  c=mix(c,lit*(.35+1.0*smoothstep(.35,.75,b)),d*.82);
  c+=vec3(.85,.92,1.1)*(smoothstep(.99955,.99968,md)*38.+pow(md,900.)*1.6+pow(md,60.)*.10)*(1.-d*.85);
  if(softbox>0.){ vec3 L=normalize(vec3(-.75,.5,.55)),R=normalize(vec3(.9,.25,.3)),T=vec3(0.,1.,0.); c+=softbox*(smoothstep(.80,.90,dot(n,L))*vec3(1.,.97,.92)*3.+smoothstep(.90,.95,dot(n,R))*vec3(.86,.94,1.)*2.+smoothstep(.86,.95,dot(n,T))*1.4); }
  if(n.y<0.) c=mix(c,cityGlow*(.35+.65*n3(n*9.)),smoothstep(0.,-.10,n.y));
  return c; }`;

/* ---------- 4. Volumetric light: marched through drifting haze, with real shadows from the Moon ---------- */
const LN = 8, BN = 6;
const LIGHTS = `uniform vec4 lamp[${LN}]; uniform vec3 lampColor; uniform vec4 beam[${BN}]; uniform vec3 beamDir[${BN}];`;
const LAMPLIGHT = `
vec3 lampsAt(vec3 p,vec3 rd){ vec3 s=vec3(0.);
  for(int i=0;i<${LN};i++){ vec3 d=p-lamp[i].xyz; float q=dot(d,d); float c=-d.y/sqrt(q+1e-4); s+=lampColor*lamp[i].w*(smoothstep(.55,.98,c)+.05)/(q*.55+.6); }
  for(int i=0;i<${BN};i++){ vec3 d=p-beam[i].xyz; float q=dot(d,d),l=sqrt(q+1e-4),c=dot(d/l,beamDir[i]); float ph=.35+1.6*pow(max(-dot(rd,beamDir[i]),0.),5.); s+=vec3(1.,.90,.74)*beam[i].w*smoothstep(.90,.992,c)*ph/(q*.16+1.2); }
  return s; }`;

export function createCinema(renderer, scene, camera, moon, { width = 1080, height = 1920, mood = {} } = {}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const V = (a) => new THREE.Vector3(...a), FLAT = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';

  const skyU = { zenith: { value: V(mood.zenith ?? [0.0035, 0.007, 0.020]) }, horizon: { value: V(mood.horizon ?? [0.026, 0.034, 0.070]) }, warm: { value: V(mood.warm ?? [0.62, 0.19, 0.06]) }, cityGlow: { value: V(mood.cityGlow ?? [0.09, 0.052, 0.032]) }, moonDir: { value: V([0.4, 0.75, 0.35]).normalize() }, time: { value: 0 }, cloud: { value: mood.cloud ?? 0.62 }, stars: { value: mood.stars ?? 1 }, softbox: { value: mood.softbox ?? 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; ${SKY} void main(){ gl_FragColor=vec4(sky(normalize(d),1.),1.); }` })); dome.renderOrder = -1; scene.add(dome);
  const pano = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter }), panoQuad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: FLAT, fragmentShader: `varying vec2 v; ${SKY} void main(){ float a=(v.x-.5)*6.28318,b=(v.y-.5)*3.14159; gl_FragColor=vec4(sky(vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b)),0.),1.); }` })), pmrem = new THREE.PMREMGenerator(renderer); let env = null;
  function relight() { skyU.moonDir.value.copy(moon.position).sub(moon.target.position).normalize(); renderer.setRenderTarget(pano); panoQuad.render(renderer); renderer.setRenderTarget(null); pano.texture.mapping = THREE.EquirectangularReflectionMapping; env?.dispose(); env = pmrem.fromEquirectangular(pano.texture); scene.environment = env.texture; }

  const lightU = { lamp: { value: Array.from({ length: LN }, () => new THREE.Vector4()) }, lampColor: { value: new THREE.Vector3(1, 0.56, 0.25) }, beam: { value: Array.from({ length: BN }, () => new THREE.Vector4()) }, beamDir: { value: Array.from({ length: BN }, () => new THREE.Vector3(0, 0, 1)) } };
  // floating dust that brightens where light falls on it
  const N = 1500, pg = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), sd = new Float32Array(N); for (let i = 0; i < N; i++) { pos[i * 3] = hash(i, 1, 5) * 16; pos[i * 3 + 1] = hash(i, 2, 5) * 16; pos[i * 3 + 2] = hash(i, 3, 5) * 16; sd[i] = hash(i, 4, 5); } pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('sd', new THREE.BufferAttribute(sd, 1));
  const moteU = { ...lightU, time: { value: 0 }, eye: { value: new THREE.Vector3() }, lift: { value: 0 }, amount: { value: 1 }, span: { value: mood.moteSpan ?? 16 }, big: { value: mood.moteSize ?? 1 }, moteTint: { value: V(mood.moteTint ?? [0.05, 0.065, 0.1]) } }, motes = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: moteU,
    vertexShader: `attribute float sd; uniform float time,lift,amount; uniform vec3 eye,moteTint; uniform float span,big; varying vec3 c; ${LIGHTS}${LAMPLIGHT} void main(){ vec3 p=position*span/16.+vec3(sin(time*.35+sd*40.)*.5+time*.10,sin(time*.28+sd*70.)*.35-time*.04+lift*(.5+sd),cos(time*.31+sd*55.)*.5); vec3 o=eye-vec3(span*.5); p=mod(p-o,span)+o; vec3 rd=normalize(p-eye); vec4 m=viewMatrix*vec4(p,1.); float z=-m.z; c=(lampsAt(p,rd)*.55+moteTint)*amount*(.3+sd)*smoothstep(.5,1.6,z)*smoothstep(span*.5,span*.3125,z)*step(.02,p.y); gl_Position=projectionMatrix*m; gl_PointSize=clamp((5.+14.*sd*sd)*big*span/16./z,1.5,15.); }`,
    fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(c*smoothstep(.5,.05,r),1.); }' })); motes.frustumCulled = false; scene.add(motes);

  const shot = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType }); shot.depthTexture = new THREE.DepthTexture(width, height, THREE.UnsignedIntType);
  const sum = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false }), vol = new THREE.WebGLRenderTarget(width / 3, height / 3, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const add = new FullScreenQuad(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { tex: { value: shot.texture }, k: { value: 1 } }, vertexShader: FLAT, fragmentShader: 'varying vec2 v; uniform sampler2D tex; uniform float k; void main(){ gl_FragColor=vec4(min(texture2D(tex,v).rgb,vec3(24.))*k,k); }' }));
  const volU = { ...lightU, depth: { value: shot.depthTexture }, moonMap: { value: null }, moonMat: { value: new THREE.Matrix4() }, moonDir: skyU.moonDir, invP: { value: new THREE.Matrix4() }, camW: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, time: { value: 0 }, haze: { value: 1 }, hazeTint: { value: V(mood.hazeTint ?? [0.34, 0.44, 0.72]) }, hasMoon: { value: 0 } };
  const volQuad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: volU, vertexShader: FLAT, fragmentShader: `precision highp sampler2DShadow; varying vec2 v; uniform sampler2D depth; uniform sampler2DShadow moonMap; uniform mat4 moonMat,invP,camW; uniform vec3 eye,moonDir; uniform float time,haze,hasMoon; uniform vec3 hazeTint; ${NOISE3}${LIGHTS}${LAMPLIGHT}
    void main(){ float z=texture2D(depth,v).r; vec4 e=invP*vec4(v*2.-1.,z*2.-1.,1.); e.xyz/=e.w; vec3 w=(camW*vec4(e.xyz,1.)).xyz-eye; float L=min(length(w),62.); vec3 rd=normalize(w),s=vec3(0.); float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      const int N=18; float prev=0.; for(int i=0;i<N;i++){ float a=(float(i)+j)/float(N); float t=L*a*a; vec3 p=eye+rd*t; float dt=t-prev; prev=t; float den=(.35+1.3*n3(p*.32+vec3(time*.14,-time*.05,time*.09)))*exp(-max(p.y,0.)*.055)*haze;
        float m=.25; if(hasMoon>.5){ vec4 q=moonMat*vec4(p,1.); q.xyz/=q.w; if(all(greaterThan(q.xyz,vec3(0.)))&&all(lessThan(q.xyz,vec3(1.)))) m=texture(moonMap,vec3(q.xy,q.z-.002)); }
        float ph=.35+1.1*pow(max(dot(rd,moonDir),0.),4.); s+=(lampsAt(p,rd)*.46+hazeTint*m*ph*.20)*den*dt*.030*exp(-t*.018); }
      gl_FragColor=vec4(s,-e.z); }` }));

  const blank = { tDiffuse: { value: null } };
  const combine = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { ...blank, img: { value: sum.texture }, vol: { value: vol.texture }, depth: { value: shot.depthTexture }, px: { value: new THREE.Vector2(3 / width, 3 / height) }, invP: volU.invP }, vertexShader: FLAT, fragmentShader: `varying vec2 v; uniform sampler2D img,vol,depth; uniform vec2 px; uniform mat4 invP;
    void main(){ vec4 e=invP*vec4(v*2.-1.,texture2D(depth,v).r*2.-1.,1.); float z=-e.z/e.w; vec3 s=vec3(0.); float n=0.; for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec4 q=texture2D(vol,v+(vec2(x,y)-.5)*px); float k=1./(.04+abs(min(q.a,70.)-min(z,70.))/(1.+z*.25)); s+=q.rgb*k; n+=k; } gl_FragColor=vec4(texture2D(img,v).rgb+s/n,1.); }` }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), mood.bloom ?? 0.40, 0.6, mood.bloomFrom ?? 0.95);
  /* ---------- 5. Filmic grade ---------- */
  const grade = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { ...blank, time: { value: 0 }, flash: { value: 0 }, cold: { value: 0 }, day: { value: mood.day ?? 0 } }, vertexShader: FLAT, fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float time,flash,cold,day; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)+fract(time*vec2(.371,.713))); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){ vec2 o=(v-.5)*dot(v-.5,v-.5)*(.010-.007*day); vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b); float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(c,l*vec3(.72,.92,1.2),cold*.45);
      c+=vec3(-.010,.004,.020)*(1.-.5*day)*(1.-smoothstep(0.,.35,l));                 // teal in the shadows
      c*=mix(vec3(1.),vec3(1.05,1.,.93),smoothstep(.35,.9,l));            // amber in the highlights
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.10); c=mix(c,c*c*(3.-2.*c),.30); // richer colour, soft S-curve
      c*=1.-(.40-.28*day)*smoothstep(.35,.95,length((v-.5)*vec2(.95,1.05))); c+=flash;
      c+=(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+9.7)-1.)*.020*(1.-.6*l); gl_FragColor=vec4(max(c,0.),1.); }` }));
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false })); composer.setPixelRatio(1); composer.setSize(width, height); for (const p of [combine, bloom, new OutputPass(), grade]) composer.addPass(p);

  const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - 0.5; };
  return {
    dome, motes, moteU, bloom, grade, volU, skyU, relight, lightU,
    // pose(time) puts the scene where it was at that instant. Averaging several instants inside one
    // camera exposure gives true motion blur for everything, and smooth edges as well.
    // loop = length in seconds of a seamless loop: haze and dust then drift out and back, so the end meets the start.
    draw(t, { samples = 6, shutter = 1 / 60, from = 0, loop = 0, pose, lights }) {
      const air = (x) => (loop ? (Math.sin((x / loop) * Math.PI * 2) * loop) / (Math.PI * 2) : x);
      renderer.setRenderTarget(sum); renderer.setClearColor(0, 0); renderer.clear();
      for (let k = 0; k < samples; k++) {
        const at = Math.max(from, t - shutter * (1 - (k + 1) / samples)); camera.setViewOffset(width, height, halton(k + 1, 2), halton(k + 1, 3), width, height); pose(at);
        skyU.time.value = volU.time.value = moteU.time.value = air(at); dome.position.copy(camera.position); camera.updateMatrixWorld(); moteU.eye.value.copy(camera.position); scene.updateMatrixWorld(); lights(lightU, LN, BN); if (!env) relight();
        renderer.setRenderTarget(shot); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(sum); renderer.autoClear = false; add.material.uniforms.k.value = 1 / samples; add.render(renderer); renderer.autoClear = true;
      }
      const sm = moon.shadow.map?.depthTexture; volU.hasMoon.value = sm ? 1 : 0; volU.moonMap.value = sm ?? null; volU.moonMat.value.copy(moon.shadow.matrix); volU.invP.value.copy(camera.projectionMatrixInverse); volU.camW.value.copy(camera.matrixWorld); volU.eye.value.copy(camera.position);
      renderer.setRenderTarget(vol); volQuad.render(renderer); renderer.setRenderTarget(null); grade.uniforms.time.value = (t * 7.13) % 10; composer.render(); camera.clearViewOffset(); camera.updateProjectionMatrix(); renderer.getContext().finish();
    },
  };
}
