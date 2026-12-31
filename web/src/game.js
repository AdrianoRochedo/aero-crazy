import { Core } from './core.js';
import { Effects } from './effects.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Menu } from './menu.js';
import { Renderer } from './renderer.js';
import { Sound } from './sound.js';

/** Liga entrada, simulação, imagem e som no ciclo principal. */
export class Game {
  static START = 2; static TOUR = 4; static MENU = 8; static INSIDE = 16; static JET = 32; static LAUNCH = 64; static SWAP = 128;

  constructor(core, document, settings) {
    this.core = core;
    this.settings = settings;
    this.renderer = new Renderer(document.querySelector('#view'), core, settings);
    this.effects = new Effects(this.renderer.gl);
    this.sound = new Sound(settings);
    this.hud = new Hud(document, settings);
    this.menu = new Menu(document, settings, { play: () => this.play(), quit: () => this.quit() });
    this.soundButton = document.querySelector('#sound');
    this.soundButton.addEventListener('click', () => { this.toggleSound(); this.soundButton.blur(); });
    this.input = new Input(document.defaultView, {
      Enter: (e) => e.target.tagName === 'BUTTON' ? false : this.play(),
      KeyP: () => this.togglePause(), Escape: () => this.togglePause(),
      KeyT: () => settings.next('aircraft'), KeyC: () => settings.next('camera'), KeyM: () => this.toggleSound(),
      KeyF: () => this.arm(Game.LAUNCH), KeyQ: () => this.arm(Game.SWAP),
      blur: () => { if (this.status?.flying) this.pause(true); },
    }, () => !this.menu.screen);
    for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => this.sound.unlock());
    settings.onChange(() => { this.sound.handle({ kind: 'click' }); if (Core.place(settings) !== core.place) this.changePlace(); });
    this.command = 0;
    this.time = 0;
    this.paused = false;
    this.#labelSound();
  }

  play() {
    if (this.paused) this.pause(false);
    else if (!this.status || this.status.ready || this.status.over) this.command = Game.START | (this.settings.mode.tour ? Game.TOUR : 0);
  }
  /** Lança ou troca o míssil; só o F-22 tem mísseis. */
  arm(command) {
    if (this.paused || !this.status?.flying || this.status.tour) return;
    if (this.settings.aircraft.armed) this.command |= command; else this.hud.say('Mísseis só no F-22');
  }
  quit() { this.pause(false); this.command = Game.MENU; }
  pause(on) { this.paused = on; this.sound.hold(on); }
  togglePause() { if (this.paused || this.status?.flying) this.pause(!this.paused); }
  toggleSound() { this.sound.next(); this.#labelSound(); }
  #labelSound() { this.soundButton.textContent = `${this.sound.level.name} (M)`; }

  #viewpoint() {
    const { camera, aircraft } = this.settings;
    return (camera.inside ? Game.INSIDE : 0) | (aircraft.cockpit === 'jato' ? Game.JET : 0);
  }

  changePlace() {
    this.core.moveTo(Core.place(this.settings));
    this.renderer.stream.reset();
    this.renderer.stream.update(0, Infinity);
  }

  start() {
    this.renderer.stream.update(0, Infinity);
    let last = performance.now();
    const loop = (now) => {
      this.tick(Math.min(0.05, Math.max(0, (now - last) / 1000)));
      last = now;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  tick(elapsed) {
    const dt = this.paused ? 0 : elapsed, controls = this.input.controls;
    this.time += dt;
    this.renderer.resize();
    const { frame, status } = this.core.step(controls, this.command | this.#viewpoint(), dt, this.renderer.aspect);
    this.command = 0;
    this.status = status;
    for (const event of status.events) for (const listener of [this.effects, this.sound, this.hud]) listener.handle(event, status);
    this.effects.follow(status.missiles, dt);
    this.effects.particles.update(dt);
    if (this.renderer.lightning.update(dt, frame, this.settings.condition.light.uStorm > 0)) this.sound.handle({ kind: 'thunder' });
    this.renderer.stream.update(frame.distance, 5);
    this.renderer.draw({ frame, status, time: this.time, settings: this.settings, effects: this.effects });
    this.hud.update(frame, status, dt);
    this.menu.show(this.paused ? 'paused' : status.ready ? 'ready' : status.over && status.timer <= 0 ? 'over' : null, status);
    this.sound.update({ dt, frame, status, throttle: controls.throttle, aircraft: this.settings.aircraft, condition: this.settings.condition, mode: this.settings.mode });
  }
}
