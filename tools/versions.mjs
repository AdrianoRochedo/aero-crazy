// As versões do núcleo do jogo: como compilar cada uma e como guardá-la dentro de uma página.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (folder, command, ...args) => execFileSync(command, args, { cwd: join(root, folder), stdio: 'inherit' });

const DOTNET_ASSETS = ['dotnet.js', 'dotnet.native.js', 'dotnet.runtime.js', 'dotnet.native.wasm', 'AeroCrazy.wasm', 'System.Private.CoreLib.wasm',
  'System.Runtime.InteropServices.JavaScript.wasm'];
const publish = (folder, ...options) => run('dotnet', 'dotnet', 'publish', 'AeroCrazy', '-c', 'Release', '--artifacts-path', `build/${folder}`, '-o', `build/${folder}/site`, ...options);

export const VERSIONS = {
  blood: {
    title: 'Blood',
    bridge: 'blood/bridge.js',
    page: 'jogar.html',
    compile: () => run('blood/core', 'blood', 'build', 'canyon', '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '-o', '../canyon.wasm'),
    folder: 'blood',
    assets: ['canyon.wasm'],
  },
  dotnet: {
    title: '.NET 11 com AOT',
    bridge: 'dotnet/bridge.js',
    page: 'jogar-dotnet.html',
    compile: () => publish('aot'),
    folder: 'dotnet/build/aot/site/wwwroot/_framework',
    assets: DOTNET_ASSETS,
  },
  // Só para a comparação: o mesmo C#, interpretado pelo .NET dentro do navegador.
  interpreted: {
    title: '.NET 11 sem AOT',
    bridge: 'dotnet/bridge.js',
    compile: () => publish('interpreted', '-p:RunAOTCompilation=false'),
    folder: 'dotnet/build/interpreted/site/wwwroot/_framework',
    assets: DOTNET_ASSETS,
  },
};

/** Código de um módulo, pronto para ser unido aos outros em uma página. */
export const script = (path) => readFileSync(join(root, path), 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '');

/** Dentro da página, o carregador do .NET não tem endereço próprio; ele passa a usar o da página. */
const content = (path) => path.endsWith('dotnet.js')
  ? readFileSync(path, 'utf8').replace(/import\.meta\.url/g, 'document.baseURI') : readFileSync(path);

export function pack({ folder, assets }) {
  const files = assets.map((name) => [name, content(join(root, folder, name))]).map(([name, bytes]) => [name, bytes.length, gzipSync(bytes, { level: 9 })]);
  return {
    assets: JSON.stringify(Object.fromEntries(files.map(([name, , packed]) => [name, packed.toString('base64')]))),
    size: files.reduce((sum, [, size]) => sum + size, 0),
    compressed: files.reduce((sum, [, , packed]) => sum + packed.length, 0),
  };
}
