# Primeira Marcha

Simulador de carro e trânsito no navegador, para treinar teoria e prática de direção: embreagem, troca de marchas, cruzamentos, trânsito intenso e reação a imprevistos.

Feito com Three.js e módulos ES. Não tem etapa de build nem dependências para instalar.

## Rodar no computador

O jogo usa módulos ES, então precisa de um servidor local. Abrir o `index.html` com dois cliques não funciona.

```bash
python3 -m http.server 8000
```

Depois, abra <http://localhost:8000>. É preciso internet: o Three.js 0.180.0 vem do jsDelivr e a fonte Overpass, do Google Fonts.

## Comandos principais

| Ação | Teclado |
| --- | --- |
| Acelerar, frear | W, S |
| Virar | A, D |
| Embreagem | Shift |
| Marchas 1 a 5 | 7, 1, 8, 2, 9 do numpad, ou 1 a 5 |
| Ré, neutro | 3 e 5 do numpad, ou R e N |
| Ligar o motor | I |
| Freio de mão, cinto | Espaço, B |
| Setas | vírgula, ponto |

Também funciona com controle, volante e toque. Tudo pode ser remapeado em Comandos.

## Onde fica cada coisa

| Arquivos | O que fazem |
| --- | --- |
| `principal.js` | Junta tudo: laço do jogo, câmeras, HUD e opções |
| `car.js`, `colisao.js` | Física do carro, do câmbio e das batidas |
| `rede.js`, `mundo.js`, `placas.js` | Ruas, bairro, placas e semáforos |
| `transito.js`, `perigos.js`, `pessoa.js` | Veículos, imprevistos e pedestres |
| `aula.js`, `missoes.js`, `fiscal.js` | Aulas, testes de direção e infrações |
| `alta.js`, `hatch.js`, `fora.js`, `cabine.js`, `bracos.js`, `lampadas.js` | Modelos dos carros, cabine e luzes |
| `ambiente.js`, `cinema.js`, `oclusao.js`, `superficie.js`, `particulas.js`, `ruido.js` | Hora do dia, clima e efeitos visuais |
| `entrada.js`, `comandos.js`, `mapa.js`, `menu.js`, `mapa2d.js` | Controles, mapeamento, menus e minimapa |
| `som.js`, `sons/` | Som |
| `ferramentas/som/` | Código que gerou os sons, guardado como referência |

## Créditos

- [Three.js](https://threejs.org), licença MIT.
- Fonte Overpass, licença SIL Open Font.
- Som do motor: gerado por um modelo próprio de 3 cilindros (`ferramentas/som/motor.c`).
- Demais sons: gravações CC0 da Kenney, do OpenGameArt, do Freesound e do SFX Kit.
