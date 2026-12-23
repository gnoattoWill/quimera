# Quimera — Guia de Modelagem 3D

> Estilo alvo: modelos de personagens e monstros do **Final Fantasy 7 (PS1)** e de RPGs da era PS1/PS2.
> Use só o **estilo**; nunca copie personagens ou monstros. (A pasta `referencias/` com imagens saiu na versão 1.0.2.)

## 1. Regra principal: nada de primitivas prontas
- **Não** monte personagens e monstros com `BoxGeometry`, `SphereGeometry`, `CylinderGeometry` ou `CapsuleGeometry`. Isso gera o visual de "bonecos de blocos" que o dono não quer.
- Construa cada parte com **`BufferGeometry` própria**, com vértices posicionados à mão, gerando formas **facetadas, afinadas e assimétricas**: peito em trapézio, ombros angulosos, botas com bico, antebraços que alargam no punho.
- Use `flatShading: true`, para cada face ter uma cor e as quinas ficarem visíveis, como no PS1.

## 2. Polígonos-folha (finos, sem espessura)
Partes finas são **planos ou triângulos sem volume**, com `side: THREE.DoubleSide`:
- mechas de cabelo, franja e costeletas
- orelhas
- crinas, rabos peludos e tufos
- espinhos, garras e dentes
- membranas de asa, capas, golas e faixas

## 3. Cabelo
O cabelo **não é uma tampa em cima da cabeça**. Ele precisa:
- **cobrir a cabeça inteira**: topo, laterais e parte de trás, descendo até a **nuca**;
- ter **costeletas** ("pezinho") descendo na frente das orelhas;
- ter **franja** caindo sobre a testa;
- ser feito de **várias mechas-folha em camadas**, cada uma um triângulo ou quad alongado que sai do couro cabeludo e aponta para fora e para baixo, sobrepostas como escamas;
- ter **volume na silhueta**: visto de lado e de trás, o cabelo deve ser maior que o crânio.
- Crie uma função reutilizável, por exemplo `criarMecha(base, direcao, comprimento, largura, curva)`, e monte os penteados combinando mechas.

## 4. Proporções dos personagens
- **O personagem do jogador é um macaquinho fofo, de uma pele só** (versão 1.0.74, modelo enviado pelo dono; GDD 9.0.74): **864 triângulos** e mais 864 do contorno, em 2 pedidos de desenho (até a 1.0.73, ~5400 em muitas peças).
  - **Forma** (`js/corpoDoMacaquinho.js`): só números gravados; não se edita à mão. A pele (`SkinnedMesh`) dobra nas juntas de `js/personagem.js`. **As juntas não podem mudar de lugar**: se uma mudar, a forma precisa ser gravada de novo.
  - **Visual:** cabeça com quase metade da altura, máscara clara em **coração**, focinho pequeno saltado, orelhas grandes (a esquerda dele tem uma **mordida**), topete de 3 pontas, barriga clara, mãos em bolinha, pés claros e rabo enrolado. Pelo marrom (`0xb0622c`) e cara pêssego (`0xffd9a8`).
  - **Pintura** (`js/peleDoMacaquinho.js`): rosto, máscara, nariz, miolo das orelhas, barriga e pés são pintados na pele pela placa de vídeo, sem gastar triângulos. Sombra toon de 2 tons, lisa, e contorno preto de 1,5 cm, que não cresce na beira do focinho nem no pulso.
  - **Mãos** (`js/maosDoMacaquinho.js`): forma, tamanho e polegar em `MAO_DO_MACAQUINHO`, no alto do arquivo. A escolhida é a `bolinha`.
- **Expressões do macaquinho** (`js/rostoDoMacaco.js`): normal, boca aberta, olhos fechados, feliz, bravo, dor e tonto. São desenhos animados numa textura (a "folha"), e trocar é só apontar para outro quadro. Ele pisca a cada 3,4 s e, parado, às vezes olha para um lado; bravo, dor e tonto tremem; no tonto, o redemoinho dos olhos gira. Quadros e ritmo em `ANIMACOES`.
- **Roupas de bicho:** seguem a cabeça de `js/medidasDaCabeca.js`. O topete some embaixo delas. (As roupas de enfeite saíram na versão 1.0.75.)
- **Ouro é metal** (versão 1.0.75): bichos raros, a roupa deles, a estátua e qualquer peça pintada com `OURO` (`js/dourado.js`) ganham o reflexo de metal. Rosto, olhos e bochechas ficam de fora.
- **A macaquinha** (versão 1.0.26; `js/macaquinha.js`): a mesma pele do macaquinho em escala 0,94, pelo mais avermelhado (`0xc8704a`), cara rosada (`0xffd0c0`), **cílios** e um **laço rosa** tombado no alto da cabeça, **sem a mordida na orelha**. Opções `corDoPelo`, `corDaCara` e `comLaco` de `montarPersonagem`.
- Cabeça grande: cerca de 1/4 a 1/3 da altura.
- Ombros largos e quadrados, cintura fina.
- **Antebraços e mãos grandes**, que seguram as armas (facões, um em cada mão). O corpo não tem linha de costura.
- Pés e botas grandes, com bico.
- Rosto simples: olhos, sobrancelhas e boca pintados como faces coloridas ou em textura pequena.

## 5. Monstros e chefes
- **Dobro de polígonos nos personagens** (versão 1.0.9, pedido do dono; desde a 1.0.44 o macaquinho não usa, porque já nasce redondo): os mobs são montados dentro de `montarComMaisLados` (`js/geometriaFacetada.js`): todo anel redondo e todo tubo ganha **o dobro de lados** (de 4 para 8, de 7 para 14...) e as formas próprias (estrela, asa, sola) ganham um ponto no meio de cada lado (`anelPorPontos`). Continua facetado, só mais redondo. O cenário não muda. Triângulos (sem contorno): mobs ~310 a ~1300.
- **Cara de mau dos mobs** (versão 1.0.11, pedido do dono): `adicionarCaraDeMau` (`js/caraDeMau.js`) cola uma sobrancelha preta inclinada (folha de 4 pontos, sem contorno) em cima de cada olho, descendo para o meio da cara. Recebe o centro do olho, o raio e o "papel" (olho de frente, de lado ou virado para cima).
- **Sem costelas nem ossos à mostra** em nenhum bicho ou chefe (versão 1.0.62, pedido do dono).
- **Peixe** (`js/peixeDesenho.js`, arquivo do dono, no mapa desde a versão 1.0.69; a pose fica em `js/peixe.js`). O peixe grotesco de antes (1.0.61) foi apagado na 1.0.70, com o kit `detalhesGrotescos.js`, que só ele ainda usava.
  - Peixe de desenho animado: costas azuis, barriga creme, listra e nadadeiras douradas, olho grande com brilhos pintados. Pele, nadadeiras e olhos pintados por conta (sem imagem baixada), em peças que dobram nas juntas corpo, cabeca, mandibula e cauda (`SkinnedMesh`: uma malha só, puxada pelas juntas), então `posarPeixe` e `GIRO_COMO_ARMA` continuam em `peixe.js`. Forma, pinturas e materiais são um só para todos os peixes. Custo de 10 peixes: 33.060 triângulos e 230 desenhos (o antigo) → 4.360 e 40 (com o contorno).
  - **Contorno do peixe (versão 1.0.70, pedido do dono): igual ao do macaquinho**, mesma cor e mesma grossura (`COR_DO_CONTORNO` e `CONTORNO_DO_CORPO`, de `personagem.js`). No corpo, um casco preto inflado que dobra nas mesmas juntas (`criarCascoDoContorno`); nas nadadeiras, que são folhas finas, a beira é pintada de preto na própria pintura. Embaixo das nadadeiras do meio o casco não infla, senão ele pisca através delas. A silhueta do catálogo não tem contorno.
  - **Bicho com pele pintada, o que não esquecer:** (1) `SEM_LUZ_PROPRIA` no material, senão ele fica aceso no Abismo; (2) `map.userData.pinturaDoDesgaste`, a mesma pintura em cinza claro, senão ele não fica vermelho na mão (`desgasteDoBicho.js`: azul vezes vermelho dá preto); (3) pintar no carregamento (`prepararPeixeDesenho`, em `mapaDaArena.js`); (4) fechar o fundo da boca.
- **Cavalo-marinho** (versão 1.0.20; `js/cavaloMarinho.js`): em pé, laranja; corpo em anéis de 8 lados com a **barriga estufada para a frente** e 4 gomos-folha amarelos; cabeça em ovo inclinada com **focinho em tubo** que abre numa boca redonda (de onde saem as bolhas); **coroa** e **nadadeira das costas** em folhas coral; olhos brancos de lado com cara de mau; **rabo em tubo enrolado em espiral** (8 nós, afinando até uma ponta redonda), que é onde ele se apoia. Juntas `corpo` (quica e incha no aviso), `cabeca` (vai para trás no aviso e para a frente no sopro), `barbatana` (bate rápido) e `rabo`. ~680 triângulos. As **bolhas** (`js/bolhas.js`) são icosaedros transparentes azul-claros (toon, sem contorno) com um pontinho branco de brilho, um estoque de 16 reaproveitado.
- **Bichos do mar** (versão 1.0.9): **estrela-do-mar** (`js/estrelaDoMar.js`: estrela gordinha de 5 braços em anéis com forma de estrela, olhos e boquinha virados para cima, bolinhas-folha nos braços; para atacar levanta e gira como disco), **água-viva** (`js/aguaViva.js`: sino em anéis de 8 lados que pulsa, 6 tentáculos em tubos ondulando, olhos na frente, 6 raios amarelos em zigue-zague que só aparecem no choque), **ouriço-do-mar** (saiu na versão 1.0.10) e **arraia** (`js/arraia.js`: corpo chato, duas asas-placa que ondulam, olhos em cima, pintas-folha claras, rabo comprido em tubo com ferrão-cone). A tartaruga (`js/tartaruga.js`) saiu.
- **Bichos da praia** (versão 1.0.8): **caranguejo** (`js/caranguejo.js`: carapaça larga de anéis de 8 lados, olhos brancos em talos, pinças com o dedo de baixo numa junta que abre e fecha, 6 patas em tubos dobrados; correndo, o corpo todo gira de lado), **tartaruga** (`js/tartaruga.js`: casco em domo com borda cor de areia e placas-folha mais claras, cabeça, patas e rabo que entram no casco), **baiacu** (`js/baiacu.js`, saiu na versão 1.0.16: corpo redondo de anéis de 7 lados, olhos e manchas em folhas, 21 espinhos-cone que só aparecem inchado) e **polvo** (`js/polvo.js`: cabeça em bulbo inclinada para trás, 6 tentáculos em tubos curvados numa roda que gira). 300 a 650 triângulos cada. **Cores vivas que combinam com a ilha** (decisão do dono): coral, verde-mar, amarelo e rosa, que se destacam da grama verde e da areia clara; o sapo virou azul e os outros clarearam.
- **Tamarutaca** (versão 1.0.28, chefe da ilha Tropical; `js/tamarutaca.js`; regras do chefe no ROGUELITE 4 e 9): tamarutaca boxeadora corcunda, **verde-escuro sujo**, com cor forte só nos **olhos amarelos** (pupila vermelha em fenda, pálpebras meio fechadas) e na **boca vermelha torta** com dentes-folha demais em cima e embaixo; sobrancelhas pesadas em tubos e uma antena quebrada. Abdômen em gomos de anéis, 6 patinhas, cauda com leque; tronco curvado com placa no peito, **cicatrizes** em folhas claras e manchas. Nas costas, um **arpão** cravado (com farpas) e uma **rede velha** com cordas e uma **boia laranja**. Braços com antebraço de esporão e **luvas de boxe** grandes (a da direita 15% maior, assimétrica) com punho e 3 nós. Juntas `corpo`, `tronco`, `cabeca`, `ombros`, `cotovelos`, `encaixesDasLuvas`, `patas` e `cauda`; poses para cada aviso e ataque no visualizador (`?visualizar=tamarutaca`). ~2830 triângulos (+2730 do contorno).
- **Moreia** (versão 1.0.33, chefe da ilha Vulcânica; `js/moreia.js`): enguia marrom suja com manchas escuras, barriga clara e barbatana verde-escura recortada nas costas; cor forte só nos **olhos amarelo-esverdeados** e na **boca vermelha**. Cabeça comprida por anéis deitados, cortados na linha da boca, com 18 dentes-folha tortos, sobrancelhas e narinas em tubos, **cicatrizes** em folhas claras e um **anzol** com linha no lábio. O corpo é **um tubo só, mole** (`js/corpoDeEnguia.js`: 26 anéis de 10 lados recalculados a cada quadro ao longo de uma curva, com o contorno e a barbatana juntos), reaproveitado no rabo da rabada. Juntas `cabeca` e `mandibula`. ~1480 triângulos. Visualizador: `?visualizar=moreia`.
- **Chefes mais grotescos** (versão 1.0.46, pedido do dono): nojentos e deformados, **sem sangue em excesso e nunca sobrenaturais**. O kit é `js/detalhesGrotescos.js`: gengiva, carne à mostra, verrugas, cracas, baba, presas, pelancas e remendos, colados na pele pelos medidores de anéis (o arquivo saiu na versão 1.0.70; os chefes de hoje usam `chefesIlustrados/grotesco.js`). Detalhes ficam **fora** do dobro de lados (`montarSemMaisLados`). A baba prende no lábio de cima (na mandíbula, ela deitaria com a boca aberta).
  - **Tamarutaca:** casca rachada com carne, luva inchada, cracas, patinhas da boca que se mexem, um olho maior. **Moreia:** segunda mandíbula que sai da garganta com a boca aberta, um olho cego leitoso, papo e pelancas, costelas (anéis de grossura alternada). **Peixe-leão:** bochechas rasgadas com dentes, bolsas de veneno, espinhos quebrados. **Foca-leopardo:** focinho rasgado, ferida velha com ossos, boca que abre mais. **Kraken:** 12 olhinhos a mais, bico que estala, ventosas com dentes (`js/ventosas.js`, um desenho só para todas).
- **Tamboril** (versão 1.0.47; `js/tamboril.js`): cabeça e corpo num bloco só de anéis, roxo-escuro, mandíbula com presas para cima, luz verde num talo de 3 juntas, nadadeiras como mãos. Grotesco pelo peixe meio engolido, os parasitas e as veias. ~3900 triângulos (+3600 do contorno). Visualizador: `?visualizar=tamboril`.
- **Crocodilo-marinho** (versão 1.0.48; `js/crocodilo.js`): tronco e focinho em anéis deitados, escamas em pirâmide em 4 fileiras, rabo de 3 juntas com crista, 4 patas com garras; cor forte só nos olhos amarelos e na boca. Grotesco pelos rasgos de hélice, pelo focinho sem pele com raízes de dente e pelas cracas. ~6300 triângulos (+5300 do contorno). Visualizador: `?visualizar=crocodilo`.
- **Coisas que brilham no Abismo**: qualquer material com cor emissiva não escurece (`js/escuridao.js`); use `brilho` nos tubos e presas do kit. O resto apaga sozinho.
- **Decoração de casa** (versão 1.0.46; `js/modelosDaDecoracao.js`): 13 enfeites com o kit fofo, cada um com as peças juntadas por cor (4 a 14 pedidos de desenho) e montado só quando aparece. Folha vista dos dois lados: uma com contorno e outra igual logo atrás, sem contorno. Só o fogo e a água se mexem.
- **Frutas** (versão 1.0.28; `js/frutas.js`): **coco** (bola marrom achatada de 7 lados com 3 olhinhos escuros e fiapos claros), **pimenta** (tubo vermelho curvado afinando até a ponta, cabinho e 2 folhinhas verdes) e **maracujá** (oval amarelo com pintinhas claras e cabinho). Flutuam girando em cima de um disco de brilho (somado à cor de trás).
- Silhuetas exageradas: bocas enormes com **fileiras de dentes-folha**, olhos grandes ou um olho só, corpos curvados e corcundas.
- **Chifres:** tubos facetados com 4 a 6 lados que afinam até a ponta e fazem curva.
- **Espinhos e garras:** triângulos finos e pontudos saindo do corpo.
- Corpos com formas irregulares (barriga redonda facetada, costas encurvadas), nunca esferas perfeitas.
- **Peixe de bolhas** (versão 1.0.4; **saiu na versão 1.0.5**, ficou como registro): corpo de anéis de 8 lados, alto e achatado dos lados (o ponto mais largo no meio da altura, onde o olho e as manchas encostam); nadadeiras, rabo em forquilha, olho e guelras em polígonos-folha; juntas `corpo`, `rabo`, `boca`, `papo`, `nadadeiraDireita/Esquerda`. ~317 triângulos.

- **Ilhas tropicais** (versão 1.0.7, `js/ilhas.js`): areia e praia giradas de um perfil (como num torno), grama em anéis com a borda ondulada e manchas de cor por vértice; **pedras** de 7 lados com o topo achatado; **coqueiro** com tronco de anéis de 6 lados entortando para o lado (gomos alternando a grossura), **7 folhas-polígono** compridas que caem na ponta e 3 cocos de 6 lados. Todas as peças com contorno preto e toon de 2 tons; as 2 ilhas usam as mesmas geometrias e materiais. A passagem de areia é uma faixa com a praia dos lados, dividida a cada 1,5 m para a curvatura do mundo dobrar.

- **Ilha vulcânica** (versão 1.0.21; `js/ilhas.js`, `js/vulcao.js`): o mesmo "bolo" da ilha tropical com cores escuras (`BIOMA_VULCANICO.paleta`). **Rachaduras de lava** são fitas deitadas no chão (trechos de 0,6 m, afinando até a ponta; sorteio com semente, sempre iguais), em 2 camadas: borda larga vermelho-alaranjada e meio amarelo, as duas com brilho (emissive). **Colunas de basalto:** 3 prismas de 6 lados (raio 0,27 m; 2,6, 2,0 e 1,4 m) com o topo cortado meio torto, preto, contorno grosso. **Vulcão do fundo:** cone de 9 lados em 5 anéis (base torta, boca larga e cratera afundada), escala 11, sem a curvatura do mundo (é posto direto no horizonte), com um disco e dois filetes de lava com brilho e 8 bolas de fumaça (icosaedros cinza transparentes, sem contorno) reaproveitadas.

- **Bananeira** (versão 1.0.24; `js/bananeira.js`): tronco fino de 6 lados levemente torto (2,2 m), **folhas largas** em folha-polígono caídas para fora, **cacho de 3 bananas** amarelas curvas (gomos de poucos lados) pendurado embaixo da copa; cada banana some ao ser comida. Contorno preto e toon de 2 tons.
- **Ilhota** (versão 1.0.25; `js/ilhota.js`): a mesma areia em torno e tapete de grama da ilha, em miniatura (topo de 4,5 m de raio, grama de 3,2 m), com 2 bananeiras; sempre tropical.
- **Peixe-leão** (versão 1.0.36; `js/peixeLeao.js`): corpo e cabeça numa peça só por anéis deitados, com **cintas** cor de areia por cima (as listras); 9 **espinhos** nas costas, cada um com a junta dele (abrem como cauda de pavão), ponta roxa; nadadeiras em **5 raios** com a membrana recortada, que servem de patas; queixo para fora com os dentes de baixo por fora do lábio. Arpão quebrado no lombo e trapo de rede no rabo. ~2.500 triângulos no jogo.
- **Foca-leopardo** (versão 1.0.37; `js/focaLeopardo.js`): corpo, rabo, pescoço e cabeça por anéis deitados, com a barriga clara numa segunda peça mais estreita; pintas e cicatrizes em folhas coladas no couro; mandíbula separada com dentes tortos; nadadeiras em folha com um osso em tubo. Juntas `pescoco`, `mandibula`, `rabo` e 2 nadadeiras.
- **Moradores do hub** (versão 1.0.41; `js/modelosDosMoradores.js`): fofos e redondos, em **ovos facetados** de 10 lados (detalhes com 5 a 8 lados e 3 fatias), olhos pretos ovais com dois brilhos e bochechas rosadas. **Não** usam o dobro de lados (`montarSemMaisLados`). Tartaruga de óculos e sobrancelhas brancas; Pelicano com boné e bolsa de carteiro; Eremita com concha em caracol; Lontra com uma conchinha; Papagaio com chapéu e tapa-olho, num poleiro. Juntas `corpo`, `cabeca` e `asas` (asas, braços ou pinças). 1330 a 2020 triângulos. Visualizador: `?visualizar=tartaruga` (ou `pelicano`, `eremita`, `lontra`, `papagaio`). **Gaiola** (`js/gaiola.js`): base e cúpula de madeira por anéis, 9 barras de ferro em tubos que voam quando ela quebra.
- **Kraken** (versão 1.0.40; `js/kraken.js`): cabeça de lula por anéis deitados para trás, boca redonda num funil à parte com dentes em volta (fecha achatando a junta `boca`), olhos semicerrados pela sobrancelha em tubo, manchas e cicatrizes em folhas coladas na pele, arpões velhos espetados e 4 tentáculos de enfeite. Cerca de 1950 triângulos. Os 4 tentáculos da luta (`js/tentaculosDoKraken.js`) usam o tubo mole de `corpoDeEnguia.js`.
- **Peças das cenas de chegada** (versão 1.0.43; `js/cenasDeChegada.js`): o tentáculo usa `corpoDeEnguia.js` com `semTorcer` (enrola sem amassar) e a ponta fina, para não esconder quem ele pega; a onda é um perfil esticado com a espuma em tubos; toalha quadriculada em folhas, cesta por anéis. A garrafa da praia fica em `js/correio.js`.
- **Navio** (versão 1.0.40; `js/navio.js`): convés de tábuas numa geometria só por pedaço (miolo e 3 que caem), toco de mastro, barris, caixote, leme, amurada e 4 navios afundados ao longe.
- **Livro do catálogo** (versão 1.0.40; `js/livroDoCatalogo.js`): toco de 8 lados com o miolo claro; livro aberto com capa e páginas em blocos inclinados e desenhos em folhas.
- **Ilha de gelo** (versão 1.0.37; `js/ilhas.js`): blocos de 6 lados com uma capa de neve, colunas de gelo (as da vulcânica com outra cor), lago em manchas com riscos claros; a neve (`js/neve.js`) é um desenho só de pontos.
- **Corais** (versão 1.0.36; `js/corais.js`): chifre (galhos em tubo de ponta redonda), cérebro (domo com sulcos), leque (duas folhas cruzadas com nervuras) e tubos. Rosa, laranja, amarelo e turquesa; **nunca roxo**, que é a cor do veneno.
- **Projéteis** (versão 1.0.36; `js/projeteis.js`): formas simples de 5 a 8 lados, cor viva e única por tipo, contorno mais grosso que o normal e mancha no chão, para ler num relance no celular.
- **Ostra** (versão 1.0.35; `js/ostra.js`): duas **conchas em leque** de 14 pontas com a beira ondulada (cinza-arroxeadas), presas por uma dobradiça atrás, **nácar cor-de-rosa** por dentro e **pérolas** de 8 lados com um brilho leve. A mesma peça serve na ilha e em casa.
- **Hub** (versão 1.0.23; `js/hub.js`): **cabana** com parede de bambu (tambor de 8 lados, 1,3 m de raio, 1,35 m), **telhado de palha** em cone de 8 lados saindo para fora da parede e **porta** em folha escura arredondada em cima; **placa** de madeira (poste de 6 lados e tábua) com uma **seta clara** em folha apontando para a passagem. Contorno preto e toon de 2 tons.

## 6. Cor, traço e textura: anime de traço grosso
> Estilo de desenho animado ocidental-anime: **traços pretos grossos e dinâmicos**, cores chapadas e fortes, expressões exageradas. Só o estilo; nunca copie personagens.

**Problema a evitar:** traços finos somem ou viram um risco fraco quando o jogo renderiza em baixa resolução. Todo traço precisa ter **pelo menos 2–3 pixels na resolução de renderização**.

**Contorno da silhueta (o traço principal)**
- Use a técnica de **casco invertido (inverted hull)**: uma cópia da malha, empurrada para fora pelas normais, com material preto e `side: THREE.BackSide`. Isso desenha um contorno grosso em volta de cada peça.
- **Espessura variável**, para o traço ficar dinâmico: mais grosso na silhueta externa, na cabeça, no cabelo, nas mãos e nas botas; mais fino em detalhes pequenos.
- As pontas de mechas, espinhos e garras terminam **afinando em ponta**, como pincelada.
- Polígonos-folha (cabelo, orelhas, capas) também recebem contorno nas bordas.

**Linhas internas**
- Linhas dentro do corpo (dobras de roupa, divisão de mechas, contorno de olhos e boca) são **pintadas na textura com traço grosso**, nunca com linhas de 1 px.

**Cores e sombra**
- Cores **chapadas e saturadas**, sem textura de ruído.
- Sombra em **no máximo 2 tons** (cor + um tom de sombra), com `MeshToonMaterial` e um `gradientMap` de 2 ou 3 passos com `NearestFilter`.
- **Degradês só em áreas grandes e escolhidas**, como cabelo que muda de cor da raiz à ponta (amarelo → rosa, azul → lilás), feitos por vertex colors.

**Rosto e expressões**
- O rosto é uma **textura pintada** com traço grosso: olhos grandes com contorno preto forte, pupilas pequenas, boca grande.
- **Cílios em forma de costura** (traços grossos e espaçados) são a marca do Quimera.
- **Expressões trocáveis**: várias texturas de rosto trocadas na hora: normal, boca enorme aberta (rindo/gritando), olhos esbugalhados (susto), raiva com **dentes em zigue-zague** e sobrancelhas em V.
- As texturas do rosto podem ser maiores que o resto (128–256 px), para o traço ficar legível, mas sempre com `NearestFilter`.

**Texturas do corpo**
- Pequenas (64–128 px), pintadas com cores chapadas e traços grossos. Nada de traço fino, hachura ou ruído.

## 6.1 Chefes no estilo "Ilustrado" (desde a versão 1.0.67, pedido do dono)
> Vale **só para os chefes** e, neles, manda sobre as seções 1, 2 e 6. O macaquinho, os mobs, os moradores e os objetos continuam com contorno preto e cores chapadas. **Os 7 estão aprovados** e os modelos antigos saíram (versão 1.0.69). O que a seção 2 diz das peças dos chefes de antes (rachadura com carne, arpão, contorno) é só histórico.

- **Sem contorno preto.** O que separa as partes é a pintura: costas escuras, lados vivos, barriga clara.
- **Forma simples e lisa** (sombra suave, sem `flatShading`): o corpo é um tubo grosso ao longo de uma espinha (`Corpo`, em `js/chefesIlustrados/kit.js`), que se curva inteiro, sem emendas. Dentes, espinhos e garras são pirâmides juntas numa peça só (`criarPontas`).
- **Pele pintada por conta** (`pintar`, em `estilo.js`), sem arquivo de imagem: manchas em mosaico, listras, cicatrizes com pontos, dentes tortos. São 5 níveis de realismo; os chefes usam o **4 (Ilustrado)**.
- **Cara de bravo:** olho grande de fenda, pálpebra pesada caindo para o meio da cara, sorriso torto com dentes de tamanhos diferentes.
- **Cores vivas** mesmo na luz da ilha: a pele acende um pouco com a própria pintura (`emissiveMap`). Confira com o botão **Luz: ilha** do visualizador.
- **Orçamento:** até ~3700 triângulos (Kraken: ~5700) e **15 desenhos** (pedidos à placa de vídeo). Peças paradas são juntadas (`juntarPecasParadas`); as que se mexem separadas (dentes, espinhos, patas, pálpebras) viram uma malha com esqueleto por pintura (`juntarPecasQueMexem`, em `kit.js`).
- **Texturas:** pintadas quando o chefe é criado, na tela de carregamento (as dos chefes secretos, ao começar a primeira partida que pode tê-los). O ruído é calculado uma vez só (`obterRuidos`).
- **Memória:** quando o chefe sai da ilha, `tirarDaPlacaDeVideo` (`kit.js`) apaga formas e texturas da placa de vídeo; elas voltam sozinhas quando ele aparece de novo, sem pintar outra vez.
- **A pose vem do jogo:** a conta da pose (`posarPeixeLeao`, por exemplo) gira juntas vazias, e a função `vestir` do arquivo `js/chefesIlustrados/<chefe>NoJogo.js` leva os giros para o modelo. Por isso os tempos e os lugares dos golpes não mudam. As poses automáticas de `chefes.js` são só demonstração.
- **No escuro** (Abismo e tinta do Kraken): só brilham olhos, dentes e a lâmpada do Tamboril; a pele escurece (`SEM_LUZ_PROPRIA`).
- **Parecido com o antigo** (versão 1.0.68, pedido do dono): a técnica é nova, mas a silhueta e os estragos vêm do modelo de antes: sobrancelha grossa que desce para o meio da cara, um olho maior que o outro, presas tortas, gengiva, baba, verrugas, cracas, cordas e cicatrizes.
- **Cores: as dos arquivos do dono** (versão 1.0.70, pedido do dono), vivas: Tamarutaca verde com beiras laranja, manchas de onça e luvas vermelhas; Peixe-leão vermelho e creme com veneno roxo; Foca azul e prata; Tamboril roxo com pontos e lâmpada verde-água; Crocodilo verde vivo com barriga creme; Kraken vinho com laranja e rosa. Sobrancelhas, verrugas e bolsas usam essas mesmas cores.
- **Detalhes:** ficam em `js/chefesIlustrados/grotesco.js`. Todos dividem uma pintura só, separada em faixas (craca, corda, baba, gengiva...): muitos detalhes custam um desenho. Veias e cicatrizes são pintadas na pele (`criarTraco`).
- **Sem arpões e sem feridas abertas** nos chefes (versão 1.0.69, pedido do dono). Cicatriz fechada pode.
- **Olho saltado da careta** (`js/reacoesDosChefes.js`): a bola branca nasce dentro do grupo do olho do modelo, e `d.sobrancelha` fica num grupo próprio, que sobe e avança junto com ela. Todo olho com sobrancelha tem de usar `d.sobrancelha`, senão o olho a atravessa.
- **Triângulos e desenhos** (modelo antigo, com o contorno → agora):

| Chefe | Antigo | Agora |
|---|---|---|
| Tamarutaca | 9898 / 78 | 3524 / 14 |
| Moreia | 6780 / 32 | 1674 / 10 |
| Peixe-leão | 9888 / 90 | 3122 / 10 |
| Foca-leopardo | 6126 / 46 | 2360 / 8 |
| Tamboril | 10354 / 64 | 3188 / 14 |
| Crocodilo-marinho | 11550 / 53 | 2810 / 12 |
| Kraken | 13644 / 45 | 5454 / 15 |

- **Moreia:** amarela com manchas de café, crista verde e laranja, ~1700 triângulos.

## 7. Estrutura para animação
- Cada parte é um **mesh separado** num grupo hierárquico: quadril → tronco → cabeça; ombro → braço → antebraço → mão; coxa → canela → pé.
- A animação é **rígida por articulação**, girando as peças como no PS1, sem skinning.
- As **armas (facões) são peças separadas** presas no encaixe de cada mão, para serem trocadas sem mexer no corpo.

## 8. Orçamento de polígonos
- Personagens: 300–800 triângulos.
- Monstros pequenos: 150–500 triângulos.
- Chefes: 800–2000 triângulos; desde a versão 1.0.46 (mais grotescos), ~3500 a ~6700. Um por vez na tela.

## 9. Visualizador
- Mantenha uma tela de visualização (ex.: `index.html?visualizar=personagem`) que mostra o modelo **girando devagar**, com botões para frente, lado, costas e zoom. O dono avalia os modelos ali antes de entrarem no jogo.

## 10. Editar no Blender (arquivos .glb)
Desde a versão 0.20.4 os modelos podem ir e voltar do Blender (`js/modelosEmArquivo.js`). Por enquanto só o **Capelobo**; os outros entram aos poucos.

**Tirar o modelo do jogo**
1. Abra `index.html?visualizar=capelobo` e toque em **Baixar .glb**. O arquivo `capelobo.glb` vai para os Downloads.
2. No Blender: **File → Import → glTF 2.0 (.glb/.gltf)**.

**O que aparece no Blender**
- **Juntas** são objetos vazios (Empties) chamados `junta_...` (`junta_quadril`, `junta_ombroDireito`, `junta_garraDireitaMeio`...). Elas estão na **pose reta**: o jogo põe a pose de cada animação por cima.
- **Peças** são malhas filhas das juntas: `peca_...` (com volume) e `folha_...` (finas, sem volume: crina, orelhas, rabo, faixa).
- **Materiais** têm nome de função: `pelo`, `peloClaro`, `crina`, `osso`, `latao`, `focinho`, `olhos`, `faixa`, `bordaDaFaixa`, `lingua`.
- **Sem contorno preto**: o jogo cria o contorno sozinho ao carregar.

**Regras**
- **Não renomeie nem apague** as juntas `junta_...`. Se faltar uma obrigatória, o jogo avisa qual e usa o modelo do código.
- **Não gire nem estique** as juntas. Pode **mover** uma junta para mudar onde a peça dobra (ex.: braço mais comprido → mova `junta_cotovelo...` para baixo). A altura do `junta_quadril` é do código.
- Mexa à vontade nos vértices das peças. Peça nova: crie a malha, ponha como filha da junta certa (**Ctrl+P → Object (Keep Transform)**) e dê um nome começando com `peca_` ou `folha_`.
- **Cor = Base Color do material.** Para uma cor nova, crie um material novo. **Emission** faz a peça brilhar no escuro (como os olhos). Texturas são ignoradas.
- Os materiais `olhos` e `crina` mudam de cor na **fúria**: mantenha esses nomes.
- Peças sem junta acima delas ficam paradas no corpo, sem animar.
- 1 unidade = 1 m, com o modelo em tamanho "sem escala" (o jogo aumenta o Capelobo 1,2x).
- Respeite o orçamento (seção 8): o visualizador mostra os triângulos.

**Voltar para o jogo**
1. **File → Export → glTF 2.0**:
   - Format: **glTF Binary (.glb)**;
   - Include: marque **Custom Properties** (guarda a espessura do contorno de cada peça);
   - Transform: **+Y Up** marcado;
   - Mesh: **Apply Modifiers** marcado;
   - Animation: desmarcado.
2. Teste: `index.html?visualizar=capelobo` → **Abrir .glb** → escolha o arquivo. O modelo aparece no lugar do do código, com as poses (botão da pose) e a corrida. Se faltar junta, aparece "Faltam as juntas: ...".
3. **Pôr no jogo** (versão 0.20.5): mande o arquivo para a pasta **`modelos/`** do projeto com o nome exato (`capelobo.glb`). No site do GitHub: abra a pasta `modelos` → **Add file → Upload files** → arraste o arquivo → **Commit changes** (direto na `main`, ou num ramo novo com pull request). Mandar de novo com o mesmo nome troca o modelo.
   - O jogo lê os arquivos da pasta ao abrir e usa no lugar do modelo do código: na missão, no cartão do Quadro e no visualizador (que mostra "arquivo: modelos/capelobo.glb").
   - Sem o arquivo, ou com defeito (junta faltando), o jogo usa o modelo do código, sem quebrar.
   - O **Baixar .glb** sempre baixa o modelo do código. Para continuar uma edição, abra no Blender o seu próprio arquivo (o que você mandou).
   - O GitHub Pages pode demorar alguns minutos para mostrar o arquivo novo.
