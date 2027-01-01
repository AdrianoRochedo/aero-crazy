import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Browser, CHROME, GAME, SAIDA } from './cdp.mjs';
import { SHOTS } from './cenas.mjs';
// uso: gravar.mjs s01,s02 [previa]   | FFMPEG aponta para o ffmpeg
const [ids, preview] = process.argv.slice(2), FPS = 60, every = preview ? 30 : 1;
mkdirSync(`${SAIDA}/previa`, { recursive: true }); mkdirSync(`${SAIDA}/clipes`, { recursive: true });
const b = await Browser.open(CHROME, SAIDA, { width: 1920, height: 1080 });
try {
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync('diretor.js', 'utf8') });
  await b.send('Page.navigate', { url: GAME });
  while (!(await b.run('!!globalThis.game'))) await new Promise((r) => setTimeout(r, 300));
  await b.run(readFileSync('cenas.mjs', 'utf8').replace('export const SHOTS', 'window.SHOTS'));
  for (const shot of SHOTS.filter((s) => ids.split(',').includes(s.id))) {
    const t0 = Date.now(), dt = (shot.rate ?? 1) / FPS, total = Math.round(shot.dur * FPS);
    await b.run(`Director.setup(SHOTS.find((s) => s.id === '${shot.id}')); Director.seek(${shot.start})`);
    const ff = preview ? null : spawn(process.env.FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-g', '30', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', `${SAIDA}/clipes/${shot.id}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const end = ff && new Promise((ok, no) => ff.on('exit', (c) => c ? no(new Error('ffmpeg ' + c)) : ok()));
    let info;
    for (let i = 0; i < total; i += every) {
      info = await b.run(`Director.seek(${shot.start} + ${i + every} * ${dt}, ${dt})`);
      const jpg = await b.shot('jpeg', preview ? 80 : 96);
      if (preview) writeFileSync(`${SAIDA}/previa/${shot.id}-${String(i).padStart(3, '0')}.jpg`, jpg);
      else if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    if (ff) { ff.stdin.end(); await end; }
    console.log(shot.id, total, 'quadros', ((Date.now() - t0) / 1000).toFixed(1), 's', 'vidas', info.lives, info.log.replace(/[\d.]+ shot, /g, '').slice(-160));
  }
} finally { if (b.logs.length) console.log(b.logs.slice(0, 5).join('\n')); await b.close(); }
