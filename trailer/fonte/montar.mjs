import { mkdirSync, writeFileSync } from 'node:fs';
import { SAIDA } from './cdp.mjs';
import { SHOTS } from './cenas.mjs';
/** Gera a composição do HyperFrames a partir do roteiro: cenas em sequência, sons por cena, trilha e textos. */
mkdirSync(`${SAIDA}/montagem/assets`, { recursive: true });
const TITLES = { s01: { title: 'Siga o rio.' }, s02: { title: 'Voe baixo.', place: 'Cânion Rubro' }, s03: { place: 'Fiordes da Aurora' }, s04: { place: 'Porto Lume' },
  s05: { title: 'Enfrente o tempo.' }, s07: { title: 'Assuma o comando.', css: 'top' }, s08: { title: 'Derrube as máquinas.', css: 'high' } };
const SOUND = { s01: .32, s02: .28, s03: .25, s04: .3, s05: .7, s06: .28, s07: .85, s08: .85, s09: .7, s10: .8, s11: .3 }, TAIL = { s05: 2.5 }, END = 35, TOTAL = 40;
const r = (n) => +n.toFixed(4); let at = 0; const video = [], audio = [], text = [], tween = [];
SHOTS.forEach((s, i) => {
  video.push(`<video id="${s.id}" src="assets/${s.id}.mp4" muted playsinline data-start="${r(at)}" data-duration="${s.dur}" data-track-index="0"></video>`);
  audio.push(`<audio id="a${s.id}" src="assets/${s.id}.wav" data-start="${r(at)}" data-duration="${r(Math.min(s.dur + (TAIL[s.id] ?? .6), TOTAL - at))}" data-volume="${SOUND[s.id] ?? .8}"${s.id === 's11' ? ' data-fade-out="2"' : ''} data-track-index="${1 + i % 3}"></audio>`);
  const t = TITLES[s.id];
  if (t) { const from = at + (i ? .15 : 1), stay = at + s.dur - from - .1;
    text.push(`<div id="t-${s.id}" class="clip text ${t.css ?? ''}" data-start="${r(from)}" data-duration="${r(stay)}" data-track-index="5">${t.place ? `<p>${t.place}</p>` : ''}${t.title ? `<h2>${t.title}</h2>` : ''}</div>`);
    tween.push(`tl.fromTo('#t-${s.id}', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'power3.out' }, ${r(from)}).to('#t-${s.id}', { opacity: 0, duration: .25 }, ${r(from + stay - .25)});`); }
  at += s.dur;
});
if (Math.abs(at - TOTAL) > 1e-6) throw new Error(`As cenas somam ${at} s`);
writeFileSync(`${SAIDA}/montagem/index.html`, `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1920, height=1080">
<title>Aero Crazy, trailer</title>
<script src="assets/gsap.min.js"></script>
<style>
/* Letra do próprio jogo no Windows. Os arquivos vêm de C:/Windows/Fonts e não são distribuídos. */
@font-face { font-family: Painel; src: url(assets/segoeui.ttf); font-weight: 400; }
@font-face { font-family: Painel; src: url(assets/seguisb.ttf); font-weight: 600; }
@font-face { font-family: Painel; src: url(assets/segoeuib.ttf); font-weight: 700; }
body { margin: 0; background: #0b1418; }
#root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #0b1418; color: #fff; font-family: Painel, sans-serif; }
#footage, #footage video { position: absolute; inset: 0; width: 100%; height: 100%; }
#footage video { object-fit: cover; }
.text { position: absolute; left: 96px; bottom: 90px; z-index: 2; }
.text.top { top: 110px; bottom: auto; }
.text.high { bottom: 205px; }
h2 { margin: 0; font-size: 126px; line-height: 1; font-weight: 700; text-shadow: 0 4px 46px #000b, 0 0 12px #0008; }
.text p { margin: 0 0 14px; font-size: 54px; line-height: 1.1; font-weight: 600; color: #f0e4cf; text-shadow: 0 0 28px #000d, 0 0 8px #000b; }
#end { position: absolute; inset: 0; z-index: 3; display: grid; place-content: center; text-align: center; background: #0b1418a8; }
#end b { font-size: 230px; line-height: 1; font-weight: 700; }
#end span { margin-top: 46px; font-size: 68px; }
#end i { margin-top: 18px; font-size: 56px; font-style: normal; font-weight: 600; color: #f0e4cf; }
#black { position: absolute; inset: 0; z-index: 4; background: #000; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-fps="60" data-width="1920" data-height="1080">
<div id="footage">
${video.join('\n')}
</div>
${text.join('\n')}
<div id="end" class="clip" data-start="${END}" data-duration="${TOTAL - END}" data-track-index="6"><b id="name">Aero Crazy</b><span id="call">Jogue grátis no navegador</span><i id="link">adrianorochedo.github.io/aero-crazy</i></div>
<div id="black" class="clip" data-start="0" data-duration="0.8" data-track-index="7"></div>
${audio.join('\n')}
<audio id="music" src="assets/musica.wav" data-start="0" data-duration="${TOTAL}" data-volume="${SOUND.music ?? 1}" data-fade-out="2.5" data-track-index="4"></audio>
</div>
<script>
const tl = gsap.timeline({ paused: true });
tl.fromTo('#black', { opacity: 1 }, { opacity: 0, duration: .8, ease: 'power1.inOut' }, 0);
${tween.join('\n')}
tl.fromTo('#end', { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power1.out' }, ${END});
tl.fromTo('#name', { scale: 1.08 }, { scale: 1, duration: 1.4, ease: 'power3.out' }, ${END});
tl.fromTo('#call', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, ease: 'power2.out' }, ${END + .6});
tl.fromTo('#link', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, ease: 'power2.out' }, ${END + .9});
window.__timelines = window.__timelines || {};
window.__timelines.main = tl;
</script>
</body>
</html>
`);
