/** Mede um núcleo: abrir, simular a partida e esculpir o terreno. Roda dentro de um quadro só seu, para uma versão não afetar a outra. */
class Bench {
  static WARM_UP = 600; static FRAMES = 3600; static CHUNKS = 6;

  static async run() {
    const opened = performance.now();
    const engine = await Engine.load();
    const core = new Core(engine, 7, 0);
    const load = performance.now() - opened;
    const models = Bench.#time(() => { for (let kind = 0; kind <= 20; kind++) core.buildModel(kind); });
    const step = [0, 1, 2, 3].map((place) => Bench.#fly(core, place));
    const terrain = [0, 1, 2, 3].map((place) => Bench.#sculpt(core, place));
    const mean = (list, key) => list.reduce((sum, item) => sum + item[key], 0) / list.length;
    return { load, models, step: mean(step, 'mean'), slowest: Math.max(...step.map(({ slowest }) => slowest)), terrain: mean(terrain, 'chunk') };
  }

  static #time(work) {
    const start = performance.now();
    work();
    return performance.now() - start;
  }

  /** Guerra com o F-22, tiros e mísseis: o quadro mais trabalhoso do jogo. */
  static #fly(core, place) {
    core.moveTo(place);
    const frame = (i) => core.step({ steer: i % 180 < 25 ? 1 : i % 180 > 89 && i % 180 < 115 ? -1 : 0, throttle: 0, fire: 33 | (i % 60 === 9 ? 64 : 0) },
      i % 60 === 3 ? 2 : 0, 1 / 60, 16 / 9);
    for (let i = 0; i < Bench.WARM_UP; i++) frame(i);
    let slowest = 0;
    const total = Bench.#time(() => {
      for (let i = 0; i < Bench.FRAMES; i++) slowest = Math.max(slowest, Bench.#time(() => frame(i)));
    });
    return { mean: total / Bench.FRAMES, slowest };
  }

  static #sculpt(core, place) {
    core.moveTo(place);
    const buffer = core.ground ??= core.createTerrainBuffer();
    const build = (chunk) => { core.buildTerrainRows(buffer, chunk, 0, Core.ROWS + 1); core.buildWater(chunk); core.buildTrees(chunk); core.buildBuildings(chunk); };
    build(50);
    return { chunk: Bench.#time(() => { for (let chunk = 0; chunk < Bench.CHUNKS; chunk++) build(chunk); }) / Bench.CHUNKS };
  }
}

Bench.run().then((result) => parent.postMessage({ result }, '*'), (error) => parent.postMessage({ error: String(error) }, '*'));
