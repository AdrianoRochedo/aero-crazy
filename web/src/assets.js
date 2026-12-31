/** Arquivos que a página carrega dentro de si, comprimidos: é o que permite abrir o jogo com dois cliques. */
export class Assets {
  static #urls = new Map();

  static async bytes(name) {
    const packed = Uint8Array.from(atob(globalThis.AERO_ASSETS[name]), (c) => c.charCodeAt(0));
    return new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }

  static async url(name, type) {
    // Módulos pedidos por outros módulos precisam de um endereço imediato.
    const scripts = Object.keys(globalThis.AERO_ASSETS).filter((file) => file.endsWith('.js'));
    await Promise.all(scripts.map(async (file) => Assets.#urls.set(file, URL.createObjectURL(new Blob([await Assets.bytes(file)], { type })))));
    return Assets.syncUrl(name);
  }

  static syncUrl(name) { return Assets.#urls.get(name); }
}
