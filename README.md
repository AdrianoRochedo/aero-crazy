# Aero Crazy

Jogo original de voo por rios, mar, montanhas e cidades, com imagem em WebGL2 e dois núcleos equivalentes em WebAssembly: um em Blood, outro em C# com .NET 11.

**Jogar:** abra `jogar.html` (Blood) ou `jogar-dotnet.html` (.NET) com dois cliques. O jogo é o mesmo.

**Comparar:** abra `comparar.html` e clique em Medir.

**Controles:** ← → ou A/D viram, ↑ ↓ ou W/S aceleram e freiam, espaço atira, no F-22 F lança o míssil e Q troca entre AIM-120 e AIM-9, T troca de avião, C troca de câmera, P pausa, M muda o som, Enter começa.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `blood/` | Núcleo em Blood (`core/`) e sua ponte com o navegador (`bridge.js`) |
| `dotnet/` | Núcleo em C# (`AeroCrazy/`) e sua ponte (`bridge.js`) |
| `web/` | O que é comum: imagem, som e telas, em JavaScript |
| `compare/` | Conferência de igualdade e medição das duas versões |
| `tools/` | Como cada versão é compilada e empacotada |

As duas pontes têm uma classe `Engine` com as mesmas funções. `web/src/core.js` usa qualquer uma delas, sem saber a linguagem.

## Núcleo em Blood: `blood/core/`

Cada arquivo tem um tipo com seus dados e métodos.

| Arquivo | Papel |
|---|---|
| `river` | Traçado e largura do rio |
| `terrain`, `noise`, `sun` | Relevo, sombras e árvores |
| `water` | Malha da água |
| `aircraft` | Estado e física do avião |
| `aircraft_model`, `raptor_model` | Modelos 3D: dupla cauda (e árvore) e F-22 |
| `mesh_builder` | Montagem das malhas |
| `camera`, `cockpit_models` | Câmeras externa e de dentro; as duas cabines |
| `session`, `rules` | Pontos, vidas, combustível; o que vale em cada modo |
| `encounters`, `cleared` | Máquinas, rochas e anéis ao longo do rio |
| `arsenal`, `missile_models` | Mísseis, baias, travamento e munição do F-22; modelos dos mísseis |
| `shots`, `events` | Projéteis; avisos para sons e efeitos |
| `machine_models`, `rock_models` | Modelos das máquinas, agulhas e arcos |
| `relief`, `landforms` | Valores e fórmulas de relevo de cada cenário |
| `city`, `scenery_models` | Traçado de Porto Lume; prédios, palmeiras, portal e farol |
| `state_codec` | Gravação do estado entre quadros |
| `world` | Junta a simulação e avança um quadro |
| `exports` | Única fronteira com o navegador |
| `vec3`, `mat4`, `scalar` | Matemática |

## Núcleo em C#: `dotnet/AeroCrazy/`

Uma classe por arquivo.

| Pasta | Papel |
|---|---|
| `Numerics` | Vetor, matriz e funções de apoio |
| `Landscape` | Rio, relevo (uma classe por cenário), cidade, árvores, malhas do chão e da água |
| `Flight` | Avião, comandos e câmeras |
| `Combat` | Tiros, mísseis, mira, portas e arsenal do F-22 |
| `Match` | Partida, regras, encontros, colisões e o mundo que junta tudo |
| `Models` | Modelos 3D |
| `Browser` | Fronteira com o navegador e escrita de cada quadro |

Diferença de desenho: Blood não tem variáveis globais, então a partida é gravada e lida a cada quadro. Em C#, ela vive em objetos entre os quadros.

`web/src/` (JavaScript): imagem, som e telas.

| Arquivo | Papel |
|---|---|
| `catalogs` | Cenários, condições, modos e aviões, combináveis entre si |
| `settings`, `menu`, `hud`, `input` | Escolhas, telas, painel e teclado |
| `sound` | Motor, ambiente, efeitos e trilha, sintetizados na hora |
| `renderer`, `sky`, `terrain`, `water`, `aircraft`, `armament`, `cockpit`, `encounters`, `effects`, `weather` | Desenho da cena |
| `machine_material`, `atmosphere`, `gl` | Materiais, luz e WebGL |
| `core`, `assets`, `game`, `main` | Acesso ao núcleo e ciclo principal |

## Criar um cenário

1. Blood: valores em `blood/core/relief.blood` e, se preciso, uma fórmula em `landforms.blood`.
2. C#: uma classe que herda de `Relief`, em `dotnet/AeroCrazy/Landscape/`.
3. Um item em `SCENERIES`, em `web/src/catalogs.js`. O menu se atualiza sozinho.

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
