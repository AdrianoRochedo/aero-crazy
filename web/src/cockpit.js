import { Mesh, Shader } from './gl.js';

/** Desenha instrumentos em um canvas 2D, usado como textura nos mostradores da cabine. */
class Instruments {
  static CELL = 256;

  constructor(gl) {
    this.gl = gl;
    this.canvas = document.createElement('canvas');
    this.canvas.width = Instruments.CELL * 5; this.canvas.height = Instruments.CELL;
    this.pen = this.canvas.getContext('2d');
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  static read(frame, status) {
    return { speed: Math.round(frame.speed * 3.6), fuel: status.fuel, roll: frame.roll, yaw: frame.yaw, lives: status.lives, tour: status.tour, arsenal: status.arsenal,
      km: (status.distance / 1000).toFixed(1).replace('.', ',') };
  }

  /** `painters`: um desenho por célula, com a origem no centro. */
  update(painters, data) {
    const { gl, pen, canvas } = this, half = Instruments.CELL / 2;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    painters.forEach((paint, i) => {
      pen.save();
      pen.beginPath(); pen.rect(i * Instruments.CELL, 0, Instruments.CELL, Instruments.CELL); pen.clip();
      pen.translate(i * Instruments.CELL + half, half);
      paint(pen, data);
      pen.restore();
    });
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  static text(pen, value, x, y, size, color, align = 'center') {
    pen.font = `600 ${size}px system-ui, sans-serif`; pen.textAlign = align; pen.textBaseline = 'middle'; pen.fillStyle = color; pen.fillText(value, x, y);
  }
  static line(pen, points, color, width) {
    pen.beginPath(); points.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y)); pen.strokeStyle = color; pen.lineWidth = width; pen.stroke();
  }
}

/** Mostradores de ponteiro da cabine clássica. */
const DIALS = (() => {
  const { text, line } = Instruments, CREAM = '#f3e6c8', AMBER = '#ffb14a', RED = '#ff5a3c';
  const face = (pen) => { pen.beginPath(); pen.arc(0, 0, 124, 0, 7); pen.fillStyle = '#12100d'; pen.fill(); };
  const dial = (label, value, shown, marks, low = 0) => (pen, data) => {
    face(pen);
    const from = Math.PI * .75, sweep = Math.PI * 1.5, k = Math.min(1, Math.max(0, value(data)));
    if (low) { pen.beginPath(); pen.arc(0, 0, 108, from, from + sweep * low); pen.strokeStyle = RED; pen.lineWidth = 12; pen.stroke(); }
    for (let i = 0; i <= marks; i++) {
      const a = from + sweep * i / marks, major = i % 2 === 0, inner = major ? 90 : 100;
      line(pen, [[Math.cos(a) * inner, Math.sin(a) * inner], [Math.cos(a) * 114, Math.sin(a) * 114]], CREAM, major ? 6 : 3);
    }
    text(pen, label, 0, -42, 25, CREAM);
    text(pen, shown(data), 0, 74, 44, k < low ? RED : AMBER);
    const a = from + sweep * k;
    line(pen, [[-Math.cos(a) * 20, -Math.sin(a) * 20], [Math.cos(a) * 92, Math.sin(a) * 92]], k < low ? RED : '#ff8a3a', 9);
    pen.beginPath(); pen.arc(0, 0, 12, 0, 7); pen.fillStyle = CREAM; pen.fill();
  };
  const horizon = (pen, { roll }) => {
    face(pen); pen.save();
    pen.beginPath(); pen.arc(0, 0, 112, 0, 7); pen.clip(); pen.rotate(-roll);
    pen.fillStyle = '#4b7f9b'; pen.fillRect(-180, -180, 360, 180); pen.fillStyle = '#7a4a2a'; pen.fillRect(-180, 0, 360, 180);
    line(pen, [[-180, 0], [180, 0]], CREAM, 5);
    for (const y of [-52, -26, 26, 52]) line(pen, [[-26, y], [26, y]], CREAM, 3);
    pen.restore();
    line(pen, [[-74, 0], [-26, 0], [-13, 15], [0, 0], [13, 15], [26, 0], [74, 0]], AMBER, 8);
  };
  const compass = (pen, { yaw }) => {
    face(pen); pen.save(); pen.rotate(-yaw);
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 6 ? 104 : 96; line(pen, [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * 114, Math.sin(a) * 114]], CREAM, 3); }
    ['N', 'L', 'S', 'O'].forEach((name, i) => { pen.save(); pen.rotate(i * Math.PI / 2); text(pen, name, 0, -74, 38, i ? CREAM : AMBER); pen.restore(); });
    pen.restore();
    pen.beginPath(); pen.moveTo(0, -44); pen.lineTo(20, 30); pen.lineTo(0, 16); pen.lineTo(-20, 30); pen.fillStyle = AMBER; pen.fill();
  };
  const trip = (pen, { km, lives, tour }) => { face(pen); text(pen, 'km', 0, -72, 27, CREAM); text(pen, km, 0, -24, 62, AMBER); text(pen, tour ? 'passeio' : `vidas ${lives}`, 0, 48, 34, CREAM); };
  return [
    dial('km/h', (d) => d.speed / 360, (d) => String(d.speed), 12),
    dial('combustível', (d) => d.fuel, (d) => `${Math.round(d.fuel * 100)}%`, 8, .25), horizon, compass, trip,
  ];
})();

/** Telas e visor da cabine do F-22. */
const SCREENS = (() => {
  const { text, line } = Instruments, MINT = '#7df5c0', PALE = '#d4e6e2', RED = '#ff6a4d';
  const screen = (pen) => { pen.fillStyle = '#06100f'; pen.fillRect(-126, -126, 252, 252); };
  const speed = (pen, d) => { screen(pen); text(pen, 'km/h', 0, -84, 32, PALE); text(pen, d.speed, 0, -14, 88, MINT);
    pen.fillStyle = '#1b3a34'; pen.fillRect(-100, 60, 200, 26); pen.fillStyle = MINT; pen.fillRect(-100, 60, 200 * Math.min(1, d.speed / 335), 26); };
  const fuel = (pen, d) => { const color = d.fuel < .25 ? RED : MINT; screen(pen); text(pen, 'combustível', 0, -84, 32, PALE); text(pen, `${Math.round(d.fuel * 100)}%`, 0, -14, 80, color);
    for (let i = 0; i < 10; i++) { pen.fillStyle = i < Math.ceil(d.fuel * 10) ? color : '#1b3a34'; pen.fillRect(-100 + i * 20.4, 56, 16, 34); } };
  const attitude = (pen, { roll, yaw }) => { screen(pen); pen.save(); pen.beginPath(); pen.rect(-126, -126, 252, 252); pen.clip(); pen.rotate(-roll);
    pen.fillStyle = '#123f52'; pen.fillRect(-190, -190, 380, 190); pen.fillStyle = '#33261a'; pen.fillRect(-190, 0, 380, 190); line(pen, [[-190, 0], [190, 0]], PALE, 5);
    for (const y of [-62, -31, 31, 62]) line(pen, [[-30, y], [30, y]], PALE, 3); pen.restore();
    line(pen, [[-78, 0], [-24, 0], [0, 20], [24, 0], [78, 0]], MINT, 8);
    text(pen, `${String((Math.round(yaw * 180 / Math.PI) + 360) % 360).padStart(3, '0')}°`, 0, 100, 32, PALE); };
  const arms = (pen, { arsenal: a, km, tour }) => { screen(pen); if (tour) { text(pen, 'distância', 0, -60, 32, PALE); text(pen, `${km} km`, 0, 10, 60, MINT); return; }
    [['AIM-120', a.radar, a.selected === 1], ['AIM-9', a.heat, a.selected === 2], ['20 mm', a.rounds, false]].forEach(([name, count, on], i) => { const y = -76 + i * 76;
      if (on) { pen.strokeStyle = MINT; pen.lineWidth = 5; pen.strokeRect(-119, y - 32, 238, 64); }
      text(pen, name, -110, y, 36, PALE, 'left'); text(pen, count, 112, y, count > 99 ? 42 : 50, count ? MINT : RED, 'right'); }); };
  const visor = (pen, { roll, speed: v }) => { pen.save(); pen.rotate(-roll * .86);
    for (const k of [-1, 1]) line(pen, [[k * 44, 0], [k * 104, 0], [k * 104, 14]], MINT, 5); pen.restore();
    pen.beginPath(); pen.arc(0, 0, 17, 0, 7); pen.strokeStyle = MINT; pen.lineWidth = 5; pen.stroke(); line(pen, [[0, -17], [0, -34]], MINT, 5);
    text(pen, v, -78, -58, 32, MINT); };
  return [speed, attitude, fuel, arms, visor];
})();

/** Interior do avião: malha feita em Blood e instrumentos vivos. */
export class CockpitView {
  /** Cada mostrador: centro x, y, z, meia largura, meia altura. A ordem segue os desenhos. */
  static KINDS = {
    classica: { mesh: 15, painters: DIALS, panels: [-.36, -.18, 0, .18, .36].map((x) => [x, -.292, -.603, .078, .078]) },
    jato: { mesh: 16, painters: SCREENS, panels: [[-.29, -.302, -.603, .088, .088], [0, -.302, -.603, .092, .092], [.29, -.302, -.603, .088, .088], [.52, -.318, -.603, .082, .082], [0, -.03, -.63, .13, .13]] },
  };

  constructor(gl, core, material) {
    this.gl = gl;
    this.material = material;
    this.instruments = new Instruments(gl);
    this.kinds = Object.fromEntries(Object.entries(CockpitView.KINDS).map(([id, { mesh, painters, panels }]) =>
      [id, { painters, body: new Mesh(gl, core.buildModel(mesh), [3, 3, 2]), panel: new Mesh(gl, CockpitView.quads(panels), [3, 2]) }]));
    this.shader = new Shader(gl, `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; uniform mat4 uViewProj, uModel; out vec2 vUv;
void main() { vUv = aUv; gl_Position = uViewProj * uModel * vec4(aPos, 1.); }`, `
in vec2 vUv; out vec4 color; uniform sampler2D uTexture; uniform float uLevel;
void main() { vec4 t = texture(uTexture, vUv); color = vec4(t.rgb * mix(.92, 1., uLevel), t.a); }`);
    this.countdown = 0;
  }

  static quads(panels) {
    const count = panels.length;
    return new Float32Array(panels.flatMap(([x, y, z, w, h], i) =>
      [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) => [x + u * w, y + v * h, z, (i + .5 + u * .5) / count, .5 - v * .5])));
  }

  draw(scene, frame, status, aircraft) {
    const { gl } = this, kind = this.kinds[aircraft.cockpit];
    // Só a rotação do avião: tudo é medido a partir do olho do piloto.
    const uModel = frame.aircraft.slice(); uModel.set([0, 0, 0], 12);
    const near = { ...scene, uViewProj: frame.nearViewProj, uEye: [0, 0, 0], uFogDensity: 0 };
    if (this.countdown-- <= 0 || this.shown !== kind) { this.instruments.update(kind.painters, Instruments.read(frame, status)); this.countdown = 2; this.shown = kind; }
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.material.use(near, { ...aircraft.livery, uStripes: 0, uModel });
    kind.body.draw();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.instruments.texture);
    this.shader.use({ ...near, uModel, uTexture: 0 });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    kind.panel.draw();
    gl.disable(gl.BLEND);
  }
}
