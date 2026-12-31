import { Mesh } from './gl.js';
import { AIRCRAFT } from './catalogs.js';

/** Desenha o avião escolhido. Os modelos e a física vêm da simulação em Blood. */
export class AircraftView {
  static HUB = [0, 0, 2.95];

  constructor(gl, core, material) {
    this.material = material;
    const mesh = (kind) => new Mesh(gl, core.buildModel(kind), [3, 3, 2]);
    this.models = new Map(AIRCRAFT.map((a) => [a.id, { body: mesh(a.body), propeller: a.propeller === undefined ? null : mesh(a.propeller) }]));
  }

  draw(scene, frame, aircraft) {
    const { body, propeller } = this.models.get(aircraft.id);
    const uPower = Math.min(1, Math.max(0, (frame.speed - 32) / 60));
    this.material.use(scene, { ...aircraft.livery, uModel: frame.aircraft, uPower });
    body.draw();
    if (!propeller) return;
    this.material.set('uHub', AircraftView.HUB);
    this.material.set('uSpin', frame.propeller);
    propeller.draw();
  }
}
