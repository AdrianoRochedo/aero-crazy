/** Cenas do trailer. `start` é o instante da partida em que a cena começa; `rate` abaixo de 1 é câmera lenta. */
export const SHOTS = [
  { id: 's01', start: 11.5, dur: 4, set: { scenery: 'arquipelago', condition: 'por-do-sol', aircraft: 'f-22' },
    camera: (t) => { const k = 1 - (1 - Math.min(1, Math.max(0, (t - 11.5) / 4))) ** 2.2; return { at: [-7 + 3 * k, -7, 9 - 33 * k], look: [0, 3 - 2 * k, 60], fov: .55 }; } },
  { id: 's02', start: 5.5, dur: 3, set: { scenery: 'canion', condition: 'dia', aircraft: 'dupla-cauda' }, weave: (t) => 14 * Math.sin(t * 1.5), camera: () => ({ at: [-9, 2.5, -15], look: [2, 0, 12], fov: .55 }) },
  { id: 's03', start: 9.7, dur: 2.5, set: { scenery: 'fiordes', condition: 'noite', aircraft: 'dupla-cauda' }, camera: () => ({ at: [5, 3, -20], look: [0, 9, 20], fov: .7 }) },
  { id: 's04', start: 5, dur: 2.5, set: { scenery: 'porto', condition: 'noite', aircraft: 'f-22' }, weave: (t) => 9 * Math.sin(t * 1.6), camera: () => ({ at: [0, 5, -20], look: [0, 3, 15], fov: .6 }) },
  { id: 's05', start: 2.1, dur: 2.5, set: { scenery: 'fiordes', condition: 'tempestade', aircraft: 'f-22' } },
  { id: 's06', start: 4.2, dur: 2, set: { scenery: 'canion', condition: 'neve', aircraft: 'dupla-cauda' }, camera: (t) => ({ at: [12, 2, 13 - 3 * (t - 4.2)], look: [0, 1, 0], fov: .5 }) },
  { id: 's07', start: 7.5, dur: 3.5, seed: 11, hunt: true, set: { mode: 'guerra', scenery: 'canion', condition: 'dia', aircraft: 'f-22', camera: 'cabine' } },
  { id: 's08', start: 7.4, dur: 4, hunt: true, hud: true, set: { mode: 'guerra', scenery: 'canion', condition: 'por-do-sol', aircraft: 'f-22' } },
  { id: 's09', start: 5.25, dur: 3, rate: .27, press: [[5.3, 64]], set: { mode: 'guerra', scenery: 'canion', condition: 'dia', aircraft: 'f-22' }, camera: () => ({ at: [6, -5.5, 10], look: [0, 0, -1], fov: .5 }) },
  { id: 's10', start: 5.5, dur: 4, rate: .75, press: [[5.3, 64]], set: { mode: 'guerra', scenery: 'canion', condition: 'por-do-sol', aircraft: 'f-22' }, camera: () => ({ at: [7, 3, -16], look: [0, 0, 25], fov: .55 }) },
  { id: 's11', start: 15.5, dur: 9, set: { scenery: 'arquipelago', condition: 'por-do-sol', aircraft: 'f-22' }, camera: () => ({ at: [0, 7, -24], look: [0, 4, 20], fov: .7 }) },
];
