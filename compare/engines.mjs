// Abre os dois núcleos no Node.js, com as mesmas pontes que o jogo usa no navegador.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engineOf = (language) => {
  const code = readFileSync(join(root, language, 'bridge.js'), 'utf8').replace(/^import .*$/gm, '').replace('export class', 'return class');
  return new Function('Assets', code)({ bytes: async (name) => readFileSync(join(root, language, name)) });
};

export const blood = () => engineOf('blood').load();

export async function dotnet(folder = 'dotnet/build/aot/site') {
  const { dotnet: host } = await import(pathToFileURL(join(root, folder, 'wwwroot/_framework/dotnet.js')));
  const runtime = await host.create();
  const { AeroCrazy } = await runtime.getAssemblyExports('AeroCrazy');
  return new (engineOf('dotnet'))(AeroCrazy.Browser.Exports, runtime);
}
