import { Shader } from './gl.js';
import { LIGHT, NOISE } from './atmosphere.js';

export class Sky {
  constructor(gl) {
    this.gl = gl;
    this.vao = gl.createVertexArray();
    this.shader = new Shader(gl, `
uniform vec3 uRight, uUp, uForward; out vec3 vRay;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  vRay = uForward + uRight * p.x + uUp * p.y; gl_Position = vec4(p, 1., 1.); }`, `
in vec3 vRay; out vec4 color; uniform float uTime, uMirror, uCloud, uStars, uRain, uAurora; ${LIGHT} ${NOISE}
void main() {
  vec3 d = normalize(vRay); d.y *= uMirror;
  vec3 c = skyGradient(d);
  if (d.y > .015) {
    vec2 q = d.xz / (d.y + .12) * 1.5 + uTime * .006;
    float n = fbm(vec3(q * vec2(1., 1.7), uTime * .012)), thin = fbm(vec3(q * 4.3, 4.));
    float cover = smoothstep(uCloud, uCloud + .28, n * .8 + thin * .26) * smoothstep(.015, .16, d.y);
    float glow = pow(max(dot(d, uSun), 0.), 5.);
    vec3 cloud = mix(uHorizon * vec3(.88, .93, 1.08), uHorizon * 1.2 + uSunColor * .09, smoothstep(.25, .75, thin) * .6 + glow * .7);
    if (uStars > 0.) {
      vec3 q3 = d * 190., cell = floor(q3); float pick = hash(cell);
      c += uStars * step(.9965, pick) * smoothstep(.5, .05, length(fract(q3) - .5)) * (.3 + 1.1 * fract(pick * 977.)) * vec3(.85, .92, 1.1) * smoothstep(.03, .25, d.y);
    }
    c = mix(c, cloud, cover * .82);
  }
  if (uAurora * uStars > 0. && d.y > .02) {
    // Aurora: cortinas verticais que ondulam e se apagam para cima.
    vec3 glow = vec3(0.);
    for (int i = 0; i < 14; i++) {
      float h = .9 + float(i) * .085; vec2 q = d.xz / (d.y + .16) * h;
      float bend = noise(vec3(q * .55, uTime * .05)) * 2.6, band = abs(fract(q.x * .33 + bend * .5 + q.y * .06) - .5);
      float ray = .55 + .45 * noise(vec3(q.x * 9. + bend * 5., q.y * 1.4, uTime * .35));
      float body = smoothstep(.13, .0, band) * ray * exp(-float(i) * .17);
      glow += body * mix(vec3(.10, 1.15, .55), vec3(.52, .20, .95), smoothstep(2., 11., float(i)));
    }
    c += glow * .26 * smoothstep(.02, .22, d.y) * (1. - .5 * smoothstep(.6, 1., d.y));
  }
  float disk = mix(smoothstep(.99955, .9998, dot(d, uSun)), smoothstep(.99935, .99945, dot(d, uSun)) * .55, uStars);
  c += uSunColor * 5. * disk * (1. - uRain);
  color = vec4(tonemap(c), 1.);
}`);
  }

  draw(scene) {
    const { gl } = this;
    this.shader.use(scene);
    gl.bindVertexArray(this.vao);
    gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  }
}
