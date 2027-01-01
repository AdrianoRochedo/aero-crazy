// Entra na página antes do jogo: congela o relógio dele e passa a comandar quadro a quadro, sem alterar o jogo.
(() => {
  const realFrame = requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  let state = 1;
  Math.random = () => { state = (state + 0x6D2B79F5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };

  const Director = window.Director = {
    center(s) { const p = (game.core.seed % 997) * .37, w = 1; return w * (46 * Math.sin(s * .0026 + p) + 14 * Math.sin(s * .0061 + p * 1.7)); },
    /** Câmera livre: `at` e `look` em metros, relativos ao avião (direita, cima, frente). */
    film(frame, { at, look = [0, 0, 0], fov = .5, roll = 0 }) {
      const m = frame.aircraft, p = [m[12], m[13], m[14]], yaw = frame.yaw;
      const place = ([r, u, f]) => [p[0] + Math.cos(yaw) * r + Math.sin(yaw) * f, p[1] + u, p[2] + Math.sin(yaw) * r - Math.cos(yaw) * f];
      const eye = place(at); eye[1] = Math.max(1.2, eye[1]);
      const fwd = unit(sub(place(look), eye)), flat = unit(cross(fwd, [0, 1, 0])), lift = cross(flat, fwd), c = Math.cos(roll), s = Math.sin(roll);
      const right = flat.map((v, i) => v * c - lift[i] * s), up = lift.map((v, i) => v * c + flat[i] * s);
      const aspect = innerWidth / innerHeight, near = .5, far = 2400;
      const proj = [1 / (fov * aspect), 0, 0, 0, 0, 1 / fov, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
      const view = [right[0], up[0], -fwd[0], 0, right[1], up[1], -fwd[1], 0, right[2], up[2], -fwd[2], 0, -dot(right, eye), -dot(up, eye), dot(fwd, eye), 1];
      const vp = mul(proj, view);
      frame.viewProj.set(vp); frame.mirrorViewProj.set(mul(vp, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
      frame.eye.set(eye); frame.right.set(right.map((v) => v * fov * aspect)); frame.up.set(up.map((v) => v * fov)); frame.forward.set(fwd);
    },
    /** Piloto automático: segue o rio, coleta anéis e desvia do que não vai derrubar. */
    fly({ frame, status }, shot, t) {
      const m = frame.aircraft, x = m[12], s = -m[14];
      let aim = Director.center(s + 45) + (shot.weave ? shot.weave(t) : 0);
      const ahead = status.items.filter((i) => -i.position[2] > s + 4 && -i.position[2] < s + 190).sort((a, b) => b.position[2] - a.position[2]);
      const ring = ahead.find((i) => i.kind === 4 && Math.abs(i.position[0] - Director.center(-i.position[2])) < 26), foe = ahead.find((i) => i.kind === 1 || i.kind === 2), threat = ahead.find((i) => i.kind < 4 && Math.abs(i.position[0] - x) < 15 && -i.position[2] < s + 75);
      if (ring) aim = ring.position[0];
      if (shot.hunt && foe) aim = foe.position[0];
      if (threat && !(shot.hunt && threat === foe && -threat.position[2] > s + 45)) aim = threat.position[0] + (x < threat.position[0] ? -17 : 17);
      const turn = Math.atan2(aim - x, 45);
      let steer = clamp((turn - frame.yaw) * 3, -1, 1);
      if (Math.abs(steer) < .02) steer = 0;
      const fire = shot.hunt && foe && Math.abs(foe.position[0] - (x + Math.sin(frame.yaw) * (-foe.position[2] - s))) < 9 ? 1 : 0;
      return { steer, throttle: shot.throttle ?? 1, fire };
    },
    setup(shot) {
      state = shot.random ?? 1;
      for (const [key, id] of Object.entries({ mode: 'passeio', camera: 'externa', ...shot.set })) { game.settings.choice[key] = game.settings.constructor.CATALOGS[key].find((i) => i.id === id); }
      game.core.seed = shot.seed ?? 7;
      game.changePlace(); game.renderer.lightning.reset(); game.effects.particles.list = []; game.time = 0;
      Director.shot = shot; Director.t = 0; Director.last = null; Director.log = [];
      Object.defineProperty(game.input, 'controls', { configurable: true, get: () => Director.last && !shot.free ? Director.fly(Director.last, shot, Director.t) : { steer: 0, throttle: 0, fire: 0 } });
      if (!Director.step) { Director.step = game.core.step.bind(game.core); Director.draw = game.renderer.draw.bind(game.renderer);
        game.core.step = (...a) => { const r = Director.step(...a); Director.last = { frame: { ...r.frame, aircraft: r.frame.aircraft.slice(), yaw: r.frame.yaw }, status: r.status };
          for (const e of r.status.events) Director.log.push(`${Director.t.toFixed(2)} ${e.kind}`);
          const cam = Director.shot.camera?.(Director.t, r, Director.shot); if (cam) Director.film(r.frame, cam); return r; }; }
      let css = document.getElementById('set'); if (!css) { css = document.createElement('style'); css.id = 'set'; document.head.append(css); }
      css.textContent = `#sound, #menu { display: none !important } #notice { transition: none !important } ${shot.hud ? '' : '#hud, #target { visibility: hidden !important }'}`;
      game.command = 2 | (game.settings.mode.tour ? 4 : 0);
    },
    /** Avança até o instante `to`; só desenha o último quadro. */
    seek(to, dt = 1 / 60) {
      const blank = () => {};
      while (Director.t < to - 1e-6) {
        const last = Director.t + dt >= to - 1e-6;
        game.renderer.draw = last ? Director.draw : blank;
        for (const [at, bit] of Director.shot.press ?? []) if (Director.t <= at && at < Director.t + dt) game.command |= bit;
        game.tick(dt); game.renderer.stream.update(-Director.last.frame.aircraft[14], Infinity);
        if (last) { const d = Director.last; }
        Director.t += dt;
      }
      return new Promise((ok) => realFrame(() => realFrame(() => ok({ t: Director.t, s: -Director.last.frame.aircraft[14], lives: Director.last.status.lives, log: Director.log.join(', '),
        items: Director.last.status.items.map((i) => [i.kind, Math.round(-i.position[2] + Director.last.frame.aircraft[14])].join('@')).join(' ') }))));
    },
  };
})();
