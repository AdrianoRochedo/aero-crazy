/** Traduz o teclado em comandos. `actions` liga teclas a funções. */
export class Input {
  static HOLD = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'fire' };

  constructor(target, actions, isPlaying) {
    this.held = new Set();
    target.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (Input.HOLD[e.code] && isPlaying()) { this.held.add(e.code); e.preventDefault(); }
      if (!e.repeat && actions[e.code]) { if (actions[e.code](e) !== false) e.preventDefault(); }
    });
    target.addEventListener('keyup', (e) => this.held.delete(e.code));
    target.addEventListener('blur', () => { this.held.clear(); actions.blur(); });
  }

  #on(action) { return [...this.held].some((code) => Input.HOLD[code] === action) ? 1 : 0; }
  get controls() { return { steer: this.#on('right') - this.#on('left'), throttle: this.#on('up') - this.#on('down'), fire: this.#on('fire') }; }
}
