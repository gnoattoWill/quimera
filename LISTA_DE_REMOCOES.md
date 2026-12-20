# Lista de coisas que podem ser removidas (versão 1.0.1)

> Na versão 1.0.2 já saíram: a escalada, a água e as cachoeiras, a pasta `referencias/` e a criação de personagem com as prévias.
> Na versão 1.0.3 já saíram: o HUB inteiro (tanques, despertar, NPCs, Quadro de missões, harpia, cutscenes, tendas de fundo, céu do amanhecer, curvatura redonda) e a Mula-sem-cabeça.
> Na versão 1.0.5 já saíram: o peixe (antes sapo) de bolhas e as bolhas (`js/peixe.js`, `js/bolhas.js`).
> Na versão 1.0.7 já saíram: os chefes (`chefes.js`, `capelobo.js`, `humoresDoChefe.js`, `partesDoChefe.js`, `efeitosDoChefe.js`), o ciclo do dia (`cicloDoDia.js`) e o botão e a contagem do fim da fase.
> Na versão 1.0.6 já saíram: o sistema de mapas em grade (`gradeDoMapa.js`, `mapaDeGrade.js`, `malhaDaGrade.js`, `relevoNatural.js`, `decoracaoDoRelevo.js`), o minimapa e o mapa grande (`minimapa.js`), a barra de vida, os números de dano e as barras dos inimigos.

Nada desta lista foi removido ainda. É só a lista para o dono decidir.
Marcação: **[TESTE]** = só serve para testar ou desenvolver; o jogador nunca vê.

## Ferramentas de teste e desenvolvimento
- **[TESTE] Visualizador de modelos** (`index.html?visualizar=...`, `js/telaDoVisualizador.js`, ~300 linhas).
- **[TESTE] Visualizador dos combos** (`?visualizar=combos`, `js/telaDosCombos.js`, ~230 linhas).
- **[TESTE] Modo de depuração** (`?depurar`, o objeto `window.depuracaoDoMapa` na tela de missão). Os testes automáticos usam.
- **[TESTE] Contador de FPS e aviso de gesto** no canto da tela (`#avisoDeGesto`).
- **[TESTE] `MODO_DE_TESTE_COM_TODAS_AS_ARMAS`** em `js/save.js`. Precisa ficar `false` antes de publicar.

## Armas
- **Código de várias armas** (`js/armas.js`): raridades, níveis, `descreverArma` e `escreverNomeDaArma` (nenhum dos dois é usado). Hoje só existe o Espadão, e ele só serve para o combo da seriema.
- **Rastro da arma** (`js/rastroDaArma.js`, ~200 linhas): sem espada nas missões, quase não aparece.
- **Mergulho** no combate (`tentarMergulho` em `js/combate.js`): não é mais chamado desde a 0.20.70 (o pulo voltou na 1.0.18: deslizar para cima). O lançador e o ataque aéreo também saíram dos gestos.

## Mapa e cenário
- **Biomas** (`js/biomas.js`): só sobrou um, o tropical (1.0.7).
- **Restos do chefe nos mobs** (`chefeEstaLutando` e os multiplicadores "com chefe" em `mobs.js`; `lancaLonge` e `atordoa` em `combate.js`): sem chefe, nunca são usados.
- **Missões completas no save** (`missoesCompletas`, `marcarMissaoComoCompleta` em `js/save.js`): sem fim de fase desde a 1.0.7, nada marca mais.
- **Texturas do relevo** (`js/texturasDoRelevo.js`): só as nuvens usam (o sorteio e o desenho em SVG).
- **Bonecos de treino e armadilhas** (restos em `mobs.js`, `combate.js` e `telaDeMissao.js`): a arena não tem nenhum.
- **Funções sem uso em `js/cenario.js`**: `criarChao` e `adicionarPedras`.

## Chefes
- Os chefes saíram na versão 1.0.7. Sobraram só os textos históricos no GDD (12.1 a 12.4).

## Arquivos e pastas
- **Leitura de modelos .glb** (`js/modelosEmArquivo.js`, ~230 linhas): a pasta `modelos/` está vazia e, desde a 1.0.7 (o Capelobo saiu), a lista de arquivos também (sem o erro 404). Pode remover o arquivo ou manter para os modelos do Blender que virão.
- **Migrações antigas do save** (`js/save.js`, versões 1 a 20): só servem para saves bem antigos. Se ninguém tiver um save antigo, dá para começar do zero.
- **Avisos pequenos**: `VEZES_PARA_O_TUTORIAL` (exportado, mas sem uso). (`seriema.js` saiu na versão 1.0.16.)
- **Chute da seriema** (`estadoChutando`, `preparoDoChute`, `ataqueExtra: 'chute'` em `js/mobs.js`): desde a versão 1.0.16 nenhum mob usa (o peixe-espada não chuta). Pode sair se nenhum mob novo for chutar.
