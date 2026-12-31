# Aero Crazy

Jogo original de voo por rios, mar, montanhas e cidades, em Blood (WebAssembly) e WebGL2.

**Jogar:** abra `jogar.html` com dois cliques.

**Controles:** ← → ou A/D viram, ↑ ↓ ou W/S aceleram e freiam, espaço atira, no F-22 F lança o míssil e Q troca entre AIM-120 e AIM-9, T troca de avião, C troca de câmera, P pausa, M muda o som, Enter começa.

## Componentes

`core/` (Blood): regras e geometria. Cada arquivo tem um tipo com seus dados e métodos.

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

`web/src/` (JavaScript): imagem, som e telas.

| Arquivo | Papel |
|---|---|
| `catalogs` | Cenários, condições, modos e aviões, combináveis entre si |
| `settings`, `menu`, `hud`, `input` | Escolhas, telas, painel e teclado |
| `sound` | Motor, ambiente, efeitos e trilha, sintetizados na hora |
| `renderer`, `sky`, `terrain`, `water`, `aircraft`, `armament`, `cockpit`, `encounters`, `effects`, `weather` | Desenho da cena |
| `machine_material`, `atmosphere`, `gl` | Materiais, luz e WebGL |
| `core`, `game`, `main` | Ponte com o Blood e ciclo principal |

## Criar um cenário

1. Valores em `core/relief.blood` e, se preciso, uma fórmula em `core/landforms.blood`.
2. Um item em `SCENERIES`, em `web/src/catalogs.js`. O menu se atualiza sozinho.

Cenário, condição, modo e avião combinam livremente.

## Compilar

Requer Blood 0.0.28, Clang 16+ com `wasm-ld` e Node.js.

    node build.mjs

Testes do núcleo: `cd core` e `blood test`.
