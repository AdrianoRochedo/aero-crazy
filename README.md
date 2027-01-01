# Aero Crazy

![F-22 voando entre ilhas ao pôr do sol](site/capa.jpg)

Jogo original de voo 3D no navegador, por cânions, arquipélagos, fiordes e uma cidade à beira d'água.

**[Jogar](https://adrianorochedo.github.io/aero-crazy/)**, com teclado, em um navegador com WebGL2. Para jogar sem internet, baixe `jogar.html` e abra com dois cliques. O [trailer](https://adrianorochedo.github.io/aero-crazy/#trailer) tem 40 segundos, e o modo como foi gravado está em [trailer/roteiro.md](trailer/roteiro.md).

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

**Distribuição.** Cada página é um único arquivo HTML, com o código e o WebAssembly comprimidos dentro dela. Não há servidor de jogo nem banco de dados, e nada é baixado de outros sites.

## Blood e C#: comparação

As medidas abaixo são do núcleo, com a mesma partida e a mesma geometria nas duas linguagens.

| | Blood 0.0.28 | C#, .NET 11 com AOT | C#, .NET 11 sem AOT |
|---|---|---|---|
| Simular um quadro | 0,026 ms | 0,030 ms | 0,235 ms |
| Quadro mais lento | 0,6 ms | 0,8 ms | 12,6 ms |
| Criar um trecho de cenário | 46 ms | 55 ms | 563 ms |
| Abrir o núcleo | 6 a 18 ms | 250 ms | 174 ms |
| Tamanho comprimido | 54 KB | 2,1 MB | 1,0 MB |
| Compilar tudo | 10 s | 46 s | 12 s |
| Compilar após mudar um arquivo | cerca de 1 s | 44 s | 6 s |

Medido no Chrome, em um servidor Xeon de 2,1 GHz. Os valores mudam de uma máquina para outra. Para medir no seu computador, abra [comparar.html](https://adrianorochedo.github.io/aero-crazy/comparar.html).

| | Blood | C# |
|---|---|---|
| Linhas de código do núcleo | 2.294, em 32 arquivos | 2.458, em 66 arquivos |
| Memória | Posse verificada na compilação, sem coletor de lixo | Coletor de lixo |
| Organização | Tipos com métodos, sem herança | Classes, com herança |
| Estado da partida | Gravado e relido a cada quadro | Mantido em objetos |
| O que vai para o navegador | Um arquivo WebAssembly | O jogo, o runtime do .NET e seu carregador |
| Maturidade | Versão inicial, sem compatibilidade garantida antes da 1.0 | Plataforma estável, com suporte da Microsoft até novembro de 2028 nesta versão |

### Conclusões sobre o uso do Blood

- **Funcionou para este jogo.** Todo o núcleo foi escrito em Blood, com 26 testes automatizados, sem precisar trocar de linguagem.
- **A maior vantagem foi o tamanho.** O núcleo em Blood é cerca de 40 vezes menor que o de .NET com AOT e abre em poucos milissegundos. Isso importa em uma página que precisa carregar rápido.
- **A velocidade não decidiu.** O Blood foi um pouco mais rápido, mas os dois simulam um quadro em muito menos que os 16,7 ms disponíveis a 60 quadros por segundo.
- **Compilar rápido ajudou no ajuste fino.** Mudar uma regra e testar de novo leva cerca de um segundo.
- **A falta de variáveis globais exigiu mais código.** Foi preciso gravar e reler a partida a cada quadro. Em troca, o estado fica todo em um só lugar, o que facilita repetir e comparar partidas.
- **O risco é a maturidade.** Os autores descrevem o Blood como muito inicial, avisam que ele vai mudar sem manter compatibilidade e não recomendam seu uso em produção. Por isso, o projeto foi feito com uma versão fixa, a 0.0.28.
- **Quando usar cada um.** O Blood é uma boa escolha para experimentos e para módulos pequenos de WebAssembly. Para um produto que precisa de manutenção por anos, ferramentas maduras e muitas bibliotecas, o C# é a escolha mais segura.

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
