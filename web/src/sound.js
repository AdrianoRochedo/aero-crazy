/** Todos os sons são sintetizados aqui, na hora; não há gravações. */
class Synth {
  constructor(ctx) {
    this.ctx = ctx;
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  gain(value, target) { const g = this.ctx.createGain(); g.gain.value = value; g.connect(target); return g; }
  filter(type, frequency, target, q = .7) {
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = q; f.connect(target); return f;
  }
  oscillator(type, frequency, target) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = frequency; o.connect(target); return o; }
  hiss(target) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.connect(target); return s; }

  /** Nota com ataque e queda. */
  tone(target, { type = 'sine', from, to = from, at = 0, attack = .005, length, level }) {
    const t = this.ctx.currentTime + at, g = this.gain(0, target), o = this.oscillator(type, from, g);
    o.frequency.setValueAtTime(from, t);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + length);
    o.start(t); o.stop(t + length + .05);
  }

  burst(target, { type = 'lowpass', from, to = from, at = 0, length, level, q = .7 }) {
    const t = this.ctx.currentTime + at, g = this.gain(0, target), f = this.filter(type, from, g, q), s = this.hiss(f);
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + length);
    s.start(t, Math.random()); s.stop(t + length + .05);
  }
}

/** Motor contínuo: hélice pulsante ou jato, conforme o avião. */
class EngineVoice {
  constructor(synth, output) {
    this.ctx = synth.ctx;
    this.level = synth.gain(0, output);
    this.prop = synth.gain(0, this.level);
    const body = synth.filter('lowpass', 520, this.prop);
    const chop = synth.gain(.5, body);
    this.propOscillators = [['sawtooth', 1], ['square', 1.503], ['sawtooth', .5]].map(([type, ratio]) => ({ ratio, node: synth.oscillator(type, 60, chop) }));
    this.chopper = synth.oscillator('sine', 20, synth.gain(.42, chop.gain));
    this.jet = synth.gain(0, level(this));
    this.roar = synth.filter('lowpass', 500, this.jet);
    this.whine = synth.oscillator('triangle', 900, synth.gain(.025, this.jet));
    const roarSource = synth.hiss(this.roar);
    this.rumble = synth.oscillator('sawtooth', 46, synth.filter('lowpass', 130, synth.gain(.35, this.jet)));
    [...this.propOscillators.map((o) => o.node), this.chopper, this.whine, roarSource, this.rumble].forEach((n) => n.start());
    function level(self) { return self.level; }
  }

  update(voice, speed, throttle, audible) {
    const t = this.ctx.currentTime, ease = .12, k = Math.min(1, Math.max(0, (speed - 32) / 60)) + throttle * .08;
    const set = (param, value) => param.setTargetAtTime(value, t, ease);
    set(this.level.gain, audible ? .30 + .12 * k : 0);
    set(this.prop.gain, voice === 'helice' ? .55 : 0);
    set(this.jet.gain, voice === 'jato' ? .8 : 0);
    const pitch = 52 + 46 * k;
    this.propOscillators.forEach((o) => set(o.node.frequency, pitch * o.ratio));
    set(this.chopper.frequency, 17 + 15 * k);
    set(this.roar.frequency, 340 + 1100 * k);
    set(this.whine.frequency, 820 + 900 * k);
    set(this.rumble.frequency, 42 + 24 * k);
  }
}

/** Vento e chuva: rajadas na tempestade, silêncio macio na neve. */
class Ambience {
  constructor(synth, output) {
    this.ctx = synth.ctx;
    this.wind = synth.gain(0, output);
    this.windTone = synth.filter('bandpass', 420, this.wind, .6);
    this.rain = synth.gain(0, output);
    synth.hiss(this.windTone).start();
    synth.hiss(synth.filter('highpass', 1700, this.rain)).start();
  }
  update(speed, { uRain, uStorm, uFrost }) {
    const t = this.ctx.currentTime;
    this.wind.gain.setTargetAtTime((.05 + speed * .0011) * (1 + uStorm * (1.1 + .7 * Math.sin(t * .9) * Math.sin(t * .37))), t, .3);
    this.windTone.frequency.setTargetAtTime((260 + speed * 5) * (uFrost ? .7 : 1 + .25 * uStorm * Math.sin(t * .6)), t, .3);
    this.rain.gain.setTargetAtTime(uRain * (.085 + .045 * uStorm), t, .5);
  }
}

/** Trilha original, composta por regras: acordes lentos, baixo e melodia sorteada na escala. */
class Score {
  static SCALE = [0, 2, 3, 5, 7, 9, 10];
  static ROOT = 146.83;
  static CHORDS = [[0, 2, 4, 8], [3, 5, 7, 9], [-1, 1, 3, 6], [4, 6, 8, 11], [0, 4, 7, 9], [-2, 2, 5, 7]];

  constructor(synth, output) {
    this.synth = synth; this.ctx = synth.ctx;
    this.output = synth.gain(.5, output);
    const echo = this.ctx.createDelay(1); echo.delayTime.value = .42;
    const feedback = synth.gain(.34, echo); echo.connect(feedback); echo.connect(this.output);
    this.send = synth.gain(.35, echo);
    this.next = 0; this.beat = 0; this.degree = 7; this.chord = 0;
  }

  pitch(degree) {
    const octave = Math.floor(degree / 7), step = ((degree % 7) + 7) % 7;
    return Score.ROOT * 2 ** (octave + Score.SCALE[step] / 12);
  }

  update(calm) {
    const now = this.ctx.currentTime;
    if (this.next < now) this.next = now + .05;
    while (this.next < now + .25) { this.#play(this.next - now, calm); this.next += (calm ? .5 : .32); this.beat++; }
  }

  #play(at, calm) {
    const { synth, output, send } = this, bar = this.beat % 16;
    if (bar === 0) {
      this.chord = (this.chord + 1 + Math.floor(Math.random() * 2)) % Score.CHORDS.length;
      const length = (calm ? .5 : .32) * 17;
      for (const degree of Score.CHORDS[this.chord])
        for (const target of [output, send]) synth.tone(target, { type: 'triangle', from: this.pitch(degree), at, attack: length * .3, length, level: .05 });
    }
    const root = Score.CHORDS[this.chord][0];
    if (calm ? bar % 8 === 0 : [0, 3, 6, 10, 12].includes(bar))
      synth.tone(output, { type: 'triangle', from: this.pitch(root - 7), at, length: calm ? 1.8 : .34, level: .24 });
    if (!calm && bar % 4 === 2) synth.burst(output, { type: 'highpass', from: 6500, at, length: .05, level: .05 });
    if (!calm && bar % 8 === 0) synth.tone(output, { from: 110, to: 42, at, length: .22, level: .34 });
    if (Math.random() < (calm ? .34 : .42)) {
      const move = [-2, -1, -1, 1, 1, 2, 3][Math.floor(Math.random() * 7)];
      this.degree = Math.min(14, Math.max(5, this.degree + move));
      for (const target of [output, send]) synth.tone(target, { type: 'sine', from: this.pitch(this.degree), at, length: calm ? 1.4 : .6, level: .085 });
    }
  }
}

/** Tom do buscador: ronco para o AIM-9, pulsos de radar para o AIM-120. Sobe quando o alvo é travado. */
class SeekerVoice {
  constructor(synth, output) {
    this.ctx = synth.ctx;
    this.heat = synth.gain(0, output); this.radar = synth.gain(0, output);
    this.growl = synth.oscillator('sawtooth', 210, synth.filter('bandpass', 700, this.heat, 1.4));
    this.wobble = synth.oscillator('sine', 27, synth.gain(60, this.growl.frequency));
    const pulse = synth.gain(.5, this.radar);
    this.beep = synth.oscillator('sine', 940, pulse);
    this.rate = synth.oscillator('square', 5, synth.gain(.5, pulse.gain));
    [this.growl, this.wobble, this.beep, this.rate].forEach((n) => n.start());
  }

  update({ selected, lock }, active) {
    const t = this.ctx.currentTime, set = (param, value) => param.setTargetAtTime(value, t, .04), on = active && lock !== null;
    set(this.heat.gain, on && selected === 2 ? .035 + .035 * lock : 0);
    set(this.radar.gain, on && selected === 1 ? .02 + .012 * lock : 0);
    set(this.growl.frequency, lock >= 1 ? 420 : 210);
    set(this.rate.frequency, lock >= 1 ? 14 : 5);
  }
}

/** Efeitos curtos, um por evento da simulação. */
class Cues {
  constructor(synth, output) { this.synth = synth; this.output = output; }

  play(kind) {
    const { synth: s, output: o } = this;
    const melody = (notes, step, options) => notes.forEach((from, i) => s.tone(o, { from, at: i * step, ...options }));
    const blast = (size) => {
      s.burst(o, { from: 2600, to: 70, length: .7 * size, level: .55 });
      s.tone(o, { from: 120, to: 28, length: .6 * size, level: .6 });
      s.burst(o, { type: 'bandpass', from: 900, to: 300, at: .06, length: .4 * size, level: .22, q: 2 });
    };
    ({
      shot: () => { s.tone(o, { type: 'square', from: 640, to: 150, length: .09, level: .075 }); s.burst(o, { type: 'bandpass', from: 3400, to: 1100, length: .07, level: .2 }); },
      drone: () => { blast(1); s.tone(o, { type: 'sawtooth', from: 880, to: 110, length: .45, level: .07 }); },
      dredger: () => { blast(1.7); [0, .12, .27].forEach((at) => s.tone(o, { type: 'triangle', from: 210 + at * 300, to: 170, at, length: .5, level: .12 })); },
      cannon: () => { s.burst(o, { from: 1500, to: 240, length: .075, level: .34 }); s.tone(o, { type: 'sawtooth', from: 170, to: 80, length: .06, level: .12 }); },
      bay: () => { s.burst(o, { type: 'bandpass', from: 500, to: 900, length: .16, level: .22, q: 3 }); s.tone(o, { from: 150, to: 60, at: .13, length: .12, level: .3 }); },
      missile: () => { s.burst(o, { type: 'bandpass', from: 500, to: 2600, at: .1, length: .35, level: .5, q: .8 }); s.burst(o, { from: 3200, to: 160, at: .3, length: 1.7, level: .5 }); s.tone(o, { from: 95, to: 38, at: .25, length: 1.1, level: .3 }); },
      lock: () => melody([1180, 1180, 1570], .07, { type: 'square', length: .06, level: .05 }),
      nolock: () => melody([330, 262], .1, { type: 'square', length: .09, level: .05 }),
      lost: () => blast(.6),
      crash: () => blast(2.2),
      thunder: () => { s.burst(o, { from: 900, to: 60, length: 3.4, level: .55 }); s.burst(o, { from: 220, to: 45, at: .35, length: 4, level: .6 }); s.tone(o, { from: 52, to: 26, attack: .2, length: 2.6, level: .3 }); },
      spark: () => s.tone(o, { type: 'triangle', from: 2300, to: 1500, length: .1, level: .09 }),
      refuel: () => melody([440, 554, 659, 988], .07, { type: 'triangle', length: .5, level: .15 }),
      arch: () => melody([294, 440, 587, 698], .1, { type: 'triangle', attack: .04, length: 1.1, level: .13 }),
      life: () => melody([523, 659, 784, 1047, 1319], .08, { type: 'triangle', length: .5, level: .14 }),
      start: () => melody([220, 330, 440], .09, { type: 'triangle', length: .5, level: .15 }),
      over: () => melody([392, 349, 294, 220], .24, { type: 'triangle', attack: .03, length: 1, level: .16 }),
      low: () => melody([740, 622], .13, { type: 'square', length: .12, level: .045 }),
      click: () => s.tone(o, { type: 'triangle', from: 620, length: .06, level: .09 }),
    })[kind]?.();
  }
}

/** Mesa de som. O navegador só libera áudio depois de uma tecla ou clique. */
export class Sound {
  static LEVELS = [{ id: 'tudo', name: 'Som ligado', effects: 1, music: 1 }, { id: 'efeitos', name: 'Sem música', effects: 1, music: 0 }, { id: 'mudo', name: 'Mudo', effects: 0, music: 0 }];

  constructor(settings) {
    this.settings = settings;
    this.level = Sound.LEVELS.find((l) => l.id === settings.read('som')) ?? Sound.LEVELS[0];
    this.warning = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.held) this.ctx.resume(); return; }
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    const ctx = this.ctx = new Context(), synth = new Synth(ctx);
    this.output = ctx.createDynamicsCompressor();
    this.output.connect(ctx.destination);
    this.effects = synth.gain(this.level.effects * .8, this.output);
    this.music = synth.gain(this.level.music * .55, this.output);
    // A cabine abafa o que vem de fora: motor, vento e chuva.
    this.hull = synth.filter('lowpass', 18000, this.effects, .5);
    this.engine = new EngineVoice(synth, this.hull);
    this.ambience = new Ambience(synth, this.hull);
    this.score = new Score(synth, this.music);
    this.seeker = new SeekerVoice(synth, this.effects);
    this.cues = new Cues(synth, this.effects);
  }

  hold(paused) { this.held = paused; if (this.ctx) paused ? this.ctx.suspend() : this.ctx.resume(); }

  next() {
    this.level = Sound.LEVELS[(Sound.LEVELS.indexOf(this.level) + 1) % Sound.LEVELS.length];
    this.settings.write('som', this.level.id);
    if (!this.ctx) return;
    this.effects.gain.setTargetAtTime(this.level.effects * .8, this.ctx.currentTime, .05);
    this.music.gain.setTargetAtTime(this.level.music * .55, this.ctx.currentTime, .05);
  }

  handle({ kind }) { this.cues?.play(kind === 'shot' && this.settings.aircraft.armed ? 'cannon' : kind); }

  update({ dt, frame, status, throttle, aircraft, condition, mode }) {
    if (!this.ctx) return;
    this.engine.update(aircraft.voice, frame.speed, throttle, !status.crashed);
    this.ambience.update(frame.speed, condition.light);
    this.hull.frequency.setTargetAtTime(frame.inside ? 900 : 18000, this.ctx.currentTime, .08);
    this.score.update(mode.tour || !status.flying);
    this.seeker.update(status.arsenal, status.flying && !mode.tour && Boolean(aircraft.armed));
    this.warning -= dt;
    if (status.flying && !mode.tour && status.fuel < .25 && this.warning <= 0) { this.cues.play('low'); this.warning = .4 + status.fuel * 4; }
  }
}
