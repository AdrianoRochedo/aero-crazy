import { Shader } from './gl.js';
import { LIGHT, NOISE } from './atmosphere.js';

/** Rio: reflexo da cena, cor pela profundidade, ondas e espuma nas margens. */
export class WaterMaterial {
  constructor(gl) {
    this.gl = gl;
    this.shader = new Shader(gl, `
layout(location=0) in vec2 aPos; layout(location=1) in float aDepth; layout(location=2) in float aSun;
uniform mat4 uViewProj; out vec3 vPos; out vec4 vClip; out vec2 vInfo;
void main() { vPos = vec3(aPos.x, 0., aPos.y); vInfo = vec2(aDepth, aSun); vClip = gl_Position = uViewProj * vec4(vPos, 1.); }`, `
in vec3 vPos; in vec4 vClip; in vec2 vInfo; out vec4 color; uniform sampler2D uReflection; uniform float uTime, uRain, uClarity, uStorm; uniform vec3 uShallow, uDeep; ${LIGHT} ${NOISE}
float wave(vec2 p) {
  float t = uTime;
  return noise(vec3(p.x * .22, p.y * .13 - t * .55, t * .25)) * 1.1 + noise(vec3(p * .62 + vec2(t * .3, -t * .9), t * .5)) * .42
       + noise(vec3(p * 1.9 + vec2(-t * .5, -t * 1.5), t * .8)) * .13;
}
void main() {
  vec3 ray = vPos - uEye; float dist = length(ray); vec3 v = -ray / dist;
  float e = .16, w = wave(vPos.xz), calm = 1. / (1. + dist * .012);
  vec2 slope = vec2(wave(vPos.xz + vec2(e, 0.)) - w, wave(vPos.xz + vec2(0., e)) - w) / e;
  vec3 n = normalize(vec3(-slope.x * (.30 + .30 * uStorm) * calm, 1., -slope.y * (.30 + .30 * uStorm) * calm));
  if (uRain > 0.) { float r = exp(-dist * .02); n = normalize(n + vec3(noise(vec3(vPos.xz * 3.1, uTime * 9.)) - .5, 0., noise(vec3(vPos.zx * 3.3, uTime * 8.)) - .5) * .22 * r); }
  vec2 uv = vClip.xy / vClip.w * .5 + .5;
  vec3 mirror = pow(texture(uReflection, clamp(uv + n.xz * vec2(.16, .34), .002, .998)).rgb, vec3(2.2)) * 1.12;
  float fresnel = .035 + .965 * pow(1. - max(dot(v, n), 0.), 5.);
  float depth = max(vInfo.x, 0.);
  vec3 body = mix(uShallow, uDeep, 1. - exp(-depth * uClarity));
  body *= (.55 + vInfo.y * 1.05) * uLevel;
  vec3 c = mix(body, mirror, clamp(fresnel * 1.15 + .06, 0., 1.));
  vec3 h = normalize(v + uSun);
  c += uSunColor * pow(max(dot(n, h), 0.), 420.) * 5. * vInfo.y;
  float edge = depth + (noise(vec3(vPos.xz * .9, uTime * .5)) - .5) * .9;
  float foam = smoothstep(.75, .1, edge) * smoothstep(.42, .72, noise(vec3(vPos.xz * 2.6 + vec2(0., -uTime * .8), uTime * .4)));
  foam = max(foam, uStorm * .55 * smoothstep(.98, 1.35, w) * smoothstep(.50, .80, noise(vec3(vPos.x * 3.4, uTime * .6, vPos.z * 1.1))));
  c = mix(c, vec3(.80, .80, .76) * (.45 + .75 * vInfo.y) * uLevel, foam * .7);
  color = vec4(tonemap(fog(c, vPos)), 1.);
}`);
  }

  /** Mar até o horizonte: dois triângulos sob os trechos detalhados. */
  drawHorizon(scene, reflection) {
    const { gl } = this, [x, , z] = scene.uEye, r = 2300;
    if (!this.horizon) { this.horizon = gl.createBuffer(); this.horizonArray = gl.createVertexArray(); }
    gl.bindVertexArray(this.horizonArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.horizon);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [x + i * r, z + j * r, 12, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.DYNAMIC_DRAW);
    [[2, 0], [1, 8], [1, 12]].forEach(([size, offset], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 16, offset); });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, reflection.texture);
    this.shader.use({ ...scene, uReflection: 0 });
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true);
  }

  draw(scene, chunks, reflection) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, reflection.texture);
    this.shader.use({ ...scene, uReflection: 0 });
    for (const c of chunks) c.water.draw();
  }
}
