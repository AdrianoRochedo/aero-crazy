import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** Chrome da máquina, página do jogo e pasta de trabalho, que fica fora do Git. */
export const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const GAME = new URL('../../jogar.html', import.meta.url).href;
export const SAIDA = 'saida';

/** Chrome sem janela, com perfil próprio, controlado pelo protocolo de depuração. */
export class Browser {
  static async open(exe, work, { width, height, scale = 1 }) {
    const profile = mkdtempSync(join(resolve(work), 'perfil-'));
    const child = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
      '--mute-audio', '--hide-scrollbars', '--allow-file-access-from-files', '--enable-gpu', '--use-angle=d3d11', `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
    const portFile = join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 120 && !existsSync(portFile); i++) await new Promise((r) => setTimeout(r, 250));
    await new Promise((r) => setTimeout(r, 200));
    const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n'), url = `ws://127.0.0.1:${port}${path}`;
    const b = new Browser(); b.child = child; b.id = 0; b.waiting = new Map(); b.logs = [];
    b.ws = new WebSocket(url); await new Promise((ok) => b.ws.onopen = ok);
    b.ws.onmessage = ({ data }) => { const m = JSON.parse(data);
      if (m.id) { const w = b.waiting.get(m.id); b.waiting.delete(m.id); m.error ? w.fail(new Error(m.error.message)) : w.ok(m.result); }
      else if (m.method === 'Runtime.exceptionThrown' || m.method === 'Runtime.consoleAPICalled') b.logs.push(JSON.stringify(m.params).slice(0, 400)); };
    const { targetId } = await b.send('Target.createTarget', { url: 'about:blank' });
    b.session = (await b.send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    await b.send('Page.enable'); await b.send('Runtime.enable');
    await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
    return b;
  }
  send(method, params = {}) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params, sessionId: this.session }));
    return new Promise((ok, fail) => this.waiting.set(id, { ok, fail })); }
  async run(expression) { const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; }
  async shot(format = 'png', quality) { return Buffer.from((await this.send('Page.captureScreenshot', { format, quality })).data, 'base64'); }
  async close() { try { await this.send('Browser.close'); } catch {} this.child.kill(); }
}
