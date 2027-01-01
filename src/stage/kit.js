// Shared GLSL building blocks. Coordinates: p.x is -0.5625..0.5625, p.y is -1 (bottom)..1 (top).
export const KIT = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes; uniform float uTime, uP;
uniform sampler2D uMoonTex, uEarthTex, uNightTex;
const vec3 EMBER = vec3(1.0,0.42,0.12);
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 hash2(vec2 p){ return vec2(hash(p),hash(p+17.3)); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float sdSeg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float fill(float d,float w){ return 1.-smoothstep(-w,w,d); }

vec3 stars(vec2 p,float gain){
  vec3 c=vec3(0);
  for(int l=0;l<3;l++){ float s=13.+float(l)*15.; vec2 g=p*s+float(l)*31.7, id=floor(g), o=hash2(id)*.7+.15;
    float m=hash(id+9.1), tw=.75+.25*sin(uTime*(1.+3.*m)+m*40.), r=length(fract(g)-o)/s;
    float b=(pow(m,16.)*1.1+pow(m,90.)*3.2)*tw; c+=b*mix(vec3(.65,.78,1.),vec3(1.,.86,.7),hash(id+3.))*(exp(-r*r*s*s*620.)+.05*exp(-r*s*30.)); }
  return c*gain;
}
vec3 milkyway(vec2 p){
  vec2 q=mat2(.82,.57,-.57,.82)*(p-vec2(.02,.45)); float band=exp(-q.x*q.x*14.);
  float n=fbm(q*vec2(5.,2.6)+3.), d=fbm(q*vec2(9.,4.)+20.);
  float v=band*smoothstep(.25,.8,n)*smoothstep(.85,.30,d*exp(-q.x*q.x*50.)+.1);
  return v*mix(vec3(.07,.10,.20),vec3(.24,.16,.14),exp(-q.x*q.x*60.))*.62;
}
// Real lunar map wrapped on a disc. Returns rgb + coverage.
vec4 moonDisc(vec2 p,vec2 c,float r){
  vec2 q=(p-c)/r; float d=dot(q,q); if(d>1.05) return vec4(0);
  float z=sqrt(max(0.,1.-d)); float lon=atan(q.x,z), lat=asin(clamp(q.y,-1.,1.));
  vec3 t=textureLod(uMoonTex,vec2(.5+lon/6.28318,.5+lat/3.14159),0.).rgb;
  float l=pow(dot(t,vec3(.333)),2.3)*1.65; l+=(fbm(vec2(lon,lat)*38.)-.5)*.09;
  vec3 col=mix(vec3(.62,.68,.8),vec3(1.,.95,.86),l)*l*(.55+.45*pow(z,.45));
  return vec4(col,1.-smoothstep(.985,1.015,sqrt(d)));
}
// Little fishing boat with a lantern: the one warm light in the story.
void boat(inout vec3 col,vec2 p,vec2 at,float s,float tilt){
  vec2 q=p-at; q=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*q/s;
  float w=2.2/(uRes.y*s);
  float hull=max(max(-q.y-.16,q.y-.02-.10*q.x*q.x),abs(q.x)-(.62+.55*q.y));
  float cabin=max(abs(q.x+.14)-.15,abs(q.y-.13)-.13);
  float mast=sdSeg(q,vec2(.16,0),vec2(.16,.62))-.010;
  float rope=min(sdSeg(q,vec2(.16,.6),vec2(.58,.06)),sdSeg(q,vec2(.16,.6),vec2(-.56,.06)))-.0035;
  float b=min(min(hull,cabin),min(mast,rope));
  vec2 L=vec2(.16,.36); float g=length(q-L);
  vec3 body=vec3(.007,.009,.014)+vec3(.05,.07,.10)*smoothstep(.02,-.0,abs(hull)*1.)*step(.0,q.y+.02)+EMBER*.16*exp(-g*3.2)*smoothstep(-.2,.2,q.y+.2);
  col=mix(col,body,fill(b,w));
  float win=max(abs(q.x+.14)-.055,abs(q.y-.15)-.045); col=mix(col,EMBER*1.1,fill(win,w));
  col+=EMBER*(.55*exp(-g*7.)+.10*exp(-g*1.9))+vec3(1.,.8,.5)*exp(-g*g*900.)*1.6;
}
vec3 finish(vec3 c,vec2 p){
  c*=1.-.38*smoothstep(.5,1.25,length(p*vec2(1.05,.85)));
  c=pow(c,vec3(1.10))*.92; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  c=pow(max(c,0.),vec3(1./2.2));
  c+=(hash(gl_FragCoord.xy+fract(uTime*7.13)*91.)-.5)*.014;
  return c;
}
`;
export const MAIN = (body) => `${KIT}${body}
void main(){ vec2 p=(gl_FragCoord.xy*2.-uRes)/uRes.y; outColor=vec4(finish(shade(p),p),1.); }`;
