import { Assets } from '../web/src/assets.js';

/** Liga o jogo ao núcleo em C#. A partida vive em objetos do .NET; o JavaScript só lê os resultados. */
export class Engine {
  static NAME = '.NET 11';

  static async load() {
    const { dotnet } = await import(await Assets.url('dotnet.js', 'text/javascript'));
    const runtime = await dotnet.withResourceLoader(Engine.#resource).create();
    const { AeroCrazy } = await runtime.getAssemblyExports('AeroCrazy');
    return new Engine(AeroCrazy.Browser.Exports, runtime);
  }

  /** O .NET pede cada parte pelo nome; todas estão dentro da própria página. */
  static #resource(type, name) {
    if (type === 'dotnetjs' || name.endsWith('.js')) return Assets.syncUrl(name);
    return Assets.bytes(name).then((bytes) => new Response(bytes, { headers: { 'Content-Type': 'application/wasm' } }));
  }

  constructor(api, runtime) {
    this.api = api;
    this.runtime = runtime;
  }

  allocate(floats) { return this.api.Allocate(floats); }
  view(ptr, length) { return this.runtime.localHeapViewF32().subarray(ptr / 4, ptr / 4 + length); }

  start(seed, place) { this.api.Start(seed, place); }
  advance({ steer, throttle }, buttons, dt, aspect, frame, scene) {
    this.api.Advance(steer, throttle, buttons, dt, aspect, frame.ptr, frame.length, scene.ptr, scene.length);
  }

  terrainRows(chunk, from, to, out) { this.api.TerrainRows(chunk, from, to, out.ptr, out.length); }
  trees(chunk, out) { return this.api.Trees(chunk, out.ptr, out.length); }
  water(chunk, out) { this.api.Water(chunk, out.ptr, out.length); }
  buildings(chunk, out) { return this.api.Buildings(chunk, out.ptr, out.length); }
  model(kind, out) { return this.api.Model(kind, out.ptr, out.length); }
}
