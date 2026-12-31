/** Ponte com a simulação escrita em Blood e compilada para WebAssembly. */
export class Core {
  static COLS = 150; static ROWS = 72; static WATER_COLS = 90; static WATER_ROWS = 48; static CHUNK = 160;

  static async load(bytes, seed, place) {
    const { instance } = await WebAssembly.instantiate(bytes);
    return new Core(instance.exports, seed, place);
  }

  constructor(exports, seed, place) {
    this.api = exports;
    this.seed = seed;
    this.place = place;
    exports.__wasm_call_ctors?.();
    this.state = this.#buffer(200);
    this.frame = this.#buffer(85);
    this.scene = this.#buffer(424);
    this.water = this.#buffer((Core.WATER_COLS + 1) * (Core.WATER_ROWS + 1) * 4);
    this.trees = this.#buffer(420 * 6);
    this.buildings = this.#buffer(64 * 8);
    this.model = this.#buffer(160000);
    this.restart();
  }

  #buffer(length) {
    const ptr = this.api.blood_alloc(length * 4, 16) >>> 0;
    if (!ptr) throw new Error('Memória insuficiente');
    return { ptr, length };
  }

  /** A memória pode crescer, então a janela é recriada a cada leitura. */
  #read({ ptr }, length) { return new Float32Array(this.api.memory.buffer, ptr, length); }

  restart() { this.api.world_start(this.seed, this.place, this.state.ptr, this.state.length); }

  /** Cenário e altura do sol em um só número; ver Setting em relief.blood. */
  static place({ scenery, condition }) { return scenery.code + (condition.lowSun ? 16 : 0); }
  moveTo(place) { this.place = place; this.restart(); }

  /** `command` começa a partida ou volta ao menu; ver exports.blood. */
  step(controls, command, dt, aspect) {
    this.api.world_frame(this.seed, this.place, this.state.ptr, this.state.length, controls.steer, controls.throttle, controls.fire | command, dt, aspect,
      this.frame.ptr, this.frame.length, this.scene.ptr, this.scene.length);
    // Cópias: a memória do WebAssembly pode se mover quando cresce.
    return { frame: new Frame(this.#read(this.frame, 85).slice()), status: new Status(this.#read(this.scene, 424).slice()) };
  }

  createTerrainBuffer() { return this.#buffer((Core.COLS + 1) * (Core.ROWS + 1) * 8); }
  buildTerrainRows(buffer, chunk, from, to) { this.api.terrain_rows(this.seed, this.place, chunk, from, to, buffer.ptr, buffer.length); }
  readTerrain(buffer) { return this.#read(buffer, buffer.length); }

  buildWater(chunk) {
    this.api.water_mesh(this.seed, this.place, chunk, this.water.ptr, this.water.length);
    return this.#read(this.water, this.water.length);
  }
  buildTrees(chunk) {
    const count = this.api.terrain_trees(this.seed, this.place, chunk, this.trees.ptr, this.trees.length);
    return this.#read(this.trees, count * 6);
  }
  buildBuildings(chunk) {
    const count = this.api.city_buildings(this.seed, this.place, chunk, this.buildings.ptr, this.buildings.length);
    return this.#read(this.buildings, count * 8);
  }
  buildModel(kind) {
    const count = this.api.model_mesh(kind, this.model.ptr, this.model.length);
    return this.#read(this.model, count * 8);
  }
}

/** Leitura nomeada dos dados de um quadro. */
export class Frame {
  constructor(d) {
    this.viewProj = d.subarray(0, 16);
    this.mirrorViewProj = d.subarray(16, 32);
    this.aircraft = d.subarray(32, 48);
    this.eye = d.subarray(48, 51);
    this.right = d.subarray(51, 54);
    this.up = d.subarray(54, 57);
    this.forward = d.subarray(57, 60);
    this.sun = d.subarray(60, 63);
    this.propeller = d[63];
    this.speed = d[64];
    this.distance = d[65];
    this.inside = d[66] > 0;
    this.roll = d[67];
    this.yaw = d[68];
    this.nearViewProj = d.subarray(69, 85);
  }
}

/** Placar, encontros, projéteis e eventos de um quadro. */
export class Status {
  static EVENTS = [, 'shot', 'drone', 'dredger', 'refuel', 'crash', 'arch', 'spark', 'over', 'life', 'start', 'missile', 'lock', 'bay', 'nolock', 'lost'];

  constructor(d) {
    const [items, shots, events, phase, score, lives, fuel, distance, stage, visible, timer, mode] = d;
    Object.assign(this, { score, lives, fuel, distance, stage, timer, ready: phase === 0, flying: phase === 1, crashed: phase >= 2, over: phase === 3,
      planeVisible: visible > 0, tour: mode === 1 });
    const list = (count, at, size, read) => Array.from({ length: count }, (_, i) => read(d.subarray(at + i * size, at + (i + 1) * size)));
    this.items = list(items, 16, 6, ([kind, x, y, z, spin, width]) => ({ kind, position: [x, y, z], spin, width }));
    this.events = list(events, 256, 4, ([kind, x, y, z]) => ({ kind: Status.EVENTS[kind], position: [x, y, z] }));
    this.missiles = list(d[384], 385, 6, ([x, y, z, spin, pitch, code]) => ({ position: [x, y, z], spin, pitch, kind: code % 10, burning: code > 9 }));
    const [radar, heat, rounds, selected, mainDoor, leftDoor, rightDoor, lock, x, y, z, gunDoor] = d.subarray(409, 421);
    // `lock` vai de 0 a 1 enquanto o buscador trava; null quando não há alvo.
    this.arsenal = { radar, heat, rounds, selected, mainDoor, leftDoor, rightDoor, gunDoor, lock: lock < 0 ? null : lock, target: [x, y, z] };
    this.shots = list(shots, 304, 4, ([x, y, z, spin]) => ({ position: [x, y, z], spin }));
  }
}
