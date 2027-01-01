import { ease } from '../../src/stage/stage.js';

// shade(p) returns the colour at one point. Helpers such as stars, milkyway, moonDisc and fbm live in src/stage/kit.js.
const SUN = `
uniform float uSun;
vec3 shade(vec2 p){
  float d=length(p-vec2(0.,.3)); vec3 c=stars(p,1.4)+milkyway(p);
  float skin=fbm(p*9.+uTime*.15); c=mix(c,vec3(1.6,.62,.16)*(.5+skin),fill(d-.3,.003)*uSun);
  return c+EMBER*exp(-max(d-.3,0.)*6.)*.7*uSun;
}`;

export function shots(line) {
  const hit = line('hit').start - 0.1;
  return [{ start: 0, shader: SUN, uniforms: ({ t }) => ({ uSun: 1 - ease(hit, hit + 0.15, t) }) }];
}
