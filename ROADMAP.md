# Quimera — Roadmap

> Faça **uma etapa por vez**. Ao terminar, marque com [x], explique o que o dono deve testar no celular e pare.
> Comece com formas simples no lugar dos modelos. A arte low poly entra depois que a jogabilidade estiver boa.
> **Versão do jogo** (canto da tela, `VERSAO_DO_JOGO` em `js/principal.js`): **0.ETAPA.MERGES**. O PR de uma etapa nova fica em `0.N.0` e cada PR seguinte juntado nessa etapa soma 1 (`0.N.1`, `0.N.2`...). Detalhes no CLAUDE.md.

## Fundação
- [x] 1. Base do projeto com Three.js: cena 3D em retrato, renderização em baixa resolução estilo PS1 e um cubo girando para teste no celular.
- [x] 2. Personagem provisório andando no HUB com o joystick flutuante e a câmera rolling log.
- [x] 3. Sistema de gestos: toque, segurar, deslizar, arrastar e toque com dois dedos (GDD 5.3).

## Menus e HUB
- [x] 4. Tela dos 3 tanques com sistema de save (nome e tempo jogado).
- [x] 5. Escolha do nome e criação de personagem (personagem à esquerda, categorias à direita, grade de prévias).
- [x] 6. Cilindro abrindo e personagem saindo no HUB + pop-ups de tutorial.
- [x] 7. O Pai no HUB: zoom, menu de opções e tela de conversa com balão. *(O Pai foi removido na etapa 16.1; o menu virou o dos NPCs.)*

## Combate
- [x] 8. Mapa de teste com modo de ataque, barra de vida e mãos leves alternando.
- [x] 9. Stamina (golpes gastam e podem errar) e mira travada no chefe ou mob mais perto. *(Antes eram mãos médias/pesadas com carga e esquiva; removidas na mudança do combate.)*
- [x] 10. Mobs pequenos com IA simples e drop de carne.
- [x] 11. Primeiro chefe (Capelobo) com a máquina de estados completa.
- [x] 12. Desmaio (volta ao tanque e perde a coleta) e fim de missão com contagem de 15 s.

## Progressão
- [x] 13. Menu de missões: dificuldades, tipos de missão e desbloqueio por metade completada.
- [x] 14. Materiais de coleta no mapa (metais, ervas, fungos).
- [x] 15. Braços novos, raridades e melhorias (hoje com a Costureira e o Ferreiro).
- [x] 16. Fabricação de itens, escolha de até 5 itens e uso com o quadradinho do HUD. *(Na etapa 16.2 os itens viraram tônicos tomados no HUB antes da missão.)*
- [x] 16.1. HUB em lugares: o Pai sai; 4 lugares em círculo (Tanques, Laboratório, Oficina, Portão), com a câmera girando junto com o dedo, e 2 NPCs nos lugares com gente (GDD 3.1 e 7).
- [x] 16.2. Tônicos: itens tomados com o Cozinheiro antes da missão (até 3, valem a missão toda), barra de efeitos no HUB, sem setas no HUB, Quadro só com dificuldades disponíveis e nomes descritivos (GDD 10.2).
- [x] 16.3. HUB na ordem Tanques, Portão, Laboratório, Oficina; listas de opções de baixo para cima; NPCs liberados aos poucos num save novo, conforme os materiais (GDD 3.2).
- [x] 16.4. Comidas no lugar dos tônicos (cozinhar = comer), grade de itens nos menus dos NPCs e pasta de missões tutoriais no Quadro (GDD 7, 8.1 e 10.2).
- [x] 16.5. Facões no lugar das mãos (Ferreiro forja, melhora e equipa; Costureira, Armário e Laboratório removidos), prato com 3 ingredientes, cutscenes rápidas (comer, forjar, entrar na missão) e corpo sem costura (GDD 7, 7.1, 9.1, 10.2 e 11.2).
- [x] 16.6. Mira nos pontos de coleta, Ferreiro só com materiais completos, listas no meio da tela de cima para baixo, caminhada calma entre os lugares do HUB e botão Voltar ao HUB no fim da missão (GDD 3.1, 3.2, 7, 8 e 9.4).
- [x] 16.7. Baú de armas nos Tanques (equipar saiu do Ferreiro), miniaturas 3D dos itens nos menus, prato em cima, efeitos à esquerda, cutscenes sem faixas pretas, corrida atrás da câmera no HUB e visualizador de animações dos NPCs (GDD 3.1, 7, 7.1 e 11.2).
- [x] 16.8. Novas armas (Espadão de 2 mãos, Pistola com baioneta que atira com a mira travada, Canhão-tacape que atira bala explosiva), tipos de dano (cortante, perfurante, contundente) com fraquezas, durabilidade com conserto no Ferreiro (GDD 9.1, 9.6, 9.7 e 11.2). *Na versão 0.20.21 saíram os tipos de dano, as fraquezas, a pistola e o canhão (decisão do dono).*
- [x] 16.9. Recarga segurando o toque (1 tiro por carga), coronhada da pistola e clava do canhão sem mira, armas de 2 mãos seguradas com as duas mãos, pistola e canhão do século XVII e corrida mais rápida no HUB (GDD 3.1, 9.1, 9.6 e 11.2). *Pistola, canhão e recarga saíram na versão 0.20.21.*
- [x] 16.10. Tiros mais fortes (pistola 2,5x, canhão 3x), pistola e canhão maiores, canhão sem cabo (tacape pela parte fina e abraçado para atirar), animação de recarga, corrida ainda mais rápida no HUB e modo de teste com todas as armas (GDD 3.1, 9.1 e 11.2). *Tiros, canhão e recarga saíram na versão 0.20.21.*
- [x] 16.11. Coleta com 1 golpe, armas de 2 mãos apoiadas no ombro, sequência de golpes com animações próprias (facão: corte e estocada; espadão: diagonal, horizontal e estocada) e espadão com cara de facão gigante (GDD 9.1, 9.2, 10.1 e 11.2). *A sequência de golpes saiu na versão 0.20.21: cada arma tem só o golpe fraco e o forte.*
- [x] 17. Efeitos de status (fogo, veneno, paralisia) em jogador, inimigos e mãos: Capelobo e Facão do Capelobo envenenam, Erva medicinal protege do veneno (GDD 9.5 e 10.2).

## Mundo
- [x] 18. Mapa grande do Cerrado com quadrantes, caminhos, cavernas, morros e arenas.
- [x] 19. Mapas verticais com andares (estilo plataforma 3D): blocos que flutuam, pontes, passar por baixo, subir bem alto, sombra embaixo do jogador, editor com andares e o mapa Treino vertical (GDD 13.1.2).
- Histórico da antiga etapa 20 ("Demais biomas e chefes, um por vez"). Na versão 1.0.28 ela foi trocada pelas etapas R1 a R12 do **ROGUELITE.md** (seção abaixo):
  - [x] Caatinga, parte 1 (versão 0.20.0): ficha de bioma, mapa, céu, chão rachado, mandacaru, moinhos, ruínas, cachorro-do-mato, materiais e missões ★★ (GDD 8, 10.1, 12 e 13.1.4).
  - [x] Caatinga, parte 2 (versão 0.20.1): Mula-sem-cabeça (mesma IA do Capelobo, por fichas), martelo-ferradura e o tropeço dos chefes saiu (GDD 8, 9.1, 10.1, 11.2, 12.1, 12.3 e 13.1.4).
  - [x] Combate simplificado (versão 0.20.21, decisão do dono): só golpe fraco (toque) e golpe forte (segurar) em cada arma, iguais no chão e no ar; sem tipos de dano, fraquezas, sequência de golpes, marcas de acerto, pistola e canhão; rabo dos chefes não quebra; deslizar para baixo no chão não faz nada. Planos de lançador e de estocada controlada descartados (GDD 5.2, 5.2.1, 5.4, 8.1, 9.1, 9.2, 9.6, 11.2 e 12).
  - [x] Combos com F (toque) e S (segurar), em 4 partes (decisão do dono; GDD 5.2, 5.2.1, 9.1 e 9.2):
    - [x] Parte 1 (versão 0.20.22): regras gerais (janela de 0,35 s, toque guardado, dano no instante do golpe, finalizadores, passinho), tabela `COMBOS`, combos dos facões no chão e visualizador `?visualizar=combos`.
    - [x] Parte 2 (versão 0.20.23): combos dos facões no ar (F F F com giro, F S "Cruz descendente" caindo rápido) e botão "No ar" no visualizador.
    - [x] Parte 3 (versão 0.20.24): combos do espadão (F F F "Giro de 360°", F S "Estocada longa", S S "Corte vertical"; no ar F F e S "Queda de lâmina", que vira mergulho).
    - [x] Parte 4 (versão 0.20.25): combos do martelo-ferradura (F F F "Batida por cima", S S "Tremor" em volta) e pasta Tutoriais no Quadro com a missão "Combos dos facões" (GDD 8 e 8.1).
  - [x] Mira automática (versão 0.20.26, decisão do dono): perto de um alvo (3,5 m, solta a 5 m) o personagem fica de frente para ele e anda de lado ou de costas; mobs e chefes primeiro, depois bonecos, coleta e corpos; sem marcador (GDD 9.4).
  - [x] HUD (versão 0.20.27, decisão do dono): número do combo subindo em cima de quem levou o golpe (como o antigo número de dano) e minimapa de volta à direita da barra de vida, com todos os mobs, itens e chefes (GDD 6 e 9.4).
  - [x] Golpes e gestos mais rápidos (versão 0.20.28, decisão do dono): todos os golpes 35% mais rápidos, deslize para cima/baixo dispara no meio do movimento (pulo e mergulho na hora), segurar em 0,19 s e câmera do combo até 50% mais perto (GDD 5.3, 9.2 e 9.4).
  - [x] Personagem mais responsivo (versão 0.20.29, decisão do dono): gestos de volta como na 0.20.27; joystick, toque, segurar e pulo cortam a volta da pose depois do acerto do golpe e do mergulho (GDD 9.2).
  - [x] Rastro 3D da arma (versão 0.20.30, decisão do dono): fita que segue a lâmina no golpe e no mergulho, com a cor de cada arma (GDD 5.2).
  - [x] Número do combo maior (um por vez), sangue na direção do corte e tutoriais como pop-up de ação: some depois de fazer a ação 3 vezes, também nos passos dos combos (versão 0.20.31, decisão do dono; GDD 5.2, 5.4, 6 e 8.1).
  - [x] Tutoriais bem menores (pílula com a ação e as bolinhas), pulo no mapa plano do Treino e barrinha do menu embaixo (Inventário, Mapa, Configurações com qualidade gráfica, Voltar ao HUB) (versão 0.20.32, decisão do dono; GDD 5.4, 6 e 8.1).
  - [x] Barrinha do menu de ponta a ponta com os botões preenchendo a barra, e interface em marrom alaranjado escuro no lugar do roxo (versão 0.20.33, decisão do dono; GDD 6).
  - [x] Cantos retos e sem verde na interface; tópicos da barrinha abrem dentro dela e inventário em grade (versão 0.20.34, decisão do dono; GDD 6).
  - [x] Contornos amarelos, tutoriais para rever em Configurações, tutorial do HUB como pílula de ação, Editor de mapa escondido (5 deslizes para baixo no HUB) e sem os 5 deslizes para voltar da missão (versão 0.20.35, decisão do dono; GDD 5.2, 5.4, 6, 8 e 13).
  - [x] Lugares dos NPCs visíveis desde o save novo (NPC só com o item, dica no lugar vazio) e todos os tutoriais como pílula em ordem fixa: HUB e partida, missão (andar, escalar, combate, coleta, corpos) e cada NPC ao voltar (versão 0.20.36, decisão do dono; GDD 3.2 e 5.4).
  - [x] Meio-dia do Cerrado menos laranja, montanha com cachoeira na frente do início no Cerrado, missões de coletar sucata nos dois mapas e exemplos de pontos de coleta no tutorial (versão 0.20.37, decisão do dono; GDD 5.4, 8, 10 e 13.1).
  - [x] Mapa do Cerrado desenhado pelo dono, lista de missões sem rolar para o lado, objetivo sempre na tela (meio transparente) e mira automática em itens e corpos com metade da distância (versão 0.20.38, decisão do dono; GDD 6, 10 e 13.1).
  - [x] Tela "Carregando..." no lugar da tela branca: o estilo não trava mais o desenho da página, cada arquivo tem 8 s para chegar e, passando de 20 s, o aviso pede para conferir a internet (versão 0.20.39).
  - [x] Pular passa só para o próximo tutorial, zoom do combo um pouco menor (40%), sem a pasta Tutoriais, a missão de combos e o mapa do Treino, e as pastas de estrelas dentro da pasta Missões (versão 0.20.40, decisão do dono; GDD 5.4, 8, 8.1, 9 e 13.0).
  - [x] Nome do personagem em cima da barra de vida, maior combo da missão embaixo e minimapa retangular da altura desse bloco, seguindo o jogador, com a beira de cima e de baixo esmaecendo (versão 0.20.41, decisão do dono; GDD 6).
  - [x] Seta do joystick e círculo do toque/segurar grossos, brancos e transparentes; minimapa com mais zoom (48 m) seguindo o jogador nos dois sentidos e só com o objetivo nas missões (versão 0.20.42, decisão do dono; GDD 5 e 6).
  - [x] Martelo removido; sem mão direita e esquerda: as armas viram Facões duplos, Facões do Capelobo e Espadão (save 16); Baú com Escolher arma e Inventário em grade com Excluir; minimapa com um pouco menos de zoom (64 m) (versão 0.20.43, decisão do dono; GDD 4, 5.4, 6, 9, 10 e 11).
  - [x] Inventário da missão só com os itens da missão; ícone dos pares com os dois facões em X; sem golpes de segurar (S); lançador novo (deslizar para baixo e para cima no chão: mobs sobem e o jogador sobe junto) (versão 0.20.44, decisão do dono; GDD 5, 6, 8, 9.2 e 11.2).
  - [x] Andando no ar o personagem se joga para a frente e, pousando assim, dá uma cambalhota; agacha ao deslizar para baixo; golpes desaceleram no fim do corte; espadão corta direita→esquerda, esquerda→direita e gira (versão 0.20.45, decisão do dono; GDD 5.2, 5.2.1 e 9.2).
  - [x] Curva dos golpes mais exagerada (mais quadros no fim); o jogador cai como os mobs e quica junto com o mob no ar; o toque guardado sai no instante do acerto, sem espera (versão 0.20.46, decisão do dono; GDD 5.2.1 e 9.2).
  - [x] Sem tremedeira no pulo: a pose no ar fica parada, sem braços sacudindo nem pernas pedalando (versão 0.20.47, decisão do dono; GDD 5.2.1).
  - [x] Pulo e agachada bem exagerados, cabeça parada no ar, sem piscar ao levar dano e cambalhota para trás quando é jogado longe (versão 0.20.48, decisão do dono; GDD 5.2.1 e dano no jogador).
  - [x] Gravidade 25 (pulos na mesma altura), chefes acertáveis pulando e dois mobs novos por mapa: Ema e Gavião no Cerrado, Teiú e Carcará na Caatinga; as aves voam e caem no chão no primeiro golpe (versão 0.20.49, decisão do dono; GDD 5.2.1 e 12).
  - [x] Mobs 2× maiores com 3× a vida, chefes 1,5× maiores com 2× a vida, contra-ataque depois de golpes seguidos, agarrão dos chefes contra quem está no ar e Urubu no lugar do Carcará (versão 0.20.50, decisão do dono; GDD 12 e 12.1).
  - [x] Chefes de volta ao tamanho de antes (vida 2× continua), mobs 1,5 vez menores (≈1,33×), animação do agarrão para cada chefe e quatro tutoriais novos: começar e terminar uma missão, missões mais difíceis e Explorar (versão 0.20.51, decisão do dono; GDD 5.4, 12 e 12.1).
  - [x] Sem atordoamento nos mobs (só o tranco), sem agarrão nos chefes, contra-ataque também no ar e o mergulho jogando o mob da frente para baixo, com quique no chão (versão 0.20.52, decisão do dono; GDD 5.2.1, 12 e 12.1).
  - [x] Lançador com o gesto novo (tocar e logo deslizar para cima), o jogador sempre sobe com ele, o mob lançado sobe junto mesmo no meio de um ataque (correção) e saiu o agachar do deslize para baixo (versão 0.20.53, decisão do dono; GDD 5.2 e 9.2).
  - [x] Câmera enquadra o personagem e o chefe juntos mesmo no combo longo (conta o tamanho do chefe) e foca no mob ou item da mira automática (versão 0.20.54, decisão do dono; GDD 9.4).
  - [x] Restaurante vira churrasco: churrasqueira na barraca do Cozinheiro (sem mesa), "Montar espeto" com a mão segurando o espeto à direita e os ingredientes à esquerda (pedaço aparece assado; tocar no pedaço tira), e cutscene de comer o espeto todo de uma vez com toca aqui no Cozinheiro (versão 0.20.55, decisão do dono; GDD 7.1, 10.2).
  - [x] Espeto: mão à esquerda e opções à direita; cutscene sempre em terceira pessoa da cintura para cima (só o personagem comendo, depois toca aqui esticado com os dois afastados); dá para comer de novo e o espeto novo substitui os efeitos (versão 0.20.56, decisão do dono; GDD 7.1, 10.2).
  - [x] Espeto em terceira pessoa: o personagem anda até o Cozinheiro e a câmera mostra a mão segurando o espeto (pedaços maiores); ao comer, a câmera gira para a frente dele, que puxa o espeto pela boca e come tudo de uma vez; depois o toca aqui, e no fim ele volta andando ao meio do lugar (versão 0.20.57, decisão do dono; GDD 7.1, 7.2).
  - [x] Modo Arcade: o Quadro mostra só uma lista de fases, uma por chefe (Seriema gigante → Cachorro-do-mato gigante → Capelobo → Mula-sem-cabeça); cada fase tem 3 ondas de mobs do bioma (3, 4 e 5) no covil do chefe e depois o chefe; fases trancadas aparecem mais escuras; Missões e Exploração escondidas (versão 0.20.58, decisão do dono; GDD 8.2).
  - [x] Arcade com fumaça (mobs das ondas aparecem e somem nela, sem deixar itens) e ritmo mais calmo (nascem mais longe, esperam antes de perseguir e de atacar); atordoamento com estrelinhas na cabeça (lançador e mergulho atordoam mobs e chefes; golpes fortes dos chefes atordoam o jogador); bater não devolve mais vida (versão 0.20.59, decisão do dono; GDD 8.2, 9.4, 9.4.1).
  - [x] Arena redonda do Arcade (mapa próprio de 20 m de raio com paredão de rocha, uma por bioma); intervalo de 10 s com contador entre as ondas; os corpos ficam trancados durante a onda, abrem no intervalo para pegar a carne e somem na fumaça quando o contador zera (versão 0.20.60, decisão do dono; GDD 8.2).
  - [x] Arena do Arcade sem paredes (só água em volta); botão Próxima onda no intervalo; a missão começa com a vida cheia; montando o espeto só aparecem a mão e o antebraço (sem ombro nem Cozinheiro); toca aqui com as mãos (antes nos antebraços); ✓ grande à direita do cartão da fase vencida (versão 0.20.61, decisão do dono; GDD 8.2 e 10.0).
  - [x] Sem contador de combo (no lugar, o número do dano de cada golpe); barra de vida em cima dos mobs e chefes; rastro vermelho na barra de vida ao perder vida; Ferreiro e Cozinheiro no mesmo lugar do HUB (o Cozinheiro só com a churrasqueira e um espeto na mão); aviso dos golpes 50% mais longo com o contorno vermelho; inimigos com o dobro do dano (versão 0.20.62, decisão do dono; GDD 3.1, 6, 9.4 e 12).
  - [x] Vida em pontos (9 do jogador e de cada mob, 30 dos chefes; todo acerto tira 1) no lugar das barras e dos números do dano; mob morto some na hora numa fumaça e a carne vai direto para a coleta; golpes mais lentos; pulo com prioridade; mergulho sem dano; só o Espadão (sem forja nem melhorias; Ferreiro só conversa, Baú só inventário; save versão 17); sem o contorno vermelho do aviso; Cogumelo sem efeito de dano (versão 0.20.63, decisão do dono; GDD 6, 9.0, 10.2).
  - [x] Arena do Arcade menor (14 m de raio); Ema, Teiú e Urubu removidos; vida de volta em barras, balanceada (personagem 100, mob morre em ~5-6 golpes, chefe em ~25-30); modo **Labirinto** gerado na hora, sem fim, com escada para o andar de baixo e recorde no Quadro (versão 0.20.64, decisão do dono; GDD 6, 8.3, 9.0.1).
  - [x] Mobs mais fracos (metade da vida e do dano, sem fuga); ave derrubada volta a voar e não ataca no chão; Cerrado, Caatinga, editor de mapa, cachorro-do-mato, chefes gigantes e todos os itens menos a carne crua removidos (visual neutro de pedra e terra, Arcade com Capelobo e Mula); mobs novos: **sapo saltador**, **sapo de bolhas** e **tatu** que ricocheteia (versão 0.20.65, decisão do dono; GDD 8, 9.0.2, 10, 12, 13).
  - [x] Sapos e tatu 1,5 vez maiores; sapo saltador pula 3 vezes seguidas; bolhas em billboard, maiores, em zigue-zague e estouradas por golpe; atordoamento por golpe (todo golpe trava 0,4 s e corta o ataque, o 3º seguido atordoa 1,5 s) no lugar do contra-ataque; mergulho não atordoa mais; giro de 360° do espadão removido (versão 0.20.66, decisão do dono; GDD 9.2, 9.4.1, 12).
  - [x] Bolhas que sumiam logo corrigidas; fila de ataque (no máximo 2 mobs atacando, os outros rodeiam esperando a vez); mobs atacando mais vezes; seriema ataca em pêndulo (vai e volta); golpes dos mobs jogam o personagem longe (metade da força do chefe); Labirinto removido (versão 0.20.67, decisão do dono; GDD 8.3, 9.4, 12).
  - [x] Mobs atacam um de cada vez; bolhas de volta ao 3D e bem mais devagar; 4 blocos de rocha na arena para o tatu ricochetear; golpe dos mobs lança tão longe quanto o do chefe (versão 0.20.68, decisão do dono; GDD 8.2, 9.4, 12).
  - [x] Números de vida e dano ÷ 10 (vida dos mobs × 3, dos chefes × 2); mergulho em cima de um mob pega o mob e usa o ataque dele: tatu jogado, sapo montado, bolhas, seriema como espadão e rasante do gavião (versão 0.20.69, decisão do dono; GDD 9.0.3, 9.0.4).
  - [x] Sem espada, pulo nem mergulho: tocar num mob perto o captura e o bicho fica na mão até derrotar o próximo (aí troca por ele); deslizar esquiva; levar dano pisca e perde o bicho; o bicho passa de uma onda para a outra (versão 0.20.70, decisão do dono; GDD 5.2, 9.0.5).
  - [x] Sem o espadão no HUB; de mãos vazias, o personagem pega sozinho o mob em que encosta (1,5 s sem pegar depois de perder o bicho) (versão 0.20.71, decisão do dono; GDD 9.0.5).
  - [x] Gavião removido: sem mobs voando nem rasante; ondas com seriema, sapos e tatu (versão 0.20.72, decisão do dono; GDD 12).
  - [x] **Versão 1.0.1:** Ferreiro, Cozinheiro, Baú de armas, inventário, carne, coleta, espeto e todos os itens removidos; HUB com 2 lugares (Tenda-laboratório e Poleiro da harpia); save versão 19 (decisão do dono; GDD 3.1, 7, 10, 15).
  - [x] **Versão 1.0.2:** escalada, água do mapa e pasta `referencias/` removidas (a arena virou uma ilha flutuando no céu, com penhasco); o tatu capturado ricocheteia em até 2 inimigos e volta rolando para a mão; o personagem virou um macaquinho marrom, sem roupa, com cabeça, mãos, pés e orelhas grandes e rabo enrolado; sem criação de personagem: o tanque vazio acorda o macaquinho "Filho" na hora; save versão 20 (pedido do dono; GDD 3, 4, 5.2.1, 9.0.5, 13.1.3, 15; MODELAGEM 4).
  - [x] **Versão 1.0.3:** HUB, tanques, NPCs, Quadro de missões, harpia e a fase da Mula removidos: o jogo abre direto na arena do Capelobo, numa tela de início com a câmera perto do macaquinho ("QUIMERA" e "Toque para começar"); tocar afasta a câmera e já começa a contagem da primeira onda; vencer ou desmaiar volta à tela de início; um save só (save versão 21); macaquinho com tronco e pés retangulares, tronco mais baixo, braços sem ombro, mãos e pés maiores, olhos maiores e mais separados e orelhas maiores (pedido do dono; GDD 3, 4.3, 5.4, 6, 8.2, 15; MODELAGEM 4).
  - [x] **Versão 1.0.4:** tapa de mão aberta (o braço estica como borracha e a mão cresce) que captura o bicho acertado, no lugar de tocar no mob e de pegar ao encostar; com bicho na mão, o toque segue usando o ataque dele; tatu jogado em linha reta; arena de novo uma ilha no mar (água só de cenário); sapo de bolhas virou peixe de bolhas que pula no chão; 3 danças do macaquinho na tela de início, uma diferente a cada vez (pedido do dono; GDD 3, 9.0.5, 9.0.6, 12, 13; MODELAGEM 5).
  - [x] **Versão 1.0.6:** sem vida: estrelinhas na cabeça (mobs caem com 3 golpes, chefe com 9, jogador desmaia com 3; uma some a cada 2 s sem apanhar); sons feitos no código (tapa, macaco de tempos em tempos, estrelas subindo de nota); sem barra de vida, números de dano, minimapa e mapa; arena nova redonda com 4 pedras (o sistema de grade saiu); título "yoink!" estilizado e câmera do torso para cima na tela de início (pedido do dono; GDD 3, 6, 8.2, 9.0.7, 13, 16).
  - [x] **Versão 1.0.7:** chefe removido; arquipélago de ilhas tropicais (grama, areia, pedras claras, coqueiros e mar brilhante com linhas de luz e espuma), 3 ondas por ilha e, vencidas, a próxima ilha e uma passagem de areia sobem do mar e a antiga afunda quando o jogador chega, cada ilha mais difícil; escalada em pedras e coqueiros; pontuação com combo (x2 a cada 3 acertos seguidos) e recorde salvo (save versão 22); sempre de dia (pedido do dono; GDD 3, 5.2.2, 6, 8.0, 8.4, 12.1, 13.2, 15; MODELAGEM 5).
  - [x] **Versão 1.0.8:** cores do macaquinho e dos mobs no tom da ilha; 4 mobs da praia (caranguejo, tartaruga, baiacu e polvo), cada um com ataque próprio e jeito de usar quando capturado; interface da partida no estilo "praia de madeira"; sons de dano, desmaio e do casco; música de pagode em loop feita na hora (pedido do dono; GDD 6, 9.0.8, 12, 16; MODELAGEM 5).
  - [x] **Versão 1.0.9:** o dobro de polígonos no macaquinho e nos mobs; tartaruga removida; 4 mobs do mar (estrela-do-mar, água-viva, ouriço-do-mar e arraia), cada um com ataque próprio e jeito de usar quando capturado; som de choque (pedido do dono; GDD 9.0.9, 12, 16; MODELAGEM 5).
  - [x] **Versão 1.0.10:** ouriço-do-mar removido; macaquinho de cantos arredondados, tronco bem menor, braços e pernas fininhos, mãos abertas em leque e pés em prancha; comemoração ao capturar um bicho com o tapa (o jogo congela, ele mostra o bicho e aponta para a câmera, com zoom in e zoom out) (pedido do dono; GDD 4.3, 9.0.10, 12; MODELAGEM 4).
  - [x] **Versão 1.0.11:** macaquinho com mão de luva e polegar separado, cabeça menor, pé em triângulo, pernas mais curtas, bolinhas de junta e contorno fino (corpo de uma peça só) e 4 expressões (feliz, bravo, dor, tonto); comemoração sem pulo, só erguendo o bicho; mobs pulam do mar para a ilha em parábola; o bicho trocado é jogado no mar; mobs com cara de mau (pedido do dono; GDD 4.3, 8.0, 9.0.5, 9.0.10, 12; MODELAGEM 4).
  - [x] **Versão 1.0.12:** saiu a dança do robô; tapa de mãos vazias dá 1 estrela; 3 estrelas nocauteiam o mob por 6 s; só o nocauteado é capturado (pelo tapa); sem troca automática do bicho; segurar o toque joga o bicho no mar; o macaquinho voa girando até o mar quando perde (pedido do dono; GDD 3, 5.2, 9.0.6, 9.0.7, 9.0.11).
  - [x] **Versão 1.0.13:** música liga no 1º toque (e na tela de início do app instalado); ilhas menores (raio 10 m); com o bicho na mão, golpe no nocauteado o joga no mar; todo toque golpeia (sem recarga); segurar prepara o arremesso e soltar joga (pedido do dono; GDD 5.2, 8, 9.0.5, 9.0.12, 13, 16).
  - [x] **Versão 1.0.14:** som de splash quando mobs e o macaquinho caem no mar; durabilidade do bicho (9 ataques que acertam), ficando vermelho e tremendo, e explodindo na mão no fim (macaquinho tonto 2 s) (pedido do dono; GDD 9.0.13, 16).
  - [x] **Versão 1.0.15:** "VOCÊ PERDEU" no lugar de "DESMAIOU..."; 3 golpes imobilizam 3 s com som de passarinho; golpe imobilizado perde; explosão do bicho também imobiliza (pedido do dono; GDD 9.0.7, 9.0.13, 9.0.14, 16).
  - [x] **Versão 1.0.16:** 3 estrelinhas na cabeça no tonto; tatu e baiacu saíram; peixe-espada no lugar da seriema (varrida; na mão, espada); estrela-do-mar quica em até 2; splash em pé (coroa e gotas) ao cair na água; totem de 3 cabeças da ilha 2 em diante (pedido do dono; GDD 9.0.15, 12, 16).
  - [x] **Versão 1.0.19:** no máximo 3 tipos de inimigo por onda (o novo e 2 sorteados; 5 mobs de cada tipo na ilha); apresentação dramática com faixas de cinema, câmera baixa girando, pulo com impacto, som e nome batendo na tela; apresentação do totem (pedido do dono; GDD 8, 9.0.18).
  - [x] **Versão 1.0.27:** cutscene de abertura (beijinho da macaquinha e a câmera passando por todas as ilhas até o hub; tocar pula); vida do jogador dobrada (10, banana 4); vida dos mobs não volta; explosão do bicho sem atordoar; som de golpe subindo na escala maior (pedido do dono; GDD 9.0.25).
  - [x] **Versão 1.0.26:** ilha final depois da 4 (tropical, o céu volta a ser tropical na passagem) com a macaquinha de laço rosa; ao chegar, ele anda até ela, os dois se beijam com corações e aparece o tempo da partida e o botão "Voltar para casa" (pedido do dono; GDD 9.0.24; MODELAGEM 4).
  - [x] **Versão 1.0.25:** ao vencer uma ilha sobem 2: a próxima e uma ilhota de 2 bananeiras com passagem curta, que não conta para seguir e afunda junto com a ilha vencida (pedido do dono; GDD 9.0.23).
  - [x] **Versão 1.0.24:** bananeiras: o macaquinho sobe até o topo, come 1 banana (cacho de 3) e recupera 2 golpes da vida; a vida não volta mais sozinha; uma bananeira na ilha hub (pedido do dono; GDD 9.0.22; MODELAGEM 5).
  - [x] **Versão 1.0.23:** ilha hub (casa do macaquinho com cabana e placa) na tela de início, já ligada à ilha 1 pela passagem; a partida começa ao chegar lá (pedido do dono; GDD 3).
  - [x] **Versão 1.0.22:** barra de vida no lugar das estrelinhas: o macaquinho aguenta 5 golpes (barra embaixo que encolhe para o meio; zerada, voa para o mar e perde) e os mobs têm barrinha na cabeça; estrelinhas só quando tonto (pedido do dono; GDD 9.0.21).
  - [x] **Versão 1.0.21:** totem mais calmo (o rolo não atravessa pedras e coqueiros; as cabeças pulam baixo e sem cambalhota); ilhas vulcânicas da ilha 4 em diante (rocha escura com lava, colunas de basalto, vulcão fumegando no fundo), com o céu, a neblina, as luzes, as nuvens e o mar mudando aos poucos na passagem (pedido do dono; GDD 9.0.20, 13.3).
  - [x] **Versão 1.0.20:** apresentação do tipo novo desde o pulo do mar; cena curta da ilha nova subindo ("TERRA À VISTA!"); mobs esperando a vez numa roda que gira em volta do jogador (um ataca por vez, o que espera há mais tempo); cavalo-marinho que sopra bolhas (prendem o jogador 2 s; qualquer ataque estoura; capturado, atira bolhas que acertam e prendem) (pedido do dono; GDD 8, 9.0.19, 12).
  - [x] **Versão 1.0.18:** esquiva saiu e deslizar para cima pula; o totem caído rola inteiro para o lado do jogador; um tipo de inimigo novo por onda com apresentação curta (câmera, nome grande); escalada mais rápida e sem deslizar de lado; pedras e coqueiros quebram com 3 golpes e voltam na próxima ilha; tutoriais refeitos, cada exemplo uma vez (pedido do dono; GDD 5.2, 5.2.2, 5.4, 9.0.17).
  - [x] **Versão 1.0.17:** totem 1,5 vez maior; água-viva capturada com choque de 4 m e só 3 golpes; caranguejo e polvo viram montaria (dash de lado e giro montado); pose de surfista na arraia; peixe-espada, estrela-do-mar, água-viva e arraia atacam em sequência (pedido do dono; GDD 9.0.16).
  - [x] **Versão 1.0.5:** peixe de bolhas e as bolhas removidos (mobs: seriema, sapo saltador e tatu); título da tela de início virou "yoink!"; tatu jogado que bate em algo na volta aparece logo na mão (pedido do dono; GDD 3, 9.0.5, 12; MODELAGEM 5).

## Roguelite (ROGUELITE.md, no lugar da etapa 20)
- [x] R1. Ilha completa: 1 onda curta, Tamarutaca e escolha entre 3 frutas.
  - [x] **Versão 1.0.28:** cada ilha virou 1 onda curta (5 bichos na ilha 1, +1 por ilha; 2 tipos novos por ilha, apresentados) → a **Tamarutaca** pula do mar (apresentação com o nome grande; barra de vida no alto) com um-dois, soco-canhão, investida e, na fase 2, terremoto; aberturas valem o dobro; solta 2 bichos se não houver nenhum; sem vida fica tonta e o próximo golpe é o **yoink** que a joga no mar → **3 frutas** (Coco, Pimenta, Maracujá), uma escolhida vale até o fim da partida → só então sobem a próxima ilha e a ilhota; segurar com o bicho virado para o chefe joga o bicho nele (4 golpes); tempo de cada trecho no fim da partida; base nova `js/chefes.js` (pedido do dono; ROGUELITE 2, 4, 4.1, 5; GDD 9.0.26; MODELAGEM 5).
  - [x] **Versão 1.0.29:** abertura mais rápida; o bicho da mão é jogado **deslizando para baixo** e voa até o inimigo (chefe 4 golpes, mob 3); números do dano na tela; apresentação de cada mob uma vez só (a do chefe, sempre); nomes das frutas embaixo delas (pedido do dono; GDD 9.0.27).
  - [x] **Versão 1.0.30:** sem yoink (o golpe final joga o chefe no mar); nomes das frutas somem ao pegar uma; sem frutas na ilha 4; mobs (2 atacando de cada vez) e Tamarutaca mais ativos; acertos tiram 2 (mob) e 3 (chefe); números do dano x10 (pedido do dono; GDD 9.0.28).
  - [x] **Versão 1.0.31:** tocar sem inimigo perto faz o macaquinho bater no peito como um gorila, com som de tambor (pedido do dono; GDD 9.0.29).
  - [x] **Versão 1.0.32:** abertura mais rápida, chefe sem tontura, tapa 3, banana no lugar das frutas, sem ilhota, hub sem HUD, em cima do coqueiro e pulo da parede ao soltar o dedo (pedido do dono; GDD 9.0.30).
- [ ] R2. Todas as frutas, conchas e loja da partida.
- [x] R3. Vulcânica com a Moreia.
  - [x] **Versão 1.0.33:** ilhas 3 e 4 vulcânicas com a Moreia e o chão que esquenta; números do dano mostram o dano de verdade (tapa 3) e uma batida de tambor no peito por toque (pedido do dono; GDD 9.0.31). A R2 foi pulada por decisão do dono e continua pendente.
  - [x] **Versão 1.0.34:** tapa sem dano (só deixa tonto e captura), mobs e chefes mais difíceis, pôr do sol cor-de-rosa quando a ilha 5 aparece e mar corrigido na abertura (pedido do dono; GDD 9.0.32).
- [x] R4. Recife de coral com o Peixe-leão.
  - [x] **Versão 1.0.36:** a ilha 2 virou o recife (corais que quebram com 1 golpe) com o Peixe-leão; chuva de tiros do mar em todos os chefes, no polvo e na água-viva (GDD 9.0.34).
- [x] R5. Gelo com a Foca-leopardo, e sorteio das ilhas.
  - [x] **Versão 1.0.37:** ilha de gelo (lago que escorrega) com a Foca-leopardo; as 4 ilhas em ordem sorteada; jogo um pouco mais fácil; 5 melhorias novas para as pérolas. Detalhes no ROGUELITE.md 4.6 e GDD 9.0.35.
  - [x] **Versão 1.0.38:** os tiros da Tamarutaca viraram o soco dela voando (pedido do dono; GDD 9.0.36).
  - [x] **Versão 1.0.39:** tiros da Tamarutaca são a nuvem de poeira; chefes invencíveis na passagem para a fase 2 e com o dobro de vida (pedidos do dono; GDD 9.0.37).
- [x] R6. Cemitério de navios com o Kraken.
  - [x] **Versão 1.0.40:** ilha 5 é o cemitério de navios, com o Kraken em 3 partes; a macaquinha passou para a ilha 6. Detalhes no ROGUELITE.md 4.3 e GDD 9.0.38. Junto, o catálogo de bichos e chefes, no livro de casa (pedido do dono; GDD 9.0.39).
- [x] R7. Pérolas e melhorias permanentes.
  - [x] **Versão 1.0.35:** adiantada a pedido do dono: pontos e recorde fora; ostra com pérolas na primeira vitória de cada ilha e chefe; melhorias na ostra de casa (GDD 9.0.33).
- [x] R8. Prisioneiros e moradores do hub.
  - [x] **Versão 1.0.41:** gaiola na primeira vitória contra 4 chefes, 5 moradores em casa com conversas, dicas do Papagaio (GDD 9.0.40).
  - [x] **Versão 1.0.42:** vida dos chefes dobrada de novo e tiros em todos os bichos (pedidos do dono; GDD 9.0.41).
- [x] R9. Bilhetes, cenas de chegada e final verdadeiro.
  - [x] **Versão 1.0.43:** bilhete depois de cada partida (garrafa, Pelicano), 5 cenas de chegada, final verdadeiro com créditos e a macaquinha morando em casa (GDD 9.0.42).
- [x] R10. Cocos dourados e decoração do hub.
  - **Versão 1.0.46:** 22 cocos por marcos, loja da Lontra com 13 enfeites em 5 lugares, chefes mais grotescos (GDD 9.0.45).
- [x] R11. Macaquinhos mais fofos (adiantada).
  - **Versão 1.0.44:** rosto e corpo novos do macaquinho e da macaquinha, no estilo dos moradores (GDD 9.0.43).
- [x] R12. Abismo com o Tamboril e Mangue com o Crocodilo-marinho.
  - [x] **Versão 1.0.47 (parte 1):** Abismo no escuro com plantas que acendem, e o Tamboril (GDD 9.0.47).
  - [x] **Versão 1.0.48 (parte 2):** Mangue com lama e raízes, e o Crocodilo-marinho (GDD 9.0.48).
- [x] Pedidos do dono depois da R12.
  - [x] **Versão 1.0.49:** duas ilhas para escolher, Kraken sem o final da boca, totem removido (GDD 9.0.49).
  - [x] **Versão 1.0.50:** mais bullet hell: desenho novo na fase 2 de cada chefe, segundo desenho dos bichos da ilha 3 em diante, e fileiras de bolhas que vêm do mar durante a onda (GDD 9.0.50).
- [ ] Hub novo (pedidos do dono).
  - [x] **Versão 1.0.51:** pérola como moeda única, 1 por onda vencida; Vovô Macaco removido (GDD 9.0.51).
  - [x] **Versão 1.0.52:** conserto do carregamento do jogo (GDD 9.0.52).
  - [x] **Versão 1.0.53:** (GDD 9.0.53) hub em partes, de deslizar para os lados (como no The Greedy Cave), casa por dentro e decoração da casa.
  - [x] **Versão 1.0.54:** (GDD 9.0.54) roupinhas para o macaquinho.
  - [x] **Versão 1.0.55:** (GDD 9.0.55) chefes ficam tontos depois de certos golpes e têm um terço a menos de vida.
  - [x] **Versão 1.0.56:** (GDD 9.0.56) decoração em grade, no quarto e na ilha de casa: arrastar, girar e guardar; vários enfeites ao mesmo tempo.
  - [x] **Versão 1.0.57:** (GDD 9.0.57) chefes das ilhas com 3 fases, invencíveis e dourados enquanto atacam, e caretas quando apanham.
  - [x] **Versão 1.0.58:** (GDD 9.0.58) Kraken com 5 fases do mesmo jeito.
  - [x] **Versão 1.0.59:** (GDD 9.0.59) ilha do vendedor (Caranguejo-eremita), que às vezes é uma das duas opções e não conta na progressão; o Papagaio também só aparece nas ilhas.
  - [x] **Versão 1.0.60:** (GDD 9.0.60) chefe tonto só depois de um golpe físico, tiros que não somem na tontura e a cabeçada do Kraken.
  - [x] **Versão 1.0.61:** (GDD 9.0.61) peixe grotesco que se debate no lugar do peixe-espada, só ele no mapa por enquanto, câmera bem perto no chefe tonto, olhos esbugalhados menores e sem tutoriais.
  - [x] **Versão 1.0.62:** (GDD 9.0.62) casa maior por dentro, com o macaquinho andando pelo joystick; no hub ele fica embaixo e tocar usa na hora; sem costelas à mostra.
  - [x] **Versão 1.0.63:** (GDD 9.0.63) splash sempre à vista e maior; sem textos no meio da tela; sala de testes em Configurações.
  - [x] **Versão 1.0.64:** (GDD 9.0.64) sem mira: ataca para onde olha; chefe sem invencibilidade; tiros mais espaçados e mais lentos.
  - [x] **Versão 1.0.65:** (GDD 9.0.65) mira automática de volta, só de perto (2 m).
  - [x] **Versão 1.0.66:** (GDD 9.0.66) Tamarutaca: um soco, uma onda de areia.

## Arte e publicação
- [ ] 21. Modelos low poly e direção de arte do GDD 2.1 no personagem, nos NPCs e no HUB.
- [ ] 22. Tela de título no estilo pôster com aerógrafo.
- [ ] 23. PWA: manifest, service worker, ícones e funcionamento offline.
- [ ] 24. Revisão de desempenho em celular intermediário.
- [ ] 25. Empacotar no PWABuilder e preparar o teste fechado da Google Play.
