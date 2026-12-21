# SubQmon · Aventura em Sávatown

Mini-jogo de aventura e combate por turnos inspirado nos clássicos jogos de monstros de bolso.
Feito só com HTML, CSS e JavaScript em canvas (sem bibliotecas, sem imagens externas).

## Como abrir no localhost

No diretório do projeto:

```powershell
python -m http.server 8080
```

Depois abre <http://127.0.0.1:8080> no browser.
(Também serve qualquer outro servidor estático, por exemplo `npx serve`.)

> É preciso um servidor local: o jogo usa módulos de JavaScript, que não carregam via `file://`.

## Controlos

| Tecla | Ação |
| --- | --- |
| `W` `A` `S` `D` ou setas | Mover / escolher opções |
| `E` (ou `Espaço` / `Enter`) | Interagir, confirmar, avançar diálogo |
| `Q` (ou `Esc`) | Voltar |
| `M` | Ligar / desligar o som |

## O que há no jogo

- Mapa de Sávatown e da Rota 1, com vila, lago, relva alta e edifícios.
- Três parceiros iniciais: **Chamito** (fogo), **Aquino** (água) e **Brasito** (planta).
- Combates por turnos com tipos, golpes críticos, experiência e subida de nível.
- Captura com **SubQ Bolas**, poções, equipa até 6 monstros e troca em combate.
- 9 espécies de SubQmon, encontros aleatórios na relva alta e cura no Centro SubQ.
- Diálogos com os habitantes, placas e itens escondidos pelo mapa.

## Estrutura

```
index.html      página do jogo
style.css       moldura e layout
js/data.js      tipos, ataques, criaturas e construção do mapa
js/draw.js      desenho do cenário, personagens, monstros e UI
js/battle.js    lógica e ecrã de combate
js/game.js      motor: entrada, som, mundo, diálogos e arranque
favicon.svg     ícone
```
