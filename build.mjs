// Gera uma página por linguagem; cada uma é um arquivo único, que abre com dois cliques.
// Uso: node build.mjs [blood|dotnet] [--js]     Sem nome, gera as duas. --js reaproveita o núcleo já compilado.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { VERSIONS, pack, root, script } from './tools/versions.mjs';

const SCRIPTS = ['assets', 'atmosphere', 'gl', 'core', 'catalogs', 'settings', 'sky', 'terrain', 'water', 'machine_material', 'aircraft', 'armament',
  'cockpit', 'encounters', 'effects', 'weather', 'renderer', 'input', 'hud', 'menu', 'sound', 'game', 'main'];

function assemble(version) {
  const code = [version.bridge, ...SCRIPTS.map((name) => `web/src/${name}.js`)].map(script).join('\n');
  const html = readFileSync(join(root, 'web/index.html'), 'utf8').replace('<!-- jogo -->',
    () => `<script>globalThis.AERO_ASSETS = ${pack(version).assets};</script>\n<script type="module">\n${code}\n</script>`);
  writeFileSync(join(root, version.page), html);
  console.log(`${version.page} gerado`);
}

const options = process.argv.slice(2);
const playable = Object.keys(VERSIONS).filter((name) => VERSIONS[name].page);
const chosen = playable.filter((name) => options.includes(name));
for (const name of chosen.length ? chosen : playable) {
  if (!options.includes('--js')) VERSIONS[name].compile();
  assemble(VERSIONS[name]);
}
