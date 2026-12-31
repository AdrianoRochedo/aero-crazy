import { Shader } from './gl.js';

/**
 * Raios da tempestade: quando caem, o clarão que deixam na cena e o trovão que chega depois.
 * O clarão só altera as cores da luz, então não pesa na placa de vídeo. Ele sobe uma vez e apaga aos poucos, sem piscar.
 */
export class Lightning {
  static HEIGHT = 430;

  constructor(gl) {
    this.gl = gl;
    this.vao = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.bindVertexArray(null);
    this.shader = new Shader(gl, `
layout(location=0) in vec4 aPos; uniform mat4 uViewProj; out float vEdge; out float vHeight;
void main() { vEdge = aPos.w; vHeight = aPos.y; gl_Position = uViewProj * vec4(aPos.xyz, 1.); }`, `
in float vEdge, vHeight; out vec4 color; uniform float uPower, uMirror;
void main() { if (uMirror < 0. && vHeight < 0.) discard;
  float d = abs(vEdge), glow = smoothstep(.16, .05, d) + .30 * (1. - d) * (1. - d); color = vec4(vec3(.80, .86, 1.) * glow * uPower, 0.); }`);
    this.reset();
  }

  reset() { this.wait = 2.5; this.age = Infinity; this.thunder = Infinity; this.count = 0; }

  /** Força do clarão, de 0 a 1. */
  get flash() { return this.age > 1.6 ? 0 : Math.min(1, this.age / .05) * Math.exp(-this.age * 3.4); }

  /** Avança o tempo e devolve `true` no instante em que o trovão é ouvido. */
  update(dt, frame, active) {
    if (!active) { if (this.count || this.wait < 2.5) this.reset(); return false; }
    this.age += dt; this.wait -= dt;
    const before = this.thunder;
    this.thunder -= dt;
    if (this.wait <= 0) this.strike(frame);
    return before > 0 && this.thunder <= 0;
  }

  strike({ eye, forward }) {
    const angle = Math.atan2(forward[0], -forward[2]) + (Math.random() - .5) * .8, distance = 520 + Math.random() * 480;
    const top = [eye[0] + Math.sin(angle) * distance, Lightning.HEIGHT, eye[2] - Math.cos(angle) * distance];
    const vertices = [];
    this.#branch(vertices, top, 16, Lightning.HEIGHT / 16, 9, 2);
    this.count = vertices.length / 4;
    this.age = 0; this.thunder = distance / 340; this.wait = 5 + Math.random() * 7;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(vertices), this.gl.DYNAMIC_DRAW);
  }

  /** Fita quebrada que desce, com ramos mais finos. */
  #branch(out, start, steps, drop, width, forks, lean = 0) {
    let [x, y, z] = start;
    for (let i = 0; i < steps; i++) {
      const nx = x + (Math.random() - .5) * 34 + lean, ny = y - drop, w = width * (1 - .5 * i / steps);
      for (const [px, py, edge] of [[x, y, -1], [x, y, 1], [nx, ny, 1], [x, y, -1], [nx, ny, 1], [nx, ny, -1]]) out.push(px + edge * w, py, z, edge);
      x = nx; y = ny;
      if (forks && i > 2 && i % 4 === 0) { forks--; this.#branch(out, [x, y, z], 5, drop * .7, width * .5, 0, Math.random() < .5 ? -20 : 20); }
    }
  }

  /** Clareia as cores da cena durante o raio. */
  illuminate(light) {
    const f = this.flash;
    if (!f) return light;
    const add = (color, tint) => color.map((c, k) => c + tint[k] * f);
    return { ...light, uSkyColor: add(light.uSkyColor, [.62, .70, .92]), uHorizon: add(light.uHorizon, [.30, .34, .46]), uZenith: add(light.uZenith, [.17, .19, .28]) };
  }

  draw(scene) {
    if (!this.count || !this.flash) return;
    const { gl } = this;
    this.shader.use({ ...scene, uPower: Math.min(1, this.flash * 1.5) });
    gl.bindVertexArray(this.vao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, this.count);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
}

/** Chuva e neve em volta da câmera, sem malha: tudo é calculado no shader. */
export class Precipitation {
  static DROPS = 2600;
  static STORM_DROPS = 3600;
  static FLAKES = 3200;

  constructor(gl) {
    this.gl = gl;
    this.vao = gl.createVertexArray();
    const place = `
uniform mat4 uViewProj; uniform vec3 uEye, uForward; uniform float uTime, uSpeed, uStorm, uHeight; out float vFade;
float h(float n) { return fract(sin(n) * 43758.5453); }
vec3 around(float id, vec3 box, vec3 drift) {
  vec3 center = uEye + uForward * box.z * .45, p = vec3(h(id * 1.13), h(id * 2.37), h(id * 3.71)) * box + drift;
  return center + mod(p - center, box) - box * .5;
}`;
    this.rain = new Shader(gl, `${place}
void main() {
  float id = float(gl_VertexID / 2), tail = float(gl_VertexID % 2), wind = 6. + 15. * uStorm;
  vec3 p = around(id, vec3(56., 34., 70.), vec3(-wind, -46., 0.) * uTime) + tail * vec3(wind * .027, 1.25, -.010 * uSpeed);
  vFade = (1. - tail) * .34 + .05; gl_Position = uViewProj * vec4(p, 1.); }`, `
in float vFade; out vec4 color; uniform float uLevel; void main() { color = vec4(vec3(.72, .78, .84) * vFade * (.35 + uLevel), vFade * .5); }`);
    this.snow = new Shader(gl, `${place}
void main() {
  float id = float(gl_VertexID), a = h(id * 5.3) * 6.28;
  vec3 p = around(id, vec3(60., 36., 84.), vec3(-3., -4.2 - 2. * h(id * 7.7), 0.) * uTime);
  p += vec3(sin(uTime * 1.3 + a), 0., cos(uTime * 1.1 + a)) * .6;
  float dist = distance(p, uEye);
  vFade = smoothstep(80., 45., dist) * smoothstep(1.5, 5., dist); gl_Position = uViewProj * vec4(p, 1.);
  gl_PointSize = clamp((.09 + .13 * h(id * 9.1)) * uHeight / max(gl_Position.w, 1.), 1.5, 22.); }`, `
in float vFade; out vec4 color;
void main() { float d = length(gl_PointCoord - .5) * 2., a = smoothstep(1., .25, d) * vFade * .85; color = vec4(vec3(.97, .98, 1.) * a, a); }`);
  }

  draw(scene, speed, height) {
    if (!scene.uRain && !scene.uFrost) return;
    const { gl } = this;
    gl.bindVertexArray(this.vao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    if (scene.uRain) { this.rain.use({ ...scene, uSpeed: speed }); gl.drawArrays(gl.LINES, 0, 2 * (scene.uStorm ? Precipitation.STORM_DROPS : Precipitation.DROPS)); }
    if (scene.uFrost) { this.snow.use({ ...scene, uHeight: height }); gl.drawArrays(gl.POINTS, 0, Precipitation.FLAKES); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
}
