# Lista de coisas que podem ser removidas (versão 1.0.1)

> Na versão 1.0.2 já saíram: a escalada, a água e as cachoeiras, a pasta `referencias/` e a criação de personagem com as prévias.
> Na versão 1.0.3 já saíram: o HUB inteiro (tanques, despertar, NPCs, Quadro de missões, harpia, cutscenes, tendas de fundo, céu do amanhecer, curvatura redonda) e a Mula-sem-cabeça.
> Na versão 1.0.5 já saíram: o peixe (antes sapo) de bolhas e as bolhas (`js/peixe.js`, `js/bolhas.js`).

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
- **Pulo e mergulho** no combate (`tentarPular` e `tentarMergulho` em `js/combate.js`): não são mais chamados desde a 0.20.70. O lançador e o ataque aéreo também saíram dos gestos.

## Mapa e cenário
- **Relevo natural, decoração do relevo e ciclo do dia** (`relevoNatural.js`, `decoracaoDoRelevo.js`, `cicloDoDia.js`): eram dos mapas grandes. Precisa conferir o que a arena ainda usa (ela liga `relevoNatural`).
- **Biomas** (`js/biomas.js`): só sobrou um, o neutro.
- **Bonecos de treino e armadilhas** (em `mapaDeGrade.js`, `mobs.js` e `telaDeMissao.js`): a arena não tem nenhum.
- **Funções sem uso em `js/terreno.js`**: `temTerreno`, `colocarSolidoExtra`, `tirarSolidoExtra`, `acharCentroDoQuadradinho`, `limitarQueda` e `acharLugarMaisLongeAlcancavel`.
- **Funções sem uso em `js/gradeDoMapa.js`**: as validações de linhas e andares (`validarLinhas`, `validarBase`...). Eram do editor de mapa, que já saiu.
- **Funções sem uso em `js/cenario.js`**: `criarChao` e `adicionarPedras`.
- **Mapa grande** da barrinha do menu: a arena é pequena e já cabe no minimapa.

## Chefes
- **Humores e partes do corpo** (`humoresDoChefe.js`, `partesDoChefe.js`): sem itens, quebrar uma parte só muda o visual.
- **Chefes gigantes** (texto no GDD 12.4): os modelos já saíram, mas sobraram restos nos textos.

## Arquivos e pastas
- **Leitura de modelos .glb** (`js/modelosEmArquivo.js`, ~230 linhas): a pasta `modelos/` está vazia. Por isso o jogo tenta baixar `modelos/capelobo.glb` e dá erro 404 toda vez que abre. Pode remover o arquivo ou manter para os modelos do Blender que virão.
- **Migrações antigas do save** (`js/save.js`, versões 1 a 20): só servem para saves bem antigos. Se ninguém tiver um save antigo, dá para começar do zero.
- **Avisos pequenos**: `CONTORNO_DAS_MAOS_E_BOTAS` em `seriema.js`, `VEZES_PARA_O_TUTORIAL` (exportado, mas sem uso).
