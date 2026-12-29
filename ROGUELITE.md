# yoink! — Plano do roguelite

> **Este arquivo manda** sobre a estrutura do jogo daqui para frente. O GDD.md continua valendo para o que já existe (controles, captura, bichos, câmera, sons). Se os dois discordarem, vale este.
> **[PROPOSTA]** = sugestão que pode mudar depois de testar. **[A DEFINIR]** = perguntar ao dono, não inventar.

## 1. Ideia geral
- **Nome:** yoink! (o nome Quimera saiu).
- **Gênero:** roguelite de ação 3D, low poly, em retrato, com partidas de **cerca de 5 minutos** [PROPOSTA], uma por bioma.
- **História:** o Kraken separou o macaquinho da macaquinha. No fim de cada ilha ele a encontra, e o Kraken a leva para a próxima (versão 1.1.34).
- **Diferencial:** **capturar os bichos do mar e usar o poder deles** como arma ou montaria. Toda habilidade, chefe e recompensa deve valorizar a captura.

## 2. A partida
Desde a versão 1.1.29 (pedido do dono; GDD 9.1.29) **cada bioma é uma partida**, escolhida no hub.
1. No hub, à direita da Casa, ficam as ilhas lado a lado: **Tropical → Vulcânica → Gelo → Abismo → Navio**. Só a Tropical começa liberada; **completar uma libera a próxima**.
2. O jogador toca numa ilha liberada e passa por **3 ilhas de bichos, com 1 onda cada**, de 1 a 5 bichos (versão 1.1.43, pedido do dono; GDD 9.1.43).
3. Um caminho só leva à **ilha do chefe**. Vencido pela primeira vez, sobe a ilha da macaquinha: os dois se encontram e o Kraken a leva (GDD 9.1.34). Depois, volta ao hub com a próxima ilha liberada.
4. O **Navio** (Cemitério de navios) tem só o **Kraken**. Depois dele sobe a ilha final: o macaquinho anda até a macaquinha e a cena começa sozinha (GDD 9.1.0).
5. Perdendo, volta ao hub e recomeça só aquela ilha.

Entre uma ilha de bichos e outra sobem **duas passagens, cada uma com um prêmio na placa** e na apresentação delas: moedas, conchas, mais vida ou golpe mais forte (só na partida), cura ou bolha. O jogador escolhe a passagem e ganha o prêmio **ao vencer** a ilha dela (GDD 9.1.5).

| Trecho | Tempo-alvo [PROPOSTA] |
|---|---|
| Cada onda curta (3 por partida) | 30 s |
| Chefe | 45 a 60 s |
| Recompensa e travessia | 15 s |
| Kraken | 2 a 3 min |
| Encontro e volta | 30 s |

O jogo mostra só o tempo **total** da partida (versão 1.0.45, pedido do dono).

## 3. Ilhas e chefes
| Ilha | O que muda no jogo | Chefe | Quando |
|---|---|---|---|
| **Tropical** | ensina o básico; com o Crocodilo, lama que deixa lento | Tamarutaca, sempre; o Crocodilo-marinho é um encontro raro no lugar de uma onda (versão 1.1.28), e o Baiacu-ancião também (4.9) | já liberada |
| **Vulcânica** | blocos que cospem fogo | Moreia | depois da Tropical |
| **Gelo** | chão que escorrega | Foca-leopardo | depois da Vulcânica |
| **Abismo** | penumbra; plantas que acendem com um golpe | Tamboril | depois do Gelo |
| **Cemitério de navios** | convés que se quebra e volta | **Kraken** (fixo, final) | depois do Abismo |

**Cada ilha de luta é sorteada** (versão 1.1.8, pedido do dono; GDD 9.1.8): montada com blocos, com forma, pedras e armadilhas diferentes a cada vez, sempre com caminho livre. Armadilhas: espinhos (Tropical), blocos de fogo (Vulcânica), gelo fino (Gelo) e anêmonas (Abismo). Elas machucam também os bichos (versão 1.1.38; GDD 9.1.38). A ilha do chefe é inteira e não tem armadilhas.

O **Recife de coral** (com o Peixe-leão) e o **Mangue** saíram na versão 1.1.7 (pedido do dono; GDD 9.1.7).

## 4. Chefes: regras gerais
- São **criaturas do mar malignas**. Não viram personagens. Desde a versão 1.2.6 (pedido do dono) chefes e bichos **podem ser sobrenaturais** (rosto no fogo de um poço, escafandro vazio que anda); antes não podiam.
- **Visual:** olhos pequenos e semicerrados, sobrancelha pesada, sorriso torto com dentes demais; corpo curvado e assimétrico, com cicatrizes e redes velhas presas (sem arpões e sem feridas abertas desde a versão 1.0.69); cores vivas, as dos arquivos do dono (desde a versão 1.0.70; antes eram tons escuros e sujos). Sem sangue exagerado.
- **Visual abissal** (versão 1.2.7, pedido do dono; GDD 9.2.7; vale mais que a linha de cima): Tamarutaca, Moreia, Foca-leopardo e Tamboril têm modelos novos, com contorno preto, e o corpo se transforma na passagem para a 2ª fase.
- **Atitude:** provocam na apresentação, encaram o jogador e riem quando acertam.
- **Aviso antes de todo ataque**, lido pela postura do corpo.
- **Bichos no mapa** (versão 1.2.6, pedido do dono; GDD 9.2.6): **três por ilha**, só dela: um que solta um jato de água, um que sopra bolhas de um lado ao outro e um que voa e gira soltando gotas de tinta que cegam por 3 segundos. Na luta do Kraken, os três do navio pulam do mar.
- **Ciclo:** ele perde vida a luta toda e ataca o tempo todo. **Nunca fica tonto** nem leva dano em dobro (versão 1.0.83, pedido do dono; ficava desde a 1.0.55). Depois de cada ataque fica **2 s parado** (versão 1.0.84, pedido do dono).
- **3 fases** em todos os chefes, cada uma um pedaço da barra: na 2ª, mais rápido e com os ataques marcados "fase 2"; na 3ª, um golpe novo. Lista no GDD 9.0.57.
- **Caretas** exageradas a cada golpe: a cara vira de um lado para o outro e os olhos saltam.
- **Música:** a mesma do resto do jogo (versão 1.1.14; GDD 9.1.14).
- **Soltam bichos** durante a luta, para sempre haver o que capturar.
- **O bicho capturado é a melhor arma contra o chefe.** O tapa tira só 3 (versão 1.1.37, pedido do dono; GDD 9.1.37). Arremessado, causa mais dano que golpeando: **sempre machuca** (4) e, com o chefe na frente, vai nele mesmo com outros bichos no caminho (versão 1.0.71, pedido do dono). Só não chega na Moreia dentro do buraco nem no Kraken fora de alcance; o Crocodilo na lama leva quando os olhos aparecem.
- **Final:** o golpe que zera a vida já joga o chefe no mar (sem yoink desde a versão 1.0.30).

### 4.0 Chuva de tiros do mar (versão 1.0.36, pedido do dono: "elementos de bullet hell")
Muitos tiros **lentos e bem visíveis**, em leques, rodas e espirais, com vãos por onde se passa. Vale para todo chefe, o de agora e os próximos, e desde a versão 1.0.42 para **todos os bichos** (desenho de cada um no GDD 9.0.41):
- **O tiro é do bicho que atira:** cone de vapor (Tamarutaca, branco), brasa (Moreia, vermelho-alaranjado), caco de gelo e bola de neve (Foca-leopardo, azuis), bolinha de luz (Tamboril, verde-limão), bola de lama (Crocodilo-marinho, marrom-alaranjada).
- **Justo:** sempre com aviso antes; de 60 pontos de vida, cada tiro de bicho, do mar ou de chefe tira **6** e o golpe físico do chefe tira **12** (versão 1.1.23, pedido do dono: os do chefe tiravam o dobro) e **nenhum golpe derruba o bicho da mão** (versão 1.0.81); a área que machuca é menor que o desenho.
- **Defesas:** passar pelos vãos, pular ou subir em algo, ou ficar atrás de pedra ou coqueiro.
- **A bomba do jogo é o bicho:** acertar um bicho jogado no chefe **estoura todos os tiros da tela**, também os que caem do céu, as bolotas de veneno e a onda grande do soco-canhão. Um anel claro sai do chefe e cada tiro estoura quando ele passa; os tiros param de machucar na hora (versão 1.0.71; `js/estouroDosTiros.js`).

**Vida e força:** iguais para todos os chefes, pela **posição** da ilha na partida: vida **104, 116, 128 e 140** nas ilhas 1 a 4 (versão 1.0.71, pedido do dono: 50% a mais que os 69, 77, 85 e 93 da 1.0.55); velocidade normal até a ilha 3 e +10% na 4. **Desde a versão 1.1.5** (pedido do dono) a vida é o dobro, e desde a 1.1.6 foi 624, 732 e 840 nos 3 temas (624, 680, 740 e 800 desde a 1.1.29; Kraken, 880), com o dano das partes também maior (GDD 9.1.4 e 9.1.5). Assim, qualquer um pode vir primeiro.
- **Versão 1.0.50 (pedido do dono):** cada chefe tem um grande desenho de tiros na fase final, os bichos têm um segundo desenho da ilha 3 em diante, e o mar solta fileiras de bolhas durante a onda da ilha 2 em diante. Lista no GDD 9.0.50.

> **Desde a versão 1.0.57** vale o GDD 9.0.57 (ciclo, 3 fases, e o bicho jogado não cancela mais ataques). Onde os textos abaixo discordarem, ele manda.

> **Tontura:** saiu na versão 1.0.83 (GDD 9.0.83).

### 4.1 Tamarutaca (Tropical)
Camarão boxeador do tamanho de 3 macaquinhos, com luvas naturais enormes e carapaça escura com restos de cor.

**4 ataques** (versão 1.1.24, pedido do dono; GDD 9.1.24), todos desde a fase 1:

| Ataque | Tipo | Aviso | Efeito |
|---|---|---|---|
| **Investida** | físico, arrancada | abaixa a cabeça e raspa a areia | corre em linha reta, envolvida pelo vapor; depois fica **atordoada** por 3,5 s |
| **Um-dois** | físico, curto alcance | ergue as luvas e balança | 2 socos rápidos para a frente, sem onda |
| **Rajada de socos** | tiros | leva as duas luvas para trás e treme | soca varrendo de um lado para o outro; um soco, uma onda de choque |
| **Chuva de socos** | tiros | agacha e olha para o céu | soca para cima e as ondas caem em volta do jogador, cada uma numa sombra que cresce |

- **Escolha** (versão 1.2.3, pedido do dono): com o jogador a até 3 m, sempre o um-dois; mais longe, investida, rajada ou chuva, sem repetir o anterior.
- **O tapa tira só 3** (versão 1.1.37, pedido do dono). Golpe com o bicho vale 2; bicho arremessado vale 4.
- **Fases:** a rajada tem 14 socos na fase 1, 21 na 2 e 28 na 3; a chuva, 14, 20 e 26.
- **Bichos:** quando não houver nenhum solto nem na mão, 3 pulam do mar depois de 4 s. Enquanto o chefe luta, no máximo 2 deles atacam por vez.

### 4.2 Moreia (Vulcânica) — feita na R3, versão 1.0.33
Enguia comprida e suja, com cicatrizes, dentes demais e um anzol velho no lábio. Vive em **5 buracos** na rocha. O buraco de onde ela vai sair **sempre avisa** (pedrinhas tremendo, fumaça e um clarão, 0,75 s).

| Ataque | Aviso | Efeito | Hora de bater |
|---|---|---|---|
| **Bote** | sai, recua a cabeça e treme | se lança em linha reta e morde (até 6 m; pedra no caminho segura) | fica **esticada** 2 s |
| **Rabada** | a cabeça ri longe e o rabo sai de outro buraco, balançando num anel laranja | varre uma volta inteira; é preciso **pular** | a cabeça fica para fora |
| **Caçada** (fase 2) | 3 buracos avisam em sequência | 3 botes, na mesma ordem | depois do 3º bote |

- Cada acerto dela tira 4 (2 até a 1.0.78).
- **Dentro do buraco** o tapa não acerta. O bicho jogado também não (só se ela entrar no buraco com ele já no ar).
- **Sem chão que esquenta:** as rachaduras de lava saíram na versão 1.1.38 (pedido do dono). O perigo do chão são os blocos de fogo, só nas ilhas de onda.
- **Brasas** (versão 1.0.36): ao sair do buraco para o bote, uma roda de 6 brasas (8 na fase 2; 4 em cada bote da caçada). Na fase 2, a cabeça cospe um caracol de brasas enquanto o rabo varre.

### 4.3 Kraken gigante (Cemitério de navios) — refeito na versão 1.2.8 (pedido do dono)
A cabeça é um morro no mar, atrás do navio, longe do tapa; os **8 tentáculos** são soltos, em volta do convés. Vida **880** em **3 fases** iguais, e em cada uma a cabeça sai mais da água. Sem onda antes. Números no GDD 9.2.8.
- **Quem o fere:** o **bicho arremessado** (na cabeça ou num tentáculo) e qualquer golpe no **tentáculo preso**: depois de bater ele fica um instante deitado no convés.
- **Os bichos** pulam do mar.
- **Quando ele chega**, arranca as tábuas de fora: a luta é numa arena de 10 por 8 metros. Derrotado, ele afunda e o convés volta inteiro.

| Golpe | Fases | Aviso | O que faz | Saída |
|---|---|---|---|---|
| **Faixas** | 1 a 3 | filas do convés piscam | os tentáculos batem nelas, em 3 levas | ir para uma fila apagada |
| **Peteleco** | 1 a 3 | um tentáculo deita de lado e a beira pisca | varre a beira e joga longe | ficar longe dele |
| **Entulho** | 1 a 3 | marcas redondas | 9 barris; 3 deles miram o jogador | sair da marca |
| **Olhar** | 2 e 3 | os olhos acendem | dois raios riscam o chão, e o risco explode em cristais | sair do risco |
| **Abraço** | 2 e 3 | faixas de lado a lado | tentáculos dos dois lados, em 3 levas | ir para uma faixa apagada |
| **Vagalhão** | 3 | ele se debruça | 3 ondas, cada uma com um vão | passar pelo vão |
| **Quebrar o navio** | 3 | o convés pisca; anéis dourados no que fica | sobram 3 pedaços e passam 2 rodas de água | ir para um pedaço e pular as rodas |

### 4.4 Chefes das ilhas que aparecem depois
Tamboril (Abismo): 4.7. A ilha é liberada ao completar o Gelo (versão 1.1.29).

### 4.5 Peixe-leão
Saiu na versão 1.1.7, com o Recife (pedido do dono).

### 4.6 Foca-leopardo (Gelo) — feita na R5, versão 1.0.37
Comprida, cinza-escura e manchada, com uma bocarra de cobra, cicatrizes e um trapo de rede no rabo.

| Ataque | Aviso | Efeito |
|---|---|---|
| **Deslize** | deita de barriga e recua | desliza reto e **ricocheteia** nos blocos e na beira, 2 vezes; na fase 2 cada batida solta 5 cacos |
| **Mordida** (de perto) | ergue o pescoço | bote curto para a frente |
| **Sopro de gelo** | enche o peito | 3 rajadas de 5, 4 e 5 cacos em leque (4 na fase 2), uma pelos vãos da outra |
| **Rabada na neve** | levanta o rabo | 2 rodas de 8 bolas de neve (3 na fase 2) que fazem curva |
| **Estalactites** (fase 2) | urra para o alto | 9 caem onde há sombra no chão e soltam 3 cacos cada; metade mira o jogador |

- **A ilha:** neve em volta de **blocos de gelo liso, onde se escorrega** (demora para arrancar, virar e parar), pedras de gelo que quebram com 3 golpes, até 3 colunas de gelo (lugares sorteados desde a versão 1.1.8), mar azul-escuro e neve caindo. Na neve da beira e em cima dos blocos não escorrega.

### 4.7 Tamboril (Abismo) — feito na R12, versão 1.0.47
Peixe roxo-escuro que é quase só bocarra, com uma luz verde pendurada na testa, um peixe meio engolido e parasitas grudados na barriga.

| Ataque | Aviso | Efeito |
|---|---|---|
| **Isca** | apaga e some; volta parecendo uma planta da ilha | quem chega perto leva uma mordida (os olhos abrem antes) |
| **Bote** | a luz pisca | avança reto; na fase 2, dois seguidos |
| **Roda de luzes** | ergue a frente | bolinhas brilhantes para todos os lados |
| **Apagão** (fase 2) | tudo escurece | 5 luzes em volta; a verdadeira tem olhos e dentes |


### 4.8 Crocodilo-marinho (encontro raro na Tropical desde a versão 1.1.28) — feito na R12, versão 1.0.48
Enorme e velho, cor de lodo, com cicatrizes, cracas e dentes de todos os tamanhos.

| Ataque | Aviso | Efeito |
|---|---|---|
| **Emboscada** | some na lama; bolhas, um anel e dois olhos aparecem numa poça | salta dali de boca aberta; na fase 2, três seguidas |
| **Rabada** | dá as costas e ergue o rabo | leques de 5 e 4 bolas de lama (3 leques na fase 2); de perto, o rabo machuca |
| **Giro da morte** | encolhe de boca aberta e balança | rola em linha reta; se bate numa pedra, para |
| **Chuva de lama** (fase 2) | urra para o alto | 14 bolas caem onde há sombra; metade mira o jogador |

- Um bicho jogado o acerta **até na lama**, quando os olhos aparecem (versão 1.0.71).

### 4.9 Minichefes (encontros raros) — versão 1.2.10, GDD 9.2.10

Um por ilha, no lugar da 2ª ou da 3ª onda em 15% das partidas: **Baiacu-ancião** (Tropical, reveza com o Crocodilo), **Caranguejo-chaminé** (Vulcânica), **Morsa-cega** (Gelo) e **Lula-sombrinha** (Abismo). No Navio, também em 15%, o **Martelo-âncora** luta no convés antes do Kraken, que sobe assim que ele cai (versão 1.2.11, GDD 9.2.11). Uma fase, metade da vida do chefe da ilha [PROPOSTA] e 3 golpes, um deles de perto, que joga longe.

## 5. Habilidades da partida: os bichos capturados
- **Decisão do dono:** cada partida é diferente por causa dos bichos que o jogador captura. As frutas mágicas saíram do plano.
- **Cura na partida só comprando** do Caranguejo-eremita (versão 1.0.85, pedido do dono): nem banana, nem ao vencer o chefe. A Vida extra levanta com metade da barra (versão 1.0.84).
- Próximos passos, um de cada vez, cada um testado pelo dono antes do seguinte:
  1. chefes com mais vida e o bicho arremessado como bomba (feito na versão 1.0.71);
  2. um bicho na mão, cada um com o seu golpe (o vestido saiu na versão 1.1.37, 5.1);
  3. duplas e bichos raros (feito na versão 1.0.73; saíram na 1.0.80, pedido do dono);
  4. teste de estilo realista, só no visualizador.

### 5.1 Bicho na mão (versão 1.0.72; um só desde a 1.1.37, pedido do dono)
- **Combo** (versão 1.1.37, pedido do dono; GDD 9.1.37): 4 golpes e um **giro** que espalha o golpe do bicho da mão. Deslizar para cima depois de um golpe que acertou começa o **combo no ar** (GDD 9.1.26). No ar, deslizar para baixo é o **mergulho**, que também espalha o golpe dele.
- O macaquinho leva **1 bicho**, na mão. As roupas de bicho (touquinhas) saíram na versão 1.1.37.
- **Capturar:** de mão vazia, cada tapa tira 3. O bicho derrotado fica tonto, e o tapa seguinte o pega. **Trocar:** com a mão cheia e fora de um combo, tocar perto de um tonto (2 m) pega ele, e o antigo some.
- **O bicho não gasta e levar golpe não o derruba** (versão 1.0.81): ele só sai da mão jogado, trocado ou quando o jogador perde.

Jogado, qualquer um quica em mais 1 alvo.

Caranguejo, Polvo, Água-viva, Arraia, as duplas e os bichos dourados saíram na versão 1.0.80 (pedido do dono).

## 6. Moedas
| Moeda | Onde ganha | Para que serve | Ao perder |
|---|---|---|---|
| **Moedas** (versão 1.1.5, pedido do dono; no lugar das pérolas) | prêmio de ilha: 5 na de onda, 10 na do chefe | melhorias permanentes na ostra de casa (mais vida, 6 níveis; vida extra, 2 níveis) e as coisas do vendedor | fica |
| **Conchas** (versão 1.1.5) | igual | decoração | fica |

Preços e prêmios: GDD 9.1.5. Os marcos (GDD 9.0.45) são só uma lista de conquistas: não pagam nada.

## 7. Hub
Desde a versão 1.1.30 (pedido do dono; GDD 9.1.30) é a ilha da Casa, com a cabana, a ostra e a garrafa, e à direita a fila de ilhas dos biomas; percorre-se deslizando, e dá para entrar na casa (GDD 9.0.53).

Na primeira vez que o jogador vence certos chefes, solta um **prisioneiro**, que passa a morar no hub (versão 1.0.41; detalhes no GDD 9.0.40) ou a andar pelas ilhas (versão 1.0.59; GDD 9.0.59).

| Morador | Preso com | Função |
|---|---|---|
| **Caranguejo-eremita** | Moreia (versão 1.1.29) | só na ilha do vendedor (versão 1.0.59): troca moedas por Cura ou Bolha (versão 1.0.85; GDD 9.0.85) |

O **Pelicano** e a **Lontra** saíram na versão 1.1.30 (pedido do dono). A decoração se compra no Arrumar do menu.

- **Decoração:** pontos fixos com 2 ou 3 opções cada. Só visual, não dá poder.

## 8. História dos macaquinhos
- Depois de **toda partida**, ganhando ou perdendo, chega um bilhete novo da macaquinha: numa garrafa em casa, que também guarda os lidos.
- **Um encontro por ilha, na primeira vitória** (versão 1.1.34; GDD 9.1.34): Tropical, o tentáculo a leva; Vulcânica, a onda gigante; Gelo, o piquenique roubado; Abismo, ela luta.
- **Final verdadeiro no Navio, na primeira vitória contra o Kraken:** ele volta inteiro, o eremita ajuda e os dois dão juntos o último yoink. Créditos.
- **Depois do final** ela mora na casa dele, deixa os bilhetes ali e, na ilha final, espera com um piquenique. Dá para jogar à vontade.
- Perder não zera os encontros. Detalhes no GDD 9.0.42.

## 9. Aparência
- **Macaquinho mais fofo:** cabeça com quase metade da altura, braços e pernas mais curtos; olhos maiores e mais baixos, com brilho branco; máscara redonda, bochechas rosadas e contorno mais fino no rosto. A macaquinha segue as mesmas proporções.
- **Ilhas** (versão 1.2.9; GDD 9.2.9): cores de fotografia velha, beira reta, horizonte desenhado e peças assombradas (torres, velas, ossos, gelo com bicho dentro). Nenhum rosto no cenário, só um olho escondido por ilha.
- **Moradores:** fofos e redondos. **Chefes:** o oposto, angulosos e malignos.

## 10. Etapas
- [x] R1. Ilha completa: 1 onda curta, Tamarutaca e recompensa. (versão 1.0.28; detalhes no GDD 9.0.26)
- [ ] R2. Habilidades da partida, com os bichos capturados (seção 5).
- [x] R3. Vulcânica com a Moreia.
- [x] R4. Recife de coral com o Peixe-leão. (versão 1.0.36; junto entraram os tiros dos chefes, 4.0)
- [x] R5. Gelo com a Foca-leopardo, e sorteio das ilhas. (versão 1.0.37)
- [x] R6. Cemitério de navios com o Kraken. (versão 1.0.40)
- [x] R7. Pérolas e melhorias permanentes. (versão 1.0.35, adiantada a pedido do dono; GDD 9.0.33)
- [x] R8. Prisioneiros e moradores do hub. (versão 1.0.41; GDD 9.0.40)
- [x] R9. Bilhetes, cenas de chegada e final verdadeiro. (versão 1.0.43; GDD 9.0.42)
- [x] R10. Cocos dourados e decoração do hub. (versão 1.0.46; detalhes no GDD 9.0.45)
- [x] R11. Macaquinhos mais fofos (adiantada). (versão 1.0.44; GDD 9.0.43)
- [x] R12. Abismo com o Tamboril (versão 1.0.47; GDD 9.0.47) e Mangue com o Crocodilo-marinho (versão 1.0.48; GDD 9.0.48).
