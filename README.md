# SubQmon · Aventura em Sávatown

Mini-jogo estilo Pokémon feito só com HTML, CSS e JavaScript em canvas, sem bibliotecas nem imagens externas. Exploras Sávatown e a Rota 1, escolhes um parceiro inicial, combates por turnos e capturas SubQmons.

## Jogar online

▶ **https://pokemon-game-6e7.pages.dev**

## Correr localmente

O jogo usa módulos ES, por isso precisa de um servidor estático:

```powershell
python -m http.server 8080
# ou
npx serve
```

Depois abre <http://127.0.0.1:8080> no browser.

## Controlos

| Tecla | Ação |
| --- | --- |
| `W` `A` `S` `D` ou setas | Mover / escolher opções |
| `E` (ou `Espaço` / `Enter`) | Interagir, confirmar, avançar diálogo |
| `Q` (ou `Esc`) | Voltar |
| `Esc` ou `X` | Abrir o menu de pausa |
| `M` | Ligar / desligar o som |

## Estrutura

```
index.html      página do jogo
style.css       moldura e layout
js/data.js      tipos, ataques, criaturas e mapa
js/draw.js      desenho do cenário, personagens e UI
js/battle.js    lógica e ecrã de combate
js/game.js      motor: entrada, som, mundo e diálogos
favicon.svg     ícone
```

## Deploy

Site estático, sem passo de build. Pasta de saída: `dist/` (cópia de `index.html`, `style.css`, `favicon.svg` e `js/`).

```powershell
npx wrangler@3 pages deploy dist --project-name pokemon-game --branch main
```

Código-fonte: <https://github.com/Dextein/pokemon-game>
