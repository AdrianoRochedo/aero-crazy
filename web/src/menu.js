import { Settings } from './settings.js';

/** Telas de início, pausa e fim. As opções vêm dos catálogos. */
export class Menu {
  static LABELS = { mode: 'Modo', scenery: 'Cenário', condition: 'Condição', aircraft: 'Avião', camera: 'Câmera' };

  constructor(root, settings, { play, quit }) {
    this.settings = settings;
    this.panel = root.querySelector('#menu');
    this.title = root.querySelector('#title');
    this.text = root.querySelector('#text');
    this.options = root.querySelector('#options');
    this.playButton = root.querySelector('#play');
    this.quitButton = root.querySelector('#quit');
    this.playButton.addEventListener('click', play);
    this.quitButton.addEventListener('click', quit);
    this.#build(root);
    settings.onChange(() => this.#sync());
  }

  #build(root) {
    for (const [key, list] of Object.entries(Settings.CATALOGS)) {
      const group = root.createElement('fieldset'), legend = root.createElement('legend');
      legend.textContent = Menu.LABELS[key];
      group.append(legend);
      for (const item of list) {
        const label = root.createElement('label'), input = root.createElement('input'), text = root.createElement('span');
        Object.assign(input, { type: 'radio', name: key, value: item.id, checked: this.settings[key] === item });
        input.addEventListener('change', () => this.settings.choose(key, item.id));
        text.textContent = item.name;
        label.append(input, text);
        group.append(label);
      }
      this.options.append(group);
    }
  }

  #sync() {
    for (const input of this.options.querySelectorAll('input')) input.checked = this.settings[input.name].id === input.value;
    if (this.screen === 'ready') this.text.textContent = this.settings.mode.about;
  }

  /** `screen`: ready, paused, over ou null para jogar. */
  show(screen, status) {
    if (screen === this.screen) return;
    this.screen = screen;
    this.panel.hidden = !screen;
    if (!screen) { this.panel.ownerDocument.activeElement?.blur(); return; }
    const score = Math.floor(status.score).toLocaleString('pt-BR');
    const [title, text, action] = {
      ready: ['Aero Crazy', this.settings.mode.about, 'Voar'],
      paused: ['Pausado', 'O avião espera por você.', 'Continuar'],
      over: ['Fim de voo', `${score} pontos em ${(status.distance / 1000).toFixed(1).replace('.', ',')} km.`, 'Voar de novo'],
    }[screen];
    this.title.textContent = title;
    this.text.textContent = text;
    this.playButton.textContent = action;
    this.options.hidden = screen !== 'ready';
    this.quitButton.hidden = screen === 'ready';
    this.playButton.focus();
  }
}
