# Aero Crazy

![F-22 voando entre ilhas ao pôr do sol](site/capa.jpg)

Jogo original de voo 3D no navegador, por cânions, arquipélagos, fiordes e uma cidade à beira d'água.

**[Jogar](https://adrianorochedo.github.io/aero-crazy/)**, com teclado, em um navegador com WebGL2. Para jogar sem internet, baixe `jogar.html` e abra com dois cliques.

| Tecla | Ação |
|---|---|
| ← → ou A D | Virar |
| ↑ ↓ ou W S | Acelerar e frear |
| Espaço | Atirar |
| F, Q | No F-22, lançar o míssil e trocar o tipo |
| T, C | Trocar o avião, trocar a câmera |
| P, M | Pausar, ligar ou desligar o som |

## Duas linguagens, o mesmo jogo

As regras e a geometria foram escritas duas vezes, em [Blood](https://blood-lang.org) e em C# com .NET 11, e compiladas para WebAssembly. A imagem, o som e as telas são comuns, em JavaScript e WebGL2. `jogar.html` usa Blood, `jogar-dotnet.html` usa .NET, e `comparar.html` mede as duas no seu computador.

As pastas e os componentes estão em [docs/arquitetura.md](docs/arquitetura.md).

## Compilar

Requer Node.js e, para cada versão:

- Blood 0.0.28 e Clang 16+ com `wasm-ld`.
- SDK do .NET 11 com `dotnet workload install wasm-tools`.

```
node build.mjs            # as duas páginas
node build.mjs dotnet     # só uma
node compare/build.mjs    # comparar.html, com o C# também sem AOT
node compare/parity.mjs   # confere se os dois núcleos produzem o mesmo jogo
```

Testes do núcleo em Blood: `cd blood/core` e `blood test`. O núcleo em C# é conferido contra o de Blood por `parity.mjs`.

O C# usa a compilação antecipada (AOT) do .NET para navegador, ligada por `RunAOTCompilation` no projeto.

## Licenças de terceiros

As páginas incluem partes do .NET e do Blood, ambos com licença MIT. Os textos estão em `licenses/`.
