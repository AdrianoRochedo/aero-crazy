import { Shader } from './gl.js';
import { LIGHT, NOISE } from './atmosphere.js';

/** Metal pintado, vidro, jato e luzes: usado pelos aviões e pelas máquinas. */
export class MachineMaterial {
  static DEFAULTS = { uHub: [0, 0, 0], uSpin: 0, uPower: 0, uCamo: 0, uStripes: 0, uGlass: [.02, .03, .035], uGlow: [1, 1, 1] };

  constructor(gl) {
    this.shader = new Shader(gl, `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aMaterial;
uniform mat4 uViewProj, uModel; uniform vec3 uHub; uniform float uSpin;
out vec3 vPos, vNormal, vLocal; out float vMaterial;
void main() { float c = cos(uSpin), s = sin(uSpin); mat3 r = mat3(c,s,0, -s,c,0, 0,0,1);
  vLocal = r * aPos + uHub; vNormal = mat3(uModel) * (r * aNormal); vMaterial = aMaterial.x;
  vPos = (uModel * vec4(vLocal, 1.)).xyz; gl_Position = uViewProj * vec4(vPos, 1.); }`, `
in vec3 vPos, vNormal, vLocal; in float vMaterial; out vec4 color;
uniform vec3 uPaint, uPaintAlt, uTrim, uGlass, uGlow; uniform float uCamo, uStripes, uPower, uMirror; ${LIGHT} ${NOISE}
float seam(float x, float every) { float f = abs(fract(x / every + .5) - .5) * every; return smoothstep(.0, .022, f); }
void main() {
  if (uMirror < 0. && vPos.y < 0.) discard;
  if (vMaterial > 4.5) { color = vec4(tonemap(fog(uGlow * uGlowGain, vPos)), 1.); return; }
  vec3 n = normalize(vNormal), v = normalize(uEye - vPos);
  if (dot(n, v) < 0.) n = -n;
  float dirt = fbm(vLocal * vec3(2.2, 2.2, 1.1)), gloss = .5, metal = 0.;
  vec3 albedo = mix(uPaint, uPaintAlt, mix(dirt, smoothstep(.47, .53, fbm(vLocal * vec3(.42, .42, .3) + 3.7)), uCamo));
  if (uStripes > .5 && (vLocal.z < -4.02 || (abs(vLocal.x) < 1.2 && vLocal.z > .75 && vLocal.z < 1.2))) albedo = uTrim;
  if (vMaterial > .5) albedo = uTrim * (.8 + .3 * dirt);
  albedo *= mix(mix(.55, .8, uCamo), 1., seam(vLocal.z, .9) * seam(abs(vLocal.x) + .3, 1.15));
  if (vMaterial > 1.5) { albedo = uGlass; gloss = 1.; albedo = mix(uPaint, albedo, mix(seam(vLocal.z + .35, .95), 1., uCamo)); }
  if (vMaterial > 2.5) { albedo = vec3(.045); gloss = .6; metal = .4; }
  vec3 r = reflect(-v, n), h = normalize(v + uSun);
  float fresnel = mix(.045, .5, metal) + .85 * pow(1. - max(dot(n, v), 0.), 5.) * gloss;
  vec3 around = r.y > 0. ? skyGradient(r) : vec3(.20, .12, .075) * uLevel;
  around = mix(vec3(.24, .13, .08) * uLevel, around, smoothstep(-.15, .35, r.y));
  float sun = max(dot(n, uSun), 0.);
  vec3 c = albedo * (uSunColor * sun + uSkyColor * (.6 + .5 * n.y) + vec3(.30, .17, .10) * uLevel * (.5 - .5 * n.y));
  c += around * fresnel + uSunColor * pow(max(dot(n, h), 0.), mix(50., 400., gloss)) * gloss * 1.3 * step(0.001, sun);
  if (vMaterial > 3.5) {
    // Jato: quente na saída do bocal, some na ponta e cresce com a potência.
    float along = clamp((vLocal.z - 6.4) / 1.04, 0., 1.), reach = .3 + .7 * uPower;
    if (along > reach) discard;
    c = mix(vec3(1.5, .75, .32), vec3(.75, .16, .05), along / reach) * (.7 + uPower);
  }
  color = vec4(tonemap(fog(c, vPos)), 1.);
}`);
  }

  use(scene, values) { this.shader.use({ ...MachineMaterial.DEFAULTS, ...scene, ...values }); }
  set(name, value) { this.shader.set(name, value); }
}
