import { ReflectionTarget } from './gl.js';
import { Sky } from './sky.js';
import { ChunkStream, BuildingMaterial, TerrainMaterial, TreeMaterial } from './terrain.js';
import { WaterMaterial } from './water.js';
import { AircraftView } from './aircraft.js';
import { ArmamentView } from './armament.js';
import { CockpitView } from './cockpit.js';
import { EncounterView } from './encounters.js';
import { MachineMaterial } from './machine_material.js';
import { Lightning, Precipitation } from './weather.js';

/** Compõe a imagem: primeiro o reflexo, depois a cena. */
export class Renderer {
  constructor(canvas, core, settings) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Este navegador não oferece WebGL2, necessário para o jogo.');
    gl.enable(gl.DEPTH_TEST);
    this.sky = new Sky(gl);
    this.terrain = new TerrainMaterial(gl);
    this.trees = new TreeMaterial(gl);
    this.buildings = new BuildingMaterial(gl);
    this.water = new WaterMaterial(gl);
    const machines = new MachineMaterial(gl);
    this.aircraft = new AircraftView(gl, core, machines);
    this.encounters = new EncounterView(gl, core, machines, this.terrain);
    this.armament = new ArmamentView(gl, core, machines);
    this.cockpit = new CockpitView(gl, core, machines);
    this.precipitation = new Precipitation(gl);
    this.lightning = new Lightning(gl);
    this.stream = new ChunkStream(gl, core, settings);
    this.reflection = new ReflectionTarget(gl);
  }

  get aspect() { return this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight); }

  resize() {
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.max(2, Math.round(this.canvas.clientWidth * scale)), height = Math.max(2, Math.round(this.canvas.clientHeight * scale));
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
    this.reflection.resize(width >> 1, height >> 1);
  }

  draw({ frame, status, time, settings, effects }) {
    const { gl } = this;
    const view = { frame, status, chunks: this.stream.visible, aircraft: settings.aircraft, scenery: settings.scenery };
    const scene = { ...this.lightning.illuminate(settings.condition.light), ...settings.scenery.colors, uViewProj: frame.viewProj, uEye: frame.eye, uSun: frame.sun,
      uRight: frame.right, uUp: frame.up, uForward: frame.forward, uTime: time, uMirror: 1 };
    this.#pass(this.reflection.framebuffer, this.reflection, { ...scene, uViewProj: frame.mirrorViewProj, uMirror: -1 }, view);
    this.#pass(null, this.canvas, scene, view);
    if (settings.scenery.sea) this.water.drawHorizon(scene, this.reflection);
    this.water.draw(scene, view.chunks, this.reflection);
    const height = this.canvas.height / (2 * Math.hypot(...frame.up));
    effects.particles.draw(scene, height);
    this.precipitation.draw(scene, frame.speed, height);
    if (frame.inside) this.cockpit.draw(scene, frame, status, settings.aircraft);
    gl.bindVertexArray(null);
  }

  #pass(framebuffer, { width, height }, scene, { frame, status, chunks, aircraft, scenery }) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.sky.draw(scene);
    if (status.planeVisible && !(frame.inside && !framebuffer)) {
      this.aircraft.draw(scene, frame, aircraft);
      if (aircraft.armed) this.armament.drawBays(scene, frame, status, aircraft.livery);
    }
    this.armament.drawFlying(scene, status);
    this.encounters.draw(scene, status, scenery);
    this.terrain.draw(scene, chunks);
    this.trees.draw(scene, chunks);
    this.buildings.draw(scene, chunks);
    this.lightning.draw(scene);
  }
}
