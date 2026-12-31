/** Painel de voo. */
export class Hud {
  constructor(root, settings) {
    this.settings = settings;
    this.root = root.querySelector('#hud');
    this.fields = Object.fromEntries(['speed', 'distance', 'score', 'best', 'lives', 'stage'].map((id) => [id, root.querySelector(`#${id}`)]));
    this.fuel = root.querySelector('#fuel');
    this.notice = root.querySelector('#notice');
    this.best = Number(settings.read('recorde')) || 0;
    this.noticeTime = 0;
    this.arms = root.querySelector('#arms');
    this.slots = Object.fromEntries(['radar', 'heat', 'rounds'].map((id) => [id, root.querySelector(`#${id}`)]));
    this.target = root.querySelector('#target');
    this.range = this.target.querySelector('output');
  }

  static number(value) { return Math.floor(value).toLocaleString('pt-BR'); }

  say(text) { this.notice.textContent = text; this.noticeTime = 2.2; }

  handle({ kind }, status) {
    const text = { arch: `Trecho ${status.stage}`, life: 'Vida extra', refuel: 'Combustível +50%', start: this.settings.mode.tour ? 'Bom passeio' : 'Boa sorte' }[kind];
    if (text) this.say(text);
    if (kind === 'nolock') { const { selected, radar, heat } = status.arsenal; this.say((selected === 2 ? heat : radar) ? 'Sem alvo travado' : 'Sem mísseis deste tipo'); }
    if (kind === 'over' && status.score > this.best) { this.best = Math.floor(status.score); this.settings.write('recorde', this.best); }
  }

  /** Carga das armas e moldura sobre o alvo, na posição em que ele aparece na tela. */
  #weapons(frame, { arsenal, tour, flying }) {
    const armed = this.settings.aircraft.armed && !tour, { lock, target: [x, y, z], selected } = arsenal, m = frame.viewProj;
    this.arms.hidden = !armed;
    for (const id of ['radar', 'heat', 'rounds']) { const text = String(arsenal[id]); if (this.slots[id].textContent !== text) this.slots[id].textContent = text; }
    this.arms.dataset.selected = selected === 2 ? 'heat' : 'radar';
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    this.target.hidden = !armed || !flying || lock === null || w <= 0;
    if (this.target.hidden) return;
    const u = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, v = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
    this.target.style.transform = `translate(${(u * .5 + .5) * innerWidth}px, ${(.5 - v * .5) * innerHeight}px) translate(-50%, -50%)`;
    this.target.style.setProperty('--size', `${Math.round(74 - 30 * lock)}px`);
    this.target.classList.toggle('locked', lock >= 1);
    this.range.textContent = `${lock >= 1 ? 'Travado' : 'Mirando'} ${Math.round(w / 10) * 10} m`;
  }

  update(frame, status, dt) {
    this.#weapons(frame, status);
    this.root.hidden = status.ready;
    this.root.classList.toggle('tour', status.tour);
    this.root.classList.toggle('inside', frame.inside);
    const show = (id, text) => { if (this.fields[id].textContent !== text) this.fields[id].textContent = text; };
    show('speed', `${Math.round(frame.speed * 3.6)} km/h`);
    show('distance', `${(status.distance / 1000).toFixed(1).replace('.', ',')} km`);
    show('score', Hud.number(status.score));
    show('best', Hud.number(Math.max(this.best, status.score)));
    show('lives', String(status.lives));
    show('stage', String(status.stage));
    this.fuel.style.setProperty('--level', status.fuel);
    this.fuel.setAttribute('aria-valuenow', Math.round(status.fuel * 100));
    this.fuel.classList.toggle('low', status.fuel < .25);
    this.noticeTime -= dt;
    this.notice.classList.toggle('on', this.noticeTime > 0);
  }
}
