# Quimera — Documento de Design do Jogo (GDD)

> Fonte da verdade sobre **como o jogo funciona**. Regras de código ficam no CLAUDE.md.
> Itens marcados com **[A DEFINIR]** ainda não foram decididos. Pergunte antes de inventar uma resposta.
> Itens marcados com **[PROPOSTA]** são sugestões que podem mudar.

---

## 1. Visão geral
- **Nome:** Quimera
- **Gênero:** action RPG 3D, low poly, em modo retrato.
- **Premissa:** o personagem nasce num tanque de vidro de um laboratório escondido, onde vivem outras criaturas costuradas. Ele sai em missões para derrotar chefes quiméricos (fauna + folclore brasileiro) e os moradores do laboratório usam as partes desses chefes para forjar e melhorar **facões**, que são as armas do jogo (um em cada mão).
- **Ciclo principal:** HUB → Quadro de missões → explorar o mapa e lutar → derrotar o chefe e pegar as partes → levar ao Ferreiro (facão novo ou melhoria) e ao Cozinheiro (espeto) → missões mais difíceis.

## 2. Estilo visual
- **Nunca usar emoji em botões, menus e rótulos da interface** (versão 0.20.14, decisão do dono): só texto. Saíram o da Exploração e o do Editor de mapa no Quadro de missões, o ícone dos cartões de exploração e os das abas e botões do editor (Blocos, Pontos, Detalhes do relevo, Mapa, Pintar/Pôr/Mover, Ver tudo). Os outros ícones da interface (itens, efeitos das comidas) ainda são emoji e vão ser trocados aos poucos.
- **Personagens:** mistura de punk, fofo, estilizado e atlético.
- **Marca registrada:** os **cílios de costura** no rosto. O corpo **não tem mais linha de costura** (decisão do dono: removida dos antebraços e das panturrilhas).
- **NPCs do HUB:** proporções cômicas e exageradas, cada um com um ofício que se vê de longe (ver 7).
- **Cenário:** steampunk decadente, escuro, místico e mágico, com civilizações destruídas.
- **Chefes:** grandes, monstruosos, punk e mágicos. São quimeras de fauna brasileira com folclore brasileiro.
- **Armas (facões):** todos são leves; o que muda é a aparência, que vem do chefe ou material de origem.
### 2.1 Direção de arte (a partir das referências)
> As referências são só inspiração de estilo. Nunca copiar personagens, criaturas ou artes de outros jogos e animações.

**Gráfico: modelo low poly + anime de traço grosso (regra principal)**
> Detalhes técnicos no **MODELAGEM.md** (seção 6). A pasta `referencias/` saiu na versão 1.0.2.
- **O MODELO 3D é low poly:** poucos polígonos (personagem com cerca de 400 triângulos), formas facetadas com quinas visíveis, como na era PS1/PS2.
- **Contorno preto grosso** em volta de cada peça, feito com **casco invertido** (cópia da peça um pouco maior, preta, desenhada pelo lado de dentro). Mais grosso na silhueta, na cabeça, no cabelo, nas mãos e nas botas; mais fino nos detalhes. Mechas e orelhas (folhas) também têm contorno, com as pontas afinando como pincelada.
- **Sombra toon de 2 tons:** cada cor tem só a cor e um tom de sombra, com troca seca entre eles. Cores **chapadas e fortes**, sem ruído. **Degradê só em áreas grandes escolhidas**, como o cabelo (raiz mais escura, ponta mais clara).
- **Tudo o que é desenhado tem traço preto grosso** (nada de linha fina, hachura ou degradê suave): olhos, sobrancelhas, boca, nariz e orelhas. Pupilas pequenas, boca grande.
- **Cílios de costura:** traços grossos e espaçados cruzando a pálpebra, como pontos de linha. São a marca do Quimera.
- **Expressões trocáveis** na hora, só trocando as texturas do rosto: **normal**, **boca aberta** (rindo/gritando) e **olhos fechados** (dormindo). Previstas no guia: olhos esbugalhados (susto) e raiva com dentes em zigue-zague.
- Texturas pequenas (até 128 px) com pixels nítidos (`NearestFilter`).
- Charme "estranho-fofo": proporções esquisitas e exageradas que ficam fofas e um pouco inquietantes ao mesmo tempo. Pense num focinho comprido demais ou num olhar vazio.
- Cenários com ruínas de pedra, arcos quebrados, penhascos de rocha, capim dourado e árvores de folhas em placas.

**Personagens**
- Fofos com atitude punk: bicho ou pessoa de aparência inocente carregando equipamento pesado ou agressivo.
- Contraste de escala: personagem pequeno ao lado de criaturas enormes.

**Modelo dos personagens: estilo "personagem de campo" de RPG de PS1**
> As regras técnicas de modelagem (formas, cabelo, cor, juntas, orçamento de polígonos e visualizador) estão no **MODELAGEM.md**, que vale para todo modelo 3D.
> Inspiração de estilo apenas (modelos de campo dos RPGs de PS1, como Final Fantasy VII). Nunca copiar personagens, roupas ou silhuetas específicas.
- **Formas feitas à mão:** cada parte é uma geometria própria, com vértices posicionados à mão, facetada, afinada e assimétrica (peito em trapézio, ombros angulosos, botas com bico, antebraços que alargam no punho). Nada de cubos, esferas ou cilindros prontos. **Quinas bem visíveis** (sombreado facetado).
- **Cores chapadas por parte do corpo** (pele, camisa, cinto, short, botas), em 2 tons de sombra toon, com contorno preto grosso e os **detalhes desenhados por cima** em textura de traço grosso.
- **Proporções:** cabeça grande (cerca de 1/3 da altura), **antebraços e mãos grandes**, **pés e botas grandes com bico**.
- **Corpo atlético:** ombros largos, peito em V e cintura fina, como heróis de plataforma 3D dos anos 90 (ex.: Mario 64), sem copiar nenhum.
- **Cabelo:** várias **mechas-folha** (folhas finas, sem espessura) em camadas, como escamas, cobrindo a **cabeça inteira**: topo, lados e parte de trás até a **nuca**, com **franja** na testa e **costeletas** na frente das orelhas. Por baixo das mechas há uma casca fina com o mesmo formato da cabeça, para não aparecer pele entre elas. Visto de lado e de trás, o cabelo é maior que o crânio. A linha do cabelo é alta na testa, passa acima das orelhas e desce até a nuca.
- **Cabeça:** o modelo é um sólido de poucos lados (4 ou 6) com uma **face reta e larga na frente**. O **rosto é desenhado** nessa face com traço grosso: olhos de cartoon bem separados, com contorno preto forte, pupila pequena e cílios de costura; sobrancelhas em pincelada grossa; boca grande. O nariz pode ser um traço desenhado ou uma peça low poly com narinas desenhadas.
- **Orelhas:** polígonos-folha (finos, sem espessura) com a parte de dentro desenhada (dobras em sombra translúcida, que combina com qualquer cor de pele).
- **Mãos são peças separadas**, encaixadas no fim do antebraço. Os **facões** ficam presos no punho fechado (ver 9.1).
- **Esqueleto de juntas:** quadril, tronco, cabeça, ombros, cotovelos, encaixes das mãos, pernas, joelhos e tornozelos. A animação dobra essas juntas por código, sem arquivos de animação.

**Animações (atléticas e bem exageradas, estilo plataforma 3D dos anos 90)**
- **Correndo:** passadas enormes, joelhos subindo alto, braços bombeando forte ao contrário das pernas com os cotovelos bem dobrados, tronco inclinado para a frente e torcendo, cabeça balançando com o passo, corpo quicando alto a cada passo. Quanto mais o joystick vai longe, mais rápidas e largas as passadas (andar → correr).
- **Achatar e esticar:** o corpo achata um pouco quando o pé bate no chão e estica no meio do passo.
- **Arrancada e freada:** ao arrancar, o corpo se joga para a frente; ao frear, joga o corpo para trás.
- **Curvas:** o corpo deita para dentro da curva.
- **Parado:** respiração forte (peito enche e esvazia), peso passando de um pé para o outro, cabeça olhando em volta. Também é a animação dentro do tanque.
- **Despertar:** dormindo no líquido de olhos fechados → cai se debatendo, gritando de boca aberta → aterrissa agachado (afundando no impacto) → levanta e o jogador assume o controle.

**Chefes e monstros**
- Estilo de monstro de RPG de PS2: corpos musculosos e curvados, antebraços e garras exagerados, chifres, membranas de asa.
- Lado macabro-elegante: carne exposta em tons de roxo e vinho, crinas pálidas e desfiadas, chifres em arco enormes e patas pontudas.
- Folclore com clima surreal e silencioso, como corpo de animal com rosto humano ou reflexos que mostram outra coisa. Mais estranho do que violento.
- Pelagem densa e escura com olhos claros brilhando no escuro.

**Atmosfera e cor**
- Base escura, com **brilhos neon saturados** por cima: raios verde-amarelados, chamas fantasmas azul-cobalto, contornos luminosos (rim light) vermelho e magenta.
- Céus dramáticos de pôr do sol roxo e laranja, com colunas de fumaça e torres ao longe.
- Florestas noturnas em silhueta preta com luz azul mística e brilhos em forma de estrela.
- Magia representada por partículas cintilantes, faíscas e lens flare.

**Artes promocionais e menus**
- Estilo de pôster japonês dos anos 80/90 feito com aerógrafo: degradês suaves, superfícies brilhantes e iridescentes (rosa, verde, azul), estrelas de brilho e fundo escuro. Usar na tela de título, telas de carregamento e ícone do app.

### 2.2 Como chegar nesse visual no Three.js
- **Sem visual pixelado** (decisão do dono): renderizar em resolução cheia com bordas suavizadas (antialias), limitando a densidade de pixels a 2x para manter o desempenho no celular. O lado retrô vem dos modelos facetados e das texturas pintadas à mão.
- Texturas pequenas (até 128 px) com `THREE.NearestFilter` (MODELAGEM.md 6).
- Os desenhos do rosto são feitos pelo próprio jogo com o Canvas 2D do navegador (traço preto grosso, cores chapadas), uma vez só, e usados como textura com fundo transparente em planos colados no modelo (`js/texturasDoRosto.js`). Assim não é preciso guardar imagens e cada desenho pode ganhar variações facilmente.
- **Modelos editáveis no Blender** (versão 0.20.4, decisão do dono; **saiu na 1.0.76**): o visualizador baixa o modelo como `.glb` e abre um `.glb` editado para conferir (por enquanto só o Capelobo). O arquivo posto na pasta `modelos/` (`modelos/capelobo.glb`) é lido ao abrir o jogo e usado no lugar do modelo do código (versão 0.20.5); sem ele, ou com defeito, fica o do código. Regras em MODELAGEM.md 10.
- **Neblina** (`scene.fog`) colorida para esconder a distância e criar clima.
- Iluminação simples (luz ambiente + uma luz direcional) e materiais `MeshLambertMaterial` ou de cor chapada.

### 2.3 Desenho: toon de 2 tons e contorno preto (versão 0.19.6, decisão do dono)
- **De volta ao visual da versão 0.19.0** (decisão do dono): sombra toon de 2 tons (`MeshToonMaterial` com mapa de 2 passos, usa as luzes da cena) e contorno preto grosso de casco invertido em todos os modelos (personagens, NPCs, monstros, armas, itens e blocos do mapa). O MatCap (0.19.4) e o botão ⚙ de configurações dele (0.19.5) saíram do jogo.
- **Personagem atrás de algo:** fica escondido, sem marca nenhuma. O contorno preto que aparecia (da 0.19.5 à 1.1.19) saiu na versão 1.1.20, a pedido do dono.
  - **Só quando precisa (versão 0.19.8):** as cópias da máscara e do contorno ficam desligadas. Dez vezes por segundo, 3 "raios" saem da câmera até os pés, o meio e a cabeça do jogador; se algum bate no cenário antes, o contorno liga (e fica mais 0,3 s depois de sair de trás, para não piscar na beirada).
- **Desempenho (versão 0.19.8, decisão do dono):**
  - **Peças juntadas** (`js/juntarPecas.js`): no jogador, nas armas, no Capelobo e nas seriemas, as peças paradas presas na mesma junta e com o mesmo material viram uma peça só (ex.: a mão com as garras, os contornos pretos de um antebraço). A animação não muda (quem se mexe são as juntas). Ficam de fora: o peito (respira), a língua do Capelobo, os desenhos transparentes (rosto, machucados) e a cabeça do personagem (juntando, o contorno aparecia em pontinhos no rosto). As seriemas iguais reaproveitam a mesma geometria juntada.
  - Resultado na luta do Capelobo: de ~400 para ~160–220 pedidos de desenho por quadro (cada peça separada é um pedido, e no celular eles pesam mais que os triângulos).
  - **Contador de FPS** mostra a média e o mínimo do último segundo: "60 FPS (mín 42)". Média boa com mínimo baixo = travadas; os dois baixos = peso constante.

## 3. Tela de início (versão 1.0.3, decisão do dono)
- **Versão 1.0.23 (pedido do dono: "Faça uma ilha hub para a tela inicial e pra começar o jogo só tem que passar pela passagem"):** a tela de início fica na **casa do macaquinho (o hub)**: a primeira ilha tropical com uma **cabana de palha** (porta escura, telhado de palha; dá para escalar) e uma **placa com seta** na entrada da passagem. A **ilha 1 e a passagem já estão em cima**, reto para o norte. Depois do toque, a câmera se afasta como antes, mas **não há onda no hub**: o objetivo diz "Casa · Siga a passagem até a ilha 1!". Ao chegar na ilha 1 aparece "ILHA 1", o hub afunda atrás e a contagem da 1ª onda começa; dali em diante tudo segue igual. Perder ou desistir volta para o hub. Código: `js/hub.js`, `reiniciar`, `prepararProximaIlha` e `estaNoHub` (`js/mapaDaArena.js`), `numeroDaIlha = 0` em `prepararArcade` (`js/telaDeMissao.js`).
- **Versão 1.0.27 (pedido do dono):** antes da primeira tela de início, uma **cutscene de abertura** (só quando o jogo abre; tocar pula). A macaquinha manda um beijinho na ilha final e a câmera passa por todas as ilhas até o hub (GDD 9.0.25). Código: `js/aberturaDoJogo.js` e `js/ilhasDaAbertura.js`.
- **Versão 1.0.7 (pedido do dono; o chefe saiu):** o jogo abre na **ilha 1** do arquipélago (8.0). Embaixo do título aparece o **"Recorde: N"** e, depois de uma partida, os pontos dela (**"Pontos: N"**, ou **"Novo recorde! N"** pulando, em amarelo). A partida só acaba **desmaiando** ou **desistindo** (Voltar ao início): não há mais vitória nem contagem de 15 s. Tudo recomeça da ilha 1, com a pontuação zerada. Onde o texto abaixo fala de vencer a fase ou do Capelobo, é histórico.
- Pedido do dono: "Remova hub e criação de personagem. Faça uma tela de bloqueio com zoom no macaquinho; quando toca, dá zoom out e já começa a contagem pra primeira onda".
- O jogo **abre direto na arena do Capelobo**, na **tela de início**: a câmera fica **perto e de frente para o macaquinho** (desde a 1.0.4 ele **dança**, ver abaixo), com o título grande em cima (**"yoink!"** desde a versão 1.0.5, pedido do dono; era "QUIMERA") e **"Toque para começar"** piscando embaixo. Sem HUD, joystick nem menu.
- **Tocar em qualquer lugar:** a câmera **se afasta devagar** até o enquadramento normal da fase, o HUD e a barrinha do menu aparecem e a **contagem da primeira onda já começa** ("Onda 1 em 3"). Não há mais a chegada com a harpia.
- **Fim da fase:** vencer (contagem de 15 s "Voltando ao início em…" ou o botão **Voltar ao início**), **desmaiar** (decisão do dono: "Volta à tela de bloqueio") ou desistir pela barrinha do menu (**Voltar ao início**, com a pergunta "Desistir e voltar ao início?") **volta à tela de início**, com a fase do zero. Um novo toque recomeça.
- **Um save só** (decisão do dono): guarda sozinho o tempo jogado, a fase vencida e os tutoriais vistos (ver 15). Sem tanques, sem escolher save e sem apagar save.
- **Versão 1.0.12 (pedido do dono: "Remova a dança de robôzinho"):** a dança 3 (Robô do macaco) saiu; ficam 2 danças que se alternam (1 → 2 → 1...).
- **Danças (versão 1.0.4, pedido do dono: "Faça o macaquinho dançar na tela inicial, faça 3 danças diferentes. Sempre que você vai pra tela inicial ele dança uma e elas não se repetem"):** na tela de início o macaquinho **dança** em vez de só respirar. São 3 danças, a 120 batidas por minuto:
  1. **Requebra com os braços para cima:** o quadril vai de um lado para o outro, os dois braços lá em cima acenando, joelhos marcando a batida, cabeça e rabo balançando.
  2. **Pulinhos com giro:** três pulinhos no lugar com os braços em V e um pulo maior dando **uma volta inteira no ar**.
  3. **Robô do macaco:** cotovelos dobrados indo e voltando como pistões, tronco torcendo, um joelho subindo por batida e a cabeça virando aos trancos.
  - Cada vez que a tela de início aparece (ao abrir o jogo, depois de vencer, desmaiar ou desistir), ele dança **a próxima da roda** (1 → 2 → 3 → 1...), então **a mesma nunca repete duas vezes seguidas**. A primeira, ao abrir o jogo, é sorteada. Ao tocar para começar, ele para de dançar. Código: `js/dancas.js` (`comecarProximaDanca`, `dancar`, `pararDeDancar`).
- **Versão 1.0.6 (pedido do dono: "Faça o título mais estilizado e a câmera mostra o macaquinho do torso pra cima"):**
  - **Título "yoink!" estilizado:** letras gordas e arredondadas, **cada uma de uma cor** (amarelo, laranja, rosa, azul, verde e o "!" creme), com **contorno marrom-escuro grosso** e **sombra em degraus** (parece 3D de desenho animado). O título fica **inclinado** e balança devagar, e **cada letra pula numa onda**, uma depois da outra. Só CSS (sem fonte baixada, funciona offline). `#tituloDoBloqueio` em `css/estilo.css`.
  - **Câmera do torso para cima:** mais perto (1,75 m, era 2,6) e mirando no peito (1,3 m do chão, era 0,85): o macaquinho aparece da cintura para cima, com o rosto grande.
- Código: `mostrarTelaDeInicio`, `atualizarTelaDeInicio` e `comecarFase` em `js/telaDeMissao.js`; câmera `enquadrarRostoDoJogador` em `js/camera.js`; `#telaDeBloqueio` em `index.html`.

### 3.0 Tanques, saves e despertar — SAIU na versão 1.0.3
(Histórico: como era até a versão 1.0.2.)
- O jogo abre **no acampamento (HUB)**, olhando os **3 tanques cilíndricos de vidro** da tenda-laboratório. Não existe uma tela de menu separada: escolher o save e jogar acontecem no mesmo lugar, e a câmera desliza entre um e outro sem cortes. Os tanques são cheios de líquido verde, cada um com uma pessoa dentro. Cada tanque é um espaço de save.
- **Tanque vazio:** desde a versão 1.0.2 (pedido do dono: "Remova customização de personagem"; decisão do dono: "nem nome") **tocar acorda o macaquinho na hora**, com o nome **"Filho"**, sem nenhuma tela no meio. A tela dos tanques diz "Toque para acordar um macaquinho".
- **Tanque com save:** mostra o **nome do personagem** e o **tempo jogado (hh:mm:ss)**. Escolher abre o tanque e o personagem já sai no HUB.
- **Despertar no HUB** (ao escolher um tanque, vazio ou com save): o jogador começa dormindo, flutuando dentro do tanque dele na tenda-laboratório. O **vidro desce para dentro do chão**, a **água vaza rapidamente** (espirra e forma uma poça que seca aos poucos), o personagem **cai, aterrissa agachado e se levanta**, e só então o jogador assume o controle. Durante a cena a câmera fica mais baixa e de frente; depois volta suave para a posição de jogo. Os outros tanques do HUB mostram os personagens dos outros saves **dormindo de olhos fechados** (ou a silhueta, se vazios).
- **Navegação:** um tanque fica em foco no centro, com os vizinhos aparecendo nas bordas. **Deslizar para a esquerda/direita** troca o tanque em foco e **tocar** escolhe o tanque. Pontinhos (● ○ ○) mostram em qual dos 3 tanques o jogador está.
- **Visual:** tanque com save mostra o personagem flutuando no líquido; **tanque vazio mostra uma silhueta apagada**. Bolhas sobem nos dois. São os mesmos tanques que o jogador vê depois na Tenda-laboratório do HUB.
- **Apagar save:** botão **"Apagar save"** na tela, visível só quando o tanque em foco tem save. Pede confirmação antes de apagar.
- **Tempo jogado:** conta só enquanto o jogador está jogando (HUB e missões), não nos menus nem com o app em segundo plano. Salva sozinho a cada 10 s e quando o app vai para segundo plano.

### 3.1 HUB em lugares — SAIU na versão 1.0.3 (o jogo não tem mais HUB)
- **Versão 1.0.1 (decisão do dono):** o HUB tem só **2 lugares**: a **Tenda-laboratório** (os 3 tanques, sem NPC) e o **Poleiro da harpia** (Quadro de missões). O lugar **Ferreiro e Cozinheiro** (barraca, forja, churrasqueira), o **Baú de armas**, a **barra de efeitos** "Próxima missão" e a **dica do lugar vazio** saíram. O texto abaixo ficou como registro.
- **Acampamento nômade** (versão 0.19.14, decisão do dono): o HUB é um acampamento com chão de terra e uma **fogueira no meio**. **Céu de amanhecer** (versão 0.19.16, decisão do dono; um tom mais morno na 0.19.17): azul puxado para o lilás em cima, rosa e pêssego no horizonte, sol nascendo atrás de serras azuladas e nuvens fofas com a barriga rosada (`js/ceu.js`, o mesmo tipo de skybox do Cerrado). A neblina tem a cor do horizonte e a luz é a do sol baixo, rosada. **Tendas de fundo** (versão 0.19.16): um anel de ~46 tendas desenhadas (billboards em SVG: cônica com a porta acesa, de cumeeira, iurta com fumaça e pavilhão de 2 pontas, em tamanhos e tons variados) entre 12,5 e 21 m do centro, atrás dos lugares, deixa o acampamento cheio; as mais longe somem na neblina. As barracas do **Ferreiro** e do **Cozinheiro** são **1,35x maiores** (versão 0.19.18, decisão do dono), e a do Cozinheiro tem uma **churrasqueira** (desde a 0.20.55, decisão do dono; a mesa com cadeiras saiu). Cada NPC tem a **sua barraca** de lona e couro (varas de madeira, toldo na frente, bandeirolas, flâmula no alto, tapete), com um toque steampunk (forja a vapor, lampiões de latão). Entre os lugares ficam **barraquinhas cônicas, varais com panos e barris** de enfeite.
- O HUB é dividido em **3 lugares**, dispostos em **círculo** em volta da fogueira, nesta ordem (arrastando para a direita): **Tenda-laboratório**, **Poleiro da harpia** e **Ferreiro e Cozinheiro** (versão 0.20.62, decisão do dono: os dois juntos no mesmo lugar, o Ferreiro à esquerda e o Cozinheiro à direita; antes eram 2 barracas separadas). Do último volta ao primeiro. O Portão foi removido (decisão do dono).
- Só aparecem os lugares que já têm algum NPC liberado (ver 3.2); os lugares visíveis dividem o círculo em partes iguais e as **bolinhas** aumentam quando um lugar novo aparece.
- **Tenda-laboratório** (decisão do dono, versão 0.19.16; antes era uma carroça): os 3 tanques de vidro dos saves ficam dentro de uma **barraca grande** (pavilhão de lona listrada creme e vermelho, fundo e lados fechados, frente aberta com as cortinas amarradas nos postes, sanefa de pontas na beira, 2 mastros que furam a cumeeira com flâmulas e bandeirolas entre eles, lampiões e um tapete grande embaixo dos tanques). Ao lado, o **Baú de armas** (à esquerda do personagem), onde se troca a arma de cada mão (ver 7).
- **Poleiro da harpia** (decisão do dono): o **Quadro de missões** fica pregado num poste alto (à direita do personagem) e, na travessa do alto, fica pousada a **águia-harpia**, que leva o jogador até as missões e o traz de volta (ver 7.1). Em volta: poste de lampião, caixotes e um ninho de galhos.
- **Ferreiro e Cozinheiro** (versão 0.20.62): do lado esquerdo, a **barraca do Ferreiro** (lona de couro; dentro, a forja a vapor com a boca acesa e a chaminé saindo pelo telhado, a bigorna num toco, barril e caixote). Do lado direito, o Cozinheiro tem **só a churrasqueira** atrás dele (braseiro de pedra com brasas acesas, grelha e espetinhos assando, a tábua com o pote de tempero; versão 0.20.55, no lugar do fogão com caldeirão). A barraca do Cozinheiro, as almofadas, os sacos e o lampião saíram na 0.20.62.
- **Um lugar por tela:** a câmera fica no centro da sala, olhando para o lugar. O personagem fica **no meio, em pé, de frente para a câmera**, e o **NPC do lugar** fica atrás dele, de um lado, com o nome escrito em cima (só os já liberados, ver 3.2).
- **Trocar de lugar (arrastando):** a câmera **gira junto com o dedo**: dedo para a **esquerda** = a câmera vira para a esquerda (vai para o lugar da esquerda); dedo para a **direita** = vira para a direita. Arrastar ~80% da largura da tela gira de um lugar ao vizinho; dá para passar por mais de um lugar sem soltar.
  - **Ao soltar**, a câmera termina de girar sozinha até o **lugar mais perto**. Se o dedo foi **solto rápido** (jogado), ela vai para o **próximo lugar naquela direção**, mesmo com pouco arrasto.
  - Dá para pegar a câmera de novo no meio do giro.
  - O **personagem corre atrás da câmera**, mais devagar que ela (decisão do dono): fica para trás na tela e chega ao meio um pouco depois de a câmera parar (até 2,7 rad/s no círculo, cerca de 11 m/s; mais rápido nas etapas 16.9 e 16.10, decisão do dono). Quando chega, vira de frente para a câmera.
  - **Deslize rápido** (o dedo sai antes de arrastar) também leva ao lugar vizinho daquele lado (~1,2 s).
  - **Sem setas na tela** (decisão do dono): só o dedo troca de lugar.
- **Barra de efeitos:** no alto da tela, **à esquerda**, aparece **"Próxima missão"** com os efeitos do espeto já comido, **um embaixo do outro** (ex.: ❤️ +30, ⚔️ +50%; decisão do dono). Só aparece se houver efeito, e some com o menu de um NPC aberto (ver 10.2).
- **Indicadores:** o **nome do lugar** e **bolinhas** (● ○ ○ ○) embaixo da tela mostram onde o jogador está. Durante o giro mostram o lugar mais perto.
- No HUB **não há joystick** nem pinça: arrastar só gira entre os lugares e tocar num NPC abre o menu dele.
- **Despertar** (e acordar depois de um desmaio): depois de sair do tanque, o personagem corre sozinho até o meio da **Tenda-laboratório** e o controle começa.
- **Volta da missão:** a **águia-harpia traz o jogador** pelo céu e o solta no **Poleiro da harpia**, sem o despertar; depois ela volta para a travessa do poste (decisão do dono, versão 0.19.15; ver 7.1). Voltando do editor de mapa, ele só aparece no Poleiro.
- Código: `js/hub.js` (chão, fogueira e tanques), `js/harpia.js` (modelo da águia-harpia).
- Código: `js/lugaresDoHub.js` (lugares, posições e cenário) e `js/telaDoHub.js` (navegação).

### 3.2 NPCs liberados aos poucos — SAIU na versão 1.0.1
- Com o Ferreiro, o Cozinheiro e o Baú fora do jogo (decisão do dono), só sobrou o Quadro de missões, sempre à mostra. `js/liberacaoDosNpcs.js` saiu e o save não guarda mais `npcsLiberados`. Registro:
- Num **save novo**, só o **Quadro de missões** (no Poleiro) e o **Baú de armas** (na Tenda) estão liberados. Desde a versão 0.20.36 (decisão do dono) **os 4 lugares aparecem desde o começo**; o lugar de um NPC que ainda não apareceu fica com o cenário e uma **dica** no meio da tela ("Traga ingredientes da missão para o Cozinheiro aparecer" / "Traga materiais da missão para o Ferreiro aparecer"). Os outros NPCs aparecem quando o jogador tem com o que usar cada um (decisão do dono: "pelos materiais"):

| NPC | Aparece quando o jogador... |
|---|---|
| Quadro de missões | sempre |
| Baú de armas | sempre (o inventário fica nele) |
| Cozinheiro | tem algum ingrediente (carne, fungo ou erva) | — |
| Ferreiro | sempre, desde a versão 0.20.63 (só conversa: sem forja nem melhorias). Antes: quando tinha os materiais de uma melhoria ou de uma arma nova | — |

- A verificação acontece ao voltar da missão, ao acordar no tanque e ao fechar o menu de um NPC.
- Quando um NPC é liberado aparece um **aviso** (ex.: "Novo no acampamento: Cozinheiro!"). Liberado, ele **fica para sempre** (guardado no save), mesmo se os materiais acabarem.
- Lugares de NPCs ainda trancados aparecem vazios, com a dica (até a versão 0.20.35 ficavam escondidos).
- Saves antigos (antes da versão 8) já começam com todos os NPCs liberados.
- Código: `js/liberacaoDosNpcs.js` (regras) e `liberarNpcsNovos()` em `js/save.js`.

## 4. Criação de personagem — SAIU na versão 1.0.2
> Pedido do dono: "Remova customização de personagem". Não há mais escolha de aparência nem de nome: **todo personagem é o macaquinho** (4.3) e se chama **"Filho"** (`NOME_PADRAO` em `js/save.js`). Saíram `js/telaDeCriacao.js`, `js/aparencia.js` e `js/previasDeAparencia.js`, com o HTML e o CSS da tela. O texto abaixo fica como histórico.

- Acontece no próprio tanque do laboratório: a câmera se aproxima e o deixa **à esquerda**; a **lista de categorias fica à direita**.
- **Ordem:** aparência → **Criar save** → nome → aviso de confirmação → despertar.
- **Botões:** na lista de categorias, **Voltar** (volta aos tanques) e **Criar save**. Dentro da grade de opções, **Cancelar** (desfaz) e **Escolher** (fica com a opção marcada); tocar numa opção só experimenta no personagem.
- Ao tocar numa categoria, aparece uma **grade com prévias** das opções.
- **Categorias:** cor da pele, formato da cabeça, cabelo, sobrancelha, olhos, nariz, boca.
- Ao confirmar, o personagem **desperta no tanque do HUB** (ver seção 3).

### 4.1 Nome
- Aparece **no final**, depois de tocar em **Criar save**. Voltar retorna à aparência.
- **Até 12 caracteres, opcional.** Em branco, o personagem se chama **"Filho"**. O limite vale mesmo com teclados que ignoram o tamanho máximo do campo, e um contador mostra quantas letras faltam (ex.: 5/12).
- O save só é criado quando o jogador toca em **Criar** no nome e **confirma o aviso**: "Criar <nome>? Depois de criado, o nome e a aparência não podem ser mudados." (Voltar / Criar). **Voltar** nas categorias retorna aos tanques sem criar nada.

### 4.2 Opções de cada categoria (formas simples por enquanto; arte final na etapa 21)
| Categoria | Opções |
|---|---|
| Pele | Clara, Pêssego, Morena, Canela, Escura, Retinta, Verde-pálido, Lilás |
| Cabeça | Redonda, Oval, Larga, Quadrada, Hexagonal, Queixo fino, Pera, Cabeção |
| Cabelo | Curto, Careca, Tigela, Franja, Topete, Espetado, Moicano, Rabo, Coque, Chiquinhas, Longo |
| Orelhas | Redondas, Pequenas, De abano, Pontudas, Caídas, Felinas, Ursinho |
| Sobrancelha | Finas, Grossas, Bravas, Tristes, Arqueadas, Curtas, Cortada, Monocelha |
| Olhos | Cartoon, Cartoon bravo, Esbugalhados, Sonolentos, Pontinhos, Anime, Anime bravo, Réptil, Brilhantes, Vazios, Fechados |
| Nariz | Traço, Sombrinha (desenhados), Botão, Pontudo, Arrebitado, Triângulo, Largo, Batata, Reto, Focinho (3D) |
| Boca | Sorriso, Gatinho, Reta, Torto, Triste, Aberta, Dentes, Presas, Surpresa |

**Ajustes finos** (controles deslizantes que aparecem em cima da grade de opções):
| Parte | Tamanho | Altura | Distância entre os dois lados |
|---|---|---|---|
| Olhos | sim | sim | sim |
| Sobrancelha | sim | sim | sim |
| Nariz | sim | sim | — |
| Boca | sim | sim | — |
| Orelhas | sim | sim | — |

- Tamanho: de 65% a 135%. Altura: até 4,5 cm para cima ou para baixo (orelhas: 7 cm). Distância: até 3,5 cm.
- Mexer no controle muda o personagem na hora; ao soltar, as miniaturas são redesenhadas. **Cancelar** desfaz também os ajustes.

- A **grade de prévias** mostra a cabeça atual com cada opção daquela categoria. A opção escolhida fica destacada.
- **Girar o personagem:** arrastar o dedo para os lados na área do tubo gira o personagem, para ver os lados e a nuca. Ele fica virado para onde o jogador deixar.
- **Zoom no rosto:** ao abrir Cabeça, Cabelo, Orelhas, Sobrancelha, Olhos, Nariz ou Boca, a câmera se aproxima do rosto, que vira para a frente sozinho (e as bolhas do tubo somem para não atrapalhar). Ao fechar a grade, a câmera volta a mostrar o corpo inteiro. Pele mostra o corpo inteiro.
- A cor do cabelo é fixa por enquanto (não é uma categoria).

### 4.3 O macaquinho (versão 1.0.2)
- Pedido do dono: "Faça o personagem um macaquinho com as proporções da cabeça maior e as maos pes e orelhas maiores tambem". Decisões do dono: **pelo marrom** com **cara, barriga, mãos e pés cor de pêssego**; **sem roupa**; **rabo comprido enrolado na ponta**.
- **Cabeça** bem maior que a do personagem antigo (escala 0,92 em vez de 0,74), com **máscara clara em forma de coração** em volta dos olhos, **focinho claro saltado** (narinas e boca desenhadas nele) e um **topete de 3 pontas**. **Orelhas redondas e grandes** dos lados, abertas para a frente (parte de dentro clara; vista de trás, marrom com borda preta).
- **Mãos 35% maiores** e **pés 30% maiores**.
- **Rabo**: 7 pedaços em corrente saindo de trás do quadril, curvando para cima e enrolando na ponta. **Balança** sempre (uma onda da base até a ponta) e mais forte e rápido andando (`balancarRabo` em `js/animacaoDoPersonagem.js`).
- **Versão 1.0.3 (pedido do dono):** **tronco retangular** (caixa de 4 lados) e **mais baixo** (0,24 m, era 0,38), bacia também em caixa; **pés retangulares** (sola em caixa) e **60% maiores**; **mãos 70% maiores**; **braços sem ombro** (saem direto dos cantos de cima do tronco; a junta continua se chamando ombro para as animações); **olhos maiores e mais separados** (máscara maior); **orelhas maiores** (raio 0,16, era 0,12). A cabeça desceu junto com o tronco.
- **Versão 1.0.10 (pedido do dono: "arredondar os cantos do macaquinho, fazer mãos abertas e pés em prancha, diminuir bastante o tamanho do torso e deixar braços e pernas fininhos"):**
  - **Cantos arredondados:** a cabeça continua com 6 faces (a da frente reta, para o rosto), mas cada quina virou uma curvinha; tronco e bacia viraram formas redondas (8 lados, 16 com o dobro).
  - **Tronco bem menor:** peito de 0,17 m de altura (era 0,24) e ~0,3 m de largura (era ~0,6); bacia pequena; braços e pernas mais perto do corpo; a cabeça desceu junto.
  - **Braços e pernas fininhos:** raio de ~4 a 5 cm (eram 9 a 11 cm).
  - **Mãos abertas em leque** (decisão do dono): palma achatada com **4 dedos gordinhos abertos** e o polegar para dentro (antes, luva fechada).
  - **Pés em prancha** (decisão do dono): placa **chata, comprida e larga, de cantos redondos**, com um tornozelo fino.
- **Versão 1.0.11 (pedido do dono):**
  - **Mãos de luva** ("mãos com menos polígonos, junte os dedos em uma peça e faça uma parte diferente para o polegar"): palma e dedos viraram **uma pá achatada só**, que alarga nos dedos e tem a ponta redonda; o **polegar é outra peça**, saindo do lado de dentro. Sem o dobro de lados (~60 triângulos a mão, eram ~216). Mãos um pouco menores (1,45x, eram 1,7x), acompanhando as pernas mais curtas.
  - **Cabeça um pouco menor** (escala 0,8, era 0,92).
  - **Pé em triângulo isósceles** (decisão do dono: **base larga na frente**, nos dedos, e a **ponta no calcanhar**), chato, com as quinas só um pouco arredondadas.
  - **Pernas mais curtas** (coxa 0,16 m e canela 0,17 m, eram 0,22 e 0,24; o quadril desceu de 0,62 para 0,49 m) e braços um pouco mais curtos (0,18 m cada parte, eram 0,2).
  - **Corpo de uma peça só** ("as partes do corpo parecem desconectadas"): **bolinhas de junta** da cor do pelo nos ombros, cotovelos, quadris, joelhos e tornozelos cobrem as emendas, e o **contorno preto dos braços e pernas ficou fino** (1,2 cm; era 2 cm, quase a grossura do braço), então o traço não corta mais o corpo em pedaços.
  - **Expressões** ("faça expressões pro macaquinho"; decisão do dono: as 4): **feliz** (olhos em arco "^", sobrancelhas arqueadas, boca aberta rindo) na comemoração da captura; **bravo** (sobrancelhas bravas, boca reta) no tapa, nos golpes e usando o bicho; **dor** (olhos apertados "> <", boca aberta) quando apanha e é empurrado; **tonto** (olhos em espiral, boca torta) atordoado e desmaiado. Senão, o rosto normal. As sobrancelhas agora aparecem sempre (antes ficavam escondidas pela curva da testa). Código: `atualizarExpressaoDoJogador` (`js/telaDeMissao.js`), `DESENHOS_DAS_EXPRESSOES` (`js/personagem.js`), desenhos novos em `js/texturasDoRosto.js`.
- As juntas têm os mesmos nomes do personagem antigo, então todas as animações e o bicho capturado continuam iguais. ~415 triângulos até a 1.0.8; ~1700 na 1.0.10; ~1630 desde a 1.0.11. Código: `js/personagem.js`. Visualizador: `index.html?visualizar=personagem`.

## 5. Controles
- **Câmera:** estilo "rolling log", igual ao Animal Crossing. O chão curva para longe no horizonte. Nas missões a câmera fica atrás e acima do personagem; no HUB ela fica perto da fogueira olhando para o lugar atual (ver 3.1). **No HUB a curva é redonda** (versão 0.19.18, decisão do dono): o chão é plano até 5 m da fogueira e depois desce igual para todos os lados, então, girando a câmera entre os lugares, o horizonte não se mexe nem entorta. A fogueira fica meio afundada para não tapar a parte de baixo da tela.
- **Movimento (só nas missões):** em 360°, com um **joystick flutuante** que começa onde o dedo encosta, em qualquer parte da tela. No HUB não se anda livre: troca-se de lugar (ver 3.1).
- **Visual dos gestos nas missões** (decisão do dono, `js/entrada.js`): no lugar do círculo do joystick, uma **seta de neon** vai do ponto onde o dedo encostou (A) até onde ele está (B). **Amarelo neon** arrastando (joystick; versão 0.19.17, antes azul); **vermelho neon** quando, soltando agora, o gesto vira **deslize** (rápido e comprido; ver 5.3). Ao soltar, a seta some em 0,2 s (vermelha, se saiu um deslize). **Tocar** mostra um **círculo pequeno** amarelo no ponto do toque; **segurando**, ele **cresce um pouquinho e fica vermelho neon** (decisão do dono). Nos menus e no HUB não aparece. **Desde a versão 0.20.42 (decisão do dono)** a seta é **mais grossa (12 px), branca e transparente**, sem brilho: bem fraca arrastando e mais forte quando vira deslize; o círculo do toque também é um **aro branco grosso e transparente**, que cresce e fica mais forte segurando (as cores neon acima são as de antes). **Desde a versão 0.20.44** segurar não é mais gesto: o círculo não cresce mais.

### 5.0 Zoom da câmera (pinça)
- Funciona **só nas missões** (no HUB a câmera de cada lugar é fixa).
- **Dois dedos se afastando = aproxima. Dois dedos se aproximando = afasta.**
- **Limites** (multiplicam a distância normal da câmera): mínimo **0,55x** (mais perto) e máximo **1,6x** (mais longe). Valores iniciais, a ajustar testando.
- O zoom é **suave**: a câmera desliza até o valor pedido, sem pulos.
- **Só conta como pinça se os dedos se moverem:** a distância entre eles precisa mudar mais de ~15 px. Dois dedos que encostam e saem sem se mover são o **toque com dois dedos** (hoje sem ação no jogo).
- Desde a versão 1.1.3 o segundo dedo não para o personagem (9.1.3): só a pinça desliga o joystick.
- A neblina acompanha o zoom, para o cenário em volta do jogador ficar igualmente visível.

### 5.1 Gestos no HUB — SAIU na versão 1.0.3
| Gesto | Ação |
|---|---|
| Arrastar para os lados | a câmera gira junto com o dedo (esquerda = vira para a esquerda); ao soltar, para no lugar mais perto |
| Deslizar rápido para os lados | ir para o lugar vizinho daquele lado |
| Toque rápido num NPC | abrir o menu dele |
| Segurar, pinça | sem ação |

### 5.2 Modo de ataque (missões)
- **Versão 1.0.18 (pedido do dono, 9.0.17):** a esquiva saiu; **deslizar para cima pula**. Os outros deslizes não fazem nada.
- **Versão 0.20.70 (decisão do dono):** sem espada, pulo nem mergulho. **Tocar** num mob perto o captura e, com ele na mão, tocar usa o ataque dele; **deslizar** fazia a **esquiva** para aquele lado (ver 9.0.5; saiu na 1.0.18). O que está abaixo sobre guarda, golpes e pulo ficou como registro.
- **Nas missões o jogador está sempre no modo de ataque.** Não existe modo normal nas missões nem gesto para trocar de modo. No HUB não há combate (ver 5.1).
- Com o modo de ataque, o personagem fica de **guarda relaxada**: braços baixos, meio dobrados e um pouco abertos, facões abaixo da barriga, com as lâminas um pouco abertas para fora, tronco levemente curvado.
- Os cotovelos nunca dobram demais (nem correndo de guarda), para a mão e o facão não entrarem no braço.

| Gesto | Ação |
|---|---|
| Arrastar | joystick (andar) |
| Toque (chão ou ar) | **F**: golpe; toques seguidos formam os **combos** (ver 9.2) |
| Deslizar para baixo, com bicho na mão | **desde a versão 1.0.29 (9.0.27): joga o bicho no inimigo** (sem inimigo perto, no mar). Segurar não joga mais. Antes: |
| Segurar o toque, com bicho na mão | **joga o bicho no mar** (versão 1.0.12, 9.0.11). Desde a versão 1.0.13 (9.0.12): dedo parado 0,35 s começa o **preparo** e **soltar joga**. De mãos vazias segurar não faz nada (soltar conta como toque) |
| ~~Segurar o toque~~ (golpe forte) | **saiu na versão 0.20.44** (decisão do dono): segurar parado não ataca; soltar depois de segurar conta como toque, e mexer o dedo depois de segurar vira joystick. Antes era o **S** (golpe forte) |
| Tocar e, em até **0,5 s**, deslizar para cima, no chão | **Lançador** (versão 0.20.53, decisão do dono; ver 9.2): o deslize para cima vira o lançador no lugar do pulo e corta o golpe que o toque começou. De 0.20.44 a 0.20.52 era deslizar para baixo e logo para cima |
| Deslizar para cima no chão | **pular** (~2,2 m; versão 0.20.14, decisão do dono); interrompe o combo |
| Deslizar para cima no ar | nada |
| Deslizar para baixo no ar | **mergulho** (ataque aéreo, ver 5.2.1; versão 0.20.14); interrompe o combo |
| Deslizar para baixo no chão | **nada** (versão 0.20.53, decisão do dono: saiu o agachar, que durou de 0.20.45 a 0.20.52 como começo do lançador). De 0.20.14 a 0.20.20 recarregava a pistola e o canhão, que saíram |
| ~~Deslizar para baixo 5 vezes seguidas~~ | **saiu na versão 0.20.35** (decisão do dono; existia desde a 0.20.16): agora a pergunta **"Voltar e encerrar a missão?"** só abre pelo botão **Voltar ao HUB** da barrinha do menu (ver 6). Deslizar para baixo só mergulha (no ar) |
| Deslizar para esquerda/direita | sem ação (a mira travada saiu na versão 0.20.14) |
| Correr (joystick a 60% ou mais) contra uma parede alta por 0,3 s | **escalar** (ver 5.2.1) |
| No ar, apontar o joystick para uma parede alta encostada | **agarrar e escalar na hora** |
| Soltar o dedo enquanto escala | **pulo da parede** para trás, virando para o lado oposto |
- **Controles da versão 0.20.21** (decisão do dono): só dois gestos de ataque, **toque (F)** e **segurar (S)**. Desde a **versão 0.20.22** a ordem deles forma **combos** (ver 9.2). Saíram os tipos de dano, a sequência de golpes, as marcas de acerto e as armas de fogo (ver 9.1, 9.2 e 9.6). O plano antigo de estocada controlada está descartado. **Versão 0.20.44** (decisão do dono): o segurar (S) saiu e entrou o **lançador** (desde a versão 0.20.53: tocar e logo deslizar para cima, ver 9.2).
- **Não se usa item durante a missão** (decisão do dono): as comidas são comidas antes, no HUB (ver 10.2).
- **Não existe esquiva**: o jogador sai do caminho andando.
- **Sem avisos desenhados:** os ataques de mobs e chefes não têm "!" nem marcas no chão. O jogador precisa ler a **postura** do inimigo (o corpo se prepara antes de atacar).

### 5.2.2 Escalada nas ilhas (versão 1.0.7, pedido do dono)
> **Saiu na versão 1.0.84** (pedido do dono; ver 9.0.84). Fica como histórico.

- Pedido: "o macaco escala qualquer superfície quando anda contra ela". Decisão do dono: **pedras e coqueiros**.
- **Agarra sozinho:** andando contra uma pedra ou um coqueiro (o joystick apontando para ele), o macaquinho agarra e vira de frente para ele.
- **Versão 1.0.18 (9.0.17):** sobe a 4,5 m/s, agarra mais fácil e não desliza para os lados subindo; pedras e coqueiros **quebram com 3 golpes** e só voltam na próxima ilha.
- **Agarrado:** empurrar para o sólido **sobe** (2,6 m/s até a 1.0.17); para o lado, **dá a volta** nele; sem mexer, **fica pendurado**; **puxar para longe solta** (um pulinho para trás e cai).
- **Pedra:** chegando no topo, ele **sobe e fica em pé lá em cima**; o topo vira chão (dá para andar nele e cair da beira).
- **Coqueiro:** sobe até a **copa** e fica lá até soltar.
- **Levar um golpe** (ou ficar atordoado) solta na hora. Agarrado, o toque e o deslize não fazem nada (as mãos estão ocupadas).
- No alto, os mobs do chão **não alcançam** (diferença de altura maior que 1,3 m), mas também não dá para acertar ninguém: é um respiro, não um esconderijo para ganhar pontos.
- Pose: braços para cima alternando, pernas dobradas empurrando e a cabeça olhando para cima.
- Código: `js/escalada.js` (`tentarComecarEscalada`, `atualizarEscalada`, `soltarEscalada`, `posarEscalando`); o topo das pedras é chão em `js/terreno.js`.

### 5.2.1 Escalada, pulo da parede e ataque aéreo (decisão do dono)
> **A escalada e o pulo da parede SAÍRAM na versão 1.0.2** (pedido do dono: "Remova a escalada"). Paredes altas agora só bloqueiam. Do antigo `js/escalada.js` sobrou só a pose no ar e no pouso (sombra, se jogar, cambalhota, agachadinha), em `js/poseNoAr.js`. O texto abaixo sobre escalar fica como histórico.

Código: `js/combate.js` (ataque aéreo), `js/poseNoAr.js` (pose no ar), poses em `js/animacaoDoPersonagem.js`.
- **Escalar:** correndo contra uma parede mais alta que um degrau (beirada de plataforma ou lado de rampa) por **0,3 s**, o personagem agarra a parede, vira de frente para ela e **sobe enquanto o joystick apontar para a parede** (2,2 m/s). Com o joystick para outro lado, fica pendurado. Só o jogador escala.
- **Fôlego escondido** (decisão do dono, versão 0.19.19: a stamina saiu do jogo, mas a escalada continua com limite): **sem barra na tela**. Subindo, o fôlego dura ~2,2 s (~5 m); pendurado parado, ~5 s. **Acabou, escorrega e cai.** Precisa de um restinho (15%) para agarrar de novo. **Pisou no chão, o fôlego volta inteiro.** Constantes `FOLEGO_*` no topo de `js/escalada.js`.
- **Topo:** quando a beirada chega ao alcance das mãos, ele sobe nela (0,45 s) e fica em pé lá em cima.
- **Pulo da parede:** **soltou o dedo** na parede, ele se empurra para trás e para cima, **gira e fica virado para o lado oposto** à parede, e cai com gravidade.
- **No ar** (pulo da parede, ataque pesado, queda): o joystick move o personagem e, encostando numa parede alta com o joystick apontando para ela, ele **agarra na hora**, sem precisar correr contra ela (decisão do dono). Agarrar no meio do ataque pesado termina o golpe.
- **Gravidade 25 m/s²** (versão 0.20.49, decisão do dono: personagem e mobs caem mais rápido; de uma versão antiga até a 0.20.48 era 14, "queda mais lenta"), em `js/terreno.js`. Os pulos foram acelerados junto (×1,34) e **sobem a mesma altura de antes** (~2,2 m o pulo, ~0,9 m quando o chefe joga longe), só que mais rápido. O mergulho do ataque aéreo continua rápido.
- **Golpe forte** (segurar o toque; antes chamado ataque pesado): **saiu na versão 0.20.44** (decisão do dono), com todos os golpes de segurar. Desde a **versão 0.20.15** (decisão do dono) é **só um golpe forte normal**, igual no chão e no ar: **não lança mais o personagem nem os inimigos** para o alto. Antes (0.20.4 a 0.20.14) jogava o personagem ~3 m para cima e os inimigos atingidos junto.
- **Combos no ar** (versão 0.20.23): os facões têm **lista própria no ar** (F F F com giro, ver 9.2); o espadão também (F F). A Cruz descendente (F S) e a Queda de lâmina (S) saíram na 0.20.44, com o segurar. Pousou no meio do combo: o próximo passo sai da lista do chão, continuando a sequência. Deslizar para baixo no ar **interrompe o combo** e mergulha; deslizar para cima no chão interrompe e pula.
- **Golpe no ar** (decisão do dono): o **toque rápido no ar faz o mesmo golpe fraco do chão** e **cai na mesma velocidade que os mobs** (versão 0.20.46, decisão do dono; antes, atacando, caía bem devagar, no máximo 1,2 m/s). Acertar um inimigo que está no ar faz ele **quicar para cima** (4,7 m/s desde a gravidade 25) e, se o jogador também está no ar, **ele quica junto** com a mesma força: os dois continuam lado a lado e dá para emendar golpes no ar.
- Levar um golpe na parede: solta e cai. Na parede não dá para atacar.
- **Pulo** (versão 0.20.14, decisão do dono): **deslizar para cima** com os pés no chão pula ~2,2 m (7,8 m/s para cima). No ar valem o golpe, o mergulho e agarrar parede. Deslizar para cima no ar não faz nada. Escalando, mergulhando ou sendo empurrado não pula.
- **Dois pesados seguidos = mergulho** (só de 0.20.6 a 0.20.13; na 0.20.14 o mergulho passou para o gesto de deslizar para baixo no ar e segurar no ar é sempre o pesado no ar): segurar o toque no ar só mergulhava se o **último ataque foi pesado**, sem golpe leve (nem tiro) no meio, **não importa quanto tempo passou** (ex.: pesado no chão, que ainda lançava, + segurar no ar). Pesado, leve, pesado: o segundo pesado vira **ataque pesado no ar**, o mesmo golpe de baixo para cima, mas **sem lançar o personagem**: ele cai devagar como no golpe leve, e os inimigos atingidos só quicam (ficam no ar com ele). Depois de um pesado no ar, segurar de novo mergulha.
- **Ataque aéreo (mergulho; sem tirar ponto desde a 0.20.63, ver 9.0):** **deslizar para baixo** no ar (versão 0.20.14; pulo, pulo da parede, ataque pesado ou caindo de uma beirada; corta o golpe que estava no meio): ergue a arma com as duas mãos e **mergulha reto para baixo bem mais rápido** (20 m/s). Ao bater no chão: **pancada em área** (raio 1,8 m) com **1,5x o dano** da arma, para todos no mesmo andar. Fica um instante agachado com a arma no chão, com tremor e uma onda de poeira (o "POW!" saiu na versão 0.20.21).
  - **Joga o mob para baixo** (versão 0.20.52, decisão do dono): **descendo**, o mob **no ar** (lançado, pulando ou voando) que estiver **na frente** (até 1,6 m mais o corpo dele, no leque de 160° e na altura do golpe) leva **1x o dano** da arma e **desce junto, mais rápido** (22 m/s). Ao **bater no chão** ele leva **0,6x o dano** a mais, sai poeira, a câmera treme e ele **quica** um pouco para cima: dá para emendar outro golpe ou o lançador. Ave voando é derrubada. Chefes não são afetados. Depois, o mergulho continua e ainda bate a pancada em área ao pousar. Código: `jogarParaBaixoQuemEstaNaFrente` (`js/combate.js`) e `jogarParaBaixo` / `verificarBatidaNoChao` (`js/mobs.js`).
- **Sangue** (versão 0.20.31, decisão do dono; **saiu na 1.0.75**): quando um golpe acerta **mob ou chefe** (não os bonecos), sai um jato de gotas vermelhas **na direção em que a lâmina estava passando** (paralelo ao corte, lida do rastro da arma), na altura da lâmina e do lado do alvo virado para o jogador. Umas poucas gotas saem para o lado contrário. As gotas são esticadas na direção do voo, caem com a gravidade e somem em ~0,7 s. No mergulho, o jato sai do jogador para fora. Código: `js/sangue.js` (uma malha instanciada com 60 gotas reaproveitadas).
- **Rastro da arma** (versão 0.20.30, decisão do dono): durante o golpe (do fim do preparo até logo depois do acerto) e na descida do mergulho, a lâmina deixa uma **fita 3D** do meio até a ponta, que some em 0,16 s: forte na ponta, quase transparente perto da mão. Branco-azulado no aço (facão, espadão), creme no osso (facão do Capelobo) e laranja-brasa no martelo. Golpe com as duas mãos: as duas lâminas deixam rastro. Aparece também no visualizador de combos. Código: `js/rastroDaArma.js`; o meio e a ponta de cada arma ficam em `PONTOS_DO_RASTRO` (`js/armas.js`).
- **Animações:** agarrar e subir (braços alternando, a perna do outro lado sobe junto, cabeça para cima), subir na beirada (empurra com os braços, joelho sobe, fica em pé), pulo da parede (agacha com os pés na parede, se empurra e voa arqueado com os braços abertos, girando), queda (braços abertos se equilibrando, uma perna à frente e a outra atrás; **parada desde a versão 0.20.47**, decisão do dono: saiu a tremedeira dos braços sacudindo e das pernas pedalando no pulo e na queda); **poses exageradas desde a versão 0.20.48**, decisão do dono, para serem notadas: subindo, os dois braços esticados para o alto, um joelho bem dobrado para cima e a cabeça olhando para cima; caindo, braços abertos bem para os lados, pernas dobradas e cabeça para baixo; a pose troca sozinha conforme o corpo sobe ou desce e a cabeça e o quadril param de balançar no ar (sem a postura de guarda no ar). A agachadinha ao pousar ficou bem mais funda e dura 0,4 s (a do deslize para baixo saiu na versão 0.20.53), agachadinha ao pousar de alto e o mergulho (arma lá em cima, pernas encolhidas; na batida os braços descem juntos e o corpo agacha). A sombra fica no chão embaixo do corpo.
- **Se jogando no ar** (versão 0.20.45, decisão do dono): no ar, com o joystick a 30% ou mais (sem golpe nem mergulho), o corpo inteiro **tomba para a frente, na direção em que vai**, braços esticados à frente e pernas para trás. Soltou o joystick, volta à pose normal do ar.
- **Cambalhota ao pousar** (versão 0.20.45, decisão do dono): pousou **se jogando** (pose acima pela metade ou mais), o personagem **encolhe e dá uma volta inteira para a frente** rente ao chão (0,5 s), no lugar da agachadinha. Continua andando com o joystick; golpear, pular ou agarrar uma parede corta a cambalhota. Pousando de um golpe ou do mergulho, não rola. Código: `animarNoAr` (`js/poseNoAr.js`), poses `aplicarPoseSeJogando` e `aplicarPoseDeCambalhota` (`js/animacaoDoPersonagem.js`).
- No ar, o corpo pode pousar numa plataforma se estiver quase na altura dela.

### 5.3 Separação dos gestos
O código distingue gestos que começam do mesmo jeito. Valores atuais (ajustáveis testando, no topo de `js/entrada.js`):
- **Toque:** dedo sai quase sem mover (menos de 12 px), em qualquer tempo (antes da 0.20.44, só antes de 0,24 s).
- **Segurar: saiu na versão 0.20.44** (decisão do dono). Dedo parado e solto depois de qualquer tempo é **toque**; mexer depois de segurar parado vira joystick. (Antes: parado por mais de 0,24 s disparava o segurar, e depois mexer o dedo não virava joystick.)
- **Deslizar:** dedo sai em até **0,3 s** depois de encostar e andou pelo menos **40 px**. A direção vale em 360°; quem só precisa da direção principal (pular e mergulhar nas missões; trocar de lugar no HUB) usa a direção principal.
- **Arrastar (joystick):** dedo se move mais de **12 px** e continua na tela. O joystick só aparece nesse momento, então toque e segurar não fazem ele piscar. Se o dedo sair rápido logo depois, o gesto vira deslize.
- **Toque com dois dedos:** os dois dedos ficam juntos na tela por até **0,4 s** e a distância entre eles não muda (menos de 15 px). Só conta se o primeiro dedo ainda não estava andando nem segurando.
- **Pinça (zoom):** dois dedos na tela e a distância entre eles muda mais de **15 px** (ver 5.0).
- **Desde a versão 1.1.3** cada dedo tem o seu gesto (9.1.3); só a pinça cancela os dois.

### 5.4 Tutorial — SAIU na versão 1.0.61 (pedido do dono)
- Não há mais tutoriais: nem a pílula de ação no alto, nem o pop-up com OK, nem a lista em Configurações. Saves antigos continuam abrindo (o campo `tutoriais` deles é ignorado).
- Os avisos curtos da luta ("HORA DE BATER!", "ESPERE ELE CANSAR!") também saíram, na versão 1.0.63 (9.0.63). O que fazer agora está na **tabuinha** do canto de cima.

## 6. HUD
- **Versão 1.0.8 (decisão do dono: estilo "Praia de madeira"):** a interface da partida combina com a ilha. A **pontuação** fica numa **placa de madeira clara pendurada por duas cordas** no alto (balança de leve), com o **multiplicador** numa etiqueta amarela redonda e torta; o objetivo ("Ilha 1 · Onda 1/3") é uma **tabuinha torta** logo abaixo, à esquerda; a contagem do intervalo fica numa tábua; o botão **Próxima onda** é uma tábua verde-coqueiro; a **barrinha do menu** é de tábuas com a alça de corda; a dica de ação, a caixa de desistir e o tutorial viram placas de madeira. Todas as letras grandes são **brancas e gordas com contorno marrom**. O recorde da tela de início fica numa tabuinha.
- **Versão 1.0.7:** a **pontuação** fica no alto, no meio (número grande, que pula quando sobe), com o **multiplicador do combo** em amarelo ao lado ("x3", só a partir de x2). O objetivo à esquerda virou **"Ilha 2 · Onda 1/3: 0/4"** (e "Ilha 2 · Siga a passagem!" quando a próxima ilha sobe). O botão **Voltar ao início** do fim da fase e a contagem de 15 s saíram (não há mais fim de fase); a contagem embaixo do aviso ficou só para o intervalo das ondas ("Onda 2 em 4").
- **Versão 1.0.6 (pedido do dono: "Remova barra de vida, mapa e minimapa"):** saíram a **barra de vida** (com o nome em cima), os **números do dano**, as **barrinhas de vida dos inimigos**, o **minimapa** e o **Mapa** da barrinha do menu (que agora tem só **Configurações · Voltar ao início**). Quem apanha mostra **estrelinhas na cabeça** (9.0.7). O objetivo da missão subiu para o alto, à esquerda. O texto abaixo ficou como histórico.
- **Versão 1.0.3:** a barrinha do menu tem **Mapa · Configurações · Voltar ao início**. Na tela de início o HUD fica escondido.
- **Versão 1.0.1 (decisão do dono):** sem itens. A barrinha do menu tem só **Mapa · Configurações · Voltar ao HUB** (o Inventário saiu), a barra de vida não tem mais o pedaço laranja da comida e o ícone 👟 dos efeitos saiu.
- **Barra de vida de volta** (versão 0.20.64, decisão do dono: "volte com um sistema de vida mais balanceado"): a barra do topo (com o nome em cima, o "vida / máxima", o pedaço laranja da comida e o **rastro vermelho** da 0.20.62), os **números do dano** subindo de quem apanha e as **barrinhas de vida em cima dos mobs e chefes** voltaram. Os pontos de vida da 0.20.63 saíram. Números em 9.0.1.
- (Só na 0.20.63) **Pontos de vida** (versão 0.20.63, decisão do dono; no lugar da barra de vida): no topo da tela, com o **nome do personagem em cima**, **9 quadradinhos vermelhos** com traço preto, mais **1 laranja para cada ingrediente de vida** do espeto (gastos primeiro). **Cada acerto que o personagem leva apaga 1**, qualquer que seja o ataque (mob, chefe, onda de choque, fogo, armadilha); com os 9 apagados ele desmaia. O ponto perdido pisca branco e vermelho e fica escuro; com 3 ou menos, os que sobram pulsam. Saíram o número "x / y" e o rastro vermelho.
- (Antes da 0.20.63) **Barra de vida** no topo da tela, com o **nome do personagem em cima** (versão 0.20.41). O "Maior combo" embaixo dela saiu na 0.20.62 (sem contador de combo). Os ícones dos efeitos da comida ficam embaixo da barra, à direita, e o objetivo logo abaixo.
- **Rastro vermelho** (só na versão 0.20.62, decisão do dono): quando o personagem perde vida, o **pedaço que perdeu fica vermelho** na barra por um instante (0,45 s) e depois **desce devagar** (0,5 s) até a vida nova. As barras dos inimigos têm o mesmo rastro.
- **Cores da interface** (versão 0.20.33, decisão do dono): fundos de menus, painéis, HUD e botões em **marrom alaranjado escuro** (antes roxo); os detalhes que eram rosa viraram **laranja**. Desde a 0.20.34 (decisão do dono) o **verde-neon dos botões e contornos também virou laranja** (o verde só ficou na barra de vida) e **todos os cantos são retos** (só o que é círculo continua redondo: o círculo do toque). Desde a 0.20.35 (decisão do dono) os **contornos e textos de destaque são amarelos** (`#f0c070`, a mesma cor do contorno dos cartões de exploração); o laranja ficou só nos fundos (botão escolhido, "Feito!", objetivo cumprido).
- **Barrinha do menu** (versão 0.20.32, decisão do dono; `js/barraDoMenu.js`): uma **faixa marrom de ponta a ponta, colada na borda de baixo** (versão 0.20.33; antes uma alça solta no meio), com um tracinho no meio. Parada 3 s, fica apagada (continua tocável). Tocar nela abre embaixo a fileira **Inventário · Mapa · Configurações · Voltar ao HUB**, com os 4 botões **dividindo a largura toda** em partes iguais; sem tocar em nada por 5 s, a fileira fecha sozinha. Tocar na barra não vira golpe nem joystick. Some quando a missão é cumprida (no lugar fica o botão Voltar ao HUB do fim).
  - **Inventário**, **Mapa** e **Configurações** abrem **dentro da própria barra**, que cresce para cima (versão 0.20.34, decisão do dono; antes era uma janela). O botão do tópico aberto fica laranja. Tocar no mesmo botão (ou na alça) fecha. Com um tópico aberto, **o jogo fica pausado**.
  - **Inventário**: em **grade** (versão 0.20.34): "Nesta missão" (a coleta, que vai para o inventário ao voltar); **desde a versão 0.20.44 (decisão do dono) só mostra os itens da missão** (antes também mostrava "No acampamento"; o inventário do acampamento fica no Baú de armas, ver 7); cada quadrado tem a miniatura, a quantidade no canto e o nome embaixo.
  - **Mapa**: o mesmo desenho do minimapa, grande (o Treino plano não tem mapa: aparece um aviso).
  - **Configurações**: **Qualidade gráfica** Baixa / Média / Alta (1x, 1,5x ou 2x pixels por pixel da tela; Alta é o padrão). Vale para o aparelho, não para o tanque: fica guardada fora do save (`js/configuracoes.js`). Embaixo, **Tutoriais** (versão 0.20.35): um botão por tutorial, em 2 colunas; tocar abre o pop-up dele com OK.
  - **Voltar ao HUB**: abre a pergunta **"Voltar e encerrar a missão?"** (**Voltar ao HUB** / **Continuar**; o jogo fica parado). Desde a 0.20.35 é o único jeito de sair no meio da missão (os 5 deslizes para baixo saíram).
- **Minimapa** (de volta na versão 0.20.27, decisão do dono; fora de 0.20.16 a 0.20.26): **retângulo à direita do bloco do topo** (nome e barra de vida), com a mesma altura dele (90 x 66 px; versão 0.20.41, decisão do dono; antes um quadrado de 90 px). Desde a versão 0.20.42 (decisão do dono) tem **mais zoom**: mostra uns **64 m** de largura (48 m na 0.20.42; um pouco menos de zoom na 0.20.43) em volta do jogador (antes o mapa todo, 128 m) e **corre nos dois sentidos seguindo o jogador** (para nas beiras do mapa); a **beira de cima e a de baixo somem esmaecendo** numa faixa de 10 px, e só os lados têm traço. Mostra o mapa visto de cima (chão, água rasa e funda, caverna; plataformas mais claras quanto mais altas), uma **seta branca** para o jogador (aponta para onde ele olha) e pontinhos. **Nas missões com objetivo, só o objetivo** (versão 0.20.42, decisão do dono): na **caçada** os mobs (vermelho), na **coleta** os pontos do item pedido (azul-claro), no **chefe** o chefe (amarelo, maior). Na **exploração** e no teste do mapa do editor aparece tudo: **todos os mobs vivos**, **todos os itens** (pontos de coleta e corpos que ainda têm itens) e os **chefes**. O **mapa grande** do menu usa o mesmo filtro, sem o zoom. Norte para cima, igual à câmera. Só aparece em mapas de grade (o Treino plano saiu na 0.20.40). Código: `js/minimapa.js`.
- **Efeitos das comidas**: só o **ícone** 👟 da velocidade, sem número, embaixo dos pontos de vida, a missão toda (o ⚔️ do dano saiu na 0.20.63). A vida extra aparece nos próprios pontos (laranjas).
- **Objetivo da missão**: retângulo pequeno no **canto esquerdo**, logo abaixo da barra de vida (ex.: "Seriemas 1/3"). **Fica sempre na tela, meio transparente** (versão 0.20.38, decisão do dono; antes sumia). Quando o objetivo muda (pegou carne, matou um mob, derrotou o chefe), ele entra deslizando, fica forte por um instante e volta a ficar meio transparente. Não aparece no treino nem nas missões de exploração.
- **Sem contador de carne**: a mostra do item ("+1 Carne crua", ver 10.0) já avisa.
- **Sem números de dano** (versão 0.20.14, decisão do dono) e sem marcador de mira (a mira travada saiu). **Sem marcas dos golpes** (corte, furo, "POW!", "BUM!"; saíram na versão 0.20.21, decisão do dono). No acerto ficam só a pausa de impacto e o tremor da câmera.
- **Número do dano** (só na versão 0.20.62, saiu na 0.20.63 com a vida em pontos; decisão do dono; no lugar do número do combo, que era de 0.20.27 a 0.20.61): cada golpe que acerta mostra o **dano que tirou**, em branco com traço preto, **subindo e sumindo** em cima de quem levou (0,8 s). Vários podem subir juntos, um pouco espalhados para os lados.
- **Pontos de vida dos inimigos** (versão 0.20.63, decisão do dono; de 0.20.62 era uma barrinha): **todo mob tem 9** quadradinhos laranjas numa fileira **em cima da cabeça**, e **todo chefe tem 30**, em **3 fileiras de 10**. Aparecem **depois do primeiro golpe** e somem quando ele morre ou sai da tela; o ponto perdido pisca e fica escuro.
- **Contagem regressiva** no fim da missão (ver 8).

## 7. NPCs do HUB — SAIU na versão 1.0.3 (com o HUB, o Quadro de missões e a harpia)
- **Versão 1.0.1 (decisão do dono):** sobrou **um NPC só, o Quadro de missões** (objeto, no Poleiro da harpia). O **Ferreiro**, o **Cozinheiro** e o **Baú de armas** saíram, junto com a conversa, a grade de itens, o espeto e o visualizador de animações dos NPCs (`?visualizar=animacoes`, `js/telaDasAnimacoes.js`). `js/npcs.js` só monta o Quadro; `js/menuDoNpc.js` só mostra os cartões das fases. As miniaturas dos chefes nos cartões ficam em `js/miniaturasDosChefes.js` (antes `miniaturasDosItens.js`). O texto abaixo ficou como registro.
O Pai foi removido do jogo (decisão do dono). As funções dele foram divididas entre NPCs, um em cada lugar do HUB (ver 3.1). A Costureira, o Armário de braços e o **Contador de histórias** foram removidos (decisão do dono): o Ferreiro forja e melhora, e o **Baú de armas** equipa. Hoje são **4 NPCs** (2 deles são objetos):

| Lugar | NPC | O que faz |
|---|---|---|
| Tenda-laboratório | **Baú de armas** (objeto) | **Inventário** em grade, com **Excluir** (versão 0.20.43). O Escolher arma saiu na 0.20.63 (só existe o Espadão) |
| Ferreiro e Cozinheiro (esquerda) | **Ferreiro** | Só **Conversar** (versão 0.20.63, decisão do dono: só existe o Espadão; Armas novas e Melhorias saíram) |
| Ferreiro e Cozinheiro (direita) | **Cozinheiro** | **Montar espeto:** põe até 3 ingredientes num espeto e o jogador come na hora, antes da missão (ver 10.2) |
| Poleiro da harpia | **Quadro de missões** (objeto) | escolher a missão (ver 8) |

- **Liberação:** os NPCs aparecem aos poucos (ver 3.2).
- **Abrir:** um **toque rápido** no NPC (ou no nome em cima dele). A câmera **dá zoom** no NPC: ele fica **à esquerda** e a **lista de opções** fica **à direita**, **no meio da altura da tela** e montada **de cima para baixo** (a 1ª opção fica em cima; Sair e Voltar ficam embaixo; decisão do dono). Nas grades, o botão da ação fica logo depois da grade (no espeto: ingredientes, Comer, Voltar). A lista de categorias da criação de personagem segue a mesma regra. O personagem fica no meio do lugar, fora do zoom.
- **Pessoas** cumprimentam no balão de fala (uma frase sorteada) e a lista tem as opções delas + **Conversar** + **Sair**.
- **Objetos** não falam: no lugar do balão aparece uma **placa de madeira** com o título, e a lista tem as opções + **Sair**. O Quadro de missões já abre direto nas dificuldades.
- **Conversar:** a lista some, o NPC vai para o **centro da tela** e aparece o **balão de fala no topo**, com **Mais uma** e **Voltar**. O texto aparece letra por letra enquanto o NPC gesticula (balança a cabeça e mexe o braço); tocar no balão mostra o texto inteiro na hora.
- **Grade de itens** (decisão do dono): criar ou escolher um item (Cozinheiro e Ferreiro) mostra uma **grade de quadradinhos** em 2 colunas, cada um com **ícone, nome e uma linha de detalhe** (efeito, dano ou "faltam materiais"). O que não dá para fazer fica apagado.
  - **Tocar** num quadradinho **seleciona** (fica verde) e o balão mostra os detalhes (receita, dano antes → depois, custo).
  - O **botão da ação** (**Comer**, **Forjar**, **Melhorar**) fica **embaixo da grade**, perto do polegar, e **Voltar** em cima.
  - No **Baú de armas**, o jogador toca **Escolher arma** e tocar numa arma da grade já a coloca nas mãos (a escolhida fica com borda amarela e ✓). Antes da 0.20.43 era Mão direita / Mão esquerda.
  - **Ícones = modelos 3D** (decisão do dono, vale para os NPCs futuros também): cada item, ingrediente, parte de chefe e arma aparece na grade como uma **miniatura do próprio modelo 3D**, desenhada uma vez só, quando aparece pela primeira vez (`js/miniaturasDosItens.js`). Os emojis só ficam como reserva para item sem modelo.
- **Montar espeto** (Cozinheiro; versão 0.20.55, decisão do dono, no lugar do prato): o personagem **vai andando** até a frente do Cozinheiro (1,2 m dele), guarda os facões e segura o espeto erguido na **mão esquerda**. Desde a 0.20.57 (decisão do dono) a câmera fica em **terceira pessoa**, atrás da mão, mostrando a **mão segurando o espeto do lado esquerdo da tela**. Desde a 0.20.61 (decisão do dono) só aparecem a **mão e o antebraço**: o resto do corpo (o ombro) e o **Cozinheiro ficam escondidos** enquanto monta o espeto e voltam quando a cutscene de comer começa (ou no Voltar); as **opções ficam do lado direito** (a grade da sacola, depois **Comer** e **Voltar**). Tocar num ingrediente faz ele **aparecer assado no espeto** (com um pulinho; pedaços maiores desde a 0.20.57); **tocar num pedaço no espeto tira** ele. O espeto leva até 3 pedaços. O balão mostra os efeitos somados (e, se já comeu, os efeitos atuais, que o espeto novo vai trocar). **Comer** gasta os ingredientes e o jogador come na hora (não existe estoque de comida). **Voltar** faz ele voltar andando ao meio do lugar.
- **Facões novos** e **Melhorias** só mostram opções para as quais o jogador já tem **pelo menos um** dos materiais necessários.
- **Modelos** (MODELAGEM.md: toon de 2 tons e contorno preto), em `js/npcs.js`. **As pessoas usam o mesmo corpo do personagem do jogador** (decisão do dono, versão 0.19.14): corpo, cabeça, rosto, cabelo e roupa de `js/personagem.js`, cada uma com aparência e cores de roupa fixas, mais os acessórios do ofício. Paradas, respiram como o jogador; falando, **abrem e fecham a boca**, balançam a cabeça e gesticulam.
  - Ferreiro: forte, pele canela, careca, barba ruiva, óculos de proteção de latão na testa, camisa cinza, avental de couro e martelo.
  - Cozinheiro: rechonchudo, cabelo castanho, bigode, chapéu de cozinheiro, camisa branca, lenço e cinto vermelhos e um **espeto de churrasco em pé na mão esquerda** (versão 0.20.62, decisão do dono; antes concha de pau e frigideira).
  - Quadro de missões: quadro de madeira com papéis pregados num poste alto, com a **águia-harpia** pousada na travessa do alto (cinza-escuro, peito claro, crista dupla, bico curvo, pernas amarelas; olha em volta em trancos, como as aves).
  - Baú de armas: baú de madeira com faixas de latão, tampa aberta e cabos de facão aparecendo.
  - Visualizador: `index.html?visualizar=ferreiro` (ou `cozinheiro`, `quadroDeMissoes`, `bauDeArmas`).
  - **Animações dos NPCs:** `index.html?visualizar=animacoes` mostra um NPC por vez, com botões **‹ NPC / NPC ›**, **Girar**, **Frente** e as animações **Parado**, **Falar**, **Martelar** e **Mexer** (deslizar para os lados também troca de NPC). Código: `js/telaDasAnimacoes.js`.

### 7.1 Cutscenes rápidas — SAIU na versão 1.0.3
- **Versão 1.0.1:** só sobraram as cenas da **harpia** (levando e trazendo). Comer o espeto e forjar arma saíram.
- Cada interação importante tem uma **cutscene curta (~2 s)**, sem faixas pretas (decisão do dono). **Um toque na tela pula** para o fim (decisão do dono). Código: `js/cutscenes.js`.
- **Comer o espeto** (3,9 s; versão 0.20.55, refeita na 0.20.56 e na 0.20.57, decisões do dono): sempre em **terceira pessoa**. A câmera sai de trás da mão e **gira para a frente do personagem**, que se vira um pouco para ela (o Cozinheiro fica fora do quadro). Ele põe o espeto **deitado na frente da boca** e **puxa rápido** para o lado: cada pedaço some quando passa pela boca, e ele come tudo de uma vez. Mastiga, e aparece "Nham!" com os efeitos embaixo. **Sem emojis** (versão 0.20.3): os efeitos vêm em palavras ("Vida +30   Velocidade +20%"). Depois a câmera vira de **perfil**, da cintura para cima, e os dois fazem um **toca aqui esticado**: ficam **afastados** (1,2 m), giram o corpo de lado e erguem o braço direito até as **mãos** se encontrarem no meio, palma com palma, na altura do rosto (clarão e tremor). Versão 0.20.61 (decisão do dono): antes batiam nos antebraços. No fim, a câmera volta deslizando para o lugar de sempre e o personagem **volta andando** ao meio do lugar (versão 0.20.57; antes ele pulava de uma vez).
- **Forjar arma:** o Ferreiro dá 3 marteladas, com faíscas e um tremor da câmera em cada batida; depois o **personagem mostra a arma nova** (ver 10.0).
- **Harpia levando** (4 s, ao escolher a missão; decisão do dono): a águia-harpia sai do Poleiro, desce num arco até o personagem (que olha para cima), **agarra-o pelos ombros** e sobe com ele para longe, cada vez mais rápido; a câmera ergue o olhar atrás dos dois, aparece o nome da missão com "Partindo..." e a tela escurece.
- **Harpia trazendo** (3,6 s, sem texto): no **começo da missão**, a tela clareia com a harpia descendo do céu (da frente e da direita) com o personagem pendurado; perto do chão ela freia e o **solta no ponto de início**: ele cai um pouquinho, aterrissa agachado e se levanta, e a harpia sobe e some. O jogo (chefe, mobs) espera a cena acabar. Na **volta ao HUB**, a mesma cena acontece no Poleiro, e a harpia volta para o poste. O teste de mapa do editor não tem a cena.
- **Asas e garras grandes** (versão 0.20.10, decisão do dono): abertas no voo, as asas têm o **dobro do comprimento**; pousada, ficam dobradas junto do corpo. As **garras são 2,5× maiores**.
- Carregado (versão 0.20.10), a harpia o **prende pelos ombros com as garras**: as pernas dela abrem para os lados, os pés ficam em cima dos ombros dele e as garras fecham em volta; ao soltá-lo, as garras abrem. Os **braços dele ficam soltos**, balançando, e as pernas também; a sombra redonda some enquanto ele está no ar. Código: `js/cutscenes.js` (cenas), `js/harpia.js` (modelo, voo e pouso).

## 8. Missões
- **Versão 1.0.7 (pedido do dono): o chefe saiu; a fase é o ARQUIPÉLAGO** (8.0), com **pontuação e recorde** (8.4). O que vem abaixo sobre missões, chefes e fim de fase é histórico.

### 8.0 Arquipélago (versão 1.0.7, pedido do dono)
- Pedido: "faça 3 ondas por ilha; sempre que vence as 3, uma outra ilha e uma passagem de areia emergem do mar e, depois que o personagem passa, a ilha antiga e a passagem submergem; e assim repete, ficando mais difícil". Decisão do dono: **remover o chefe** (só ondas de mobs, ilha depois de ilha).
- **Desde a versão 1.0.28 (etapa R1 do ROGUELITE.md): 1 onda curta → chefe → 3 frutas por ilha** (ver 9.0.26); o texto abaixo é o histórico.
- **3 ondas por ilha**, com intervalo de 5 s e contador ("Onda 2 em 4"; o botão **Próxima onda** saiu na 1.1.0). Os avisos são "ONDA 1", "ONDA VENCIDA!" e, depois da 3ª, **"ILHA N VENCIDA!"**.
- **A próxima ilha sobe:** 1,5 s depois, a ilha nova e uma **passagem de areia** sobem do mar juntas (4 s), a uns **38 m** (**30 m desde a versão 1.0.13**, com ilhas menores) para o **norte**, com um desvio sorteado de até ~30° para um lado ou para o outro (o caminho serpenteia). Pronta, aparece **"SIGA A PASSAGEM!"** e o tutorial "Siga a passagem de areia até a ilha nova".
- **Chegou:** quando o jogador entra na ilha nova (3 m para dentro da beira), aparece **"ILHA N"**, a **ilha antiga e a passagem afundam** (3 s) e a contagem da 1ª onda começa (3 s). O bicho capturado vai junto.
- **No máximo 3 tipos por onda** (versão 1.0.19, 9.0.18), com apresentação dramática do tipo novo e do totem.
- **Cena da ilha nova** (versão 1.0.20, 9.0.19): 1 s depois que a ilha começa a subir, o jogo congela e a câmera vai até ela; a água espirra na costa, os coqueiros e a ilha rompem o mar e **"TERRA À VISTA! / ILHA N"** bate na tela. O tipo novo da onda agora é apresentado **desde o pulo do mar**.
- **Um tipo novo por onda** (versão 1.0.18, 9.0.17): a onda 1 só tem peixe-espada e cada onda seguinte soma o próximo tipo, com uma apresentação curta (câmera no bicho e o nome grande) quando ele aparece pela primeira vez.
- **Cada ilha é mais difícil** (`js/arcade.js`): a ilha 1 tem ondas de **3, 4 e 5** mobs; cada ilha nova soma **1 mob em cada onda** (até 15, todos os mobs do mapa). Os mobs ficam **0,15 s a menos parados** ao aparecer (de 1,5 s até 0,5 s) e esperam **0,04 s a menos antes de cada ataque** (de 0,3 s até 0,05 s).
- **Os mobs pulam do mar** (versão 1.0.11, pedido do dono: "os inimigos não entram mais numa nuvem de fumaça, eles pulam da água e entram na ilha com um movimento de parábola"): cada mob da onda **sai da água pulando**, da **beira mais perto** de onde vai cair (decisão do dono: 3 m para fora da praia, na linha do meio da ilha até o lugar dele em volta do jogador), com um **espirro d'água**, e cai na ilha num **arco** (parábola de 0,7 a 1,5 s, mais alta quanto mais longe). Um sai 0,12 s depois do outro. Enquanto voa, ninguém acerta nele; ao cair, fica o tempo de sempre parado olhando para o jogador. Código: `chamarMob` com `doMar`, `estadoPulandoDoMar` e `comecarSaltoGuiado` (`js/mobs.js`), `acharPontoNoMar` (`js/mapaDaArena.js`), espirro em `criarEspirrosDeAgua` (`js/efeitosDeParticulas.js`).
- **Não tem fim:** a partida acaba desmaiando (3 estrelinhas) ou desistindo; volta à tela de início e recomeça da ilha 1.
- **Desde a versão 1.0.49** sobem duas ilhas para escolher (9.0.49). Antes, só existiam **2 modelos de ilha** (cada um com sua disposição de pedras e coqueiros), que trocam de papel: a de agora e a próxima. A passagem é uma só, girada para a direção da ilha nova.
- Onde se anda (`js/terreno.js`): só a ilha atual; com a passagem pronta, as duas ilhas e a passagem; ao chegar, só a ilha nova. A beira de cada forma segura todo mundo (ninguém cai na água).
- Código: `js/mapaDaArena.js` (`fazerProximaIlhaSubir`, fases 'parada', 'subindo', 'ligadas', 'afundando'), `js/ilhas.js` (modelos), `js/aguaDaIlha.js` (mar), estado das ondas e ilhas em `js/telaDeMissao.js`.

### 8.4 Pontuação e recorde (versão 1.0.7, pedido do dono)
- **Removido na versão 1.0.35 (pedido do dono):** no lugar entraram as pérolas e as melhorias (9.0.33). O texto abaixo é histórico.
- Pedido: "Faça um sistema de score e record". Decisão do dono: **mobs + combo**.
- **100 pontos por mob** derrotado ou **capturado pelo tapa** (cada mob vale uma vez; se o bicho capturado se solta e vira inimigo de novo, vale de novo).
- **Combo:** cada acerto num mob (golpe, tatu jogado, tapa que captura) soma 1 aos **acertos seguidos**. O **multiplicador** é x1 e sobe **+1 a cada 3 acertos seguidos** (x2 com 3, x3 com 6...), até **x9**. Os pontos do mob são 100 × o multiplicador. **Levou um golpe, o combo zera** (volta a x1).
- **Recorde:** no fim da partida (desmaio ou desistência), se a pontuação passou o recorde, ele é gravado no save e a tela de início mostra **"Novo recorde! N"**.
- Código: `contarAcerto`, `ganharPontosDoMob`, `zerarCombo` e `mostrarPontuacao` em `js/telaDeMissao.js`; `lerRecorde` e `registrarPontuacao` em `js/save.js`.
- **Versão 0.20.65 (decisão do dono): só Arcade e Labirinto.** Com o Cerrado e a Caatinga fora do jogo (ver 13), saíram também as **missões de caçada, coleta e chefe** (pastas de estrelas), a **Exploração** e o **editor de mapa** (e o "Testar" dele). O Quadro mostra as fases do Arcade (**Capelobo** e **Mula-sem-cabeça**, ver 8.2) e o **Labirinto** (8.3). **Desde a versão 0.20.67 (decisão do dono) o Labirinto saiu: o Quadro mostra só o Arcade.** O texto abaixo sobre pastas, estrelas e exploração ficou como registro.
- **Dificuldades:** de 1 a 5 estrelas. Cada dificuldade tem uma lista de missões.
- **Desbloqueio:** completar **mais da metade** das missões de uma dificuldade libera a próxima.
- **Tipos de missão:**
  - **Coleta:** encontrar itens específicos.
  - **Caçada:** matar mobs pequenos.
  - **Chefe:** matar um chefe específico.
- **Itens:** não se leva item para a missão. As comidas comidas com o Cozinheiro antes de partir valem a missão inteira (ver 10.2). Escolher a missão começa a missão direto.
- **O chefe só aparece na missão de chefe** (versão 0.20.2, decisão do dono): nas missões de caçada e coleta ele fica escondido e parado (nem a mira trava nele). Cada mapa tem o chefe do bioma e o **gigante do mob** (versão 0.20.6), a missão de chefe mostra só o dela (`idDoChefe`); a exploração mostra os dois (versão 0.20.10: o gigante fica no ponto de mob mais longe do chefe do bioma e do início). Mobs e pontos de coleta aparecem sempre. No **Testar** do editor o chefe aparece.
- Pode haver **mais de um chefe** no mapa, mas a missão só termina quando o objetivo for cumprido.
- **Fim da missão:** ao cumprir o objetivo, aparece uma **contagem regressiva de 15 segundos** na tela ("Voltando ao HUB em 15", embaixo do aviso de vitória) e o jogador volta ao HUB sozinho, trazido pela harpia até o **Poleiro da harpia**, **guardando a coleta**. Junto aparece um botão grande **Voltar ao HUB** embaixo da tela, no meio, para voltar na hora sem esperar. Durante a contagem ele ainda pode coletar itens e **não leva mais dano** [PROPOSTA].
- **Modo Arcade** (versão 0.20.58, decisão do dono): agora o **Quadro de missões mostra só a lista do Arcade**; os botões **Missões** e **Exploração** ficaram **escondidos** (o código continua no jogo, para voltar se o dono quiser). Detalhes em **8.2**.
- **Quadro (até a versão 0.20.57) de missões** (no Poleiro da harpia): **separado em pastas** (versão 0.20.2, decisão do dono; antes era um cartão por missão sem pastas). Mostra a pasta **Missões**, a pasta **Exploração** (ver abaixo) e, embaixo, **Sair**. Dentro de **Missões** (versão 0.20.40, decisão do dono: antes ficavam soltas no Quadro) fica **uma pasta por dificuldade**, com o nome **"Missões ★★"** (só a palavra e as estrelas, sem ícone nem progresso; versão 0.20.3, decisão do dono), e **Voltar**; o Voltar de dentro de uma pasta de estrelas volta para **Missões**. A pasta **Tutoriais** saiu na versão 0.20.40 (ver 8.1). O botão **Editor de mapa** saiu do Quadro na versão 0.20.35 (decisão do dono): o editor ficou escondido, ver 13.
  - Pasta trancada **não aparece** até ser liberada (versão 0.20.3, decisão do dono; antes aparecia apagada com 🔒). Dificuldades sem missões (★4 e ★5) também não aparecem.
  - Tocar numa pasta mostra **um cartão por missão** dela e o botão **Voltar** (volta para as pastas). A lista só rola para baixo: nome comprido quebra a linha em vez de empurrar o cartão para o lado (versão 0.20.38).
- **Missões de exploração** (versão 0.20.9, decisão do dono): ficam na **pasta própria "Exploração"**, sempre aberta, com uma missão por mapa (**Explorar o Cerrado** e **Explorar a Caatinga**). O jogador fica **livre para explorar**: **sem objetivo**, sem contador e sem a contagem do fim; volta ao HUB pelo botão **Voltar ao HUB**, levando o que coletou. Os **mobs** estão no mapa e **os dois chefes do mapa aparecem** (versão 0.20.10, decisão do dono): o chefe do bioma e o gigante do mob, prontos para lutar (aparecem no minimapa e a mira trava neles); vencê-los não encerra a exploração. Para não ficarem juntos, o **gigante fica no ponto de mob mais longe** do chefe do bioma e do início. A comida do Cozinheiro vale nela. **Não conta** para liberar as pastas de estrelas e nunca fica marcada como completa. Os tutoriais da missão aparecem normalmente. Código: `EXPLORACOES` em `js/missoes.js`.
  - O cartão tem um **ícone quadrado no canto esquerdo** com a miniatura 3D do alvo (o Capelobo), o nome da missão e o lugar ("★ Cerrado"). Missão já completa ganha **✓** e borda verde (dá para repetir).
  - Tocar no cartão parte na hora.
- **Missões atuais** (versão 0.20.2, decisão do dono):

| Pasta | Missão | Tipo | Mapa | Objetivo |
|---|---|---|---|---|
| ★ Cerrado | Caçar seriemas | Caçada | Cerrado | matar 3 seriemas (sem chefe) |
| ★ Cerrado | Colher ervas de agilidade | Coleta | Cerrado | pegar 3 ervas (sem chefe) |
| ★ Cerrado | Coletar sucata no Cerrado | Coleta | Cerrado | pegar 3 sucatas (versão 0.20.37, decisão do dono: uma de sucata em cada mapa) |
| ★★ Cerrado e Caatinga | Derrotar o Capelobo | Chefe | Cerrado | derrotar o Capelobo |
| ★★ Cerrado e Caatinga | Caçar cachorros-do-mato | Caçada | Caatinga | matar 3 cachorros-do-mato (sem chefe) |
| ★★ Cerrado e Caatinga | Colher pimentas-de-cheiro | Coleta | Caatinga | pegar 3 pimentas-de-cheiro (sem chefe) |
| ★★ Cerrado e Caatinga | Coletar sucata na Caatinga | Coleta | Caatinga | pegar 3 sucatas (versão 0.20.37; com ela a ★★ tem 6 missões e precisa de 4 para liberar a ★★★) |
| ★★ Cerrado e Caatinga | Derrotar a Seriema gigante | Chefe | Cerrado | derrotar a Seriema gigante (versão 0.20.6) |
| ★★ Cerrado e Caatinga | Derrotar o Cachorro-do-mato gigante | Chefe | Caatinga | derrotar o Cachorro-do-mato gigante (versão 0.20.6) |
| ★★★ Caatinga | Derrotar a Mula-sem-cabeça | Chefe | Caatinga | derrotar a Mula-sem-cabeça |
| ★★★★ e ★★★★★ | — | — | [A DEFINIR] | ainda sem missões |

- **Desbloqueio:** a ★★ libera com as **2 missões da ★** (mais da metade de 2). A ★★★ libera com **3 das 5 da ★★** (versão 0.20.6: antes eram 2 de 3; quem tinha só 2 precisa de mais uma). As missões guardam os mesmos códigos de antes: quem já tinha derrotado o Capelobo ou a Mula continua com elas completas, mas precisa fazer as missões da ★ para abrir a pasta ★★.
- O ícone do cartão é a miniatura 3D do alvo: o chefe, o mob (cachorro-do-mato) ou o item (pimenta).

- O **Treino vertical** saiu do jogo (versão 0.20.2, decisão do dono).
- **HUD:** o objetivo aparece à esquerda, embaixo da barra de vida ("Seriemas 1/3"), e fica verde com ✓ ao cumprir. Ao cumprir aparece **"MISSÃO CUMPRIDA!"** (na missão de chefe, o "CAPELOBO DERROTADO!") e começa a contagem.
- A missão é **gravada como completa no momento em que o objetivo é cumprido** (durante a contagem o jogador não leva dano, então não pode mais perder).
- As missões ficam em `js/missoes.js`.

### 8.2 Modo Arcade (versão 0.20.58, decisão do dono)
- **Arena nova (versão 1.0.6, pedido do dono: "Remova sistema de construção e arena antiga, faça uma nova circular"; decisão: "Redonda com 4 pedras"):** o sistema de mapas em grade (quadradinhos com altura, andares, relevo natural e decoração, minimapa) saiu inteiro. A arena agora é feita direto em formas: um **chão redondo e plano de 14 m de raio** (terra rachada), uma **beirada de rocha** descendo até a água e o **mar em volta** (`js/aguaDaIlha.js`). Ficaram **4 pedras altas** nas diagonais (a uns 5,6 m do meio), onde o tatu **quica**; ninguém passa por dentro delas e quem anda em volta desvia. A colisão é só "dentro do círculo e fora das pedras" (`js/terreno.js`). Código: `js/mapaDaArena.js`.
- **Versão 1.0.3 (decisão do dono: "Só o Capelobo"):** o jogo tem **uma fase só, a do Capelobo**, que começa na tela de início (3). A fase da Mula-sem-cabeça, o Quadro de missões e o desbloqueio de fases saíram. A primeira onda vem **3 s depois do toque** na tela de início. Vencer ou desmaiar volta à tela de início. O que está abaixo sobre Quadro, harpia, HUB e Mula ficou só como histórico.
- **Obstáculos na arena (versão 0.20.68, decisão do dono: para o tatu ricochetear):** **4 blocos de rocha de 2 × 2 m e 2 m de altura**, nas diagonais, a uns 4 a 5 m do meio, fora do caminho do início (sul) até os chefes (norte). São paredão (ninguém passa andando; dá para escalar): o tatu e a Mula rolando **quicam** neles, as bolhas estouram. `js/mapaDaArena.js` (`ehObstaculo`).
- **Versão 0.20.65 (decisão do dono):** as fases da **Seriema gigante** e do **Cachorro-do-mato gigante** saíram (os chefes gigantes saíram do jogo). Ficaram **2 fases: 1. Capelobo, 2. Mula-sem-cabeça**, as duas na **mesma arena**, agora com o **visual neutro de pedra e terra** (13). Os dois chefes moram na arena (ao norte); só o da fase aparece. As ondas **misturam todos os mobs**: seriema, gavião, sapo saltador, sapo de bolhas e tatu (2 de cada guardados na arena). O cartão mostra "3 ondas e o chefe" no lugar do bioma. O chefe derrotado solta **carne crua** (as partes de chefe saíram, ver 10).
- **Lista no Quadro:** uma fase por chefe, um cartão por fase (miniatura 3D do chefe, nome e bioma), da mais fácil para a mais difícil, e **Sair** embaixo:

| Ordem | Fase | Mapa |
|---|---|---|
| 1 | Seriema gigante | Cerrado |
| 2 | Cachorro-do-mato gigante | Caatinga |
| 3 | Capelobo | Cerrado |
| 4 | Mula-sem-cabeça | Caatinga |

- **Desbloqueio:** a primeira está sempre aberta; **vencer uma fase libera a próxima**. As fases ainda trancadas **aparecem na lista mais escuras**, com "🔒 Vença a fase anterior", e o toque nelas não faz nada. Fase vencida ganha um **✓ verde grande no lado direito do cartão** (versão 0.20.61; antes era um ✓ pequeno antes do nome) e dá para repetir. A lista do quadro é mais larga, para o nome caber ao lado do ✓.
- **Arena redonda** (versão 0.20.60, decisão do dono; antes era o covil do chefe no mapa grande): um **mapa próprio**, plano e redondo, com **14 m de raio** (versão 0.20.64, decisão do dono; era 20 m) e **sem paredes**: o chão acaba direto na **água funda** em volta (versão 0.20.61, decisão do dono; na 0.20.60 tinha um paredão de rocha de 7 m). Uma arena por bioma, com o chão, o céu e os mobs do bioma do chefe: **Arena do Cerrado** (Seriema gigante e Capelobo) e **Arena da Caatinga** (Cachorro gigante e Mula). Sem árvores nem pontos de coleta no meio. A harpia deixa o jogador **no meio**, olhando para o norte. Os mobs ficam guardados (escondidos) até as ondas; o chefe fica escondido até as ondas acabarem e aparece no lugar dele na arena (o do bioma ao norte, o gigante a leste, a uns 13 m do meio). Código: `js/mapaDaArena.js` (desenho gerado no código, não aparece no editor de mapa).
- **Ondas:** **3 ondas** de mobs do bioma do chefe, com **3, 4 e 5 mobs** (tipos alternados: no Cerrado seriema e gavião; na Caatinga só cachorro-do-mato — ema, teiú e urubu saíram na versão 0.20.64). Cada onda **aparece em volta do jogador numa nuvem de fumaça** (a uns 9 m, em lugares de onde dá para chegar andando até ele). Versão 0.20.59 (decisão do dono: nasciam e atacavam rápido demais): cada mob fica **1,5 s parado** olhando para o jogador antes de ir atrás dele; perto dele, **espera 1 s antes de cada ataque**; a ave só dá o primeiro rasante 2,5 s depois e o cachorro só faz a corrida de longe 3 s depois. A primeira onda vem **3 s** depois da chegada (contador "Onda 1 em 3").
- **Intervalo com contador** (versão 0.20.60, decisão do dono; era 5 s sem contador; **5 s desde a 0.20.63**, era 10 s quando havia carne para pegar nos corpos): matar o último mob da onda mostra "ONDA VENCIDA!" e um contador embaixo dele ("Onda 2 em 10"; depois da 3ª onda, "Chefe em 10"). Quando zera, vem a próxima onda (aviso "ONDA 2", "ONDA 3") ou o chefe. Botão **Próxima onda ▶** (versão 0.20.61, decisão do dono): aparece embaixo, no meio, enquanto o contador corre; tocar nele chama a próxima onda (ou o chefe) na hora.
- **Corpos das ondas** (só de 0.20.60 a 0.20.62; desde a 0.20.63 o mob some na hora numa fumaça e a carne vai direto para a coleta, ver 9.0; decisão do dono; na 0.20.59 sumiam na hora sem deixar nada): o mob morto **fica caído com a carne**, mas o corpo fica **trancado durante a onda** (bater nele não solta nada). Quando a onda acaba, os corpos **abrem** e o jogador pode pegar a carne **só durante o contador**. Quando o contador zera, os corpos que sobraram **somem numa fumaça**, com ou sem itens.
- **Chefe:** depois da 3ª onda aparece o aviso **"CHEFE: <NOME>!"** e o chefe surge no covil dele, numa fumaça grande. Derrotá-lo cumpre a fase ("<CHEFE> DERROTADO!", contagem de 15 s do fim igual às missões) e libera a próxima.
- **Objetivo no HUD:** "Onda 1/3: 0/3" (mortos/total da onda) e depois "Chefe: <nome>".
- **Recompensas:** a carne dos mobs das ondas (só no intervalo, ver acima) e as partes do chefe (batendo no corpo); a comida do Cozinheiro vale na fase inteira. **Desmaiar** volta ao HUB **perdendo o que pegou** e a fase não conta.
- **Tutoriais:** "Missões mais difíceis" e "Explorar" não aparecem mais (pediam botões que ficaram escondidos).
- Código: `ARCADES` e `estaLiberadoNoArcade` em `js/missoes.js`; arena em `js/mapaDaArena.js`; contas das ondas em `js/arcade.js`; estado das ondas em `js/telaDeMissao.js`; lista no Quadro em `js/menuDoNpc.js`.

### 8.3 Labirinto (versão 0.20.64, decisão do dono) — SAIU na versão 0.20.67
- **Removido na versão 0.20.67 (decisão do dono):** o cartão, os andares gerados (`js/labirinto.js`), a escada e o recorde saíram. O campo `recordeDoLabirinto` de saves antigos fica sem uso. O texto abaixo ficou como registro.
- **Pedido do dono:** "um labirinto pequeno gerado proceduralmente com corredores largos e uma escada que desce pro nível abaixo". *Procedural* = gerado na hora pelo jogo, por sorteio: cada andar sai diferente.
- **Onde fica:** um cartão **"Labirinto"** no Quadro de missões, **embaixo das fases do Arcade**, sempre liberado. Em vez do bioma, o cartão mostra o **recorde** ("Recorde: andar 4"; sem recorde, "Desça o mais fundo que puder").
- **Cada andar:** um labirinto de **5 × 5 salas** (cresce 1 a cada 3 andares, até 7 × 7) com **corredores de 4 m** e **paredes de pedra de 3 m**, que **não dá para escalar** e o pulo não passa por cima. Algumas paredes a mais caem, para ter voltas (dá para fugir por outro lado). Em volta, a água do mapa.
- **Início e escada:** o personagem começa num **canto de baixo**, olhando para o norte; a **escada** fica na sala **mais longe pelo caminho**. Ela é um buraco com moldura de pedra e degraus que escurecem até o fundo. Pisando nela (no chão, sem estar escalando), a tela escurece com **"ANDAR N"** e o andar de baixo é montado; o personagem chega no começo dele com **a mesma vida, coleta e comida**. Não precisa matar os mobs para descer.
- **Mobs:** **2 + o número do andar** (andar 1: 3; até 10), espalhados longe do início. Desde a versão 0.20.65 **cada mob é sorteado entre todos os tipos** (seriema, gavião, sapo saltador, sapo de bolhas e tatu) e todo andar tem o **visual neutro de pedra e terra** (até a 0.20.64: andares ímpares no Cerrado com seriemas, pares na Caatinga com cachorros-do-mato). Sem chefes.
- **Coleta:** a carne dos mobs vai direto para a coleta. Os **pontos de coleta** dos becos sem saída saíram na versão 0.20.65.
- **Sem fim:** dura até o jogador **desmaiar** (volta ao tanque **perdendo a coleta**) ou **voltar ao HUB pelo menu** (guarda a coleta). Nunca fica "completo".
- **Recorde:** o andar mais fundo alcançado fica no save (`recordeDoLabirinto`; campo novo e opcional, sem mudar a versão do save). Bater o recorde a partir do andar 3 mostra "ANDAR N — RECORDE!".
- **HUD:** objetivo "Andar 2 (recorde 4)"; no minimapa a escada é um **quadradinho escuro de borda clara**.
- Código: `js/labirinto.js` (gerador e escada), `LABIRINTO` em `js/missoes.js`, troca de andar em `js/telaDeMissao.js`, recorde em `js/save.js`, bloqueio da escalada (`semEscalada`) em `js/terreno.js`.

### 8.1 Missões tutoriais
- De 0.19.7 a 0.20.24 não havia missões tutoriais, só os **avisos (pop-ups) da 5.4**, que continuam ensinando os controles.
- **Pasta "Tutoriais"** e a missão **Combos dos facões** (versões 0.20.25 a 0.20.39) **saíram na versão 0.20.40** (decisão do dono), junto com o **mapa do Treino** onde ela acontecia. Os combos continuam explicados no tutorial "Atacar" (Configurações → Tutoriais).

- **Voltar ao HUB no meio da missão:** o botão **Voltar ao HUB** da barrinha do menu abre a pergunta (ver 6), e **Voltar ao HUB** sai guardando a coleta (de 0.20.16 a 0.20.34 eram 5 deslizes para baixo; antes disso um botão no canto da tela). No teste de mapa do editor, o botão da pergunta diz **Voltar ao editor**.

## 9. Combate
### 9.2.17 Um ataque para cada bicho, parte 3: Navio (versão 1.2.17, pedido do dono; vale mais que as seções abaixo onde discordar)

| Bicho | Ataque | Na mão: giro | Na mão: mergulho |
|---|---|---|---|
| Escafandro vazio | Bolha enorme e lenta, que segue o jogador e estoura em cruz depois de ~3 s | 4 bolhas que estouram em outras | 12 bolhas saltam |
| Barril trancado | Bala de canhão que rola ~4 s e quica nas bordas do chão, nas pedras e nos barris; dá para pular | 12 balas em volta | 12 |
| Capa amarela | Nuvem que anda reto na direção do jogador, chovendo; o círculo vermelho mostra onde. **Pular não adianta** | chuva em volta, 3,4 m | 4 m |

- Com isto, os 15 bichos têm um ataque só deles. Só o Peixe de pé (jato) e o Polvinho orelhudo (tinta) usam os de antes; só a tinta do Polvinho cega.
- Código: `js/projeteis.js` (`persegue`, `quica`, `rolaParaAFrente`), `js/tirosDosMobs.js`, `js/golpesDosMobs.js` (chuva).

### 9.2.16 Um ataque para cada bicho, parte 2: Gelo e Abismo (versão 1.2.16, pedido do dono; vale mais que as seções abaixo onde discordar)

| Ilha | Bicho | Ataque | Na mão: giro | Na mão: mergulho |
|---|---|---|---|---|
| Gelo | Três-pontas | Cata-vento: três braços de lascas de gelo que giram | três braços giram | 14 lascas saltam |
| Gelo | Sete-olhos | 7 olhos aparecem parados em volta dele e partem um a um | roda de 12 olhos | 10 olhos saltam |
| Gelo | Pelicano | Bola de gelo até onde o jogador estava; estoura em 6 lascas | 4 bolas que estouram | 14 lascas saltam |
| Abismo | Enguia barbuda | Choque: anel elétrico pelo chão; dá para pular | anel de 3,8 m | anel de 4,4 m |
| Abismo | Pedra que anda | Muro de pedras com um buraco, depois das marcas vermelhas; dá para pular | 12 pedras em volta | 12, mais longe |
| Abismo | Polvinho orelhudo | Espiral de tinta que cega (o de antes) | espiral | poça |

- **Sete-olhos:** quando um olho acerta, os outros estouram (um acerto por ataque).
- O buraco do muro nunca está bem na frente do bicho.
- Código: `js/tirosDosMobs.js` (cata-vento, olhos e bola de gelo), `js/projeteis.js` (`parado`, `lote` e `lascas`), `js/golpesDosMobs.js` (choque e muro).

### 9.2.15 Um ataque para cada bicho, parte 1: Tropical e Vulcânica (versão 1.2.15, pedido do dono; vale mais que as seções abaixo onde discordar)

| Ilha | Bicho | Ataque | Na mão: giro | Na mão: mergulho |
|---|---|---|---|---|
| Tropical | Peixe de pé | Jato que varre a frente (o de antes) | o jato dá a volta | splash |
| Tropical | Pepino-mil-dedos | Leque de 5 bolhas; o seguinte, de 4, passa nos vãos | duas rodas de bolhas | bolhas que saltam |
| Tropical | Sem-cara | Duas lâminas de vento em círculo: cruzam onde o jogador estava e voltam | 6 em redemoinho | 8 |
| Vulcânica | Poço aceso | 3 bolas de fogo para o alto; círculos vermelhos mostram onde caem | 6 em volta | 8 |
| Vulcânica | Pinça-de-antena | Rachadura de fogo reta pelo chão, depois de uma linha vermelha; dá para pular | 10 em volta | 10, mais longas |
| Vulcânica | Lua-que-vê | Raio do olho, depois de uma linha vermelha; 2 seguidos | 4 giram com o macaquinho | 8 |

- Aviso com brilho branco, dano, 2 vagas para atacar e frequência: iguais aos de antes. Nas ilhas 2 e 3 saem mais por ataque; com o chefe, menos.
- Um acerto por golpe. Pedras param tudo, menos as bolas de fogo, que vêm do alto. Bicho jogado no chefe e fim da onda apagam os golpes no ar.
- Gelo e Abismo ganharam os deles na 1.2.16, e o Navio, na 1.2.17.
- Código: `js/golpesDosMobs.js` (morteiro, rachadura e raio, do bicho e da mão), `js/tirosDosMobs.js` (leque e lâminas), `js/golpeEspalhado.js` (na mão), `js/catalogo.js`.

### 9.2.14 O tentáculo das cenas de chegada (versão 1.2.14)

- O tentáculo que rapta a macaquinha (cenas 1, 3 e 4), o do final e o que passa com ela pelo mar do hub agora são **o mesmo da luta com o Kraken**: a mesma malha, pintura e contorno, com as ventosas viradas para quem ele agarra.
- Os tempos, os lugares e a câmera das cenas não mudaram.
- Código: `js/tentaculoDaCena.js`, no lugar de `js/corpoDeEnguia.js`. No fim da cena ele sai da placa de vídeo.

### 9.2.13 Golpes novos da Foca-leopardo e do Tamboril (versão 1.2.13, pedido do dono; vale mais que as seções abaixo onde discordar)

- A segunda metade dos golpes desenhados pelo dono (`demonstracao/golpes.js`). **Trocam todos os antigos.** As regras são as da 9.2.12: 3 golpes de início, 2 a mais da 2ª fase em diante, aviso de 1 s, 2 s parado, 12 de dano do corpo e 6 dos outros.
- Encostado neles (até 2,7 m), quase sempre vem o golpe de perto.

| Foca-leopardo | Efeito | Saída |
|---|---|---|
| **Espiral que fecha** | desliza em volta do jogador, cada vez mais perto; o rastro vira espinho de gelo | ficar no meio (o anel branco do aviso) e bater quando ela parar |
| **Bumerangue de gelo** | duas lâminas vão abertas, se cruzam onde ele estava e voltam | dar uns passos para a frente, entre as duas |
| **Rabada** (de perto) | gira e varre em volta com o rabo | sair do círculo ou pular |
| **Mergulho** (fase 2) | some no gelo, uma rachadura o persegue por 1,75 s e ela salta por baixo; embaixo do gelo ninguém a acerta | correr até a rachadura parar e sair do círculo |
| **Nevasca de olhos** (fase 2) | 9 fileiras de neve com um corredor que serpenteia | seguir o corredor vazio, ou pular |

| Tamboril | Efeito | Saída |
|---|---|---|
| **Farol** | tudo escurece e a banana varre a ilha 2 vezes; meio segundo depois, dentes saem do chão por onde a luz passou. A luz não machuca | pular a fileira de dentes |
| **Bananas falsas** | joga 5 bananas; 4 abrem um olho e explodem. **A que não balança é de verdade: cura 6 de vida** (uma vez por golpe). A que cai no jogador é sempre falsa | ir até a verdadeira |
| **Bocada** (de perto) | engole o jogador por meio segundo e cospe longe | sair da frente quando a boca fechar |
| **Redemoinho** (fase 2) | puxa para a boca (1,7 m/s) e 4 braços de tiros vêm de fora; encostar na boca é uma mordida | correr contra o puxão, entre os braços |
| **Mandíbula** (fase 2) | dentes gigantes fecham a ilha pelos dois lados, 2 vezes; falta um dente | a faixa sem linha vermelha |

- **Um bicho jogado** estoura também os tiros do Redemoinho e as bananas falsas.
- O Tamboril não bate mais nas plantas: quem acende os cogumelos e corais é só o jogador.
- Código: `js/golpesDaFoca.js` e `js/golpesDoTamboril.js`.
- **Apagado:** os golpes finais antigos dos dois (Floco de neve, Nevasca antiga, Espirais cruzadas, Carrossel de luzes) e os tiros caco de gelo e bolinha de luz. `js/desenhosDosChefes.js` e `js/golpesDaFaseFinal.js` são agora só do Crocodilo-marinho.

### 9.2.12 Golpes novos da Tamarutaca e da Moreia (versão 1.2.12, pedido do dono; vale mais que as seções abaixo onde discordar)

- São os golpes que o dono desenhou (`demonstracao/golpes.js` do pacote abissal). **Trocam os antigos**; da Tamarutaca ficam a Investida e o Um-dois. Os da Foca-leopardo e do Tamboril: 9.2.13.
- **3 golpes de início e 2 a mais da 2ª fase em diante.** O primeiro ataque de cada fase nova é um dos 2 novos, e na 3ª fase eles saem duas vezes mais.
- Aviso de 1 s antes de cada golpe novo e 2 s parado depois. Os de perto e o corpo da Moreia tiram 12; os outros, 6 por acerto. Golpe do jogador não interrompe.

| Tamarutaca | Efeito | Saída |
|---|---|---|
| **Investida** | como antes; depois, atordoada | sair da linha |
| **Um-dois** (até 3 m, sempre) | como antes; agora cada soco empurra um cone de vapor (só enfeite) | sair da frente |
| **Soco de ar** | dois socos de ar miram no jogador; depois, um muro de ondas com um buraco | sair da linha e correr para o buraco |
| **Bolhas paradas** | 12 bolhas param no ar, tremem e disparam para onde ele está | correr para o lado quando tremerem |
| **Auréola** (fase 2) | 8 raios saem do leque e balançam por 3,8 s | andar junto com o vão |
| **Ondas que se cruzam** (fase 2) | duas ondas no chão, uma de cada luva, e outra do meio | pular as três |

| Moreia | Efeito | Saída |
|---|---|---|
| **Agulha e linha** | some e dá 4 saltos de buraco em buraco; o corpo inteiro machuca | sair de cima das linhas: a vermelha é o salto de agora, a rosa o próximo |
| **Flor** | 3 flores de brasas que abrem girando | passar entre as pétalas |
| **Chicotada** (perto do buraco) | o rabo varre em volta e joga longe | pular ou sair do círculo |
| **Três bocas** (fase 2) | ela e as duas menores atiram em leque, uma de cada vez | passar entre as brasas |
| **A cor que sobe** (fase 2) | a cor cobre a ilha inteira | subir numa das 3 pedras, que são os únicos blocos secos |

- **Tiros:** continuam o cone de vapor e a brasa de sempre; as bolhas são as do Baiacu-ancião.
- **Um bicho jogado** estoura também as bolhas paradas.
- Código: `js/moldeDosGolpes.js` (o que é comum, tirado dos minichefes), `js/golpesDaTamarutaca.js`, `js/golpesDaMoreia.js`; desenho em `js/efeitosDosMinichefes.js`.

### 9.2.11 Martelo-âncora antes do Kraken (versão 1.2.11, pedido do dono; vale mais que as seções abaixo onde discordar)

- Em **15%** das partidas do Navio, o **Martelo-âncora** luta no convés inteiro **antes do Kraken**, com metade da vida dele (440). A apresentação diz "RARO!".
- **Vencido:** ganha o prêmio **cura** [PROPOSTA], os bichos soltos somem (o da mão fica) e, 2,6 s depois, o Kraken sobe no mesmo convés, com a vida cheia. A ilha só conta como vencida com o Kraken.
- Entrou no catálogo.
- **Testes:** `?ilhas=martelo` (sai sempre), `?ilhas=navio` (nunca). Na sala de testes, "Ilha do chefe" o leva ao convés.

### 9.2.10 Minichefes (versão 1.2.10, etapa 5 dos bichos abissais, pedido do dono; vale mais que as seções abaixo onde discordar)

- **Cinco minichefes, um por ilha:** Baiacu-ancião (Tropical), Caranguejo-chaminé (Vulcânica), Morsa-cega (Gelo), Lula-sombrinha (Abismo) e Martelo-âncora (Navio).
- **Encontro raro**, como o Crocodilo-marinho: em **15%** das partidas, no lugar da **2ª ou da 3ª onda**, nunca na 1ª. Na Tropical, metade das vezes é o Crocodilo e metade o Baiacu. Luta numa ilha inteira do bioma, sem armadilhas (na Vulcânica, sem os buracos da Moreia).
- **Martelo-âncora:** antes do Kraken (mudou na 1.2.11: 9.2.11).
- **Uma fase só** (a barra não tem divisões) e **metade da vida do chefe da ilha** [PROPOSTA].
- **3 golpes cada:** 2 de longe, que se alternam, e 1 de perto, que **joga longe** e só sai com o jogador a menos de 2,7 m. O de perto tira 12; os outros, 6 por acerto. Aviso de 1 s antes de todos e 2 s parado depois. Golpe do jogador não interrompe.

| Minichefe | De longe | De longe | De perto |
|---|---|---|---|
| Baiacu-ancião | **Quique:** 3 pulos; cada queda solta um anel de espinhos com um vão | **Bolhas em cruz:** 5 bolhas que estouram em 4 tiros | **Inflada:** círculo em volta |
| Caranguejo-chaminé | **Xadrez:** metade dos blocos pega fogo, depois a outra | **Colunas de cor:** caem do céu atrás do jogador | **Portinhola:** cone de fogo |
| Morsa-cega | **Muros:** 3 muros de gelo com um buraco que escorrega | **Cerca de gelo:** pontas fecham um círculo; no fim, o meio salta | **Presas no chão:** cone de gelo |
| Lula-sombrinha | **Vai e volta:** 5 braços de tiros que abrem e voltam | **Olhos no escuro:** 4 olhos com mira; tudo escurece | **Capa fechada:** círculo em volta |
| Martelo-âncora | **Corrente:** a âncora varre perto e longe | **Barris:** rolam para um lado e para o outro | **Cabeçada:** faixa na frente |

- Diferente da demonstração do dono: os 4 olhos nascem mais perto do jogador, e os braços da Lula balançam mais largo, para caber na tela em pé.
- **Código:** `js/minichefes.js` (fichas, ronda e escolha), `js/golpesDosMinichefes.js` (os 15 golpes), `js/efeitosDosMinichefes.js` e `js/lapisDeEfeitos.js` (as peças que os golpes desenham; também o Kraken). O sorteio é `RAROS_DA_ILHA`, em `js/mapaDaArena.js`.
- **Testes:** `?ilhas=baiacu`, `fornalha`, `morsa`, `sombrinha` ou `lama` (sai sempre na ilha dele); os 5 na sala de testes; `?visualizar=baiacu` e os outros nomes.
- **Para depois, quando o dono pedir:** golpes novos dos 4 chefes de ilha.

### 9.2.9 Cenários das ilhas (versão 1.2.9, etapa 4 dos bichos abissais, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Só cores e enfeites.** As ilhas continuam sorteadas em blocos, com os mesmos caminhos e armadilhas.
- **Cores** (`js/biomas.js`): as do pacote do dono, num tom de fotografia velha. A casa, o vendedor e a trilha da macaquinha usam as da Tropical; a ilha da macaquinha continua cor-de-rosa.
- **Beira reta** no chão todo, só com os cantos arredondados, e um traço escuro em volta da ilha e do tapete.
- **Horizonte desenhado** (`js/fundoDaIlha.js`): torres na Tropical, vulcão na Vulcânica, montanhas no Gelo, templo no Abismo, lua e navios no Navio. Sobe quando se sai do hub. O vulcão 3D saiu.
- **Peças** (`js/cenarioDaIlha.js`): na beira de trás e no mar, nunca a menos de 3 m do caminho das pontes nem ao sul do meio da ilha. As da ilha têm colisão, param tiros e não quebram. Se uma fecharia o caminho, ela sai.

| Ilha | Na ilha | No mar | O olho escondido |
|---|---|---|---|
| Tropical | ídolo, poste, túmulos, menir, velas | torres e casas tortas | no ídolo |
| Vulcânica | cristais, coluna, árvore, velas | torres, cristais, colunas | na coluna |
| Gelo | um bicho congelado, menir, pontas | o gigante congelado e pontas | nas pontas |
| Abismo | ruínas, costelas, velas | porta, torres, ruínas | dentro da porta |
| Navio | lanternas, caixões, sino, velas, caveira | espinhas com trapos e gaiolas, costelas | num caixão |

- **Gelo:** no máximo 2 blocos com bicho por ilha.
- **Navio:** as peças de cima do convés caem com o bloco delas e voltam no fim.
- **Abismo mais claro:** a penumbra é de 62% (`PENUMBRA_DO_ABISMO`), para as cores aparecerem. No Farol do Tamboril (era o Apagão) continua apagando tudo. Muda o "Abismo mais escuro" da 9.0.83.
- **Peso:** as peças iguais viram uma malha só; são pintadas uma por quadro, enquanto a ilha sobe, e a pintura do bioma anterior sai da placa de vídeo.
- Código: `js/cenariosAbissais.js` (os modelos do dono), `js/cenarioDaIlha.js`, `js/fundoDaIlha.js`, `js/navio.js`.

### 9.2.8 Kraken gigante (versão 1.2.8, etapa 3 dos bichos abissais, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Modelos do dono:** a cabeça (careca, sem boca) e o tentáculo de 18 m, separados. Golpes e fases no ROGUELITE.md 4.3.
- **Cabeça:** 13 m ao norte do meio do navio. Altura por fase: −6,6, −3,4 e 0,4 m.
- **Vida:** 880, a mesma no total, em 3 fases de 293. Tapa 3; bicho na mão, como nos outros chefes; bicho arremessado 24.
- **Um golpe em que os tentáculos ficam presos (Faixas, Abraço), um dos outros.** O Peteleco entra quando o jogador está perto dele. A 2ª fase abre com o Olhar, e a 3ª com Quebrar o navio.
- **Tentáculo preso:** 0,55 a 0,9 s no meio do golpe; os da última leva, os **2 s** em que o Kraken fica parado.
- **Tempos:** a cabeça se joga para trás 0,9 s antes de todo golpe; a faixa pisca 0,8 s antes da pancada; o barril leva 1 s; o risco do olhar explode 1,1 s depois.
- **Convés:** cada bloco de 2 m cai e volta sozinho. Quem está num bloco que cai leva o golpe e voa para o pedaço mais perto. O que está em cima (mastro, barris, caixote) quebra com a pancada.
- **Câmera:** atrás do convés, quase parada; recua conforme a cabeça sobe (`enquadrarNavio`, em `js/camera.js`).
- **Cenas:** no final verdadeiro aparece a cabeça nova; o tentáculo que leva a macaquinha tem as cores novas.
- **Saíram:** as 5 fases, a cabeçada, o nanquim, a noite e os cotos.
- Código: `js/kraken.js` (a luta), `js/golpesDoKraken.js`, `js/tentaculosDoKraken.js`, `js/efeitosDoKraken.js` (o que os golpes desenham), `js/chefesIlustrados/krakenAbissal.js` (poses), `js/navio.js` (convés).

### 9.2.7 Cara nova dos quatro chefes (versão 1.2.7, etapa 2 dos bichos abissais, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Só o visual mudou.** Golpes, danos, vida, as 3 fases e os 2 segundos parado depois de cada ataque são os mesmos.
- **Transformação:** na passagem para a 2ª fase o corpo muda em meio segundo e fica assim até o fim.

| Chefe | O que aparece na 2ª fase |
|---|---|
| Tamarutaca | o leque do rabo abre, cheio de olhos |
| Moreia | duas filhas saem do mesmo buraco |
| Foca-leopardo | olhos descem pelo pescoço e o gelo cresce nas costas |
| Tamboril | levanta em quatro pernas e a banana da isca abre um olho |

- **O que se vê bate com o que machuca:** clava nos socos, boca nos tiros e mordidas, rabo na rabada. As filhas da Moreia são só desenho.
- **Buracos da Moreia:** agora são o chão que ela arrombou, com o fundo escuro, na ilha dela e na sala quadriculada.
- **Sala de testes:** "Começar a luta" com a Moreia numa ilha de onda dava erro (ela não tinha buraco); agora leva à ilha do chefe.
- Código: `js/chefesIlustrados/*Abissal.js`; medidas no MODELAGEM.md 6.2.

### 9.2.6 Quinze bichos novos, três por ilha (versão 1.2.6, etapa 1 dos bichos abissais, pedido do dono; vale mais que as seções abaixo onde discordar)
| Ilha | Solta o jato | Sopra bolhas | Voa e solta tinta |
|---|---|---|---|
| Tropical | Peixe de pé | Pepino-mil-dedos | Sem-cara |
| Vulcânica | Poço aceso | Pinça-de-antena | Lua-que-vê |
| Gelo | Três-pontas | Sete-olhos | Pelicano |
| Abismo | Enguia barbuda | Pedra que anda | Polvinho orelhudo |
| Navio (pulam do mar na luta do Kraken) | Escafandro vazio | Barril trancado | Capa amarela |

- Em cada ilha aparecem **só os três dela**, desde a primeira onda. Peixe, Cavalo-marinho e Polvo ficam no código, fora das ondas; as capturas antigas deles continuam no save e nos marcos.
- **Golpes, por enquanto:** os três de antes (jato, bolhas e tinta que cega), contra o jogador e na mão dele. Vida e dano iguais aos de antes.
- **Os que voam** ficam no ar pela pose, com uma sombra no chão, na altura em que o tapa pega. Tontos, na mão ou no combo no ar, descem. A tinta sai do corpo deles e desce até a altura dos outros tiros.
- **Memória:** só os bichos da ilha escolhida são montados, um tipo por quadro enquanto ela sobe. Ao trocar de ilha, os da anterior saem da placa de vídeo; o que está na mão do jogador fica.
- **Catálogo:** 15 páginas de bicho. **Sala de testes:** os bichos em grupos por ilha, e o botão do golpe é o do bicho escolhido.
- Código: `js/bichosDasIlhas.js` (quem é de qual ilha, nome, golpe e altura), `js/bichosAbissais/` (modelos do dono), `trocarTipos` em `js/mobs.js`.

### 9.2.4 Cratera e fumaça onde o terreno é destruído (versão 1.2.4, pedido do dono)
- **Cratera** (`js/crateras.js`): onde uma pedra, coqueiro, coluna, barril ou caixote quebra, o **bloco do chão** onde ele estava vira um buraco pintado, nas cores do tema, com terra revirada e rachaduras. Desde a versão 1.2.5 (pedido do dono) ela cobre só esse bloco e nada passa para os vizinhos; dois objetos do mesmo bloco dividem uma. É só desenho: ninguém tropeça nem cai. Fica até a ilha ser usada de novo. Sombras e avisos dos golpes aparecem por cima dela.
- **Fumaça** (`js/fumacaSubindo.js`): uma coluna de tufos sobe da cratera por ~2,6 s e some em ~5 s; escura no vulcão e no Abismo. Quando o Kraken quebra o navio, três colunas sobem dali (sem cratera: o chão cai). No máximo 5 colunas juntas.

### 9.2.3 Tapas alternados, um-dois de perto e coqueiro novo (versão 1.2.3, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Tapa:** cada toque com a mão vazia usa a outra mão. Tocando rápido, um braço ainda volta enquanto o outro bate. Dano, alcance e tempo não mudam.
- **Tamarutaca:** com o macaquinho a até 3 m, o ataque dela é sempre o um-dois (pode repetir). Mais longe: investida, rajada ou chuva de socos, sem repetir o anterior.
- **Coqueiro** (`js/coqueiro.js`): contornado como os bichos; tronco de cor plana com um risco por anel, cocos lisos e o detalhe só nas folhas. Tamanho para bater, lugar e 3 golpes para quebrar não mudam.
- **Identidade visual** (pedido do dono): **cores planas e poucos detalhes, só em certos lugares**, para não ficar carregado. Os bichos continuam feios e bravos, mas o corpo é liso; o detalhe fica na cara, nas nadadeiras e nas ventosas. Saíram deles cracas, verrugas, caroços, baba, cordas, cicatrizes, escamas, manchas miúdas e os três olhinhos do polvo. Cores mais claras e a mesma luz e sombra do macaquinho e do cenário. Os chefes não mudaram.

### 9.2.2 Bichos grotescos, olhos em X e o polvo como saco (versão 1.2.2, pedidos do dono; vale mais que as seções abaixo onde discordar)

- **Peixe, Cavalo-marinho e Polvo** ficaram grotescos como os chefes, mas **sem dentes**: olhos de fenda de tamanhos diferentes, sobrancelhas
  pesadas, beiços grossos, baba, cracas, verrugas, manchas roxas e corpo torto. Continuam com o contorno preto. Sem arpões nem feridas
  abertas (só cicatrizes fechadas). Vida, golpes, alcance e colisão não mudaram.
- **Na mão do macaquinho**, um **X** aparece no lugar de cada olho.
- **O polvo é um saco grande:** o macaquinho o segura pelos tentáculos, juntos num feixe por cima do ombro, com a cabeça pendurada nas costas
  e o corpo um pouco inclinado. No golpe, o saco estica e a cabeça é a ponta. O alcance é o mesmo.
- Código: `js/caraGrotesca.js` (a cara e os olhos em X), a receita `CARA` em cada bicho e `carregaComoSaco` em `js/animacaoDoPersonagem.js`.

### 9.2.1 Golpes que ninguém corta (versão 1.2.1, pedido do dono; vale mais que as seções abaixo onde discordar)

- **Bichos:** do começo do brilho ao último tiro, apanhar tira vida mas não corta o ataque, não trava e não joga para cima (no combo no ar, o
  macaquinho sobe sozinho, como no chefe). Só quem é derrotado para. Fora do ataque, tudo como antes: trava 0,4 s e sobe no combo no ar.
- **Chefes:** se a vida da fase acaba no meio de um golpe, ele termina o golpe e só então vem a cena da fase nova. Enquanto isso, o dano já conta
  na fase seguinte. O golpe que acaba com a última vida continua derrotando na hora.
- Jogar um bicho no chefe continua estourando os tiros que já estão no ar, mas o golpe dele segue.

### 9.1.44 Splash do mergulho e brilho branco (versão 1.1.44, pedido do dono; vale mais que as seções abaixo onde discordar)

- **Mergulho com o peixe na mão:** um splash grande onde o macaquinho cai, no lugar dos 8 jatos. A água se abre até 4,1 m (o alcance dos jatos)
  em 0,25 s e acerta todos em volta uma vez, sem os vãos que havia entre um jato e outro. Pedra na frente protege. O giro continua com o jato.
- **Brilho de aviso** dos bichos: contorno e piscada brancos (eram amarelos).

### 9.1.43 Ilhas mais curtas e ataques mais avisados (versão 1.1.43, pedido do dono; vale mais que as seções abaixo onde discordar)

- **Uma onda por ilha** (eram 2). A quantidade é sorteada: de 1 a 3 bichos na 1ª ilha da partida, de 2 a 4 na 2ª e de 3 a 5 na 3ª. O alto da
  tela mostra "Bichos: 1/3". Os prêmios são por ilha e não mudam. Os bichos que os chefes chamam também não.
- **Apresentação das ilhas** 50% mais rápida (`RAPIDEZ_DA_CENA`): câmera e ilhas juntas. Com duas ilhas, de 3,75 s para 2,5 s.
- **Brilho antes do ataque** (`js/brilhoDoAviso.js`): durante o aviso, o contorno do bicho fica branco e o corpo pisca, cada vez mais rápido.
  (Bater nele cortava o ataque até a versão 1.1.44.)
- **Cavalo-marinho**: 6 bolhas na Tropical e até 9 nas últimas (eram 11 a 17), no mesmo tempo, com vãos maiores.

### 9.1.42 Mar e nuvens mais perto do desenho (versão 1.1.42, pedido do dono; vale mais que a 9.1.40 no mar e nas nuvens)

- **Mar**: cores lisas em três faixas de borda nítida, com o xadrez suave de volta e sem o reflexo do céu. Da 1.1.40 ficam as linhas de luz
  soltas, a beira torta das faixas e as fileiras de espuma, agora finas e inteiras.
- **Nuvens**: brancas, lisas e de borda nítida, com a barriga cinza fina e um resto de volume (`REALISMO` em `js/nuvens.js`: 0 = desenho,
  1 = realista).
- O splash e os tiros não mudam.

### 9.1.40 Mar, splash, nuvens e tiros no meio-termo (versão 1.1.40, pedido do dono; vale mais que as seções abaixo onde discordar)

O visual do jogo é o **meio-termo entre o realista e o desenho**: movimento e matéria de verdade (ondas, reflexo, brasa, espuma), com a luz em
faixas de cor, bordas nítidas e contorno.

- **Mar**: ondas que pegam sol e refletem o céu, faixas de fundura de beira torta, luz dançando no raso e fileiras de espuma chegando à
  areia. O xadrez de blocos do mar (1.1.12) saiu; o chão das ilhas continua em blocos. Cada bioma mantém as suas cores.
- **Splash**: a água sobe numa coroa de línguas com traço azul, gotas voam em arco, uma névoa sai do meio, e na água ficam a espuma e os
  anéis. Segue a luz da ilha (escuro no Abismo).
- **Nuvens**: um passo mais realistas que o resto (escolha do dono): tufos, volume e beirada macia. Pintadas uma vez, ao abrir.
- **Tiros**: tinta, lama, água, jato, gelo, neve e luz perderam os detalhes miúdos e ganharam faixas de luz e contorno nítido.
  **Ficam realistas, como na 1.1.39,** a bola de fogo da Moreia (voltou na 1.1.41, pedido do dono), a onda de choque da Tamarutaca e a bolha do Cavalo-marinho (a do jogador usa a mesma). Caminhos e dano iguais.
- Código: `js/aguaDaIlha.js`, `js/splashDeAgua.js`, `js/nuvens.js`, `js/pinturaDosTiros.js` (era tirosRealistas.js) e
  `js/texturaDeRuido.js` (as manchas e o "degrau" das faixas).

### 9.1.39 Todos os tiros realistas (versão 1.1.39, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Só o desenho mudou.** Dano, velocidade, tamanho do acerto e padrões dos golpes são os mesmos. O modelo a seguir foram a bolha do Cavalo-marinho e o cone de vapor da Tamarutaca, que não mudaram.

| Quem | Tiro |
|---|---|
| **Kraken** | nanquim mole e brilhante, que reflete o céu; também na chuva |
| **Moreia** | pedra em brasa, rachada, com chamas para trás |
| **Foca-leopardo** | cristal de gelo com trincas por dentro, também nas estalactites; bola de neve fofa |
| **Tamboril** | luz viva: miolo quase branco, fios que se mexem e halo |
| **Crocodilo-marinho** | bola de lama torta e molhada; também na chuva |
| **Polvo** | gota de tinta mole e brilhante; a do jogador é mais clara |
| **Peixe** | jato de água com espuma correndo, também na mão do jogador |
| **O mar** | bola d'água transparente, com espuma |

- Sem o contorno preto de antes: cada tiro tem a beirada de outro tom, para aparecer em qualquer chão. A mancha no chão continua.
- Código: `js/pinturaDosTiros.js` (formas e pintura), usado por `js/projeteis.js`, `js/chuvaDoChefe.js` e `js/jatoDeAgua.js`.

### 9.1.38 Armadilhas que pegam os bichos, fogo realista e sem rachaduras de lava (versão 1.1.38, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **As quatro armadilhas machucam os bichos** também: **12** (um terço da vida deles), uma vez por ataque em cada um. No macaquinho continua 6. O bicho que perde a vida toda fica tonto e pode ser capturado.
- **Bicho também aciona** a placa de espinhos e o gelo fino ao passar por cima. Eles não desviam das armadilhas: dá para atrair um para dentro delas.
- **Não pegam** o bicho tonto, o da mão, o que voa e o que está no combo no ar.
- **Fogo da Vulcânica:** labaredas quase brancas na boca, depois amarelas, laranja e vermelhas, que sobem e viram fumaça, com faíscas e o chão iluminado. No aviso, línguas de fogo saem da boca. Ele leva 0,3 s para chegar à ponta, e o dano vai junto; no fim, a boca para e o resto se apaga sem machucar.
- **Saíram as rachaduras de lava** da ilha vulcânica (o desenho e o chão que esquentava), nas ondas e na luta com o chefe.
- Código: `js/armadilhas.js`, `js/fogo.js`, `DANO_DA_ARMADILHA_NO_BICHO` em `js/telaDeMissao.js`. Saiu `chaoQuente.js`.

### 9.1.37 Giro que espalha o golpe do bicho, mão que machuca e sem touquinhas (versão 1.1.37, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Combo, igual para os três bichos:** golpe 1 → 2 → 3 → 4 → **giro** → golpe 1. Um toque para cada. O golpe 4 é de cima para baixo. Saíram as 3 bolhas do fim e o jato a cada toque do Peixe.
- **Dano** em chefe / em bicho: 12 / 6, 12 / 6, 12 / 6, 15 / 8 e **24 / 12 no giro**, vezes a força dos prêmios. O mergulho continua com 18 / 9. No giro e no mergulho, cada inimigo leva o dano **uma vez só**, seja do corpo do bicho ou do que ele solta.
- **Giro e mergulho soltam o golpe do bicho da mão:**

| Na mão | Giro (duas voltas) | Mergulho |
|---|---|---|
| **Peixe** | o jato gira com ele | um splash em volta (versão 1.1.44; eram 8 jatos curtos) |
| **Cavalo-marinho** | uma roda de 14 bolhas | 10 bolhas saltam do chão |
| **Polvo** | 18 gotas de tinta em espiral | poça de tinta e 12 gotas |

- **Tinta nos bichos:** 3 segundos sem atacar, com três pingos roxos rodando na cabeça. O chefe só leva o dano.
- **Combo no ar:** a mesma ordem; o giro joga os bichos no chão.
- **Mão vazia:** cada tapa tira **3**, em bicho e em chefe, vezes a força dos prêmios. Para **capturar**, é preciso **derrotar** o bicho: com a vida cheia (36) são 12 tapas, ele fica tonto, e o tapa seguinte o pega. Antes, um tapa já o deixava tonto.
- **Sem touquinhas:** o macaquinho leva **um bicho só**, o da mão. Com ela cheia, tocar perto de um tonto (2 m) troca: o novo vai para a mão e o antigo some numa fumaça. No meio de um combo não troca: o toque é um golpe. Depois de jogar o bicho, a mão fica vazia.
- Código: `COMBOS` em `js/combos.js`, `js/golpeEspalhado.js`, `acertarUmaVez` em `js/combate.js`, `DANO_DO_TAPA` em `js/tapa.js`, `acharBichoParaTrocar` em `js/mobPego.js`, `cegar` em `js/mobs.js`. Saíram `roupasDeBicho.js`, `bichoDeRoupa.js`, `bolhasDoJogador.js` e `jatoDoJogador.js`.

### 9.1.36 Só três bichos: Peixe, Cavalo-marinho e Polvo (versão 1.1.36, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Saíram:** Baiacu, Peixe-palhaço, Piranha, Peixe-borboleta e Bochechudo, com modelos, gorros, golpes e páginas do catálogo. As capturas antigas continuam contando no total.

| Bicho | Golpe | Na mão | Desde |
|---|---|---|---|
| **Peixe** (azul) | enche as bochechas e solta o **jato** que varre 120° (era do Bochechudo) | cada toque é um jato, que sai da boca dele | Tropical |
| **Cavalo-marinho** (modelo do dono) | enche o peito e sopra **bolhas** de um lado ao outro | 3 golpes e 3 bolhas | Tropical |
| **Polvo** (modelo do dono) | ergue os tentáculos e **gira** soltando **gotas de tinta** em espiral | 3 golpes e 3 bolhas | Vulcânica |

- **Cego de tinta** (`js/cegueira.js`): a gota do Polvo tira 6 e, por **3 segundos**, tudo escurece como no Farol do Tamboril, menos um círculo pequeno em volta do macaquinho. Tiros, olhos e marcas de aviso continuam aparecendo. Outra gota recomeça os 3 s, sem somar. A bolha do vendedor protege. Acaba ao perder ou voltar ao hub.
- **Ondas** (`js/arcade.js`): um de cada bicho liberado, em ordem sorteada, e repete até encher. O Kraken cospe os três.
- **Gorros:** Peixe, Cavalo-marinho (coroa e focinho) e Polvo (tentáculos em volta do rosto).
- **Modelos:** `js/cavaloMarinho.js` e `js/polvo.js`, com o kit `js/bichoPintado.js` (MODELAGEM 5.1). Cada modelo diz onde a mão segura (`pegada`) e como ele vira na mão (`giroNaMao`).

### 9.1.35 De frente no hub, e Casa sem "Toque para começar" (versão 1.1.35, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **De frente:** parado no hub, o macaquinho se vira para a tela. Correndo, olha para onde vai.
- **Casa:** saiu o "Toque para começar", e tocar no vazio não faz nada. A partida começa só nas ilhas, no "Toque para jogar". A tela de início continua com a frase dela.

### 9.1.34 A macaquinha no fim de cada ilha (versão 1.1.34, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Encontro em toda ilha:** na **primeira vitória** contra o chefe de cada ilha do hub, a ilha da macaquinha sobe do mar. Ele atravessa, a encontra, e o Kraken a leva para a próxima. Um toque pula a cena.

| Ilha | Cena |
|---|---|
| Tropical | 1ª: depois do beijo, o tentáculo a leva |
| Vulcânica | 2ª: a onda gigante os separa |
| Gelo | 3ª: o tentáculo rouba a banana e depois ela |
| Abismo | 4ª: ela luta, mas é levada |
| Navio | 5ª: o final verdadeiro, já na primeira vitória contra o Kraken |

- **Volta ao hub** direto, sem a tela com o tempo. Antes de a ponte subir, o tentáculo passa pelo mar com ela até a ilha nova; a cena da 9.1.32 passa a durar 5 s. Os avisos de prêmio esperam ela acabar.
- **Repetir uma ilha:** volta direto ao hub, sem encontro. No navio, depois do final, ela espera com o piquenique.
- **Saves de antes:** as chegadas já feitas contam como as primeiras cenas. Uma ilha já vencida cuja cena ele ainda não viu mostra o encontro na próxima vitória. Quem já viu o final não perde nada.
- **Conquistas:** no lugar de 1 a 4 chegadas, um encontro depois de cada ilha. A de rapidez continua só no navio.
- **Bilhetes de chegada** contam onde ela está agora.
- Código: `lerCenaDaIlha` em `js/historia.js`, `comecarPassagem` em `js/cenasDeChegada.js`, `js/cenaDaIlhaNova.js`.

### 9.1.33 Excluir dados salvos (versão 1.1.33, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Menu → Configurações → "Excluir dados salvos":** pergunta antes ("Excluir tudo e começar do zero? Não dá para desfazer."). Confirmado, apaga o save e o jogo recarrega como na primeira vez: ilhas, moedas, conchas, melhorias, enfeites, catálogo, bilhetes e conquistas.
- **Ficam** a qualidade gráfica e os mapas desenhados no editor, que são do aparelho e não do progresso.
- Código: `excluirSave` em `js/save.js`, `js/barraDoMenu.js`.

### 9.1.32 A cena da ilha liberada, e sem cadeado (versão 1.1.32, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Sem cadeado:** a ilha bloqueada é só o vulto escuro, sem ponte, com "Complete a ilha anterior".
- **Cena:** ao vencer o chefe de uma ilha pela primeira vez, ele volta ao hub **na ilha vencida**. A câmera vai até o mar, a ponte sobe com espirros d'água, ele a atravessa, o chão da ilha nova clareia e as pedras e coqueiros ganham cor um a um, com um pulinho. Dura 3,5 s, e **um toque pula**. A placa de cima diz "Completa!" e depois "Liberada!".
- Repetir uma ilha não mostra a cena. No Navio também não: depois dele vem a ilha da macaquinha.
- Código: `js/cenaDaIlhaNova.js` (os tempos), `js/filaDeIlhas.js` (`prepararParaLiberar`, `subirPonte`, `colorir`).

### 9.1.31 Zoom no pulo, mergulho e jato na mão (versão 1.1.31, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Zoom no pulo:** conforme ele sobe, a câmera chega perto (34% sozinho, 22% com chefe ou alguém na mira) e volta devagar no pouso. Vale no combo no ar e quando um chefe o joga para o alto.
- **Mergulho:** deslizar para baixo **no ar**, com um peixe na mão. Ele encolhe, desce de cabeça com o peixe na frente e acerta todos em volta, a 2,3 m: **18 em chefe, 9 em bicho**, com água em volta, tremor e câmera lenta se acertar. Corta qualquer golpe. No **combo no ar**, os bichos caem na frente e o mergulho os acerta. **No chão**, deslizar para baixo ainda joga o peixe.
- **Bochechudo na mão:** cada toque é um **jato** reto, no lugar dos 3 golpes e das 3 bolhas. Vai a 6 m, para em pedra e coqueiro e molha todos na linha: **16 em chefe, 8 em bicho**, vezes a força dos prêmios. Sem ninguém colado, vira para o mais perto dos que estão na frente. Não acerta bicho tonto longe, que fica para ser pego. No combo no ar não há golpe 3: quem joga os bichos no chão é o mergulho.
- Código: `PASSO_DO_MERGULHO` e `COMBOS.jato` em `js/combos.js`, `tentarMergulhar` em `js/combate.js`, `js/jatoDoJogador.js`, `suavizarZoomDoPulo` em `js/camera.js`.

### 9.1.30 Hub sem Praia e Praça, sem Lontra e Pelicano (versão 1.1.30, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Hub:** Casa → Tropical → Vulcânica → Gelo → Abismo → Navio. O jogo abre na **Casa**, que ficou com a cabana, a ostra das melhorias, a garrafa dos bilhetes, o "Toque para começar" e, depois do final, a macaquinha.
- **Ilhas da fila no estilo da casa:** câmera perto, chão xadrez, trilha e coqueiros ou pedras no fundo, nas cores do bioma. Têm 7 blocos de largura e pontes de 2.
- **Saíram a Lontra e o Pelicano** de tudo: hub, gaiolas, cenas de chegada, créditos e conquistas, com os modelos. Só o Caranguejo-eremita ainda fica preso (com a Moreia), e é ele quem ajuda no final verdadeiro.
- **Decoração:** só pelo **Arrumar** do menu. Os enfeites que estavam na parte da Casa continuam nela; os da Praia e da Praça voltam para guardados.
- **Bilhetes:** a garrafa fica lá depois de lida, e tocar nela relê os antigos. Depois do final, é a macaquinha que entrega e relê.
- **Editor:** um desenho da casa feito antes desta versão é descartado, porque a ilha era maior.
- Código: `PARTES_DO_HUB` em `js/ilhaDeCasa.js`, `MAPAS_DA_FILA` em `js/mapasDoMundo.js`, `levarParaUmaParte` em `js/gradeDosEnfeites.js`.

### 9.1.29 Fila de ilhas no hub (versão 1.1.29, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Hub:** à direita da Praça, 5 ilhas lado a lado, ligadas por pontes: **Tropical** (Tamarutaca), **Vulcânica** (Moreia), **Gelo** (Foca-leopardo), **Abismo** (Tamboril) e **Navio** (Kraken). Desliza-se até elas como nas partes da casa; a câmera fica mais longe. A barra de baixo mostra 3 partes por vez.
- **Desbloqueio:** começa só com a Tropical. Vencer o chefe de uma libera a próxima. A bloqueada fica escura e sem ponte. As completas podem ser repetidas e ganham um ✓ no texto de cima.
- **Começar:** tocar numa ilha liberada. Na Praia, "Toque para começar" leva à mais nova liberada.
- **Partida = uma ilha da fila:** **3 ilhas de bichos com 2 ondas cada**, com duas passagens e prêmio à escolha entre elas; depois **um caminho só** até a ilha do chefe. O prêmio vem ao vencer a 2ª onda. O do chefe é sempre 10 moedas e 10 conchas. Vencido, volta ao hub já na ilha liberada.
- **Navio:** só o Kraken, e depois a ilha da macaquinha, como antes.
- **Perder:** volta ao hub na mesma ilha; o que foi liberado fica.
- **Prêmios de vida e de força** valem só naquela partida. Por isso os chefes sobem menos: **624, 680, 740 e 800** de vida; o Kraken tem **880** (era 1080). Bichos por onda: 3, 4, 5 e 5.
- **Vendedor:** na passagem da direita, antes da 3ª ilha de bichos. **Caranguejo-eremita:** solto pela **Moreia** (quem já o soltou continua com ele). **Crocodilo-marinho:** na 2ª ou na 3ª ilha da Tropical, no lugar das ondas dela.
- **Saves de antes:** ficam liberadas todas até a seguinte à do último chefe já vencido; quem já chegou até a macaquinha tem todas. O Abismo deixou de ser secreto.
- **Conquista de rapidez:** vencer o Kraken e chegar até a macaquinha em menos de **3 minutos** (eram 10, com a partida inteira).
- **Testes:** `?ilhas=navio` libera todas; `?ilhas=gelo`, até o Gelo.
- Código: `js/progressoDasIlhas.js` (ordem e save), `js/filaDeIlhas.js` (modelos), `comecarPartidaNoBioma` em `js/mapaDaArena.js`, `partirDeCasa` e `atualizarVoltaAoHub` em `js/telaDeMissao.js`, `MAPAS_DA_FILA` em `js/mapasDoMundo.js`.

### 9.1.28 Combo de 3 golpes e 3 bolhas, e o Crocodilo raro (versão 1.1.28, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Combo:** golpe 1 → golpe 2 → golpe 3 → bolha 1 → bolha 2 → bolha 3 → golpe 1. Um toque para cada, com qualquer peixe. **Golpeando não sai bolha.** Vale também no ar.
- **Dano** em chefe / em bicho: 12 / 6, 12 / 6, 15 / 8 e **12 / 6 cada bolha**, vezes a força dos prêmios. Saiu a estocada.
- **Animação da bolha:** o macaquinho abraça o peixe contra a barriga, na ponta dos pés; o peixe incha; ele o aperta, agachado, e o peixe cospe e murcha. A 1ª bolha sai para um lado, a 2ª para o outro e a 3ª reta. Elas perseguem o inimigo como antes (9.1.27).
- **Golpe 3:** câmera lenta se acertar. No **combo no ar**, joga os bichos no chão, e o macaquinho continua caindo devagar enquanto solta as bolhas neles.
- **Tropical:** o chefe é **sempre a Tamarutaca**.
- **Crocodilo-marinho, encontro raro:** em **15%** das partidas ele fica no lugar da **2ª ou da 3ª onda** da Tropical, na ilha com poças de lama. Tem **metade da vida** de um chefe daquela ilha, a apresentação diz "RARO!" e o prêmio da ilha vem no valor de chefe. Vencido, solta o Caranguejo-eremita, como antes.
- **Testes:** `?ilhas=lama` (com o Crocodilo), `?ilhas=tropical` (sem ele).
- Código: `COMBOS` em `js/combos.js`, `aplicarPoseDeSoltarBolha` em `js/animacaoDoPersonagem.js`, `js/bolhasDoJogador.js`; `CHANCE_DO_CROCODILO` e `ehEncontroRaro` em `js/mapaDaArena.js`, `VIDA_NO_ENCONTRO_RARO` em `js/telaDeMissao.js`.

### 9.1.27 Combo de 4 golpes e 4 bolhas (versão 1.1.27, pedido do dono; vale mais que as seções abaixo onde discordar)
- Com **qualquer peixe** na mão, cada toque dá um golpe **e solta uma bolha azul que persegue o inimigo**, acertando ou não o golpe: 4 golpes e 4 bolhas por combo. Vale também no ar. Saiu o especial próprio de cada peixe (9.1.25), com as bolhas douradas e o jato do jogador.
- **Golpes:** ida, volta, de cima para baixo e **estocada** (o 4º). Dano em chefe / em bicho: 12 / 6, 12 / 6, 15 / 8 e **18 / 9**, e **4 / 2** de cada bolha, vezes a força dos prêmios.
- **Bolha:** sai para um lado, depois para o outro, e faz a curva até quem está na mira (sem mira, o mais perto, a até 9 m). Se ele cai, ela procura outro. Dura 1,8 s, para em pedra e coqueiro, sobe e desce até a altura do inimigo e não acerta bicho tonto.
- **Cor:** azul forte, mais escuro que o azul-claro das bolhas que machucam.
- **Câmera lenta** no 4º golpe que acerta (0,35 s). No combo no ar, é ele que joga os bichos no chão.
- Código: `js/bolhasDoJogador.js`, `COMBOS` em `js/combos.js`, `bolhaDoJogador` em `js/projeteis.js`.

### 9.1.26 Combo no ar (versão 1.1.26, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Como começa:** com um bicho na mão, **deslizar para cima** durante um golpe do chão que acertou, ou até **0,5 s** depois. Deslizou antes de o golpe acertar: ele acerta primeiro e então sobe. Sem ter acertado ninguém, é o pulo comum.
- **Bichos:** todos os que o golpe acertou sobem **2,6 m** com o macaquinho e o acompanham. **Chefe e tentáculo do Kraken** não saem do chão: só o macaquinho sobe **1,8 m** e bate de cima.
- **Queda lenta:** batendo, todos descem a **0,7 m/s**. É só a queda; os golpes e o resto do jogo seguem normais. Ficou **0,35 s** sem bater, caem como sempre.
- **Golpes:** golpe 1, 2, 3 e especial, com o mesmo dano do chão (9.1.25). O **especial** joga os bichos no chão, com poeira e tremor, e as bolhas dele descem até o chão. Depois, o macaquinho cai.
- **Sem vida no ar**, o bicho fica tonto e só voa para o mar no especial. Se o combo acabar antes, ele cai tonto e dá para pegar.
- **Tiros e golpes o acertam durante o combo** como se estivesse no chão, e apanhar acaba com ele. Só o pulo comum passa por cima. Chão quente e armadilhas do chão não o alcançam.
- **Saiu o quique** de bicho no ar (versão 0.20.46).
- Código: `js/comboNoAr.js`; o gesto em `js/combate.js` (`tentarPular`); `segurarNoAr` e `soltarNoAr` em `js/terreno.js`; `COMBOS.comboNoAr` em `js/combos.js`.

### 9.1.25 Combo: golpe 1, golpe 2, golpe 3 e especial (versão 1.1.25, pedido do dono; vale mais que as seções abaixo onde discordar)
- Com um bicho na mão, toques seguidos no chão dão **golpe 1 → golpe 2 → golpe 3 → especial** e recomeçam. O próximo toque vale durante o golpe ou até **0,5 s** depois (era 0,35). Apanhar ou pular volta ao golpe 1. No pulo comum continuam os 2 golpes de antes.
- **Dano** em chefe / em bicho: 12 / 6, 12 / 6, 15 / 8 (de cima para baixo) e **24 / 12** no especial, vezes a força dos prêmios.
- **O especial é o golpe do bicho da mão**, com bolhas **douradas** (as que machucam são azuis ou vermelhas): peixe, leque para a frente; baiacu, incha e solta uma volta inteira; peixe-palhaço, duas fileiras que se fecham; piranha, 5 que perseguem o inimigo mais perto; peixe-borboleta, flor em volta; bochechudo, jato de água reto de ~5,5 m.
- Cada especial acerta cada inimigo **uma vez só**, passa pelos tontos sem jogá-los no mar, para em pedra e coqueiro e alcança ~6 m.
- **Câmera lenta** no especial que acerta (0,35 s), no lugar da de cada 3 golpes seguidos. A do fim de fase do chefe continua.
- Código: `js/especiais.js`, `COMBOS` em `js/combos.js`, poses em `js/animacaoDoPersonagem.js`, bolhas em `js/projeteis.js`.

### 9.1.24 Tamarutaca com a chuva de socos (versão 1.1.24, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Chuva de socos** (escolhida pelo dono entre 3 exemplos). Agacha e olha para o céu (0,7 s), depois soca para cima 14, 20 ou 26 vezes (por fase), um soco a cada 0,2 s. Cada onda de choque cai 1,1 s depois, numa sombra que cresce: 1 em cada 3 onde o jogador está, as outras em volta, de 1,9 a 4,2 m. Pular não livra; sair da sombra, sim. Ela fica parada no lugar, então dá para bater. Bicho jogado nela estoura as que ainda caem. A qualquer distância ela pode escolher a rajada ou a chuva.

### 9.1.23 Chefes sem raiva e com metade do dano (versão 1.1.23, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Saiu a raiva** de todos os chefes: não ficam mais vermelhos nem soltam a onda que empurra depois de 4 golpes seguidos. Dá para bater sem parar. A cena de fúria entre as fases continua.
- **Metade do dano:** o golpe físico tira 12 (eram 24) e o tiro, o veneno e a chuva tiram 6 (eram 12), de 60 pontos de vida. O empurrão do golpe físico não mudou.
- O dano dos bichos, do mar, do chão quente e das armadilhas não mudou.

### 9.1.22 Tamarutaca com 3 ataques e atordoada depois da investida (versão 1.1.22, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Saiu o estouro.** Ficam a investida, o um-dois e a rajada de socos. A até 3 m ela escolhe entre um-dois e rajada; mais longe, entre investida e rajada; nunca repete o anterior.
- **Atordoada:** toda investida termina com 3,5 s de tontura (tempo de verdade, em qualquer fase), batendo ou não em alguma coisa. Ela cambaleia com 3 estrelinhas e não ataca. O dano que leva é o normal. É a exceção à regra "nunca ficar tonto" da 9.0.83, que vale para os outros chefes.
- **Sem raiva na tontura:** os golpes que ela leva atordoada não contam para a onda de raiva dos 4 golpes.
- **Ondas mais rápidas:** a rajada passa de 3,8 para 5,8 m/s (vezes o ritmo dos tiros de chefe, 1,05). Os tiros dos outros chefes e dos bichos não mudaram.

### 9.1.21 Tamarutaca com 4 ataques e o cone de vapor (versão 1.1.21, pedido do dono; vale mais que as seções abaixo onde discordar)
- **4 ataques, todos desde a fase 1:** investida (arrancada) e um-dois (curto alcance), físicos; rajada de socos e estouro, de tiros (`js/socosDaTamarutaca.js`). Saíram o soco-canhão, o terremoto, o paredão e o temporal de socos. Ela não tem golpe novo nas fases 2 e 3.
- **Escolha:** nunca repete o anterior. A até 3 m, um-dois, rajada ou estouro; mais longe, investida, rajada ou estouro.
- **Rajada de socos:** 14, 21 ou 28 socos (por fase), varrendo 1,15 radiano para cada lado de onde o jogador está; uma onda por soco.
- **Estouro:** uma roda de 10 ondas a cada batida, com 1, 2 ou 3 batidas (por fase). A primeira tem uma onda bem na direção do jogador, e a seguinte sai pelos vãos.
- **A onda de choque é um cone de vapor** (`js/ondaDeChoque.js`), como o que envolve um foguete ao passar a velocidade do som: uma superfície só, lisa, branca e transparente, que desfia para trás. O dono escolheu entre 3 exemplos e pediu menor: a boca tem uns 0,6 m de raio. Acerta a 0,4 m do meio, tira o mesmo que os outros tiros de chefe, e quem pula passa por cima.
- **Na investida**, uma onda grande envolve o corpo dela. É só enfeite: quem machuca é o corpo.

### 9.1.20 Piranha, placa na borda e fim do contorno escondido (versão 1.1.20, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Piranha** (verde-azulada, barriga vermelha, dentes à mostra; desde a **ilha 2**): solta poucas bolhas **vermelhas** que **viram atrás do jogador**. Página no catálogo, "Novo inimigo!", gorro e botão "Perseguição (piranha)" na sala de testes. Vida e dano iguais aos dos outros peixes.
  - São 4 bolhas na ilha 1 (sala de testes), 5 na ilha 2 e 6 da 3 em diante, uma a cada 0,4 s, para os dois lados. São mais lentas que as outras e viram no máximo 1,5 radiano por segundo: correndo em curva dá para escapar. Estouram sozinhas em 4,5 s (`segue`, em `js/projeteis.js`).
- **Placa dos prêmios:** foi do meio da passagem (8 m do meio da ilha) para a borda de lá do caminho (16,1 m), onde ele se divide em dois.
- **Contorno escondido:** o macaquinho atrás de pedra, chefe ou bicho não ganha mais a borda preta por cima. O contorno normal do desenho dele continua.

### 9.1.19 Onda de choque da Tamarutaca e um peixe para cada golpe (versão 1.1.19, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Onda de choque** (`js/ondaDeChoque.js`): cada soco da Tamarutaca solta três arcos finos (amarelo, laranja e vermelho), um atrás do outro, que correm rente ao chão e **se abrem enquanto andam**. Troca o monte de areia em todos os socos; a do soco-canhão é a mesma, maior. Escapa quem pula ou sai do lado. O dano não mudou, e o buraco do Paredão continua.
  - Largura para cada lado: 0,42 m ao sair, mais 0,08 m por metro andado (a grande: 0,75 m e 0,13 m). O monte pegava 0,4 m sempre: de longe, a onda pega mais.
- **Cada golpe de peixe é um peixe** (`js/peixeDesenho.js`, `js/tirosDosMobs.js`), com página no catálogo, "Novo inimigo!" e gorro próprio. Vida, dano e velocidade são os mesmos para todos.

| Peixe | Golpe | Desde a ilha |
|---|---|---|
| Peixe (azul) | Vaivém | 1 |
| Baiacu (amarelo, redondo; incha no aviso) | Espiral | 1 |
| Peixe-palhaço (laranja, faixas brancas) | Pinça | 2 |
| Peixe-borboleta (alto, roxo e amarelo) | Flor | 3 |
| Bochechudo | Jato | 1, da 2ª onda em diante |

- **Quem vem na onda** (`js/arcade.js`): os bochechudos de sempre (1 em cada 3) e um peixe de cada tipo já liberado, começando pelo mais novo.
- **Sala de testes:** o grupo "Bicho" escolhe o peixe, e os botões de baixo soltam, vestem, põem na mão ou mostram esse.

### 9.1.18 Sala quadriculada, golpes escolhidos e raiva com 4 golpes (versão 1.1.18, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Onda de raiva:** a cada **4** golpes seguidos (eram 6), em todos os chefes.
- **Sala quadriculada** (`js/salaDeDebug.js`): a sala de testes começa nela. Chão e parede em xadrez, linhas a cada 2 m, números com a distância até o meio, um poste com a altura (5 m) e blocos de 1, 2 e 3 m. Sem mar nem nuvens. Todo chefe luta nela (a Moreia ganha os buracos, o Crocodilo ganha as poças), menos o **Kraken**, que precisa do navio. O grupo "Lugar" troca entre a sala e a ilha do chefe.
- **Escolher o golpe** (`js/ordensDaSala.js`): um botão para cada golpe do chefe (`golpes`, na ficha dele) e dos peixes (Vaivém, Espiral, Pinça, Flor e Jato). O toque larga o que ele estava fazendo e dá o golpe, mesmo que seja de outra fase. Sem luta, ela começa sem a apresentação. Se o Kraken não dá aquele golpe na fase de agora, vai para a primeira fase em que dá.
- **Repetir:** o golpe escolhido não para mais. **Parado:** chefe e peixes só atacam quando o dono manda. Os dois desligam ao sair da sala.

### 9.1.17 Volta à versão 1.1.15 (pedido do dono)
- Os tiros em várias alturas da 1.1.16 (chefes e peixe) saíram: o dono não gostou do resultado. Todos os golpes são os da 1.1.15.

### 9.1.15 Arena do Kraken em tileset (versão 1.1.15, pedido do dono; vale mais que as seções abaixo onde discordar)
- **O convés** são blocos de 2 m na mesma grade das ilhas: 3 tábuas por bloco, em dois tons, e uma viga na beira que se abre onde encosta a ponte. O desenho está em `js/mapasDoMundo.js` (`navio`, letra `m`), com 90 blocos.
- **Mudou na 1.2.8 (9.2.8):** caem os blocos de fora da arena, e tudo volta no fim.
- **O miolo** (5 blocos de largura por 7 de comprimento) nunca cai. Os lados e o fundo piscam em vermelho e caem **bloco por bloco, de fora para dentro**, em 0,75 s. O bloco que cai sai do chão na mesma hora; quem estava em cima é empurrado para o miolo e leva dano, como antes. Amurada e leme caem junto com o bloco deles.
- **Depois da luta o convés continua quebrado** (antes voltava inteiro na hora). Na partida seguinte ele está inteiro.
- **No editor:** "Chefe: Kraken". Dá para mudar os lados e o fundo, e pôr barris e caixotes no miolo. O miolo e a chegada não se apagam.
- Mastro, navios afundados e as regras da luta não mudam. Código: `js/navio.js`.

### 9.1.14 Uma música só e espinhos que se pisa (versão 1.1.14, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Música:** o pagodinho toca o jogo todo, também nas lutas de chefe. As músicas dos chefes (9.0.46) saíram.
- **Espinhos da Tropical:** ficam escondidos na placa até o macaquinho pisar. A placa afunda e treme por **0,5 s**, os espinhos sobem por 1,1 s e descem. Quem sai ou pula a tempo escapa; quem passa pulando por cima nem aciona. As outras armadilhas não mudam.

### 9.1.13 Editor de mapas (versão 1.1.13, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Onde fica:** barra de baixo → Testes → "Editor de mapas". O mapa aparece visto de cima, com o norte em cima. Escolhe-se uma peça e pinta-se com um dedo; dois dedos movem e aproximam. O jogo espera enquanto ele está aberto.
- **Peças:** piso do tema, areia (também é a trilha), mar, pedra, coqueiro (coluna ou costelas, conforme o tema) e tirar peça. Só nas ilhas de onda: a armadilha do tema. No Gelo, o gelo liso; no Abismo, a planta que acende. Nas pontes: ponte e mar.
- **Mapas:** casa, vendedor, macaquinha, as três pontes, a ilha de cada chefe e as ilhas de onda de cada tema, com quantos desenhos o dono quiser.
- **Ilhas de onda e de chefe:** num tema com desenhos de onda, a partida sorteia só entre eles; sem nenhum, a ilha é sorteada como na 1.1.8. A do chefe usa o desenho dele quando existe. O navio do Kraken entrou no editor na versão 1.1.15.
- **O que não dá para apagar** (pontinhos no desenho): o meio, a chegada, a saída, o que já está na ilha (cabana, barraca, casinha, moradores, buracos, poças) e, nas dos chefes, o círculo onde eles andam.
- **Mapa com problema não entra no jogo:** sem caminho livre, com chão solto, pequeno demais (menos de 40 blocos) ou ponte que não liga. O editor diz o que é, e o jogo usa o original (nas ondas, os outros desenhos ou o sorteio).
- **Limites por ilha:** 12 pedras, 8 coqueiros, 6 plantas, 6 armadilhas.
- **Botões:** Desfazer (60 pinceladas), Original (dois toques; num desenho de onda, Apagar), Copiar (o texto que o dono manda para o mapa entrar no jogo de todos, em `js/mapasDoMundo.js`) e Testar (sala de testes; a casa e a ponte reta, em casa mesmo).
- **Onde fica guardado:** só no aparelho, fora do save (`quimera.mapas`). Limpar os dados do navegador apaga os desenhos.
- Na cutscene de abertura, as ilhas dos chefes ao fundo continuam com a forma original.

### 9.1.12 O mundo todo num tileset (versão 1.1.12, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Uma grade só, de blocos de 2 m**, para as ilhas, as pontes, a casa, o vendedor, a macaquinha e o mar. Nada fica girado.
- **As pontes são peças do mapa:** os mesmos blocos de areia da ilha, na cor da ilha de onde saem, sem emenda. Com escolha, sobem duas: saem juntas da ilha (tronco de 3 blocos, com a placa) e viram em ângulo reto, uma para cada lado (2 blocos de largura). Com um caminho só, a ponte é reta, com 3 blocos.
- **As próximas ilhas** ficam 15 blocos ao norte; com escolha, 8 blocos para cada lado.
- **O céu** só começa a mudar depois da curva, quando se sabe para que lado o jogador foi.
- **Casa e ilha da macaquinha:** a trilha é feita de peças do chão. As placas e pedrinhas soltas saíram.
- **Mapas em dados:** a casa, a ilha do chefe, a do vendedor, a da macaquinha e as três pontes são desenhos com letras em `js/mapasDoMundo.js` (é o que o editor da 1.1.13 vai mudar). As ilhas das ondas continuam sorteadas.
- **Não mudam:** nuvens fofas e navio do Kraken (este, refeito em blocos na 1.1.15).
- Código: `js/gradeDeBlocos.js` (a grade), `js/ponteDeBlocos.js`, `js/mapaDaCosta.js` (a espuma em volta), `js/pisoDeBlocos.js` (o desenho), `js/mapaDaArena.js` (junta tudo).

### 9.1.11 Volta ao visual da 1.1.9 e testes na barra (versão 1.1.11, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **A versão 1.1.10 foi desfeita:** casa, caminhos, ilhas da macaquinha e do vendedor, mar e nuvens voltaram a ser como na 1.1.9. As **nuvens fofas ficam de vez**. O resto volta em blocos na 1.1.12, com o mundo todo numa grade só: as passagens passam a ser peças do mapa, e não um objeto girado.
- **Testes na barra de baixo:** um tópico novo, "Testes", que pausa o jogo. O botão "Testes" do canto e o painel da sala saíram.
  - **No jogo normal:** Invencível, Câmera lenta, Encher a vida, Vencer a onda, Pular para o chefe (a ilha onde ele está vira a do chefe do tema), Próxima fase do chefe e Ir para a sala de testes. Só aparece o que serve onde ele está. A partida continua contando (moedas, conchas, chefes vencidos). Invencível e Câmera lenta ficam ligados até desligar, sair da sala de testes ou fechar o jogo.
  - **Na sala de testes:** tudo o que o painel tinha.
  - **Antes da Google Play:** esconder este tópico.
- Código: `js/salaDeTestes.js` (os botões), `js/barraDoMenu.js` (o tópico), `virarIlhaDoChefe` em `js/mapaDaArena.js`.

### 9.1.10 Casa, caminhos, macaquinha, mar e nuvens de blocos (versão 1.1.10; **desfeita na 1.1.11**, pedido do dono)
- As passagens eram um objeto à parte, girado, só pintado de xadrez: não se encaixavam nas ilhas. Refeito na 1.1.12.

### 9.1.9 Toque para começar, apresentação sem texto e mobs mais calmos (versão 1.1.9, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Sem o botão "Começar!":** na Praia aparece só o texto **"Toque para começar"**, e qualquer toque que não acerte outra coisa (Melhorias, moradores, as partes de casa) começa a partida. Na Casa e na Praça, tocar no vazio não faz nada.
- **Apresentação das ilhas sem texto:** saíram os cartões ("Onda 2 · TROPICAL"). O nome do tema e o prêmio continuam na placa. A cena dura o mesmo.
- **Mobs atacam menos:** um ataque começa pelo menos 1,2 s depois do outro (era 0,2 s), e cada bicho espera uns 0,95 s perto do jogador antes de atacar (era 0,15 s). Deu uns 30% menos ataques na ilha 1 e uns 18% menos na 3.

### 9.1.8 Ilhas de blocos, obstáculos e armadilhas sorteados (versão 1.1.8, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Ilhas de blocos** (tileset: peças quadradas de 2 m que se encaixam, piso, beira e quina): Tropical, Vulcânica, Gelo e Abismo. Cada tema tem o seu jogo de peças, com piso xadrez e enfeites (tufos, flores, conchas, pedrinhas, montes de neve). A casa, o navio, a ilha do vendedor e a da macaquinha não mudaram.
- **Tudo sorteado a cada ilha:** a forma, as pedras (de 1 a 3 lado a lado, até 8), os altos (coqueiros, colunas ou costelas, até 3), as plantas do Abismo, o gelo liso, as rachaduras de lava e as armadilhas. A ordem dos temas continua fixa. O jogo confere se há **caminho livre** da entrada às saídas, sem pisar em armadilha; se não houver, sorteia de novo. Nada alto fica na frente da placa da escolha.
- **Ilha do chefe:** inteira, com poucas pedras e **sem armadilhas**. As poças do Crocodilo e os buracos da Moreia ficam sempre no mesmo lugar.
- **Armadilhas**, só nas ilhas de onda e só com a onda valendo. Todas avisam antes, tiram **6**, uma vez por ataque, e só machucam o macaquinho. Pular escapa.

| Tema | Armadilha | Aviso | Ataque |
|---|---|---|---|
| Tropical | placa de espinhos (desde a 1.1.14, só quando pisam) | placa afunda e pontas tremem, 0,5 s | os espinhos sobem por 1,1 s |
| Vulcânica | bloco de fogo (sólido, não quebra) | boca acende, 1 s | cospe fogo para um lado, até 4,6 m, por 1,4 s |
| Gelo | gelo fino | racha quando pisam, 0,8 s | vira um buraco por 3,2 s; quem fica nele leva de novo a cada 1,1 s |
| Abismo | anêmona | pisca e incha, 1 s | choque em volta, 1,55 m, por 0,6 s |

- **Mobs contornam as pedras e o mar**, de bloco em bloco, quando o caminho reto está tapado.
- **Sala de testes:** grupo "Ilha de onda, com armadilhas"; cada toque sorteia outra ilha.
- Código: `js/sorteioDaIlha.js` (o sorteio), `js/pisoDeBlocos.js` (as peças do chão), `js/ilhaDeBlocos.js` (o modelo), `js/armadilhas.js`, `js/caminhoPelosBlocos.js`; o chão é `js/terreno.js`, a espuma na forma da ilha é `js/aguaDaIlha.js`.

### 9.1.7 Bochechudo, Crocodilo na Tropical e menos ilhas (versão 1.1.7, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Saíram do jogo:** a ilha **Recife** e o chefe **Peixe-leão**, a ilha **Mangue**, a barrinha de progresso das ilhas e o prêmio nos cartões da apresentação (o prêmio continua na placa da ilha, e o aviso do prêmio ganho espera a apresentação acabar).
- **Apresentação das ilhas 1 s mais longa** (uns 3,7 s; `PARA_LER` em `js/apresentacaoDasIlhas.js`).
- **Tropical com dois chefes:** a cada partida sorteia **Tamarutaca** ou **Crocodilo-marinho**, desde a primeira. Com o Crocodilo, a ilha do chefe tem as poças de lama (`js/pocasDeLama.js`) e as pedras dela aguentam 6 golpes, porque é nelas que ele bate a cabeça.
- **Caminho:** Tropical → **Vulcânica ou Gelo** → a que sobrou → Kraken. Depois da 1ª chegada até a macaquinha, no 3º tema se escolhe entre a que sobrou e o **Abismo**. O vendedor continua ao lado do navio.
- **Caranguejo-eremita:** agora é solto ao vencer o Crocodilo-marinho. Quem já o tinha solto continua com ele.
- **Bicho novo: Bochechudo** (`js/bochechudo.js`, `js/jatoDeAgua.js`), a partir da 2ª onda da partida: 1 em cada 3 bichos.
  - **Aviso:** para e enche a boca até virar uma bola, por 1,2 s.
  - **Ataque:** um jato sem parar que varre **120 graus** na frente dele em 1,7 s, de um lado ao outro (o lado troca a cada vez), até 6,5 m. Molha uma vez só por jato e tira 6.
  - **Como escapar:** pular o jato, ficar atrás dele ou atrás de uma pedra ou de um coqueiro.
  - Captura, golpe, arremesso e roupa iguais aos do peixe, com o gorro dele.
- **Testes:** `?ilhas=lama` (Tropical com o Crocodilo), `?ilhas=tropical` (com a Tamarutaca), `?visualizar=bochechudo`, e o botão "Soltar bochechudo" na Sala de testes.

### 9.1.6 Quatro chefes, três ondas, apresentação das ilhas e barrinha de progresso (versão 1.1.6, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **4 chefes por partida, contando o Kraken** (eram 5): 3 temas e o Cemitério de navios.
  - Tropical → **Recife ou Vulcânica** → **Gelo ou a que sobrou** → Kraken. Depois da 1ª chegada até a macaquinha, no lugar da que sobrou vem uma secreta: **Abismo** para quem foi pelo Recife, **Mangue** para quem foi pela Vulcânica.
  - O **vendedor** aparece ao lado do navio, antes do Kraken (era na escolha da ilha 3): assim não tira o lugar de um tema.
- **3 ondas e o chefe em cada tema**, uma coisa por ilha: 12 ilhas de luta antes do Kraken, como antes.
- **Dificuldade:** o 3º tema é como era o 4º. Chefes com 624, 732 e 840 de vida; 3, 4 e 5 bichos por onda.
- **Vida do macaquinho em dobro: 60.** Mais vida dá +12 por nível, e o prêmio de vida, +12 na onda e +24 no chefe. A barra mostra **a vida atual e a máxima** ("48/60").
- **Apresentação das ilhas** (`js/apresentacaoDasIlhas.js`), de uns 2,5 s: o jogo congela, a câmera mostra a da esquerda rompendo o mar e desliza até a da direita, que sobe em seguida. Cada uma bate um **cartão** com o que tem lá, o nome e o **prêmio**; os dois ficam até o fim, para comparar. Um toque pula (menos no primeiro meio segundo). A placa continua na ilha.
- **Barrinha de progresso** (`js/barraDeProgresso.js`), no alto: uma bolinha por ilha, separadas por tema; as dos chefes são maiores e a última é a do Kraken. As vencidas ficam cheias e a de agora pisca. Some com a barra de vida do chefe na tela.

### 9.1.5 Três ilhas por tema, prêmios à escolha, moedas e conchas (versão 1.1.5, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Dobro da vida:** bicho 36; chefes 624, 696, 768 e 840 (ilhas 1 a 4); tentáculo 90; Kraken 1080 no total. O dano não mudou: o bicho cai em 6 golpes com o peixe, e um peixe jogado tira metade da vida dele.
- **Metade dos bichos por onda:** 3, 4, 4 e 5 (eram 5, 7, 8 e 10).
- **Cada tema são 3 ilhas iguais seguidas** (`js/mapaDaArena.js`, `passoDoTema`): onda 1 → onda 2 → chefe, uma coisa em cada. O número da ilha (e a dificuldade) só sobe quando muda o tema. São 12 ilhas de luta, o navio do Kraken e a da macaquinha. O Kraken, a do vendedor e a final continuam sendo uma só.
- **Sobem sempre duas passagens**, e a placa mostra o **prêmio** de cada uma. No meio do tema as duas ilhas são iguais; depois do chefe a placa mostra também o nome do tema novo. Se só sobrou um tema, as duas são dele. Da casa sai uma passagem só, com o prêmio de moedas.
- **Prêmios** (`js/premios.js`), ganhos **ao vencer** a ilha escolhida; dois diferentes, sorteados a cada vez. Um aviso pequeno no alto diz o que ganhou:

| Prêmio | Ilha de onda | Ilha de chefe | Dura |
|---|---|---|---|
| Moedas | 5 | 10 | para sempre |
| Conchas | 5 | 10 | para sempre |
| Mais vida | +6 | +12 | até o fim da partida |
| Golpe mais forte (peixe na mão e jogado) | +15% | +30% | até o fim da partida |
| Cura | vida cheia | vida cheia | na hora |
| Bolha (não aparece para quem já tem) | segura 1 golpe | segura 1 golpe | até estourar, ou o fim da partida |

- **Kraken:** não há escolha; vencê-lo dá 10 moedas e 10 conchas.
- **Duas moedas, no lugar das pérolas** (`js/carteira.js`): as **moedas** compram melhorias e as coisas do vendedor; as **conchas**, a decoração.
- **Preços 10 vezes maiores:** Mais vida 10, 20, 30, 40, 50 e 60; Vida extra 40 e 60; os enfeites de 10 a 60 conchas. O vendedor cobra 5 moedas pela Cura e 5 pela Bolha.
- **As pérolas saíram:** da onda, dos chefes (a ostra que subia na ilha) e dos marcos, que viraram a lista de **Conquistas**, sem pagar nada. A ostra de casa continua, para as melhorias.
- **Save versão 24:** entra `carteira: { moedas, conchas, niveis }`, sai `perolas`. Melhorias e enfeites continuam dele; cada pérola guardada vira 10 moedas e 10 conchas (`js/trocaDasPerolas.js`).

### 9.1.4 Vida 3x, dano 6x e ilhas rápidas (versão 1.1.4, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Vida 3 vezes maior e dano 6 vezes maior** para o macaquinho, os bichos e os chefes. Com isso as lutas levam metade dos golpes (decisão do dono).
  - Vida: macaquinho 30 (+6 por nível de Mais vida), bicho 18, chefes 312, 348, 384 e 420 (ilhas 1 a 4), tentáculo 45, Kraken 540 no total.
  - Dano no macaquinho: golpe de chefe 24, tiro de chefe 12, bolha do peixe, tiros do mar e chão quente 6.
  - Dano dele: golpe com o peixe 6 no bicho e 12 no chefe; bicho jogado 18 (derruba um bicho inteiro) e 24 no chefe. O tapa continua sem dano.
  - Pedras, coqueiros e gaiola continuam em 3 golpes.
- **Sem a cena das ilhas subindo:** elas sobem em 1 s (eram 4) com espirros d'água, sem parar o jogo. A placa mostra os nomes. As apresentações dos bichos e dos chefes continuam.

### 9.1.3 Dois dedos: um anda e o outro bate (versão 1.1.3, pedido do dono; vale mais que as seções abaixo e que a 5 onde discordar)
- **Na luta cada dedo faz o seu gesto sozinho**, até 2 ao mesmo tempo. O primeiro que se **arrasta** é o joystick; o outro **toca para bater**, **desliza para cima para pular** e **para baixo para jogar o bicho**. Tanto faz o lado da tela e qual dedo encostou antes. Com um dedo só continua tudo igual.
- Batendo depressa com o outro dedo, um toque que escorrega um pouco (menos de 40 px, em até 0,3 s) ainda conta como toque.
- **Batendo com o bicho ele anda a 60% da velocidade** (antes parava), e cada golpe sai para onde o joystick aponta, ou para o alvo da mira.
- **Pinça (zoom)** na luta: os dois dedos encostam quase juntos (0,2 s) e se movem em sentidos contrários. Com um dedo já andando não há pinça.
- Em casa nada muda: só o primeiro dedo vale.
- Código: `js/entrada.js` (um objeto por dedo) e `VELOCIDADE_GOLPEANDO` em `js/combate.js`.

### 9.1.2 Duas ondas por ilha, bichos com o dobro da vida e tiros juntos (versão 1.1.2, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **2 ondas de bichos e depois o chefe**, em cada ilha (era 1 onda). O mesmo tamanho nas duas, 3 s de descanso entre elas, e os tiros que sobraram estouram. A tabuinha mostra "Onda 1/2: 3/5". O Kraken continua sem ondas. Cada onda vencida dá a pérola dela: 2 por ilha.
- **Bichos com o dobro da vida:** 6 golpes (eram 3). Jogar um bicho em outro continua tirando 3: meia vida. O tapa continua deixando tonto na hora, com 3 estrelas.
- **Tiros que acertam juntos contam como um só:** dentro de 0,2 s vale só o mais forte (bolha 1, tiro de chefe 2). Vale para tiros, chuva e veneno; o golpe do corpo do chefe conta à parte.
- Código: `ONDAS_POR_ILHA` em `js/arcade.js`, `GOLPES_PARA_DERROTAR_MOB` em `js/estrelinhas.js`, `ferirDeLeve` em `js/telaDeMissao.js`.

### 9.1.1 Peixe que só sopra bolhas e sombra do macaquinho na grama (versão 1.1.1, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **O peixe não bate mais com o corpo.** Ele para a uns 5,5 m do jogador, se dobra (o aviso de sempre), fica em pé e **sopra bolhas uma por uma**, virando o corpo. Depois descansa 1,1 s: a hora boa para pegar ou bater. Continuam 2 atacando de cada vez.
- **Bolhas de sabão** no lugar das escamas: transparentes, furta-cor, com brilho e contorno azul, de tamanhos diferentes; balançam no ar e estouram crescendo. Cada uma tira 1 da barra, como antes; pedras e coqueiros seguram.
- **Desenhos** (cada peixe usa um depois do outro):

| Desenho | Desde a ilha | Bolhas (ilha 1 / a mais por ilha) | Como é |
|---|---|---|---|
| Vaivém | 1 | 11 / +2 | varre a frente de um lado ao outro |
| Espiral | 1 | 14 / +3 | uma volta inteira |
| Pinça | 2 | 9 / +3 | duas filas em curva que se fecham, e uma no meio |
| Flor | 3 | 16 / +4 | uma volta com bolhas rápidas e lentas, em pétalas |

- Na luta do chefe, cada sopro tem 35% menos bolhas. Com 60 tiros na tela, a bolha não sai.
- **Sombra dos macaquinhos:** ficava enterrada na grama e só aparecia na areia. Agora aparece em todo chão, andando ou atacando.
- Código: `js/tirosDosMobs.js` (desenhos), `estadoSoprando` em `js/mobs.js`, `bolhaDoPeixe` em `js/projeteis.js`, `criarMaterialDeBolha` em `js/bolha.js`, `ALTURA_DA_SOMBRA` em `js/curvatura.js`.

### 9.1.0 Onda mais cedo, cena automática, tiros mais rápidos e limpeza do código (versão 1.1.0, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Sem botão "Próxima onda":** a onda começa sozinha 1,8 s depois de pisar na ilha (eram 3 s).
- **A cena com a macaquinha começa sozinha** quando ele chega a 2,4 m dela. Saiu o botão "Conversar" da ilha dela (o da casa, com os moradores, continua). Com um painel do menu aberto, a cena espera.
- **Olhos dos macaquinhos:** só o brilho de cima.
- **Tiros 40% mais rápidos:** os dos chefes (ritmo 0,75 → 1,05) e os dos bichos e do mar (0,85 → 1,2).
- **Tiros da Tamarutaca sem rastro:** cada soco é um montinho de areia só. A poeira da luva quando bate continua.
- **Código sem uso apagado:** a segunda arrumação das pedras de cada ilha, o Espadão escondido (o golpe com o peixe é igual), os bichos em patrulha, o "imobilizado" com passarinhos e outras sobras. Na abertura, as ilhas do caminho têm agora a mesma arrumação da partida.
- Código: `js/combos.js` (era `js/armas.js`), `js/rastroDoGolpe.js` (era `js/rastroDaArma.js`), `js/arcade.js`, `js/projeteis.js`, `js/telaDeMissao.js`.

### 9.0.85 Macaquinhos mais redondos, loja com cura e bolha, sem Tartaruga (versão 1.0.85, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Macaquinho e macaquinha com 300 triângulos a mais** na pele (864 → 1164). O jogo parte ao meio as arestas mais longe da curva e puxa o ponto novo para fora: a cabeça, os pés e os braços ficam mais redondos. As juntas e as animações não mudam.
- **Olhos dos macaquinhos menores** (~13%) e com os **brilhos menores** (~35%).
- **Loja do Caranguejo-eremita:** só **Cura** (2 pérolas; enche a vida na hora; com a vida cheia não vende) e **Bolha** (2 pérolas; segura o próximo golpe e estoura). Saíram o Bicho, a Mão comprida e a concha girando. A Cura é o único jeito de recuperar vida na partida, fora a Vida extra.
- **A Tartaruga saiu do jogo:** da casa, das conversas, da cena do piquenique e dos créditos. Ninguém mais diz "o que fazer agora".
- **Moreia apanhando:** os olhos saltados nascem nos olhos dela e acompanham a cabeça (ficavam num lugar fixo, fora do lugar ou dentro da boca). O roxo do olho e o galo também.
- **Mobs mais longe uns dos outros:** 2,2 m de folga (era 1 m) e 1,1 m para começar o ataque (era 0,7 m).
- Código: `js/arredondarForma.js` e `js/bolha.js` (novos), `js/rostoDoMacaco.js`, `js/vendedor.js`, `js/moradores.js`, `js/reacoesDosChefes.js`, `js/mobs.js`.

### 9.0.84 Chefe que para 2 s depois do golpe, peixes espalhados, sem escalar e pulo mais alto (versão 1.0.84, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Depois de cada ataque o chefe fica 2 s parado** (tempo de verdade: não encurta nas fases mais rápidas), inclusive depois dos desenhos de tiros. Vale para os 7: a Tamarutaca com a luva presa, a Moreia com a cabeça de fora, o Kraken com a cara no convés depois da cabeçada. Ataques em sequência (caçada da Moreia, emboscadas do Crocodilo, segundo bote do Tamboril) param só no fim. Ele leva o dano normal; a onda de raiva a cada 6 golpes continua valendo.
- **Vida extra levanta com metade da vida** (era a barra cheia).
- **Peixes espalhados:** só 2 atacam de cada vez, com ou sem chefe (eram 3 na onda); os outros esperam em lugares espalhados pela ilha toda e trocam de lugar a cada 4 a 8 s. Guardam 1 m de folga entre si e 1,4 m do chefe, e colados em outro não começam o ataque. Nascem espalhados também. Saiu a roda em volta do jogador (1.0.20).
- **Sem escalar:** andar contra pedra ou coqueiro só para. Dá para **pular para cima das pedras**; nos coqueiros não se sobe mais.
- **Pulo mais alto:** ~3,2 m e 1 s no ar (eram ~2,2 m).
- Código: `criarEstadoRecuperando` em `js/chefes.js`, `js/lugaresDosMobs.js` (novo), `js/mobs.js`, `VELOCIDADE_DO_PULO` em `js/combate.js`. Saiu `js/escalada.js`.

### 9.0.83 Chefe que nunca fica tonto, ilhas em lugar fixo e Abismo mais escuro (versão 1.0.83, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **O chefe não fica mais tonto**, nem depois do golpe físico nem ao bater numa pedra. Acabou também o **dano em dobro**: o golpe com o bicho vale sempre 2 e o bicho jogado, 4. Ele segue atacando sem parar. A onda de raiva (a cada 4 golpes desde a versão 1.1.18; eram 6) continua. O Kraken dá uma cabeçada depois de cada ataque de tiros; na 1ª fase o tentáculo sem vida ainda cai e espera o toque. A Moreia fica esticada 1 s no fim do bote antes de puxar o corpo.
- **Vencer o chefe não cura mais** (a 9.0.82 enchia a vida). Sem banana, não há cura na partida; só a Vida extra levanta com a barra cheia.
- **Nada aumenta a velocidade do ataque:** saiu o poder do peixe na cabeça (25%), que agora é só enfeite, com o ícone dele. A Mão ligeira do vendedor virou **Mão comprida**: só alcança mais longe.
- **Ilhas em lugar fixo:** a escolha entre duas continua, mas os pares, os lados e as pedras são sempre os mesmos (as pedras voltaram a ser sorteadas na versão 1.1.8). Ilha 1: Tropical. Ilha 2: Recife (esquerda) ou Vulcânica (direita). Ilha 3: Gelo ou Abismo. Ilha 4: Mangue ou a que sobrou da ilha 3. Antes da 1ª chegada à macaquinha, sem Abismo nem Mangue: na 3 vêm o Gelo e a que sobrou da 2, e na 4 a última. O vendedor aparece sempre na escolha da ilha 3, à direita; depois dele a escolha se repete com as duas ilhas de luta.
- **Abismo mais escuro** (mudou na 9.2.9): céu, mar e chão quase pretos, e a luz do macaquinho menor (3,4 m; era 4,7). A noite da 4ª fase do Kraken escureceu junto.
- Código: `js/chefes.js`, `LUGAR_DAS_ILHAS` em `js/mapaDaArena.js`, `js/escuridao.js`, `BIOMA_DO_ABISMO` em `js/biomas.js`. Saíram `js/poderesDasRoupas.js` e `js/iconeDoPoder.js`.

### 9.0.82 Chefe que reage sempre, sem proteção ao apanhar, sem Papagaio e sem banana (versão 1.0.82, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **O chefe fica bravo quantas vezes for preciso, tonto ou não:** a cada 6 golpes (a conta só zera depois de 4 s sem apanhar, ou quando ele cai tonto). Tonto, ele acorda, como na 9.0.80. No meio de um golpe, fica vermelho por 0,5 s e solta a mesma onda **sem parar o que está fazendo**. A onda continua sem tirar vida.
- **Sem invencibilidade depois de apanhar** (eram 1,3 s): golpes e tiros seguidos contam todos. O macaquinho não pisca mais ao apanhar. Continuam protegendo só a **Vida extra** (3 s) e o **Escudo** do vendedor (1,2 s). Parado em cima da rachadura quente ou do veneno, o dano vem 1 vez por segundo.
- **Saiu o Papagaio pirata:** a dica antes do chefe, o final e os créditos. O Kraken não prende mais ninguém. A pérola do marco dele fica com quem já tinha.
- **Saíram as bananas que curam:** a de depois do chefe, a bananeira de casa e o Cacho do vendedor. No lugar, **vencer o chefe enche a vida na hora**, e a próxima ilha sobe direto. As bananas do piquenique e das cenas da macaquinha são só enfeite e ficaram.
- **Casa:** a Praia volta a ter grama (a areia da 9.0.81 saiu). O toque de "Toque para começar" não aperta mais os botões Casa e Praça que aparecem embaixo do dedo: a partida abre sempre no centro.
- Código: `irritarChefe`, `golpesAteARaiva` e `PAUSA_QUE_ACALMA` em `js/chefes.js`; `causarDanoNoJogador` em `js/combate.js`; `js/banana.js`; `js/passeioEmCasa.js`. Saíram `js/papagaioNasIlhas.js`, `js/frutas.js` e `js/bananeira.js`.

### 9.0.81 O peixe não gasta nem cai, tamanho cheio e a praia de areia (versão 1.0.81, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Sem limite de golpes:** o bicho da mão não gasta, não fica vermelho e não explode mais (a durabilidade da 9.0.13 saiu). Só sai da mão jogado, ao virar roupa ou quando o jogador perde a partida. Jogado no inimigo, continua explodindo.
- **Levar golpe não derruba mais o bicho**, seja de bicho ou de chefe. Com a Vida extra ele também continua na mão.
- **Saiu a melhoria Pegada firme**, que perdeu a função. As pérolas gastas nela voltam sozinhas.
- **Peixe do mesmo tamanho no chão e na mão.** Desde a 1.0.72 ele era 30% menor solto e crescia ao ser pego. O alcance do ataque voltou junto: começa a 1,7 e pega a 1,6 (era 1,25 e 1,12), antes do aumento geral dos bichos.
- **Praia de areia em casa:** a parte do meio não tem mais grama; o macaquinho começa a partida na areia. A grama fica na Casa e na Praça.
- Código: `js/mobPego.js`, `REGRAS_DO_PEIXE` em `js/mobs.js`, `criarManchaDeGrama` em `js/ilhaDeCasa.js`. Saiu `js/desgasteDoBicho.js`.

### 9.0.80 Só o peixe, mais vida na ostra e o chefe bravo (versão 1.0.80, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **O único bicho do jogo é o Peixe.** Saíram Caranguejo, Polvo, Água-viva e Arraia (contra, na mão, jogados e de roupa), as duplas, os bichos dourados e as 2 gaiolas de depois do chefe. O Kraken cospe peixes. **Fica a gaiola do prisioneiro.** Depois do chefe: ostra (se houver pérola), prisioneiro (se houver), banana e passagem.
- **A primeira ilha é sempre a Tropical**, com a Tamarutaca. As outras continuam sorteadas.
- **Melhorias da ostra:**

| Melhoria | Efeito | Níveis | Preço de cada nível |
|---|---|---|---|
| Mais vida | +2 na barra (de 10 até 22) | 6 | 1, 2, 3, 4, 5 e 6 |
| Vida extra | perdeu, levanta com a vida cheia: 1 vez por partida em cada nível | 2 | 4 e 6 |
| Pegada firme | o bicho da mão aguenta +2 golpes | 2 | 1 e 2 |

- Saíram Abraço que cura, Isca cheirosa, Pés ligeiros e Casca grossa. **As pérolas gastas nelas voltam sozinhas.** Saíram os marcos "Capture 4 tipos" e "Capture todos os tipos"; quem já tinha fica com as pérolas. As capturas antigas continuam contando nos outros marcos.
- **O chefe fica bravo (os 7):** tonto, no **6º golpe seguido** (sem parar 2 s) ele acorda. Fica vermelho e treme por **0,5 s**, ruge e solta uma **onda no chão** (11 m/s, 9 m) que joga o jogador a 8,8 m **sem tirar vida e sem derrubar o bicho da mão**. No ar, a onda passa por baixo. Se o 6º golpe acaba a fase, vem só a fúria de sempre.
- **Sala de testes:** "Deixar bravo" (com o chefe tonto).
- Código: `js/raivaDoChefe.js` (o vermelho e a onda), `ESTADO_BRAVO` e `GOLPES_ATE_FICAR_BRAVO` em `js/chefes.js`, `js/anelDeOnda.js`, `empurrarJogador` em `js/telaDeMissao.js`, `js/melhorias.js`, `PRIMEIRA_ILHA` em `js/mapaDaArena.js`.

### 9.0.79 Chefes mais fortes e limpeza dos modelos antigos (versão 1.0.79, pedidos do dono; vale mais que as seções abaixo onde discordar)
- **Dano dos chefes, o dobro** (a barra tem 10): cada tiro, mancha de veneno ou espinho da chuva tira **2** (era 1); cada golpe com o corpo, onda ou tentáculo tira **4** (era 2). Tiros dos bichos e do mar (1), bichos (2) e chão quente (1) ficam iguais.
- **O golpe do chefe joga longe:** de 7,9 a 9,9 m (era 3 a 5,5 m) e mais alto. Na beira da ilha o voo se desvia ao longo da praia, até 90 graus, em vez de travar na água. Os tiros continuam dando só um pulinho, e o convés que quebra joga como antes.
- **O rosto vira com os golpes, nos 7 chefes:** no aviso ele se arma para um lado; no golpe, chicoteia para o outro e desce o queixo. A cada tiro ou soco também vira; na batida de um tentáculo (Kraken) ou do rabo (Moreia), olha para ele. Entre os golpes, segue o jogador. O Peixe-leão e o Tamboril não têm pescoço: viram o corpo. Só desenho: mira e área dos golpes não mudam.
- Código: `js/rostoDoChefe.js`; `VOO_MINIMO` e `VOO_A_MAIS` em `js/chefes.js`; `GOLPES_DO_ACERTO_DO_CHEFE`, `GOLPES_DO_TIRO_DO_CHEFE` e `desviarDoMar` em `js/telaDeMissao.js`.
- **Limpeza (nada muda no jogo):** saíram as sobrancelhas coladas (`caraDeMau.js`) e o dobro de lados dos bichos (`montarComMaisLados` e `anelPorPontos`): só os modelos antigos usavam.
- A volta do Sapo saltador, da Estrela-do-mar e do Cavalo-marinho, combinada aqui, caiu na 9.0.80: só o Peixe fica.

### 9.0.78 Bichos ilustrados (versão 1.0.78, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Só o visual:** Caranguejo, Polvo, Água-viva e Arraia trocaram de modelo; o Peixe ganhou escamas menores e um pouco de detalhe, com o mesmo olho. Regras, dano, alcance, colisão, ataques e poses são os mesmos.
- **A Água-viva não tem rosto**, de propósito.
- **Sapo saltador, Estrela-do-mar e Cavalo-marinho** continuam fora do jogo (9.0.76).
- Código: `js/bichoPintado.js` (kit), `js/caranguejo.js`, `js/polvo.js`, `js/aguaViva.js`, `js/arraia.js`, `js/peixeDesenho.js`, `js/desgasteDoBicho.js`. Detalhes no MODELAGEM 5.1.

### 9.0.77 Casa em 3 partes e a ilha da macaquinha (versão 1.0.77, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Casa em 3 partes:** Casa (esquerda), Praia (meio) e Praça (direita). A partida abre na Praia, que tem a ostra das Melhorias e a saída para a ilha 1.
- **Catálogo na barra que abre embaixo**, ao lado do Arrumar (só em casa). O livro no toco saiu.
- **Enfeites já postos** mudam junto com a parte deles; num lugar ocupado, vão para o mais perto (até 5 m); sem lugar, voltam para guardados, sem custo.
- **Ilha da macaquinha:** casinha, gramado com flores e cerca, e o piquenique sempre montado, com o sol descendo no mar atrás. A passagem até ela é reta. É a mesma ilha da abertura.
- **Ele chega andando livre**, com o joystick, sem barra de vida e sem luta; o bicho vestido sai. A chegada e o tempo já contam ao pisar na ilha. A menos de 2,4 m dela a cena começa sozinha (versão 1.1.0; antes, um botão **Conversar**).
- **Beijo novo** (no lugar do antigo, em que o corpo inteiro tombava): sentados na toalha, dão as mãos e se olham; só a cabeça e um pouco do tronco chegam perto, de olhos fechados, com o sol encostando no mar e corações. Vale na 1ª chegada, no final verdadeiro (os amigos assistem) e no piquenique em paz. As outras cenas são as mesmas, agora na ilha nova.
- **Sala de testes:** "Ilha da macaquinha", Cena 1 a 6.
- Código: `js/ilhaDaMacaquinha.js` (ilha), `js/cenasDeChegada.js` (`namorar`), `js/porDoSol.js`, `js/telaDeMissao.js` (`passearNaIlhaDela`), `js/ilhaDeCasa.js`, `js/gradeDosEnfeites.js` (`levarParaATresPartes`).

### 9.0.76 Limpeza do código (versão 1.0.76, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Saíram de vez** (estavam no código sem aparecer no jogo): Sapo saltador, Estrela-do-mar e Cavalo-marinho com as bolhas dele; o chute dos bichos; o mergulho e o lançador; segurar para jogar o bicho (hoje é deslizar para baixo); as frutas Coco, Pimenta e Maracujá (a Banana fica); missões completas, bonecos e armadilhas; os desenhos antigos do chão.
- **Saíram as ferramentas** de modelos do Blender (`.glb`) e o visualizador de combos. O visualizador de modelos fica.
- **Catálogo com 5 bichos:** Peixe, Caranguejo, Polvo, Água-viva e Arraia. "Complete o catálogo" e "todos os tipos" contam só esses.
- **Save de antes da versão 1.0.3** (formato menor que 21) não é mais convertido: o jogo recomeça e guarda uma cópia do antigo.
- **Ficam:** o Espadão escondido e os combos dele (é assim que o peixe bate), o rastro da arma e a escalada.

### 9.0.75 Ouro de metal, vagas dos bichos e limpezas (versão 1.0.75, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Ouro de metal:** bichos raros, a roupa deles, a estátua e as peças de ouro dos enfeites brilham como metal (`js/dourado.js`): um reflexo inventado no shader, sem luz nem textura nova. Olhos, bochechas e rosto não são de metal. Gastando na mão, o ouro fica em brasa.
- **Duas vagas, mão e cabeça:** as regras estão no ROGUELITE 5.1 e 5.3. Com as duas cheias, o toque só ataca, e a gaiola do raro só balança; o objetivo avisa "Sem vaga: jogue o bicho da mão!". A troca vale a até 2 m da borda do tonto.
- **Câmera lenta a cada 3 golpes seguidos** (3º, 6º, 9º...), em chefe, tentáculo e bicho: 0,35 s, a 22% da velocidade, sem zoom. A conta recomeça depois de 2 s sem acertar ou quando ele apanha. Um golpe que pega vários conta 1; choque, beliscão e raio não contam. A do fim da fase continua (0,75 s, com zoom).
- **Saíram:** as roupas de enfeite (baú do quarto, loja, as 2 do vendedor: 9.0.54 e 9.0.59), o sangue, o dente que voava no fim da fase e a melhoria Força dos bichos (9.0.33). As pérolas gastas nas roupas e na Força voltam sozinhas. As roupas de bicho continuam.
- **Arrumar** fica na barra do menu, ao lado de Configurações, só em casa (na ilha e no quarto).

### 9.0.74 Macaquinho e macaquinha de uma pele só (versão 1.0.74, modelo enviado pelo dono; vale mais que 9.0.43 e 4.3 no visual)
- O corpo virou uma pele só, que dobra nas juntas. Forma, cores, mãos e expressões estão no MODELAGEM.md, seção 4.
- **Novo no visual:** máscara em coração, uma orelha mordida (só ele), rosto animado (pisca, olha para os lados, a boca mexe).
- **Não mudou:** regras, dano, colisão, controles, animações e lugar das juntas.
- **Ajustes nas roupas:** a tira e a borda da máscara de mergulho ficam para fora da cabeça; a aba do chapéu de palha subiu 3 cm, por causa das orelhas; na tiara do caranguejo o topete some.
- **Estátua dourada:** guarda as juntas da pele e tem o rosto parado (não pisca).

### 9.0.73 Duplas e bichos raros (versão 1.0.73, pedido do dono; vale mais que as seções abaixo onde discordar)
- As regras e as tabelas estão no ROGUELITE 5.2 e 5.3. Aqui, os números.
- **Dano das duplas:** 1 no bicho comum e **0,5 no chefe e nos tentáculos** (o dobro se tonto), por golpe ou, no rastro, por segundo. Um golpe com o bicho tira 2 do chefe. Esse dano não gasta o bicho da mão nem conta para o raio.
- **Rastro:** só no chão; pega quem estiver a até 0,45 m da linha. O chefe no meio de um pulo não pisa nele.
- **Nome da dupla:** 1,5 s, no alto. O ícone do poder ganha um círculo com o bicho da mão.
- **Gaiolas:** caem depois da ostra e do prisioneiro, e a partida espera a escolha. O tipo do raro que ele já veste não é sorteado. Com um bicho na mão, o toque abre a gaiola da frente sem gastar o bicho.
- **Dourado:** as mesmas formas em tons de ouro; olhos, branco e bochechas ficam. O ícone ganha "x2" e borda dourada. O raro continua dourado na mão e no chão, até sumir.
- **Sala de testes:** "Vestir dourado", as 3 duplas e "2 gaiolas".
- Código: `js/duplas.js`, `js/rastroEletrico.js`, `js/gaiolasDosRaros.js`, `js/dourado.js`, `js/brilhosDourados.js`; os números dos poderes em `js/poderesDasRoupas.js`.

### 9.0.72 Bicho na mão e bicho de roupa (versão 1.0.72, pedido do dono; vale mais que as seções abaixo onde discordar)
- A regra e a tabela dos 5 bichos estão no ROGUELITE 5.1. Aqui, os números.
- **Trocar:** toque com um tonto a até 2 m da borda dele (3,5 com o polvo vestido), de qualquer lado. Mais longe, o toque ataca. O jogo não para. O bicho lembra dos golpes que já gastou, na mão ou de roupa.
- **Volta para a mão:** 0,4 s depois de jogar o bicho ou de ele explodir gasto. Pegou outro antes, a roupa fica.
- **Vestir:** o bicho pula na cabeça (0,26 s), "puf", e a roupa cresce (0,34 s).
- **Arremessos** (todos tiram 4 do chefe, estouram os tiros e deixam o bicho comum tonto):
  - Peixe: segundo alvo a até 5 m, com o mesmo golpe.
  - Caranguejo: 1 beliscão por segundo, 4 vezes, 1 de dano cada no chefe ou tentáculo; o bicho comum só não acorda.
  - Polvo: quem estiver a 2,5 m fica lento 3 s: bichos a 50%, chefes a 75%. Os tiros não mudam.
  - Água-viva: todos a até 3 m levam o golpe.
  - Arraia: na volta, 2 em cada um a até 1,1 m do caminho; explode ao lado do macaquinho, sem machucar.
- **Poderes:** o caranguejo segura também o arranhão dos tiros, e o bicho da mão não cai; tirar a roupa e pôr de novo não encurta os 20 s. A água-viva conta 1 por ataque que acerta; o raio vale 1 golpe com bicho e, se o alvo já está tonto, procura outro a até 5 m. Com a arraia, a descida do pulo é de no máximo 3 m/s.
- **Ícone** redondo em cima da barra de vida, à esquerda; o anel mostra os 20 s do caranguejo e os 5 golpes da água-viva.
- **Guarda-roupa:** a roupa de bicho esconde a peça da cabeça; a arraia, também a do corpo. Voltam quando ela sai. Na loja do vendedor, a peça que ele experimenta aparece.
- **Peixe inimigo 30% menor**, com o alcance do golpe junto; na mão, o tamanho de sempre.
- **Contorno do macaquinho** também quando um chefe, bicho ou tentáculo o cobre.
- **Sala de testes:** "Vestir" e "Tirar a roupa".
- Código: `js/bichoDeRoupa.js` (vestir e trocar), `js/poderesDasRoupas.js`, `js/arremessosDosBichos.js`, `js/roupasDeBicho.js` (os modelos), `js/iconeDoPoder.js`, `js/raios.js`.

### 9.0.71 Chefes com mais vida e o bicho que estoura tudo (versão 1.0.71, pedido do dono; vale mais que as seções abaixo onde discordar)
- **Vida dos chefes: 50% a mais.** 104, 116, 128 e 140 nas ilhas 1 a 4 (eram 69, 77, 85 e 93). Kraken 180: 4 tentáculos de 15 e 4 fases de 30 (era 120). Continuam sem invencibilidade (1.0.64) e tontos levam o dobro.
- **O bicho arremessado sempre machuca:** 4, ou 8 se o chefe estiver tonto (o golpe ainda para no fim de cada fase).
  - Com o chefe na frente do macaquinho, o bicho vai nele, mesmo com outros bichos no caminho (antes, só se estivesse tonto).
  - Se o chefe, ou um tentáculo, se esconder com o bicho já no ar, o dano conta.
  - O Crocodilo na lama leva quando os olhos aparecem; não sai de lá, a não ser que acabe a fase.
  - Não vale para a Moreia dentro do buraco nem para o Kraken fora de alcance.
- **O estouro:** um anel claro sai de onde o bicho bateu (30 m/s) e cada tiro estoura quando ele passa, com clarão, respingos da cor do tiro e um "pop". Os tiros param de machucar na hora. Estouram também os que caem do céu (espinhos, estalactites, lama, nanquim), as bolotas de veneno no ar e a onda grande do soco-canhão. O anel do terremoto e a poça de veneno não são tiros: ficam.
- Código: `js/estouroDosTiros.js`; `estourarComBicho` em `js/projeteis.js`, `estourar` em `js/chuvaDoChefe.js`, `estourarExtras` na ficha de cada chefe.

### 9.0.66 Tamarutaca: um soco, uma onda (versão 1.0.66, pedido do dono; vale mais que as seções abaixo onde discordar)
- Pedido do dono: "Faça as bullets da Tamarutaca ficarem da mesma aparência que o soco-canhão, mude a luta de chefe para que ela combine com esses ataques como se cada bullet fosse a Tamarutaca que socou".
- **O tiro** é uma onda de areia pequena (tipo `ondaDeAreia` em `js/projeteis.js`; a nuvem saiu): corre rente ao chão com um rastro. Tira 1. **Dá para pular por cima.** A onda grande do soco-canhão continua maior, mais rápida e tira 2.
- **A regra:** cada onda sai de um soco, da luva que bateu, para onde ela olha. Nada mais sai em leque ou roda de uma vez.
- **Golpes** (lista no ROGUELITE 4.1): um-dois com uma onda por soco; 2 socos (3 da fase 2 em diante) antes do canhão; 1 soco se a investida frear sem bater; 8 socos girando depois do anel do terremoto; o paredão é montado onda por onda (9 ondas e um buraco de 2 lugares, 3 muros) e empurrado de uma vez; o temporal varre a ilha 3 vezes, 8 socos em cada.
- **Avisos próprios:** paredão agachada de braços abertos; temporal com as duas luvas para trás.
- Código: `js/socosDaTamarutaca.js` (apagado na 1.2.13); `soltarParado` e `empurrarParados` em `js/projeteis.js`.

### 9.0.65 Mira automática de volta, só de perto (versão 1.0.65, pedido do dono; vale mais que as seções abaixo onde discordar)
- Pedido do dono: "Faça a mira automática voltar ao que era antes mas diminua o raio do efeito pra quando estiver mais perto".
- **Começa a mirar a 2 m** da borda do alvo (era 3,5; o tapa, 4,5) e **solta passando de 3 m** (era 5). Mirando: o corpo fica de frente para o alvo, o joystick anda de lado ou de costas, os ataques saem nele e a câmera o enquadra.
- **Fora desse raio** vale a regra da 1.0.64: ataca para onde olha, e o bicho jogado vai em quem está na frente.
- **Chefe:** só entra na mira com um bicho na mão (de mãos vazias, os bichos). Tonto e perto, ganha dos bichos.
- O chefe sem invencibilidade e os tiros da 1.0.64 continuam.

### 9.0.64 Sem mira, chefe sempre vulnerável e tiros mais espaçados (versão 1.0.64, pedido do dono; vale mais que as seções abaixo onde discordar)
- Pedido do dono: "Remova mecânica de travar mira, o personagem ataca na direção que estiver olhando / Remova invencibilidade do chefe / Faça os tiros mais espaçados e um pouco mais devagar".
- **Sem mira:** o corpo olha sempre para onde o joystick manda; parado, continua olhando para o último lado. Nenhum ataque vira o corpo sozinho. A câmera só enquadra o chefe (e a gaiola), nunca um bicho.
  - **Tapa:** pega quem está até 50° para cada lado da frente (encostado, até 90°). Com alguém perto mas fora da frente, sai um tapa no vazio; sem ninguém perto, ele bate no peito.
  - **Golpe com o bicho:** sai para a frente. Salto e deslize medem a distância pelo inimigo que está na frente (40° para cada lado).
  - **Bicho jogado:** vai no inimigo mais perto que está na frente (35° para cada lado, até 14 m); um chefe tonto na frente ganha dos bichos. Ninguém na frente: vai para o mar.
  - **Gaiola:** também é preciso olhar para ela.
- **Chefe sem invencibilidade:** perde vida a luta toda, também na fúria entre as fases (só não acaba a fase nova durante a cena). Saíram a barra cinza, o "tim" e o bicho quicando nele. **Tonto, tudo continua valendo o dobro.** O golpe ainda para no fim de cada fase. Só não dá para acertar quem está escondido (Moreia no buraco, Crocodilo na lama, a cabeça do Kraken na fase 1).
- **Tiros:** cerca de **15% mais lentos** (chefes 0,9 → 0,75; bichos e mar 1 → 0,85) e com **mais espaço**: cerca de um quarto a menos em cada leque, roda e fileira, vãos maiores e mais tempo entre uma leva e outra.

### 9.0.63 Splash de volta, sem textos no meio da tela e sala de testes (versão 1.0.63, pedido do dono; vale mais que as seções abaixo onde discordar)
- Pedido do dono: "Ele não está mais mostrando o splash quando entra e sai da água / Faça uma debug room / Remova as mensagens de texto que aparecem no meio da tela tipo quando o chefe se irrita".
- **Splash:** o espirro d'água saía pequeno e muitas vezes fora da tela, e o primeiro bicho de cada leva não espirrava. Agora quem pula do mar ou cai nele usa **um pedaço de mar que a câmera mostra** (`js/marNaTela.js`): bichos da onda e do chefe, bicho jogado no mar e chefe derrotado. Tamanhos: bicho saindo 1,4 (era 0,7), caindo 1,8 (era 1), macaquinho 2,2 (era 1,4), chefe 3 (era 2,2). A coroa de água dura 1,1 s (era 0,85).
- **Sem textos no meio da tela:** saíram todos ("ELE FICOU FURIOSO!", "HORA DE BATER!", "ONDA!", "DERROTADO!", "+1 PÉROLA!", "VIDA EXTRA!"...) e a contagem "Onda 1 em 3". Ficaram a tabuinha do canto, o botão Próxima onda, os números do dano, os nomes nas cenas de apresentação e a placa de pérola ganha, no alto. Jogar o bicho no chefe invencível sem alcance: ele fica na mão e toca o "tim".
- **Sala de testes** (`js/salaDeTestes.js`): em **Configurações → Sala de testes**. Uma ilha sem ondas com o botão **Testes**: soltar 1 ou 5 de qualquer bicho (os que estão fora das ilhas também), pôr na mão, jogar todos no mar; ir para a ilha de qualquer chefe, começar a luta, deixar tonto, passar de fase; invencível, câmera lenta, encher a vida, cair no mar; ver o modelo 3D. Com o painel aberto o jogo espera. **Nada lá vai para o save.** Decidir antes de publicar se o botão continua no menu.

### 9.0.62 Casa maior, macaquinho parado embaixo e sem costelas (versão 1.0.62, pedido do dono; vale mais que 9.0.53 e 9.0.56 onde discordar)
- Pedido do dono: "Remova as costelas à mostra dos modelos 3D que têm / Na área hub, quando toca em algum item o macaquinho vai até o lugar, remova essa parte e deixe ele apenas embaixo / Faça a casa do macaquinho maior e deixe ele andar por ela normalmente".
- **Costelas** saíram do peixe, da Foca-leopardo (com a ferida), do Peixe-leão, da Tamarutaca e da Moreia. Os bichos não têm mais ossos à mostra. O esqueleto de baleia da ilha do Abismo é cenário e ficou.
- **Arpões e feridas abertas** saíram dos chefes (versão 1.0.69, pedido do dono); cicatrizes, cracas, verrugas e cordas ficaram.
- **Cores dos chefes** (versão 1.0.70, pedido do dono): as cores vivas dos arquivos que o dono mandou, na forma aprovada na 1.0.69 (MODELAGEM 6.1).
- **Na ilha de casa**, tocar numa coisa usa ela **na hora**; o macaquinho não vai até lá, fica embaixo, na trilha. Deslizar ainda leva ele para a parte vizinha.
- **Casa por dentro:** 9,4 × 8 m (era 5,4 × 5,2), com duas janelas. Lá dentro ele anda com o **joystick** e a câmera segue. Móveis, baú e paredes seguram; em tapete ele pisa. **Sair:** pelo botão ou pisando no capacho. **Arrumar** é um botão fixo; Roupas continua no baú.
- **Grades do quarto:** chão 18 × 14, parede 36 × 8, teto 18 × 14. O que já estava arrumado continua no meio, encostado na mesma parede (`quartoEhGrande`, no save). Ao arrumar, a vista anda para os lados.

### 9.0.61 Peixe, só ele no mapa, câmera bem perto e sem tutoriais (versão 1.0.61, pedido do dono)
- Pedido do dono: "Remova tutoriais, aproxime bem mais a câmera quando o chefe estiver vulnerável, diminua um pouco os olhos esbugalhando quando o chefe apanha, troque o peixe-espada por um peixe normal que fica se debatendo e faça o peixe normal grotesco como os chefes / Faça apenas o peixe entrar no mapa por enquanto".
- **Peixe** (`js/peixe.js`) no lugar do peixe-espada: um peixe comum fora d'água, deitado de lado, que se dobra e pula sem parar, trocando de lado. Aviso: **se dobra todo, tremendo, de boca aberta**. Ataque: **se debate** varrendo a frente, 2 vezes, espirrando **escamas** (eram cortes de água). Na mão: o macaquinho bate com ele, seguro pelo rabo. As capturas do peixe-espada no catálogo passam para ele.
- **Visual novo do peixe (versão 1.0.69, arquivo do dono):** peixe de desenho animado, azul com nadadeiras douradas, no lugar do cinza e grotesco. Só o visual mudou: regras, dano, colisão e tempos são os mesmos (MODELAGEM.md).
- **Contorno do peixe (versão 1.0.70, pedido do dono):** preto, da mesma grossura do contorno do macaquinho. O modelo grotesco antigo foi apagado.
- **Só o peixe entra no mapa, por enquanto:** nas ondas, nas lutas dos chefes, na cuspida do Kraken e no bicho do vendedor. O código dos outros continua; para um voltar, pôr o nome dele em `TIPOS_NO_MAPA` (`js/arcade.js`). No catálogo eles aparecem como "Fora das ilhas por enquanto"; os marcos que pedem vários tipos esperam a volta deles.
- **Câmera no chefe tonto:** começa a chegar a **9 m** (eram 5,5), fica cheia a 2,5 m (era 1,4) e para bem mais perto. Com o jogador do outro lado do chefe, ela sobe e olha de cima (`js/camera.js`).
- **Olhos esbugalhados:** crescem **0,42** (eram 0,72) e saltam menos para fora.
- **Tutoriais** saíram (5.4).

### 9.0.60 Tonto só depois de um golpe físico (versão 1.0.60, pedido do dono; vale mais que 9.0.57 e 9.0.58 onde discordar)
- **Só um golpe com o corpo deixa o chefe tonto.** A conta continua (2 golpes na fase 1; 2 ou 3 nas outras), mas o último dela é sempre um golpe físico. Depois de um ataque só de tiros ele nunca fica tonto.
- Passando de **6,5 s** atacando (eram 9), o próximo golpe já é o físico.
- A tontura vem **na hora** em que o golpe acaba. Bater a cabeça em pedra, árvore ou planta continua valendo sempre.
- **Os tiros não somem mais quando ele fica tonto:** seguem o caminho deles até bater em algo ou cair no mar, e ainda machucam. Só somem quando um bicho jogado os estoura, quando uma fase acaba ou quando ele é derrotado.

| Chefe | Golpes físicos |
|---|---|
| Tamarutaca | um-dois, soco-canhão, investida, terremoto |
| Moreia | bote (e a caçada, que é de botes) |
| Peixe-leão | investida |
| Foca-leopardo | deslize, mordida (de perto) |
| Tamboril | bote, mordida da isca, bote do apagão |
| Crocodilo-marinho | emboscada (uma só quando é a que o deixa tonto), giro da morte |
| Kraken | **cabeçada** (nova) |

- **Cabeçada do Kraken** (fases 2 a 5): ergue a cabeça por 1,2 s; uma **sombra vermelha** no convés segue o jogador por 0,8 s e trava. Bate a cara ali (tira 2 de quem estiver na sombra) e já fica tonto, de cara no convés. Vem depois de cada ataque de tiros. A quebra do convés não o deixa tonto.
- Código: `ehFisico` nos estados e `precisaDeGolpeFisico` em `js/chefes.js`; `ESTADO_CABECADA` em `js/kraken.js`.

### 9.0.59 Ilha do vendedor e Papagaio nas ilhas (versão 1.0.59, pedido do dono; vale mais que 9.0.40 e 9.0.53 onde discordar)
O **Caranguejo-eremita** ("o caracol") e o **Papagaio pirata** não moram mais em casa: depois de soltos da gaiola, só se encontram nas ilhas. Pelicano e Lontra ficam em casa.
- **Quando a ilha do vendedor aparece:** em cada escolha entre duas ilhas, 1 em 3, no lugar de uma delas (de qualquer lado; a placa diz VENDEDOR). No máximo uma vez por partida, escolhida ou não. Antes do Kraken e da macaquinha não há escolha, então nunca.
- **Não conta na progressão:** sem onda, chefe, ostra ou banana, e o número da ilha não muda. Depois dela sobem duas ilhas de luta. Elas começam a subir 1 s depois de fechar a loja, ou 7 s depois de chegar, se ela não for aberta. Dá para voltar à loja até sair da ilha.
- **Loja:** perto da barraca aparece o botão **Ver a loja**; o jogo espera. Ajudas, que valem só até o fim da partida:
  - **Cacho (2 pérolas):** fica guardado; com 3 ou menos na barra, ele come sozinho e a vida enche. (A banana do chefe já enche a vida antes da escolha, por isso o cacho não é comido na hora.)
  - **Bicho (1):** um bicho das ilhas até ali, já na mão. Não conta como captura.
  - **Escudo (2):** uma concha gira em volta dele e segura o próximo golpe inteiro, sem soltar o bicho da mão.
  - **Mão ligeira (2):** tapa 1,5 vez mais rápido e com 1,3 m a mais de alcance.
- **Roupas só dele** (saíram na 1.0.75)**:** Chapéu de concha (5) e Casco de caracol (6). No baú do quarto aparecem como "Só no vendedor" até serem compradas.
- **Pérolas gastas em ajudas não voltam** (save: `perolas.gastasNoVendedor`).
- **O que está guardado** (vida extra, cacho, concha) aparece em cima da barra de vida.
- **Papagaio:** em 1 de cada 3 ilhas, entre a onda e o chefe (no navio, antes do Kraken), pousa perto do macaquinho, conta a dica daquele chefe num balão por 6 s e vai embora. O jogo não para, e o chefe espera.
- **Teste:** `index.html?ilhas=tropical,vendedor` traz o vendedor na primeira escolha, mesmo preso.
- Código: `js/vendedor.js` (regras e preços), `js/ilhaDoVendedor.js` (barraca e concha), `js/telaDoVendedor.js`, `js/papagaioNasIlhas.js`; o sorteio é `js/mapaDaArena.js`.

### 9.0.58 Kraken em 5 fases (versão 1.0.58, pedido do dono; vale mais que 9.0.55, 9.0.50, 9.0.49 e 9.0.38 onde discordar)
Golpes e avisos no ROGUELITE.md 4.3. O ciclo, as caretas e a barra são os dos outros chefes (9.0.57). Só dele:
- **Vida 120:** 4 tentáculos de 10 e 4 fases de 20 (era 140 em 3 partes). Com o ciclo novo a luta ficava longa demais; assim fica em 2 a 3 minutos.
- **Cansa sempre depois de 2 golpes** e fica tonto **5 s** (os outros, 4): é preciso atravessar o convés até ele. Tonto, cai de cara no convés.
- **O primeiro ataque de cada fase é o novo dela.** Fica 3% mais rápido a cada fase.
- **Fase 4:** a noite é a do Abismo (`escuridao.js`); clareia quando a fase acaba, e também se ele cair ou o jogador perder.
- **Bicho jogado nele invencível:** quica e cai tonto dentro do navio, estourando os tiros; do fundo do navio (mais de 14 m) não sai da mão. Tonto, o bicho chega nele de qualquer lugar.
- **Caretas:** galo na fase 3 e olho roxo na 4. O último tentáculo e o fim de cada fase têm câmera lenta.
- **Todos os chefes (pedidos do dono, na mesma versão):**
  - **Saiu o brilho dourado** (pele, contorno, anel e faíscas). Invencível, o que mostra é a **barra cinza** e o "tim" do golpe que quica; tonto, as estrelinhas.
  - **Zoom no chefe tonto:** a câmera desce e chega perto conforme o macaquinho se aproxima (começa a 5,5 m do corpo, cheio a 1,4 m) e gira até 0,55 radiano para ele não tapar a cara do chefe. Fica perto também na câmera lenta do fim da fase, e volta quando o chefe acorda (`js/camera.js`).
  - **O chefe tonto vira a cara** para o jogador, sem dar as costas para a câmera (menos a Moreia, presa no buraco, e o Kraken, que já cai de frente).
  - **Olhos saltados menores:** cerca de um quarto a menos.
- Código: `js/kraken.js`, `js/tentaculosDoKraken.js`; `vidaPorFase` e `passarDeFase` em `js/chefes.js`.

### 9.0.57 Chefes em 3 fases e caretas (versão 1.0.57, pedido do dono; vale mais que 9.0.55, 9.0.50 e 9.0.39 onde discordar)
Vale para os 6 chefes das ilhas. O **Kraken** entrou na 1.0.58 (9.0.58).

**O ciclo de cada fase**
1. **Atacando:** invencível. A barra fica **cinza** (o brilho dourado saiu na 1.0.58). Golpe ou bicho jogado **quica** com um "tim": o bicho cai **tonto no chão**, pronto para pegar de novo, e ainda **estoura os tiros** da tela. Na primeira vez da luta aparece "ESPERE ELE CANSAR!".
2. **Cansou:** depois de **2 golpes** na fase 1 e de **2 ou 3** nas outras; passando de **9 s** atacando, cansa no fim do golpe em que está. Bater a cabeça em pedra, árvore ou planta o deixa tonto na hora.
3. **Tonto 4 s** (4,8 s se bateu a cabeça): os tiros estouram, as estrelinhas giram. **Só aqui perde vida.** Com um bicho na mão, a mira vai para ele.
4. **Susto** (0,55 s): acorda de olhos arregalados, dá um pulinho e volta a atacar.

**Fases:** cada uma é **um terço** da vida (69, 77, 85 e 93, iguais); a barra é dividida em 3 pedaços e o golpe não passa de um pedaço para o outro. Entre elas, fúria de 1,4 s. A 3ª fase é 8% mais rápida que a 2ª. O bicho jogado não cancela mais ataques.

| Chefe | Golpe novo da 3ª fase | Como se escapa |
|---|---|---|
| Tamarutaca | **Temporal de socos:** 10 socos no ar, um de cada lado, soltando nuvens | andando de lado, entre as nuvens |
| Moreia | **Vulcões do covil:** os buracos cospem brasas, um depois do outro | longe do buraco que fumega |
| Peixe-leão | **Jaula de espinhos:** fileiras cruzam a ilha de lado e de comprido | entre as fileiras |
| Foca-leopardo | **Nevasca:** vento de bolas de neve de um lado só, com cacos dela | pelos vãos |
| Tamboril | **Carrossel de luzes:** rodas que giram para um lado e para o outro | girando junto |
| Crocodilo-marinho | **Redemoinho de lama:** 4 braços que giram e, no meio, voltam | acompanhando o braço |

É sempre o primeiro ataque da 3ª fase; depois volta de vez em quando.

**Caretas:** cada golpe vira a cara para o lado contrário do anterior, amassa a bochecha, abre a boca, solta baba, e os **olhos saltam** com a pupila miudinha. Golpes seguidos na mesma tontura dão caretas maiores e som mais agudo. O golpe que acaba uma fase tem **câmera lenta** e um **dente voando**. A cara incha: um **galo** na fase 2, um **olho roxo** na 3.

- **Câmera:** sempre no chefe. **Bichos:** outros 3 pulam do mar depois de 2,5 s sem nenhum (eram 4 s).
- Código: `js/chefes.js` (ciclo, fases, cansaço), `js/reacoesDosChefes.js`, `js/golpesDaFaseFinal.js`.

### 9.0.56 Decoração em grade (versão 1.0.56, pedido do dono; vale mais que 9.0.45 e 9.0.53 onde discordar)
- **Botão "Arrumar"** na ilha de casa (em cima da barra das partes) e dentro da casa. Vale desde o começo do jogo; o "Decorar" da Lontra abre a mesma tela. Loja e arrumação são uma tela só.
- **Quadradinhos claros** mostram onde dá para pôr. **Arrastar** um enfeite: ele encaixa na grade; **verde** cabe, **vermelho** não cabe (ao soltar, volta para onde estava). Arrastar o chão anda pela ilha; levar o enfeite até a beira da tela também.
- **Girar** (quartos de volta; só no chão) e **Guardar**. Tocar num cartão "Guardado" põe o enfeite de volta.
- **Vários ao mesmo tempo:** tudo o que é dele pode ficar à vista, se couber. Um enfeite ainda não comprado aparece para experimentar e some ao fechar.
- **Quatro grades:** ilha (1 m), chão do quarto (0,5 m; tapetes ficam embaixo dos móveis), parede de trás (0,25 m) e teto (0,5 m).
- **Não se põe nada** na trilha, na porta, na passagem, em cima dos moradores (mesmo dos que ainda não foram soltos), da ostra e do baú, e no pedaço do quarto por onde ele anda.
- **Jardim:** cada compra vale **3 canteiros** soltos. **Telhado e varal** continuam fixos.
- **Save:** `decoracao.arrumados`. O que já estava montado começa no lugar livre mais perto de onde estava.
- Código: `js/gradeDosEnfeites.js` (contas), `js/arrumadorDeEnfeites.js` (mostrar e arrastar), `js/telaDeDecoracao.js` (botões e dedo).

### 9.0.55 Chefes tontos e com menos vida (versão 1.0.55, pedido do dono: "o jogo está muito difícil")
- **Vida dos chefes: um terço a menos.** 69, 77, 85 e 93 nas ilhas 1 a 4 (eram 104 a 140). Kraken 140 (4 tentáculos de 13, cabeça 48, fúria 40; era 212).
- **Tonto depois de certos golpes:** parado **2,2 s**, com 3 estrelinhas girando e **levando o dobro**. Se bateu a cabeça numa pedra, árvore ou planta, **3 s**. Um bicho jogado não corta a tontura. Volta atrás da decisão da 1.0.32 (chefe sem atordoado). Na primeira tontura da luta aparece "HORA DE BATER!".

| Chefe | Fica tonto depois de |
|---|---|
| Tamarutaca | soco-canhão, terremoto, paredão; investida só se bater em pedra ou coqueiro |
| Moreia | bote (na caçada, só o último): fica esticada, cambaleando |
| Peixe-leão | investida, espiral, anel que fecha |
| Foca-leopardo | deslize, sopro de gelo, floco de neve |
| Tamboril | bote (na fase 2, só o segundo), mordida, espirais; e o bicho jogado, como antes |
| Crocodilo-marinho | giro da morte, último salto da emboscada, gêiseres |
| Kraken (partes 2 e 3) | espiral, quebra do convés, cortinas de nanquim |

- Código: `criarEstadoTonto` (`js/chefes.js`), usado pela ficha de cada chefe.

### 9.0.54 Roupinhas (versão 1.0.54, pedido do dono; **saíram na 1.0.75**)
- **Baú de roupas** no quarto: tocar nele (ou em "Roupas") abre a loja. O macaquinho fica de frente para a tela, e cada peça nova aparece nele na hora, com uma voltinha para mostrar.
- **3 lugares, uma peça em cada um** (preços em pérolas; comprado é para sempre, trocar e tirar é de graça, só visual):
  - Cabeça: Palha 2, Flores 2, Boné 3, Pirata 4, Coroa 8. Rosto: Tapa-olho 2, Óculos 3, Mergulho 4.
  - Corpo: Colar 2, Camisa 3, Capa 5, Patinho 5.
- Aparecem em casa, nas lutas e nas cenas. Fechou sem comprar, a peça some.
- Código: `js/roupas.js` (peças e preços), `js/modelosDasRoupas.js` (modelos, montados junto com o corpo em `js/personagem.js`); o que é dele fica no save com a decoração (`js/decoracao.js`).

### 9.0.53 Casa de deslizar e a casa por dentro (versão 1.0.53, pedido do dono: "parecida com o hub do Greedy Cave")
- **A ilha de casa é comprida, com 3 partes** (versão 1.0.77; eram 4): Casa · Praia (começar a partida, melhorias na ostra, a garrafa) · Praça (moradores). A partida abre na Praia.
- **Controles em casa:** deslizar para os lados (ou tocar no nome embaixo) troca de parte e o macaquinho corre até lá. Tocar numa coisa ou na etiqueta dela faz ele ir até ela e usar. **Sem joystick em casa**; ele volta na ilha 1.
- **Começar!** só vale tocando no botão: ele corre sozinho pela passagem. O tempo da partida conta a partir daí.
- **Casa por dentro:** tocar em Entrar. É liberada desde o começo do jogo.
- **Decoração de dentro** (preços em pérolas; comprado é para sempre, trocar é de graça, só visual):
  - Cama: esteira (grátis), Madeira 2, Rede 3, Concha 6. Tapete: Folha 1, Estrela 2, Ondas 3. Parede: Quadro 2, Mapa 3, Leme 4.
  - Mesa: caixote (grátis), Toco 2, Frutas 4, Aquário 6. Luz: coco (grátis), Lampião 2, Luzinhas 4, Água-viva 6. Brinquedo: Bola 1, Barquinho 2, Pelúcia 4.
- A decoração de fora continua com a Lontra. O telhado e o jardim ficam na Casa; o varal e a praia, na Praia; a fogueira, a fonte e a estátua, na Praça.
- Código: `js/ilhaDeCasa.js` (a ilha), `js/passeioEmCasa.js` (deslizar, etiquetas e andar), `js/quartoDeCasa.js` e `js/modelosDoQuarto.js` (por dentro), `js/decoracao.js` (preços).

### 9.0.52 Carregador que não mistura versões (versão 1.0.52, aviso do dono: "o jogo não carregou")
- **Causa:** o celular guarda cópias por uns 10 minutos. O carregador conferia os arquivos do jogo, mas não a própria página: a página da 1.0.50 com os arquivos da 1.0.51 travava.
- **Agora:** a página se recarrega sozinha se estiver velha; cada arquivo é baixado com a versão no endereço (`?v=1.0.52`), então uma versão nunca usa a cópia da outra; cada arquivo tem 3 tentativas; sem internet, abre a última versão que funcionou, enquanto a cópia existir.
- **Regra:** a versão em `js/principal.js` precisa mudar em todo pull request (já era regra), porque é ela que separa as cópias.
- Código: o carregador no fim do `index.html`.

### 9.0.51 Pérola como moeda única e fim do Vovô Macaco (versão 1.0.51, pedidos do dono)
- Pedido: "Remover avô do jogo / Faça pérola única moeda, dá pra ganhar uma toda vez que termina uma onda". Faz parte de um plano em 3 partes; faltam o hub de deslizar (no estilo do acampamento do **The Greedy Cave**) com a casa por dentro, e as roupinhas.
- **Vovô Macaco saiu** (modelo, falas e a animação depois da derrota).
- **Pérola é a única moeda.** Ganha-se:
  - **1 por onda vencida, sempre** (perder a partida depois não tira);
  - 1 por ilha e por chefe na primeira vitória, na ostra, como antes;
  - as dos **marcos** (22 ao todo), que antes davam cocos dourados.
- **Os cocos dourados viraram pérolas, 1 por 1.**
- **Preços novos:** cada melhoria custa **1, 2 e 3** no primeiro, segundo e terceiro nível; a vida extra custa **4**. Tirar devolve tudo. A decoração custa o **dobro** (2 a 6).
- **Save antigo:** o que já era do jogador continua dele, e o save guarda um `ajuste` que paga a diferença de preço, para ninguém ficar devendo.
- Código: `js/perolas.js` (a carteira; cada arquivo registra nela o que ganha e gasta), `js/marcos.js` (era `cocosDourados.js`), `js/melhorias.js`, `js/decoracao.js`.

### 9.0.50 Mais bullet hell (versão 1.0.50, pedido do dono)
- Pedido: "Faça mais elementos de bulet hell no jogo". Plano aprovado pelo dono. As regras de sempre valem (ROGUELITE 4.0): aviso, tiros lentos, vãos, e o bicho jogado estoura tudo.
- **Um grande desenho por chefe na fase final** (`js/desenhosDosChefes.js`). É sempre o primeiro ataque depois da fúria; depois tem 35% de chance por ataque, nunca duas vezes seguidas.

| Chefe | Desenho | Como se escapa |
|---|---|---|
| Tamarutaca | **Paredão:** 4 muros de poeira varrem a ilha | pelo buraco de cada muro |
| Moreia | **Flor de brasas:** pétalas que se abrem para os dois lados | entre as pétalas |
| Peixe-leão | **Anel que fecha:** 3 círculos em volta do jogador | pela saída, que muda de lugar |
| Foca-leopardo | **Floco de neve:** 3 flocos de 6 braços | entre os braços |
| Tamboril | **Espirais cruzadas** de vaga-lumes | nos losangos |
| Crocodilo-marinho | **Gêiseres de lama:** as poças estouram em sequência | longe das poças |
| Kraken | **Cortinas de nanquim:** filas dos dois lados do convés | andando entre as filas |

- **Segundo desenho dos bichos** (`js/tirosDosMobs.js`): da **ilha 3** em diante, cada bicho troca de desenho de um ataque para o outro (corredor, flor, pinça, espirais cruzadas, estrela de 10, catavento, flecha e caracol). O limite de 48 tiros para eles continua.
- **O mar ataca** (`js/ataqueDoMar.js`): da **ilha 2** em diante, só durante a onda. A espuma ferve 1,4 s num lado da praia, menos onde vai ficar o buraco, e uma fileira de bolhas atravessa a ilha. Da **ilha 4** em diante são duas fileiras. Volta a cada 10 a 14 s, nunca vem de trás da câmera, espera quando há muitos tiros na tela e, na vulcânica, espera o chão esfriar.

### 9.0.49 Escolha da ilha, Kraken sem a boca e fim do totem (versão 1.0.49, pedidos do dono)
- Pedido: "Remova a mensagem yoink aparecendo na última bossfight e o final em que precisa jogar polvos na boca / faça duas ilhas emergirem e o jogador escolhe qual delas seguir / Remova o totem". Plano aprovado pelo dono.
- **Escolha da ilha:** vencido o chefe das ilhas 1 a 3, sobem **duas ilhas** de tipos que ele ainda não visitou na partida. As passagens começam lado a lado, ao norte, e abrem em V. Entre elas há um **poste com duas setas** e os nomes. A cena mostra "À ESQUERDA" e "À DIREITA".
  - Quem não foi escolhida afunda junto com a ilha antiga e **pode voltar** mais adiante.
  - A ilha 1, o Kraken e a final vêm sozinhas. Até a 1ª chegada à macaquinha são só 4 tipos, então a ilha 4 também vem sozinha.
  - O céu muda conforme a passagem em que ele pisa, e volta se ele voltar.
- **Kraken:** o tentáculo arrancado não mostra mais "YOINK!". Saiu a boca aberta: na fúria ele leva golpe como na parte 2, até a barra zerar. A vida da fúria foi de 28 para **60** (total **212**). Um bicho jogado cancela o ataque, menos a quebra do convés. O "YOINK!" da cena final com a macaquinha ficou, porque não é na luta.
- **Totem de 3 cabeças:** removido (modelo, ataques, apresentação e som). O que fala dele abaixo é histórico.
- Também saiu o código da ilhota de bananeiras, desligada desde a 1.0.32.
- Código: `prepararProximasIlhas` e `sortearProximosTipos` (`js/mapaDaArena.js`, agora com 3 lugares de ilha, que vestem modelos de um estoque só), `js/placaDaEscolha.js`, `js/kraken.js`.
- **Teste:** `?ilhas=gelo,mangue` faz o Mangue aparecer à esquerda depois do Gelo.

### 9.0.48 Mangue e Crocodilo-marinho (versão 1.0.48, etapa R12, parte 2; plano aprovado pelo dono)
- **Quando aparece:** como o Abismo, entra no sorteio **depois da 1ª chegada até a macaquinha**. São 4 ilhas sorteadas entre 6, e o Kraken no fim.
- **Lama:** 5 poças deixam **o jogador e os bichos com metade da velocidade** (os golpes não mudam). **Raízes** claras atravessam as poças: em cima delas se anda normal. Pulando também se passa direto.
- **Nós de raiz e árvores de mangue** no lugar das pedras e dos coqueiros. Aguentam **6 golpes** (a pedra aguenta 3), porque é neles que o Crocodilo bate a cabeça. As árvores ficam só no fundo da ilha, para a copa não tapar a luta.
- **Crocodilo-marinho:** ataques no ROGUELITE 4.8. Quando os olhos aparecem na lama, **a câmera enquadra ele e o jogador**, mesmo com um bicho na mira.
- **Hora de bater:** rolando, se bate num nó ou numa árvore, fica **de barriga para cima por 2 s, com dano em dobro**. Golpes não o deixam tonto (1.0.32).
- **Música:** maracatu pesado, com tambores grandes e um metal grave.
- **Catálogo:** 15 fichas (8 bichos e 7 chefes).
- **Atalho de teste:** `index.html?ilhas=mangue`.
- Código: `js/lamaDoMangue.js` (lugares, desenho e "está na lama?"), `js/crocodilo.js`, `BIOMA_DO_MANGUE` em `js/biomas.js`.

### 9.0.47 Abismo e Tamboril (versão 1.0.47, etapa R12, parte 1; plano aprovado pelo dono)
- **Quando aparece:** entra no sorteio **depois da 1ª chegada até a macaquinha**. A partida continua com 4 ilhas sorteadas (agora entre 5) e o Kraken no fim.
- **Escuridão:** só se enxerga uns 4,7 m em volta do macaquinho. **Cogumelos e corais brilham**; um golpe neles **acende a área por 7 s**. Eles não quebram. Tiros, avisos de ataque, olhos e dentes do chefe brilham sempre. Quando o chefe perde, a ilha inteira acende.
- **Cenário:** areia azul-escura, costelas de baleia no lugar dos coqueiros, neve marinha caindo, mar e céu quase pretos.
- **Tamboril:** ataques no ROGUELITE 4.7. Um bicho jogado nele **apaga a luz e o deixa tonto por 1,7 s**, no máximo uma vez a cada 9 s, mais ou menos; tonto, leva **o dobro de dano**. Só ele tem isso: nos outros chefes o golpe continua sem atordoar (1.0.32).
- **Música:** tango lento e escuro, com um sininho que pinga como um sonar.
- **Catálogo:** 14 fichas (8 bichos e 6 chefes). Os marcos "completar o catálogo" e "vencer cada chefe 3 vezes" passam a contar o Tamboril; cocos já ganhos continuam ganhos. O Papagaio e o Vovô só falam dele depois da 1ª chegada.
- **Atalho de teste:** `index.html?ilhas=abismo` põe a ilha no começo da partida, mesmo sem ter chegado à macaquinha.
- Código: `js/escuridao.js` (a conta da luz, feita na pintura de cada peça, sem luzes de verdade), `js/plantasDoAbismo.js`, `js/tamboril.js`, `TIPOS_SECRETOS` em `js/mapaDaArena.js`.

### 9.0.46 Uma música para cada chefe (versão 1.0.47, pedido do dono; **saiu na versão 1.1.14**)
- **Tamarutaca:** baião de ringue, metais em dupla como o um-dois e o gongo da luta. **Moreia:** palheta sinuosa de encantar cobra, tambores e chocalho. **Peixe-leão:** frevo em menor, rodando rápido. **Foca-leopardo:** valsa de sininhos com cordas pesadas. **Kraken:** cantiga de marinheiro num órgão, com coro.
- Começa quando o chefe aparece (na apresentação) e o pagodinho volta depois da derrota dele. Se o jogador perde, a música some, como antes.
- **Na fase 2** acelera 7% e entram mais instrumentos; no Kraken, uma camada nova em cada uma das 3 partes.
- Sem arquivo de som, na mesma altura do pagodinho ou um pouco acima, ainda abaixo dos efeitos.
- Código: `js/musicaDosChefes.js` (partituras em texto e instrumentos), `trocarMusica` em `js/musica.js`, `atualizarMusica` em `js/telaDeMissao.js`.

### 9.0.45 Cocos dourados, decoração e chefes mais grotescos (versão 1.0.46, etapa R10; plano aprovado pelo dono)
- **Desde a versão 1.0.51** os cocos são pérolas e os preços dobraram (9.0.51).

**Cocos dourados:** a moeda da decoração. Cada marco paga uma vez só; perder não tira nada. Os marcos são contas em cima do save, então o que já foi feito conta na hora (menos a partida rápida). São **22 cocos**, o preço exato da loja inteira.

| Marco | Cocos |
|---|---|
| Soltar cada um dos 4 amigos presos | 1 cada |
| 1ª, 2ª, 3ª e 4ª chegada até a macaquinha | 1 cada |
| Final verdadeiro (5ª chegada) | 2 |
| Capturar 4 tipos de bicho / todos os 8 | 1 / 1 |
| Capturar 50 / 150 / 300 bichos no total | 1 / 1 / 2 |
| Completar o catálogo | 2 |
| Vencer cada chefe 3 vezes | 2 |
| Chegar até a macaquinha em menos de 10 minutos | 2 |

- **Aviso:** uma plaquinha dourada desce do alto com o motivo e some sozinha. Nunca começa em cenas, telas abertas ou na tela de início; mais de dois marcos de uma vez viram um aviso só.

**Decoração:** só visual, sem poder nenhum. 5 lugares, um enfeite montado em cada um. Comprado é para sempre; trocar e tirar é de graça.

| Lugar | De graça | Enfeites (cocos) |
|---|---|---|
| Telhado da cabana | palha | conchas (1), telhas azuis (2) |
| Jardim em volta da cabana | nada | flores (1), abacaxis (1), girassóis (2) |
| Varal na entrada da passagem | nada | bandeirinhas (1), lanternas (2) |
| Praia do leste | nada | guarda-sol com cadeira (1), castelo de areia (2), barquinho (2) |
| Praça, perto do livro | nada | fogueira (1), fonte (3), estátua dourada do macaquinho (3) |

- **Loja:** com a **Lontra**, no botão **Decorar** da conversa. Ocupa a metade de baixo da tela; em cima, a câmera mostra o lugar e o enfeite escolhido aparece antes de comprar (sair sem comprar desfaz). A aba **Ganhar cocos** lista os marcos que faltam e quanto já foi feito.
- **Em casa, moradores, ostra, livro e enfeites agora bloqueiam de verdade** (`soBloqueia` em `js/terreno.js`): antes o macaquinho subia neles.
- **Chefes mais grotescos** (só a aparência; golpes e vida iguais): ver MODELAGEM.md 5.
- Código: `js/cocosDourados.js` (marcos), `js/decoracao.js` (lugares, preços e compra), `js/modelosDaDecoracao.js`, `js/telaDeDecoracao.js` (loja e aviso).

### 9.0.44 Vovô Macaco e tempo total (versão 1.0.45, pedidos do dono)
- **O Vovô Macaco saiu na versão 1.0.51** (9.0.51).
- **Vovô Macaco:** macaquinho grisalho de barba branca e bengala. Mora em casa desde o começo, à esquerda de onde se começa.
- **Depois de perder** (cair no mar), logo no começo da partida seguinte ele fala sozinho, sem precisar de botão: um consolo (às vezes citando o chefe que venceu) e um recado para nunca desistir e seguir os sonhos. O relógio da partida espera. Quem desiste pelo menu não ouve.
- Também dá para conversar com ele a qualquer hora, em casa.
- **Tempo:** só o **total** da partida, na tela do fim e na tela de início ("Última partida"). A lista com o tempo de cada parte saiu. O melhor tempo de cada chefe continua no catálogo.
- Código: `js/moradores.js` (falas), `montarVovo` em `js/modelosDosMoradores.js`, `atualizarAnimoDoVovo` em `js/telaDeMissao.js`.

### 9.0.43 Macaquinhos mais fofos (versão 1.0.44, etapa R11)
- Pedido do dono: "Faça o personagem fofinho que nem os npcs". Vale mais que as descrições antigas do rosto e do corpo (4.3 e seções anteriores).
- **Rosto** (`js/rostoDoMacaco.js`): cabeça redonda como um ovo, máscara clara de bolinhas, focinho pequeno, nariz marrom, bochechas rosadas, olhos grandes, escuros e baixos com dois brilhos brancos, sorriso pequeno e sem contorno preto dentro do rosto. Tudo em volume: os desenhos em textura saíram.
- **Expressões:** as mesmas 7 (normal, boca aberta, olhos fechados, feliz, bravo, dor e tonto), no estilo novo.
- **Corpo:** cabeça com quase metade da altura; corpo em gotinha com barriga clara; braços e pernas mais curtos e cheinhos; mãos (com polegar) e pés em bolinha, menores. Orelhas grandes, topete e rabo enrolado ficam.
- **Macaquinha:** o mesmo corpo, com laço rosa, pelo avermelhado e **cílios**.
- **Não mudou:** altura total, velocidade, alcance do tapa e dificuldade.
- **Poses ajustadas aos braços curtos:** água-viva e estrela vão apoiadas na cabeça, com os braços abertos em V; no beijinho da abertura ela abaixa a cabeça até a mão.

### 9.0.42 Bilhetes, cenas de chegada e final verdadeiro (versão 1.0.43, etapa R9)
- **Chegadas:** cada vez que o macaquinho alcança a macaquinha conta uma chegada (`personagem.historia` no save). Começa do zero para todos, também nos saves antigos; perder não zera. A tela do fim mostra "N de 5". Ela conta quando ele pisa na ilha final: fechar o jogo no meio da cena não perde a chegada.
- **As cenas** (`js/cenasDeChegada.js`), de 8 a 17 segundos; um toque pula:
  1. depois do beijo, um tentáculo sai do mar e a leva;
  2. ela pula no colo dele; uma onda gigante os separa, e ela vai embora surfando;
  3. piquenique: o tentáculo rouba a banana, depois ela; a casca cai na cabeça dele;
  4. ela luta: tapa, tapa, tapão; comemoram cedo demais e o tentáculo volta;
  5. **final verdadeiro:** o Kraken volta inteiro (o rugido derruba as pedras da frente), os 5 moradores chegam para ajudar e os dois dão juntos o último yoink. Depois, os créditos.
- **Depois do final:** a macaquinha mora em casa, na frente da cabana, e conversa. A partida continua igual; na ilha final ela espera com um piquenique, sem Kraken.
- **Bilhetes** (`js/historia.js`): um por partida terminada, ganhando ou perdendo. Primeiro o que fala do que acabou de acontecer (a chegada, o chefe que venceu ou a queda na onda), uma vez cada; depois os outros, em ordem; no fim, repetem. São 33: 5 de chegada, 6 de derrota, 16 soltos e 6 de quando ela já mora em casa.
- **Quem entrega:** a garrafa na praia de casa (à direita da placa); depois de solto, o Pelicano, que também guarda os lidos para reler; depois do final, ela mesma. Os não lidos se juntam e abrem com as setas.
- Para testar com `?depurar`: `depuracaoDoMapa.encontro` e `comecarEncontro`.

### 9.0.41 Vida dos chefes dobrada de novo e tiros em todos os bichos (versão 1.0.42, pedidos do dono)
- **Vida dos chefes:** 104, 116, 128 e 140 nas ilhas 1 a 4; Kraken 180 (4 tentáculos de 20, cabeça 72, fúria 28; 60 e total 212 desde a 1.0.49).
- **Tiros dos bichos:** os 8 atiram, já na ilha 1, junto do ataque de sempre e com o mesmo aviso. Cada tiro tira 1 e não derruba o bicho da mão. A quantidade cresce até a ilha 4.

| Bicho | Quando | Desenho |
|---|---|---|
| Peixe (versão 1.0.61) | cada vez que se debate | leque de escamas (azul) |
| Sapo | o último dos 3 pousos | roda grande de lodo (verde-escuro) |
| Caranguejo | cada beliscão | pares de conchas que vão abrindo (vermelho) |
| Polvo | enquanto gira | espiral de tinta de 2 braços (roxo-azulado) |
| Estrela-do-mar | cada quique | roda de estrelinhas (rosa) |
| Água-viva | cada choque | rodas de faíscas, uma no vão da outra (amarelo) |
| Arraia | cada ferroada | leque de ferrões, os mais rápidos (vinho) |
| Cavalo-marinho | cada sopro | gotas em curva dos lados da bolha (laranja) |

- **Limites:** com 48 tiros na tela (contando os do chefe) o bicho só faz o ataque de sempre. Na luta do chefe eles soltam menos. Vencida a onda, os tiros que sobraram estouram.
- Código: `js/tirosDosMobs.js` (desenhos e números) e `js/projeteis.js` (formas).

### 9.0.40 Prisioneiros e moradores do hub (versão 1.0.41, etapa R8; decisões do dono)
- **Quem prendeu quem:** Tamarutaca → Pelicano; Peixe-leão → Caranguejo-eremita; Foca-leopardo → Lontra; Kraken → Papagaio pirata. A Moreia não prende ninguém. A Tartaruga mora em casa desde o começo.
- **Gaiola:** na primeira vitória contra o chefe, depois da ostra, ela cai do céu na frente do macaquinho. **3 toques** quebram; o prisioneiro comemora e vai para casa. A partida (banana, próxima ilha) espera. Tocar nela com um bicho na mão não gasta o bicho.
- **Se perder antes de abrir**, a gaiola volta na próxima vitória contra o mesmo chefe. Saves antigos: quem estava com um chefe já vencido começa solto.
- **Em casa:** cada um tem o seu canto e olha para quem chega perto. Um "!" marca quem ainda não conversou. Perto aparece "Conversar"; o jogo espera durante a conversa. Com ostra, livro e morador por perto, só aparece o botão do mais próximo.
- **Tartaruga:** diz o que fazer agora (pérolas para gastar, amigos presos, chefe que falta, catálogo incompleto).
- **Papagaio:** dá a dica do primeiro chefe que falta vencer; com todos vencidos, a do que mais derrotou o jogador (as derrotas contam desde a versão 1.0.41).
- **Eremita e Lontra** só conversam até as etapas R2 (loja) e R10 (decoração). O **Pelicano** entrega os bilhetes desde a versão 1.0.43 (9.0.42).
- Código: `js/moradores.js` (quem, onde, falas e save), `js/modelosDosMoradores.js`, `js/gaiola.js`, `js/telaDeConversa.js`.

### 9.0.39 Catálogo de bichos e chefes (versão 1.0.40, pedido do dono)
- **Onde:** em casa, na opção **Catálogo** da barra que abre embaixo (versão 1.0.77; antes, um livro num toco). O jogo espera enquanto ele está aberto.
- **Duas abas:** 8 bichos e 5 chefes, em cartões; a lista rola com o dedo. No alto, "Descobertos: N de 13".
- **Descobrir:** o que falta é uma silhueta com "???". O bicho aparece ao ser apresentado e a ficha dele abre na primeira captura; a do chefe, na primeira vitória.
- **Ficha do bicho:** modelo girando, o que faz contra você, o que faz na sua mão, quantos golpes aguenta (com a melhoria) e quantos foram capturados.
- **Ficha do chefe:** modelo girando, onde vive, ataques com os avisos, uma dica, vitórias e melhor tempo da luta.
- Não dá pérolas. Quem já jogava começa com os bichos apresentados e os chefes vencidos abertos; as contagens começam do zero.
- Código: `js/catalogo.js` (textos e save), `js/telaDoCatalogo.js`, `js/retratosDoCatalogo.js` (modelos).

### 9.0.38 Cemitério de navios e Kraken (versão 1.0.40, etapa R6)
- **Ilha 5 = cemitério de navios**, sempre depois das 4 sorteadas; a macaquinha está na **ilha 6**. Agora a ilha 4 também dá a banana, antes da travessia para o navio. O pôr do sol cor-de-rosa só vem depois do Kraken.
- **Sem onda:** o Kraken aparece logo que se chega. Golpes, vida e avisos no ROGUELITE.md 4.3.
- **Bicho jogado:** no navio ele vai sempre no Kraken ou no tentáculo preso, se der para acertar, mesmo com um bicho mais perto. Sem nada para acertar, vai no bicho mais perto; sem ninguém, continua na mão, com o aviso do que esperar.
- **Convés:** os 3 pedaços que caem voltam inteiros na partida seguinte.
- **Pérolas:** o jogo dá **9** (4 ilhas, 4 chefes e o Kraken).

### 9.0.37 Poeira da Tamarutaca, chefes invencíveis na passagem e vida em dobro (versão 1.0.39, pedidos do dono)
- **Tamarutaca:** os tiros são **nuvens de poeira** (tipo `poeira` em `js/projeteis.js`), não luvas; a 9.0.36 foi um mal-entendido. Números no ROGUELITE.md 4.1.
- **Passagem para a fase 2** (1,4 s): nada acerta nem mira o chefe, e uma bolha dourada mostra isso. Tentar jogar o bicho nessa hora avisa "INVENCÍVEL!" e o bicho continua na mão, se não houver outro alvo.
- **Vida dos chefes em dobro:** 52, 58, 64 e 70 nas ilhas 1 a 4.

### 9.0.36 O soco da Tamarutaca voa (versão 1.0.38, pedido do dono)
- Os tiros da Tamarutaca deixam de ser conchas e viram o **próprio soco**: luvas vermelhas voando (tipo `soco` em `js/projeteis.js`). Números no ROGUELITE.md 4.1. Cada luva tira 1 e não derruba o bicho da mão, como todo tiro.

### 9.0.35 Ilha de gelo, ilhas sorteadas, jogo mais fácil e novas melhorias (versão 1.0.37, etapa R5 e pedidos do dono)
- **Ilha de gelo e Foca-leopardo:** ver ROGUELITE.md 4.6. No lago, solto o joystick, o macaquinho ainda desliza até uns 2 m.
- **Sorteio:** tropical, recife, vulcânica e gelo em ordem sorteada a cada partida, sem repetir (sorteia de novo ao voltar para casa). Enquanto o jogador não venceu nenhuma ilha, a 1 é a tropical. O céu, o mar e o fundo mudam na passagem, do tema de trás para o da frente. A abertura mostra as ilhas na ordem da partida. O aviso da ilha nova mostra o nome dela.
- **Um pouquinho mais fácil (pedido do dono):**
  - vida dos chefes 26, 29, 32 e 35 (era 30, 34, 34 e 40); golpe do chefe tira 2 (era 3); tiros dos chefes 10% mais lentos;
  - mobs tiram 2 em todas as ilhas (eram 3 na 3 e na 4); ondas de 5, 7, 8 e 10 (eram 6, 8, 10 e 12);
  - 1,3 s de proteção depois de apanhar (era 1 s). Os avisos e o ritmo dos ataques não mudaram.
- **Novas melhorias (pedido do dono: "introduza outras melhorias a se fazer com pérolas")**, 1 pérola por nível, 2 níveis cada:
  - **Abraço que cura:** a cada 4 capturas (3 no nível 2) volta 1 de vida; com a vida cheia, a cura fica guardada;
  - **Pegada firme:** o bicho da mão aguenta +2 golpes;
  - **Isca cheirosa:** na luta com o chefe, os bichos novos vêm 1 s mais cedo (sem ela, 4 s);
  - **Pés ligeiros:** anda 6% mais rápido;
  - **Casca grossa:** +0,4 s de proteção depois de apanhar.
- O jogo dá **8 pérolas** (4 ilhas e 4 chefes; 9 desde a versão 1.0.40, com o Kraken) e ter tudo custa 18: é para escolher um jeito de jogar, e dá para trocar em casa quando quiser. A lista de melhorias rola com o dedo.

### 9.0.34 Recife de coral, Peixe-leão e chuva de tiros (versão 1.0.36, etapa R4 e pedido do dono)
- **Chuva de tiros** (pedido do dono: "introduza elementos de bullet hell no jogo que combinem com a temática"): regras no ROGUELITE.md 4.0. Código em `js/projeteis.js`: 5 tipos (espinho, concha, brasa, tinta, faísca), até 72 de cada, desenhados de uma vez só pela placa de vídeo; `soltar`, `soltarLeque`, `soltarRoda` e `limpar`.
- **Quem atira:** os 3 chefes e, **da ilha 2 em diante**, o **polvo** (6 gotas de tinta no fim do giro) e a **água-viva** (6 faíscas no choque). Na ilha 1, nenhum bicho atira.
- **Dano:** cada tiro, mancha de veneno ou espinho da chuva tira 1, com o mesmo 1 s de proteção de sempre, e o bicho fica na mão. Com os pés acima de 0,75 m, o tiro passa embaixo.
- **Acertar um bicho jogado no chefe limpa os tiros da tela**; a fase 2 e a derrota dele também.
- **Recife** (ilha 2; `BIOMA_RECIFE` em `js/biomas.js`, `js/corais.js`, `DISPOSICOES_DO_RECIFE` em `js/ilhas.js`): 9 corais de 4 formas; o mar clareia no caminho até lá. Também aparece na abertura.
- **Peixe-leão** (`js/peixeLeao.js`): ataques no ROGUELITE.md 4.5. Traz a 7ª pérola.

### 9.0.33 Pérolas e melhorias no lugar dos pontos (versão 1.0.35, pedido do dono)
- **Saíram** a pontuação, o multiplicador do combo e o recorde (8.4 é histórico). O tempo de cada trecho continua.
- **Ostra:** na **primeira vez** que o jogador vence cada ilha e cada chefe, uma ostra sobe na ilha, abre e solta **1 pérola por conquista** (ilha 1 com a Tamarutaca: 2), que voam até o macaquinho. A banana e a ilha seguinte esperam a ostra. A pérola é salva quando o chefe cai no mar: não se perde.
- **Onde usar:** a **ostra de casa** (no hub, à direita). Perto dela aparece o botão **Melhorias**; o jogo para enquanto a caixa está aberta. Dá para **tirar e redistribuir** quando quiser.
- **Melhorias** (`js/melhorias.js`): **Força dos bichos** (saiu na 1.0.75; +1 no golpe e no arremesso, 3 níveis, 1 pérola cada), **Mais vida** (+2 na barra, 3 níveis, 1 pérola cada) e **Vida extra** (1 nível, 2 pérolas: ao perder, levanta com a vida cheia e 3 s sem levar dano, uma vez por partida). Tudo no máximo custa 8.
- **Na tela:** a barra de vida fica mais comprida com Mais vida; "♥ +1" em cima dela mostra a vida extra guardada; a tela de início mostra as pérolas já ganhas; com pérola livre, o objetivo em casa vira "Use as pérolas na ostra!".
- **Save versão 23:** sai `recorde`; entra `perolas: { conquistas: ['ilha-1', 'chefe-MOREIA'...], niveis: { forca, vida, vidaExtra } }`. Saves antigos começam sem pérolas.
- Código: `js/melhorias.js` (regras), `js/ostra.js` (modelos e cena), `js/telaDeMelhorias.js` (caixa), ligados em `js/telaDeMissao.js`.

### 9.0.32 Tapa sem dano, tudo mais difícil, pôr do sol rosa e mar da abertura (versão 1.0.34, pedido do dono)
- **Tapa sem dano:** o tapa deixa o bicho **tonto** (um tapa) e o segundo **captura**; não tira vida nem mostra número. Se ninguém pegar, ele acorda com a vida que tinha. No **chefe** não faz nada além do estalo (na primeira vez aparece "USE UM BICHO!"). **Só o bicho capturado machuca:** golpe 2, jogado 4. O tapa prefere sempre um bicho ao chefe. Pedras, coqueiros e bolhas continuam quebrando com o tapa.
- **Mobs mais difíceis** (`js/arcade.js`, `js/mobs.js`): ondas de 6, 8, 10 e 12 (eram 5 a 8); fazem tudo 12% mais rápido na ilha 1 e +8% por ilha; até 3 atacam juntos (eram 2; com o chefe, 2); ficam tontos 4,5 s (eram 6); nas ilhas 3 e 4 cada acerto tira **3** (era 2).
- **Chefes mais difíceis:** Tamarutaca com 30 de vida na ilha 1 (era 20; +25% por ilha), avisos cerca de 20% mais curtos, menos espera entre ataques e fase 2 mais rápida. Moreia com 34 na ilha 3 e 40 na ilha 4 (eram 24 e 28), avisos mais curtos, bote até 6 m e mais caçadas. Os dois soltam **3 bichos** depois de 4 s sem nenhum (eram 2 depois de 6 s).
- **Bug: os bichos acabavam na luta com o chefe.** Os derrotados não voltavam ao estoque; agora voltam (`guardarMortos` em `js/mobs.js`).
- **Pôr do sol cor-de-rosa:** assim que a ilha final (5) começa a subir, o céu, as nuvens, o mar e as luzes clareiam em rosa em 4 s, o vulcão desce e um sol aparece no horizonte. Fica até voltar para casa (`CEU_DO_POR_DO_SOL` em `js/biomas.js`, `js/porDoSol.js`).
- **Bug das ilhas levantadas na abertura:** o mar acompanhava o macaquinho, em casa, e não chegava às ilhas do norte. Agora, na abertura, acompanha a câmera.

### 9.0.31 Moreia, chão que esquenta, dano de verdade na tela e tambor por toque (versão 1.0.33, etapa R3 e pedido do dono)
- **Ilhas 3 e 4 vulcânicas** (era só a 4), com a **Moreia** de chefe no lugar da Tamarutaca, que fica nas ilhas 1 e 2. Ataques, vida e regras: ROGUELITE.md 4.2.
- **Buracos:** cada ilha vulcânica tem 5, sempre nos mesmos lugares (`BURACOS_DA_VULCANICA` em `js/ilhas.js`). Dá para andar por cima.
- **Apresentação:** ela rompe o buraco mais longe do jogador (a Tamarutaca continua pulando do mar).
- **Chão que esquenta** (`js/chaoQuente.js`): na onda e na luta com o chefe, a cada 3 s algumas rachaduras piscam (1,2 s) e queimam (2 s). Tira 1 de vida. Na primeira vez da partida aparece "O CHÃO ESQUENTA!".
- **Números do dano = dano de verdade** (`js/numerosDeDano.js`): o tapa mostra "3" (era "30"), o bicho jogado "4", no jogador "-2" (mob), "-3" (chefe) e "-1" (chão quente).
- **Batuque no peito:** **uma batida de tambor por toque**, na hora do toque, alternando as mãos e o tom (era uma sequência de 4 que recomeçava a cada toque).
- Código: `js/moreia.js`, `js/corpoDeEnguia.js` (corpo mole), `js/chefes.js` (`estaEscondido`), `js/tapa.js`.

### 9.0.30 Banana no lugar das frutas, chefe sem tontura, tapa 3 e pulo da parede (versão 1.0.32, pedido do dono)
- **Abertura mais rápida:** 7,6 s → 5,1 s (1,8 s perto da macaquinha, 3,3 s de voo até o hub).
- **Chefe sem atordoado:** a Tamarutaca não abre mais a guarda depois dos ataques (nada de estrelinhas nem dano em dobro). A luva presa no chão dura 0,7 s (era 2 s), e ao bater numa pedra ou coqueiro na investida ela só freia (não fica 2,5 s tonta). As estrelinhas só aparecem quando ela é derrotada.
- **Tapa = 3 de dano** (era 1): um tapa nocauteia um mob (3 de vida) e tira 3 do chefe. O número na tela mostrava "30" (desde a 1.0.33, "3").
- **Banana no lugar das 3 frutas:** depois do chefe aparece **uma banana** grande ("PEGUE A BANANA!"); encostar nela **enche toda a vida** ("VIDA CHEIA!"). Coco, Pimenta e Maracujá saíram (o código fica guardado em `js/frutas.js`). Na ilha 4 continua sem nada. *(Muda o ROGUELITE.md seção 5, por decisão do dono.)*
- **Sem ilhota:** a ilhota de bananeiras não sobe mais com a próxima ilha (`TEM_ILHOTA` em `js/mapaDaArena.js`).
- **Hub sem pontuação e sem barra de vida:** na ilha de casa (e na tela inicial) as duas ficam escondidas.
- **Em cima do coqueiro:** subindo até o alto, o macaquinho passa para **cima da copa** e fica em pé lá (como no topo da pedra; a copa vira chão num raio de 0,9 m). As bananeiras continuam como antes (come uma banana no alto).
- **Pulo da parede:** agarrado numa pedra ou coqueiro, **soltar o dedo** faz ele pular para longe, de costas para a parede (5,5 m/s para cima e uns 2 m para trás). Antes ele só se soltava e caía.

### 9.0.29 Peito de gorila (versão 1.0.31, pedido do dono)
- **Tocar sem ninguém para acertar** (nenhum bicho ou chefe até 4,5 m, nem pedra ou coqueiro na frente): no lugar do tapa, o macaquinho **bate no peito como um gorila**: 4 batidas em 0,9 s, as mãos alternando (direita, esquerda...), com o peito estufado. Cada batida toca um **tambor** (tom alto e baixo alternando; a última mais forte; `tocarTamborDoPeito` em `js/sons.js`). Não toca a nota da escadinha dos golpes e não conta como golpe.
- Tocar de novo no meio continua as batidas (não recomeça). Se um inimigo chegar perto, o próximo toque corta o peito e dá o tapa. Dá para andar batendo no peito. *(Mudou na 1.0.33: uma batida por toque; 9.0.31.)*

### 9.0.28 Sem yoink, mais ativos, mais dano e números x10 (versão 1.0.30, pedido do dono)
- **Sem yoink:** o golpe que zera a vida do chefe já o joga no mar (o mesmo voo girando), com "DERROTADA!". Ele não fica mais tonto esperando mais um golpe.
- **Bug do texto das frutas:** depois de pegar uma fruta os nomes ficavam parados na tela (as frutas deixavam de ser atualizadas). Agora somem na hora e as frutas terminam de sumir.
- **Sem frutas na última ilha:** na ilha 4 (a última antes da final) não aparecem frutas; vencida a Tamarutaca, a ilha final sobe direto.
- **Mais ativos:** mobs atacam **2 de cada vez** (era 1), com 0,25 s entre um ataque e outro (era 0,4), esperam mais perto (2,7 m; era 3,2) e atacam mais rápido ao chegar (0,15 s; era 0,3). A Tamarutaca anda a 2,7 m/s (era 2,1) e espera 0,45–0,9 s entre ataques (era 0,9–1,7).
- **Mais dano:** cada acerto de mob tira **2** da barra de vida do jogador (10), e cada acerto do chefe tira **3** (antes, 1 para todos).
- **Números do dano x10:** os números na tela são 10 vezes o dano de verdade: o tapa mostra "10" (continua tirando 1 de vida), com a Pimenta "15", o bicho jogado "30"/"40"; no jogador "-20" (mob) e "-30" (chefe). *(Saiu na 1.0.33; 9.0.31.)*

### 9.0.27 Bicho jogado para baixo, números do dano e apresentações uma vez só (versão 1.0.29, pedido do dono)
- **Abertura mais rápida:** 10,4 s → 7,6 s (2,6 s perto da macaquinha, 5 s de voo até o hub).
- **Jogar o bicho da mão:** agora é **deslizar o dedo para baixo** (segurar e soltar não joga mais). O bicho voa até o **inimigo**: o da mira; senão o mais perto, preferindo o que está na frente (até 14 m; não vai em mob tonto, que já espera o tapa). Chegando, explode: no **chefe** vale 4 golpes (como antes), num **mob** vale 3 (um mob inteiro: ele fica tonto). Sem inimigo por perto, vai para o mar como antes.
- **Números do dano:** cada golpe mostra um número que sobe de onde acertou e some (`js/numerosDeDano.js`): branco no mob, claro e maior no chefe, **amarelo grande** no golpe forte (abertura do chefe ou bicho jogado) e **vermelho "-1"** no jogador. Com a Pimenta aparece fração (ex.: "1,5").
- **Apresentações:** a de cada tipo de mob (e a do totem) aparece **uma vez só** — fica gravada no save (`apresentacoesVistas`). A do **chefe** continua toda vez que ele aparece.
- **Frutas depois do chefe (bug visual):** o nome de cada fruta ficava em cima dela e batia no aviso "ESCOLHA UMA FRUTA!" e nos nomes vizinhos; agora fica logo **embaixo** da fruta, mais estreito, e acompanha a curvatura do mundo. As frutas e o brilho também ficam na altura certa do chão (antes o brilho podia sumir na grama).

### 9.0.26 Ilha completa: onda curta, Tamarutaca e frutas (versão 1.0.28, etapa R1 do ROGUELITE.md)
O ROGUELITE.md manda na estrutura; aqui ficam os números e as decisões desta etapa.
- **Onda única por ilha**: 5 bichos na ilha 1 e +1 por ilha (6, 7, 8). Entram **2 tipos novos por ilha** (ilha 1: peixe-espada e sapo; 2: caranguejo e polvo; 3: estrela-do-mar e água-viva; 4: arraia e cavalo-marinho), cada um apresentado (um depois do outro). Continuam no máximo 3 tipos na onda. O totem cai do céu da ilha 2 em diante e só ataca durante a onda.
- **Chefe** (`js/chefes.js` é a base para todos; `js/tamarutaca.js` é a ficha): 1,6 s depois da onda vencida a **Tamarutaca** pula do mar do lado da ilha oposto ao jogador, com a cena de apresentação ("CHEFE!" e o nome grande). A barra de vida roxa com o nome fica no alto, embaixo dos pontos.
  - Ataques (ROGUELITE 4.1), cada um com o seu aviso: **um-dois** (levanta as luvas e balança; 2 socos; abertura curta), **soco-canhão** (puxa o braço e treme; onda de areia em linha reta; luva presa na areia 2 s), **investida** (abaixa a cabeça e cava a areia; corrida reta; batendo numa pedra ou coqueiro fica tonta 2,5 s) e, na **fase 2** (metade da vida: fúria curta e 25% mais rápida), **terremoto** (levanta as duas luvas; anel de areia que se pula; abertura média). Pulando (ou agarrado numa pedra ou coqueiro) a onda de areia e o anel passam por baixo.
  - Cada acerto nela tira **1 golpe** da barra do jogador, como os mobs, e o joga longe (mais longe na investida). Quando acerta, ela **ri**.
  - **Vida**: 20 tapas na ilha 1. **Decisão desta etapa**: +25% de vida e +10% de velocidade por ilha (ilha 2: 25; 3: 30; 4: 35). Dano nela: tapa 1, golpe com o bicho 2, **bicho arremessado 4**; na abertura (estrelinhas na cabeça) tudo vale o dobro.
  - **Bichos**: sem nenhum solto nem na mão por 6 s, 2 pulam do mar em volta do jogador (dos tipos já liberados); os mobs ficam mais calmos durante a luta (1 ataca por vez).
  - **Yoink**: sem vida ela fica tonta; **qualquer golpe** (tapa ou bicho) faz o macaquinho agarrá-la e jogá-la no mar girando ("YOINK!"). Vale 1000 pontos × o combo. Os bichos que sobraram somem numa fumaça.
  - Na luta, sem alvo na mira, a câmera enquadra o jogador e ela; tonta e voando para o mar, ela tem prioridade.
- **Arremesso no chefe** (desde a versão 1.0.29 é deslizar para baixo, 9.0.27): segurar o toque com o bicho na mão e soltar **virado para o chefe** (até ~45° para cada lado, até 14 m) joga o bicho nele em arco; ao chegar ele explode e tira 4 golpes. Virado para outro lado, o bicho vai para o mar como antes.
- **Frutas** (`js/frutas.js`; ROGUELITE 5): 1,2 s depois do yoink aparecem **Coco** (+2 de vida máxima e cura 2), **Pimenta** (tapa causa +50%) e **Maracujá** (nocaute dura +3 s), flutuando numa fileira na frente do jogador, cada uma com o nome e o efeito escritos em cima. Encostar numa escolhe; as outras somem. O efeito dura até o fim da partida; a mesma fruta escolhida de novo **soma** (decisão desta etapa). Só depois da escolha sobem a próxima ilha e a ilhota de bananas.
- **Por enquanto** as 4 ilhas usam a Tamarutaca; a ilha da macaquinha continua depois da 4ª.
- **Tempo de cada trecho** (`js/tempoDaPartida.js`): "Casa → Ilha 1", "Ilha N · Onda", "Ilha N · Chefe", "Ilha N · Fruta e travessia" e "Ilha da macaquinha", contando o tempo de jogo (as cenas curtas entram). A lista aparece na tela do fim e, depois de perder, na tela de início (até a próxima partida).

### 9.0.25 Abertura, vida dobrada, mobs sem cura, explosão sem tonto e escadinha dos golpes (versão 1.0.27, pedido do dono)
- **Cutscene de abertura** (só quando o jogo abre):
  - Perto da macaquinha, na ilha final, ela leva a mão à boca e **manda um beijinho**, com estalinho e corações voando para a câmera.
  - A câmera recua para o sul, sobe e **passa por cima de todas as ilhas** (final, 4 vulcânica, 3, 2, 1). Elas ficam todas em cima só na cena e afundam depois (decisão do dono).
  - A câmera desce até o macaquinho dançando no **hub**, no enquadramento da tela de início.
  - **Tocar na tela pula** a cena; o toque seguinte começa a partida. Embaixo aparece "Toque para pular".
- **Vida do jogador dobrada**: **10 golpes** (eram 5). A banana cura **4** (decisão do dono: mantém a proporção).
- **Vida dos inimigos não volta**: a barrinha não enche mais sozinha. O nocauteado que ninguém pegou acorda com **1 golpe** de vida.
- **A explosão do bicho na mão não atordoa mais**: o macaquinho segue lutando na hora (saiu o imobilizado de 3 s com passarinhos).
- **Escadinha dos golpes**: cada golpe (tapa ou ataque com o bicho) toca um "pim" na nota seguinte da **escala de dó maior**, até 2 oitavas (decisão do dono: sobe a cada golpe seguido). Volta à primeira nota depois de 1,5 s sem golpear ou quando ele apanha.

### 9.0.24 Ilha final com a macaquinha (versão 1.0.26, pedido do dono)
- Depois de vencer a **ilha 4** sobe a **ilha final** (decisão do dono: "depois da 4"). Ela é **tropical**, sem ondas e sem ilhota. Na passagem até ela, o céu, o mar e as luzes voltavam aos poucos de vulcânicos para tropicais (desde a 1.0.34, pôr do sol cor-de-rosa assim que ela sobe; 9.0.32).
- Nela espera a **macaquinha**: o mesmo corpo do macaquinho, com pelo mais avermelhado, cara rosada e um **laço rosa** na cabeça.
- Ao chegar, o jogo para: os mobs, o totem e as bolhas somem, e o HUD e o joystick se escondem. O macaquinho **anda sozinho** até ficar de frente para ela.
- A câmera fica de lado. Os dois se inclinam e **se beijam** de olhos fechados, com estalinho e **corações** subindo; depois ficam felizes.
- Aparece a tabuinha "Você encontrou a macaquinha!" com o **tempo** que ele levou (do toque na tela de início até chegar nela, em m:ss), os **pontos** e o botão **"Voltar para casa"**.
- O botão escurece a tela e volta ao **hub**, na tela de início.

### 9.0.23 Ilhota de bananeiras (versão 1.0.25, pedido do dono)
- Ao **vencer cada ilha**, sobem do mar **duas**: a **próxima ilha** (pela passagem de sempre) e uma **ilhota** pequena (raio 4,5 m) ao lado, com uma **passagem curta** própria.
- A ilhota tem **2 bananeiras** (3 bananas cada, cachos cheios toda vez que ela sobe). Serve só para **recuperar a vida** (GDD 9.0.22); **não conta** para seguir o mapa.
- O jogador **escolhe**: vai direto para a próxima ilha ou desvia para a ilhota e volta. Quando ele chega na próxima ilha, a ilhota **afunda junto** com a ilha vencida.
- Fica sempre do lado de fora da curva do caminho (longe da próxima ilha) e é sempre **tropical**, mesmo entre as vulcânicas. O hub não tem ilhota (já tem a bananeira de casa).
- O objetivo mostra "Siga a passagem! (Bananas na ilhota)".

### 9.0.22 Bananeiras que curam (versão 1.0.24, pedido do dono)
- **Bananeira**: planta de tronco fino com folhas largas e um **cacho de 3 bananas** embaixo da copa. Escala-se como o coqueiro (subir até o topo).
- Ao chegar no **topo**, o macaquinho **come 1 banana** (ela voa do cacho até a boca, som de mordida) e **recupera 2 golpes** da barra de vida (a barra pisca de cura).
- Só **1 banana por subida**, e só se a vida **não estiver cheia** (não gasta banana à toa). Cacho vazio não cura; o cacho volta cheio quando o jogo reinicia.
- **Saiu a recuperação sozinha da vida** do jogador: agora a vida só volta comendo banana.
- Nesta versão há uma bananeira na **ilha hub** (casa); as ilhotas de bananeiras vêm na versão seguinte.

### 9.0.21 Barra de vida no lugar das estrelinhas (versão 1.0.22, pedido do dono)
- Pedido do dono: "Mude o sistema de vida para uma barra de vida em vez de estrelas, a barra vai diminuindo de comprimento até sumir quando zero". Decisões do dono: barra **no jogador e nos mobs**; o jogador aguenta **5 golpes** e, zerada, **perde e é jogado na água como antes**.
- **Jogador:** uma **barra vermelha embaixo, no meio da tela** (moldura de madeira, acima da barrinha do menu). Cada golpe tira 1/5; o vermelho **encolhe dos dois lados para o meio** e, por um instante, um rastro claro mostra o pedaço que o golpe tirou. Zerada, some: o macaquinho **voa para o mar e aparece "VOCÊ PERDEU"** (a perda de antes). Sem apanhar, a barra ainda enche 1/5 a cada 2 s (como as estrelas sumiam). Os golpes **não imobilizam mais** (antes, 3 estrelas imobilizavam 3 s e um golpe imobilizado perdia); o bicho que explode na mão ainda imobiliza 3 s, com os passarinhos.
- **Estrelinhas:** só aparecem quando alguém fica **tonto**: no jogador atordoado ou imobilizado e no mob nocauteado (3 golpes, pronto para ser pego).
- **Mobs:** uma **barrinha vermelha em cima da cabeça**, virada para a câmera, que só aparece com o bicho ferido e encolhe para o meio do mesmo jeito. Eles continuam caindo com **3 golpes** (nocaute) e a barrinha enche de novo aos poucos sem apanhar.
- Código: `mostrarBarraDeVida` e `ESTRELAS_DO_JOGADOR_TONTO` (`js/telaDeMissao.js`), `#barraDeVida` (`index.html`, `css/estilo.css`), `causarDanoNoJogador` (`js/combate.js`), `GOLPES_PARA_DERROTAR_JOGADOR` (`js/estrelinhas.js`), `js/barrinhaDeVida.js` e `mob.barrinhaDeVida` (`js/mobs.js`).

### 9.0.20 Totem mais calmo e ilhas vulcânicas (versão 1.0.21, pedido do dono)
- Pedido do dono: "A partir da terceira ilha quando o totem cai ele fica girando e ricocheteia / Depois da terceira ilha faça uma ilha vulcânica, mude gradualmente a skybox também para que combine com a ilha vulcânica". Decisões do dono: a ilha vulcânica é **só visual** (a jogabilidade não muda); **todas as ilhas da 4 em diante** são vulcânicas; o céu muda **na passagem** para a ilha 4 e fica assim.
- **Totem:** o rolo **não passa mais por dentro de pedras, coqueiros e colunas**: antes de rolar ele confere o caminho das 3 cabeças e tira voltas até ficar livre (sem caminho livre, fica só deitado). A pilha nasce num lugar **fora** dos sólidos (antes podia nascer dentro de uma pedra) e as cabeças também se espalham longe deles. Depois de deitadas, as cabeças **pulam mais baixo (0,7 m; era 1,4) e sem cambalhota**: só desviram no ar e caem em pé (antes davam uma volta inteira no ar, o que parecia que quicavam girando).
- **Ilhas vulcânicas (da 4 em diante; 13.3):** rocha escura com rachaduras de lava brilhando, colunas de pedra preta no lugar dos coqueiros e um vulcão soltando fumaça no fundo. Pedras e colunas bloqueiam, dá para escalar e quebram com 3 golpes, como antes.
- **Céu que muda aos poucos:** enquanto o jogador anda na passagem para a ilha 4, o céu, a neblina, as luzes, as nuvens e o mar vão do tropical para o vulcânico conforme ele avança (~5 s andando), e o vulcão sobe de trás do horizonte. Ao chegar, tudo termina de mudar e fica assim até o fim da partida; no recomeço volta o tropical.
- Código: `estaLongeDosSolidos` e `oCaminhoDoRoloEstaLivre` (`js/totem.js`); `BIOMA_VULCANICO` (`js/biomas.js`); `criarModeloDaIlha(..., ehVulcanica)` (`js/ilhas.js`); `js/vulcao.js`; `vestirIlha`, `misturarCeuVulcanico` e `PRIMEIRA_ILHA_VULCANICA` (`js/mapaDaArena.js`); `misturarCores` (`js/aguaDaIlha.js`) e `misturarCor` (`js/nuvens.js`).

### 9.0.19 Apresentação saindo do mar, cena da ilha nova, mobs em roda e cavalo-marinho de bolhas (versão 1.0.20, pedido do dono)
- Pedido do dono: "Na cutscene de introdução dos mobs mostre eles saindo do mar também / Faça uma cutscene pequena para as ilhas aparecendo também / Os mobs estão ficando todos em um canto, faça eles circularem o personagem / Faça um mob que solta bolhas para atacar; essas bolhas podem ser estouradas". Decisões do dono: o bicho é um **cavalo-marinho**; a bolha que encosta **prende o jogador**; **qualquer ataque** estoura a bolha; capturado, ele **atira bolhas**.
- **Apresentação saindo do mar:** a cena do tipo novo começa **quando a onda começa**, com o bicho ainda debaixo d'água. As faixas entram e a câmera vai até a água (0,55 s); ele **rompe o mar** com espirro e splash, faz um **arco alto e lento girando uma volta** (rápido ao sair, devagar lá no alto, rápido na descida), a câmera **segue o voo**, e o **impacto** é a queda na ilha (1,7 s): tremor, poeira, "BUM" e o nome, como antes. O resto da cena é igual (o jogo fica congelado; ~4 s no total).
- **Cena da ilha nova (~3,6 s):** 1 s depois que a ilha começa a subir, o jogo congela (a ilha continua subindo). Faixas de cinema, câmera bem longe indo até a ilha, **espirros d'água sem parar na costa**, os coqueiros e a ilha **rompem a água** e, aos 2,2 s, uma **roda de espirros grandes**, o splash e **"TERRA À VISTA! / ILHA N"** batem na tela. Depois a câmera volta para o jogador.
- **Mobs em roda:** quem espera a vez de atacar ganha uma **vaga numa roda em volta do jogador** (~3,2 m × 1,33): as vagas são divididas por igual (360° ÷ quantos esperam), na ordem em que eles já estão (ninguém cruza com ninguém), e **a roda gira devagar** (0,35 rad/s), então eles **circulam o personagem**. Longe, correm até a vaga em espiral (sem cortar pelo meio); perto, andam de lado olhando para ele. **Só um vai atacar por vez: o que espera há mais tempo** (e está pronto); os outros ficam na roda. Antes, todos corriam direto para o jogador e se amontoavam num canto.
- **Cavalo-marinho** (o 8º mob; entra por último na ordem dos tipos novos, na **onda 8**, ilha 3; 5 na ilha, 40 mobs no total): laranja, em pé, **quica no rabo enrolado**. De longe (~5 m, da roda), **enche o peito** (aviso de 0,6 s) e **sopra 2 bolhas** seguidas pelo focinho.
  - **Bolha:** voa devagar (3,2 m/s), ondulando, virando um pouco para o jogador (dá para desviar correndo de lado); some sozinha em 4 s. **Qualquer ataque estoura** (tapa, golpe, bicho da mão), com um "pop".
  - **Presa:** se encostar no jogador, ele fica **preso numa bolha grande, flutuando ~0,7 m, sem andar nem atacar, por 2 s**; ela estoura sozinha e ele cai. Depois de solto, por **1,5 s** outra bolha só estoura nele (não fica preso uma vez atrás da outra). A bolha não dá estrela (os mobs ainda podem bater nele preso).
  - **Capturado:** fica **abraçado na frente** do macaquinho; **cada toque sopra uma bolha rápida** (9 m/s) no inimigo mais perto: ao encostar, **acerta (1 estrela)** e **prende o inimigo numa bolha, atordoado, por 2 s**. Gasta 1 golpe de durabilidade por acerto (9 golpes), como os outros.
- Código: `terminarPuloDoMar` (`js/mobs.js`) e o pulo em `posarPulandoDoMar` (`js/apresentacaoDoMob.js`, `APRESENTACAO_SAIU_DO_MAR`); `apresentarIlhaNova`, `espirrarNaCostaDaIlha`, `ESPERA_DA_CENA_DA_ILHA` (`js/telaDeMissao.js`), `lerCentroDaProximaIlha` (`js/mapaDaArena.js`); `distribuirVagasNaRoda` e `rodearOJogador` (`js/mobs.js`); `js/cavaloMarinho.js`, `js/bolhas.js`, `REGRAS_DO_CAVALO_MARINHO` e `estadoSoprandoBolhas` (`js/mobs.js`), jeito `cavaloMarinho` (`js/mobPego.js`), `tocarBolhaSoprada` e `tocarBolhaEstourando` (`js/sons.js`).

### 9.0.18 Só 3 tipos por onda, apresentação dramática e apresentação do totem (versão 1.0.19, pedido do dono)
- Pedido do dono: "Colocar sempre apenas 3 tipos de inimigos em cada onda / fazer introdução do totem também / faça introdução dos mobs mais dramática".
- **No máximo 3 tipos por onda:** o tipo novo da onda (9.0.17) vem sempre; os outros são **sorteados** entre os já liberados até dar 3. Assim, depois que todos os 7 tipos foram apresentados, cada onda tem uma mistura diferente de 3. A ilha agora tem **5 mobs de cada tipo** (35; eram 4, 28), para a onda maior (15) caber com só 3 tipos. Faltando mobs desses tipos, a onda vem menor (nunca entra um 4º tipo).
- **Apresentação dramática (3,4 s, o jogo congelado):**
  1. **Entrada:** **faixas pretas de cinema** entram em cima e embaixo, as **bordas da tela escurecem**, o resto do HUD e a pílula do tutorial somem, um **zumbido grave sobe** com um "vuuum", e a câmera voa até o bicho, **baixa** (olhando de baixo para cima) e **girando devagar** em volta dele. "NOVO INIMIGO!" pisca embaixo. O bicho **agacha juntando força**.
  2. **Impacto (1,15 s):** o bicho dá um **pulo alto girando uma volta** e **cai com tudo** (amassa e estica como mola): **tremor**, **poeira**, **onda no chão**, um **"BUM-bum" de tambor com prato**, a câmera dá um **soco para perto** e o **NOME BATE na tela**, enorme, torto, tremendo, com uma **faixa vermelha** atrás.
  3. **Pose e saída:** o bicho fica **um pouco maior, respirando**, a câmera continua chegando e girando; aos 2,75 s tudo some e a câmera volta para o jogador.
- **Apresentação do totem:** na **primeira vez que a pilha se forma na partida** (ilha 2), a mesma cena apresenta **"PERIGO! TOTEM DE 3 CABEÇAS"**, com a câmera mais longe (a pilha é alta) e a pilha brilhando na aura roxa; depois ela balança e tomba normalmente.
- Código: `TIPOS_POR_ONDA` e `sortearTiposDaOnda` (`js/arcade.js`); `js/apresentacaoDoMob.js` (tempos no topo; `APRESENTACAO_IMPACTO`), `enquadrarApresentacao` (`js/camera.js`), `apresentarTotem` e `atualizarCenaDaApresentacao` (`js/telaDeMissao.js`), `aoEmpilhar` (`js/totem.js`), `tocarSuspenseDaApresentacao` e `tocarImpactoDaApresentacao` (`js/sons.js`), `#apresentacaoDoMob` (`index.html`, `css/estilo.css`).

### 9.0.17 Pulo no lugar da esquiva, totem rolando, inimigos por onda, escalada fácil, pedras e coqueiros que quebram, tutoriais novos (versão 1.0.18, pedido do dono)
- Pedido do dono: "Remover esquiva / Fazer personagem pular quando jogador deslizar pra cima / Quando totem cai ele rola na direção do personagem / Vá introduzindo os inimigos por onda em uma cutscene pequena / Faça os objetos mais fáceis de escalar / Faça os objetos serem destrutíveis (objetos no momento são as rochas e as palmeiras) / Refaça os tutoriais e faça com que o jogador precise fazer o exemplo apenas uma vez". Decisões do dono: objetos quebram com "3 golpes, qualquer ataque"; inimigos "tipo novo por onda"; totem "a pilha rola inteira"; escalada: "subir é devagar" e "o personagem desliza pros lados quando sobe".
- **Sem esquiva:** a cambalhota de deslizar saiu. **Deslizar rápido para cima pula** (~2 m; o mesmo pulo de antes, que corta o golpe). Deslizar para os outros lados não faz nada. Não pula escalando, imobilizado, tonto nem durante a apresentação de um inimigo novo.
- **Totem rola:** depois de tombar, a pilha deitada **rola inteira, como um tronco, para o lado em que o jogador está**: 1 ou 2 voltas inteiras (~3,6 m cada, 0,75 s por volta, perdendo força no fim), até passar ~1,5 m do jogador, sem sair da ilha (raio 8,5 m). Rolando, **acerta 1 estrela** (só uma vez por tombo, contando o tombo) e solta poeira. Depois fica 0,5 s deitada e as cabeças pulam para os cantos, como antes. Deitadas, as cabeças agora ficam **em cima do chão** (antes metade ficava enterrada).
- **Um tipo novo por onda:** a **onda 1 só tem peixe-espada**; cada onda seguinte (contando as das ilhas seguintes) **soma o próximo tipo**, nesta ordem: peixe-espada, sapo saltador, caranguejo, polvo, estrela-do-mar, água-viva, arraia. Assim, na ilha 1 vêm 3 tipos, na ilha 2 todos menos a arraia, e da ilha 3 em diante todos. O tipo novo vem primeiro na onda (pelo menos um dele). Toda partida recomeça pela onda 1.
- **Apresentação (cutscene curta, 2,2 s):** quando o **primeiro bicho do tipo novo cai do pulo do mar**, o jogo **congela** (como na comemoração da captura): a câmera vai até ele (chega perto, de frente), ele **vira para a câmera dando pulinhos**, embaixo aparece **"NOVO INIMIGO!"** e o **nome dele bem grande** (ex.: "SAPO SALTADOR"), e a câmera volta para o jogador. Durante a apresentação os gestos não fazem nada.
- **Escalada mais fácil:** sobe a **4,5 m/s** (era 2,6); **agarra de mais longe** (0,3 m além do corpo; era 0,15) e com o joystick menos certeiro (até ~66° do sólido; era 60°). **Não desliza mais para os lados ao subir:** só dá a volta no sólido se o joystick apontar **mais para o lado do que para ele**; subindo, o lado é ignorado.
- **Pedras e coqueiros quebram:** **3 golpes de qualquer ataque** (tapa de mãos vazias ou qualquer ataque do bicho da mão) quebram uma pedra ou um coqueiro. Cada golpe faz o objeto **tremer**, uma poeira no chão e o "toc"; no 3º ele **some numa fumaça e se parte em pedaços** (8 pedaços facetados da cor dele, que voam, quicam e somem em 1,2 s). Quebrado, **deixa de ser sólido**: quem estava em cima cai, quem escalava solta. **Só volta na próxima ilha** (a ilha que sobe do mar vem inteira). O tapa mira primeiro os bichos; sem bicho na frente, bate no objeto da frente. Golpe do bicho num objeto também gasta a durabilidade dele (9.0.13). Bater em objetos não dá pontos nem combo.
- **Tutoriais refeitos** (5.4): um por mecânica de agora, e **cada exemplo é feito uma vez só**.
- Código: `aoDeslizar` (`js/telaDeMissao.js`) e `tentarPular` (`js/combate.js`; saíram `tentarEsquivar` e `atualizarEsquiva`); `estadoRolando` e `escolherORolo` (`js/totem.js`); `ORDEM_DOS_TIPOS_NAS_ONDAS`, `listarTiposLiberados`, `acharTipoNovoDaOnda` e `NOMES_DOS_MOBS` (`js/arcade.js`), `js/apresentacaoDoMob.js` e `enquadrarApresentacao` (`js/camera.js`); `VELOCIDADE_DE_SUBIR` e o `deLado` de `atualizarEscalada` (`js/escalada.js`); `js/objetosDestrutiveis.js` e `aoQuebrarNoMapa` (`js/mapaDaArena.js`), `combate.objetosDestrutiveis` (`js/tapa.js`).

### 9.0.16 Montarias, surfe, água-viva forte e ataques em sequência (versão 1.0.17, pedido do dono)
- Pedido do dono: "Faça o totem maior / Aumente o raio do golpe da água-viva mas faça durar apenas 3 golpes / Faça o caranguejo uma montaria que dá dash de lado / Melhore a animação de quando o personagem está na raia, faça parecer que está surfando / Faça o polvo montaria também; faça alguns mobs atacarem em sequência como o sapo". Decisões do dono: dash "para o lado do inimigo"; polvo "gira montado"; em sequência: peixe-espada, estrela-do-mar, arraia e água-viva; totem "1,5 vez".
- **Totem 1,5 vez maior:** a pilha tem ~3,4 m (era 2,25 m); ela nasce a 3,2 m do jogador (era 2,2) para o tombo alcançar, e a aura e o raio de acerto crescem junto.
- **Água-viva capturada:** o choque alcança **4 m** em volta (era 2,6), mas ela aguenta **só 3 golpes** (os outros bichos, 9; 9.0.13).
- **Caranguejo vira montaria:** o macaquinho monta nele (como no sapo). Cada toque é um **dash de lado**: o caranguejo vira de lado com as pinças abertas e corre até o inimigo mais perto (passa 1 m dele; até 5,5 m; sem inimigo, 3 m) em 0,28 s, **atropelando** quem estiver a até 1,2 m do caminho. O beliscão de antes saiu.
- **Polvo vira montaria:** o macaquinho senta em cima da cabeça dele; o toque continua sendo o **giro** chicoteando em volta, agora com ele montado.
- **Andando montado** (sapo, caranguejo e polvo) ou na arraia, as patas do bicho acompanham o passo.
- **Surfe na arraia:** o macaquinho fica **de lado na prancha** (o quadril de lado, o peito e a cabeça olhando para a frente), joelhos dobrados e braços abertos balançando para equilibrar; **sobe e desce nas "ondas"**; nas curvas ele **e a arraia deitam para dentro**; no deslize (o ataque) **agacha** e a arraia levanta o bico.
- **Ataques em sequência** (como os 3 saltos do sapo): o 2º e os seguintes têm um **aviso curto** e miram de novo. **Peixe-espada:** 2 varridas (a 2ª volta do lado onde a 1ª terminou). **Estrela-do-mar:** se joga girando 2 vezes. **Água-viva:** 3 choques. **Arraia:** 3 rabadas com bote. Um golpe do jogador interrompe a sequência. Depois da última, a pausa de sempre (a hora de bater).
- Código: `ataquesPorSequencia`, `tempoEntreAtaques`, `terminarAtaqueDaSequencia` e `medirAvisoDaSequencia` (`js/mobs.js`); `alturaMontado`, `golpesDeDurabilidade`, `atualizarDeslize`, `animarPassoDoBicho` e `surfarNaArraia` (`js/mobPego.js`); `ESCALA_DO_TOTEM` (`js/totem.js`).

### 9.0.15 Estrelas no tonto, peixe-espada, estrela com 2 quiques, splash e totem (versão 1.0.16, pedido do dono)
- Pedido do dono: "Faça o personagem ficar com as três estrelinhas na cabeça quando está atordoado / Remova tatu e substitua siriema por um peixe-espada / Faça estrela-do-mar ter um limite de ricochete de 2 mobs / Remova peixe-espinho / Faça um sprite de splash quando mobs e o personagem caem na água / Faça um totem com 3 cabeças espalhadas pelo mapa que se juntam e tombam em cima do personagem; quando tombam, eles se espalham e se organizam de novo com uma aura mágica roxa, um em cima do outro". Decisões do dono: o peixe-espada ataca com a "varrida como a seriema"; o totem é um "obstáculo, não morre" e aparece "só a partir da ilha 2".
- **3 estrelas no tonto:** atordoado ou imobilizado (9.0.14), o macaquinho mostra **as 3 estrelinhas** girando na cabeça, mesmo que tenha levado menos golpes (ex.: o bicho explodiu na mão). Passado o tonto, voltam as estrelas dos golpes de verdade.
- **Saíram o tatu e o baiacu** ("peixe-espinho"), com os ataques deles (ricochete do tatu e espinhos/voo em arco do baiacu) e os jeitos de usar na mão. O ricochete continua só na estrela-do-mar.
- **Peixe-espada no lugar da seriema:** nada no ar rente ao chão abanando o rabo e ataca com a **mesma varrida em pêndulo** da seriema (a espada do focinho varre a frente de um lado ao outro e volta, acertando em cada passada). Sem o chute (não tem pernas); a espada alcança um pouco mais (1,7 nas regras; a bicada da seriema era 1,5). Na mão, o macaquinho o **segura pelo rabo como uma espada** (o combo do Espadão escondido, como era com a seriema): 1,5 × o dano, cada golpe do combo gasta 1 dos 9 da durabilidade (9.0.13).
- **Estrela-do-mar capturada quica em até 2 inimigos** (eram 3) e volta para a mão.
- **Splash em pé:** quando um mob ou o macaquinho cai no mar (e, menor, quando um mob pula do mar para a ilha), além do anel de espuma deitado na água, sobe uma **coroa d'água desenhada** (sprite sempre de frente para a câmera: branca-azulada com borda azul e pontas) que pula e cai de volta, e **7 gotas** voam em arco. O do macaquinho é o maior. Código: `criarSplashesEmPe` em `js/efeitosDeParticulas.js` (dentro de `criarEspirrosDeAgua`).
- **Totem de 3 cabeças** (obstáculo, não morre; os golpes passam por ele; não conta para a onda): da **ilha 2 em diante**, ao chegar na ilha nova as 3 cabeças de madeira pintada (vermelha embaixo, verde-mar no meio, amarela com cocar roxo em cima) **caem do céu** em cantos diferentes da ilha. A cada ~3 s descansando (olhando para o jogador), elas **flutuam com uma aura mágica roxa**, girando, uma de cada vez, e **se empilham** a ~2,2 m do jogador; a pilha **balança para trás tremendo** (o aviso, 1,1 s: mira no jogador até a metade e depois trava) e **tomba como uma árvore** na direção dele. A cabeça que encostar no macaquinho acerta **1 estrela** e o joga longe (como os golpes dos mobs). Caídas, ficam 0,5 s no chão e **pulam dando cambalhotas** para cantos da ilha; descansam e recomeçam. Paradas, são sólidas (o macaquinho não atravessa). Com a ilha vencida, somem numa fumaça (a ilha vai afundar). [PROPOSTA nos tempos e distâncias, em `js/totem.js`.]
- Código: estrelas em `atualizar` de `js/telaDeMissao.js`; `js/peixeEspada.js` (modelo e pose), `REGRAS_DO_PEIXE_ESPADA` (`js/mobs.js`), `GIRO_COMO_ARMA` e `partes.pegada` em `colocarComoArma` (`js/mobPego.js`); `inimigosDoArremesso: 2`; `js/totem.js` (máquina de estados: caindoDoCeu ▶ descansando ▶ juntando ▶ balancando ▶ tombando ▶ deitado ▶ espalhando ▶ descansando), `ILHA_EM_QUE_O_TOTEM_APARECE` e `lerCentroDaIlha` (`js/mapaDaArena.js`). `js/tatu.js`, `js/baiacu.js` e `js/seriema.js` saíram.

### 9.0.14 Imobilizado e "Você perdeu" (versão 1.0.15, pedido do dono)
- Pedido do dono: "Troque a mensagem de desmaiou para você perdeu; quando o personagem sofre 3 golpes ele fica imobilizado por 3 segundos e faz um som de passarinho; se ele tomar um golpe imobilizado, perde; quando o mob explode, o personagem fica imobilizado".
- **3 estrelas não perdem mais na hora:** o 3º golpe deixa o macaquinho **imobilizado por 3 s** — parado, sem andar nem atacar, cara de tonto, as 3 estrelas girando — com **passarinhos piando** ("piu-piu" de desenho animado, de 0,45 a 0,75 s um do outro). Aguentou os 3 s: **volta sem estrelas**.
- **Golpe imobilizado = perde:** levar qualquer golpe enquanto imobilizado faz ele **perder**: voa girando para o mar (9.0.11) e a tela escurece com **"VOCÊ PERDEU"** (antes "DESMAIOU..."). Logo depois do 3º golpe ele ainda pisca 1 s sem levar dano (como depois de todo golpe).
- **Bicho explodiu na mão** (9.0.13): o macaquinho fica **imobilizado 3 s** do mesmo jeito (antes, tonto 2 s), com passarinhos; um golpe nesse tempo também perde. As estrelas dele ficam como estavam.
- Código: `imobilizarJogador`, `tempoImobilizado`, `perdeu` e `DURACAO_DO_IMOBILIZADO` (`js/combate.js`); `tocarPassarinho` e `atualizarPassarinhos` (`js/sons.js`); `comecarDesmaio` começa com `combate.perdeu` (`js/telaDeMissao.js`).

### 9.0.13 Durabilidade do bicho e explosão (versão 1.0.14, pedido do dono)
- Pedido do dono: "Faça uma mecânica de durabilidade: cada mob dura 9 golpes; quanto mais perto do limite, mais vermelho e tremendo o mob fica, e ele explode se usar até o final; quando o mob explode, o personagem fica atordoado". Decisões do dono: "Só ataques que acertam" e "Tonto 2 s, sem dano".
- **9 golpes:** cada bicho capturado aguenta **9 ataques que acertam**. Um ataque que acerta vários inimigos (o tatu que ricocheteia em 2, o giro do polvo) gasta **1**; atacar o vento não gasta; acertar um nocauteado (que voa para o mar, 9.0.12) gasta. Na seriema, cada golpe do combo é um ataque. Jogar o bicho no mar não gasta. Capturado de novo depois de perdido, volta com os 9.
- **Aviso:** quanto mais gasto, **mais vermelho** (o brilho do bicho vai do normal até vermelho vivo, crescendo mais no fim) e **mais tremendo**; no último golpe o vermelho **pulsa**.
- **Explosão:** o 9º acerto gasta tudo: assim que o ataque termina (o tatu jogado volta antes), o bicho **explode na mão** — bola de fogo, fumaça, onda de poeira no chão, a câmera treme e toca um **"bum"**. Ele some (vale como derrotado; os pontos já vieram na captura). O macaquinho fica **atordoado 2 s** (não anda nem ataca), sem ganhar estrela; a mão fica vazia (o tapa volta). **Desde a versão 1.0.15: imobilizado 3 s** (9.0.14).
- Código: `GOLPES_DE_DURABILIDADE`, `registrarAcertoDoBicho` e `explodirMobPego` (`js/mobPego.js`); `mostrarDesgaste` e `limparDesgaste` (`js/desgasteDoBicho.js`: cada mob ganha uma cópia própria dos materiais na primeira vez que é pego, só para ficar vermelho sozinho); `explodir` (`js/mobs.js`); `criarBolasDeFogo` (`js/efeitosDeParticulas.js`); `tocarExplosao` (`js/sons.js`).

### 9.0.12 Golpe a cada toque, nocauteado voa e preparo do arremesso (versão 1.0.13, pedido do dono)
- Pedido do dono: "Quando o personagem bate em um mob atordoado e já tem um mob capturado, o mob atordoado é jogado pra fora da ilha / Faça o personagem dar golpes sem cooldown, toda vez que eu tocar ele golpeia / Quando segura o botão faz uma animação de se preparar para jogar o mob". Decisão do dono: "Prepara e joga ao soltar".
- **Nocauteado voa para o mar:** com um bicho na mão, qualquer ataque dele que acerte um mob **nocauteado** (3 estrelas, 9.0.11) o **arremessa para fora da ilha** em arco, na direção do golpe (sem direção: do macaquinho para ele), 4 m para fora da beira. Cai com espirro d'água e conta como derrotado (pontos e onda). De mãos vazias, o tapa no nocauteado continua **capturando**.
- **Sem recarga:** **todo toque golpeia.** O tapa no meio de outro tapa resolve o golpe do anterior na hora (se ainda não tinha batido) e começa outro. Com o bicho na mão, a recarga entre os ataques **saiu** (era de 0,05 a 0,6 s por bicho) e um toque no meio de um ataque (beliscão, giro do polvo, choque, surfe) começa o próximo na hora. Quando o bicho está longe (tatu, estrela-do-mar ou baiacu jogados) ou o sapo está no ar, o toque **fica guardado** e sai assim que o bicho volta ou o sapo pousa. A seriema continua no combo do Espadão, que já guarda o toque.
- **Preparo do arremesso:** com um bicho na mão, **segurar o dedo parado 0,35 s** (era 0,45 s) começa o preparo: os dois braços levam o bicho **para cima e para trás da cabeça**, o corpo inclina para trás, o rosto fica bravo e, pronto (0,35 s), ele **treme de força**. **Soltando o dedo**, joga o bicho no mar (9.0.11). Se apanhar no meio, o preparo acaba sem jogar; se outro dedo encostar ou o sistema cortar o toque, desiste sem jogar.
- Código: `aoApanharNocauteado` (`js/mobs.js` chama; `js/telaDeMissao.js` acha o ponto no mar); `golpearComTapa` (`js/tapa.js`); `temToqueGuardado`, `comecarPreparoDoArremesso`, `atualizarPreparoDoArremesso`, `soltarPreparoDoArremesso` (`js/mobPego.js`); `aoSoltarSegurado` e `aoCancelarSegurado` (`js/entrada.js`).

### 9.0.11 Nocaute, tapa que bate e jogar no mar (versão 1.0.12, pedido do dono)
- Pedido do dono: "faça um golpe de tapa para quando a mão está vazia / segurar o toque joga o mob capturado pra fora da ilha / quando você derrota um mob novo você não segura ele automaticamente / quando mobs ficam com 3 estrelas na cabeça ficam atordoados parados e podem ser jogados pra fora da ilha / se o personagem bate em um mob atordoado com as mãos vazias ele captura o mob e usa como arma / o personagem é jogado pra fora da ilha quando perde também". Decisões do dono: "6 s e volta a lutar", "Pegar e segurar o toque", "Voa em arco e cai no mar".
- **Tapa que bate:** de mãos vazias, o tapa (9.0.6) agora **dá 1 estrela** no mob da frente, como qualquer golpe (som, sangue e combo iguais). Não captura mais na hora.
- **Nocaute:** a **3ª estrela não derrota mais**: o mob fica **nocauteado** — parado, tonto, com as 3 estrelas girando — por **6 s**. Depois **acorda** com as estrelas zeradas e volta a lutar. Golpes num nocauteado não fazem nada (nem renovam os 6 s).
- **Capturar:** o **tapa num mob nocauteado** o captura (com a comemoração, 9.0.10) e ele vira a arma do personagem, como antes. Mob acordado não é capturado.
- **Sem troca automática:** derrotar um mob com o bicho da mão **não troca mais o bicho**; o derrotado só fica nocauteado (o "Trocar" de 9.0.5 saiu).
- **Jogar no mar (segurar o toque):** com um bicho na mão, **segurar o dedo parado ~0,45 s** faz o macaquinho erguer o bicho acima da cabeça e **arremessá-lo para fora da ilha** em parábola (o mesmo arco de 1.0.11), na direção em que está virado. Cai com espirro d'água e some, contando como derrotado. Assim as mãos ficam livres para capturar o próximo nocauteado.
- **Ondas:** como o mob não morre mais com 3 estrelas, para vencer a onda é preciso **capturar** os nocauteados (conta como derrotar, igual a antes) — e jogar o bicho da mão no mar para ter a mão livre de novo.
- **Jogador perde:** com 3 estrelas (desde a versão 1.0.15: levando um golpe imobilizado, 9.0.14), o macaquinho **voa num arco girando para trás** (cambalhotas) na direção do último golpe até o mar, 5 m para fora da beira; cai com espirro d'água e some, a tela escurece ("DESMAIOU...", desde a 1.0.15 "VOCÊ PERDEU") e volta à tela de início. No lugar do tombo de lado.
- Código: `ficarAtordoado` com `DURACAO_DO_NOCAUTE`, `acordarDoNocaute`, `estaNocauteado` (`js/mobs.js`); `DANO_DO_TAPA` (`js/tapa.js`); `jogarMobPegoNoMar` e `atualizarArremessoNoMar` (`js/mobPego.js`); gesto `aoSegurar` (`js/entrada.js`, `TEMPO_PARA_SEGURAR`); `comecarVooParaOMar` e `atualizarDesmaio` (`js/telaDeMissao.js`).

### 9.0.10 Comemoração da captura (versão 1.0.10, pedido do dono)
- **Versão 1.0.11 (pedido do dono: "ele não pula, mostra o mob para a tela e volta o jogo"):** sem o pulinho e sem apontar. Ele vira de frente para a câmera e **ergue o bicho bem alto com a mão esquerda** (um pouco para o lado), a outra mão junto do corpo, o peito estufado e a **cara feliz** (decisão do dono: "uma mão erguida"); o bicho cresce um pouco; zoom in e zoom out; depois o jogo volta. O texto abaixo é da 1.0.10.
- Pedido: "quando o personagem pega um bicho, faz uma animação dele pegando e apontando para a câmera, e dá zoom in e zoom out". Decisão do dono: **o jogo congela** durante a animação.
- Logo que o **tapa captura** um bicho, por **~1,4 s**: os inimigos, as ondas e o tempo param; o macaquinho **vira de frente para a câmera**, **levanta o bicho com a mão esquerda** (para o lado, sem tampar o rosto), **aponta para a câmera com a direita** e dá um **pulinho**, e o bicho cresce um pouco. A câmera **chega perto (zoom in)** e depois **volta (zoom out)** para o lugar de jogo. Depois, tudo continua de onde parou, com o bicho na mão do jeito normal.
- Toques na tela durante a animação são ignorados. Trocar de bicho ao derrotar um inimigo com ele **não** comemora (aconteceria a toda hora). Código: `js/comemoracaoDaCaptura.js` e `enquadrarComemoracao` em `js/camera.js`.

### 9.0.9 Bichos do mar na mão (versão 1.0.9, pedido do dono)
- **Versão 1.0.10 (pedido do dono: "remova o ouriço-do-mar"):** o ouriço saiu do jogo, com a armadilha de espinhos. O que está abaixo sobre ele ficou como registro.
### 9.0.9 Bichos do mar na mão (versão 1.0.9, pedido do dono)
Os 4 mobs novos (12) também são pegos pelo tapa e usados sem limite [números em PROPOSTA]:
- **Estrela-do-mar:** em cima da cabeça. O toque a **lança como estrela ninja**: ela gira, **quica em até 3 inimigos** (indo reto de um para o outro) e volta para a mão, como o tatu.
- **Água-viva:** em cima da cabeça, como **guarda-chuva elétrico**. Cada toque dá um **choque em volta** do personagem (~2,6 m), com raios e o zumbido elétrico; recarga de 0,6 s.
- **Ouriço-do-mar:** em cima da cabeça. Jogado **em arco** até o inimigo, **gruda onde cai** e fica eriçado por **3 s**, espetando (uma vez cada) quem encostar; depois volta pulando para a mão.
- **Arraia:** o personagem fica **em pé em cima dela** (surfando, braços abertos). Cada toque é um **deslize rápido** de ~6 m em meio segundo na direção do inimigo mais perto, **atropelando** todo mundo no caminho.

### 9.0.8 Bichos da praia na mão (versão 1.0.8, pedido do dono)
- **Versão 1.0.9 (pedido do dono: "remova a tartaruga"):** a tartaruga saiu do jogo, com o casco que bloqueava pela frente. O que está abaixo sobre ela ficou como registro.
Os 4 mobs novos (12) também podem ser pegos pelo tapa e usados sem limite, como os outros:
- **Caranguejo:** seguro na frente do corpo. Cada toque dá um **botezinho** até o inimigo e um **beliscão rápido** em quem estiver na frente (recarga bem curta: golpes rápidos de perto).
- **Tartaruga:** em cima da cabeça, escondida no casco. O toque **joga o casco**, que **desliza reto** e acerta **todo mundo no caminho**; ao bater numa parede ou na beira (ou depois de ~9 m) volta deslizando para a mão.
- **Baiacu:** em cima da cabeça. Jogado **em arco** até o inimigo, **explode em espinhos** onde cai (acerta todo mundo a ~2,6 m) e volta pulando para a mão.
- **Polvo:** seguro na frente. O toque faz o personagem **girar duas vezes com ele**, acertando **todo mundo em volta** (~2,4 m).
- **Tartaruga de frente:** o tapa que vem pela frente **bate no casco** ("tonc") e não pega; é preciso dar a volta (ela vira devagar). **Baiacu inchado** não pode ser pego (espinhos).

### 9.0.7 Estrelinhas no lugar da vida (versão 1.0.6, pedido do dono)
- Pedido do dono: "Remova mecânica de vida: mobs são derrotados com 3 golpes e chefes com 9. Os golpes são demonstrados como estrelinhas circulando a cabeça dos inimigos; cada golpe adiciona uma estrelinha e com 3 o inimigo é derrotado; se parar de golpear, as estrelinhas vão sumindo". Decisões: "Estrelas nele também" (no jogador) e "Uma a cada 2 s".
- **Não existe mais vida em pontos.** Todo golpe que acerta vale **1 estrelinha**, não importa o ataque (o "dano" das fichas não conta mais; só as partes do chefe ainda o usam para quebrar).
- **Mob:** cada golpe acende uma estrela amarela girando em roda **em cima da cabeça**; **desde a versão 1.0.12 a 3ª nocauteia por 6 s** (9.0.11). Antes: a **3ª derrota** (some na fumaça ou, se foi o bicho do jogador que bateu, vira o bicho novo, 9.0.5). Os outros golpes ainda **travam o mob 0,4 s** e cortam o ataque. O atordoamento por 3 golpes seguidos saiu (o 3º agora derrota).
- **Chefe:** a roda tem **9 estrelas** (maiores); a **9ª derrota**. Os machucados e a fúria seguem a proporção de estrelas (ex.: fúria com 35% e 70% delas).
- **Jogador:** cada golpe que ele leva acende uma estrela na cabeça dele (e ele **perde o bicho** que segurava, como antes); com **3 ele desmaia** e volta à tela de início. **Desde a versão 1.0.15, com 3 ele fica imobilizado 3 s e só perde se apanhar nesse tempo** (9.0.14).
- **Sumindo:** quem fica **2 s sem apanhar** perde uma estrela; depois mais uma a cada 2 s, até zerar. Cada estrela aparece com um pulinho e some encolhendo.
- **Sons** (16): cada estrela nova toca um "plim", **uma nota mais alta a cada estrela seguida**; a que some toca um "piu" descendo.
- Código: `levarUmGolpe`, `deixarEstrelasSumirem` e `criarEstrelinhas` em `js/estrelinhas.js` (constantes `GOLPES_PARA_DERROTAR_MOB` 3, `GOLPES_PARA_DERROTAR_CHEFE` 9, `GOLPES_PARA_DERROTAR_JOGADOR` 3, `TEMPO_PARA_UMA_ESTRELA_SUMIR` 2). No código, `vida` passou a ser "golpes que ainda faltam".

### 9.0.6 Tapa de mão aberta (versão 1.0.4, pedido do dono)
- Pedido do dono: "Faça personagem ter um ataque de tapa com a mão aberta. Quando dá um tapa em um inimigo ele captura ele. Na animação do tapa o braço estica e a mão aumenta". Decisão do dono: "Mão vazia: tapa; com bicho: ataque do bicho". Código em `js/tapa.js`.
- **De mãos vazias, cada toque na tela dá um tapa** com a mão direita aberta (0,45 s). O corpo **vira para o bicho mais perto** que dá para pegar (até 4,5 m), o braço vai para trás e para o lado, depois **varre para a frente esticando como borracha** até o bicho (até 8 vezes o tamanho), com a **mão crescendo até quase o dobro**; segura um instante e encolhe de volta.
- **Desde a versão 1.0.12** o tapa dá 1 estrela e só captura o mob **nocauteado** (9.0.11).
- **Captura:** no momento do golpe (0,2 s), o bicho que estiver **na frente** (até 60° para cada lado) e **ao alcance** (3,4 m mais o corpo dele, na mesma altura) é **capturado** (como antes, 9.0.5). Tapa no vazio não faz nada. Chefes não são pegos.
- **Saiu:** o personagem **não pega mais sozinho ao encostar** num mob (era da 0.20.71) e **tocar em cima do mob** não é mais o jeito de capturar: qualquer toque dá o tapa. Com um bicho na mão, o toque continua usando o ataque dele.
- Durante o tapa o personagem continua andando com o joystick; levar um golpe, esquivar ou desmaiar corta o tapa.

### 9.0.5 Bicho capturado, sem espada (versão 0.20.70, decisão do dono)
- **Desde a versão 1.0.4 a captura é pelo tapa** (9.0.6): o que está abaixo sobre tocar no mob e pegar ao encostar ficou como registro.
- Pedido do dono: "Remova a espada e o pulo, o personagem pega o inimigo quando o jogador toca nele e fica com aquele bicho até derrotar o próximo e quando derrotar o próximo pega ele". Código em `js/mobPego.js`; gestos em `js/telaDeMissao.js`.
- **Sem espada, pulo, mergulho nem lançador nas missões.** O Espadão continua equipado só por dentro (escondido): dá o dano de base (7) e o combo que a seriema usa. **No HUB também fica escondido** (versão 0.20.71, pedido do dono: "Remova o espadão quando o personagem esta no hub").
- **Capturar:** sem bicho na mão, **tocar num mob** faz o personagem pegá-lo, **só se ele estiver perto** (até 3,5 m mais o corpo do mob; o toque precisa cair a até 90 px do meio dele na tela). Mob longe: o toque não faz nada. A ave voando também pode ser pega, se estiver perto. Chefes não são pegos.
- **Pegar ao encostar (versão 0.20.71, pedido do dono: "Quando ele nao esta segurando um monstro faça ele segurar quando chegar perto"):** de mãos vazias, quando o personagem **chega a até 1,5 m do corpo de um mob** (na mesma altura: a ave voando lá no alto não conta), **pega sozinho** o mais perto. Os mobs esperam a 3,2 m, então é preciso andar até eles. Depois de **perder o bicho** (dano), fica **1,5 s sem pegar sozinho**, para o bicho atordoado do lado não voltar na hora. O toque continua pegando de mais longe (até 3,5 m).
- **Atacar:** com o bicho na mão, **cada toque usa o ataque dele, sem limite** (os ataques e danos de 9.0.4 continuam). O **tatu** jogado rola e **volta para a mão** (desde a versão 1.0.2 ricocheteia de inimigo em inimigo, ver abaixo); o **gavião** (saiu na 0.20.72) volta para cima da cabeça depois do rasante. Havia uma recarga curta entre os ataques (bolhas 0,45 s, rasante 0,35 s); **saiu na versão 1.0.13** (9.0.12).
- **Tatu ricocheteando (versão 1.0.2, pedido do dono: "Quando o jogador captura o tatu faça o tatu ricochetear em outros inimigos, no maximo 2 e voltar para o jogador"):** jogado, o tatu **rola (11 m/s) virando na direção do inimigo mais perto**. Ao acertar, **quica para trás e vira para o próximo inimigo que ainda não levou**. Depois de **2 inimigos** (ou se não houver mais nenhum), ele **volta rolando até o personagem**, que o pega de novo a menos de 0,9 m. Nas paredes e na beira da ilha ele ricocheteia como antes. Se demorar mais de 5 s, aparece direto na mão. Dano 3× por acerto, como antes. Código: `estadoArremessado` (`js/mobs.js`), constantes `*_DO_TATU_ARREMESSADO`.
- **Ricochete em linha reta (versão 1.0.4, pedido do dono: "Faça o ricochete do tatu ser em linha reta"):** o tatu jogado **não faz mais curva**: sai **reto até o inimigo**, depois do acerto sai **reto até o próximo** e volta **reto até o personagem** (aponta direto para o alvo a cada quadro, em vez de virar 7 rad/s). Saiu o "quica para trás". Batendo numa parede, segue a direção do quique por 0,25 s antes de mirar de novo (senão ficava empurrando a parede). **Versão 1.0.5:** se bater em algo **na volta** (parede ou beira da ilha), aparece na mão logo em seguida, em vez de ficar preso até os 5 s.
- **Trocar (saiu na versão 1.0.12, 9.0.11):** quando o bicho **derrota um inimigo**, o personagem **pega o derrotado** (ele volta inteiro, já do lado do jogador) e o **bicho antigo some numa fumaça, deixando a carne** (decisão do dono).
  - **Versão 1.0.11 (pedido do dono: "quando o jogador derrota um mob e captura, ele joga o antigo no mar fazendo o mesmo movimento de parábola"):** o bicho antigo **é jogado no mar num arco** (parábola) da mão até a água, a 4 m para fora da beira da ilha, **na direção em que o macaquinho está virado**; ao cair, faz um **espirro d'água** e some (conta como derrotado, igual à fumaça de antes). Código: `jogarNoMar` e `estadoCaindoNoMar` (`js/mobs.js`), `trocarMobCapturado` (`js/mobPego.js`).
- **Ondas:** capturar um mob **conta como derrotá-lo** para a onda. O bicho **continua na mão de uma onda para a outra** e também na luta com o chefe.
- **Levar dano:** o personagem **pisca** enquanto não pode levar outro golpe (1 s; o piscar tinha saído na 0.20.48) e **perde o bicho**, que cai **atordoado 1,5 s** e volta a lutar (decisão do dono). Se ele era da onda atual, volta a faltar; se veio de uma onda anterior, vira um inimigo a mais nela.
- **Esquiva (deslizar; saiu na versão 1.0.18, 9.0.17, e deslizar para cima voltou a pular):** um deslize rápido fazia uma **cambalhota de 3,2 m em 0,32 s** para aquele lado (na tela: para cima = para longe da câmera, como o joystick). Durante a esquiva não leva dano. Recarga de 0,25 s.
- O que está em 9.0.4 sobre o mergulho e os usos contados ficou como registro.

### 9.0.4 Pegar o mob no mergulho (versão 0.20.69, decisão do dono; trocado pela 9.0.5 na 0.20.70)
- Pedido do dono: "Se o personagem fizer um mergulho em um mob, ele pega o mob e usa o ataque dele". Código em `js/mobPego.js`.
- **Pegar:** a pancada do mergulho que pega mobs no chão **pega o mais perto deles** (os outros são empurrados como antes). Chefes não são pegos. Ave voando não é pega: primeiro precisa ser derrubada.
- **Usar:** com o mob na mão, **cada toque de ataque gasta um uso** (o combo normal não sai, exceto com a seriema). O ataque vai na direção do **inimigo mais perto** (até 10 m) ou, sem inimigo, para a frente.
  - **Tatu (1 uso):** segura a bola **em cima da cabeça** e **joga**. Ela rola rápido (11 m/s), ricocheteia até 3 vezes mirando no inimigo mais perto e acerta cada inimigo que encostar (de novo depois de cada ricochete), **dano 3×** a arma. Depois vira fumaça.
  - **Sapo saltador (3 usos):** o jogador **monta** nele. Cada toque é um **salto** até o inimigo (até 8 m; sem inimigo, 4 m para a frente); no pouso, pancada em volta (2,2 m) com **dano 2×** e a onda de poeira.
  - **Sapo de bolhas (3 usos):** segura **na frente do peito**. Cada toque solta **uma bolha** rápida (4,5 m/s) que vira atrás do inimigo mais perto e estoura nele, **dano 2×**. Não machuca o jogador nem pode ser estourada por ele.
  - **Seriema (3 usos):** segura **pelo pescoço** e bate com ela **como se fosse o Espadão**: cada toque é um golpe do combo normal, com **dano 1,5×**. O Espadão some enquanto isso.
  - **Gavião (1 uso):** segura **em cima da cabeça** batendo as asas e dá um **rasante**: voa baixo e rápido (até 7 m em 0,45 s) até o inimigo, acertando uma vez cada um no caminho, **dano 3×**.
- **Depois do último uso, o mob morre** (decisão do dono): vira fumaça, deixa a carne e conta para a onda, como se tivesse sido derrotado.
- **Soltar:** sem usar por **6 s**, levando um golpe, ou começando a escalar, o jogador **solta** o mob, que cai **atordoado 1,5 s** e volta a lutar.
- Com um mob na mão não há mergulho nem lançador (deslizar para cima vira só pulo). A arma some da mão enquanto ele está lá.

### 9.0.3 Números ÷ 10 (versão 0.20.69, decisão do dono)
- **Vida e dano divididos por 10**, arredondados, **mínimo 1** (decisão do dono): o personagem tem **10 de vida**; o Espadão tira **7**; a carne do espeto dá **+2** de vida máxima.
- As fichas dos mobs e dos chefes continuam na escala antiga: o dano que chega ao jogador é dividido por 10 num lugar só (`FATOR_DOS_NUMEROS`, em `causarDanoNoJogador`, `js/combate.js`). Todo ataque de mob tira **1** (o personagem aguenta 10); os golpes dos chefes tiram **1 ou 2**.
- **Vida dos mobs × 3** (decisão do dono): 0,6 × 3 ÷ 10 = **0,18 × as regras** (`MULTIPLICADOR_DA_VIDA_DOS_MOBS`): seriema **72**, gavião **58**, sapo saltador **63**, sapo de bolhas **54**, tatu **81** (uns 10 golpes do Espadão).
- **Vida dos chefes × 2** (decisão do dono): Capelobo **360**, Mula **420** (a ficha ÷ 10 × 2). As partes do corpo quebram com 26/22/22 (Capelobo) e 28/24/24 (Mula).
- O que está abaixo com números de 100 de vida e 70 de dano ficou como registro.

### 9.0.2 Mobs mais fracos (versão 0.20.65, decisão do dono)
- **Vida dos mobs pela metade:** **0,6 × as regras** (`MULTIPLICADOR_DA_VIDA_DOS_MOBS`; era 1,25): seriema **240**, gavião **192**, sapo saltador **210**, sapo de bolhas **180**, tatu **270**. Morrem com **uns 3 golpes** do Espadão.
- **Dano dos mobs pela metade:** **0,5 × as regras** (`MULTIPLICADOR_DO_DANO_DOS_MOBS`; era 1): bicada da seriema 5, chute 8. O personagem (100 de vida) aguenta **uns 16 a 20 acertos**.
- **Sem fuga:** o mob não foge mais com a vida baixa; luta até o fim.
- Chefes sem mudança.

### 9.0.1 Vida balanceada (versão 0.20.64, decisão do dono)
- A vida em pontos (abaixo, 9.0) saiu: **voltou a vida em números, com barras** (HUD em 6). O dano da arma volta a contar.
- **Metas do dono:** mob morre em **uns 5 a 6 golpes**, o personagem aguenta **uns 8 a 10 acertos**, chefe aguenta **uns 25 a 30 golpes**.
- **Personagem: 100 de vida.** Cada ingrediente de vida do espeto dá **+20** (carne e cogumelo) ou **+25** (espinho de mandacaru).
- **Mobs:** vida das regras **× 1,25** (`MULTIPLICADOR_DA_VIDA_DOS_MOBS`): seriema **500**, cachorro-do-mato **600**, gavião **400**. Dano das regras sem desconto (bicada 10, chute 12...).
- **Chefes:** vida da ficha (Capelobo 1800, Mula 2100, Seriema gigante 2300, Cachorro gigante 2400), proteção de volta, dano **× 0,8** (`MULTIPLICADOR_DO_DANO_DOS_CHEFES`).
- **Continua da 0.20.63:** mob morto some na hora numa fumaça (a carne vai direto para a coleta), mergulho sem dano, golpes mais lentos, pulo com prioridade, só o Espadão.

### 9.0 Vida em pontos, só o Espadão (versão 0.20.63, decisão do dono)
- **Vida em pontos:** o personagem e **cada mob têm 9 pontos**; os **chefes têm 30** (decisão do dono). **Todo acerto tira 1 ponto**, qualquer que seja o golpe ou o ataque (o dano da arma, a proteção do chefe e o couro grosso não contam mais para a vida). 9 acertos: o personagem desmaia, o mob morre.
- **Mob morto some na hora numa fumaça** (decisão do dono): não fica corpo no chão; a **carne crua vai direto para a coleta** (sem a animação de mostrar, para não parar a luta). O chefe derrotado continua caindo e deixando o corpo com as partes.
- **Mergulho sem dano** (decisão do dono): a pancada do mergulho e o mob jogado para baixo **não tiram ponto**; continuam empurrando e fazendo o mob quicar. **Desde a versão 0.20.66 (decisão do dono) o mergulho não atordoa mais** (nem mob nem chefe).
- **Golpes mais lentos** (decisão do dono): os golpes andam no tempo das tabelas de combo (`RAPIDEZ_DOS_GOLPES` = 1; era 1,35 desde a 0.20.28).
- **Pulo com prioridade** (decisão do dono): deslizar para cima no chão **corta na hora** qualquer golpe (preparo, corte ou volta) e o fim do mergulho. A janela do lançador (toque e logo deslize para cima) ficou menor (0,2 s; era 0,5 s), para o deslize depois de golpear virar pulo.
- **Só o Espadão** (decisão do dono): Facões duplos e Facões do Capelobo saíram. Saves antigos ficam com um Espadão só (save versão 17). Sem forja nem melhorias: o Ferreiro só conversa e o Baú só tem o Inventário.
- **Sem efeito de dano na comida:** o Cogumelo (antes "de força", +25% de dano) passou a dar +1 ponto de vida, como a carne e o espinho de mandacaru.
- O que está abaixo sobre facões, dano em números, melhorias e forja ficou como registro do que existia antes.

### 9.1 Armas
- **Sem mão direita e esquerda** (versão 0.20.43, decisão do dono): o jogador escolhe **uma arma**, que já diz o que vai em cada mão: **Facões duplos** (um facão em cada mão), **Facões do Capelobo** (o par de facões de osso) ou **Espadão** (2 mãos). Não há ataque com punhos (decisão do dono). (Antes da 0.20.43 cada mão tinha a sua arma.)
- **Tipos de arma (etapa 16.8, decisão do dono):**
  - **Facão** (1 mão): a arma inicial.
  - **Espadão** (2 mãos): um **facão gigante** (etapa 16.11, decisão do dono): lâmina de um fio só que alarga perto da ponta, guarda de latão em anel e cabo longo de madeira.
  - **Martelo-ferradura: saiu na versão 0.20.43** (decisão do dono; existiu de 0.20.1 a 0.20.42, 1 mão, mais lento e mais forte que o facão). Quem tinha perdeu o martelo, sem devolver materiais.
  - **Pistola e canhão: fora por enquanto** (versão 0.20.21, decisão do dono). Saíram do Ferreiro, do Baú, do combate (tiro, bala, ajuda na mira, recarga e as animações deles) e do modo de teste. Quem tinha ficou com um **facão comum** no lugar (save versão 15). O código está guardado no histórico do git (versão 0.20.20), para voltar quando houver um jeito novo de recarregar.
- **Armas de 2 mãos** (espadão): golpes mais largos e um pouco mais lentos, com combos próprios (versão 0.20.24, ver 9.2). O modelo fica preso na mão direita. **Fica apoiada no ombro direito** o tempo todo (etapa 16.11, decisão do dono: parado, correndo, na guarda e no HUB), com a lâmina para trás, por cima do ombro, e a mão esquerda livre. **Só sai do ombro durante o golpe**: aí vem rápido para a frente, **a mão esquerda segura o cabo logo abaixo** (a animação calcula o braço esquerdo até o cabo) e depois volta para o ombro.
- **Dois gestos de ataque** (versão 0.20.21, decisão do dono), que desde a **versão 0.20.22** se juntam em **combos** (ver 9.2):
  - **Golpe fraco (F)** = **toque rápido**: rápido, **1x o dano** da arma. Com duas armas de 1 mão, as mãos se revezam.
  - **Golpe forte** = segurar o toque: **saiu na versão 0.20.44** (decisão do dono). Era o antigo ataque pesado: agacha com a arma lá embaixo e sobe varrendo de baixo para cima, terminando esticado com a arma no alto. **1,3x o dano** (decisão do dono, antes 2x), alcance um pouco maior (1,6 m) e mais lento (~0,6 s). **Não lança ninguém para o alto** (versão 0.20.15, decisão do dono). O chefe e o boneco de treino reagem um pouco mais a ele (só visual).
  - No ar, os golpes são os mesmos, e o personagem cai como os mobs (versão 0.20.46). Deslizar para baixo no ar faz o mergulho (5.2.1).
- **Área do golpe** (versão 0.20.15, decisão do dono): golpe fraco e forte acertam todos os inimigos num **leque de 160°** (80° para cada lado; versão 0.20.20, antes 120°) **para onde o personagem está virado**, até o alcance da arma (antes ~103°).
- **Sem ícone da arma no HUD** (versão 0.20.15, decisão do dono).
- **Modo de teste (etapa 16.10, pedido do dono):** enquanto `MODO_DE_TESTE_COM_TODAS_AS_ARMAS` (em `js/save.js`) estiver ligado, todo save ganha uma arma de cada tipo ao começar a partida. **Desligar antes de publicar.**
- O personagem **começa o jogo com dois facões comuns** (aço, guarda de latão e cabo de madeira).
- A aparência de cada facão vem do chefe derrotado (ex.: Facão do Capelobo, de osso, com dentes no dorso e cabo de pelo).
- **Modelo:** o facão fica no punho fechado, com a lâmina continuando o antebraço, a ponta um pouco para a frente e para fora (em V) e o fio virado para fora, para a parte larga da lâmina aparecer de frente e de costas. Código: `js/armas.js`.

- 1 toque = 1 passo do combo (ver 9.2). Não há carga.
- O que varia entre as armas: **aparência, mãos, dano base, lista de combos e raridade**. Os tipos de dano (9.6) e a durabilidade (9.7) saíram do jogo.
- **Dano base:** vem da origem da arma (o chefe ou material). Os facões iniciais dão **40**.
- **Direção:** o golpe sai para onde o personagem está virado.

### 9.2 Combos (versão 0.20.22, decisão do dono)
Código: tabela `COMBOS` em `js/combos.js`; motor em `js/combate.js` (`comecarPassoDoCombo`, `atualizarPassoDoCombo`); poses em `js/animacaoDoPersonagem.js` (`aplicarPoseDoCombo`). Visualizador: `index.html?visualizar=combos`.
- **F** = toque; **L** = **lançador** (no chão, tocar e, em até 0,5 s, deslizar para cima; versão 0.20.53, antes era deslizar para baixo e para cima). Toques seguidos formam o combo. Cada passo tem animação própria: **preparo → golpe → recuperação**.
- **Sem segurar** (versão 0.20.44, decisão do dono): o **S** (segurar o toque) e todos os golpes com ele saíram: Golpe forte, Estocada dupla, Pião, Descida dupla, Cruz descendente, Estocada longa, Corte vertical e Queda de lâmina.
- **Lançador** (versão 0.20.44, decisão do dono): corte de baixo para cima com a mão direita (agacha com a lâmina embaixo e atrás e sobe esticando até o alto), **1,2x o dano**, alcance 1,6 m (espadão 1,9 m). **Os mobs atingidos sobem** (8,5 m/s, ~2,6 m) e **o jogador sobe junto** com a mesma força, para continuar o combo no ar com toques (a lista do ar). **Chefes e gigantes levam o dano mas não sobem.** **Desde a versão 0.20.53 (decisão do dono) o jogador sempre sobe**, mesmo errando ou só pegando chefe. Também desde a 0.20.53 o mob lançado **sempre** vai para o ar com o jogador, mesmo se estava no meio de um ataque (o ataque é cortado; só o contra-ataque continua), e os dois sobem e descem juntos (antes, um mob que estava avisando ou atacando ficava no chão — era um erro). Começa um combo novo (no meio de um combo, o lançador sai no lugar do próximo passo). No ar não sai (deslizar para cima no ar não faz nada). Constantes: `VELOCIDADE_DO_LANCADOR` (`js/combate.js`) e `JANELA_DO_LANCADOR` (`js/telaDeMissao.js`).
- **Curva do golpe** (versão 0.20.45, decisão do dono: mais quadros no final): entre o preparo e o instante do golpe, a lâmina **sai rápido e desacelera no fim do corte** (antes acelerava até o fim), então o final do movimento fica mais tempo na tela. Os tempos (preparo, golpe, duração) não mudaram. **Versão 0.20.46 (decisão do dono): mais exagerada**: a lâmina percorre ~67% do caminho no primeiro quinto do tempo e o resto vai bem devagar até o fim (curva de potência 5; na 0.20.45 era 3).
- **Janela do combo:** o próximo toque precisa vir **durante o golpe ou até 0,35 s depois** dele; senão o combo volta ao começo (`JANELA_DO_COMBO`).
- **Rapidez dos golpes** (de 0.20.28 a 0.20.62; na 0.20.63 voltaram ao tempo das tabelas, ver 9.0) (versão 0.20.28, decisão do dono): todos os golpes de todas as armas andam **35% mais rápido** que os tempos das tabelas (`RAPIDEZ_DOS_GOLPES` em `js/combate.js`; o martelo continua mais lento que as outras armas). Pular no meio de um golpe e mergulhar logo depois de pular funcionam na hora (o golpe é cortado). A pancada do mergulho deixa o personagem parado 0,3 s (antes 0,4 s). (Na 0.20.28 o deslize para cima/baixo disparava no meio do movimento; voltou a contar ao soltar na 0.20.29, decisão do dono.)
- **Cortar o fim do golpe** (versão 0.20.29, decisão do dono: personagem mais responsivo): depois que o golpe acerta (e da pose parada dos finalizadores), a volta da pose pode ser cortada: **mexer o joystick** já sai andando (o combo continua valendo pela janela), e um **toque guardado** começa o próximo passo na hora, sem esperar a pose voltar. No mergulho, depois da pancada parada no chão, andar, pular ou golpear corta o corpo levantando.
- **Toque guardado:** um toque (ou o lançador) feito durante o golpe fica guardado (só o último). **Sem espera (versão 0.20.46, decisão do dono):** ele sai **no instante do acerto** do golpe atual, sem a pose parada nem a volta (antes esperava a pose segurada, 0,03 s nos golpes normais e 0,22 s nos finalizadores). Antes do acerto o toque espera, para todo golpe dar o dano.
- **O dano sai no momento do golpe** (quando a lâmina passa), não no começo do passo.
- **Fora da lista = combo novo** (decisão do dono): se a sequência não existe (ex.: F L), a entrada começa um combo novo (F L = primeiro corte, depois o lançador).
- **Finalizadores (FINAL):** dano maior, pausa de impacto e tremor maiores, preparo mais longo, **pose final segurada um instante** e recuperação longa (o personagem fica parado e vulnerável). Depois do finalizador o combo recomeça.
- **Só o lançador joga para o alto** (de 0.20.15 a 0.20.43 ninguém era lançado) e **sem marcas na tela** (0.20.21).
- **Passinho:** cada golpe dá um passo para a frente (`avanco`). **Durante o golpe o personagem não anda nem vira** (antes andava a 50%); **entre os golpes o joystick vira o personagem**.
- **Interromper:** deslizar para cima no chão (pulo), deslizar para baixo no ar (mergulho) e levar dano cortam o combo.
- **Cada mão com a sua arma** (de 0.20.22 a 0.20.42): valia a lista da mão direita. Desde a 0.20.43 as duas mãos têm sempre a mesma arma (um par ou uma de 2 mãos).
- **Área:** "leque" = 160° na frente (ver 9.1); "volta" = 360° em volta do personagem.
- **Tabela** (cada linha: sequência, nome, animação, mão, multiplicador, preparo, golpe, duração, alcance, avanço, área, pausa, tremor). Os tempos são em segundos desde o começo do passo.

**Facões no chão** (etapa 1, versão 0.20.22):

| Sequência | Golpe | Mão | Dano | Detalhe |
|---|---|---|---|---|
| F | Corte diagonal direita | direita | 1x | |
| F F | Corte diagonal esquerda | esquerda | 1x | |
| F F F | Corte horizontal direita, com giro de quadril | direita | 1,1x | |
| F F F F | **FINAL "Corte em X"** | duas | 2x | as duas lâminas cruzam na frente |
| L | **Lançador** (versão 0.20.44) | direita | 1,2x | de baixo para cima; mobs sobem e o jogador sobe junto |
| ~~F S, F F S, S, S S~~ | Estocada dupla, Pião, Golpe forte, Descida dupla | | | **saíram na 0.20.44** (segurar) |

**Facões no ar** (etapa 2, versão 0.20.23). Golpeando no ar o personagem cai como os mobs e quica junto com o mob que acertar (versão 0.20.46):

| Sequência | Golpe | Mão | Dano | Detalhe |
|---|---|---|---|---|
| F | Corte no ar (diagonal) | direita | 1x | |
| F F | Corte no ar (diagonal) | esquerda | 1x | |
| F F F | Giro no ar: corte horizontal dando uma volta inteira | direita | 1,2x | pernas encolhidas, acerta em volta (360°) |
| ~~F S, S~~ | Cruz descendente, Golpe forte | | | **saíram na 0.20.44** (segurar) |

**Espadão** (etapa 3, versão 0.20.24; 2 mãos, dano base 70). A mão direita leva o espadão e a esquerda segura o cabo logo abaixo em todos os golpes:

| Sequência | Golpe | Dano | Detalhe |
|---|---|---|---|
| F | Corte horizontal, da direita para a esquerda | 1x | alcance 1,8 m (versão 0.20.45; antes corte diagonal) |
| F F | Corte horizontal de volta, da esquerda para a direita | 1,1x | o mesmo braço volta pelo outro lado (versão 0.20.45) |
| ~~F F F~~ | ~~FINAL "Giro de 360°"~~ | | **saiu na 0.20.66** (decisão do dono): depois do F F, o próximo toque recomeça no F |
| L | **Lançador** (versão 0.20.44) | 1,2x | alcance 1,9 m |
| ~~F S, S, S S~~ | Estocada longa, Golpe forte, Corte vertical | | **saíram na 0.20.44** (segurar) |

| No ar | Golpe | Dano | Detalhe |
|---|---|---|---|
| F | Corte horizontal no ar, da direita para a esquerda | 1x | (versão 0.20.45) |
| F F | Corte horizontal de volta no ar, da esquerda para a direita | 1,1x | (versão 0.20.45) |
| ~~S~~ | Queda de lâmina | | **saiu na 0.20.44** (segurar) |

**Martelo-ferradura**: saiu na versão 0.20.43 (decisão do dono), com os combos dele (Batida, Batida de volta, Batida por cima e o Tremor).

| Sequência | Golpe | Dano | Detalhe |
|---|---|---|---|
| F | Batida | 1x | |
| F F | Batida de volta | 1x | |
| F F F | **FINAL "Batida por cima"** | 2x | ergue atrás da cabeça e desce reto |
| S | Golpe forte | 1,3x | |
| S S | **FINAL "Tremor"** | 2x | ergue bem alto e bate no chão: acerta **todos em volta** (2,4 m), com a onda de poeira do mergulho |

- (Armas diferentes em cada mão não existem mais desde a 0.20.43.)
- **Lista básica** (`COMBOS.basica`): para armas novas sem família de combos; F (mãos se revezando) e L (lançador).
- **Treino dos combos:** a missão tutorial **Combos dos facões** saiu na versão 0.20.40 (ver 8.1).
- **Animações:** o corpo inteiro participa (passada, quadril, ombros, tronco torcendo e cabeça acompanhando). A mão que bate é a mão do passo. No espadão a mão esquerda segura o cabo.
- **Visualizador dos combos** (`?visualizar=combos`): um botão para cada combo da arma escolhida (o botão manda F/L para o mesmo motor da missão), troca de arma, **Lento** (4x mais devagar), **Repetir** e **No ar / No chão** (versão 0.20.23: no ar o personagem flutua parado). Sem alvos, o lançador do visualizador não sobe.
- **Impacto:** no acerto, o jogo **congela um instante** (pausa de impacto) e a **câmera treme**, com a força do passo. **Sem marca na tela**.
- (Até a 0.20.21 cada toque fazia sempre o mesmo corte diagonal, com as mãos se revezando; de 16.11 a 0.20.20 havia uma sequência fixa de golpes.)

### 9.3 Sem stamina (decisão do dono, versão 0.19.19)
- **A stamina saiu do jogo.** Golpe fraco, golpe forte e mergulho não gastam nada e **nunca erram por cansaço** (saíram a barra amarela e o "ERROU!").
- O ritmo da luta fica por conta das animações.
- A escalada continua com limite: um **fôlego escondido**, sem barra (ver 5.2.1).

### 9.4 Mira automática, câmera com chefe e vida
- **Desde a versão 1.0.65 a mira pega a 2 m e solta a 3 m** (9.0.65; na 1.0.64 ela tinha saído). As distâncias abaixo são as antigas.
- **Mira automática** (versão 0.20.26, decisão do dono): **sem gesto**. Chegando perto de um alvo, o personagem **fica sempre de frente para ele**, como na mira travada antiga. Código: `atualizarMiraAutomatica` em `js/telaDeMissao.js` e `moverJogador` em `js/jogador.js`.
  - **Distância:** começa a mirar com o alvo a **3,5 m ou menos** (da borda dele: o tamanho do chefe conta) e **solta passando de 5 m**. Também solta se o alvo morrer, sumir ou ficar em outro andar.
  - **Itens e corpos pela metade** (versão 0.20.38, decisão do dono): pontos de coleta e corpos de inimigos só puxam a mira a **1,75 m ou menos** e soltam passando de **2,5 m**. Mobs, chefes e bonecos de treino continuam com 3,5 m / 5 m.
  - **Alvos:** **mobs e chefes primeiro** (o mais perto). Sem nenhum perto, mira no **boneco de treino, ponto de coleta ou corpo** mais perto. Um mob ou chefe chegando a 3,5 m tira a mira do boneco, ponto ou corpo. Árvores não entram.
  - **Movimento:** mirando, o joystick só move: o personagem anda **de lado** (as pernas abrem e cruzam), **de costas** ou **em volta do alvo**, sem tirar os olhos dele. Para fugir de verdade, basta passar de 5 m.
  - **Golpes:** cada passo do combo sai **direto na direção do alvo**, mesmo que o corpo ainda esteja virando. Durante o golpe o corpo continua parado (9.2).
  - **Sem marcador** na tela (regra da 0.20.21). **Desde a versão 0.20.54 (decisão do dono) a câmera foca no alvo da mira** (mob, boneco, ponto de coleta ou corpo): olha para o meio do personagem e do alvo e só recua o necessário para os dois caberem (folga de 0,9 m mais o tamanho do alvo). Trocando de alvo ou soltando a mira, ela desliza suave. Com chefe perto, vale o enquadramento do chefe (abaixo). Antes a câmera não mudava com a mira.
  - Histórico: de 0.16 a 0.20.13 havia a **mira travada** por gesto (deslizar para cima travava no mais perto, para os lados trocava, para baixo soltava; alcance de 9 m, 16 m no chefe, com seta vermelha). Saiu na versão 0.20.14 e voltou automática na 0.20.26.
- **Câmera com chefe** (versão 0.20.14, decisão do dono): com um chefe da missão de pé a **16 m ou menos**, a câmera **enquadra o personagem e o chefe juntos** (olha para o meio dos dois e se afasta conforme a distância entre eles). Ela só volta a seguir só o personagem quando o chefe passa de **22 m** (folga para não ficar indo e voltando). Com dois chefes (exploração), vale o mais perto. **Versão 0.20.54** (decisão do dono, "tente enquadrar o personagem e o chefe juntos"): o **tamanho do chefe** entra na folga (1,8 m mais o raio dele), e a **aproximação do combo e a pinça não cortam mais o chefe para fora da tela** (antes, num combo longo, a câmera chegava 40% mais perto e o chefe saía do quadro): elas só valem enquanto os dois ainda cabem. Código: `enquadrarJogadorEAlvo` (`js/camera.js`).
- **Sem contador de combo** (versão 0.20.62, decisão do dono): saíram o contador de acertos seguidos, o bônus de dano dele (+5% a cada 10 golpes), a câmera chegando perto e o "Maior combo". A **sequência de golpes** (9.2) continua. Cada golpe mostra o dano que tirou (ver 6).
- **Vida:** 100 de base. **A missão começa com a vida cheia** (versão 0.20.61, decisão do dono; antes 70%), mais a vida da comida, que também **começa cheia** (ex.: com 1 carne, 130 / 130).
  - **Barra:** verde = vida de base; logo depois, em **laranja**, a vida a mais da comida. **O dano gasta a parte laranja primeiro.**
  - **Ataque não devolve mais vida** (versão 0.20.59, decisão do dono): bater em mob ou chefe não cura o jogador. Antes: **ataque devolve vida** (versão 0.20.15, decisão do dono; de 0.20.6 a 0.20.14 eram 5% do dano): cada ataque (golpe fraco, forte ou mergulho) que acerta **pelo menos um mob ou chefe** devolve **1 ponto de vida**, não importa o dano nem quantos acertou. Bonecos, pontos de coleta, árvores e corpos não devolvem. A cura enche primeiro o verde e depois o laranja, até a vida máxima.
- **Golpe de chefe lança o personagem longe** (versão 0.20.16, decisão do dono): todo ataque de chefe que acerta (e as ondas de choque) joga o personagem **~5,5 m para longe** do chefe e **~0,9 m para cima**, em 0,55 s, rápido no começo e freando no fim; o joystick espera o voo acabar e o mergulho é cortado. O fogo no chão da Mula só queima (não lança).
- **Golpe de mob também lança** (versão 0.20.67, decisão do dono): o pêndulo da seriema, o chute, o pouso do sapo, a bola do tatu e o rasante do gavião jogam o personagem. **Desde a versão 0.20.68 (decisão do dono) tão longe quanto o golpe de chefe** (~5,5 m e ~0,9 m para cima, em 0,55 s, com a cambalhota); na 0.20.67 era metade disso. **Não atordoa.** As bolhas do sapo só dão o empurrãozinho de sempre (1,6 m). Constante `FORCA_DO_LANCAMENTO_PELOS_MOBS` (`js/mobs.js`); em `causarDanoNoJogador` (`js/combate.js`) o `lancaLonge` pode ser a fração da força do chefe.
- **Dano dos chefes pela metade** (versão 0.20.16, decisão do dono): todo dano de chefe vale **50%** do que está nas fichas (`MULTIPLICADOR_DO_DANO_DOS_CHEFES` em `js/chefes.js`). As tabelas de ataques abaixo continuam mostrando o valor da ficha.
- Ao levar dano de mob ou armadilha, o jogador é empurrado um pouco e fica 1 s sem levar dano de novo (só evita perder vida a cada instante em cima de uma armadilha). **Não pisca mais desde a versão 0.20.48** (decisão do dono). Quando um chefe o joga longe, ele vira de frente para o chefe e dá uma **cambalhota para trás** no ar (0,65 s; para se ele golpear, mergulhar ou agarrar uma parede).
- **O jogador não empurra mobs nem chefes** (versão 0.20.15, decisão do dono): andando contra um deles, **o personagem para** (quem sai do lugar é ele, não o inimigo), e os golpes **não jogam o inimigo para trás** (sem recuo ao levar golpe).
- **Derrota (desmaio):** quando a vida acaba, o personagem **desmaia e volta para o cilindro no HUB**, e **perde tudo o que coletou naquela missão**.
  - Ele perde o controle e **cai de lado** (0,6 s); a mira e o modo de ataque desligam e ele não leva mais dano nem pega itens.
  - A tela **escurece** com **"DESMAIOU..."** em vermelho.
  - Ele **acorda no próprio tanque** do HUB com a mesma cena do despertar (vidro descendo, água vazando) e aparece o aviso "Desmaiou! Perdeu o que coletou".

- **Árvore de combos e Treino de combos** (0.20.17 a 0.20.19) **saíram na 0.20.20** (decisão do dono: o jogo voltou ao código da 0.20.16).

### 9.4.1 Atordoamento (versão 0.20.59, decisão do dono)
- **Versão 1.0.6:** as estrelinhas passaram a mostrar os golpes levados (9.0.7), não o atordoamento. Quem fica atordoado (lançador, golpe forte de chefe) continua parado, mas sem estrelas próprias.
- Quem está atordoado fica **parado, sem atacar**, com **3 estrelinhas amarelas girando em cima da cabeça** (`js/estrelinhas.js`; uma geometria e um material para todos).
- **Só ataques fortes atordoam:**
  - **Mob:** o **lançador** (fica atordoado quando cai de volta no chão), **2 s**, contados só com os pés no chão. Ave voando é derrubada. **Desde a versão 0.20.66 (decisão do dono):** o **3º golpe seguido** (cada um a menos de 1,5 s do outro) também atordoa, **1,5 s**; e **todo golpe que acerta trava o mob 0,4 s** e **corta o ataque dele** (até o aviso), sem estrelinhas (ver 12). A **pancada do mergulho não atordoa mais**.
  - **Chefe:** só o **lançador** (a pancada do mergulho atordoava até a 0.20.65). Golpes comuns não travam nem atordoam chefes. **3 s** parado, meio tremendo, levando o **dano inteiro** (janela de vulnerabilidade). Depois fica **8 s sem poder ser atordoado** de novo.
  - **Jogador:** os **ataques fortes dos chefes** (`atordoa: true` na ficha): Capelobo — garrada e investida; Mula — rolar, pisotão e coice; Seriema gigante — corrida em zigue-zague e salto com pisão; Cachorro gigante — bote longo e cerco. Depois do voo do golpe, **1,2 s** sem andar, atacar nem pular; nesse tempo não leva outro golpe.

### 9.5 Efeitos de status
- **Removidos** (decisão do dono, versão 0.19.7): sem fogo, veneno, paralisia nem sangramento. Todo dano é na hora. O Capelobo e o Facão do Capelobo não envenenam mais, e a Erva de agilidade não protege mais contra veneno. `js/status.js` e as bolhas de veneno foram apagados.

### 9.6 Tipos de dano (removidos)
- **Saíram na versão 0.20.21** (decisão do dono): **todo golpe causa o dano normal** da arma. Não existem mais cortante, perfurante e contundente, nem as **fraquezas** dos inimigos.
- O que dependia deles e mudou junto:
  - **Fraquezas:** a seriema levava 1,25x do perfurante, o cachorro-do-mato 1,25x do cortante, o Capelobo 0,75x do cortante e 1,3x do contundente (a Mula e os gigantes parecido). Agora todos levam 1x de tudo: os facões tiram mais do Capelobo e da Mula do que antes.
  - **Couro do chefe:** continua protegendo (metade do dano fora da janela de vulnerabilidade), mas nada atravessa a proteção (antes o perfurante atravessava metade).
  - **Atordoamento:** todo golpe atordoa a seriema e o cachorro-do-mato o tempo normal (antes a pancada atordoava 0,8 s).
  - **Tremor:** igual para todas as armas (antes a pancada tremia o dobro).
  - **Rabo dos chefes:** só quebrava com corte; agora **não quebra mais** (ver 12.1).
  - **Marcas na tela** (risco, furo, "POW!", "BUM!"): saíram.

### 9.7 Durabilidade (removida)
- **Saiu do jogo na versão 0.20.13** (decisão do dono): as armas **não gastam e não quebram**. Sumiram a barrinha das armas (menus e HUD), o aviso "… quebrou!" e a opção **Consertar** do Ferreiro.
- De 0.16.8 a 0.20.12 cada golpe gastava 1 ponto e cada tiro gastava muito; arma quebrada dava metade do dano e não atirava, e o Ferreiro consertava com sucata.

## 10. Itens — SAIU na versão 1.0.1
- **Versão 1.0.1 (decisão do dono: "Remova ferreiro, cozinheiro, inventario e outros itens"):** o jogo **não tem mais itens**. Mob derrotado só some na fumaça; chefe derrotado só cai (sem corpo com itens). Saíram a coleta da missão, o inventário, a carne crua, a mostra do item, o espeto e os efeitos de comida. Arquivos apagados: `js/itens.js`, `js/modelosDosItens.js`, `js/mostrarItem.js`, `js/corpos.js`, `js/espeto.js`, `js/miniaturasDosItens.js`. O texto abaixo ficou como registro.
- **Versão 0.20.65 (decisão do dono): só existe a Carne crua.** Os materiais de coleta (sucata, erva, cogumelo, espinho, pimenta, engrenagem), os pontos de coleta nos mapas e as partes de chefe (garra, ferradura, pena e presa gigantes) saíram. Os mobs e os chefes soltam **carne crua**; o espeto só leva carne (+20 de vida máxima cada). Saves antigos (versão 18): o inventário fica só com a carne e o espeto já comido perde os outros ingredientes. O texto abaixo sobre os outros itens ficou como registro.

### 10.0 Mostrar o item (versão 0.19.5, decisão do dono)
- **Nada cai no chão:** o material do ponto de coleta, a carne dos mobs e as partes do chefe vão **direto para a coleta** da missão.
- Ao ganhar um item, o **personagem mostra o item**: vira de frente para a câmera, ergue o braço direito com o item (3D, girando) em cima da mão, a **câmera chega perto** dele e depois volta ao normal (~1,6 s). Embaixo aparece o texto, ex.: **"+2 Sucata"** (itens iguais de uma vez aparecem juntos). Vários tipos ao mesmo tempo entram numa fila.
- Na missão, o **jogo pausa** durante a mostra (inimigos param, gestos não fazem nada).
- Vale também no HUB: ao **escolher uma arma no Baú** e ao **forjar** uma arma nova no Ferreiro (depois das marteladas).
- **Armas somem durante a mostra** (versão 0.19.6, decisão do dono): as armas que o personagem carrega ficam escondidas e voltam no fim.
- **Mostrando uma arma** (versão 0.19.6, decisão do dono): a arma vai para a **mão direita, segurada do jeito de sempre**. O braço sobe pelo lado e o pulso gira até a ponta (lâmina ou cano) apontar para cima, um pouco para a câmera. A câmera fica um pouco mais longe que nos itens (a arma é comprida). No HUB (Baú e Ferreiro), a câmera **centraliza o personagem** durante a mostra: o deslocamento para o lado do menu do NPC some (versão 0.19.7). Arma de 2 mãos também vai só na mão direita durante a mostra.
- Código: `js/mostrarItem.js` (pose `aplicarPoseMostrandoItem` em `js/animacaoDoPersonagem.js`).

### 10.1 Materiais de coleta
| Tipo | Uso |
|---|---|
| **Metais** | melhorias de facões |
| **Ervas** | ingrediente do espeto (Erva de agilidade) |
| **Fungos** | ingrediente do espeto (Cogumelo de força) |
| **Carne** (drop dos mobs) | ingrediente do espeto (Carne crua) |
| **Partes de chefes** | forjar armas novas e melhorar a arma do mesmo chefe (Capelobo: garra; Mula-sem-cabeça: ferradura em brasa). Os gigantes deixam **Pena gigante** e **Presa gigante**, que viram armas e armaduras no futuro (versão 0.20.6) |

- **Corpo no chão** (versão 0.20.6, decisão do dono; **desde a 0.20.63 só o chefe**: o mob some na fumaça, ver 9.0): mob ou chefe que morre **fica caído** até o jogador sair do mapa. A carne crua e as partes de chefe **só saem batendo no corpo**: **cada golpe solta um item**, que vai direto para a coleta (com a mostra do item, ver 10.0). O corpo entra na mira travada só de perto (5 m, como os pontos de coleta) e, vazio, continua no chão mas a mira e os golpes passam a ignorá-lo (`js/corpos.js`).
- **Carne:** cada mob morto guarda **1 a 2 carnes cruas** no corpo. A carne pega na missão vai para o **inventário do save** quando a missão termina (ou ao voltar pela pergunta da barrinha do menu). Se o jogador desmaiar, perde a coleta (etapa 12).
- Os materiais têm raridades. Os mais raros aparecem em mapas de dificuldade mais alta [PROPOSTA].
- **Materiais do Cerrado (etapa 14):**

| Material | Tipo | Ponto de coleta no mapa | Golpes para soltar | Solta |
|---|---|---|---|---|
| **Sucata** | metal | monte de sucata com um cano | 1 | 1 a 2 |
| **Erva de agilidade** | erva | tufo de folhas | 1 | 1 a 2 |
| **Cogumelo de força** | fungo | toco com dois cogumelos | 1 | 1 |

- **Nomes genéricos** (decisão do dono, versão 0.19.5): os itens dizem para que servem: **Carne crua**, **Cogumelo de força**, **Erva de agilidade**, **Sucata**. A **Garra do Capelobo** mantém o nome. Antes: Sucata de latão, Erva medicinal, Fungo de árvore, Carne (e antes ainda Barbatimão e Orelha-de-pau). O efeito de cada um não mudou.
- **Modelos bem simples** (versão 0.19.5, `js/modelosDosItens.js`): Carne crua = coxa com osso; Sucata = porca sextavada; Erva de agilidade = uma folha; Cogumelo de força = chapéu e pé; Garra do Capelobo = garra curva. Os mesmos modelos aparecem na mostra do item e nas miniaturas dos menus.

- **Como coletar:** bater no ponto de coleta. **Um golpe basta** (etapa 16.11, decisão do dono): ele treme, some e o material vai **direto para a coleta** (o personagem mostra o item, ver 10.0). Os pontos voltam toda vez que o jogador entra no mapa.
- **Onde (etapa 18):** 12 pontos espalhados pelo mapa do Cerrado (13.1.1): alguns em cima das plataformas (D3 e o 2º andar de A1) e na arena debaixo da terra. O mapa de teste (Treino) ainda tem 6 pontos.
- O material pego vai para o **inventário** ao voltar ao HUB (e se perde no desmaio), como a carne.
- Visualizador: `index.html?visualizar=materiais` (pontos atrás, itens na frente).
- **Materiais da Caatinga** (etapa 20, decisão do dono):

| Material | Tipo | Ponto de coleta no mapa | Golpes para soltar | Solta | Uso |
|---|---|---|---|---|---|
| **Espinho de mandacaru** | planta | cactinho de 3 gomos | 1 | 1 a 2 | ingrediente: **+1 ponto de vida** (versão 0.20.63; antes +40 de vida máxima) |
| **Pimenta-de-cheiro** | erva | pé de pimenta (moita com pimentas vermelhas) | 1 | 1 a 2 | ingrediente: **+25% de velocidade** [PROPOSTA] |
| **Engrenagem de moinho** | metal | engrenagem grande meio enterrada | 1 | 1 | sem uso por enquanto (era do martelo-ferradura, que saiu na 0.20.43) |

  - Modelos (`js/modelosDosItens.js`): espinho = gomo de cacto com 3 espinhos claros; pimenta = gota vermelha com cabinho; engrenagem = roda de 8 dentes com o eixo de latão.
  - Ficam 4 de cada no mapa da Caatinga (13.1.4).
  - **Sucata também na Caatinga** (versão 0.20.37, decisão do dono): 8 montes de sucata no mapa da Caatinga (o mesmo ponto do Cerrado), para a missão de coletar sucata.
  - **Ferradura em brasa** (parte da Mula-sem-cabeça, versão 0.20.1): ferradura de ferro em U, laranja brilhando. Sem uso por enquanto: forjava o martelo-ferradura, que saiu na versão 0.20.43.
- **Pena gigante** (Seriema gigante) e **Presa gigante** (Cachorro-do-mato gigante), versão 0.20.6: pena comprida parda com a ponta escura / dente grande e curvo num pedaço de gengiva. Ainda sem uso: vão virar armas e armaduras no futuro (decisão do dono).
- Materiais dos outros biomas: [A DEFINIR]

### 10.2 Espeto (comida)
- A comida é **uma só: o espeto** (até a 0.20.54 era um prato), que o jogador monta com os ingredientes (decisão do dono). Não há mais receitas fixas.
- O **Cozinheiro** (na barraca dele) tem **Montar espeto**: o espeto leva **3 pedaços**, e cada pedaço é um ingrediente de coleta. Dá para repetir o mesmo ingrediente, e os efeitos **se somam** (2 Carnes = +2 pontos de vida).
- **Cozinhar = comer:** ao tocar em **Comer**, os ingredientes são gastos e o jogador **come na hora**, no HUB (com a cutscene do 7.1). Não existe estoque de comida pronta. **Dá para comer de novo** (versão 0.20.56, decisão do dono): os efeitos do espeto **mais novo substituem** os do anterior (não somam).
  - O efeito vale a **próxima missão inteira**: liga no começo e **acaba com ela** (ao cumprir, desmaiar ou voltar pelo botão).
  - O **Treino** e os **tutoriais** não usam nem gastam o espeto (fica guardado para a próxima missão de verdade).
  - No HUB, a **barra "Próxima missão"** no alto mostra os efeitos guardados (ver 3.1). Na missão, os ícones ficam embaixo da barra de vida (ver 6).
- **Ingredientes** (valores para ajustar testando, em `js/itens.js`):

| Ingrediente | Efeito de cada um no espeto |
|---|---|
| 🍖 **Carne crua** | +1 ponto de vida (versão 0.20.63; antes +30 de vida máxima) |
| 🍄 **Cogumelo** | +1 ponto de vida (versão 0.20.63; era "Cogumelo de força", +25% de dano: o efeito de dano saiu) |
| 🌿 **Erva de agilidade** | +20% de velocidade |

- **Pontos a mais:** cada ingrediente de vida dá **1 ponto laranja** depois dos 9 vermelhos; todos começam cheios e os laranjas são gastos primeiro (ver 6; versão 0.20.63).

## 11. Progressão
- **Versão 1.0.1:** sem itens nem Ferreiro, a progressão hoje é só **vencer as fases do Arcade** (cada uma libera a próxima, ver 8.2). O texto abaixo é o plano antigo.
1. O jogador derrota um chefe.
2. O chefe deixa **partes incomuns** (drops com chance, não garantidos).
3. O jogador leva as partes para o Ferreiro.
4. O **Ferreiro** **forja uma arma nova** (com a aparência do chefe ou com sucata) ou **melhora uma arma antiga** usando partes do mesmo monstro.
5. Novas missões são liberadas, com monstros mais fortes.
- O personagem **não tem nível**. Ele fica mais forte com facões novos e melhorados.

### 11.1 Raridade e melhorias
| Raridade do facão | Nível máximo de melhoria |
|---|---|
| Comum | 7 |
| Incomum | 5 |
| Rara | 3 |

- Facões incomuns e raros **já começam mais fortes**. No nível máximo, as três raridades ficam com **força parecida**.
- Cada melhoria **custa mais** que a anterior e exige **materiais cada vez mais raros** (metais + partes do chefe correspondente).
- **A dificuldade da missão define a raridade** do facão feito com aquele chefe. Sugestão: ★1–2 comum, ★3–4 incomum, ★5 rara [PROPOSTA]. Por enquanto só há missões ★, então todo facão forjado é **comum** (as partes ainda não guardam de que dificuldade vieram).

### 11.2 Armas forjadas (etapa 15; armas no lugar das mãos na 16.5; novos tipos na 16.8)
- **Cada arma já traz as duas mãos** (versão 0.20.43): os pares (Facões duplos, Facões do Capelobo) põem um facão em cada mão; o Espadão ocupa as duas. Os **Facões duplos iniciais** existem sempre.
- **Ícone dos pares** (versão 0.20.44, decisão do dono): nos menus (Baú, Ferreiro), os Facões duplos e os Facões do Capelobo aparecem com **os dois facões cruzados em X**, cabos em cima. O Espadão continua deitado na diagonal.
- **Dano:** dano base × (1 + bônus da raridade + 10% por nível). Bônus: comum 0, incomum +20%, rara +40%.

| Arma | Mãos | Dano base | Para forjar | Partes nas melhorias |
|---|---|---|---|---|
| Facões duplos | um em cada mão | 40 | (já vem) | só sucata |
| Facões do Capelobo | um em cada mão | 55 | 2 Garras do Capelobo | garra |
| Espadão | 2 | 70 | 6 sucatas | só sucata |
- Versão 0.20.43 (decisão do dono): o **Facão do Capelobo virou o par Facões do Capelobo** (mesmo custo) e os facões soltos viraram os **Facões duplos**. Saves antigos (versão 16): os facões soltos viram um par de Facões duplos com o **maior nível** entre eles; os Facões do Capelobo soltos viram um par; o **martelo e os facões a mais são apagados, sem devolver materiais** (decisão do dono). A arma escolhida é a que estava na mão direita.

- **Pistola de pederneira e Canhão-tacape: fora por enquanto** (versão 0.20.21, decisão do dono; ver 9.1). Custavam 4 e 8 sucatas.

- **Visual (low poly, ver MODELAGEM.md):** Espadão como um facão gigante (etapa 16.11): lâmina de aço de um fio só, que alarga perto da ponta, guarda de latão em anel e cabo longo de madeira. (Fora por enquanto: Pistola de pederneira do século XVII (grande, 1,4x o tamanho de antes na etapa 16.10): cano longo de ferro com boca de latão, coronha de madeira por baixo, cabo curvo com pomo de latão, cão e fuzil de ferro, guarda-mato de latão; Canhão de bronze do século XVII, sem cabo (etapa 16.10): cascavel na ponta da culatra, culatra grossa, cano afinando até a boca em tulipa, três reforços em anel e os munhões dos lados.)

- **Custo da melhoria para o nível N:** N sucatas + (N ÷ 2, arredondado para cima) partes do chefe. Os facões iniciais pedem só a sucata. Exemplos: +1 = 1 sucata + 1 garra; +4 = 4 sucatas + 2 garras. (O Pelo do Capelobo saiu na versão 0.19.5: o save antigo troca cada 2 pelos por 1 garra.)
- **Visual do Facão do Capelobo:** lâmina de osso mais larga e comprida, com a ponta curvada, três dentes de osso no dorso e cabo enrolado em pelo marrom.
- **Tanques:** dentro dos tanques os personagens aparecem **sem os facões** (não atravessam o vidro). Os facões aparecem quando o personagem sai do tanque.
- **No Ferreiro e no Baú de armas (ver 7):**
  - **Armas novas:** mostra as armas para as quais o jogador tem pelo menos um dos materiais. Tocar mostra o dano, as mãos ("um em cada mão" ou "2 mãos") e o custo (com quanto o jogador tem de cada material); **Forjar** gasta os materiais e toca a cutscene (ver 7.1). Depois o Ferreiro lembra de pegar a arma no **Baú de armas**.
  - **Melhorias:** mostra as armas que ainda não estão no nível máximo e para as quais há pelo menos um material. Mostra o dano antes → depois e o custo.
  - **Baú de armas** (na Tenda-laboratório; versão 0.20.43, decisão do dono): **Escolher arma** mostra as armas na grade, com o dano; **✓** na escolhida. Tocar escolhe na hora e o **personagem mostra a arma** (ver 10.0; o menu some e volta depois). Tocar na que já está escolhida não mostra nada. **Inventário** mostra os itens guardados em grade (miniatura, nome e quantidade); tocar num item seleciona e aparece o botão **Excluir**, que pergunta "Excluir 2 Cogumelo de força? Não dá para desfazer." (**Sim, excluir** / **Cancelar**) e apaga a **pilha toda**.
- **Save (versão 15):** `armas` (lista com id, tipo, raridade e nível; a `durabilidade` saiu na versão 14 do save), `armaDireita`, `armaEsquerda` e `proximoIdDeArma`. Arma de 2 mãos: `armaDireita` e `armaEsquerda` com o mesmo id. Saves da versão 14 trocam cada pistola e canhão por um facão comum (mesmo id, nível até 7; quem estava com o canhão nas duas mãos fica com outra arma de 1 mão na esquerda); da 13 perdem o campo `durabilidade`; da 9 e antes: mão inicial → Facão e Garras do Capelobo → Facão do Capelobo, com o mesmo nível.

## 12. Mobs pequenos
- **Versão 1.0.20 (pedido do dono, 9.0.19):** entrou o **cavalo-marinho**, que sopra bolhas que prendem o jogador (qualquer ataque estoura). Os mobs são **peixe-espada, sapo saltador, caranguejo, polvo, estrela-do-mar, água-viva, arraia e cavalo-marinho**, 5 de cada na ilha (40).
- **Versão 1.0.16 (pedido do dono, 9.0.15):** o **tatu** e o **baiacu** saíram e a **seriema virou peixe-espada** (mesma IA de varrida em pêndulo, sem o chute). Os mobs são **peixe-espada, sapo saltador, caranguejo, polvo, estrela-do-mar, água-viva e arraia**, 4 de cada na ilha (28). Da ilha 2 em diante há também o **totem de 3 cabeças** (obstáculo que não morre; 9.0.15). O que está abaixo sobre seriema, tatu e baiacu ficou como registro.
- **Versão 1.0.11 (pedido do dono: "faça os mobs terem cara de mau"):** todos os mobs ganharam **sobrancelhas bravas**: uma folha preta e inclinada em cima de cada olho, descendo para o meio da cara e cobrindo a parte de cima do olho (olho "fechado de raiva"). Nos olhos de lado (seriema, sapo, tatu, baiacu) ela desce para a frente; nos de cima (estrela-do-mar, arraia), para os lados. Código: `js/caraDeMau.js`.
- **Versão 1.0.10 (pedido do dono: "remova o ouriço-do-mar"):** o **ouriço saiu**. Os mobs são **seriema, sapo saltador, tatu, caranguejo, baiacu, polvo, estrela-do-mar, água-viva e arraia**, 3 de cada na ilha (27).
- **Versão 1.0.9 (pedido do dono: "dobre o número de polígonos, remova a tartaruga e faça mais 3 mobs"; o dono escolheu 4):** a **tartaruga saiu**. Os mobs são **seriema, sapo saltador, tatu, caranguejo, baiacu, polvo, estrela-do-mar, água-viva, ouriço-do-mar e arraia**, 3 de cada na ilha (30), alternados nas ondas. O macaquinho e todos os mobs têm **o dobro de polígonos** (MODELAGEM 5). Os novos [números em PROPOSTA]:
  - **Estrela-do-mar** (coral com bolinhas cor de areia): anda rebolando no chão; perto, **levanta e se joga girando como um disco**, quicando nas paredes e na beira (até 2 vezes, ~2 s), um pouco mais rápida que o tatu.
  - **Água-viva** (sino lilás, tentáculos rosa): **flutua devagar** pulsando; perto, aperta o sino e solta faíscas (aviso) e dá um **choque em volta** dela por meio segundo (raios amarelos e zumbido).
  - **Ouriço-do-mar** (roxo com espinhos lilás): bola de espinhos lenta; perto (~4 m), **eriça** (aviso) e **rola atrás do jogador** por até ~2 s, **virando devagar** (dá para desviar de lado); encostou, acerta e para.
  - **Arraia** (azul do mar com pintas): **desliza rápida** rente à areia, ondulando as asas e fazendo curvas abertas; perto, **levanta o rabo** (aviso) e dá uma **rabada com o ferrão** por cima do corpo, com um bote: alcance **longo e estreito**, só na frente dela.
- **Versão 1.0.8 (pedido do dono: "faça as cores do personagem e mobs combinar com as do cenário, faça mais 3 mobs"; o dono escolheu 4):** os mobs são **seriema, sapo saltador, tatu, caranguejo, tartaruga, baiacu e polvo**, 3 de cada na ilha (21), alternados nas ondas. Cores mais claras e alegres, no tom da ilha: macaquinho caramelo com a cara cor de areia, seriema parda-areia com bico vermelho vivo, **sapo azul** (de flecha, aparece bem na grama verde) com barriga amarela, tatu caramelo. Os novos [números em PROPOSTA]:
  - **Caranguejo** (laranja-coral): corre **de lado** e rápido; perto, levanta as pinças abertas (aviso) e dá **3 beliscões** seguidos na frente, avançando um pouco.
  - **Tartaruga** (casco verde-mar com borda cor de areia): **lenta e vira devagar**; o casco a **protege pela frente**: golpe ou tapa vindo de até ~63° da frente bate no casco ("tonc"), ela se esconde um instante e não leva nada. Só leva golpe **por trás ou de lado**. Perto, puxa a cabeça (aviso) e **morde**.
  - **Baiacu** (amarelo com manchas): anda **aos pulinhos**; perto, treme (aviso) e **incha com espinhos** por ~1,8 s, rolando devagar atrás do jogador: **encostar nele machuca**. Inchado, o tapa não pega.
  - **Polvo** (rosa): chega perto, levanta os tentáculos (aviso) e **gira chicoteando** tudo em volta por 1 s.
- **Versão 1.0.5 (pedido do dono: "Remova o peixe"):** o **peixe de bolhas saiu do jogo**, com as bolhas (`js/peixe.js` e `js/bolhas.js` saíram). Os mobs são **seriema, sapo saltador e tatu**. Tudo abaixo sobre sapo/peixe de bolhas e bolhas ficou como registro.
- **Versão 1.0.4 (pedido do dono):** o sapo de bolhas virou **peixe de bolhas** (ver abaixo).
- **Versão 0.20.72 (pedido do dono: "Remova o gavião"): o gavião saiu do jogo.** Ficam **seriema, sapo saltador, sapo de bolhas e tatu**, alternados nas ondas do Arcade. Com ele saíram o voo dos mobs, o rasante e o modelo de ave (`js/aveDeRapina.js`); com o gavião na mão também não há mais rasante (9.0.5). Pontos de gavião em mapas antigos do editor são ignorados. Tudo o que está abaixo sobre aves e gavião ficou como registro.
- **Versão 0.20.65 (decisão do dono): os mobs do jogo são seriema, gavião, sapo saltador, sapo de bolhas e tatu.** O **cachorro-do-mato saiu**. Todos aparecem misturados no Arcade (o Labirinto saiu na 0.20.67). Vida e dano pela metade e **sem fuga** (9.0.2). O que está abaixo sobre fuga, cachorro, ema, teiú e urubu ficou como registro.

### Sapo saltador (versão 0.20.65, pedido do dono: "um monstro sapo que pula pra atacar")
- Sapo **verde** grande e atarracado, olhos amarelos saltados, barriga clara e um **anel de latão** na coxa. ~420 triângulos (`js/sapo.js`). Anda aos pulinhos.
- **Ataque — salto:** a até 4 m do jogador, **agacha** (aviso) e **salta num arco** (0,75 s no ar, até 7 m) para onde o jogador estava; ao **pousar** fere quem estiver perto (1,2 m nas regras, × 1,5 do tamanho; dano 18 nas regras = 9) e levanta poeira. **Desde a versão 0.20.66 (decisão do dono) salta 3 vezes seguidas**, mirando de novo antes de cada salto (o 2º e o 3º com um aviso bem curto, 0,2 s nas regras). Depois do 3º fica 1,2 s parado: a hora de bater. Sair do lugar durante o aviso desvia. Um golpe no meio da sequência a interrompe.
- **Vida 350** nas regras (210 no jogo).

### Sapo de bolhas (versão 0.20.65, pedido do dono: "um monstro sapo que solta bolhas pra atacar") — virou PEIXE DE BOLHAS na versão 1.0.4 e SAIU na versão 1.0.5
- **Peixe de bolhas (versão 1.0.4, pedido do dono: "Transforme sapo bolha em peixe"; decisão do dono: "Pula no chão"):** o sapo de bolhas virou um **peixe azul fora d'água** que **anda aos pulos no chão, se debatendo** (o corpo pula, tomba de lado e o rabo bate; parado, ele se debate um pouco). Corpo alto e achatado dos lados, **olho grande amarelo** de lado, **nadadeiras e rabo laranja** em forquilha, manchas escuras, **beiço grosso** que abre para cuspir, **papo** claro embaixo da boca que **incha antes das bolhas** e a mesma **válvula de latão** nas costas. ~317 triângulos (`js/peixe.js`). O jeito de lutar, as bolhas, a vida e o dano **não mudaram**; com ele na mão, o personagem também solta as bolhas. No código o id continua `sapoDeBolhas`. Visualizador: `index.html?visualizar=sapoDeBolhas`. O que está abaixo sobre o corpo de sapo ficou como registro.
- Sapo **azulado** com um **papo grande** claro e uma **válvula de latão** nas costas. ~460 triângulos (`js/sapo.js`).
- **Fica longe:** a mais de 3 m do jogador (se ele chega perto, recua) e a até 5 m para atacar.
- **Ataque — bolhas:** **incha o papo** (aviso) e solta **3 bolhas em leque**, uma de cada vez. As bolhas **flutuam devagar atrás do jogador** (2,3 m/s, virando um pouco na direção dele), **na altura do peito**; estouram ao **tocar no jogador** (dano 12 nas regras = 6), numa **parede** ou depois de 5 s. **Pulando, elas passam por baixo.** Recarga 2,5 s. No Arcade, só ataca 3 s depois de aparecer. `js/bolhas.js`.
- **Bolhas na versão 0.20.68 (decisão do dono):** voltaram a ser **3D** (bola facetada de 8 lados com contorno e brilho branco, 80 cm) e ficaram **bem mais devagar**: **1 m/s** (era 2,3), virando 0,8 rad/s atrás do jogador, zigue-zague de 0,7 m para cada lado trocando a cada 1 s, e duram **10 s** (era 5).
- **Bolhas na versão 0.20.66 (decisão do dono):** viraram **billboard** (sprite: um desenho SVG sempre de frente para a câmera, com contorno preto e brilho branco), **maiores** (80 cm de diâmetro; eram ~52 cm), e andam em **zigue-zague** (até 0,9 m para cada lado do caminho, trocando de lado a cada 0,55 s; as bolhas do leque começam para lados alternados). **Um golpe do jogador estoura a bolha** (o leque do golpe pega; a mira automática não vai nelas).
- **Vida 300** nas regras (180 no jogo).

### Tatu (versão 0.20.65, pedido do dono: "um monstro tatu que sai ricocheteando pra atacar")
- Tatu-bola **pardo** com cintas no casco, **rebites de latão**, focinho comprido e rabo. Vira uma **bola** para atacar. ~420 triângulos (`js/tatu.js`).
- **Ataque — ricochete:** **se enrola** (aviso) e sai **rolando** em linha reta (8,5 m/s, até 2,6 s). Batendo numa **parede** ou na **beira** (água funda, buraco ou degrau de mais de 0,6 m para baixo) ele **volta como uma bola de bilhar**, e em cada batida mira um pouco no jogador (metade do caminho). Até **3 ricochetes**. Fere quem estiver no caminho (dano 16 nas regras = 8), uma vez por ricochete. Depois desenrola e fica 1,4 s parado.
- **Casco:** rolando, leva só **30% do dano** (melhor bater quando ele para).
- **Vida 450** nas regras (270 no jogo).
- **Um de cada vez** (versão 0.20.68, decisão do dono): a fila abaixo passou a deixar **só 1 mob atacando por vez** (era 2). Os mobs chamados pelas ondas do Arcade (e pelos chefes) **nunca perdem o jogador de vista** (`vemSempre`), porque o golpe agora o joga 5,5 m.
- **Fila de ataque** (versão 0.20.67, decisão do dono: os mobs atacavam todos de uma vez): **no máximo 2 mobs atacam ao mesmo tempo** (do aviso até o fim do golpe; o rasante do gavião também conta) e cada ataque começa **pelo menos 0,4 s depois** do anterior. Quem espera a vez **rodeia o jogador a uns 3,2 m** (o sapo de bolhas, mais longe), andando de lado num sentido sorteado e sempre de frente para ele; abriu vaga, ataca na hora. `MAXIMO_DE_MOBS_ATACANDO`, `INTERVALO_ENTRE_ATAQUES` e `DISTANCIA_DE_ESPERA` em `js/mobs.js`.
- **Mobs atacam mais** (versão 0.20.67, decisão do dono: atacavam muito pouco): espera do Arcade antes de cada ataque **0,3 s** (era 1 s); recarga do sapo saltador **0,8 s** (era 1,2), do sapo de bolhas **1,8 s** (era 2,5), do tatu **1 s** (era 1,5) e do rasante **1 s** (era 1,5); parada do tatu depois de rolar **1,1 s** (era 1,4); salto, bolhas e bola saem **1,5 s** depois de aparecer no Arcade (era 3 s).
- **Bolhas que sumiam logo** (corrigido na versão 0.20.67): uma ondinha de poucos centímetros no chão estourava a bolha assim que ela saía da boca (a bolha maior da 0.20.66 ficava rente ao chão no começo da subida). Agora ela acompanha o chão que sobe e desce devagar e só estoura numa **parede de verdade** (o chão subindo mais de 0,6 m), no jogador, num golpe ou depois de 5 s.
- **Sapos e tatu 1,5 vez maiores** (versão 0.20.66, decisão do dono): o modelo, o corpo (raio), a altura do número e o alcance do pouso do sapo e da bola do tatu crescem 1,5× (`tamanho` nas regras). Distâncias de ver, perseguir e atacar não mudam.
- **Atordoamento por golpe** (versão 0.20.66, decisão do dono; **no lugar do contra-ataque**): **todo golpe que acerta** um mob **corta o ataque dele** (até o aviso, o salto do sapo, as bolhas e a rolada do tatu) e o **trava 0,4 s** (estado `travado`); no ar, ele cai sem atacar. O **3º golpe seguido** (cada um a menos de 1,5 s do outro) o **atordoa 1,5 s** com as estrelinhas (9.4.1). O mergulho (dano 0) não trava. Golpe em mob já atordoado não encurta nem estica o atordoamento. Só nos mobs: chefes continuam como antes.
- **Tamanho 1,33× e vida 3×** (versão 0.20.50, decisão do dono; na 0.20.51 o tamanho ficou **1,5 vez menor**, de 2× para 2 ÷ 1,5 ≈ 1,33×): todos os mobs ficaram **maiores** e com **três vezes mais vida** que os números abaixo (`ESCALA_DOS_MOBS` e `MULTIPLICADOR_DA_VIDA_DOS_MOBS` em `js/mobs.js`). O **corpo (raio) e o alcance de todos os ataques crescem junto (×1,33)** (bicada, chute, mordida, corrida, rabada, rasante), assim como a altura do número do combo. As distâncias de ver, perseguir e desistir e a altura do voo das aves **não mudaram**.
- **Contra-ataque — saiu na versão 0.20.66** (trocado pelo atordoamento por golpe, acima). Registro (versão 0.20.50, decisão do dono: "eles estão deixando eu atacar bastante"): se o mob leva **3 golpes seguidos** (cada um a menos de 1,5 s do outro), no terceiro ele vira para o jogador na hora e ataca com um **aviso bem mais curto** (40% do normal). O teiú contra-ataca com a **rabada**, os outros com o ataque de sempre (bicada/mordida). **Desde a versão 0.20.52 (decisão do dono) também no ar**: jogado pelo lançador e golpeado no ar, no 3º golpe seguido ele ataca ali mesmo. Se já estiver atacando, o golpe não recomeça o ataque. Aves voando não contra-atacam (o golpe as derruba).
- **Sem atordoamento nos golpes comuns** (registro; mudou na 0.20.66, acima) (versão 0.20.52, decisão do dono; na 0.20.59 o atordoamento voltou só para os ataques fortes, ver 9.4.1): o golpe comum **não para mais o mob** (antes ficava atordoado 0,35 s e perdia o ataque). Ele continua o que estava fazendo; só o corpo dá um **tranco** (encolhe e estica em 0,3 s). Jogado no ar (lançador ou mergulho), o mob **não anda** até cair (estado `noAr`). No mergulho, um ataque que já tinha começado continua; o **lançador corta o ataque** e leva o mob para o ar (versão 0.20.53).
- **Dano dos mobs a 80%** (versão 0.20.62, decisão do dono: os oponentes dão mais dano; era 40% desde a 0.20.20): todo dano de mob vale 80% do que está nas regras abaixo (`MULTIPLICADOR_DO_DANO_DOS_MOBS` em `js/mobs.js`): bicada 10 → 8, chute 16 → 13, mordida 12 → 10, corrida do cachorro 12 × 1,3 → 12.
- **Aviso mais longo** (versão 0.20.62, decisão do dono: golpe mais telegrafado): todo aviso de ataque dos mobs dura **50% a mais** que nas regras. Vale também para os chefes. O **contorno vermelho pulsando** durante o aviso (`js/brilhoDoAviso.js`) existiu só na 0.20.62: **saiu na 0.20.63** (decisão do dono).
- São **animais da fauna do bioma** do mapa, na versão sombria e steampunk do jogo [PROPOSTA]. Exemplos: emas e seriemas no Cerrado, cachorros-do-mato na Caatinga, piranhas e capivaras no Pantanal.
- Guardam **carne crua** no corpo (1 a 2), que sai batendo no corpo caído (10.1).
- Comportamento: IA mais simples que a dos chefes, como **máquina de estados**: patrulhar, perseguir, avisar, atacar, recuperar, voar jogado no ar, fugir e morrer (ficar atordoado saiu na versão 0.20.52).
- **Não renascem** (versão 0.20.6, decisão do dono; antes voltavam 10 s depois): eles só voltam quando o jogador entra no mapa de novo.
- **Dois ataques cada** (versão 0.20.6): o de antes e um a mais, que sai às vezes (com recarga) e dá mais dano.
- **Mais calmos com chefe** (versão 0.20.6, decisão do dono): enquanto o chefe da missão está brigando com o jogador, os mobs **veem pela metade da distância**, **desistem antes** (60% da distância), ficam **2,5 vezes mais tempo parados** depois de cada ataque e o ataque a mais sai bem menos (30% da chance).

### Seriema (primeiro mob, Cerrado)
- Ave de pernas e bico vermelhos, topete em pé, cauda comprida e uma **coleira de latão** (toque steampunk). Cerca de 1,25 m: maior que a ave real, para não sumir atrás do jogador.
- **Patrulha** perto de casa (2,5 m). **Vê** o jogador a 5,5 m e **persegue** correndo. Desiste se ele se afastar mais de 9 m.
- **Aviso:** para a 1,7 m, puxa o pescoço para trás, eriça o topete, treme (0,55 s: dá tempo de sair do caminho). Sem "!" em cima dela.
- **Bicada:** bote de 0,6 m para a frente, dano **10**. Depois fica **0,8 s parada de bico baixo**: a hora boa de bater.
- **Pêndulo** (versão 0.20.67, decisão do dono, **no lugar da bicada reta**): no aviso puxa a cabeça para um lado (sorteado); depois o pescoço esticado **varre a frente de um lado ao outro e volta** ("vai e volta", 0,75 s), avançando 0,6 m. **Cada passada acerta uma vez** (leque de 1 rad para cada lado, alcance da bicada) e lança o personagem (9.4). Depois fica **0,6 s parada** (era 0,8 s).
- **Levar golpe:** não é empurrada (versão 0.20.15). Desde a versão 0.20.52 também não fica mais atordoada: só dá o tranco e continua (ver acima).
- **Chute** (ataque a mais, versão 0.20.6): de perto, às vezes (35%, recarga 4 s) **agacha com as patas dobradas** e o topete em pé (0,6 s de aviso), dá um **pulinho e chuta com as duas patas** para a frente (alcance 1,4 m, avança 0,5 m), **dano 16** (1,6 vez a bicada).
- **Fuga:** com **35% de vida ou menos**, corre para longe do jogador (4,6 m/s, um pouco mais lenta que ele) até ficar a 7 m e fica vigiando. Depois de **3,5 s** perde o medo e volta a perseguir; foge **uma vez só** por vida (depois luta até o fim).
- **Vida 400** (versão 0.20.15, o dobro; antes 200, e 120 antes da 0.20.6): uns 10 golpes de facão.
- **Morte:** some na hora numa fumaça e 1 a 2 carnes cruas vão direto para a coleta (versão 0.20.63; antes caía de lado e o corpo ficava no chão com a carne).
- Valores [PROPOSTA]: ajustar nos testes. Modelo com ~300 triângulos. Visualizador: `index.html?visualizar=seriema`.

### Cachorro-do-mato (Caatinga, versão 0.20.0)
- Raposinha do sertão de quatro patas, pardo-ruivo com patas e focinho escuros, orelhas grandes em pé, cauda peluda e **coleira de latão com rebites**. Cerca de 0,6 m no ombro. ~550 triângulos (`js/cachorroDoMato.js`). Visualizador: `index.html?visualizar=cachorroDoMato`.
- **Mesma IA da seriema** (mesmos estados, `js/mobs.js`, tabela `TIPOS_DE_MOB`), com números próprios [PROPOSTA]:
  - mais rápido: corre a **4,2 m/s** e foge a 5 m/s; vê o jogador a **6,5 m**;
  - **aviso** (0,5 s): abaixa a frente do corpo, encolhe as orelhas, estica as patas da frente e abre um pouco a boca;
  - **mordida em bote**: pula **1,1 m** para a frente, dano **12**; depois fica 0,7 s parado;
  - **vida 480** (versão 0.20.15, o dobro; antes 240; uns 12 golpes); pelo grosso: **corte faz +25%**, pancada faz **−15%**;
  - **corrida** (ataque a mais, versão 0.20.6): de **3,5 a 7 m** do jogador, às vezes (recarga 5 s), abaixa e mostra os dentes (0,65 s de aviso), depois **corre em linha reta** (8 m/s, até 1,1 s) e **morde de passagem** quem estiver no caminho, **dano 16** (1,3 vez o bote).
- Anda em **trote** (pata da frente de um lado junto com a de trás do outro) e balança a cauda. Corpo com 1 a 2 carnes cruas.

### Mais dois mobs por mapa (versão 0.20.49, decisão do dono)
- **Ema, Teiú e Urubu saíram na versão 0.20.64** (decisão do dono). Ficou só o **Gavião** no Cerrado; a Caatinga só tem o cachorro-do-mato. Cópias antigas do editor de mapa perdem esses pontos ao abrir. O texto abaixo ficou como registro.
- Cada mapa ganhou **dois mobs a mais**, um que anda e um que **voa**: **Ema e Gavião** no Cerrado, **Teiú e Urubu** na Caatinga (o Carcará da 0.20.49 virou Urubu na 0.20.50). **4 de cada** no desenho original de cada mapa, perto dos mobs de antes (pontos novos no editor: E, G, T e B (urubu; era Q); sem mínimo; uma cópia do editor feita antes deles usa os do desenho original). Não são invocados pelo chefe nem têm gigante. Mesma IA dos outros mobs (`js/mobs.js`), números [PROPOSTA]; dano a 40% como todos.
- **Caçada:** conta **só o mob pedido** (caçar seriemas não conta emas), e no minimapa só ele aparece grande.
- **Ema** (Cerrado): ave cinza-parda bem grande (~1,75 m), corcunda, com uma saia de penas desgrenhadas, pescoço comprido e coleira de latão. Usa a pose da seriema. **Bicada** comprida (alcance 1,9 m, dano 12) e a **corrida** do cachorro-do-mato (de 3,5 a 8 m, aviso de 0,7 s, corre a 9 m/s e atropela de passagem, dano 1,4×). **Vida 560**; 2 a 3 carnes. `js/ema.js`, ~330 triângulos.
- **Teiú** (Caatinga): lagarto grande preto com faixas brancas (~1,5 m com a cauda), patas abertas, boca que abre, língua bifurcada e coleira de latão. Anda ondulando em S. **Mordida** curta (dano 12) e a **rabada**: de perto, às vezes (40%, recarga 4 s) encolhe e **enrola a cauda de lado** (0,55 s de aviso) e **gira o corpo uma volta inteira** (0,45 s), acertando quem estiver **em volta, de qualquer lado**, a até 2 m (dano 1,5×). Mais lento (3,4 m/s). **Vida 520**. `js/teiu.js`, ~400 triângulos.
- **Gavião** (Cerrado) e **Urubu** (Caatinga, versão 0.20.50, decisão do dono: no lugar do carcará): o mesmo modelo de ave com cores e detalhes próprios (`js/aveDeRapina.js`, ~320–360 triângulos). Gavião: pardo, peito claro listrado e **monóculo de latão**. Urubu: **preto**, maior, **cabeça pelada vermelha** (urubu-de-cabeça-vermelha), bico claro, penas das pontas das asas acinzentadas e **anilhas de latão** nas pernas.
  - **Voam a 2,6 m do chão**: um golpe do chão não alcança (1,3 m); **é preciso pular** (o pulo sobe ~2,2 m) e golpear no ar. A mira só pega a ave com o jogador no ar.
  - **No ar:** patrulham **em círculos** em volta de casa (planando de vez em quando); veem o jogador a 8 m e ficam **rodeando a ~4,5 m**. Então param no ar, **empinam, abrem as asas e mostram as garras** (aviso de 0,65 s) e dão um **rasante**: mergulham em linha reta para onde o jogador estava (8,5 m/s), com as garras **na altura da cabeça dele** (1,45 m), e sobem de novo 3 m depois (dá para sair do caminho, ou pular por cima). Dano 10 (urubu 11). Depois ficam **1,2 s batendo as asas no lugar**, subindo: a hora boa de pular e bater.
  - **O primeiro golpe que pega derruba a ave** (decisão do dono): ela cai batendo as asas. **Desde a versão 0.20.65 (decisão do dono) ela não ataca no chão:** bate as asas dando **pulinhos** (a cada 0,7 s), de costas para o jogador, e **depois de 2,5 s volta lá para o alto** e recomeça os rasantes. (Até a 0.20.64 ficava no chão lutando com a bicada.)
  - Menos vida (gavião **320**, urubu **360**, antes do 3×), porque são mais difíceis de acertar. O urubu é **mais lento e pesado** que o gavião (voa a 3,4 m/s, rasante a 8 m/s com aviso de 0,7 s), mas aguenta mais e bate um pouco mais forte.
- Visualizador: `index.html?visualizar=ema`, `teiu`, `gaviao` e `urubu` (com as poses de cada um).

## 12.1 Chefes — IA
> **Os chefes SAÍRAM na versão 1.0.7** (decisão do dono: "Remover o chefe"). `js/chefes.js`, `js/capelobo.js`, `js/humoresDoChefe.js`, `js/partesDoChefe.js` e `js/efeitosDoChefe.js` foram apagados. O texto abaixo (12.1 a 12.4) é histórico.
Cada chefe é uma **máquina de estados** (um estado por função, em `js/chefes.js`). **A IA é uma só para todos os chefes** (versão 0.20.1): o que muda de um chefe para o outro (números, modelo, ataques, pesos da escolha, poses e partes) fica na **ficha** do chefe (a do Capelobo em `js/chefes.js`, a da Mula em `js/chefeMula.js`). A IA é inspirada nos monstros grandes de jogos de caçada (sem copiar ataques nem monstros), em quatro ideias: **escolha do golpe pela posição**, **humores**, **partes do corpo** e **vida baixa**. Todos os números ficam em constantes no topo de `js/chefes.js`; a lógica dos humores fica em `js/humoresDoChefe.js` e a das partes em `js/partesDoChefe.js`.

**Vida 2×** (versão 0.20.50, decisão do dono): todos os chefes (Capelobo, Mula e os gigantes) têm **o dobro de vida**. Na 0.20.50 também ficaram 1,5 vez maiores; **na 0.20.51 (decisão do dono) voltaram ao tamanho de antes** (`ESCALA_DOS_CHEFES` = 1, a vida continua 2×). O tamanho continua ajustável (`ESCALA_DOS_CHEFES` e `MULTIPLICADOR_DA_VIDA_DOS_CHEFES` em `js/chefes.js`). (`MULTIPLICADOR_DA_VIDA_DOS_CHEFES` em `js/chefes.js`): se a escala mudar, as distâncias e alcances dos ataques crescem junto (a IA enxerga o jogador "encolhido" para perto do chefe na mesma proporção), e a altura em que o golpe do jogador pega o chefe também.

**Contra-ataque** (versão 0.20.50, decisão do dono): se o chefe leva **4 golpes seguidos** (a menos de 2 s um do outro) enquanto persegue, vira, se aproxima ou se recupera, ele **ataca na hora** com um golpe que serve para onde o jogador está (mesmo em recarga), com **aviso mais curto** (55% do normal).

**Agarrão** (versões 0.20.50 e 0.20.51) **saiu na versão 0.20.52** (decisão do dono), com a animação de cada chefe: os chefes não agarram mais o jogador no ar.

**Dano:** todo dano de chefe vale o **valor cheio das fichas** (versão 0.20.62, decisão do dono: o dobro; de 0.20.16 a 0.20.61 valia a metade) e todo golpe de chefe lança o personagem longe (ver 9.4).

Estados base:
- **Patrulhando:** anda pela área dele.
- **Perseguindo:** o "centro" da luta. Primeiro faz o que ficou pendente (rugir); depois, sem pausa, **escolhe a ação pela posição do jogador**; senão vai atrás dele.
- **Virando / Aproximando:** ações sem golpe (gira rápido no lugar para ficar de frente / anda um pouco na direção do jogador).
- **Telegrafando:** mostra a postura de preparo antes do ataque (sem marcas nem "!").
- **Atacando:** executa o golpe. Se acerta, empurra o jogador e interrompe o golpe dele.
- **Preso / Recuperando / De costas:** depois de certos ataques fica preso, parado ou caído de costas (a Mula, depois de rolar). Janela de vulnerabilidade.
- **Rugindo:** fica em pé e ruge (a câmera treme). Entra em fúria.
- **Derrotado:** cai de lado e o corpo fica no chão com as partes (saem batendo nele, 10.1).
- **Saíram** (versão 0.20.6, decisão do dono): **fugir** e **dormir** com pouca vida.

### Escolha do ataque pela posição
- **Zona:** frente (até 50° da frente dele), lado, ou atrás (mais de 130°).
- **Distância:** perto (até 3 m), médio (até 5,5 m), longe.
- Em cada situação ele **sorteia** entre as ações com pesos (peso maior = mais chance). Ataques em recarga ficam de fora. Os pesos são de cada chefe; os do Capelobo estão abaixo e os da Mula em 12.3.

| Situação (Capelobo) | Ações (peso) |
|---|---|
| Frente, perto | garra rápida 5, garrada 3 |
| Frente, médio | língua 5, garrada 2 (dá passos no aviso para chegar perto) |
| Lado, perto | patada de lado 5, garra rápida 2 |
| Atrás, perto | rabada 6, virar 2 |
| Lado ou atrás, médio | virar 3, aproximar 2 |
| Longe (qualquer lado) | investida 5, língua 2 (dá passos no aviso), aproximar 3 |

### Humores
- **Fúria:** ao perder **35%** e **70%** da vida, ele ruge e fica furioso por **40 s**: tudo **25% mais rápido**, **20% mais dano** e pausa entre ataques bem menor. **Olhos vermelhos e crina avermelhada.**
- **Cansaço:** depois de **90 s lutando** sem fúria, fica cansado por **20 s**: **30% mais lento**, cabeça e braços caídos, ofegando e **babando** (nuvenzinhas de bafo pela boca). A **garrada do Capelobo tem 40% de chance de falhar**: não acerta nem prende as garras, e ele fica 1,2 s parado (vulnerável). Não acontece durante a fúria; o relógio do cansaço volta a zero quando a fúria acaba.

### Partes do corpo
- Cada golpe acerta uma parte pelo lado de onde vem: **frente = cabeça**, **lados = pata daquele lado**, **trás = rabo** (o rabo não quebra mais desde a versão 0.20.21: golpes por trás só tiram vida).
- **Sem tropeço** (decisão do dono, versão 0.20.1): o chefe não cambaleia mais com o dano acumulado numa parte. O golpe só faz o corpo dele achatar um instante (o "tranco"), sem interromper o ataque.
- **Quebra** (uma vez cada, muda a aparência). No Capelobo:
  - **Cabeça** (260 de dano): o anel de latão do focinho cai.
  - **Patas** (220 cada): a garra do meio quebra e vira um toco.
  - **Rabo:** **não quebra mais** (versão 0.20.21, decisão do dono; antes quebrava com 200 de dano cortante e ficava curto).
- **Cada parte quebrada rende +1 Garra do Capelobo**, que fica no corpo junto com as partes do fim da luta (decisão do dono: não pausa a luta com a mostra do item).

### Vida baixa
- **Abaixo de 25%:** **manca** (a perna direita dá passo curto e o quadril cai quando pisa nela; anda 35% mais devagar). **Não foge nem dorme mais** (versão 0.20.6, decisão do dono): luta até o fim.

### Leitura da vida
- **Barra de vida do chefe** em cima dele desde a versão 0.20.62 (ver 6; antes não tinha). O jogador também vê a vida dele pelo corpo:
  - **Machucados:** marcas desenhadas no corpo (cortes de garra e hematomas, vermelho vivo com traço preto grosso) vão aparecendo uma a uma conforme ele perde vida, espalhadas pelo corpo todo (todas à mostra com 85% da vida perdida). O Capelobo tem 12.
  - **Manca** com pouca vida, partes quebradas, fúria e cansaço (ver acima).
  - O antigo "cansado abaixo de 15%" saiu (deu lugar ao humor Cansaço e ao mancar).
  - **Ofegante com vida abaixo de 15%** (versão 0.20.16, decisão do dono): solta uma **fumacinha pela boca** a cada 0,5 s (a mesma nuvem do bafo do cansaço; na Mula, pela labareda). **Só visual**: não muda pose, velocidade nem ataques.
- **Aviso:** todo ataque de chefe tem uma **postura de preparo** (sem marca no chão e sem "!"). Desde a versão 0.20.62 (decisão do dono) o preparo dura **50% a mais** que na ficha e o **contorno do chefe fica vermelho, pulsando**, enquanto ele prepara. Perto do fim do preparo ele **trava a direção**: é a hora de sair do caminho.
- **Couro grosso [PROPOSTA]:** fora da janela de vulnerabilidade (preso, recuperando ou de costas), o chefe leva só **metade do dano**. Isso faz a janela valer a pena.

## 12.2 Capelobo (primeiro chefe)
- **Visual:** tamanduá-bandeira gigante e monstruoso, andando curvado sobre duas pernas, ~2,7 m. Braços compridos com antebraços enormes, **três garras de osso** gigantes em cada mão, pulseiras de latão, focinho comprido com anel de latão, olhos pequenos que brilham, faixa preta e branca no ombro, crina pálida nas costas e um rabo enorme de bandeira. ~900 triângulos. Visualizador: `index.html?visualizar=capelobo` (o botão de expressão troca as poses de ataque).
- **Vida:** 3000 (versão 0.20.15, o dobro; antes 1500) [PROPOSTA]. Vira devagar e anda mais devagar que o jogador: dá para rodear.
- **Estados:** todos os da 12.1. Não invoca seriemas (decisão do dono, versão 0.19.7).
- **Ataques** [PROPOSTA nos valores]:

| Ataque | Quando (ver 12.1) | Aviso | O que faz | Dano | Depois |
|---|---|---|---|---|---|
| **Garra rápida** | frente perto; lado perto | 0,45 s: puxa o braço direito para trás | **duas patadas**: a direita e, 0,3 s depois, a esquerda, dando um passo à frente entre elas; cada uma acerta quem estiver na frente, até 2,8 m | 12 em cada (a segunda acerta mesmo logo depois da primeira) | 0,5 s parado |
| **Garrada cravada** | frente perto; frente médio (com passos) | 0,85 s: ergue os braços | crava as garras na frente (2 m à frente, raio 1,4 m) | 25 | **preso 2,8 s** (garras no chão, puxando) |
| **Língua** | frente médio; longe (com passos) | 0,6 s: mira com o focinho, a pontinha da língua aparece | a língua estica 4,6 m em linha reta e volta | 15 | 0,6 s parado |
| **Investida** | longe | 0,9 s: **fica de quatro** e raspa a pata | corre **de quatro**, galopando, em linha reta (10 m/s, até 1,3 s); se bater numa pedra ou na borda, para | 20 | tonto 1,4 s |
| **Rabada** (nova) | atrás perto | 0,6 s: agacha, torce o tronco e ergue o rabo | gira uma volta inteira em 0,5 s varrendo com o rabo: acerta quem estiver **entre 1 e 3,4 m** (colado no corpo escapa) | 18 | 0,7 s parado |
| **Patada de lado** (nova) | lado perto | 0,45 s: cruza o braço do lado do jogador na frente do corpo | varre o braço para fora com as costas da mão, **só do lado do jogador**, até 2,8 m | 16 | 0,5 s parado |

- Recargas: garra rápida 3 s, garrada 2,5 s, língua 4 s, investida 7 s, rabada 5 s, patada de lado 3,5 s. Há 0,5 s entre ataques (0,2 s na fúria).
- **Saíram** (decisão do dono, versão 0.19.7): o **giro de garras** (deu lugar à garra rápida) e a **invocação** de seriemas com metade da vida.
- **Derrotado:** cai de lado, aparece **"CAPELOBO DERROTADO!"** e o corpo fica no chão com as partes, que saem **uma por golpe no corpo** (versão 0.20.6) e vão para a coleta (com a mostra do item, ver 10.0): **1 Garra do Capelobo** sempre, outra com 50% de chance e **+1 por parte quebrada** (até 4). As partes vão para o inventário ao voltar ao HUB.


## 12.3 Mula-sem-cabeça (segundo chefe, Caatinga, versão 0.20.1) — SAIU na versão 1.0.3 (decisão do dono: só o Capelobo)
- **Visual:** mula escura de quatro patas (~1,9 m nas costas, ~3 m até a ponta do fogo) com uma **carapaça de tatu-bola** nas costas (6 faixas de placas em dois tons), **labareda no lugar da cabeça** (três camadas de fogo, do laranja ao quase branco, tremendo sem parar) saindo de uma **coleira de latão** no toco do pescoço, **ferraduras em brasa** nos cascos e o **rabo com a ponta em fogo**. ~1800 triângulos (`js/mula.js`). Visualizador: `index.html?visualizar=mula` (o botão de expressão troca as poses).
- **Mesma IA do Capelobo** (12.1: escolha pela posição, fúria, cansaço, partes e manca), com a ficha dela em `js/chefeMula.js` [PROPOSTA nos valores]:
  - **vida 3600** (versão 0.20.15, o dobro; antes 1800); anda a 1,4 m/s e corre a 3,2 m/s (o jogador corre a 5,5); vê o jogador a 10 m;
  - **carapaça**: fora da janela leva metade do dano; **corte faz −30%**, **pancada faz +20%**, perfuração +10%.
- **Fúria:** o fogo fica **vermelho por fora e amarelo-claro por dentro** e cresce 35%. **Cansada:** a fumaça sai pela labareda.
- **Ataques** [PROPOSTA nos valores]:

| Ataque | Quando | Aviso | O que faz | Dano | Depois |
|---|---|---|---|---|---|
| **Rolar** | longe; frente médio | 0,9 s: **enrola como tatu-bola** e gira no lugar | rola em linha reta (10 m/s, até 2,6 s) passando por cima das árvores; **bate na parede (ou pedra) e volta** como bola de bilhar, até 3 vezes; cada passada pode acertar uma vez | 24 | **de costas 2,8 s**: desenrola de barriga para cima, sacudindo as patas no ar (a janela grande; leva o dano inteiro) |
| **Pisotão** | frente perto; lado perto; atrás perto | 0,8 s: **empina** nas patas de trás | bate as patas da frente no chão (raio 2,4 m) e solta uma **onda de choque** que se espalha até 7,5 m em 0,6 s. **Pular faz a onda passar por baixo** | 22 (pisão) / 14 (onda) | 0,8 s parada |
| **Coice** | atrás perto | 0,55 s: abaixa o pescoço e encolhe as patas de trás | chuta para trás: acerta quem está nas costas dela, até 3,2 m | 26 | 0,6 s parada |
| **Jato de fogo** | frente perto; frente médio | 0,7 s: abaixa o pescoço e a labareda incha | solta um **cone de fogo** de 5,5 m pela labareda por 1,4 s, **virando devagar** atrás do jogador; deixa **chão em brasa** onde o fogo bate | 7 a cada 0,25 s dentro do fogo | 0,7 s parada |

- **Chão em brasa:** manchas laranja de 0,9 m que duram 5 s (até 8 ao mesmo tempo); quem pisa leva **6 a cada 0,6 s**. Pular por cima não queima.
- **Fogo é só dano direto** (decisão do dono): sem queimadura que continua depois.
- **Escolha pela posição:** frente perto: pisotão 4, jato 3; frente médio: jato 5, rolar 2; lado perto: pisotão 5, virar 2; atrás perto: coice 6, pisotão 2; lado ou atrás médio: virar 3, aproximar 2; longe: rolar 5, aproximar 3.
- Recargas: rolar 7 s, pisotão 4 s, coice 4 s, jato 6 s. Pausa de 0,6 s entre ataques.
- **Partes que quebram:** cabeça (280: a coleira cai e a labareda fica menor), patas da frente (240 cada: a ferradura daquele lado cai). O rabo **não quebra mais** (versão 0.20.21, decisão do dono; antes ficava curto e o fogo da ponta apagava).
- **Derrotada:** cai de lado, aparece **"MULA-SEM-CABEÇA DERROTADA!"** (em duas linhas: o aviso quebra a linha quando o nome é comprido) e o corpo guarda **1 Ferradura em brasa** sempre, outra com 50% e **+1 por parte quebrada** (saem batendo no corpo).
- **No mapa:** ponto **Mula-sem-cabeça** (letra U) no editor de mapa, um só, obrigatório na Caatinga; no desenho original fica no descampado do noroeste.

## 12.4 Chefes gigantes (versão 0.20.6, decisão do dono)
- **Saíram na versão 0.20.65** (decisão do dono), junto com as fases deles no Arcade. O texto abaixo ficou como registro.
- **Versões grandes dos mobs**, como chefes **mais fáceis** da pasta ★★: **Seriema gigante** (Cerrado) e **Cachorro-do-mato gigante** (Caatinga). O modelo é o do mob **2,5 vezes maior** (Seriema ~3,2 m; cachorro ~1,4 m no ombro). Fichas em `js/chefeSeriemaGigante.js` e `js/chefeCachorroGigante.js`; o que é comum em `js/chefesGigantes.js`.
- **Mesma IA dos chefes** (12.1: escolha pela posição, fúria, cansaço, manca, machucados), mas **sem partes que quebram**, com **avisos mais longos** e **pouca proteção** (fora da janela leva 80% do dano, não 50%) [PROPOSTA nos valores].
- **Fúria:** os olhos ficam vermelhos e brilhando.
- **No mapa:** aparecem no mesmo ponto do chefe do bioma, **só na missão deles**.
- **Corpo:** guarda **3 itens do gigante** (+1 com 50%) e **2 carnes cruas**, que saem batendo no corpo.

### Seriema gigante
- **Vida 1800** (versão 0.20.15, o dobro; antes 900); anda a 1,6 m/s e corre a 3,4 m/s; vê a 10 m. Corte +10%, pancada −10%.

| Ataque | Quando | Aviso | O que faz | Dano | Depois |
|---|---|---|---|---|---|
| **Bicada forte** | frente perto; frente médio (dá passos no aviso) | 0,9 s: puxa o pescoço para trás, eriça o topete | bica na frente, até 3 m | 16 | 0,8 s parada |
| **Chute duplo** | lado perto; atrás perto | 0,75 s: agacha e encolhe as patas | chuta com as duas patas **para trás**: acerta quem está atrás ou dos lados, até 3 m | 18 | 0,8 s parada |
| **Corrida em zigue-zague** | longe; frente médio | 1 s: raspa as patas no lugar | corre a 7 m/s por 2,2 s na direção do jogador, **trocando de lado a cada 0,45 s**; acerta uma vez | 18 | **cansada 1,4 s** |
| **Salto com pisão** | médio e longe; frente perto (raro) | 1,1 s: agacha para pular | pula num arco (2,4 m de altura, até 6 m) até onde o jogador estava e cai pisando (raio 2,2 m); solta uma **onda de choque** até 7 m. **Pular faz a onda passar por baixo** | 20 (pisão) / 12 (onda) | 1,1 s agachada |

- Recargas: bicada 2,5 s, chute 4 s, zigue-zague 7 s, salto 6 s. Pausa de 0,9 s entre ataques.

### Cachorro-do-mato gigante
- **Vida 1900** (versão 0.20.15, o dobro; antes 950); anda a 1,8 m/s e corre a 3,8 m/s; vê a 10 m. Corte +10%, pancada −10%.

| Ataque | Quando | Aviso | O que faz | Dano | Depois |
|---|---|---|---|---|---|
| **Mordida** | frente perto; frente médio (dá passos no aviso) | 0,8 s: abaixa a frente e mostra os dentes | morde na frente, até 2,7 m | 15 | 0,7 s parado |
| **Bote longo** | frente médio; longe | 1 s: abaixa e raspa as patas | pula 6 m para a frente num arco baixo e morde quem estiver no caminho | 20 | 1,1 s parado |
| **Cerco** | lado e atrás; longe | 0,5 s: abaixa | **corre em volta do jogador** (a 4,2 m) por 1,8 s, para virado para ele, **abaixa e treme** (0,55 s: a hora de se virar) e dá um **bote rápido** pelas costas | 18 | 1 s parado |
| **Mordida tripla** | frente perto | 0,9 s: abaixa e mostra os dentes | **três mordidas** seguidas (a cada 0,35 s), andando um pouco e mirando de novo entre elas | 11 em cada | 1,1 s parado |

- Recargas: mordida 2 s, bote 5 s, cerco 9 s, tripla 6 s. Pausa de 0,9 s entre ataques.

## 13. Mapas
### 13.2 Ilhas tropicais (versão 1.0.7, pedido do dono)
- Pedido: "faça a ilha com um visual mais alegre, tons mais claros, faça a água como ela é feita em [um jogo de plataforma de ilha tropical] e faça coqueiros, grama e areia". A água é **inspirada** nesse estilo (mar brilhante, cheio de luz), sem copiar.
- **Ilha** (`js/ilhas.js`): topo plano de **14 m de raio** (**10 m desde a versão 1.0.13**, pedido do dono: "faça as ilhas menores"; grama 7,6 m, 3 pedras e 4 coqueiros por ilha, mobs nascendo a 6 m do jogador); um **tapete de grama verde-clara** no meio (10,6 m, borda ondulada, manchas mais claras), **areia clarinha** em volta, que desce em **praia** para dentro do mar (a parte molhada um pouco mais escura) e continua embaixo d'água.
- **Pedras claras**, cor de areia, de **topo achatado** (3 por ilha, de 1,7 a 2,6 m de altura): bloqueiam, o tatu quica nelas, e dá para escalar e ficar em cima (5.2.2).
- **Coqueiros** (5 por ilha, ~4,4 m): tronco curvo de gomos, 7 folhas compridas caídas na ponta e 3 cocos. Ficam perto da praia, fora da entrada (sul) e da saída (norte). Bloqueiam e dá para escalar até a copa.
- **Mar** (`js/aguaDaIlha.js`): um plano grande que acompanha o jogador, em faixas de desenho: **azul do fundo**, **turquesa** e, perto da areia, **verde-água bem claro**; **espuma branca** que vai e volta na beira e uma linha fina mais longe; por cima, **linhas de luz que dançam** (o sol refletido no fundo) e **brilhinhos** que piscam. A espuma acompanha a ilha que sobe e a que afunda (a água sabe onde cada uma corta o nível do mar).
- **Cores claras** (`js/biomas.js`, BIOMA_TROPICAL): céu azul-claro que clareia até quase branco no horizonte, nuvens brancas, luz quente e forte. **Sempre de dia:** o ciclo de dia e noite (`js/cicloDoDia.js`) saiu.
- A neblina começa mais longe (22 a 62 m) para o mar aberto e a próxima ilha aparecerem.

### 13.3 Ilhas vulcânicas (versão 1.0.21, pedido do dono; 9.0.20)
- **Da ilha 3 em diante** (da 4 até a 1.0.32) as ilhas são vulcânicas. Desde a 1.0.33 têm **chão que esquenta** e os **buracos da Moreia** (9.0.31). A forma, o tamanho e a disposição das pedras são os das tropicais.
- **Chão:** praia de cascalho escuro e, no meio, **rocha escura em manchas** com **9 rachaduras de lava** tortas saindo de perto do meio para fora, brilhando amarelo e laranja (uma borda vermelho-alaranjada por baixo).
- **Pedras escuras** no lugar das claras e, no lugar de cada coqueiro, um **grupo de 3 colunas de basalto** (pedra preta de 6 lados, 1,4 a 2,6 m): bloqueiam, dá para escalar e ficar no topo da mais alta, e quebram em pedaços escuros com 3 golpes.
- **Vulcão do fundo** (saiu na versão 1.2.9: 9.2.9): um cone escuro com lava na cratera e dois filetes descendo, soltando **bolas de fumaça** que sobem, crescem, vão com o vento e somem. É cenário de fundo, como o céu: fica sempre lá longe, na frente da câmera e um pouco à esquerda, com a base atrás do horizonte.
- **Céu vulcânico** (`BIOMA_VULCANICO`, `js/biomas.js`): vermelho-escuro em cima, **laranja de fumaça no horizonte** (a neblina é essa cor), luz alaranjada, **nuvens de cinza** e mar mais escuro com brilhos alaranjados. A troca é gradual na passagem para a ilha 4 (9.0.20).
- A passagem até a ilha 3 ainda é de areia; entre duas vulcânicas ela é de cascalho escuro.

- **Versão 1.0.6:** o sistema de mapas em grade (`gradeDoMapa.js`, `mapaDeGrade.js`, `malhaDaGrade.js`, `relevoNatural.js`, `decoracaoDoRelevo.js`) e o minimapa saíram. Só existe a **arena redonda com 4 pedras** (8.2). O texto abaixo é histórico.
- **Versão 0.20.65 (decisão do dono): o Cerrado e a Caatinga saíram.** Os dois mapas grandes, as missões e a exploração deles, as árvores, mandacarus, moinhos, ruínas, pontos de coleta e o **editor de mapa** saíram do jogo. Ficaram só a **arena do Arcade** (8.2) e o **Labirinto** (8.3), com **um visual neutro de pedra e terra** (`js/biomas.js`): chão de terra seca rachada em placas, rocha cinza, céu de fumaça (o antigo céu do Cerrado), pouco capim e sem cipós. O texto abaixo sobre os mapas e biomas ficou como registro (e como ideia para mapas futuros).
### 13.0 Mapa de teste (removido na versão 0.20.40, decisão do dono; `js/mapaDeTeste.js` saiu)
- Arena pequena para testar o combate, numa **ilha** (água em volta, como todo mapa de missão). Hoje está fora do Quadro de missões (decisão do dono: uma missão só); o Treino era a entrada dele. Para sair, **Voltar ao HUB** na barrinha do menu (versão 0.20.35; de 0.20.16 a 0.20.34 eram 5 deslizes para baixo); ao voltar, o jogador aparece no Poleiro da harpia, sem o despertar, e o que coletou vai para o inventário.
- **Seriemas** nos cantos do mapa, longe dos bonecos, para não atrapalhar o treino.
- **Bonecos de treino**: balançam e mostram o dano ao levar golpe (não morrem).
- **Armadilha de espinhos**: escondida → aviso (pontas aparecem tremendo) → espinhos em cima (15 de dano) → desce, em ciclo.
- Ao zerar a vida, por enquanto a vida só enche de novo (o desmaio é a etapa 12).


- **Grandes**, divididos em **quadrantes** e ligados por caminhos.
- **Elementos:** caminhos, bifurcações, cavernas, morros, montanhas e arenas, que são as áreas abertas para lutar com chefes.
- **Os mapas são distribuídos entre as dificuldades:** cada dificuldade libera mapas novos, e as missões de cada dificuldade acontecem nos mapas dela.
- **Tema:** versões desoladas, escuras, místicas, mágicas e punk-steampunk dos biomas brasileiros, com civilizações destruídas.

### 13.1 Biomas [PROPOSTA]
Distribuição sugerida: ★1 Cerrado · ★2 Caatinga · ★3 Pantanal e Pampa · ★4 Mata Atlântica · ★5 Mata Amazônica.

**Cerrado — "Chapada das Caldeiras"**
Savana de árvores retorcidas com casca de ferro oxidado. Cupinzeiros gigantes foram transformados em chaminés de fornalhas mortas. Uma ferrovia a vapor corta o mapa, com vagões tombados virando ninho de mobs. As veredas de buritis em volta de canos vazando são os únicos pontos verdes. Céu de fuligem: desde a versão 0.20.13 (decisão do dono) é **só um degradê de cores** (`js/ceu.js`); desde a 0.20.37 (decisão do dono: meio-dia menos laranja) vai de cinza-fumaça quase preto em cima a **pardo-fumaça no horizonte** (antes roxo-escuro → laranja), com o sol e a luz ambiente menos alaranjados que muda com o ciclo de dia e noite, com **nuvens em SVG** voando na direção da tela (ver 13.1.3.1). A neblina tem a cor do horizonte, então o chão longe se funde com o céu.
- Chefe: **Capelobo** (tamanduá-bandeira + criatura do folclore), com garras enormes que crava no chão e ficam presas. Arma: **garras**. Detalhes em 12.2.

#### 13.1.1 Mapa do Cerrado (etapa 18, `js/mapaDoCerrado.js` e `js/mapaDeGrade.js`)
- **Mapa desenhado pelo dono** (versão 0.20.38): a grade e os pontos do Cerrado são os que o dono fez no editor de mapa (79 árvores, 12 seriemas, 12 ervas, 8 sucatas, 7 fungos). A montanha com cachoeira da 0.20.37 saiu; no lugar, um **morro de 4 m a sudoeste do início**, com lagoinha no alto e cachoeira para o sul.
- **Todo mapa de missão é uma ilha** (decisão do dono): sem paredes em volta; em volta é **água funda na mesma altura do chão e da mesma cor da água funda** dos canais (decisão do dono). O jogador para na beira. O mapa de Treino também virou ilha.
- **Quadriculado de blocos** (decisão do dono): a ilha tem **128 × 128 quadradinhos de 1 m** (64 × 64 até a versão 0.20.8 e 192 × 192 só na 0.20.12; ver "Mapas 2 vezes maiores" e "Mapas 1,5 vez maiores" abaixo), e cada quadradinho recebe um **bloco de construção**. O chão mostra o quadriculado. O desenho fica guardado como texto, um símbolo por quadradinho (`js/gradePadraoDoCerrado.js`; linha de cima = norte).
- **Blocos de construção** (decisão do dono: começar pelo básico; a parede saiu, decisão do dono):

| Símbolo | Bloco | Como funciona |
|---|---|---|
| `0` | Chão | altura 0 |
| `1` a `9` | Plataforma 1 a 9 | caixa com 1 a 9 m de altura (capim mais claro quanto mais alta); dá para andar e lutar em cima; só se sobe pela rampa |
| `^` `>` `v` `<` | Rampa | sobe para onde a seta aponta, da altura do quadradinho de trás até a do da frente; várias em fila dividem a subida |
| `c` | Caverna | chão debaixo de um teto; quando o jogador entra, o teto **some** e a luz diminui aos poucos (sem transparência) |
| `.` | Água rasa | **na altura do chão** (decisão do dono); dá para atravessar, mas todos (jogador, seriemas, Capelobo) andam a **75% da velocidade**; cada passo deixa um **anel de água** que abre e some (decisão do dono; desenhado pela própria água desde a 0.20.7) |
| `~` | Água funda | **na altura do chão** (decisão do dono); ninguém entra (separa áreas), mas não tapa a vista nem os tiros |
| `A` a `I` | Água no alto 1 a 9 (versão 0.20.12) | **água rasa em cima de uma plataforma** de 1 a 9 m (A = 1 m ... I = 9 m): funciona como a água rasa (atravessa a 75%, anéis, respingos), só que no alto. Serve para **rios e lagoinhas nas chapadas**. Onde ela encontra um degrau de **1,5 m ou mais** para baixo nasce uma **cachoeira** sozinha (13.1.3); a parede da cachoeira **não dá para escalar** (decisão do dono) |

- **Desenho original (versão 0.20.13, decisão do dono: de volta a 128 × 128, mantendo o estilo da 0.20.12 com rios, colinas, partes altas e cachoeiras):** gerado por um programa com sorteio fixo e conferido (todo o chão dá para alcançar a pé a partir do início). Uma ilha de 128 × 128 cercada de água funda com:
  - **chapada grande de 5 m** a noroeste (rampa pelo sul), com uma **lagoinha no alto** e um **rio no alto** que corre para leste e cai numa **cachoeira de 3 m** num **terraço de 2 m** (rampa pelo sul); no terraço o rio continua e cai numa **cachoeira de 2 m** no rio do chão;
  - **chapada de 4 m** a nordeste (rampa pelo oeste), com lagoinha e uma **cachoeira de 4 m** para o sul, que vira um riacho até o rio grande;
  - **rio do chão** (com poços fundos) do pé das cachoeiras até o mar a leste;
  - **6 colinas suaves** (degraus de 1 m, que o relevo natural transforma em encosta), uma **lagoa** a sudoeste e a clareira do Capelobo no meio-leste;
  - **12 seriemas**, 12 ervas, 8 fungos, 8 sucatas e 84 árvores. O jogador chega no sul (64, 115).
  - Cópias do editor feitas nos desenhos anteriores deixam de valer (o número do desenho subiu para 4).
  - Na 0.20.12 o mesmo desenho tinha 192 × 192, com 18 seriemas e 130 árvores.
- **Desenho anterior (versão 0.20.2 a 0.20.11):** uma ilha cercada de água funda com:
  - **chapada** de 3 m a noroeste, com rampa subindo pelo sul (tem uma erva lá em cima);
  - **morro** de 2 m a nordeste, com rampa pelo oeste;
  - **morrinho** de 1 m no centro-sul, com rampa;
  - **vereda**: um riacho de água rasa cruzando a ilha de oeste a leste, com dois poços de água funda;
  - uma **lagoa** a sudoeste;
  - 6 seriemas, 6 ervas, 4 fungos, 4 sucatas e 42 árvores espalhadas. O jogador chega no sul (31, 57) e o Capelobo fica na clareira a sudeste (45, 45).
  - O mapa tem **número de desenho** (`versaoDoDesenho`): uma cópia editada no celular feita em cima do desenho antigo é ignorada, para o mapa novo aparecer.
- **Pontos de jogo** (decisão do dono: configuráveis no editor), guardados junto com o mapa como `[tipo, coluna, linha, andar]` (13.1.2):

| Ponto | Regras |
|---|---|
| Início (J) | só um; colocar de novo muda de lugar |
| Capelobo (C) | só um (o chefe do mapa); colocar de novo muda de lugar |
| Seriema (S) | de 1 a 16 (precisa de pelo menos 1 para a caçada e a coleta de carne) |
| Sucata, Erva, Fungo | até 40 de cada |

  Se um ponto cair numa rampa ou na água funda, ele vai para o quadradinho livre mais perto.
- **Mapas 2 vezes maiores (versão 0.20.9, decisão do dono):** o Cerrado e a Caatinga passaram de 64 × 64 para **128 × 128** (área 4 vezes maior). O desenho foi **ampliado** (`js/ampliarMapa.js`): cada quadradinho virou 2 × 2 do mesmo bloco, em todos os andares, então os lugares ficaram onde estavam, só mais largos. **Alturas iguais** (plataformas, paredões e base dos andares; a escalada não muda); uma fila de rampas fica com o dobro do comprimento e sobe a mesma altura (rampa mais suave). Cada **mob, ponto de coleta e árvore/mandacaru ganhou uma cópia** perto (mesmo bloco e mesma altura, longe de beiradas e de outros pontos): Cerrado com 12 seriemas e 84 árvores, Caatinga com 12 cachorros e 48 mandacarus. Os máximos do editor dobraram (mobs 32, coleta 80, árvores 200, moinhos 24, ruínas 40). **Cópias feitas no editor** com o tamanho antigo são ampliadas do mesmo jeito ao abrir. No editor, o zoom mínimo baixou para o mapa inteiro caber na tela.
  - **Desempenho:** o chão, a rocha e o ferro (e o contorno) são cortados em **pedaços de 32 × 32 m**; o jogo só desenha os pedaços que a câmera vê (o que está atrás dela ou além do fim da câmera, 60 m, fica de fora).
- **Mapas 1,5 vez maiores (só na versão 0.20.12, decisão do dono; na 0.20.13 o dono pediu 128 × 128 de novo e os desenhos foram refeitos menores, no mesmo estilo, com 12 mobs):** Cerrado e Caatinga passaram para **192 × 192** (área 2,25 vezes maior), **desenhados de novo** (não ampliados: esticar 1,5 vez entortaria rampas e beiradas). Têm mais elementos: rios no chão e **no alto**, **colinas**, **chapadas altas** e **cachoeiras**, e 1,5 vez mais mobs (18). Cópias do editor feitas nos desenhos anteriores ficam guardadas, mas o jogo usa o desenho novo ("Voltar ao original" também). O zoom mínimo do editor baixou para 1,5 pixel por quadradinho (o mapa inteiro cabe na tela).
  - **Desempenho:** além do chão, agora também a **água** (lagos, rios e mar), as **árvores e mandacarus** e a **decoração** (pedras, capim, cipós) são cortados em **pedaços de 32 m**, cada um com a sua "bolha"; o jogo só desenha os que a câmera vê. Antes a água e as árvores do mapa inteiro eram desenhadas a cada quadro. No navegador de teste, o mapa novo ficou mais leve que o antigo (no mesmo tipo de lugar).
- **Editor de mapa** (decisão do dono: editar pelo celular, dentro do jogo): **escondido** desde a versão 0.20.35 (decisão do dono): abre ao **deslizar o dedo para baixo 5 vezes seguidas no HUB** (no máximo 1,2 s entre um e outro, fora do menu dos NPCs e das cenas; outro gesto recomeça a conta). Antes era o botão **Editor de mapa** no Quadro de missões, que saiu.
  - Vista de cima com o quadriculado e linhas mais grossas nos 16 quadrantes. O toque cai exatamente no quadradinho debaixo do dedo, mesmo quando o painel muda de tamanho (troca de aba). Duas abas embaixo:
    - **Blocos:** escolhe o bloco e passa o dedo para pintar (o botão do pincel troca entre 1×1, 2×2 e 3×3). Tocar de novo na **Plataforma** sobe o nível (1 → 9 → 1); a **Água no alto** (versão 0.20.12) funciona igual (tocar de novo sobe o nível). Tocar de novo na **Rampa** gira a seta.
    - **Pontos:** toca num quadradinho para pôr o ponto escolhido. **Apagar** tira o ponto **mais perto do dedo** (raio de ~2 quadradinhos, maior quando o mapa está afastado); dá para **passar o dedo** apagando vários (menos o início, o Capelobo e a última seriema).
  - Dois dedos arrastam e dão zoom; o modo **Mover** faz um dedo só arrastar.
  - **Desfazer** (até 40 mudanças), **Testar** (entra no mapa sem objetivo; o botão vira "Voltar ao editor").
  - **⋯**: copiar o texto do mapa (para colar no GitHub ou mandar), colar um texto e **voltar ao original**. O texto tem as 64 linhas e, depois de `pontos:`, um ponto por linha (`seriema 40 59`). Colar um texto sem uma das partes mantém a parte atual. Partes `texturas:` de textos antigos são ignoradas.
  - Cada mudança é guardada no celular na hora (`localStorage`, chave `quimera.mapas`, versão 4: andares com blocos, e os pontos), separada dos saves. Mapas da versão 3 viram o andar 0 (13.1.2). Mapas da versão 1 (com parede) são migrados: a parede vira plataforma 3 e entram os pontos originais. **Sem texturas** (decisão do dono: tiradas do jogo todo): tudo é cor chapada; paredes de plataforma em cinza-pedra e de rampa em marrom-terra. Texturas guardadas em mapas antigos são ignoradas. As missões do Cerrado usam o mapa editado.
- **Chão com altura** (`js/terreno.js`): todos que andam (jogador, seriemas, Capelobo) seguem a altura do chão.
  - Para **subir**, degrau maior que 0,45 m não passa: **só se sobe pelas rampas**. Quem bate desliza ao longo da beirada.
  - Para **descer**, dá para **cair de qualquer beirada** (decisão do dono): jogador, seriemas e Capelobo caem com gravidade até o chão de baixo (sem dano de queda por enquanto).
  - **Água funda** ninguém atravessa (regra do bloco, não da altura).
  - **Caminho do Capelobo** (decisão do dono: não tentar atravessar paredes): ao perseguir ou patrulhar, ele segue o caminho pelo chão até o jogador, contornando beiradas e água funda e subindo pelas rampas. Usa uma "onda" de passos sobre o quadriculado, refeita só quando o jogador muda de quadradinho. O caminho é conferido em pedacinhos de 20 cm, para ninguém atravessar um quadradinho num quadro lento.
  - Golpes e ataques não alcançam quem está mais de 1,3 m acima ou abaixo. **Chefes** (versão 0.20.49, decisão do dono): o corpo é alto, então o golpe do jogador pega até **3,5 m acima dos pés** do chefe (1,3 + 2,2; desde a 0.20.50 a parte de 2,2 cresce com o chefe: 1,3 + 3,3 ≈ 4,6 m): dá para acertar pulando (`ALTURA_A_MAIS_PARA_ACERTAR_CHEFES` em `js/terreno.js`).
  - As seriemas não procuram a rampa: se o jogador sobe, elas ficam embaixo (simples, de propósito).
- **Minimapa** de 0.20.2 a 0.20.15 e de novo desde a 0.20.27 (ver 6).
- **Jogador atrás de algo** (plataforma, rampa, ponte): sem transparência (decisão do dono). Aparece o **contorno preto** do jogador por cima do cenário (ver 2.3).
- **Missões:** ★ Caçar seriemas, ★ Colher ervas e ★★ Derrotar o Capelobo acontecem aqui (ver 8).
- **Desempenho:** o 3D (inclusive o chão) desenha só o topo de cada bloco e os lados onde o vizinho é mais baixo, numa malha por cor; só os blocos altos ganham contorno. O mapa todo monta em menos de 0,1 s.
- **Árvores 3D (versão 0.19.16, decisão do dono; antes eram billboards):** modelo low poly com o **mesmo tamanho** do desenho antigo (~3,2 x 4,4 m): tronco torto com 2 galhos e copa de 5 bolas facetadas verde-oliva, toon de 2 tons e contorno preto (MODELAGEM.md). Cada árvore tem tamanho (0,85x a 1,15x) e giro próprios, sempre os mesmos. Tem sombra redonda no chão e segue o **rolling log**. Todas são uma peça só, com o contorno, os tocos e as sombras: 6 pedidos de desenho no total, quantas árvores houver. No editor de mapa é o ponto **Árvore** (A); o Cerrado original tem 42 (versão 0.20.2). Mapa editado antes das árvores existirem (sem nenhuma) usa as do original.
  - **Escalar (versão 0.19.10, decisão do dono):** o tronco é uma **coluna invisível de 1 x 1 m** (o quadradinho da grade inteiro, um "sólido extra" em `js/terreno.js`). Agarra e sobe igual a uma parede e fica **em pé em cima da copa** (~3,6 m, variando com o tamanho da árvore). Ninguém atravessa a coluna (o chefe contorna pelo caminho).
  - **Destruir (versão 0.19.10, decisão do dono):** **3 acertos do jogador** (golpe leve, pesado, mergulho ou tiro; cada acerto balança a árvore) ou **1 de qualquer ataque do chefe** (garra rápida, garrada, língua e a investida, que passa por cima derrubando) derrubam a árvore. Ela **tomba na direção do golpe** (em 3D, para longe de quem bateu; versão 0.19.16), fica um instante deitada no chão e some, deixando um **toco baixo** (dá para passar por cima). A coluna some na hora: quem estava escalando ou em cima **cai**. A mira travada não pega árvores. **Todas voltam** ao entrar de novo no mapa.
- **Próximos blocos sugeridos** (ainda não feitos): cerca baixa (bloqueia mas dá para atirar por cima), decoração (buriti, cupinzeiro, pedra, vagão), armadilhas (espinhos, poça de veneno) e caixotes quebráveis.

#### 13.1.2 Andares: mapas verticais (etapa 19, decisão do dono: estilo plataforma 3D)
- **Por quê:** a grade do 13.1.1 guarda uma altura só por quadradinho, então não dava para empilhar. Agora cada mapa é uma **pilha de andares**, todos do mesmo tamanho: plataformas em cima de plataformas, pontes, passar por baixo das coisas e subir bem alto.
- **Andar 0** é a grade de sempre (chão, plataformas, rampas, caverna, água). O mapa do Cerrado de antes virou o andar 0 e continua igual.
- **Andares de cima** (**até 3, ou seja, 4 contando o 0**; decisão do dono: era 3, depois ganhou mais um): cada um tem uma **base** (de 1 a 60 m) e só estes blocos:

| Símbolo | Bloco | Como funciona |
|---|---|---|
| `-` | Vazio | ar: deixa ver e passar o que está embaixo |
| `=` | Ponte | laje fina (0,3 m) com o topo na base do andar |
| `1` a `9` | Bloco | flutua: o topo fica 1 a 9 m acima da base |
| `^` `>` `v` `<` | Rampa | sobe a partir da base, como no andar 0, até o bloco da frente |

  Todo bloco de um andar de cima tem o **fundo em base − 0,3 m**: por baixo dele há espaço livre para passar.
- **Colisão em pilha** (`js/terreno.js`): cada quadradinho vira uma pilha de sólidos (o chão do andar 0, o teto da caverna de 2,4 a 3 m e um sólido por andar de cima).
  - Quem anda (jogador, seriemas, Capelobo) **pisa no topo mais alto abaixo dos pés** (até um degrau de 0,45 m acima).
  - Um sólido na **altura do corpo** (de 0,45 m a 1,6 m acima dos pés) bloqueia o passo: não se atravessa o lado de um bloco ou de uma ponte baixa; desliza ao longo dele.
  - Subindo no ar (pulo da parede, ataque pesado), **a cabeça bate** no fundo do que estiver em cima e o corpo começa a cair.
  - O **teto da caverna** agora é sólido: dá para andar em cima dele, e pular dentro da caverna bate a cabeça. O teto **some** enquanto o jogador está embaixo dele.
  - **Água funda e água rasa** só valem no andar 0: numa ponte sobre a água, anda-se normal.
  - **Escalada e pulo da parede** funcionam nos blocos dos andares: a parede é o sólido na altura do corpo, e blocos colados um em cima do outro contam como uma parede só. Só se sobe numa beirada se lá em cima couber o corpo em pé.
  - Golpes, mordidas, itens soltos, pontos de coleta e o encontrão entre jogador e mobs levam a altura em conta: quem está numa ponte não acerta quem está embaixo.
  - O **Capelobo** continua no andar 0 (decisão do dono: a IA dele vai ser refeita depois).
- **Altura:** sem o limite de 9 m. Um andar pode ter base até 60 m, e um bloco vai até 9 m acima da base (até 69 m).
- **Câmera:** já acompanhava a altura do jogador (suavizada).
- **Sombra** (decisão do dono, essencial para pular entre plataformas): a sombra redonda do jogador fica **no chão embaixo dele**, também no ar e caindo de um andar. Quanto mais alto, menor e mais clara.
- **Pontos de jogo** guardam o andar: `[tipo, coluna, linha, andar]` (sem andar = andar 0). Num andar de cima, o ponto fica no topo do bloco daquele andar (ou no que houver embaixo, se ali for vazio). O Capelobo só pode ficar no andar 0.
- **Editor de mapa:** uma barra nova embaixo dos botões de cima:
  - O botão **Mapa: …** troca o mapa editado (**Cerrado** ou **Caatinga**; o Treino vertical saiu na versão 0.20.2).
  - **▼ ▲** trocam de andar; no andar mais alto o ▲ vira **＋** e cria um andar novo 3 m acima do último (até o andar 3). Mapas antigos com mais andares perdem os de cima, e os pontos deles descem para o andar 0.
  - **−1m / +1m** mudam a base do andar escolhido.
  - **⋯ → Apagar este andar** apaga o andar (dá para desfazer); os pontos obrigatórios dele descem para o andar 0.
  - Nos andares de cima a aba Blocos mostra **Vazio, Bloco, Rampa e Ponte**. Os **andares de baixo** aparecem escurecidos por baixo e os **de cima**, como uma sombra clara por cima. Os pontos de outros andares ficam apagadinhos. Pincel e pontos valem para o andar escolhido.
  - **Texto do mapa:** depois do andar 0 (blocos e `pontos:`), cada andar de cima vem como `andar N base B:` com as linhas. Nos pontos, o andar é um 4º número (`erva 14 2 2`).
- **Mapa Treino vertical:** removido na versão 0.20.2 (decisão do dono). Os andares continuam funcionando em qualquer mapa de grade pelo editor.

#### 13.1.3 Relevo natural (versões 0.19.11 e 0.19.12, decisão do dono: inspirado em morros suaves de plataforma 3D e em paredões de rocha de caçada, low poly, cartunesco)
A **grade continua sendo a base** (editor, colisão, andares). Muda só o 3D gerado a partir dela (`js/relevoNatural.js`) e a altura onde se pisa, que segue exatamente o desenho. Vale em **todos os mapas de grade** (Cerrado e Caatinga). Um mapa liga com `relevoNatural: true` (sem ele, os blocos retos antigos de `js/malhaDaGrade.js`).
- **Encostas:** diferença de **até 1 m** entre vizinhos (chão e plataformas) vira **encosta andável** (decisão do dono), não degrau. Cada quadradinho vira 8 triângulos em volta do centro: o centro fica na altura do bloco e o meio dos lados e os cantos ficam na média dos vizinhos. Uma escada de degraus de 1 m vira um morro. Rampas e cavernas ficam como eram. O chefe e as seriemas também sobem as encostas (o caminho deles usa as mesmas alturas).
- **Ilha no mar de novo (versão 1.0.4, pedido do dono: "Transforme a arena em ilha novamente"; decisão do dono: "Ilha na água"):** a arena volta a ser uma **ilha cercada de mar**. A água é **só cenário** (`js/aguaDaIlha.js`): um anel deitado em volta da ilha, 0,7 m abaixo do chão, pintado em faixas de desenho — **espuma branca batendo na beira** (vai e volta), **água rasa turquesa** perto da ilha, **azul fundo** mais longe e **linhas de espuma** saindo devagar da ilha. Escurece de noite junto com o ciclo do dia. O penhasco desce para dentro da água e **a beira continua segurando todo mundo** (ninguém cai nem nada). Não voltaram respingos, nado nem os blocos de água do editor.
- **Sem água desde a versão 1.0.2** (pedido do dono: "Remova a água"; decisão do dono: "penhasco, ilha no céu"; desfeito na 1.0.4, acima): a ilha **flutua no céu**. O símbolo `~` do desenho virou **vazio**: não tem chão desenhado, a beira da ilha vira um **penhasco de rocha** que desce 16 m e some na neblina, e **ninguém cai**: a beira segura o jogador e os mobs como uma parede. `js/agua.js`, os respingos, as pisadas na água e os blocos `.` e `A`–`I` saíram. Os itens de água abaixo ficam como histórico.
- **Água (versão 0.19.12):** a superfície da água fica **12 cm abaixo do chão** e o fundo mais abaixo (rasa: 35 cm; funda: 70 cm). O fundo se junta com o chão em volta: a **margem vira uma rampinha** e a linha onde o chão encontra a água sai **arredondada**, com areia molhada. Na água rasa os pés ficam dentro da água (quem anda nela continua mais devagar); na funda ninguém entra (como antes). A beira da ilha também desce até o mar, que fica no mesmo nível da água. (O visual da água mudou na 0.20.7: ver abaixo.)
- **Água com shader próprio (versão 0.20.7, decisão do dono: estilo de água clara de praia cartunesca, mas low poly PS1; código em `js/agua.js`, com cores e velocidades em constantes no topo):**
  - **Um material só** para toda a água (lagos e o mar em volta), sem imagens de textura: todos os padrões saem de contas no shader (programa da placa de vídeo).
  - **Mapa da água:** ao montar o mapa, o jogo calcula uma tabela (4 pontos por metro, cobrindo a grade e 4 m de mar em volta) com a **distância até a margem** e a **profundidade**. A margem é onde o chão cruza o nível da água, então ilhotas, pedras e pilares no meio da água também contam.
  - **Cor:** turquesa clara perto da margem e azul forte longe dela (3,5 m), com um pouco de peso da profundidade. A Caatinga usa as cores do bioma (açude barrento).
  - **Transparência:** a rasa deixa ver o fundo (opacidade 42%); a funda quase não (93%); o mar aberto é opaco.
  - **Fundo visível:** só no desenho, o chão abaixo da água desce mais (rasa: ~55 cm; funda: ~1,7 m) e volta a ser desenhado, com areia clara no Cerrado. **A colisão não muda**: os pés continuam na altura de antes (decisão do dono), a água turva disfarça a diferença.
  - **Cáusticas:** rede de luz (células tortas com cantos redondos; duas redes de tamanhos diferentes andando e ondulando) que se mexe no fundo da água rasa (some depois de 1,3 m de fundura). Elas "afundam" conforme o ângulo da câmera, para parecer que estão lá embaixo.
  - **Espuma:** faixa branca de ~30 cm com **borda de bolhas** e um risco mais escuro por fora, que encolhe e cresce na margem e em volta de pedras e pilares, e linhas finas que andam em direção à margem (até 2 m dela).
  - **Superfície:** a malha da água é uma grade de 50 cm; os pontos sobem e descem (ondinhas de 3,5 cm) e as cristas ficam um pouco mais claras. **Brilhos de sol**: estrelinhas de 4 pontas que aparecem e somem, cada uma na sua hora, mais na água longe da margem.
  - **Desenhos em SVG (versão 0.20.8, decisão do dono: o estilo PS1 pixelado não combinava com o resto do jogo):** cáusticas, bolhas da espuma e brilhos são **desenhos SVG feitos no código** (como o chão e a rocha, `texturasDoRelevo.js`), com bordas lisas. A cor da água vem em **4 faixas** da margem para o fundo (como o sombreado toon dos modelos), com a borda entre elas lisa. Sem "pixels" grandes, sem pontilhado e com animação contínua.
  - **Anéis:** os anéis das pisadas passaram a ser desenhados **dentro da água** (até 12 ao mesmo tempo, decisão do dono), no lugar dos anéis soltos de antes.
  - **Queda na água rasa:** quem cai nela (pulo, mergulho, inimigo arremessado; jogador, mobs e chefe) faz um **respingo grande** (1,8×) e um **anel maior** (2,2×).
- **Pisadas na água rasa (versão 0.19.13):** a cada passo abre um anel duplo na superfície da água (desde a 0.20.7, desenhado pela própria água) e sobe um **respingo** que sobe, abre e some em ~0,45 s. Desde a 0.20.10 tem **metade da altura** de antes. Desde a 0.20.11 (decisão do dono) é a **coroa pontuda** (3 pontas; as 2 gotas soltas saíram na 0.20.12, decisão do dono) em **SVG**, **sem contorno**, no **mesmo tom turquesa da água rasa** (miolo um pouco mais claro e um brilho no meio), **mais larga** (1,05 m); de noite escurece junto com a água. Vale para o jogador, as seriemas e o Capelobo. Anéis e respingos descem junto com a curvatura do mundo.
- **Paredões:** diferença **maior que 1 m** vira **parede de rocha irregular**: faixas de pedra a cada 1,1 m de altura, pontos tortos (até ~12 cm), uma **beirada saliente** no topo com uma aba para dentro logo abaixo. A colisão e a escalada continuam na linha reta da grade (o desenho sai no máximo uns 20 cm dela).
- **Chão:** sem quadriculado. Manchas de **grama, capim seco, terra e areia** com transição suave (cor nos vértices, por ruído); quanto mais alto, mais seco. Rampas são trilhas de terra batida.
- **Texturas em SVG** (decisão do dono: desenho vetorial, não pixel art), **cartunescas e com poucos detalhes** (versão 0.19.12, para combinar com os outros objetos): formas grandes, 2 ou 3 tons e contorno escuro grosso. Chão (manchas grandes e poucos tufinhos em V), rocha (placas grandes com junta escura e brilho em cima), ferro (4 chapas com rebites grandes), tufo de capim (5 folhas largas) e cipó (galho grosso com folhas grandes). O SVG é montado no código (`js/texturasDoRelevo.js`), vira imagem de 256 px e é tingido pela cor dos vértices. Sem arquivos para baixar.
- **Andares de cima:** blocos no ar viram **rocha flutuante** com o **fundo em pontas** (mais fundas no meio da plataforma; não chegam perto do que está embaixo). Blocos apoiados em outro têm fundo reto. **Pontes** viram **pontes de ferro** (chapas rebitadas) com vigas nas beiradas, travessas e um **cano de cobre** embaixo (steampunk). Sem corrimão: a ponte não tem parede na colisão, e um corrimão que se atravessa ficaria estranho.
- **Decoração automática** (`js/decoracaoDoRelevo.js`), sem colisão e baixa na área de jogo:
  - **pedras** no pé dos paredões de 1,5 m ou mais;
  - **tufos de capim** em manchas no chão plano (não embaixo de laje);
  - **cipós e raízes** pendurados em parte das paredes de 2 m ou mais (menos no penhasco da beira da ilha);
  - **árvores:** só as que o dono põe no editor (13.1.1). As árvores 3D automáticas saíram (versão 0.19.12).
- **Detalhes configuráveis (versão 0.19.12):** no editor de mapa, **⋯ → Detalhes do relevo**. Cada detalhe automático tem uma porcentagem (0% a 200%, de 10 em 10; 100% = o normal), guardada no celular para cada mapa: **capim, pedras, cipós, rocha torta, beirada saliente, pontas embaixo das plataformas, manchas de terra e manchas de areia**. "Tudo em 100%" volta ao normal. Vale ao testar ou entrar na missão (`js/detalhesDoRelevo.js`).
- **Desempenho:** o terreno são 3 malhas (chão, rocha, ferro) mais as 2 da água (lagos e mar, um material só) + contorno da rocha e do ferro; cada tipo de decoração é uma peça instanciada (um pedido de desenho para todas as cópias). Quadradinho plano longe da rocha usa 2 triângulos em vez de 8 (o Cerrado inteiro fica em ~45 mil triângulos na cena toda).

- **Água no alto e cachoeiras (versão 0.20.12, decisão do dono):** os blocos `A` a `I` são água rasa em cima de plataformas. Cada lugar tem o seu **nível de água** (`medirNivelDaAgua` em `js/gradeDoMapa.js`): a água do chão fica no nível de sempre e a do alto, na altura da plataforma dela; a margem e o fundo da água no alto são desenhados como os da água do chão.
  - **Cachoeira** (`js/agua.js`): onde a água no alto encontra um degrau de 1,5 m ou mais para baixo, sai uma **cortina de água** da beira, com uma curvinha para fora (a água dobrando) e descendo reta até a água de baixo. Desenho em SVG como o resto da água: **fios claros descendo** sobre a cor da água, **espuma com bolhas** na beira de cima e no pé. De noite escurece junto com a água. No pé das cachoeiras perto do jogador saem **respingos** de vez em quando.
  - **Não dá para escalar** a parede da cachoeira (decisão do dono); sobe-se pelas rampas do lado.
  - Nos mapas originais, a água no alto só cai em água (o programa que gera o mapa transforma em margem a água que daria num chão seco).

#### 13.1.3.1 Ciclo de dia e noite (versão 0.20.10, decisão do dono) — SAIU na versão 1.0.7 (sempre de dia)
- Só nos **mapas de missão** (o HUB não muda). O ciclo é curto: **3 minutos de dia e 3 de noite**; a missão **começa de manhã**.
- A troca é aos poucos (**~25 s** de entardecer no fim do dia e de amanhecer no fim da noite), com um **tom alaranjado** no meio da troca.
- De noite: luz ambiente azulada e mais fraca, o sol vira uma **lua** azul-clara fraca, a neblina e o fundo ficam azul-escuros e a **água** escurece junto.
- **Céu sem pintura e nuvens voando (versão 0.20.13, decisão do dono):** a skybox pintada saiu dos mapas de missão. O céu é **só um degradê** da cor do horizonte (embaixo) para a cor do alto, e essas duas cores são as que o ciclo já muda (a neblina e o fundo), então o céu acompanha o dia, o entardecer e a noite sozinho (`js/ceu.js`). O HUB continua com o céu pintado do amanhecer.
  - **Nuvens em SVG** (`js/nuvens.js`): fofas, sem contorno, com a barriga mais escura; 7 de cada vez. Nascem pequenas no horizonte, **voam na direção da tela** (crescem e sobem), passam por cima da câmera e renascem lá no fundo. Vêm sempre na direção da tela, para onde quer que a câmera esteja virada. Morros e árvores na frente tapam as nuvens. Cor: branca na Caatinga e cor de fumaça no Cerrado; **laranja no entardecer** e **azul-escura de noite**.
- **O céu mudava com o horário** (só na versão 0.20.11, trocado pelo degradê acima): além do céu do bioma (dia), há um **céu de entardecer** (roxo → rosa → laranja, sol grande e vermelho encostado nas serras, nuvens iluminadas por baixo) e um **céu de noite** (azul-escuro, estrelas, lua crescente com brilho, serras quase pretas). Os três se misturam aos poucos no shader do céu: o entardecer aparece no meio de cada troca (entardecer e amanhecer) e a noite cresce junto com o escuro. A neblina e o fundo acompanham as cores do céu da vez.
- **Só visual**: mobs e chefes não mudam de noite.
- Código: `js/cicloDoDia.js` (valores para ajustar no topo); `mapaDeGrade.js` liga o ciclo às luzes, à neblina e ao fundo (o céu lê os dois), às nuvens e à água.

#### 13.1.4 Mapa da Caatinga (etapa 20, versão 0.20.0, `js/mapaDaCaatinga.js` e `js/gradePadraoDaCaatinga.js`)
- **Ficha do bioma** (`js/biomas.js`): cada bioma tem uma ficha com tudo o que muda de um mapa para o outro. O mapa de grade (`js/mapaDeGrade.js`) é o mesmo para todos e lê a ficha:
  - **céu** (`js/ceu.js`) e cor da neblina; luz ambiente e cor do sol;
  - **cores do relevo** (chão, rocha, água, margem, caverna) e **textura do chão** ('manchas' no Cerrado, **'rachado'** na Caatinga: placas de terra seca com fendas escuras, em SVG);
  - um **multiplicador dos detalhes do relevo** (a Caatinga tem 35% do capim, nenhum cipó e mais manchas de terra e areia), por cima das porcentagens do editor;
  - os **tipos de ponto** que o mapa aceita (o editor de mapa só mostra esses na aba Pontos).
- **Ilha de 128 x 128 m** (versão 0.20.13, decisão do dono: de volta a 128, no estilo da 0.20.12, que tinha 192 x 192; 64 x 64 antes da 0.20.9), gerada por um programa com sorteio fixo (dá para mudar tudo no editor de mapa):
  - **serra de 6 m** a nordeste (rampa pelo oeste) com um **açude no alto**: o riacho desce para o sul e cai numa **cachoeira de 3 m** num **terraço de 3 m** (rampa pelo oeste), onde cai de novo (**3 m**) no riacho do chão, que vai até o mar a sudeste;
  - **chapada de 3 m** a oeste (rampa pelo leste), **5 colinas suaves** e **dois açudes** no chão (o grande com poço fundo no meio);
  - 12 cachorros-do-mato, 8 engrenagens, 8 pimentas, 8 espinhos, 50 mandacarus, 6 moinhos e 10 ruínas;
  - o jogador começa no **sul** (64, 116), olhando para o norte; a Mula fica na clareira do meio.
- **Céu de meio-dia quente**: desde a 0.20.13 é só um degradê (azul desbotado em cima → bege quente no horizonte) com nuvens brancas em SVG (13.1.3.1). Até a 0.20.12 era uma pintura com sol, serras secas e silhuetas de moinhos.
- **Pontos novos** (editor de mapa, aba Pontos):
  - **Cachorro-do-mato** (mob, 1 a 16; 6 no mapa);
  - **Mandacaru** (até 80; 24 no mapa): cacto colunar de 4,2 m com 3 braços que sobem e uma flor rosa no topo. **Funciona como a árvore**: escala, fica em pé em cima e cai com 3 golpes (ou 1 do chefe), na direção do golpe;
  - **Moinho** (até 12; 5 no mapa): torre de ferro enferrujado de 5,2 m com uma **roda de 12 pás de lata que gira** (cada moinho no seu ritmo e virado para um lado) e um leme atrás. **Dá para escalar** a torre e ficar na plataforma do alto. Não quebra;
  - **Ruína** (até 20; 11 no mapa): bloco de parede de pedra de 1 x 1 m, quebrado em cima (1,4 a 2 m). Várias lado a lado formam paredes e casinhas caídas (tem uma ao sul do mapa). Dá para escalar; não quebra;
  - **Engrenagem, Pimenta e Espinho** (pontos de coleta, 10.1).
- **Chefe:** a **Mula-sem-cabeça** (12.3, versão 0.20.1), no descampado do noroeste. Mapa da Caatinga feito no editor antes da Mula existir (sem o ponto dela) ganha o ponto do desenho original sozinho.

#### Os biomas
**Caatinga — "Sertão de Latão"**
Chão rachado, mandacarus com espinhos de metal e açudes secos com bombas d'água paradas. Vilas de pedra com moinhos de vento enferrujados que giram sozinhos e rangem. O calor distorce o horizonte e luzes-fantasma vagam pelas ruínas. Mapa em 13.1.4.
- Chefe: **Mula-sem-cabeça** com carapaça de tatu-bola, labareda no lugar da cabeça e ferraduras em brasa. Rola como tatu e pisoteia. Causa **fogo** (decisão do dono: o fogo é **só dano direto**, do jato e do chão em brasa, **sem efeito de queimadura** que continua depois). Arma: **martelo-ferradura** (decisão do dono: arma de **1 mão, contundente**, mais lenta e mais forte que o facão).

**Pantanal — "Alagado das Dragas"**
Planície alagada com palafitas de cobre e passarelas quebradas. Dragas a vapor gigantes estão encalhadas na lama e tuiuiús fizeram ninho em guindastes. A água esconde partes do caminho.
- Chefe: **Minhocão** com cabeça e couro de jacaré. Mergulha na lama e emerge embaixo do jogador, e a mandíbula fica presa no chão depois do bote. Arma: **mandíbula**.

**Pampa — "Campos do Minuano"**
Campo aberto sem fim de capim cinza, varrido por um vento gelado que nunca para. Estâncias abandonadas e charqueadas industriais em ruínas, com cata-ventos gigantes, cercas de arame retorcido e lampiões a gás que acendem sozinhos na neblina. Ossadas de gado gigantes formam arcos pelo caminho.
- Chefe: **Boitatá**, serpente colossal de fogo azul com chifres de boi crioulo e olhos que brilham como faróis. Faz rastros de fogo no capim e enrola o corpo em volta da arena. Causa **fogo**. Arma: **chicote flamejante**.

**Mata Atlântica — "Serra da Névoa"**
Encostas íngremes cobertas de neblina permanente. Uma cidade industrial pendurada na serra, com bondinhos e funiculares despencados, igrejas com órgãos a vapor que tocam sozinhos e turbinas engolidas por cachoeiras. Bromélias soltam um brilho místico no escuro.
- Chefe: **Curupira-onça**, com corpo de onça-pintada, crina de fogo e pés virados para trás. As pegadas enganam o jogador sobre de onde ele vem. Arma: **lâminas de presa**.

**Mata Amazônica — "Seringal de Ferro"**
Floresta colossal engolindo uma cidade-fábrica da era da borracha. Teatros e mansões viraram ruínas cobertas de raízes. Dirigíveis caídos estão presos nas copas, e há rios escuros com rodas d'água gigantes.
- Chefe: **Mapinguari** com corpo de preguiça-gigante, um olho só e a boca na barriga. Lento, devastador e invoca mobs. Arma: **punho de garra pesada**.

## 14. Perguntas em aberto
- O que os NPCs falam: por enquanto, frases fixas sorteadas (ver 7). Mais tarde: mudar conforme o progresso?
- Nomes próprios e arte final dos NPCs do HUB (hoje são só o ofício: Ferreiro, Cozinheiro...).
- Mapas e biomas novos depois da saída do Cerrado e da Caatinga (versão 0.20.65).

## 15. Save (dados mínimos)
- **Save versão 23** (versão 1.0.35): sai o `recorde`, entram as **`perolas`** (ver 9.0.33).
- **Save versão 22** (versão 1.0.7): ganha o **`recorde`** (a maior pontuação, 0 nos saves antigos; ver 8.4).
- **Save versão 21** (versão 1.0.3, decisão do dono: "Um save só"): os 3 tanques viram **um save só** (`{ versao: 21, personagem }`); fica o primeiro tanque que tinha personagem (o tanque 1, se tiver). Sem save, o jogo cria um sozinho ao abrir. Guarda: nome ("Filho"), tempo jogado, missões completas (a fase do Capelobo), tutoriais e a arma escondida.
- **Save versão 20** (versão 1.0.2): apaga a `aparencia` (não há mais personalização). Hoje o save guarda: nome ("Filho"), tempo jogado, missões completas, tutoriais e a arma escondida.
- **Save versão 19** (versão 1.0.1): apaga do save `inventario`, `efeitosDaProximaMissao` e `npcsLiberados` (e os nomes antigos `itens` e `mochila`). Hoje o save guarda: nome, aparência, tempo jogado, missões completas, tutoriais e a arma (o Espadão, usado por dentro no combo da seriema).
- Nome do personagem e aparência
- Tempo jogado
- Missões completas (`missoesCompletas`: lista com o id de cada missão completada; a dificuldade liberada é calculada a partir dela). Save versão 4.
- Mapas liberados (vêm das dificuldades liberadas)
- Inventário de partes de chefes e itens de coleta
- Espeto comido para a próxima missão (`efeitosDaProximaMissao`: os ids dos até 3 ingredientes). Save versão 10: as comidas antigas guardadas viraram o ingrediente principal delas (Carne assada e Ensopado → carne, Espetinho → fungo, Suco → erva).
- NPCs liberados (`npcsLiberados`, ver 3.2). Save versão 8.
- Armas forjadas (raridade e nível de melhoria de cada uma) e a **arma escolhida** (`armaEquipada`; até a 0.20.42 era uma por mão). Save versão 16 (a 16 trocou as mãos pela arma escolhida; a versão 11 trouxe a durabilidade e a 14 tirou); na versão 10 a Costureira e o Armário de braços saíram da lista de NPCs liberados.
- Tutoriais (`tutoriais`: `{ vistos: [ids], pular }`, ver 5.4). Save versão 13: os saves antigos ficaram com `pular: true` (só os novos têm tutorial).
- **Save versão 18** (versão 0.20.65): o inventário fica só com a carne crua e o espeto comido perde os outros ingredientes (ver 10).

## 16. Sons (versão 1.0.6, pedido do dono)
- **Versão 1.0.9:** **choque** da água-viva (a dela e a capturada): zumbido elétrico tremido com estalos de chiado por cima.
- **Versão 1.0.8 (pedido do dono: "efeito sonoro diferente quando o personagem toma dano e morre" e "musiquinha de praia estilo pagode em loop que não enjoa"):**
  - **Dano:** um "tum" abafado e um gritinho agudo de macaco escorregando para baixo ("iii!"), a cada golpe que o macaquinho leva (menos o último).
  - **Splash** (versão 1.0.14, pedido do dono: "mobs e personagem fazem um splash com som de splash quando caem na água"): o espirro d'água (que já aparecia) agora tem som: um "tchibum" de chiado descendo do agudo, um "plof" grave e umas gotinhas subindo. Toca quando um mob cai no mar (jogado pelo macaquinho ou arremessado tonto) e, mais forte, quando o macaquinho cai no mar ao perder. Mob pulando do mar para a ilha não toca. Código: `tocarSplash` (`js/sons.js`).
  - **Totem** (versão 1.0.16, 9.0.15): **"toc" grave de madeira** (triângulo caindo de ~165 para 60 Hz e um chiado abafado) quando as cabeças caem do céu, terminam de se empilhar e tombam; **brilho mágico** (arpejo de 5 notas subindo, dó-mi-sol-dó-mi) quando começam a flutuar com a aura roxa. Código: `tocarBaqueDeMadeira`, `tocarMagiaDoTotem`.
  - **Passarinhos** (versão 1.0.15, 9.0.14): imobilizado, piados agudos em dupla que sobem rápido com um tremidinho, de tempos em tempos. Código: `atualizarPassarinhos`.
  - **Explosão** (versão 1.0.14, 9.0.13): "bum" grave caindo e um estrondo de chiado abafado. Código: `tocarExplosao`.
  - **Desmaio:** apito de desenho animado caindo, um "plof" no chão e o trombone triste "uá uá uá uááá". A música some na hora e volta na tela de início.
  - **Casco:** "tonc" de madeira oca quando um golpe bate na frente da tartaruga (saiu com ela na versão 1.0.9).
  - **Música** (`js/musica.js`): pagodinho de praia a **100 batidas por minuto**, feito na hora (sem arquivo): **cavaquinho** raspando acordes no ritmo do teleco-teco, **baixo** de violão de 7 (com nota de passagem antes de cada troca), **pandeiro**, **surdo** (abafado no 1º tempo e aberto no 2º), **tantã**, **tamborim** só na parte B e um **assobio** com a melodia em algumas voltas da parte A. Para não enjoar: partes A, A' e B com acordes diferentes; a cada volta são sorteados a ordem das partes, a batida do cavaquinho, se o assobio entra (nunca duas vezes seguidas) e às vezes um **breque**; no fim de cada parte o tantã faz uma virada. Toca na tela de início e na partida, **mais baixa que os efeitos**, e também nas lutas de chefe (desde a versão 1.1.14).
- Pedido do dono: "Faça efeitos sonoros de tapa quando o personagem bate / efeitos sonoros de macaco periódico / efeitos sonoros das estrelas aparecendo e sumindo; sempre que uma estrela nova aparece em seguida, faça o mesmo som com uma nota maior". Decisão: macaco "o tempo todo".
- **Nenhum arquivo de som:** tudo é feito na hora pelo navegador (Web Audio API), então fica leve e funciona offline. O navegador só deixa tocar som **depois do primeiro toque** na tela (o toque de começar já liga). **Versão 1.0.13** (pedido do dono: "a música não está tocando na tela inicial quando entra"; decisão: "1º toque já começa"): no celular o Chrome só libera o som quando o dedo **sobe**, e o jogo só escutava o dedo **encostando**, então a música só começava no 2º toque, já na partida. Agora o som liga no 1º toque (escuta também o dedo subindo), e o áudio é criado ao abrir o jogo: onde o celular deixa tocar sem toque (app instalado), a música já sai na tela de início. Com o app em segundo plano, o som pausa.
- **Tapa:** estalo agudo com um "tum" grave curtinho, sempre que o personagem acerta alguém (tapa que captura, ataque do bicho, tatu jogado). O tom varia um pouco a cada vez.
- **Macaco:** "uh uh ah ah!" (às vezes "uh ah ah!") com o tom sorteado, **a cada 10 a 20 s** (sorteado) na fase e na tela de início; **dançando, a cada 4 a 8 s**. O primeiro vem uns 3 a 6 s depois de abrir.
- **Estrelas:** "plim" de sininho; a 1ª estrela toca um lá, e cada uma seguida sobe no arpejo maior (dó-mi-sol, até 9 notas no chefe). A estrela que some toca um "piu" escorregando para baixo, mais baixinho.
- Código: `js/sons.js` (`tocarTapa`, `tocarMacaco`, `atualizarMacaco`, `tocarEstrelaAparecendo`, `tocarEstrelaSumindo`).
