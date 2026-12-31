import { Core } from './core.js';
import { Game } from './game.js';
import { Settings } from './settings.js';

const SEED = 7;
try {
  const embedded = globalThis.CANYON_WASM;
  const bytes = embedded ? Uint8Array.from(atob(embedded), (c) => c.charCodeAt(0)) : await (await fetch('canyon.wasm')).arrayBuffer();
  const settings = new Settings();
  const game = new Game(await Core.load(bytes, SEED, Core.place(settings)), document, settings);
  game.start();
  globalThis.game = game;
} catch (error) {
  const box = document.querySelector('#error');
  box.hidden = false;
  box.textContent = `Não foi possível abrir o jogo. ${error.message}`;
  console.error(error);
}
