# Como o Aero Crazy é feito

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
