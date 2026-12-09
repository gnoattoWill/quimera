# Quimera — Documento de Design do Jogo (GDD)

> Fonte da verdade sobre **como o jogo funciona**. Regras de código ficam no CLAUDE.md.
> Itens marcados com **[A DEFINIR]** ainda não foram decididos. Pergunte antes de inventar uma resposta.
> Itens marcados com **[PROPOSTA]** são sugestões que podem mudar.

---

## 1. Visão geral
- **Nome:** Quimera
- **Gênero:** action RPG 3D, low poly, em modo retrato.
- **Premissa:** o personagem nasce num tanque de vidro de um laboratório escondido, onde vivem outras criaturas costuradas. Ele sai em missões para derrotar chefes quiméricos (fauna + folclore brasileiro) e os moradores do laboratório usam as partes desses chefes para forjar e melhorar **facões**, que são as armas do jogo (um em cada mão).
- **Ciclo principal:** HUB → Quadro de missões → explorar o mapa e lutar → derrotar o chefe e pegar as partes → levar ao Ferreiro (facão novo ou melhoria) e ao Cozinheiro (prato) → missões mais difíceis.

## 2. Estilo visual
- **Personagens:** mistura de punk, fofo, estilizado e atlético.
- **Marca registrada:** os **cílios de costura** no rosto. O corpo **não tem mais linha de costura** (decisão do dono: removida dos antebraços e das panturrilhas).
- **NPCs do HUB:** proporções cômicas e exageradas, cada um com um ofício que se vê de longe (ver 7).
- **Cenário:** steampunk decadente, escuro, místico e mágico, com civilizações destruídas.
- **Chefes:** grandes, monstruosos, punk e mágicos. São quimeras de fauna brasileira com folclore brasileiro.
- **Armas (facões):** todos são leves; o que muda é a aparência, que vem do chefe ou material de origem.
### 2.1 Direção de arte (a partir das referências)
> As referências são só inspiração de estilo. Nunca copiar personagens, criaturas ou artes de outros jogos e animações.

**Gráfico: modelo low poly + anime de traço grosso (regra principal)**
> Detalhes técnicos no **MODELAGEM.md** (seção 6). Referências: arquivos `anime-*` em `referencias/` (só o estilo).
- **O MODELO 3D é low poly:** poucos polígonos (personagem com cerca de 400 triângulos), formas facetadas com quinas visíveis, como na era PS1/PS2.
- **Sem contorno nos modelos 3D** (decisão do dono, versão 0.19.4): o contorno preto (casco invertido) saiu do jogo todo. O traço grosso continua só nos desenhos (rosto, marcas).
- **Sombreado MatCap suave** (decisão do dono, versão 0.19.4; sem toon): a luz de cada ponto vem de uma "bolinha pintada" (ver 2.3). Cores **chapadas e fortes**, sem ruído. **Degradê só em áreas grandes escolhidas**, como o cabelo (raiz mais escura, ponta mais clara).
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
- **Cores chapadas por parte do corpo** (pele, camisa, cinto, short, botas), com sombreado MatCap e os **detalhes desenhados por cima** em textura de traço grosso.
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
- **Neblina** (`scene.fog`) colorida para esconder a distância e criar clima.
- Iluminação simples (luz ambiente + uma luz direcional) e materiais `MeshLambertMaterial` ou de cor chapada.

### 2.3 Sombreado MatCap (versão 0.19.4, decisão do dono)
- **Só MatCap**: o toon (tons secos, sombra colorida, luz de borda), os contornos (casco preto e borda colorida do jogador escondido) e o painel do desenvolvedor 🛠 da versão 0.19.3 saíram do jogo.
- **Como funciona** (`js/estiloDeDesenho.js`): MatCap ("material capture") é uma "bolinha pintada". Para cada ponto, olha-se para onde a face aponta (vista da câmera) e pega-se a cor do ponto da bolinha que aponta para o mesmo lado. A bolinha é gerada pelo jogo (64 × 64, sem imagem guardada): clara em cima à esquerda, escurecendo **suavemente** para baixo e para as bordas (de 95% a 42% da cor), com um brilho pequeno.
- Vale para todos os modelos (personagens, NPCs, monstros, armas, objetos e blocos do mapa), com curvatura do mundo. O chão do HUB e alguns objetos de cenário continuam com o material Lambert comum.
- **Não usa as luzes da cena.** Para a caverna escurecer, o mapa diminui uma claridade compartilhada (`definirClaridadeDoMatcap`); ao trocar de tela ela volta ao normal.
- **Desempenho:** uma leitura de textura por pixel; sem cópias de contorno, menos triângulos desenhados que antes.
- **Configurações do desenho (versão 0.19.5, decisão do dono):** botão **⚙** no HUB (canto de cima à direita, aparece com a navegação) e na missão (no meio, embaixo da stamina). Abre um painel embaixo com 4 deslizadores que mudam o desenho na hora: **Claridade** (escuro ↔ claro), **Contraste** (suave ↔ forte), **Brilho** (sem ↔ muito) e **Tom** (frio ↔ quente). **Padrão** volta tudo ao normal; **Fechar** fecha. Fica gravado no celular (`localStorage`, chave `quimera.configuracoesDoMatcap`), separado dos saves. Na missão, o jogo **pausa** enquanto o painel está aberto. A claridade escolhida se soma à da caverna (`js/configuracoesDoMatcap.js`).
- **Personagem atrás de algo (versão 0.19.5, decisão do dono):** na missão, quando parede, ponte ou plataforma fica entre a câmera e o jogador, aparece o **contorno preto** dele (só a borda, ~6 cm). Usa o stencil (máscara da placa de vídeo): o corpo marca a máscara, o corpo "inflado" é desenhado só onde está atrás de algo e fora da máscara (`js/contornoEscondido.js`). Cabelo e orelhas (folhas sem volume) não entram: o contorno segue a cabeça.
- Brilhos neon com materiais emissivos e sprites aditivos para faíscas e chamas, sem pós-processamento pesado.
- Opcional: tremidinha dos vértices estilo PS1 (vertex snapping), se o desempenho permitir.

## 3. Tela inicial e saves
- O jogo abre **dentro do laboratório (HUB)**, olhando os **3 tanques cilíndricos de vidro** que ficam no fundo dele. Não existe uma tela de menu separada: escolher o save, criar o personagem e jogar acontecem no mesmo lugar, e a câmera desliza entre um e outro sem cortes. Os tanques são cheios de líquido verde, cada um com uma pessoa dentro. Cada tanque é um espaço de save.
- **Tanque vazio:** escolher leva para a customização (a câmera se aproxima do tanque) e, no final, pede o **nome do personagem**.
- **Tanque com save:** mostra o **nome do personagem** e o **tempo jogado (hh:mm:ss)**. Escolher abre o tanque e o personagem já sai no HUB.
- **Despertar no HUB** (ao criar o personagem ou escolher um save): o jogador começa dormindo, flutuando dentro do tanque dele no laboratório. O **vidro desce para dentro do chão**, a **água vaza rapidamente** (espirra e forma uma poça que seca aos poucos), o personagem **cai, aterrissa agachado e se levanta**, e só então o jogador assume o controle. Durante a cena a câmera fica mais baixa e de frente; depois volta suave para a posição de jogo. Os outros tanques do HUB mostram os personagens dos outros saves **dormindo de olhos fechados** (ou a silhueta, se vazios).
- **Navegação:** um tanque fica em foco no centro, com os vizinhos aparecendo nas bordas. **Deslizar para a esquerda/direita** troca o tanque em foco e **tocar** escolhe o tanque. Pontinhos (● ○ ○) mostram em qual dos 3 tanques o jogador está.
- **Visual:** tanque com save mostra o personagem flutuando no líquido; **tanque vazio mostra uma silhueta apagada**. Bolhas sobem nos dois. São os mesmos tanques que o jogador vê depois no lugar dos Tanques do HUB.
- **Apagar save:** botão **"Apagar save"** na tela, visível só quando o tanque em foco tem save. Pede confirmação antes de apagar.
- **Tempo jogado:** conta só enquanto o jogador está jogando (HUB e missões), não nos menus nem com o app em segundo plano. Salva sozinho a cada 10 s e quando o app vai para segundo plano.

### 3.1 HUB em lugares
- O HUB (o laboratório) é dividido em até **3 lugares**, dispostos em **círculo** em volta do centro da sala, nesta ordem (arrastando para a direita): **Tanques**, **Portão** e **Oficina** (o lugar Laboratório foi removido junto com a Costureira e o Armário de braços). Do último volta ao primeiro.
- Só aparecem os lugares que já têm algum NPC liberado (ver 3.2); os lugares visíveis dividem o círculo em partes iguais e as **bolinhas** aumentam quando um lugar novo aparece.
- **Tanques:** lugar dos 3 tanques de vidro dos saves e do **Baú de armas** (à esquerda do personagem), onde se troca a arma de cada mão (ver 7).
- **Um lugar por tela:** a câmera fica no centro da sala, olhando para o lugar. O personagem fica **no meio, em pé, de frente para a câmera**, e os **2 NPCs do lugar** ficam atrás dele, um de cada lado, com o nome escrito em cima (só os já liberados, ver 3.2).
- **Trocar de lugar (arrastando):** a câmera **gira junto com o dedo**: dedo para a **esquerda** = a câmera vira para a esquerda (vai para o lugar da esquerda); dedo para a **direita** = vira para a direita. Arrastar ~80% da largura da tela gira de um lugar ao vizinho; dá para passar por mais de um lugar sem soltar.
  - **Ao soltar**, a câmera termina de girar sozinha até o **lugar mais perto**. Se o dedo foi **solto rápido** (jogado), ela vai para o **próximo lugar naquela direção**, mesmo com pouco arrasto.
  - Dá para pegar a câmera de novo no meio do giro.
  - O **personagem corre atrás da câmera**, mais devagar que ela (decisão do dono): fica para trás na tela e chega ao meio um pouco depois de a câmera parar (até 2,7 rad/s no círculo, cerca de 11 m/s; mais rápido nas etapas 16.9 e 16.10, decisão do dono). Quando chega, vira de frente para a câmera.
  - **Deslize rápido** (o dedo sai antes de arrastar) também leva ao lugar vizinho daquele lado (~1,2 s).
  - **Sem setas na tela** (decisão do dono): só o dedo troca de lugar.
- **Barra de efeitos:** no alto da tela, **à esquerda**, aparece **"Próxima missão"** com os efeitos do prato já comido, **um embaixo do outro** (ex.: ❤️ +30, ⚔️ +50%; decisão do dono). Só aparece se houver efeito, e some com o menu de um NPC aberto (ver 10.2).
- **Indicadores:** o **nome do lugar** e **bolinhas** (● ○ ○ ○) embaixo da tela mostram onde o jogador está. Durante o giro mostram o lugar mais perto.
- No HUB **não há joystick** nem pinça: arrastar só gira entre os lugares e tocar num NPC abre o menu dele.
- **Despertar** (e acordar depois de um desmaio): depois de sair do tanque, o personagem corre sozinho até o meio do lugar dos **Tanques** e o controle começa.
- **Volta da missão:** o jogador aparece no **Portão**, sem o despertar.
- Cenário provisório: Oficina com forja, bigorna e mesa de frascos; Portão com um portão grande de pedra e um toco; colunas de pedra entre os lugares. Arte final na etapa 21.
- Código: `js/lugaresDoHub.js` (lugares, posições e cenário) e `js/telaDoHub.js` (navegação).

### 3.2 NPCs liberados aos poucos
- Num **save novo**, só o **Quadro de missões** (no Portão) e o **Baú de armas** (nos Tanques) estão liberados: o HUB mostra só os **Tanques** e o **Portão**. Os outros NPCs aparecem quando o jogador tem com o que usar cada um (decisão do dono: "pelos materiais"):

| NPC | Aparece quando o jogador... |
|---|---|
| Quadro de missões | sempre |
| Baú de armas | sempre (o jogador sempre tem os 2 facões iniciais) |
| Contador de histórias | completou a 1ª missão |
| Cozinheiro | tem algum ingrediente (carne, fungo ou erva) |
| Ferreiro | tem **todos** os materiais de uma melhoria (ex.: 1 sucata para o +1), de uma arma nova ou do conserto de uma arma gasta (decisão do dono: só aparece quando dá para fazer algo) |

- A verificação acontece ao voltar da missão, ao acordar no tanque e ao fechar o menu de um NPC.
- Quando um NPC é liberado aparece um **aviso** (ex.: "Novo: Cozinheiro na Oficina!"). Liberado, ele **fica para sempre** (guardado no save), mesmo se os materiais acabarem.
- Lugares de NPCs ainda trancados ficam **escondidos**.
- Saves antigos (antes da versão 8) já começam com todos os NPCs liberados.
- Código: `js/liberacaoDosNpcs.js` (regras) e `liberarNpcsNovos()` em `js/save.js`.

## 4. Criação de personagem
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

## 5. Controles
- **Câmera:** estilo "rolling log", igual ao Animal Crossing. O chão curva para longe no horizonte. Nas missões a câmera fica atrás e acima do personagem; no HUB ela fica no centro da sala olhando para o lugar atual (ver 3.1), e o chão curva na direção para onde ela olha.
- **Movimento (só nas missões):** em 360°, com um **joystick flutuante** que começa onde o dedo encosta, em qualquer parte da tela. No HUB não se anda livre: troca-se de lugar (ver 3.1).
- **Visual dos gestos nas missões** (decisão do dono, `js/entrada.js`): no lugar do círculo do joystick, uma **seta de neon** vai do ponto onde o dedo encostou (A) até onde ele está (B). **Azul neon** arrastando (joystick); **vermelho neon** quando, soltando agora, o gesto vira **deslize** (rápido e comprido; ver 5.3). Ao soltar, a seta some em 0,2 s (vermelha, se saiu um deslize). **Tocar** mostra um **círculo pequeno** azul no ponto do toque; **segurando**, ele **cresce um pouquinho e fica vermelho neon** (decisão do dono). Nos menus e no HUB não aparece.

### 5.0 Zoom da câmera (pinça)
- Funciona **só nas missões** (no HUB a câmera de cada lugar é fixa).
- **Dois dedos se afastando = aproxima. Dois dedos se aproximando = afasta.**
- **Limites** (multiplicam a distância normal da câmera): mínimo **0,55x** (mais perto) e máximo **1,6x** (mais longe). Valores iniciais, a ajustar testando.
- O zoom é **suave**: a câmera desliza até o valor pedido, sem pulos.
- **Só conta como pinça se os dedos se moverem:** a distância entre eles precisa mudar mais de ~15 px. Dois dedos que encostam e saem sem se mover são o **toque com dois dedos** (hoje sem ação no jogo).
- Quando o segundo dedo encosta, o joystick some e o personagem para. O joystick só volta depois que todos os dedos saírem da tela.
- A neblina acompanha o zoom, para o cenário em volta do jogador ficar igualmente visível.

### 5.1 Gestos no HUB
| Gesto | Ação |
|---|---|
| Arrastar para os lados | a câmera gira junto com o dedo (esquerda = vira para a esquerda); ao soltar, para no lugar mais perto |
| Deslizar rápido para os lados | ir para o lugar vizinho daquele lado |
| Toque rápido num NPC | abrir o menu dele |
| Segurar, pinça | sem ação |

### 5.2 Modo de ataque (missões)
- **Nas missões o jogador está sempre no modo de ataque.** Não existe modo normal nas missões nem gesto para trocar de modo. No HUB não há combate (ver 5.1).
- Com o modo de ataque, o personagem fica de **guarda relaxada**: braços baixos, meio dobrados e um pouco abertos, facões abaixo da barriga, com as lâminas um pouco abertas para fora, tronco levemente curvado.
- Os cotovelos nunca dobram demais (nem correndo de guarda), para a mão e o facão não entrarem no braço.

| Gesto | Ação |
|---|---|
| Arrastar | joystick (andar) |
| Toque rápido | **ataque leve** (gasta stamina; arma de fogo carregada atira) |
| Deslizar para cima | travar a mira no chefe, mob ou ponto de coleta mais perto |
| Deslizar para baixo | destravar a mira |
| Deslizar para esquerda/direita | **mira travada:** trocar o alvo para o próximo inimigo daquele lado. Mira solta: sem ação |
| Segurar o toque | recarregar a pistola e o canhão; se não houver nada para recarregar, **ataque pesado** (ver 9.1) |
| Correr (joystick a 60% ou mais) contra uma parede alta por 0,3 s | **escalar** (ver 5.2.1) |
| No ar, apontar o joystick para uma parede alta encostada | **agarrar e escalar na hora** |
| Soltar o dedo enquanto escala | **pulo da parede** para trás, virando para o lado oposto |
| Toque rápido no ar | golpe normal (ou tiro), **caindo bem devagar** enquanto ataca |
| Segurar o toque no ar | **ataque aéreo** (mergulho) |
- **Não se usa item durante a missão** (decisão do dono): as comidas são comidas antes, no HUB (ver 10.2).
- **Não existe esquiva**: o jogador sai do caminho andando.
- **Sem avisos desenhados:** os ataques de mobs e chefes não têm "!" nem marcas no chão. O jogador precisa ler a **postura** do inimigo (o corpo se prepara antes de atacar).

### 5.2.1 Escalada, pulo da parede e ataque aéreo (decisão do dono)
Código: `js/escalada.js` (escalada e pulo), `js/combate.js` (ataque aéreo), poses em `js/animacaoDoPersonagem.js`.
- **Escalar:** correndo contra uma parede mais alta que um degrau (beirada de plataforma ou lado de rampa) por **0,3 s**, o personagem agarra a parede, vira de frente para ela e **sobe enquanto o joystick apontar para a parede** (2,2 m/s). Com o joystick para outro lado, fica pendurado. Só o jogador escala.
- **Stamina** (decisão do dono: gasta mais): subir gasta 45 por segundo (a barra cheia dá ~2,2 s, ~5 m); pendurado gasta 20. A stamina não volta na parede. **Sem stamina, escorrega e cai.** Precisa de pelo menos 15 para agarrar.
- **Topo:** quando a beirada chega ao alcance das mãos, ele sobe nela (0,45 s) e fica em pé lá em cima.
- **Pulo da parede:** **soltou o dedo** na parede, ele se empurra para trás e para cima, **gira e fica virado para o lado oposto** à parede, e cai com gravidade.
- **No ar** (pulo da parede, ataque pesado, queda): o joystick move o personagem e, encostando numa parede alta com o joystick apontando para ela, ele **agarra na hora**, sem precisar correr contra ela (decisão do dono). Agarrar no meio do ataque pesado termina o golpe.
- **Queda mais lenta** (decisão do dono): gravidade de 14 m/s² (era 25), em `js/terreno.js`. O mergulho do ataque aéreo continua rápido.
- **Ataque pesado** (segurar o toque, ver 9.1): golpe de baixo para cima que **joga o personagem ~3 m para o alto** e **joga junto os inimigos atingidos** (as seriemas sobem um pouco acima dele e ficam atordoadas até cair; **o chefe é pesado demais e não sobe**). Lá em cima dá para se mover, agarrar uma parede, golpear ou mergulhar.
- **Golpe no ar** (decisão do dono): o **toque rápido no ar faz o golpe normal** (a sequência de sempre, ou o tiro) e, **enquanto ataca, o personagem cai bem devagar** (no máximo 1,2 m/s). Acertar um inimigo que está no ar faz ele **quicar para cima** e continuar lá: dá para emendar golpes no ar.
- Levar um golpe na parede: solta e cai. Na parede não dá para atacar e a mira solta.
- **Ataque aéreo (mergulho):** **segurar o toque** no ar (pulo da parede, ataque pesado ou caindo de uma beirada): ergue a arma com as duas mãos e **mergulha reto para baixo bem mais rápido** (20 m/s). Ao bater no chão: **pancada em área** (raio 1,8 m) com **1,5x o dano** da arma, no tipo de dano da arma, para todos no mesmo andar; gasta stamina como um golpe e pode errar com pouca stamina. Fica um instante agachado com a arma no chão, com tremor, "POW!" e uma onda de poeira.
- **Arma de fogo no ar:** carregada, o toque atira (caindo devagar, como no golpe). O mergulho (segurar) usa a arma como porrete.
- **Animações:** agarrar e subir (braços alternando, a perna do outro lado sobe junto, cabeça para cima), subir na beirada (empurra com os braços, joelho sobe, fica em pé), pulo da parede (agacha com os pés na parede, se empurra e voa arqueado com os braços abertos, girando), queda (braços abertos se equilibrando, pernas pedalando), agachadinha ao pousar de alto e o mergulho (arma lá em cima, pernas encolhidas; na batida os braços descem juntos e o corpo agacha). A sombra fica no chão embaixo do corpo.
- No ar, o corpo pode pousar numa plataforma se estiver quase na altura dela.

### 5.3 Separação dos gestos
O código distingue gestos que começam do mesmo jeito. Valores atuais (ajustáveis testando, no topo de `js/entrada.js`):
- **Toque rápido:** dedo sai antes de 0,4 s e quase sem mover (menos de 12 px).
- **Segurar:** dedo parado (menos de 12 px) por mais de **0,4 s**. Dispara na hora, com o dedo ainda na tela. Depois disso, mexer o dedo não vira joystick.
- **Deslizar:** dedo sai em até **0,3 s** depois de encostar e andou pelo menos **40 px**. A direção vale em 360°; quem só precisa de esquerda/direita (trocar alvo, trocar de lugar no HUB) usa a direção principal.
- **Arrastar (joystick):** dedo se move mais de **12 px** e continua na tela. O joystick só aparece nesse momento, então toque e segurar não fazem ele piscar. Se o dedo sair rápido logo depois, o gesto vira deslize.
- **Toque com dois dedos:** os dois dedos ficam juntos na tela por até **0,4 s** e a distância entre eles não muda (menos de 15 px). Só conta se o primeiro dedo ainda não estava andando nem segurando.
- **Pinça (zoom):** dois dedos na tela e a distância entre eles muda mais de **15 px** (ver 5.0).
- Quando o segundo dedo encosta, o gesto do primeiro é cancelado. O dedo que sobrar só volta a funcionar depois que todos saírem da tela.

### 5.4 Tutorial
Na primeira vez que o jogador joga (logo depois do despertar no tanque), aparecem pop-ups no alto da tela:
1. **Trocar de lugar:** "Arraste o dedo para os lados para girar e ir de um lugar a outro." (dica: "Solte o dedo e a câmera para no lugar mais perto."). Some sozinho quando o jogador troca de lugar, mostrando "Muito bem!".
2. **Interagir:** "Toque num personagem para falar com ele." (dica: "Cada um ajuda com uma coisa diferente."). O jogador toca em **Entendi**.
- Os pop-ups não bloqueiam o toque: dá para trocar de lugar com a caixa na tela.
- Andar, stamina e mira são ensinados nas missões tutoriais (ver 8.1).
- Ao terminar, o save guarda que o tutorial já foi visto (`tutorialVisto`) e ele não aparece mais naquele save.

## 6. HUD
- **Barra de vida** no topo da tela.
- **Efeitos das comidas**: só os **ícones** (⚔️ dano, 👟 velocidade), sem números, embaixo da stamina, a missão toda. A vida extra aparece na própria barra de vida (ex.: "130 / 130").
- **Objetivo da missão**: retângulo pequeno no **canto esquerdo** (ex.: "Seriemas 1/3"). Aparece no começo da missão e **sempre que o objetivo muda** (pegou carne, matou um mob, derrotou o chefe) e **some esmaecendo** uns 2 segundos depois. Não aparece no treino.
- **Sem contador de carne**: a mostra do item ("+1 Carne de vida", ver 10.0) já avisa.
- **Barra de stamina**: fina e amarela, logo abaixo da barra de vida. Quando a stamina fica baixa a ponto de os golpes poderem errar, ela fica laranja e pisca.
- **Marcador da mira travada**: seta vermelha pulando em cima do inimigo travado.
- **"ERROU!"**: texto cinza em cima do inimigo quando um golpe erra por falta de stamina.
- **Números de dano** sobem e somem em cima de quem levou o golpe (traço preto grosso).
- **Contagem regressiva** no fim da missão (ver 8).

## 7. NPCs do HUB
O Pai foi removido do jogo (decisão do dono). As funções dele foram divididas entre NPCs, dois em cada lugar do HUB, e o Baú de armas nos Tanques (ver 3.1). A Costureira e o Armário de braços foram removidos (decisão do dono): o Ferreiro forja e melhora, e o **Baú de armas** equipa. Hoje são **5 NPCs** (2 deles são objetos):

| Lugar | NPC | O que faz |
|---|---|---|
| Tanques | **Baú de armas** (objeto) | **Mão direita / Mão esquerda:** qual arma vai em cada mão (ver 11.2). Por enquanto só facões; depois virão outras armas |
| Oficina | **Ferreiro** | **Armas novas** (forja com sucata ou partes de chefe), **Melhorias** e **Consertar** (ver 9.7 e 11.2) |
| Oficina | **Cozinheiro** | **Montar prato:** junta até 3 ingredientes num prato e o jogador come na hora, antes da missão (ver 10.2) |
| Portão | **Quadro de missões** (objeto) | escolher a dificuldade e a missão (ver 8) |
| Portão | **Contador de histórias** | **Ouvir uma dica** (dicas do jogo) e **Conversar** (histórias do mundo) |

- **Liberação:** os NPCs aparecem aos poucos (ver 3.2).
- **Abrir:** um **toque rápido** no NPC (ou no nome em cima dele). A câmera **dá zoom** no NPC: ele fica **à esquerda** e a **lista de opções** fica **à direita**, **no meio da altura da tela** e montada **de cima para baixo** (a 1ª opção fica em cima; Sair e Voltar ficam embaixo; decisão do dono). Nas grades, o botão da ação fica logo depois da grade (no prato: prato, ingredientes, Cozinhar e comer, Voltar). A lista de categorias da criação de personagem segue a mesma regra. O personagem fica no meio do lugar, fora do zoom.
- **Pessoas** cumprimentam no balão de fala (uma frase sorteada) e a lista tem as opções delas + **Conversar** + **Sair**.
- **Objetos** não falam: no lugar do balão aparece uma **placa de madeira** com o título, e a lista tem as opções + **Sair**. O Quadro de missões já abre direto nas dificuldades.
- **Conversar:** a lista some, o NPC vai para o **centro da tela** e aparece o **balão de fala no topo**, com **Mais uma** e **Voltar**. O texto aparece letra por letra enquanto o NPC gesticula (balança a cabeça e mexe o braço); tocar no balão mostra o texto inteiro na hora.
- **Grade de itens** (decisão do dono): criar ou escolher um item (Cozinheiro e Ferreiro) mostra uma **grade de quadradinhos** em 2 colunas, cada um com **ícone, nome e uma linha de detalhe** (efeito, dano ou "faltam materiais"). O que não dá para fazer fica apagado.
  - **Tocar** num quadradinho **seleciona** (fica verde) e o balão mostra os detalhes (receita, dano antes → depois, custo).
  - O **botão da ação** (**Cozinhar e comer**, **Forjar**, **Melhorar**) fica **embaixo da grade**, perto do polegar, e **Voltar** em cima.
  - No **Baú de armas**, o jogador escolhe **Mão direita** ou **Mão esquerda** e tocar numa arma da grade já coloca na mão (a arma da mão fica com borda amarela e ✓).
  - **Ícones = modelos 3D** (decisão do dono, vale para os NPCs futuros também): cada item, ingrediente, parte de chefe e arma aparece na grade como uma **miniatura do próprio modelo 3D**, desenhada uma vez só, quando aparece pela primeira vez (`js/miniaturasDosItens.js`). O espaço vazio do prato mostra um prato de barro. Os emojis só ficam como reserva para item sem modelo.
- **Montar prato** (Cozinheiro): em cima, o **prato com 3 espaços** redondos; embaixo dele, a grade dos ingredientes que o jogador tem; depois **Cozinhar e comer** e **Voltar**. Tocar num ingrediente põe no prato; tocar no prato tira. O balão mostra os efeitos somados. **Cozinhar e comer** gasta os ingredientes e o jogador come na hora (não existe estoque de comida). Depois de comer, o Cozinheiro diz que a barriga está cheia até a próxima missão.
- **Facões novos** e **Melhorias** só mostram opções para as quais o jogador já tem **pelo menos um** dos materiais necessários.
- **Modelos provisórios** (formas simples, MODELAGEM.md: cores chapadas com MatCap), em `js/npcs.js`:
  - Ferreiro: avental de couro, barba e martelo.
  - Cozinheiro: dólmã branco, chapéu de cozinheiro, bigode, lenço vermelho, concha de pau e frigideira. Atrás dele, um fogão de pedra com caldeirão de sopa e uma panela.
  - Contador de histórias: capuz roxo, barba longa e livro.
  - Quadro de missões: quadro de madeira com papéis pregados.
  - Baú de armas: baú de madeira com faixas de latão, tampa aberta e cabos de facão aparecendo.
  - Visualizador: `index.html?visualizar=ferreiro` (ou `cozinheiro`, `contadorDeHistorias`, `quadroDeMissoes`, `bauDeArmas`).
  - **Animações dos NPCs:** `index.html?visualizar=animacoes` mostra um NPC por vez, com botões **‹ NPC / NPC ›**, **Girar**, **Frente** e as animações **Parado**, **Falar**, **Martelar** e **Mexer** (deslizar para os lados também troca de NPC). Código: `js/telaDasAnimacoes.js`.

### 7.1 Cutscenes rápidas
- Cada interação importante tem uma **cutscene curta (~2 s)**, sem faixas pretas (decisão do dono). **Um toque na tela pula** para o fim (decisão do dono). Código: `js/cutscenes.js`.
- **Cozinhar e comer** (2,1 s): o Cozinheiro mexe a panela, os ingredientes do prato caem nela ("Mexendo...") e aparece "🍲 Nham!" com os efeitos.
- **Forjar arma:** o Ferreiro dá 3 marteladas, com faíscas e um tremor da câmera em cada batida; depois o **personagem mostra a arma nova** (ver 10.0).
- **Entrar numa missão** (1,9 s): o personagem corre para o Portão, aparece o nome da missão com "Partindo..." e a tela escurece; a missão começa clareando.

## 8. Missões
- **Dificuldades:** de 1 a 5 estrelas. Cada dificuldade tem uma lista de missões.
- **Desbloqueio:** completar **mais da metade** das missões de uma dificuldade libera a próxima.
- **Tipos de missão:**
  - **Coleta:** encontrar itens específicos.
  - **Caçada:** matar mobs pequenos.
  - **Chefe:** matar um chefe específico.
- **Itens:** não se leva item para a missão. As comidas comidas com o Cozinheiro antes de partir valem a missão inteira (ver 10.2). Escolher a missão começa a missão direto.
- **O mapa não depende da missão:** chefes e mobs aparecem mesmo em missões de coleta, só não são o objetivo.
- Pode haver **mais de um chefe** no mapa, mas a missão só termina quando o objetivo for cumprido.
- **Fim da missão:** ao cumprir o objetivo, aparece uma **contagem regressiva de 15 segundos** na tela ("Voltando ao HUB em 15", embaixo do aviso de vitória) e o jogador volta ao HUB sozinho, no **Portão**, **guardando a coleta**. Junto aparece um botão grande **Voltar ao HUB** embaixo da tela, no meio, para voltar na hora sem esperar. Durante a contagem ele ainda pode coletar itens e **não leva mais dano** [PROPOSTA].
- **Quadro de missões** (no Portão; decisão do dono: **sem pastas nem listas**): mostra **um cartão por missão** e, embaixo, **🧱 Editor de mapa** e **Sair**.
  - O cartão tem um **ícone quadrado no canto esquerdo** com a miniatura 3D do alvo (o Capelobo), o nome da missão e o lugar ("★ Cerrado"). Missão já completa ganha **✓** e borda verde (dá para repetir).
  - Tocar no cartão parte na hora.
- **Missões atuais** (decisão do dono: **uma missão só** por enquanto):

| Dificuldade | Missão | Tipo | Mapa | Objetivo |
|---|---|---|---|---|
| ★ Cerrado | Derrotar o Capelobo | Chefe | Cerrado | derrotar o Capelobo |

- A caçada, a coleta de carne, o Treino e a pasta de Tutoriais saíram do Quadro. O jogo ainda sabe rodar missões de caçada e de coleta (para voltarem quando o dono quiser).
- **HUD:** o objetivo aparece à esquerda, embaixo da stamina ("Seriemas 1/3"), e fica verde com ✓ ao cumprir. Ao cumprir aparece **"MISSÃO CUMPRIDA!"** (na missão de chefe, o "CAPELOBO DERROTADO!") e começa a contagem.
- A missão é **gravada como completa no momento em que o objetivo é cumprido** (durante a contagem o jogador não leva dano, então não pode mais perder).
- As missões ficam em `js/missoes.js`.

### 8.1 Missões tutoriais
- **Fora do Quadro por enquanto** (decisão do dono: uma missão só). Os dados continuam em `js/missoes.js`. Quando voltarem, eram opcionais e sempre abertos.
- Cada tutorial acontece no **mapa de teste** e é uma lista de **passos**. O passo aparece numa caixa no alto da tela (abaixo da vida e da stamina) e **só avança quando o jogador faz o gesto**. Ao cumprir mostra "Muito bem!" e, no último, "Tutorial completo!", "MISSÃO CUMPRIDA!" e a contagem de volta.
- O objetivo no canto mostra "Passos 1/3". O tutorial completo ganhava **✓**.
- Não contam para liberar dificuldades e **não gastam as comidas**. Contam como missão completa para liberar o Contador de histórias (ver 3.2).

| Tutorial | Passos |
|---|---|
| **Como andar** | arrastar o dedo e andar 6 m · chegar perto de um boneco de treino · usar a pinça (zoom) |
| **Stamina** | dar 3 golpes (toque rápido) · golpear até a barra ficar laranja e piscar · parar e esperar a barra encher |
| **Travar a mira** | deslizar para cima (travar) · 3 golpes com a mira travada · deslizar para baixo (soltar) |
| **Trocar de alvo** | travar · deslizar para os lados 2 vezes (trocar de alvo) · achar uma seriema, travar nela e derrotá-la |

- Código: passos em `js/missoes.js` (`TUTORIAIS`) e o guia em `js/tutoriaisDeMissao.js`.
- **Botão "Voltar ao HUB" (provisório, de teste):** sai da missão a qualquer momento guardando a coleta.

## 9. Combate
### 9.1 Armas
- O jogador usa **uma arma em cada mão** (direita e esquerda, escolhidas separadamente) **ou uma arma de 2 mãos** que ocupa as duas. Não há ataque com punhos nem mãos trocáveis (decisão do dono).
- **Tipos de arma (etapa 16.8, decisão do dono):**
  - **Facão** (1 mão, cortante): a arma inicial.
  - **Espadão** (2 mãos, cortante): um **facão gigante** (etapa 16.11, decisão do dono): lâmina de um fio só que alarga perto da ponta, guarda de latão em anel e cabo longo de madeira.
  - **Pistola de pederneira** (1 mão): pistola do século XVII, sem baioneta (decisão do dono, etapa 16.9). **Carregada, atacar atira** (perfurante, com ou sem mira travada); **descarregada, dá coronhada** (contundente).
  - **Canhão** (2 mãos, contundente): canhão de bronze do século XVII **normal, sem cabo** (etapa 16.10, decisão do dono), usado como **tacape gigante**: o personagem segura pela **parte mais fina (perto da boca)** e a culatra pesada é a cabeça do tacape. **Descarregado, ataca como clava**: as duas mãos levam o canhão por cima da cabeça e ele desce na frente. **Carregado** (com ou sem mira), o personagem **abraça o canhão** na frente do peito, com a boca para a frente: o **braço direito abraça** a culatra e a **mão esquerda ajuda a sustentar** por baixo (decisão do dono). Assim, **atacar atira** uma bala de ferro que **explode em área** (2,2 m); o coice empurra o canhão e o tronco para trás. Descarregado, ele volta a ser tacape.
- **Armas de 2 mãos** (espadão e canhão): o golpe tem a **mesma velocidade**, mas gasta **1,75x a stamina**. O modelo fica preso na mão direita. **Fica apoiada no ombro direito** o tempo todo (etapa 16.11, decisão do dono: parado, correndo, na guarda e no HUB), com a lâmina ou a culatra do canhão para trás, por cima do ombro, e a mão esquerda livre. **Só sai do ombro durante o golpe, o tiro e a recarga**: aí vem rápido para a frente, **a mão esquerda segura o cabo logo abaixo** (a animação calcula o braço esquerdo até o cabo) e depois volta para o ombro. O canhão só fica abraçado durante o tiro.
- **Tiro** (decisão do dono): a arma **inteira** (quebrada não atira) e **carregada** atira **sem precisar da mira travada**. Com a mira travada, a bala vai no alvo; sem mira, vai **reto para a frente com ajuda na mira**: se houver um inimigo num cone estreito à frente (~20° para cada lado, até 15 m), o personagem vira e a bala vai nele; senão, voa reto 15 m e some (o canhão explode lá). **1 tiro por carga**: depois de atirar, a arma fica descarregada e o toque vira golpe corpo a corpo (coronhada ou clava).
- **Ataque leve e pesado** (decisão do dono): o **toque rápido é o ataque leve** (a sequência de golpes de sempre, ou o tiro). **Segurar o toque** recarrega as armas de fogo descarregadas; **se não houver nada para recarregar** (já carregadas, quebradas ou sem arma de fogo), sai o **ataque pesado**: agacha com a arma lá embaixo e sobe varrendo de baixo para cima, terminando esticado com a arma no alto. **1,3x o dano e 1,3x a stamina** do golpe leve (decisão do dono, antes 2x), alcance um pouco maior (1,6 m), mais lento (~0,6 s), gasta 2 de durabilidade e **joga o personagem e os inimigos atingidos ~3 m para o alto** (o chefe não sobe; ver 5.2.1). No ar, segurar o toque faz o ataque aéreo (mergulho).
- **Recarregar:** **segurar o dedo parado na tela** (0,4 s, o gesto "segurar") recarrega **na hora** todas as armas de fogo inteiras descarregadas (decisão do dono: sem barra de tempo). Aviso "Recarregou!". Sem nada para recarregar, o mesmo gesto é o ataque pesado. A missão começa com as armas carregadas. No HUD, embaixo da arma de fogo: bolinha dourada = carregada; "segure" piscando = descarregada. A bala voa até o alvo; o clarão aparece na boca da arma. Dano do tiro (etapa 16.10, decisão do dono): **pistola 2,5x** o dano da arma (perfurante), **canhão 3x** (contundente, em área).
- **Animação de recarga** (etapa 16.10, só visual, decisão do dono): a arma já fica carregada na hora; a animação dura ~0,75 s (pistola) ou ~1 s (canhão) e **atacar interrompe** ela. Pistola: fica de cano para cima na frente da barriga e a outra mão soca a vareta pela boca. Canhão: fica em pé no chão, na frente do corpo, a mão direita segura o pescoço e a esquerda soca a carga pela boca.
- **Modo de teste (etapa 16.10, pedido do dono):** enquanto `MODO_DE_TESTE_COM_TODAS_AS_ARMAS` (em `js/save.js`) estiver ligado, todo save ganha uma arma de cada tipo ao começar a partida. **Desligar antes de publicar.** A chance de acerto pela stamina (9.3) também vale para o tiro.
- O personagem **começa o jogo com dois facões comuns** (aço, guarda de latão e cabo de madeira).
- A aparência de cada facão vem do chefe derrotado (ex.: Facão do Capelobo, de osso, com dentes no dorso e cabo de pelo).
- **Modelo:** o facão fica no punho fechado, com a lâmina continuando o antebraço, a ponta um pouco para a frente e para fora (em V) e o fio virado para fora, para a parte larga da lâmina aparecer de frente e de costas. Código: `js/armas.js`.

- 1 toque = 1 golpe (ou 1 tiro), com **1x o dano base**. Não há carga.
- O que varia entre as armas: **aparência, mãos, tipo de dano, dano base, durabilidade, raridade e status** (ver 9.5 a 9.7).
- **Dano base:** vem da origem da arma (o chefe ou material). Os facões iniciais dão **40**.
- **Direção:** o golpe sai para onde o personagem está virado. Com a **mira travada**, o personagem se vira para o alvo a cada golpe.

### 9.2 Alternância e sequência de golpes
- Os facões sempre se revezam entre **direita e esquerda**. Não há outros modos.
- **Sequência de golpes (etapa 16.11, decisão do dono):** cada toque faz o **próximo golpe da sequência** da arma, cada um com animação própria:
  - **Facão** (e Facão do Capelobo): **corte diagonal** (cortante) → **estocada** (perfurante: a mão recua até a cintura e o braço estica reto para a frente, com passo largo).
  - **Espadão:** **corte diagonal** (cortante) → **corte horizontal** (cortante: o braço abre na altura do ombro e varre a frente do corpo) → **estocada** (perfurante).
  - Cada mão tem a sua sequência (com dois facões: direita corta, esquerda corta, direita estoca, esquerda estoca...). O espadão tem uma sequência só.
  - **Parar de atacar por 1 s** volta a sequência ao começo.
  - O tipo de dano é o do golpe (a estocada conta como perfurante nas fraquezas, 9.6). Pistola (coronhada) e canhão (clava) continuam com um golpe só.
- Uma mão precisa **terminar o golpe** antes de passar a vez para a outra. Um toque durante o golpe fica guardado e sai assim que a mão termina.
- **Valores atuais do golpe** (facões iniciais): dano 40, golpe de 0,22 s (antes 0,34 s; é o tempo até o próximo golpe sair), avanço do corpo 0,3 m, alcance 1,35 m, pausa no acerto 0,06 s, tremor fraco. Golpeando, o personagem anda a 50% da velocidade.
- **Os golpes são cortes de facão.** Preparo: o facão sobe por fora, acima do ombro, e o tronco torce. Corte: a mão desce na diagonal cruzando a frente do corpo, com passada, quadril e ombro girando. Depois, recuperação.
- **Impacto:** no acerto, o jogo **congela um instante** (pausa de impacto), a **câmera treme** e aparece uma **marca de corte** (1 risco desenhado com traço preto grosso) no ponto do golpe. A mão direita risca de cima à direita para baixo à esquerda; a esquerda, espelhado.

### 9.3 Stamina
- **Cada golpe gasta stamina.** Ela **recupera** quando o jogador fica um tempinho sem atacar.
- **Quanto menor a stamina, menor a chance de o golpe acertar.** Um golpe que erra não causa dano nem empurrão e mostra **"ERROU!"** em cima do inimigo.
- Golpe no ar (ninguém na frente) também gasta stamina.
- **Valores atuais [PROPOSTA, ajustar testando]** (constantes no topo de `js/combate.js`):

| Constante | Valor | O que faz |
|---|---|---|
| `STAMINA_MAXIMA` | 100 | tamanho da barra |
| `CUSTO_DE_STAMINA_POR_GOLPE` | 12 | ~8 golpes seguidos esvaziam a barra |
| `RECUPERACAO_DE_STAMINA_POR_SEGUNDO` | 30 | de vazia a cheia em ~3,3 s |
| `TEMPO_PARADO_PARA_RECUPERAR` | 0,6 s | tempo sem atacar até começar a recuperar |
| `STAMINA_PARA_ACERTO_GARANTIDO` | 60% | acima disso, acerta sempre |
| `CHANCE_MINIMA_DE_ACERTO` | 25% | chance com a barra vazia (entre 60% e 0 a chance cai em linha reta) |

### 9.4 Mira travada e vida
- **Mira travada (missões):** **deslizar para cima** trava no **chefe, mob, boneco de treino ou ponto de coleta mais perto** (até 15 m). Deslizar para cima já travado passa para o mais perto.
  - **Deslizar para esquerda/direita** troca para o próximo inimigo naquele lado da tela.
  - **Deslizar para baixo** destrava. O desmaio também destrava.
  - Travado, o personagem **fica sempre de frente para o alvo**, como em Zelda e Dark Souls: o joystick só move. Ele anda de lado (as pernas abrem e cruzam), de costas (passadas ao contrário) ou em volta do alvo, sem tirar os olhos dele. Por isso **os golpes vão sempre na direção do alvo**.
  - A **câmera enquadra o jogador e o alvo juntos**: olha para o meio dos dois e se afasta conforme a distância entre eles.
  - A mira solta sozinha se o alvo morrer, sumir ou ficar a mais de 20 m.
- **Vida:** 100 por enquanto. Ao levar dano, o jogador é empurrado para longe e fica 1 s sem levar dano de novo, piscando (só evita perder vida a cada instante em cima de uma armadilha).
- **Derrota (desmaio):** quando a vida acaba, o personagem **desmaia e volta para o cilindro no HUB**, e **perde tudo o que coletou naquela missão**.
  - Ele perde o controle e **cai de lado** (0,6 s); a mira e o modo de ataque desligam e ele não leva mais dano nem pega itens.
  - A tela **escurece** com **"DESMAIOU..."** em vermelho.
  - Ele **acorda no próprio tanque** do HUB com a mesma cena do despertar (vidro descendo, água vazando) e aparece o aviso "Desmaiou! Perdeu o que coletou".

### 9.5 Efeitos de status (etapa 17)
| Status | Efeito | No jogador [PROPOSTA] | Nos inimigos (vindo da arma) [PROPOSTA] |
|---|---|---|---|
| 🔥 **Fogo** | dano rápido por poucos segundos | 4 a cada 0,5 s, por 3 s | 30% do dano do golpe, em pulsos de 0,5 s por 3 s |
| ☠️ **Veneno** | dano lento por mais tempo | 2 por segundo, por 8 s | 40% do dano do golpe, em pulsos de 1 s por 8 s |
| ⚡ **Paralisia** | não consegue se mover nem atacar por um instante | 1 s (o golpe em andamento para) | 1 s parado, sem atacar |

- Afetam o jogador e os inimigos. Pegar o mesmo status de novo **não soma**: só volta o tempo para o começo.
- Chefes podem causar status com seus ataques (ver biomas).
- **Capelobo envenena** (decisão do dono): a **garrada cravada** e o **giro** (os ataques com as garras) passam veneno quando acertam. A língua e a investida não.
- **Facões feitos de um chefe têm o mesmo status que ele.** O **Facão do Capelobo envenena** (decisão do dono); o facão da Mula-sem-cabeça vai causar fogo. A descrição da arma no Baú e no Ferreiro mostra o status (ex.: "☠️ veneno").
- **Na tela:** ícone do status embaixo dos efeitos do prato, com uma barrinha do tempo que falta (pisca no último segundo). Cada pulso mostra o número subindo em cima de quem levou: **roxo no veneno** (decisão do dono), laranja no fogo (o sangramento continua vermelho). A barrinha do veneno também é roxa.
- **Bolhas de veneno** (decisão do dono): quem está envenenado solta **bolhinhas roxas** que sobem balançando e somem (sprites, `js/efeitosDeParticulas.js`). No jogador saem sem parar enquanto dura o veneno; nos inimigos, um punhado a cada pulso de dano.
- Os status **somem** ao desmaiar e quando a missão é cumprida (na contagem do fim não se leva mais dano).
- **Comida que protege** (decisão do dono): a **Erva de agilidade** também corta o **dano do veneno pela metade** (duas ervas: sobra 1/4). No HUD aparece 🛡️☠️. Proteções contra fogo e paralisia virão com os materiais dos outros biomas.
- Fogo e paralisia já funcionam no código (`js/status.js`), esperando os próximos chefes.

### 9.6 Tipos de dano (etapa 16.8)
Cada arma bate com um tipo de dano. Cada tipo tem **um efeito próprio** e os inimigos têm **fraquezas** (multiplicam o dano) (decisão do dono).

| Tipo | Armas | Efeito próprio | Marca na tela |
|---|---|---|---|
| 🗡️ **Cortante** | facões, espadão | **sangramento:** depois do golpe, mais 3 pulsos de 30% do dano, um a cada 0,5 s (número vermelho) | risco de corte |
| 📌 **Perfurante** | tiro da pistola | **atravessa a proteção:** ignora metade da proteção do chefe | furo |
| 🔨 **Contundente** | coronhada da pistola, canhão (clava e bala) | **empurra mais e atordoa:** empurrão forte, câmera treme o dobro; a seriema fica atordoada 0,8 s | "POW!" (bala: "BUM!") |

| Inimigo | Cortante | Perfurante | Contundente |
|---|---|---|---|
| Seriema | 1x | **1,25x** | 1x |
| Capelobo | 0,75x (pelo grosso) | 1x | **1,3x** |

- Código: `TIPOS_DE_DANO` em `js/armas.js`, `fraquezas` nas regras de `js/mobs.js` e `js/chefes.js`.

### 9.7 Durabilidade (etapa 16.8)
- **Toda arma tem durabilidade** (decisão do dono). **Todo golpe gasta 1**, mesmo o que erra ou vai no ar. **Tiro gasta muito:** pistola 8, canhão 16.
- **Arma quebrada** (durabilidade 0): dá **metade do dano**, e as armas de fogo **não atiram** (só a coronhada ou a clava). Aparece o aviso "… quebrou!".
- **Durabilidade máxima:** Facão 150, Facão do Capelobo 180, Espadão 160, Pistola 120, Canhão 160.
- **Onde aparece:** barrinha embaixo de cada arma nos menus (Baú de armas e Ferreiro) e no HUD da missão (miniatura de cada arma, à direita, embaixo do botão Voltar). Quebrada: fundo vermelho e 💥.
- **Conserto:** no **Ferreiro → Consertar**, qualquer arma gasta. Custa **1 sucata a cada 75 pontos** que faltam (arredondado para cima; conserto barato, decisão do dono). Ex.: Facão quebrado = 2 sucatas; a arma mais resistente (180) = 3.
- O desgaste é guardado no save quando a missão termina (inclusive no desmaio).

## 10. Itens
### 10.0 Mostrar o item (versão 0.19.5, decisão do dono)
- **Nada cai no chão:** o material do ponto de coleta, a carne dos mobs e as partes do chefe vão **direto para a coleta** da missão.
- Ao ganhar um item, o **personagem mostra o item**: vira de frente para a câmera, ergue o braço direito com o item (3D, girando) em cima da mão, a **câmera chega perto** dele e depois volta ao normal (~1,6 s). Embaixo aparece o texto, ex.: **"+2 Sucata"** (itens iguais de uma vez aparecem juntos). Vários tipos ao mesmo tempo entram numa fila.
- Na missão, o **jogo pausa** durante a mostra (inimigos param, gestos não fazem nada).
- Vale também no HUB: ao **escolher uma arma no Baú** e ao **forjar** uma arma nova no Ferreiro (depois das marteladas).
- Código: `js/mostrarItem.js` (pose `aplicarPoseMostrandoItem` em `js/animacaoDoPersonagem.js`).

### 10.1 Materiais de coleta
| Tipo | Uso |
|---|---|
| **Metais** | melhorias de facões |
| **Ervas** | ingrediente do prato (Erva de agilidade) |
| **Fungos** | ingrediente do prato (Cogumelo de força) |
| **Carne** (drop dos mobs) | ingrediente do prato (Carne de vida) |
| **Partes de chefes** | forjar facões novos e melhorar o facão do mesmo chefe (Capelobo: garra) |

- **Carne:** vai direto para a coleta quando o mob cai (com a mostra do item, ver 10.0). A carne pega na missão vai para o **inventário do save** quando a missão termina (por enquanto, ao tocar em Voltar ao HUB). Se o jogador desmaiar, perde a coleta (etapa 12).
- Os materiais têm raridades. Os mais raros aparecem em mapas de dificuldade mais alta [PROPOSTA].
- **Materiais do Cerrado (etapa 14):**

| Material | Tipo | Ponto de coleta no mapa | Golpes para soltar | Solta |
|---|---|---|---|---|
| **Sucata** | metal | monte de sucata com um cano | 1 | 1 a 2 |
| **Erva de agilidade** | erva | tufo de folhas | 1 | 1 a 2 |
| **Cogumelo de força** | fungo | toco com dois cogumelos | 1 | 1 |

- **Nomes genéricos** (decisão do dono, versão 0.19.5): os itens dizem para que servem: **Carne de vida**, **Cogumelo de força**, **Erva de agilidade**, **Sucata**. A **Garra do Capelobo** mantém o nome. Antes: Sucata de latão, Erva medicinal, Fungo de árvore, Carne (e antes ainda Barbatimão e Orelha-de-pau). O efeito de cada um não mudou.
- **Modelos bem simples** (versão 0.19.5, `js/modelosDosItens.js`): Carne de vida = coxa com osso; Sucata = porca sextavada; Erva de agilidade = uma folha; Cogumelo de força = chapéu e pé; Garra do Capelobo = garra curva. Os mesmos modelos aparecem na mostra do item e nas miniaturas dos menus.

- **Como coletar:** bater no ponto de coleta. **Um golpe basta** (etapa 16.11, decisão do dono): ele treme, some e o material vai **direto para a coleta** (o personagem mostra o item, ver 10.0). Os pontos voltam toda vez que o jogador entra no mapa.
- Os pontos de coleta **também entram na mira travada** (decisão do dono), como os inimigos: a seta aparece em cima deles e a mira solta quando o ponto some. O golpe e a stamina valem igual (pode errar).
- **Onde (etapa 18):** 12 pontos espalhados pelo mapa do Cerrado (13.1.1): alguns em cima das plataformas (D3 e o 2º andar de A1) e na arena debaixo da terra. O mapa de teste (Treino) ainda tem 6 pontos.
- O material pego vai para o **inventário** ao voltar ao HUB (e se perde no desmaio), como a carne.
- Visualizador: `index.html?visualizar=materiais` (pontos atrás, itens na frente).
- Materiais dos outros biomas: [A DEFINIR]

### 10.2 Prato (comida)
- A comida é **uma só: o prato**, que o jogador monta com os ingredientes (decisão do dono). Não há mais receitas fixas.
- O **Cozinheiro** (Oficina) tem **Montar prato**: o prato tem **3 espaços**, e cada espaço leva um ingrediente de coleta. Dá para repetir o mesmo ingrediente, e os efeitos **se somam** (2 Fungos = +50% de dano).
- **Cozinhar = comer:** ao tocar em **Cozinhar e comer**, os ingredientes são gastos e o jogador **come na hora**, no HUB (com a cutscene do 7.1). Não existe estoque de comida pronta. **Um prato por missão.**
  - O efeito vale a **próxima missão inteira**: liga no começo e **acaba com ela** (ao cumprir, desmaiar ou voltar pelo botão).
  - O **Treino** e os **tutoriais** não usam nem gastam o prato (fica guardado para a próxima missão de verdade).
  - No HUB, a **barra "Próxima missão"** no alto mostra os efeitos guardados (ver 3.1). Na missão, os ícones ficam embaixo da stamina (ver 6).
- **Ingredientes** (valores para ajustar testando, em `js/itens.js`):

| Ingrediente | Efeito de cada um no prato |
|---|---|
| 🍖 **Carne de vida** | +30 de vida máxima |
| 🍄 **Cogumelo de força** | +25% de dano |
| 🌿 **Erva de agilidade** | +20% de velocidade e **metade do dano do veneno** (ver 9.5) |

- **Vida máxima:** a missão já começa com a barra cheia na vida nova (ex.: 130 / 130).
- **Status no prato (etapa 17, decisão do dono):** os ingredientes podem **proteger** contra um status (ver 9.5). Por enquanto só a Erva de agilidade (veneno).

## 11. Progressão
1. O jogador derrota um chefe.
2. O chefe deixa **partes incomuns** (drops com chance, não garantidos).
3. O jogador leva as partes para a Oficina.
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
- **Cada arma é uma só:** vai numa mão de cada vez (as de 2 mãos ocupam as duas). Para ter o mesmo facão nas duas mãos, o Ferreiro forja dois. Os dois **facões iniciais** existem sempre.
- **Dano:** dano base × (1 + bônus da raridade + 10% por nível). Bônus: comum 0, incomum +20%, rara +40%.

| Arma | Mãos | Dano base | Tipo de dano | Durabilidade | Para forjar | Partes nas melhorias |
|---|---|---|---|---|---|---|
| 🔪 Facão | 1 | 40 | cortante | 150 | (já vem) | só sucata |
| 🗡️ Facão do Capelobo | 1 | 55 | cortante | 180 | 2 Garras do Capelobo | garra |
| ⚔️ Espadão | 2 | 70 | cortante | 160 | 6 sucatas | só sucata |
| 🔫 Pistola de pederneira | 1 | 35 (tiro 2,5x) | contundente (tiro perfurante) | 120 | 4 sucatas | só sucata |
| 💣 Canhão-tacape | 2 | 65 (tiro 3x, em área) | contundente | 160 | 8 sucatas | só sucata |

- **Visual (low poly, ver MODELAGEM.md):** Espadão como um facão gigante (etapa 16.11): lâmina de aço de um fio só, que alarga perto da ponta, guarda de latão em anel e cabo longo de madeira; Pistola de pederneira do século XVII (grande, 1,4x o tamanho de antes na etapa 16.10): cano longo de ferro com boca de latão, coronha de madeira por baixo, cabo curvo com pomo de latão, cão e fuzil de ferro, guarda-mato de latão; Canhão de bronze do século XVII, sem cabo (etapa 16.10): cascavel na ponta da culatra, culatra grossa, cano afinando até a boca em tulipa, três reforços em anel e os munhões dos lados.

- **Custo da melhoria para o nível N:** N sucatas + (N ÷ 2, arredondado para cima) partes do chefe. Os facões iniciais pedem só a sucata. Exemplos: +1 = 1 sucata + 1 garra; +4 = 4 sucatas + 2 garras. (O Pelo do Capelobo saiu na versão 0.19.5: o save antigo troca cada 2 pelos por 1 garra.)
- **Visual do Facão do Capelobo:** lâmina de osso mais larga e comprida, com a ponta curvada, três dentes de osso no dorso e cabo enrolado em pelo marrom.
- **Tanques:** dentro dos tanques os personagens aparecem **sem os facões** (não atravessam o vidro). Os facões aparecem quando o personagem sai do tanque.
- **No Ferreiro e no Baú de armas (ver 7):**
  - **Armas novas:** mostra as armas para as quais o jogador tem pelo menos um dos materiais. Tocar mostra o dano, o tipo de dano, as mãos e o custo (com quanto o jogador tem de cada material); **Forjar** gasta os materiais e toca a cutscene (ver 7.1). Depois o Ferreiro lembra de pegar a arma no **Baú de armas**.
  - **Melhorias:** mostra as armas que ainda não estão no nível máximo e para as quais há pelo menos um material. Mostra o dano antes → depois e o custo.
  - **Consertar:** mostra as armas gastas, com a barrinha de durabilidade e o custo em sucata (ver 9.7).
  - **Baú de armas** (nos Tanques): escolher **Mão direita** ou **Mão esquerda** e depois a arma na grade, com o dano, "2 mãos" quando for o caso e a barrinha de durabilidade; **✓** no que está na mão. Tocar equipa na hora e o **personagem mostra a arma** (ver 10.0; o menu some e volta depois). Tocar na arma que já está na mão não mostra nada. Se a arma estava na outra mão, as duas mãos trocam. Uma arma de 2 mãos ocupa as duas; ao trocar uma delas por uma arma de 1 mão, a outra mão pega um facão livre.
- **Save (versão 11):** `armas` (lista com id, tipo, raridade, nível e `durabilidade`), `armaDireita`, `armaEsquerda` e `proximoIdDeArma`. Arma de 2 mãos: `armaDireita` e `armaEsquerda` com o mesmo id. Saves da versão 10 ganham durabilidade cheia; da 9 e antes: mão inicial → Facão e Garras do Capelobo → Facão do Capelobo, com o mesmo nível.

## 12. Mobs pequenos
- São **animais da fauna do bioma** do mapa, na versão sombria e steampunk do jogo [PROPOSTA]. Exemplos: emas e seriemas no Cerrado, cachorros-do-mato na Caatinga, piranhas e capivaras no Pantanal.
- Deixam cair **carne**.
- Comportamento: IA mais simples que a dos chefes, como **máquina de estados**: patrulhar, perseguir, avisar, atacar, recuperar, ficar atordoado, fugir e morrer.
- Os mobs **voltam a aparecer** no lugar de onde vieram um tempo depois de morrer (10 s no mapa de teste) [PROPOSTA].

### Seriema (primeiro mob, Cerrado)
- Ave de pernas e bico vermelhos, topete em pé, cauda comprida e uma **coleira de latão** (toque steampunk). Cerca de 1,25 m: maior que a ave real, para não sumir atrás do jogador.
- **Patrulha** perto de casa (2,5 m). **Vê** o jogador a 5,5 m e **persegue** correndo. Desiste se ele se afastar mais de 9 m.
- **Aviso:** para a 1,7 m, puxa o pescoço para trás, eriça o topete, treme (0,55 s: dá tempo de sair do caminho). Sem "!" em cima dela.
- **Bicada:** bote de 0,6 m para a frente, dano **10**. Depois fica **0,8 s parada de bico baixo**: a hora boa de bater.
- **Levar golpe:** é empurrada, perde o ataque que estava fazendo e fica atordoada 0,35 s.
- **Fuga:** com **35% de vida ou menos** (depois de 2 golpes), corre para longe do jogador (4,6 m/s, um pouco mais lenta que ele) até ficar a 7 m e fica vigiando. Depois de **3,5 s** perde o medo e volta a perseguir; foge **uma vez só** por vida (depois luta até o fim).
- **Vida 120:** 3 golpes.
- **Morte:** cai de lado, some depois de 1 s e deixa **1 carne** no chão.
- Valores [PROPOSTA]: ajustar nos testes. Modelo com ~300 triângulos. Visualizador: `index.html?visualizar=seriema`.

## 12.1 Chefes — IA
Cada chefe é uma **máquina de estados**. Estados base:

- **Patrulhando:** anda pela área dele.
- **Perseguindo:** viu o jogador e vai atrás.
- **Telegrafando:** mostra a postura de preparo antes do ataque (sem marcas nem "!").
- **Atacando:** executa o golpe. Se acerta, empurra o jogador e interrompe o golpe dele.
- **Preso:** depois de certos ataques, uma parte do corpo fica presa no chão. É a janela de vulnerabilidade.
- **Invocando:** chama mobs pequenos para ajudar.
- **Fugindo:** foge quando está com pouca vida e pode ir para outra área do mapa.
- **Derrotado:** animação de morte e drops.

Cada chefe escolhe quais estados usa e com quais ataques.
- **Sem barra de vida do chefe.** O jogador vê a vida dele pelo corpo:
  - **Machucados:** marcas desenhadas no corpo (cortes de garra e hematomas, vermelho vivo com traço preto grosso) vão aparecendo uma a uma conforme ele perde vida, espalhadas pelo corpo todo. Quando ele fica cansado, todas estão à mostra. O Capelobo tem 12.
  - **Cansado (vida abaixo de 15%):** tudo nele fica mais lento (o tempo dele passa a 55%: anda, vira, prepara e ataca mais devagar). Fica mais curvado, com a cabeça e os braços caídos, o peito subindo e descendo rápido, e **ofega**: solta uma nuvenzinha branca de bafo pela boca a cada respiração.
- **Aviso:** todo ataque de chefe tem uma **postura de preparo** (sem marca no chão e sem "!": o jogador lê o corpo do chefe). Perto do fim do preparo ele **trava a direção**: é a hora de sair do caminho.
- **Couro grosso [PROPOSTA]:** fora da janela de vulnerabilidade (preso ou se recuperando de um ataque), o chefe leva só **metade do dano**. Isso faz a janela valer a pena.

## 12.2 Capelobo (primeiro chefe)
- **Visual:** tamanduá-bandeira gigante e monstruoso, andando curvado sobre duas pernas, ~2,7 m. Braços compridos com antebraços enormes, **três garras de osso** gigantes em cada mão, pulseiras de latão, focinho comprido com anel de latão, olhos pequenos que brilham, faixa preta e branca no ombro, crina pálida nas costas e um rabo enorme de bandeira. ~900 triângulos. Visualizador: `index.html?visualizar=capelobo` (o botão de expressão troca as poses de ataque).
- **Vida:** 1500 [PROPOSTA]. Vira devagar e anda mais devagar que o jogador: dá para rodear.
- **Estados:** patrulhando → perseguindo (vê a 9 m) → telegrafando → atacando → preso ou recuperando → perseguindo. Com **metade da vida**, uma vez: **invocando**. Vida zerada: **derrotado**. Sem fuga por enquanto (fica na arena do mapa do Cerrado; a fuga entre áreas fica para depois).
- **Ataques** [PROPOSTA nos valores]:

| Ataque | Quando | Aviso | O que faz | Dano | Depois |
|---|---|---|---|---|---|
| **Garrada cravada** | jogador a até 3 m | 0,85 s: ergue os braços | crava as garras na frente (2 m à frente, raio 1,4 m) | 25 + ☠️ veneno | **preso 2,8 s** (garras no chão, puxando) |
| **Giro de garras** | jogador colado (até 2,4 m) | 0,75 s: fica em pé | gira 2 voltas com os braços abertos (raio 2,9 m) | 20 + ☠️ veneno | tonto 1 s |
| **Língua** | jogador a 3,4–5,2 m | 0,6 s: mira com o focinho, a pontinha da língua aparece | a língua estica 4,6 m em linha reta e volta | 15 | 0,6 s parado |
| **Investida** | jogador a mais de 5,5 m | 0,9 s: abaixa, raspa o pé | corre em linha reta (10 m/s, até 1,3 s); se bater numa pedra ou na borda, para | 20 | tonto 1,4 s |

- Cada ataque tem recarga (garrada 2,5 s, língua 4 s, giro 6 s, investida 7 s) e há 0,5 s entre ataques.
- **Invocando:** fica em pé, urra (câmera treme) e chama **2 seriemas**, uma de cada lado. Elas não voltam depois de mortas.
- **Derrotado:** cai de lado, aparece **"CAPELOBO DERROTADO!"** e deixa as partes, que vão direto para a coleta (com a mostra do item, ver 10.0): **1 Garra do Capelobo** sempre e outra com 50% de chance. As partes vão para o inventário ao voltar ao HUB.

## 13. Mapas
### 13.0 Mapa de teste (provisório)
- Arena pequena para testar o combate, numa **ilha** (água em volta, como todo mapa de missão). Hoje está fora do Quadro de missões (decisão do dono: uma missão só); o Treino era a entrada dele. Botão **Voltar ao HUB** no canto; ao voltar, o jogador aparece no Portão, sem o despertar, e o que coletou vai para o inventário.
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
Savana de árvores retorcidas com casca de ferro oxidado. Cupinzeiros gigantes foram transformados em chaminés de fornalhas mortas. Uma ferrovia a vapor corta o mapa, com vagões tombados virando ninho de mobs. As veredas de buritis em volta de canos vazando são os únicos pontos verdes. Céu alaranjado de fuligem: **skybox** (`js/ceu.js`) pintada uma vez num canvas e posta dentro de um cilindro que acompanha a câmera, com degradê roxo-escuro → laranja, sol baixo, faixas de fumaça e chapadas ao longe no horizonte. A neblina tem a cor do horizonte, então o chão longe se funde com o céu.
- Chefe: **Capelobo** (tamanduá-bandeira + criatura do folclore), com garras enormes que crava no chão e ficam presas. Arma: **garras**. Detalhes em 12.2.

#### 13.1.1 Mapa do Cerrado (etapa 18, `js/mapaDoCerrado.js` e `js/mapaDeGrade.js`)
- **Todo mapa de missão é uma ilha** (decisão do dono): sem paredes em volta; em volta é **água funda na mesma altura do chão e da mesma cor da água funda** dos canais (decisão do dono). O jogador para na beira. O mapa de Treino também virou ilha.
- **Quadriculado de blocos** (decisão do dono): a ilha tem **64 × 64 quadradinhos de 1 m**, e cada quadradinho recebe um **bloco de construção**. O chão mostra o quadriculado. O desenho fica guardado como texto, um símbolo por quadradinho (`js/gradePadraoDoCerrado.js`; linha de cima = norte).
- **Blocos de construção** (decisão do dono: começar pelo básico; a parede saiu, decisão do dono):

| Símbolo | Bloco | Como funciona |
|---|---|---|
| `0` | Chão | altura 0 |
| `1` a `9` | Plataforma 1 a 9 | caixa com 1 a 9 m de altura (capim mais claro quanto mais alta); dá para andar e lutar em cima; só se sobe pela rampa |
| `^` `>` `v` `<` | Rampa | sobe para onde a seta aponta, da altura do quadradinho de trás até a do da frente; várias em fila dividem a subida |
| `c` | Caverna | chão debaixo de um teto; quando o jogador entra, o teto **some** e a luz diminui aos poucos (sem transparência) |
| `.` | Água rasa | **na altura do chão** (decisão do dono); dá para atravessar, mas todos (jogador, seriemas, Capelobo) andam a **75% da velocidade**; cada passo deixa um **anel de água** que abre e some (decisão do dono) |
| `~` | Água funda | **na altura do chão** (decisão do dono); ninguém entra (separa áreas), mas não tapa a vista nem os tiros |

- **Desenho original: o mapa feito pelo dono no editor** (decisão do dono: vale como padrão). Uma ilha cercada de água funda, com praias de água rasa, um planalto de rocha (3) ao norte, degraus de plataformas 1, 2, 4 e 5 ligados por rampas e um lago de água funda ao sul. O jogador chega embaixo à esquerda (8, 59) e o Capelobo fica no meio à esquerda (14, 33).
- **Pontos de jogo** (decisão do dono: configuráveis no editor), guardados junto com o mapa como `[tipo, coluna, linha, andar]` (13.1.2):

| Ponto | Regras |
|---|---|
| Início (J) | só um; colocar de novo muda de lugar |
| Capelobo (C) | só um (o chefe do mapa); colocar de novo muda de lugar |
| Seriema (S) | de 1 a 16 (precisa de pelo menos 1 para a caçada e a coleta de carne) |
| Sucata, Erva, Fungo | até 40 de cada |

  Se um ponto cair numa rampa ou na água funda, ele vai para o quadradinho livre mais perto.
- **Editor de mapa** (decisão do dono: editar pelo celular, dentro do jogo): no **Quadro de missões → 🧱 Editor de mapa**.
  - Vista de cima com o quadriculado e linhas mais grossas nos 16 quadrantes. O toque cai exatamente no quadradinho debaixo do dedo, mesmo quando o painel muda de tamanho (troca de aba). Duas abas embaixo:
    - **🧱 Blocos:** escolhe o bloco e passa o dedo para pintar (o botão do pincel troca entre 1×1, 2×2 e 3×3). Tocar de novo na **Plataforma** sobe o nível (1 → 9 → 1). Tocar de novo na **Rampa** gira a seta.
    - **📍 Pontos:** toca num quadradinho para pôr o ponto escolhido. **Apagar** tira o ponto **mais perto do dedo** (raio de ~2 quadradinhos, maior quando o mapa está afastado); dá para **passar o dedo** apagando vários (menos o início, o Capelobo e a última seriema).
  - Dois dedos arrastam e dão zoom; o modo **Mover** faz um dedo só arrastar.
  - **Desfazer** (até 40 mudanças), **Testar** (entra no mapa sem objetivo; o botão vira "Voltar ao editor").
  - **⋯**: copiar o texto do mapa (para colar no GitHub ou mandar), colar um texto e **voltar ao original**. O texto tem as 64 linhas e, depois de `pontos:`, um ponto por linha (`seriema 40 59`). Colar um texto sem uma das partes mantém a parte atual. Partes `texturas:` de textos antigos são ignoradas.
  - Cada mudança é guardada no celular na hora (`localStorage`, chave `quimera.mapas`, versão 4: andares com blocos, e os pontos), separada dos saves. Mapas da versão 3 viram o andar 0 (13.1.2). Mapas da versão 1 (com parede) são migrados: a parede vira plataforma 3 e entram os pontos originais. **Sem texturas** (decisão do dono: tiradas do jogo todo): tudo é cor chapada; paredes de plataforma em cinza-pedra e de rampa em marrom-terra. Texturas guardadas em mapas antigos são ignoradas. As missões do Cerrado usam o mapa editado.
- **Chão com altura** (`js/terreno.js`): todos que andam (jogador, seriemas, Capelobo) seguem a altura do chão.
  - Para **subir**, degrau maior que 0,45 m não passa: **só se sobe pelas rampas**. Quem bate desliza ao longo da beirada.
  - Para **descer**, dá para **cair de qualquer beirada** (decisão do dono): jogador, seriemas e Capelobo caem com gravidade até o chão de baixo (sem dano de queda por enquanto).
  - **Água funda** ninguém atravessa (regra do bloco, não da altura).
  - **Caminho do Capelobo** (decisão do dono: não tentar atravessar paredes): ao perseguir ou patrulhar, ele segue o caminho pelo chão até o jogador, contornando beiradas e água funda e subindo pelas rampas. Usa uma "onda" de passos sobre o quadriculado, refeita só quando o jogador muda de quadradinho. O caminho é conferido em pedacinhos de 20 cm, para ninguém atravessar um quadradinho num quadro lento.
  - Golpes e ataques não alcançam quem está mais de 1,3 m acima ou abaixo.
  - As seriemas não procuram a rampa: se o jogador sobe, elas ficam embaixo (simples, de propósito).
- **Sem orientação** (decisão do dono): nada de seta nem minimapa.
- **Jogador atrás de algo** (plataforma, rampa, ponte): sem transparência (decisão do dono) e, desde a versão 0.19.4, sem silhueta ou borda: o cenário cobre o jogador.
- **Missões:** a missão do Capelobo acontece aqui. As seriemas do desenho voltam a aparecer como antes.
- **Desempenho:** o 3D (inclusive o chão) desenha só o topo de cada bloco e os lados onde o vizinho é mais baixo, numa malha por cor; só os blocos altos ganham contorno. O mapa todo monta em menos de 0,1 s.
- **Próximos blocos sugeridos** (ainda não feitos): cerca baixa (bloqueia mas dá para atirar por cima), decoração (árvore, buriti, cupinzeiro, pedra, vagão), armadilhas (espinhos, poça de veneno) e caixotes quebráveis.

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
  - Golpes, mordidas, itens soltos, pontos de coleta e o empurrão entre jogador e mobs levam a altura em conta: quem está numa ponte não acerta quem está embaixo.
  - O **Capelobo** continua no andar 0 (decisão do dono: a IA dele vai ser refeita depois).
- **Altura:** sem o limite de 9 m. Um andar pode ter base até 60 m, e um bloco vai até 9 m acima da base (até 69 m).
- **Câmera:** já acompanhava a altura do jogador (suavizada).
- **Sombra** (decisão do dono, essencial para pular entre plataformas): a sombra redonda do jogador fica **no chão embaixo dele**, também no ar e caindo de um andar. Quanto mais alto, menor e mais clara.
- **Pontos de jogo** guardam o andar: `[tipo, coluna, linha, andar]` (sem andar = andar 0). Num andar de cima, o ponto fica no topo do bloco daquele andar (ou no que houver embaixo, se ali for vazio). O Capelobo só pode ficar no andar 0.
- **Editor de mapa:** uma barra nova embaixo dos botões de cima:
  - **🗺** troca o mapa editado (**Cerrado** ou **Treino vertical**).
  - **▼ ▲** trocam de andar; no andar mais alto o ▲ vira **＋** e cria um andar novo 3 m acima do último (até o andar 3). Mapas antigos com mais andares perdem os de cima, e os pontos deles descem para o andar 0.
  - **−1m / +1m** mudam a base do andar escolhido.
  - **⋯ → Apagar este andar** apaga o andar (dá para desfazer); os pontos obrigatórios dele descem para o andar 0.
  - Nos andares de cima a aba Blocos mostra **Vazio, Bloco, Rampa e Ponte**. Os **andares de baixo** aparecem escurecidos por baixo e os **de cima**, como uma sombra clara por cima. Os pontos de outros andares ficam apagadinhos. Pincel e pontos valem para o andar escolhido.
  - **Texto do mapa:** depois do andar 0 (blocos e `pontos:`), cada andar de cima vem como `andar N base B:` com as linhas. Nos pontos, o andar é um 4º número (`erva 14 2 2`).
- **Mapa Treino vertical** (`js/mapaTreinoVertical.js`, 24 × 24 m, sem chefe): no **Quadro de missões** (cartão 🗼; não conta para o desbloqueio) e editável no editor.
  - **Torre de 3 andares** no nordeste: base de pedra de 3 m com rampa; o 2º andar (base 3 m) e o 3º (base 6 m) com rampas por fora; topo a 9 m com uma **Erva**.
  - Do topo sai uma **passarela alta** (blocos de 3 m no andar 2, topo a 9 m) até uma plataforma no ar com **Sucata**, em cima do caminho.
  - Uma **ponte** (andar 1) passa por cima de um **caminho de terra** entre duas plataformas de 3 m, com Sucata embaixo dela.
  - **Mirante a 12 m** (andar 3, base 9 m): da plataforma no ar da passarela, duas rampas sobem para o sul até um bloco de 3 m flutuando bem alto, com um **Fungo**. É o ponto mais alto do mapa.
  - **Degraus flutuantes** (1, 2, 3 e 4 m acima da base de 3 m) com vãos entre eles: escale ou use o ataque pesado para pular. Um **Fungo** fica no mais alto.
  - 2 seriemas no chão.
- **Desempenho no celular** (avisado ao dono): sem transparência no cenário, o que mais pesa são os triângulos a mais (cada bloco no ar tem fundo e lados); a colisão continua barata (uma pilha pequena por quadradinho). O editor desenha os outros andares como uma imagem pequena (1 pixel por quadradinho), refeita só ao trocar de andar. Cada andar guardado ocupa ~8 KB no celular.

**Caatinga — "Sertão de Latão"**
Chão rachado, mandacarus com espinhos de metal e açudes secos com bombas d'água paradas. Vilas de pedra com moinhos de vento enferrujados que giram sozinhos e rangem. O calor distorce o horizonte e luzes-fantasma vagam pelas ruínas.
- Chefe: **Mula-sem-cabeça** com carapaça de tatu-bola, labareda no lugar da cabeça e ferraduras em brasa. Rola como tatu e pisoteia. Causa **fogo**. Arma: **martelo-ferradura**.

**Pantanal — "Alagado das Dragas"**
Planície alagada com palafitas de cobre e passarelas quebradas. Dragas a vapor gigantes estão encalhadas na lama e tuiuiús fizeram ninho em guindastes. A água esconde partes do caminho.
- Chefe: **Minhocão** com cabeça e couro de jacaré. Mergulha na lama e emerge embaixo do jogador, e a mandíbula fica presa no chão depois do bote. Causa **veneno** (lama podre). Arma: **mandíbula**.

**Pampa — "Campos do Minuano"**
Campo aberto sem fim de capim cinza, varrido por um vento gelado que nunca para. Estâncias abandonadas e charqueadas industriais em ruínas, com cata-ventos gigantes, cercas de arame retorcido e lampiões a gás que acendem sozinhos na neblina. Ossadas de gado gigantes formam arcos pelo caminho.
- Chefe: **Boitatá**, serpente colossal de fogo azul com chifres de boi crioulo e olhos que brilham como faróis. Faz rastros de fogo no capim e enrola o corpo em volta da arena. Causa **fogo**. Arma: **chicote flamejante**.

**Mata Atlântica — "Serra da Névoa"**
Encostas íngremes cobertas de neblina permanente. Uma cidade industrial pendurada na serra, com bondinhos e funiculares despencados, igrejas com órgãos a vapor que tocam sozinhos e turbinas engolidas por cachoeiras. Bromélias soltam um brilho místico no escuro.
- Chefe: **Curupira-onça**, com corpo de onça-pintada, crina de fogo e pés virados para trás. As pegadas enganam o jogador sobre de onde ele vem. Causa **paralisia** (rugido). Arma: **lâminas de presa**.

**Mata Amazônica — "Seringal de Ferro"**
Floresta colossal engolindo uma cidade-fábrica da era da borracha. Teatros e mansões viraram ruínas cobertas de raízes. Dirigíveis caídos estão presos nas copas, e há rios escuros com rodas d'água gigantes.
- Chefe: **Mapinguari** com corpo de preguiça-gigante, um olho só e a boca na barriga. Lento, devastador e invoca mobs. Causa **paralisia** (urro). Arma: **punho de garra pesada**.

## 14. Perguntas em aberto
- O que os NPCs falam: por enquanto, frases fixas sorteadas (ver 7). Mais tarde: mudar conforme o progresso?
- Nomes próprios e arte final dos NPCs do HUB (hoje são só o ofício: Ferreiro, Cozinheiro...).
- Lista de mobs de cada bioma. (Cerrado: seriema já feita; os outros ainda em aberto.)
- Nomes e lista de materiais (metais, ervas, fungos) de cada bioma.

## 15. Save (dados mínimos)
- Nome do personagem e aparência
- Tempo jogado
- Tutorial visto (sim/não)
- Missões completas (`missoesCompletas`: lista com o id de cada missão completada; a dificuldade liberada é calculada a partir dela). Save versão 4.
- Mapas liberados (vêm das dificuldades liberadas)
- Inventário de partes de chefes e itens de coleta
- Prato comido para a próxima missão (`efeitosDaProximaMissao`: os ids dos até 3 ingredientes). Save versão 10: as comidas antigas guardadas viraram o ingrediente principal delas (Carne assada e Ensopado → carne, Espetinho → fungo, Suco → erva).
- NPCs liberados (`npcsLiberados`, ver 3.2). Save versão 8.
- Armas forjadas (raridade, nível de melhoria e durabilidade de cada uma) e armas equipadas (mão direita e esquerda; a de 2 mãos nas duas). Save versão 11 (durabilidade); na versão 10 a Costureira e o Armário de braços saíram da lista de NPCs liberados.
