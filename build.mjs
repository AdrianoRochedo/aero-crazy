// Compila o núcleo em Blood e gera jogar.html, um arquivo único que abre com dois cliques.
// Uso: node build.mjs [--skip-blood]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
if (!process.argv.includes('--skip-blood')) {
  execFileSync('blood', ['build', 'canyon', '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '-o', '../web/canyon.wasm'],
    { cwd: join(root, 'core'), stdio: 'inherit' });
}
const order = ['atmosphere', 'gl', 'core', 'catalogs', 'settings', 'sky', 'terrain', 'water', 'machine_material', 'aircraft', 'armament', 'cockpit',
  'encounters', 'effects', 'weather', 'renderer', 'input', 'hud', 'menu', 'sound', 'game', 'main'];
const code = order.map((name) => readFileSync(join(root, 'web/src', `${name}.js`), 'utf8')
  .replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n');
const wasm = readFileSync(join(root, 'web/canyon.wasm')).toString('base64');
const page = readFileSync(join(root, 'web/index.html'), 'utf8').replace('<script type="module" src="src/main.js"></script>',
  () => `<script>globalThis.CANYON_WASM = '${wasm}';</script>\n<script type="module">\n${code}\n</script>`);
writeFileSync(join(root, 'jogar.html'), page);
console.log('jogar.html gerado');
