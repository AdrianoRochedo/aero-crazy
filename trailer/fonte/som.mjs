import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Browser, CHROME, GAME, SAIDA } from './cdp.mjs';
import { SHOTS } from './cenas.mjs';
// O próprio jogo toca em um contexto de áudio sem placa de som: cada quadro é simulado no instante exato em que soaria.
const RATE = 48000, FADE = .6, TAILS = { s05: 2.5 };
mkdirSync(`${SAIDA}/som`, { recursive: true });
const b = await Browser.open(CHROME, SAIDA, { width: 320, height: 180 });
const save = async (name, seconds) => {
  const size = await b.run('wave.length'), parts = [];
  for (let at = 0; at < size; at += 3e6) parts.push(Buffer.from(await b.run(`encode(${at}, ${at + 3e6})`), 'base64'));
  const data = Buffer.concat(parts), head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
  writeFileSync(`${SAIDA}/som/${name}.wav`, Buffer.concat([head, data])); console.log(name, seconds.toFixed(2), 's, pico', await b.run('peak'));
};
try {
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync('diretor.js', 'utf8') });
  await b.send('Page.navigate', { url: GAME });
  while (!(await b.run('!!globalThis.game'))) await new Promise((r) => setTimeout(r, 300));
  await b.run(readFileSync('cenas.mjs', 'utf8').replace('export const SHOTS', 'window.SHOTS'));
  await b.run(`
    window.encode = (from, to) => { const u = wave.subarray(from, to); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    window.record = async (seconds, { effects, music }, frame) => {
      const ctx = new OfflineAudioContext(2, Math.ceil(seconds * ${RATE}), ${RATE}), sound = game.sound, real = window.AudioContext;
      window.AudioContext = function () { return ctx; }; sound.ctx = undefined; sound.level = { id: 'trailer', name: '', effects, music };
      sound.warning = 99; frame(-1); sound.unlock(); window.AudioContext = real;
      for (let i = 0; i < Math.floor(seconds * 60); i++) ctx.suspend(i / 60).then(() => { frame(i); ctx.resume(); });
      const out = await ctx.startRendering(), l = out.getChannelData(0), r = out.getChannelData(1), pcm = new Int16Array(l.length * 2);
      window.peak = 0;
      for (let i = 0; i < l.length; i++) { const fade = Math.min(1, i / 480, (l.length - i) / (${RATE} * ${FADE})); for (const [k, c] of [[0, l], [1, r]]) { const v = c[i] * fade; window.peak = Math.max(window.peak, Math.abs(v)); pcm[i * 2 + k] = Math.max(-1, Math.min(1, v)) * 32767; } }
      sound.ctx = undefined; sound.cues = undefined; window.wave = new Uint8Array(pcm.buffer);
    };`);
  for (const shot of SHOTS) {
    const seconds = shot.dur + (TAILS[shot.id] ?? FADE), dt = (shot.rate ?? 1) / 60;
    await b.run(`Director.setup(SHOTS.find((s) => s.id === '${shot.id}')); Director.seek(${shot.start})`);
    await b.run(`record(${seconds}, { effects: 1, music: 0 }, (i) => { if (i < 0) return; game.renderer.draw = () => {};
      for (const [at, bit] of Director.shot.press ?? []) if (Director.t <= at && at < Director.t + ${dt}) game.command |= bit;
      game.tick(${dt}); Director.t += ${dt}; })`);
    await save(shot.id, seconds);
  }
  // Trilha única: calma na abertura, ritmo de combate no meio, calma de novo no arco.
  await b.run(`Director.setup({ random: 5, free: true, set: {} }); game.tick(0);
    record(41, { effects: 0, music: 1 }, (i) => { if (i >= 0) game.sound.score.update(i / 60 < 15.9 || i / 60 > 31); })`);
  await save('musica', 41);
} finally { if (b.logs.length) console.log(b.logs.slice(0, 5).join('\n')); await b.close(); }
