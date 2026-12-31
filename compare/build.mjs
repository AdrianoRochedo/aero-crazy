// Gera comparar.html, que mede as versões no computador de quem abre a página.
// Uso: node compare/build.mjs [--js]     Compila antes a versão sem AOT, a menos que --js seja passado.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { VERSIONS, pack, root, script } from '../tools/versions.mjs';

if (!process.argv.includes('--js')) VERSIONS.interpreted.compile();
const versions = Object.values(VERSIONS).map((version) => {
  const { assets, size, compressed } = pack(version);
  const code = [version.bridge, 'web/src/assets.js', 'web/src/core.js', 'compare/bench.js'].map(script).join('\n');
  return { title: version.title, size, compressed, page: `<script>globalThis.AERO_ASSETS = ${assets};</script><script type="module">${code}</script>` };
});
const data = JSON.stringify(versions).replaceAll('</script', '<\\/script');
writeFileSync(join(root, 'comparar.html'), readFileSync(join(root, 'compare/page.html'), 'utf8').replace('/* dados */', () => `const VERSIONS = ${data};`));
console.log('comparar.html gerado');
