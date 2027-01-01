# Trailer do Aero Crazy

O vídeo é [aero-crazy-trailer.mp4](aero-crazy-trailer.mp4): 40 segundos, 1920 x 1080, 60 quadros por segundo. Só cenas reais do jogo, comandado quadro a quadro, com câmeras criadas para o trailer. A prancha aprovada está em [prancha.jpg](prancha.jpg).

| # | Tempo | Cena | Cenário e condição | Avião | Texto na tela |
|---|---|---|---|---|---|
| 1 | 0:00 a 0:04 | Câmera rente à água, o avião passa por cima rumo ao arco | Arquipélago Esmeralda, pôr do sol | F-22 | Siga o rio. |
| 2 | 0:04 a 0:07 | Curvas junto ao paredão | Cânion Rubro, dia | Dupla cauda | Voe baixo. |
| 3 | 0:07 a 0:09,5 | Aurora refletida na água | Fiordes da Aurora, noite | Dupla cauda | Fiordes da Aurora |
| 4 | 0:09,5 a 0:12 | Entre os prédios acesos | Porto Lume, noite | F-22 | Porto Lume |
| 5 | 0:12 a 0:14,5 | O raio cai e clareia o vale | Fiordes da Aurora, tempestade | F-22 | Enfrente o tempo. |
| 6 | 0:14,5 a 0:16,5 | Passagem lateral sob a neve | Cânion Rubro, neve | Dupla cauda | |
| 7 | 0:16,5 a 0:20 | Dentro da cabine, alvo destruído à frente | Cânion Rubro, dia | F-22 | Assuma o comando. |
| 8 | 0:20 a 0:24 | Canhão, explosões e anel de combustível, com o painel | Cânion Rubro, pôr do sol | F-22 | Derrube as máquinas. |
| 9 | 0:24 a 0:27 | Câmera lenta: a baia abre e o míssil acende | Cânion Rubro, dia | F-22 | |
| 10 | 0:27 a 0:31 | Desvio da rocha atrás do próprio míssil | Cânion Rubro, pôr do sol | F-22 | |
| 11 | 0:31 a 0:35 | Travessia do arco | Arquipélago Esmeralda, pôr do sol | F-22 | |
| 12 | 0:35 a 0:40 | Cartão final | Arquipélago Esmeralda, pôr do sol | F-22 | Aero Crazy. Jogue grátis no navegador. adrianorochedo.github.io/aero-crazy |

Som: motor, tiros, trovão e trilha do próprio jogo.

## Refazer o vídeo

Requer Windows, Chrome, Node 22.19 ou mais novo e FFmpeg. Nada é pago nem pede conta. Em `trailer/fonte`:

1. `node gravar.mjs s01,s02 previa` salva dois quadros por segundo de cada cena, para conferir. Sem `previa`, grava a cena inteira; a variável `FFMPEG` aponta para o programa. As cenas vão de `s01` a `s11`; a última cobre os quadros 11 e 12.
2. `node som.mjs` gera o som de cada cena e a trilha, tocados pelo próprio jogo.
3. `node montar.mjs` cria a composição do HyperFrames em `saida/montagem`.
4. Copie para `saida/montagem/assets` os clipes, os sons, o `gsap.min.js` 3.14.2 e as letras `segoeui.ttf`, `seguisb.ttf` e `segoeuib.ttf`, de `C:\Windows\Fonts`. Suba a trilha em 14 dB antes: `ffmpeg -i musica.wav -af volume=14dB`.
5. `npx hyperframes@0.10.85 render saida/montagem --fps 60 --crf 12 -o saida/mestre.mp4`. O resultado passa de 300 MB; a versão da página foi recomprimida em duas passagens, a 9 Mb/s, com volume de -15 LUFS.

| Arquivo | Papel |
|---|---|
| `cenas.mjs` | Cenário, avião, câmera, início e duração de cada cena |
| `diretor.js` | Congela o relógio do jogo, pilota e posiciona a câmera |
| `gravar.mjs`, `som.mjs` | Imagem e som de cada cena |
| `montar.mjs` | Textos, ordem, volumes e cartão final |
| `cdp.mjs` | Controle do Chrome sem janela |
