/**
 * Catálogos independentes: qualquer cenário combina com qualquer condição, modo e avião.
 * Para ampliar o jogo, acrescente um item; o menu se atualiza sozinho.
 */

/**
 * Cenário: `code` escolhe o relevo em blood/core/relief.blood e dotnet/AeroCrazy/Landscape; `colors` pinta terra, água e céu.
 * `tree`, `arch` e `spire` são os modelos do lugar; `rock` diz se arco e agulha são de pedra.
 */
export const SCENERIES = [
  { id: 'canion', name: 'Cânion Rubro', code: 0, tree: 2, arch: 8, spire: 6, rock: true, sea: false, colors: {
    uRockDark: [.40, .165, .085], uRockLight: [.62, .34, .185], uRockPale: [.76, .55, .37], uSoilDark: [.50, .32, .19], uSoilLight: [.60, .43, .27],
    uGrassDark: [.085, .115, .035], uGrassLight: [.20, .21, .075], uLeafDark: [.035, .065, .025], uLeafLight: [.11, .145, .045],
    uShallow: [.20, .17, .095], uDeep: [.018, .085, .088], uBounce: [.34, .17, .09], uSnow: 0, uUrban: 0, uAurora: 0, uStrata: 1, uMoss: 0, uClarity: .75 } },
  { id: 'arquipelago', name: 'Arquipélago Esmeralda', code: 1, tree: 10, arch: 8, spire: 6, rock: true, sea: true, colors: {
    uRockDark: [.40, .39, .35], uRockLight: [.60, .58, .52], uRockPale: [.74, .71, .63], uSoilDark: [.66, .56, .40], uSoilLight: [.82, .73, .55],
    uGrassDark: [.035, .105, .028], uGrassLight: [.13, .24, .055], uLeafDark: [.03, .09, .025], uLeafLight: [.14, .25, .05],
    uShallow: [.16, .50, .42], uDeep: [.006, .115, .175], uBounce: [.20, .22, .16], uSnow: 0, uUrban: 0, uAurora: 0, uStrata: 0.3, uMoss: 1, uClarity: .30 } },
  { id: 'fiordes', name: 'Fiordes da Aurora', code: 2, tree: 2, arch: 8, spire: 6, rock: true, sea: false, colors: {
    uRockDark: [.105, .115, .13], uRockLight: [.22, .23, .245], uRockPale: [.33, .335, .34], uSoilDark: [.17, .16, .13], uSoilLight: [.28, .26, .21],
    uGrassDark: [.045, .075, .03], uGrassLight: [.13, .155, .06], uLeafDark: [.018, .042, .028], uLeafLight: [.06, .095, .05],
    uShallow: [.09, .15, .14], uDeep: [.008, .048, .072], uBounce: [.12, .14, .17], uSnow: 1, uUrban: 0, uAurora: 1, uStrata: 0.35, uMoss: 0.25, uClarity: .6 } },
  { id: 'porto', name: 'Porto Lume', code: 3, tree: 13, arch: 11, spire: 12, rock: false, sea: false, colors: {
    uRockDark: [.30, .275, .25], uRockLight: [.40, .37, .335], uRockPale: [.48, .45, .41], uSoilDark: [.27, .255, .24], uSoilLight: [.36, .34, .315],
    uGrassDark: [.05, .10, .035], uGrassLight: [.14, .19, .06], uLeafDark: [.04, .085, .03], uLeafLight: [.15, .20, .055],
    uShallow: [.07, .12, .11], uDeep: [.012, .062, .078], uBounce: [.26, .22, .17], uSnow: 0, uUrban: 1, uAurora: 0, uStrata: 0, uMoss: 0, uClarity: .9 } },
];

/** Tempo firme: `uMist` acumula neblina perto da água, `uFrost` cobre o chão de neve, `uStorm` traz vento e raios. */
const CALM = { uStars: 0, uRain: 0, uMist: 0, uFrost: 0, uStorm: 0 };

/** Condição: luz, céu e tempo. `lowSun` põe o sol perto do horizonte. */
export const CONDITIONS = [
  { id: 'dia', name: 'Dia', light: { ...CALM, uSunColor: [3.5, 2.75, 1.95], uSkyColor: [.36, .50, .72], uHorizon: [.80, .77, .72], uZenith: [.13, .29, .56],
    uHalo: [1, .62, .30], uFogDensity: .00125, uLevel: 1, uCloud: .50, uGlowGain: 1 } },
  { id: 'por-do-sol', name: 'Pôr do sol', lowSun: true, light: { ...CALM, uSunColor: [4.4, 1.75, .62], uSkyColor: [.40, .33, .47], uHorizon: [1.02, .50, .27], uZenith: [.13, .17, .40],
    uHalo: [1.25, .46, .14], uFogDensity: .0012, uLevel: .72, uCloud: .44, uGlowGain: 1.1 } },
  { id: 'noite', name: 'Noite', light: { ...CALM, uSunColor: [.30, .40, .60], uSkyColor: [.045, .068, .125], uHorizon: [.075, .105, .175], uZenith: [.008, .014, .038],
    uHalo: [.12, .17, .28], uFogDensity: .00125, uLevel: .15, uCloud: .58, uStars: 1, uGlowGain: 1.25 } },
  { id: 'chuva', name: 'Chuva', light: { ...CALM, uSunColor: [.52, .54, .56], uSkyColor: [.40, .46, .53], uHorizon: [.43, .47, .51], uZenith: [.20, .235, .28],
    uHalo: [.05, .05, .05], uFogDensity: .0021, uLevel: .55, uCloud: .22, uRain: 1, uGlowGain: 1.1 } },
  { id: 'neblina', name: 'Neblina', light: { ...CALM, uSunColor: [1.9, 1.5, 1.05], uSkyColor: [.50, .54, .58], uHorizon: [.82, .78, .72], uZenith: [.40, .52, .66],
    uHalo: [.62, .42, .20], uFogDensity: .0042, uLevel: .85, uCloud: .62, uMist: 1, uGlowGain: 1.3 } },
  { id: 'neve', name: 'Neve', light: { ...CALM, uSunColor: [1.15, 1.12, 1.10], uSkyColor: [.46, .53, .64], uHorizon: [.70, .75, .81], uZenith: [.38, .46, .57],
    uHalo: [.12, .11, .10], uFogDensity: .0023, uLevel: .8, uCloud: .24, uFrost: 1, uGlowGain: 1.2 } },
  { id: 'tempestade', name: 'Tempestade', light: { ...CALM, uSunColor: [.20, .23, .28], uSkyColor: [.20, .245, .32], uHorizon: [.235, .27, .32], uZenith: [.065, .08, .11],
    uHalo: [.02, .02, .03], uFogDensity: .0019, uLevel: .34, uCloud: .20, uRain: 1, uStorm: 1, uGlowGain: 1.3 } },
];

/** Modo: as regras de cada um ficam em rules.blood e Rules.cs. */
export const MODES = [
  { id: 'guerra', name: 'Guerra', tour: false, about: 'Derrube as máquinas, desvie dos obstáculos e atravesse os anéis para reabastecer.' },
  { id: 'passeio', name: 'Passeio', tour: true, about: 'Voe livre e aproveite a paisagem, sem inimigos e sem gastar combustível.' },
];

/** Avião: malhas do núcleo e pintura. `voice` escolhe o som do motor. */
export const AIRCRAFT = [
  { id: 'dupla-cauda', name: 'Dupla cauda', body: 0, propeller: 1, voice: 'helice', cockpit: 'classica',
    livery: { uPaint: [.028, .155, .165], uPaintAlt: [.045, .20, .20], uTrim: [.68, .27, .055], uCamo: 0, uStripes: 1, uGlass: [.012, .02, .026] } },
  { id: 'f-22', name: 'F-22', body: 3, voice: 'jato', cockpit: 'jato', armed: true,
    livery: { uPaint: [.062, .072, .086], uPaintAlt: [.115, .130, .147], uTrim: [.085, .097, .112], uCamo: 1, uStripes: 0, uGlass: [.085, .055, .018] } },
];

/** Câmera: de fora, atrás do avião, ou do assento do piloto. */
export const CAMERAS = [
  { id: 'externa', name: 'Externa', inside: false },
  { id: 'cabine', name: 'Cabine', inside: true },
];
