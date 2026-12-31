import { SCENERIES } from './catalogs.js';
import { Core } from './core.js';
import { GridIndices, Mesh, Shader } from './gl.js';
import { LIGHT, NOISE } from './atmosphere.js';

/** Um trecho do cânion: relevo, água e árvores. */
class Chunk {
  constructor(index, buffer) { this.index = index; this.buffer = buffer; this.row = 0; }
  get ready() { return Boolean(this.ground); }
  dispose() { for (const mesh of [this.ground, this.water, this.trees, this.buildings]) mesh?.dispose(); }
}

/** Mantém os trechos em volta do avião e constrói os novos aos poucos. */
export class ChunkStream {
  static AHEAD = 8;

  constructor(gl, core, settings) {
    this.gl = gl; this.core = core; this.settings = settings;
    this.chunks = new Map();
    this.freeBuffers = [];
    this.groundIndices = new GridIndices(gl, Core.COLS, Core.ROWS);
    this.waterIndices = new GridIndices(gl, Core.WATER_COLS, Core.WATER_ROWS);
    this.treeModels = new Map(SCENERIES.map(({ tree }) => [tree, core.buildModel(tree).slice()]));
    this.towerModel = core.buildModel(14).slice();
  }

  /** Descarta tudo, para trocar de cenário. */
  reset() {
    for (const chunk of this.chunks.values()) { if (chunk.buffer) this.freeBuffers.push(chunk.buffer); chunk.dispose(); }
    this.chunks.clear();
  }

  get visible() { return [...this.chunks.values()].filter((c) => c.ready); }

  update(distance, budgetMs) {
    const current = Math.floor(distance / Core.CHUNK);
    for (const [index, chunk] of this.chunks) {
      if (index < current - 1 || index > current + ChunkStream.AHEAD) {
        if (chunk.buffer) this.freeBuffers.push(chunk.buffer);
        chunk.dispose();
        this.chunks.delete(index);
      }
    }
    const limit = performance.now() + budgetMs;
    for (let i = current - 1; i <= current + ChunkStream.AHEAD; i++) {
      let chunk = this.chunks.get(i);
      if (!chunk) this.chunks.set(i, chunk = new Chunk(i, this.freeBuffers.pop() ?? this.core.createTerrainBuffer()));
      while (!chunk.ready) {
        if (performance.now() > limit) return;
        this.#advance(chunk);
      }
    }
  }

  #advance(chunk) {
    const to = Math.min(chunk.row + 3, Core.ROWS + 1);
    this.core.buildTerrainRows(chunk.buffer, chunk.index, chunk.row, to);
    chunk.row = to;
    if (to <= Core.ROWS) return;
    const { gl, core } = this;
    chunk.water = new Mesh(gl, core.buildWater(chunk.index), [2, 1, 1], { indices: this.waterIndices });
    chunk.trees = new Mesh(gl, this.treeModels.get(this.settings.scenery.tree), [3, 3, 2], { instances: core.buildTrees(chunk.index), instanceLayout: [4, 2] });
    const buildings = core.buildBuildings(chunk.index);
    if (buildings.length) chunk.buildings = new Mesh(gl, this.towerModel, [3, 3, 2], { instances: buildings, instanceLayout: [3, 3, 2] });
    chunk.ground = new Mesh(gl, core.readTerrain(chunk.buffer), [3, 3, 2], { indices: this.groundIndices });
    this.freeBuffers.push(chunk.buffer);
    chunk.buffer = null;
  }
}

/** Rocha em camadas, areia e vegetação rasteira. */
export class TerrainMaterial {
  constructor(gl) {
    this.shader = new Shader(gl, `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aLight;
uniform mat4 uViewProj; uniform vec3 uPlace, uStretch; uniform float uTurn; out vec3 vPos, vNormal; out vec2 vLight;
void main() { float c = cos(uTurn), s = sin(uTurn); mat3 r = mat3(c,0,-s, 0,1,0, s,0,c);
  vPos = r * (aPos * uStretch) + uPlace; vNormal = r * normalize(aNormal / uStretch); vLight = vec2(aLight.x, aLight.y == 0. ? .85 : aLight.y);
  gl_Position = uViewProj * vec4(vPos, 1.); }`, `
in vec3 vPos, vNormal; in vec2 vLight; out vec4 color; uniform float uMirror, uRain, uFrost;
uniform vec3 uRockDark, uRockLight, uRockPale, uSoilDark, uSoilLight, uGrassDark, uGrassLight, uBounce; uniform float uSnow, uUrban, uStrata, uMoss; ${LIGHT} ${NOISE}
vec3 strata(float h) {
  float a = noise(vec3(h * .33, 3., 1.)), b = noise(vec3(h * 1.25, 8., 2.)), c = noise(vec3(h * 4.1, 5., 7.));
  vec3 rock = mix(uRockDark, uRockLight, smoothstep(.25, .75, mix(.5, a, uStrata)));
  rock = mix(rock, uRockPale, smoothstep(.58, .80, b) * .75 * uStrata);
  return rock * (.70 + .5 * mix(.5, c, uStrata));
}
void main() {
  if (uMirror < 0. && vPos.y < 0.) discard;
  vec3 n = normalize(vNormal), p = vPos;
  float dist = length(p - uEye), detail = exp(-dist * .0055);
  float big = fbm(p * .055), fine = fbm(p * vec3(.75, 1.5, .75));
  float e = .12, f0 = noise(p * vec3(1.5, 2.8, 1.5));
  vec3 bump = vec3(noise((p + vec3(e,0,0)) * vec3(1.5,2.8,1.5)), noise((p + vec3(0,e,0)) * vec3(1.5,2.8,1.5)), noise((p + vec3(0,0,e)) * vec3(1.5,2.8,1.5))) - f0;
  float g = .9, g0 = fbm(p * .3);
  vec3 broad = vec3(fbm((p + vec3(g,0,0)) * .3), fbm((p + vec3(0,g,0)) * .3), fbm((p + vec3(0,0,g)) * .3)) - g0;
  vec3 k = bump * 2.4 * detail + broad * 2.6;
  if (p.y < 9.) k *= 1. - .88 * uUrban;
  n = normalize(n - (k - dot(k, n) * n));
  float flatness = smoothstep(.62 - uMoss * .42, .86 - uMoss * .36, vNormal.y + (big - .5) * uMoss * .9);
  vec3 rock = strata(p.y + (big - .5) * 11.) * (.62 + .72 * fine);
  float streak = noise(vec3(p.x * .5, p.y * .035, p.z * .5));
  rock *= mix(1., .62, smoothstep(.55, .85, streak) * (1. - flatness));
  vec3 soil = mix(uSoilDark, uSoilLight, fine);
  float scrub = smoothstep(.40, .60, big + (fine - .5) * .5) * smoothstep(.5, 2.4, p.y);
  soil = mix(soil, mix(uGrassDark, uGrassLight, fine), scrub * .85);
  if (uUrban > .5 && p.y < 9.) {
    // Calçada em placas.
    vec2 tile = abs(fract(p.xz / 2.4) - .5); float joint = smoothstep(.46, .5, max(tile.x, tile.y)) * detail;
    soil = mix(uSoilDark, uSoilLight, .4 + .5 * noise(floor(vec3(p.x / 2.4, 1., p.z / 2.4)))) * (.75 + .35 * fine) * (1. - .35 * joint);
    rock = soil * .8;
  }
  vec3 albedo = mix(rock, soil, flatness);
  float wet = 1. - smoothstep(.1, 1.1, p.y + (fine - .5) * .5);
  albedo *= mix(1., .42, max(wet, uRain * .55));
  float snow = uSnow * smoothstep(38., 92., p.y + (big - .5) * 70.) * smoothstep(.34, .62, vNormal.y + (fine - .5) * .35);
  snow = max(snow, uFrost * smoothstep(.40, .72, vNormal.y + (fine - .5) * .45) * smoothstep(.3, 1.6, p.y + (fine - .5) * 1.4));
  albedo = mix(albedo, vec3(.80, .84, .90), snow);
  float sun = max(dot(n, uSun), 0.) * vLight.x, ao = vLight.y * (.62 + .5 * g0);
  vec3 ambient = uSkyColor * (.55 + .45 * n.y) + uBounce * uLevel * (.5 - .35 * n.y);
  vec3 c = albedo * (uSunColor * sun + ambient * ao * 1.15);
  if (uUrban > .5 && uLevel < .9 && p.y < 9.) {
    // Poças de luz dos postes.
    vec2 cell = fract(p.xz / 17.) - .5; c += albedo * vec3(3.2, 1.7, .62) * exp(-dot(cell, cell) * 22.) * (1. - uLevel);
  }
  color = vec4(tonemap(fog(c, p)), 1.);
}`);
  }

  draw(scene, chunks) { this.shader.use({ ...scene, uPlace: [0, 0, 0], uStretch: [1, 1, 1], uTurn: 0 }); for (const c of chunks) c.ground.draw(); }
  drawRock(scene, mesh, uPlace, uTurn, uStretch) { this.shader.use({ ...scene, uPlace, uTurn, uStretch }); mesh.draw(); }
}

export class TreeMaterial {
  constructor(gl) {
    this.shader = new Shader(gl, `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aTier;
layout(location=3) in vec4 iPlace; layout(location=4) in vec2 iVary;
uniform mat4 uViewProj; out vec3 vPos, vNormal; out vec3 vInfo; out float vTier;
void main() { float c = cos(iVary.x), s = sin(iVary.x); mat3 r = mat3(c,0,s, 0,1,0, -s,0,c);
  vPos = iPlace.xyz + r * aPos * iPlace.w; vNormal = r * aNormal; vTier = aTier.x; vInfo = vec3(iVary.y, aPos.y, fract(iVary.x * 3.7));
  gl_Position = uViewProj * vec4(vPos, 1.); }`, `
in vec3 vPos, vNormal, vInfo; in float vTier; out vec4 color; uniform vec3 uLeafDark, uLeafLight; uniform float uSnow, uFrost; ${LIGHT} ${NOISE}
void main() {
  float n = noise(vPos * 5.), tuft = noise(vPos * 13.);
  vec3 albedo = mix(uLeafDark, uLeafLight, n * .6 + vInfo.z * .4) * (.55 + .8 * tuft);
  if (vTier > 8.5) albedo = vec3(.17, .125, .085) * (.6 + .6 * tuft);
  vec3 N = normalize(normalize(vNormal) + (vec3(n, tuft, noise(vPos * 7.)) - .5) * 1.3);
  albedo = mix(albedo, vec3(.72, .77, .84), max(uSnow * smoothstep(12., 60., vPos.y) * .85, uFrost * .8) * smoothstep(.1, .7, N.y));
  float sun = (max(dot(N, uSun), 0.) * .8 + .16) * vInfo.x;
  vec3 c = albedo * (uSunColor * sun + uSkyColor * (.5 + .5 * N.y) * (.35 + .8 * vInfo.y));
  color = vec4(tonemap(fog(c, vPos)), 1.);
}`);
  }

  draw(scene, chunks) { this.shader.use(scene); for (const c of chunks) if (c.trees.instanceCount) c.trees.draw(); }
}

/** Prédios de Porto Lume: fachadas com janelas, vidro que reflete o céu e luzes à noite. */
export class BuildingMaterial {
  constructor(gl) {
    this.shader = new Shader(gl, `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aTier;
layout(location=3) in vec3 iPlace; layout(location=4) in vec3 iSize; layout(location=5) in vec2 iStyle;
uniform mat4 uViewProj; out vec3 vPos, vNormal, vLocal; flat out vec3 vInfo;
void main() { vLocal = aPos * iSize; vPos = vLocal + iPlace; vNormal = normalize(aNormal / iSize); vInfo = vec3(iStyle, aTier.x);
  gl_Position = uViewProj * vec4(vPos, 1.); }`, `
in vec3 vPos, vNormal, vLocal; flat in vec3 vInfo; out vec4 color; uniform float uFrost; ${LIGHT} ${NOISE}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPos); float dark = 1. - smoothstep(.2, .85, uLevel);
  vec3 stone = mix(vec3(.62, .52, .40), vec3(.47, .27, .20), smoothstep(.35, .65, vInfo.x));
  stone = mix(stone, vec3(.36, .42, .44), step(.78, vInfo.x)) * (.82 + .3 * fbm(vPos * .35));
  vec3 albedo = stone, light = vec3(0.); float glass = 0.;
  if (abs(n.y) < .5) {
    float along = abs(n.x) > abs(n.z) ? vLocal.z : vLocal.x;
    vec2 pitch = vInfo.y < .4 ? vec2(2.1, 3.3) : vInfo.y < .75 ? vec2(1.35, 3.1) : vec2(3.6, 3.5);
    vec2 g = vec2(along, vPos.y) / pitch, id = floor(g), f = fract(g);
    vec2 aa = fwidth(g) * 1.2, border = vInfo.y < .4 ? vec2(.24, .22) : vec2(.10, .20);
    vec2 inside = smoothstep(border - aa, border + aa, f) * smoothstep(border - aa, border + aa, 1. - f);
    float pane = mix(inside.x * inside.y, .45, clamp(max(aa.x, aa.y) - .25, 0., 1.));
    float pick = hash(vec3(id, vInfo.x * 91. + step(.5, abs(n.x)) * 7.)), warm = hash(vec3(id.yx, vInfo.y * 57.));
    glass = pane; albedo = mix(stone, vec3(.03, .045, .05), pane);
    float lit = step(mix(.94, .50, dark), pick) * pane;
    light = mix(vec3(2.5, 1.35, .48), vec3(1.5, 1.7, 1.75), step(.82, warm)) * lit * (.35 + .75 * warm) * (.25 + .75 * dark);
    if (vInfo.z > 2.5) light += vec3(2.6, 1.45, .5) * dark * .8;
  } else { albedo = mix(stone * .55, vec3(.09, .15, .05), smoothstep(.45, .6, fbm(vPos * .4))); albedo = mix(albedo, vec3(.78, .82, .88), uFrost * .92 * step(0., n.y)); }
  float sun = max(dot(n, uSun), 0.), low = smoothstep(-2., 26., vPos.y);
  vec3 c = albedo * (uSunColor * sun * mix(.45, 1., low) + uSkyColor * (.62 + .4 * n.y) * mix(.55, 1., low) + vec3(.22, .18, .13) * uLevel * (.5 - .4 * n.y));
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  c += skyGradient(r) * glass * (.10 + .75 * pow(1. - max(dot(n, v), 0.), 4.));
  c += light + stone * vec3(1.9, .95, .32) * dark * exp(-max(vPos.y - 4., 0.) * .16);
  color = vec4(tonemap(fog(c, vPos)), 1.);
}`);
  }

  draw(scene, chunks) {
    const built = chunks.filter((c) => c.buildings);
    if (!built.length) return;
    this.shader.use(scene);
    for (const c of built) c.buildings.draw();
  }
}
