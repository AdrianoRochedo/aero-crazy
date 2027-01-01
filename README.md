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

## Como foi feito

O projeto separa a simulação da apresentação. O **núcleo** calcula as regras, a física e a geometria, e foi escrito em duas linguagens. A **camada web** desenha, toca os sons e lê o teclado. As duas partes conversam por uma interface pequena, a classe `Engine`, e por blocos de números na memória do WebAssembly, que o JavaScript lê sem conversão.

```mermaid
flowchart LR
    T[Teclado] --> J[Ciclo principal em JavaScript]
    J -->|comandos| E[Interface Engine]
    E --> B[Núcleo em Blood]
    E --> C[Núcleo em .NET 11]
    B --> M[(Memória do WebAssembly)]
    C --> M
    M -->|câmera, posições, eventos e malhas| J
    J --> G[Imagem em WebGL2]
    J --> S[Som em Web Audio]
```

**Mundo procedural.** Não há mapas nem modelos 3D prontos. O rio é uma soma de senoides, e o relevo combina ruído com uma fórmula para cada cenário. A mesma semente gera sempre o mesmo mundo. O terreno é criado em trechos de 160 m, poucas linhas por quadro, para não interromper o voo. Aviões, máquinas e rochas são malhas calculadas a partir de seções transversais.

**Simulação.** O movimento usa o tempo decorrido, e as suavizações são exponenciais, para o avião responder de forma parecida em telas de 60 ou 144 Hz. As colisões consultam a própria função de altura do terreno. A posição dos inimigos é uma função do tempo, então quase nada precisa ser guardado. Os mísseis preveem onde o alvo estará e avançam em quatro passos por quadro, para não atravessá-lo.

**Imagem.** Cada quadro é desenhado em duas passadas: a cena espelhada, que vira o reflexo da água, e a cena vista pela câmera. Rocha, água, céu, chuva e neve são calculados em shaders, sem texturas prontas. A sombra do sol no relevo é calculada uma vez, quando o trecho é criado. Árvores e prédios usam instâncias, que repetem uma mesma malha com pouco custo.

**Som.** Motor, vento, tiros e trilha são sintetizados na hora, sem gravações.

**Duas implementações equivalentes.** Em Blood, que não tem variáveis globais, a partida é gravada e relida a cada quadro. Em C#, ela vive em objetos, e cada cenário é uma classe que herda de `Relief`. O teste `compare/parity.mjs` envia os mesmos comandos aos dois núcleos e compara malhas, placar, eventos e posições.

| Medida do núcleo | Blood | .NET 11 com AOT |
|---|---|---|
| Simular um quadro | 0,026 ms | 0,030 ms |
| Criar um trecho de cenário | 46 ms | 55 ms |
| Tamanho comprimido | 54 KB | 2,1 MB |

Medido no Chrome, em um servidor Xeon de 2,1 GHz. Para medir no seu computador, abra [comparar.html](https://adrianorochedo.github.io/aero-crazy/comparar.html).

**Distribuição.** Cada página é um único arquivo HTML, com o código e o WebAssembly comprimidos dentro dela. Não há servidor de jogo nem banco de dados, e nada é baixado de outros sites.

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
