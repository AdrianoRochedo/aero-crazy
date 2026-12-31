import { Mesh } from './gl.js';

/** Armas do F-22 à vista: portas das baias, mísseis guardados e mísseis em voo. */
export class ArmamentView {
  static LOOK = { uPaint: [.46, .47, .48], uPaintAlt: [.40, .41, .42], uTrim: [.55, .42, .06], uCamo: 0, uStripes: 0 };
  /** Dobradiças em metros, no avião: ângulo fechado e aberto. */
  static DOORS = [
    { mesh: 19, door: 'mainDoor', hub: [.86, -.73, .2], from: 0, to: 1.5 },
    { mesh: 19, door: 'mainDoor', hub: [-.86, -.73, .2], from: Math.PI, to: 1.64 },
    { mesh: 20, door: 'rightDoor', hub: [1.76, .02, -.7], from: 1.12, to: 2.5 },
    { mesh: 20, door: 'leftDoor', hub: [-1.76, .02, -.7], from: 2.02, to: .64 },
  ];

  constructor(gl, core, material) {
    this.material = material;
    this.meshes = new Map([17, 18, 19, 20].map((kind) => [kind, new Mesh(gl, core.buildModel(kind), [3, 3, 2])]));
  }

  /** Míssil em voo: posição, rumo e inclinação. */
  static pose([x, y, z], angle, pitch) {
    const c = Math.cos(angle), s = Math.sin(angle), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return new Float32Array([c, 0, -s, 0, s * sp, cp, c * sp, 0, s * cp, -sp, c * cp, 0, x, y, z, 1]);
  }

  /** Matriz do avião deslocada e reduzida para uma peça. */
  static mounted(m, [x, y, z], size = 1) {
    const out = new Float32Array(16);
    for (let k = 0; k < 3; k++) {
      for (const col of [0, 4, 8]) out[col + k] = m[col + k] * size;
      out[12 + k] = m[12 + k] + m[k] * x + m[4 + k] * y + m[8 + k] * z;
    }
    out[15] = 1;
    return out;
  }

  drawFlying(scene, { missiles }) {
    for (const { position, spin, pitch, kind } of missiles) {
      this.material.use(scene, { ...ArmamentView.LOOK, uModel: ArmamentView.pose(position, spin, pitch) });
      this.meshes.get(kind === 2 ? 18 : 17).draw();
    }
  }

  drawBays(scene, frame, { arsenal }, livery) {
    for (const { mesh, door, hub, from, to } of ArmamentView.DOORS) {
      const open = arsenal[door];
      if (open < .02) continue;
      this.material.use(scene, { ...livery, uModel: frame.aircraft, uHub: hub, uSpin: from + (to - from) * open });
      this.meshes.get(mesh).draw();
    }
    if (arsenal.gunDoor > .02) {
      this.material.use(scene, { ...livery, uModel: ArmamentView.mounted(frame.aircraft, [1.3, .47, -1.6], .5), uSpin: -1.5 * arsenal.gunDoor });
      this.meshes.get(20).draw();
    }
    const stored = (mesh, at) => {
      this.material.use(scene, { ...ArmamentView.LOOK, uModel: ArmamentView.mounted(frame.aircraft, at, .8) });
      this.meshes.get(mesh).draw();
    };
    if (arsenal.mainDoor > .02) for (let i = 0; i < arsenal.radar; i++) stored(17, [(i % 2 ? -1 : 1) * (.18 + .25 * (i >> 1)), -.78, .2 + (i >> 1 === 1 ? -.25 : 0)]);
    if (arsenal.rightDoor > .02 && arsenal.heat > 1) stored(18, [1.72, -.28, -.7]);
    if (arsenal.leftDoor > .02 && arsenal.heat > 0) stored(18, [-1.72, -.28, -.7]);
  }
}
