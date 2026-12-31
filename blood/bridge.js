import { Assets } from '../web/src/assets.js';

/** Liga o jogo ao núcleo em Blood. A partida inteira cabe em `state`: Blood não tem variáveis globais. */
export class Engine {
  static NAME = 'Blood';

  static async load() {
    const { instance } = await WebAssembly.instantiate(await Assets.bytes('canyon.wasm'));
    return new Engine(instance.exports);
  }

  constructor(api) {
    this.api = api;
    api.__wasm_call_ctors?.();
    this.state = { ptr: this.allocate(200), length: 200 };
  }

  allocate(floats) { return this.api.blood_alloc(floats * 4, 16) >>> 0; }

  /** A memória pode crescer, então a janela é recriada a cada leitura. */
  view(ptr, length) { return new Float32Array(this.api.memory.buffer, ptr, length); }

  start(seed, place) {
    this.world = [seed, place];
    this.api.world_start(seed, place, this.state.ptr, this.state.length);
  }

  advance({ steer, throttle }, buttons, dt, aspect, frame, scene) {
    this.api.world_frame(...this.world, this.state.ptr, this.state.length, steer, throttle, buttons, dt, aspect, frame.ptr, frame.length, scene.ptr, scene.length);
  }

  terrainRows(chunk, from, to, out) { this.api.terrain_rows(...this.world, chunk, from, to, out.ptr, out.length); }
  trees(chunk, out) { return this.api.terrain_trees(...this.world, chunk, out.ptr, out.length); }
  water(chunk, out) { this.api.water_mesh(...this.world, chunk, out.ptr, out.length); }
  buildings(chunk, out) { return this.api.city_buildings(...this.world, chunk, out.ptr, out.length); }
  model(kind, out) { return this.api.model_mesh(kind, out.ptr, out.length); }
}
