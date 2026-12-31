import { Mesh } from './gl.js';

/** Desenha máquinas, anéis, projéteis e rochas nas posições dadas pela simulação. */
export class EncounterView {
  static MACHINES = {
    1: { mesh: 4, look: { uPaint: [.48, .47, .43], uPaintAlt: [.36, .35, .32], uTrim: [.30, .03, .10], uGlow: [3.2, .25, 1.5] } },
    2: { mesh: 5, look: { uPaint: [.075, .075, .085], uPaintAlt: [.12, .115, .11], uTrim: [.44, .035, .06], uGlow: [3.0, 1.1, .35] } },
    4: { mesh: 7, look: { uPaint: [.74, .70, .60], uPaintAlt: [.64, .59, .48], uTrim: [.05, .30, .24], uGlow: [.45, 2.7, 1.6] } },
  };
  /** Pintura do arco e da agulha nos cenários em que eles não são de pedra. */
  static LANDMARK_LOOK = { uPaint: [.62, .57, .49], uPaintAlt: [.52, .47, .40], uTrim: [.40, .30, .16], uGlow: [3.1, 1.75, .62] };
  static SHOT_LOOK = { uGlow: [3.4, 2.6, 1.1], uPaint: [1, 1, 1], uPaintAlt: [1, 1, 1], uTrim: [1, 1, 1] };

  constructor(gl, core, machineMaterial, terrainMaterial) {
    this.machineMaterial = machineMaterial;
    this.terrainMaterial = terrainMaterial;
    this.meshes = new Map([4, 5, 6, 7, 8, 9, 11, 12].map((kind) => [kind, new Mesh(gl, core.buildModel(kind), [3, 3, 2])]));
  }

  static matrix([x, y, z], angle, wide = 1) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return new Float32Array([c * wide, 0, -s * wide, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]);
  }

  draw(scene, status, scenery) {
    for (const item of status.items) {
      const machine = EncounterView.MACHINES[item.kind];
      if (machine) {
        this.machineMaterial.use(scene, { ...machine.look, uModel: EncounterView.matrix(item.position, item.spin) });
        this.meshes.get(machine.mesh).draw();
      } else {
        const gate = item.kind === 5, wide = gate ? item.width : 1, mesh = this.meshes.get(gate ? scenery.arch : scenery.spire);
        if (scenery.rock) this.terrainMaterial.drawRock(scene, mesh, item.position, item.spin, [wide, 1, 1]);
        else {
          this.machineMaterial.use(scene, { ...EncounterView.LANDMARK_LOOK, uModel: EncounterView.matrix(item.position, item.spin, wide) });
          mesh.draw();
        }
      }
    }
    for (const shot of status.shots) {
      this.machineMaterial.use(scene, { ...EncounterView.SHOT_LOOK, uModel: EncounterView.matrix(shot.position, shot.spin) });
      this.meshes.get(9).draw();
    }
  }
}
