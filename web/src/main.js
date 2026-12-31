import { Core } from './core.js';
import { Game } from './game.js';
import { Settings } from './settings.js';

// `Engine` vem de blood/bridge.js ou dotnet/bridge.js; build.mjs escolhe qual entra na página.
const SEED = 7;
try {
  const settings = new Settings();
  const game = new Game(new Core(await Engine.load(), SEED, Core.place(settings)), document, settings);
  game.start();
  globalThis.game = game;
} catch (error) {
  const box = document.querySelector('#error');
  box.hidden = false;
  box.textContent = `Não foi possível abrir o jogo. ${error.message}`;
  console.error(error);
}
