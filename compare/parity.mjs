// Confere se os núcleos em Blood e em C# produzem o mesmo jogo, com as mesmas entradas.
// Uso: node compare/parity.mjs     (depois de node build.mjs)
import { blood, dotnet } from './engines.mjs';

const CONTROLS = { idle: 0, fire: 1, start: 2, tour: 4, inside: 16, jet: 32, launch: 64, swap: 128 };
const engines = [await blood(), await dotnet()];
const SEED = 7;
let failures = 0;

const allocated = (length) => engines.map((engine) => ({ ptr: engine.allocate(length), length }));
const read = (buffers, length) => engines.map((engine, i) => engine.view(buffers[i].ptr, length));

/** Maior diferença entre dois resultados, e onde ela está. */
function gap([a, b]) {
  let worst = 0, at = -1;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i]);
    if (!(d <= worst)) { worst = d; at = i; }
  }
  return { worst, at };
}

function report(name, ok, detail) {
  if (!ok) failures++;
  console.log(`${ok ? 'ok    ' : 'FALHOU'} ${name}: ${detail}`);
}

const mesh = allocated(160000);
for (let kind = 0; kind <= 20; kind++) {
  const counts = engines.map((engine, i) => engine.model(kind, mesh[i]));
  const { worst } = gap(read(mesh, counts[0] * 8));
  if (counts[0] !== counts[1] || worst > 1e-3) report(`modelo ${kind}`, false, `${counts} vértices, diferença ${worst}`);
}
report('21 modelos 3D', failures === 0, 'mesmos vértices');

const ground = allocated(151 * 73 * 8), water = allocated(91 * 49 * 4), trees = allocated(420 * 6), buildings = allocated(64 * 8);
for (let place = 0; place < 4; place++) {
  engines.forEach((engine) => engine.start(SEED, place + (place % 2 ? 16 : 0)));
  const worst = { chão: 0, água: 0, árvores: 0, prédios: 0 };
  let same = true;
  for (const chunk of [0, 3, 11]) {
    engines.forEach((engine, i) => { engine.terrainRows(chunk, 0, 73, ground[i]); engine.water(chunk, water[i]); });
    const t = engines.map((engine, i) => engine.trees(chunk, trees[i])), b = engines.map((engine, i) => engine.buildings(chunk, buildings[i]));
    same &&= t[0] === t[1] && b[0] === b[1];
    worst.chão = Math.max(worst.chão, gap(read(ground, 151 * 73 * 8)).worst);
    worst.água = Math.max(worst.água, gap(read(water, 91 * 49 * 4)).worst);
    worst.árvores = Math.max(worst.árvores, gap(read(trees, t[0] * 6)).worst);
    worst.prédios = Math.max(worst.prédios, gap(read(buildings, b[0] * 8)).worst);
  }
  report(`cenário ${place}`, same && Object.values(worst).every((v) => v < 0.05), Object.entries(worst).map(([k, v]) => `${k} ${v.toExponential(1)}`).join(', '));
}

const frame = allocated(85), scene = allocated(424);
const random = (seed) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
/** Voo com comandos sorteados, iguais para os dois núcleos. */
for (const [name, place, extra] of [['guerra, dupla cauda', 0, 0], ['guerra, F-22', 1, 32], ['guerra, F-22', 2, 48], ['guerra, F-22', 3, 32], ['passeio', 1, 4], ['passeio, por dentro', 3, 20]]) {
  engines.forEach((engine) => engine.start(SEED, place));
  const next = random(place * 100 + extra);
  let steer = 0, throttle = 0, worst = 0, first = null, events = 0, kinds = new Set();
  const frames = 3000; // Mais longo que isso, a última casa decimal da exponencial, diferente em cada linguagem, pode mudar um desvio raspando na pedra.
  for (let i = 0; i < frames; i++) {
    if (i % 25 === 0) { const r = next(); steer = r < 0.3 ? -1 : r < 0.6 ? 1 : 0; throttle = next() < 0.3 ? 1 : 0; }
    let buttons = extra | (next() < 0.5 ? CONTROLS.fire : 0) | (i % 40 === 5 ? CONTROLS.start : 0);
    if (i % 30 === 9) buttons |= CONTROLS.launch;
    if (i % 900 === 450) buttons |= CONTROLS.swap;
    engines.forEach((engine, k) => engine.advance({ steer, throttle }, buttons, 1 / 60, 16 / 9, frame[k], scene[k]));
    const [a, b] = read(scene, 424);
    for (let e = 0; e < a[2]; e++) { events++; kinds.add(a[256 + e * 4]); }
    const same = [0, 1, 2, 3, 5, 8, 9, 11, 384, 409, 410, 411, 412].every((k) => a[k] === b[k]) && [0, 1, 2, 3].every((e) => a[256 + e * 4] === b[256 + e * 4]);
    const drift = gap(read(frame, 85)).worst;
    worst = Math.max(worst, drift);
    if (!first && (!same || drift > 1)) { first = i; report(`voo ${name}, cenário ${place}`, false, `divergiu no quadro ${i}: ${drift} ${[...a.slice(0, 12)]} | ${[...b.slice(0, 12)]}`); break; }
  }
  if (first === null) report(`voo ${name}, cenário ${place}`, true, `${frames} quadros, ${events} eventos (${[...kinds].sort((x, y) => x - y)}), maior diferença ${worst.toExponential(1)}`);
}
process.exit(failures ? 1 : 0);
