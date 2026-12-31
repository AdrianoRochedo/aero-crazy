import { Shader } from './gl.js';
import { LIGHT } from './atmosphere.js';

/** Fogo, fumaça e faíscas: partículas simples desenhadas como pontos. */
export class Particles {
  static MAX = 1100;
  static STRIDE = 8;

  constructor(gl) {
    this.gl = gl;
    this.list = [];
    this.data = new Float32Array(Particles.MAX * Particles.STRIDE);
    this.vao = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    [[3, 0], [1, 12], [4, 16]].forEach(([size, offset], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 32, offset);
    });
    gl.bindVertexArray(null);
    this.shader = new Shader(gl, `
layout(location=0) in vec3 aPos; layout(location=1) in float aSize; layout(location=2) in vec4 aColor;
uniform mat4 uViewProj; uniform float uHeight; out vec4 vColor; out vec3 vPos;
void main() { vPos = aPos; vColor = aColor; gl_Position = uViewProj * vec4(aPos, 1.); gl_PointSize = clamp(aSize * uHeight / max(gl_Position.w, .5), 1., 400.); }`, `
in vec4 vColor; in vec3 vPos; out vec4 color; ${LIGHT}
void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float soft = (1. - d) * (1. - d);
  color = vec4(tonemap(vColor.rgb * soft * .42) , vColor.a * soft); }`);
  }

  spawn(position, { count, spread, speed, size, life, color, smoke = 0, gravity = 0, grow = 0 }) {
    for (let i = 0; i < count && this.list.length < Particles.MAX; i++) {
      const angle = Math.random() * 6.283, up = Math.random() * 2 - 1, flat = Math.sqrt(1 - up * up), force = speed * (.3 + .7 * Math.random());
      const direction = [Math.cos(angle) * flat, up, Math.sin(angle) * flat];
      const span = life * (.6 + .6 * Math.random());
      this.list.push({ p: position.map((v, k) => v + direction[k] * spread * Math.random()), v: direction.map((d) => d * force),
        age: 0, span, size: size * (.6 + .8 * Math.random()), color, smoke, gravity, grow });
    }
  }

  update(dt) {
    for (const q of this.list) {
      q.age += dt;
      const drag = Math.exp(-1.6 * dt);
      q.v[1] -= q.gravity * dt;
      for (let k = 0; k < 3; k++) { q.v[k] *= drag; q.p[k] += q.v[k] * dt; }
      if (q.p[1] < .1) { q.p[1] = .1; q.v[1] = Math.abs(q.v[1]) * .2; }
    }
    this.list = this.list.filter((q) => q.age < q.span);
  }

  draw(scene, height) {
    if (!this.list.length) return;
    const { gl } = this;
    // Fumaça primeiro, para o fogo ficar por cima.
    [...this.list].sort((a, b) => b.smoke - a.smoke).forEach((q, i) => {
      const t = q.age / q.span, fade = (1 - t) * Math.min(1, t * 12 + .3);
      const light = q.smoke ? scene.uLevel : scene.uGlowGain;
      this.data.set([...q.p, q.size * (1 + q.grow * t), ...q.color.map((c) => c * fade * light), q.smoke * fade], i * Particles.STRIDE);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.list.length * Particles.STRIDE);
    this.shader.use({ ...scene, uHeight: height });
    gl.bindVertexArray(this.vao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.drawArrays(gl.POINTS, 0, this.list.length);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
}

/** Traduz os eventos da simulação em partículas. */
export class Effects {
  constructor(gl) { this.particles = new Particles(gl); }

  /** Chama e rastro dos mísseis com o motor aceso; as nuvens preenchem o espaço percorrido no quadro. */
  follow(missiles, dt) {
    if (!dt) return;
    for (const { position: [x, y, z], spin, burning } of missiles) {
      if (!burning) continue;
      const back = (d) => [x + Math.sin(spin) * d, y, z + Math.cos(spin) * d];
      this.particles.spawn(back(2.2), { count: 2, spread: .15, speed: 1, size: 1.5, life: .06, color: [4, 2.3, 1] });
      for (let i = 0; i < 3; i++) this.particles.spawn(back(3 + i * 100 * dt), { count: 1, spread: .3, speed: .8, size: 1, life: 1.4, color: [.62, .63, .66], smoke: .42, grow: 2.6 });
    }
  }

  handle(event) {
    const { particles } = this, { kind, position } = event;
    const blast = (scale) => {
      particles.spawn(position, { count: 26 * scale, spread: 2 * scale, speed: 9 * scale, size: 3.2 * scale, life: 1.7, color: [.10, .09, .085], smoke: .75, grow: 1.6 });
      particles.spawn(position, { count: 30 * scale, spread: 1.5 * scale, speed: 15 * scale, size: 2.6 * scale, life: .6, color: [2.6, 1.0, .25], grow: .6 });
      particles.spawn(position, { count: 24 * scale, spread: .5, speed: 34 * scale, size: .38, life: 1.1, color: [3, 1.9, .7], gravity: 22 });
    };
    if (kind === 'drone') blast(1);
    if (kind === 'dredger') { blast(1.7); blast(1); }
    if (kind === 'crash') blast(1.8);
    if (kind === 'spark') particles.spawn(position, { count: 14, spread: .4, speed: 18, size: .35, life: .5, color: [2.6, 1.8, .9], gravity: 25 });
    if (kind === 'lost') { particles.spawn(position, { count: 14, spread: 1, speed: 9, size: 1.8, life: .5, color: [2.4, 1.1, .3], grow: .6 });
      particles.spawn(position, { count: 12, spread: 1.5, speed: 6, size: 2.4, life: 1.3, color: [.16, .15, .14], smoke: .6, grow: 1.6 }); }
    if (kind === 'refuel') particles.spawn(position, { count: 46, spread: 7, speed: 9, size: .7, life: 1, color: [.3, 1.9, 1.1] });
  }
}
