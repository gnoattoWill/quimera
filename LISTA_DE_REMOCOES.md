# Lista de coisas que podem ser removidas (revista na versão 1.1.0)

> Na versão 1.0.2 já saíram: a escalada, a água e as cachoeiras, a pasta `referencias/` e a criação de personagem com as prévias.
> Na versão 1.0.3 já saíram: o HUB inteiro (tanques, despertar, NPCs, Quadro de missões, harpia, cutscenes, tendas de fundo, céu do amanhecer, curvatura redonda) e a Mula-sem-cabeça.
> Na versão 1.0.5 já saíram: o peixe (antes sapo) de bolhas e as bolhas (`js/peixe.js`, `js/bolhas.js`).
> Na versão 1.0.7 já saíram: os chefes (`chefes.js`, `capelobo.js`, `humoresDoChefe.js`, `partesDoChefe.js`, `efeitosDoChefe.js`), o ciclo do dia (`cicloDoDia.js`) e o botão e a contagem do fim da fase.
> Na versão 1.0.6 já saíram: o sistema de mapas em grade (`gradeDoMapa.js`, `mapaDeGrade.js`, `malhaDaGrade.js`, `relevoNatural.js`, `decoracaoDoRelevo.js`), o minimapa e o mapa grande (`minimapa.js`), a barra de vida, os números de dano e as barras dos inimigos.
> Na versão 1.0.76 já saíram: o visualizador de combos, o aviso de gesto, o mergulho e o lançador, as missões completas, as texturas antigas do chão, os bonecos e as armadilhas, a leitura de `.glb`, a conversão de saves antigos e o chute.
> Na versão 1.1.0 já saíram: o Espadão escondido com raridades e níveis (`js/armas.js`), o modo de teste das armas, o "imobilizado" com os passarinhos, a segunda arrumação das ilhas, a patrulha dos bichos e os botões Próxima onda e Conversar (da ilha dela).

O que ainda está na lista não foi removido: é para o dono decidir.
Marcação: **[TESTE]** = só serve para testar ou desenvolver; o jogador nunca vê.

## Ferramentas de teste e desenvolvimento
- **[TESTE] Visualizador de modelos** (`index.html?visualizar=...`, `js/telaDoVisualizador.js`, ~300 linhas).
- **[TESTE] Modo de depuração** (`?depurar`, o objeto `window.depuracaoDoMapa` na tela de missão). Os testes automáticos usam.
- **[TESTE] Contador de FPS** no canto da tela.

## Combate
- **Rastro do golpe** (`js/rastroDoGolpe.js`): a fita atrás do peixe no golpe. **Fica** (grupo C).

## Chefes
- Os chefes saíram na versão 1.0.7. Sobraram só os textos históricos no GDD (12.1 a 12.4).
