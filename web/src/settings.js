import { AIRCRAFT, CAMERAS, CONDITIONS, MODES, SCENERIES } from './catalogs.js';

/** Escolhas do jogador, lembradas entre visitas. */
export class Settings {
  static CATALOGS = { mode: MODES, scenery: SCENERIES, condition: CONDITIONS, aircraft: AIRCRAFT, camera: CAMERAS };

  constructor() {
    this.listeners = [];
    this.choice = {};
    for (const [key, list] of Object.entries(Settings.CATALOGS)) {
      const saved = this.read(key);
      this.choice[key] = list.find((item) => item.id === saved) ?? list[0];
    }
  }

  get mode() { return this.choice.mode; }
  get scenery() { return this.choice.scenery; }
  get condition() { return this.choice.condition; }
  get aircraft() { return this.choice.aircraft; }

  get camera() { return this.choice.camera; }

  onChange(listener) { this.listeners.push(listener); }

  choose(key, id) {
    this.choice[key] = Settings.CATALOGS[key].find((item) => item.id === id) ?? this.choice[key];
    this.write(key, this.choice[key].id);
    this.listeners.forEach((listener) => listener(key));
  }

  next(key) {
    const list = Settings.CATALOGS[key];
    this.choose(key, list[(list.indexOf(this.choice[key]) + 1) % list.length].id);
  }

  read(key) { try { return localStorage.getItem(`aero-crazy.${key}`); } catch { return null; } }
  write(key, value) { try { localStorage.setItem(`aero-crazy.${key}`, value); } catch { /* segue sem lembrar */ } }
}
