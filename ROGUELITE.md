# yoink! — Plano do roguelite

> **Este arquivo manda** sobre a estrutura do jogo daqui para frente. O GDD.md continua valendo para o que já existe (controles, captura, bichos, escalada, câmera, sons). Se os dois discordarem, vale este.
> **[PROPOSTA]** = sugestão que pode mudar depois de testar. **[A DEFINIR]** = perguntar ao dono, não inventar.

## 1. Ideia geral
- **Nome:** yoink! (o nome Quimera saiu).
- **Gênero:** roguelite de ação 3D, low poly, em retrato, com partidas de **cerca de 10 minutos**.
- **História:** o Kraken separou o macaquinho da macaquinha. Ele atravessa as ilhas para reencontrá-la.
- **Diferencial:** **capturar os bichos do mar e usar o poder deles** como arma ou montaria. Toda habilidade, chefe e recompensa deve valorizar a captura.

## 2. A partida
1. Sai do hub (a ilha da cabana).
2. Passa por **4 ilhas**, sem repetir tema. Depois de cada chefe sobem **duas ilhas sorteadas e o jogador escolhe uma** (versão 1.0.49, pedido do dono; GDD 9.0.49); a primeira é só sorteada. Até o jogador vencer a ilha 1 pela primeira vez, ela é sempre a **Tropical**, que ensina o básico.
3. Enfrenta o **Kraken** no **Cemitério de navios**, sempre a última luta.
4. Encontra a macaquinha na ilha final: anda até ela e toca em Conversar (GDD 9.0.77).
5. Ganhando ou perdendo, volta ao hub.

Cada ilha: **uma onda curta → chefe → recompensa → travessia**.

| Trecho | Tempo-alvo [PROPOSTA] |
|---|---|
| Onda curta | 30 s |
| Chefe | 45 a 60 s |
| Recompensa e travessia | 15 s |
| Kraken | 2 a 3 min |
| Encontro e volta | 30 s |

O jogo mostra só o tempo **total** da partida (versão 1.0.45, pedido do dono).

## 3. Ilhas e chefes
| Ilha | O que muda no jogo | Chefe | Quando |
|---|---|---|---|
| **Tropical** | ensina o básico | Tamarutaca | primeiras |
| **Vulcânica** | chão que esquenta | Moreia | primeiras |
| **Recife de coral** | corais que quebram | Peixe-leão | primeiras |
| **Gelo** | chão que escorrega | Foca-leopardo | primeiras |
| **Abismo** | tudo escuro; plantas que acendem com um golpe | Tamboril | depois da 1ª chegada |
| **Mangue** | lama que deixa lento; raízes firmes | Crocodilo-marinho | depois da 1ª chegada |
| **Cemitério de navios** | convés que se quebra | **Kraken** (fixo, final) | depois das 4 primeiras |

## 4. Chefes: regras gerais
- São **criaturas do mar malignas**, nunca sobrenaturais (sem maldição, fumaça mágica ou possessão). Não viram personagens.
- **Visual:** olhos pequenos e semicerrados, sobrancelha pesada, sorriso torto com dentes demais; corpo curvado e assimétrico, com cicatrizes e redes velhas presas (sem arpões e sem feridas abertas desde a versão 1.0.69); cores vivas, as dos arquivos do dono (desde a versão 1.0.70; antes eram tons escuros e sujos). Sem sangue exagerado.
- **Atitude:** provocam na apresentação, encaram o jogador e riem quando acertam.
- **Aviso antes de todo ataque**, lido pela postura do corpo.
- **Bichos no mapa (versão 1.0.72, pedido do dono):** peixe, caranguejo, polvo, água-viva e arraia. Cada partida **sorteia 2 tipos por ilha**, na onda e na luta com o chefe; até a ilha 3 os 5 já apareceram. No Kraken, um dos 2 é sempre o polvo.
- **Ciclo:** ele perde vida a luta toda (versão 1.0.64, pedido do dono: saiu a invencibilidade da 1.0.57); depois de 2 ou 3 golpes, o último sempre **físico** (com o corpo; versão 1.0.60, GDD 9.0.60), fica **tonto 4 s**, e aí tudo vale o dobro. Os tiros que já soltou continuam voando. O Kraken também, desde a 1.0.58.
- **3 fases** nos chefes das ilhas (o Kraken tem 5, ver 4.3), cada uma um pedaço da barra: na 2ª, mais rápido e com os ataques marcados "fase 2"; na 3ª, um golpe novo. Lista no GDD 9.0.57.
- **Caretas** exageradas a cada golpe: a cara vira de um lado para o outro e os olhos saltam.
- **Música própria** para cada chefe, mais rápida e cheia a cada fase (versão 1.0.47; GDD 9.0.46).
- **Soltam bichos** durante a luta, para sempre haver o que capturar.
- **O bicho capturado é a única arma contra o chefe** (versão 1.0.34, decisão do dono: o tapa não dá dano). Arremessado, causa mais dano que golpeando: **sempre machuca** (4; 8 se ele estiver tonto) e, com o chefe na frente, vai nele mesmo com outros bichos no caminho (versão 1.0.71, pedido do dono). Só não chega na Moreia dentro do buraco nem no Kraken fora de alcance; o Crocodilo na lama leva quando os olhos aparecem.
- **Final:** o golpe que zera a vida já joga o chefe no mar (sem yoink desde a versão 1.0.30).

### 4.0 Chuva de tiros do mar (versão 1.0.36, pedido do dono: "elementos de bullet hell")
Muitos tiros **lentos e bem visíveis**, em leques, rodas e espirais, com vãos por onde se passa. Vale para todo chefe, o de agora e os próximos, e desde a versão 1.0.42 para **todos os bichos** (desenho de cada um no GDD 9.0.41):
- **O tiro é do bicho que atira:** espinho com veneno (Peixe-leão, roxo), onda de areia (Tamarutaca, rente ao chão), brasa (Moreia, vermelho-alaranjado), tinta (polvo, azul), faísca (água-viva, amarela), caco de gelo e bola de neve (Foca-leopardo, azuis), bolinha de luz (Tamboril, verde-limão), bola de lama (Crocodilo-marinho, marrom-alaranjada).
- **Justo:** sempre com aviso antes; cada tiro de bicho ou do mar tira **1** da barra e cada tiro de chefe, **2** (1 até a 1.0.78); o golpe do chefe tira **4** (2 até a 1.0.78) e **não derruba o bicho da mão**; a área que machuca é menor que o desenho.
- **Defesas:** passar pelos vãos, pular ou subir em algo, ou ficar atrás de pedra, coqueiro ou coral.
- **A bomba do jogo é o bicho:** acertar um bicho jogado no chefe **estoura todos os tiros da tela**, também os que caem do céu, as bolotas de veneno e a onda grande do soco-canhão. Um anel claro sai do chefe e cada tiro estoura quando ele passa; os tiros param de machucar na hora (versão 1.0.71; `js/estouroDosTiros.js`).

**Vida e força:** iguais para todos os chefes, pela **posição** da ilha na partida: vida **104, 116, 128 e 140** nas ilhas 1 a 4 (versão 1.0.71, pedido do dono: 50% a mais que os 69, 77, 85 e 93 da 1.0.55); velocidade normal até a ilha 3 e +10% na 4. Assim, qualquer um pode vir primeiro.
- **Versão 1.0.50 (pedido do dono):** cada chefe tem um grande desenho de tiros na fase final, os bichos têm um segundo desenho da ilha 3 em diante, e o mar solta fileiras de bolhas durante a onda da ilha 2 em diante. Lista no GDD 9.0.50.

> **Desde a versão 1.0.57** vale o GDD 9.0.57 (ciclo, 3 fases, e o bicho jogado não cancela mais ataques). Onde os textos abaixo discordarem, ele manda.

> **Tontura:** 4 s, depois de um golpe físico, levando o dobro (GDD 9.0.60).

### 4.1 Tamarutaca (Tropical)
Camarão boxeador do tamanho de 3 macaquinhos, com luvas naturais enormes e carapaça escura com restos de cor.

| Ataque | Aviso | Efeito | Abertura |
|---|---|---|---|
| **Um-dois** | ergue as luvas e balança | 2 socos rápidos para a frente, uma onda pequena cada | curta |
| **Soco-canhão** | socos rápidos; depois recua um braço e treme | soco forte com onda grande em linha reta | a luva fica presa na areia; depois, **tonta** |
| **Investida** | abaixa a cabeça e raspa a areia | corre em linha reta; se frear sem bater, dá 1 soco | se bater em pedra ou coqueiro, fica **tonta** 3 s |
| **Terremoto** (fase 2) | levanta as duas luvas | bate no chão; anel de areia que se pula; depois 8 socos girando | **tonta** |

- **O tapa não dá dano** (decisão do dono). Golpe com o bicho vale 2; bicho arremessado vale 4.
- **Um soco, uma onda** (versão 1.0.66, pedido do dono; GDD 9.0.66): os tiros dela são ondas de areia pequenas, como a do soco-canhão, e cada uma sai de um soco. Dá para pular por cima. O um-dois solta 2; o soco-canhão vem depois de 2 socos rápidos (3 da fase 2 em diante); a investida que freia sem bater termina com 1; depois do anel do terremoto ela gira dando 8.
- **Paredão** (fase 2; agachada, de braços abertos): soca de um lado para o outro montando um muro com um buraco, e o empurra; 3 vezes. **Temporal de socos** (fase 3; as duas luvas para trás): varre a ilha de um lado para o outro, 24 socos.
- **Bichos:** quando não houver nenhum solto nem na mão, 3 pulam do mar depois de 4 s. Enquanto o chefe luta, no máximo 2 deles atacam por vez.

### 4.2 Moreia (Vulcânica) — feita na R3, versão 1.0.33
Enguia comprida e suja, com cicatrizes, dentes demais e um anzol velho no lábio. Vive em **5 buracos** na rocha. O buraco de onde ela vai sair **sempre avisa** (pedrinhas tremendo, fumaça e um clarão, 0,75 s).

| Ataque | Aviso | Efeito | Hora de bater |
|---|---|---|---|
| **Bote** | sai, recua a cabeça e treme | se lança em linha reta e morde (até 6 m; pedra no caminho segura) | fica **esticada e tonta** 2,2 s |
| **Rabada** | a cabeça ri longe e o rabo sai de outro buraco, balançando num anel laranja | varre uma volta inteira; é preciso **pular** | a cabeça fica para fora |
| **Caçada** (fase 2) | 3 buracos avisam em sequência | 3 botes, na mesma ordem | depois do 3º bote |

- Cada acerto dela tira 4 (2 até a 1.0.78). Tonta depois do bote (GDD 9.0.55).
- **Dentro do buraco** o tapa não acerta. O bicho jogado também não (só se ela entrar no buraco com ele já no ar).
- **Chão que esquenta** (ilha toda): 3 das 9 rachaduras de lava piscam 1,2 s e queimam 2 s (2 rachaduras na luta com o chefe). Pisar tira 1 de vida e dá um pulinho; no ar ou em cima de uma pedra não queima.
- **Brasas** (versão 1.0.36): ao sair do buraco para o bote, uma roda de 6 brasas (8 na fase 2; 4 em cada bote da caçada). Na fase 2, a cabeça cospe um caracol de brasas enquanto o rabo varre.

### 4.3 Kraken (Cemitério de navios) — feito na R6, versão 1.0.40
Luta no convés de um navio quebrado, sempre a ilha 5, sem onda antes. Vida **180** em **5 fases** (60 + 4 de 30; versão 1.0.71, pedido do dono; eram 120). Da fase 2 em diante vale o ciclo dos outros chefes: depois de cada ataque de tiros dá uma **cabeçada** (versão 1.0.60) e fica **de cara no convés, tonto por 5 s**. Números no GDD 9.0.58 e 9.0.60.
1. **Tentáculos** (4, com 15 de vida cada): uma sombra vermelha avisa por 1 s; batem no convés, espirram 6 tiros de nanquim para os lados e ficam **presos 4,6 s**. Só preso leva golpe. Sem vida, fica tonto e o **toque o arranca**.
2. **Cabeça:** sobe do mar ao norte do navio.
3. **Convés:** quebra os dois lados do navio, um por vez.
4. **Escuridão:** cospe tinta no céu e fica noite; só se vê em volta do macaquinho, do Kraken e das bombas.
5. **Fúria final:** volta o dia, quebra o fundo do navio e mistura tudo.

| Ataque | Fases | Aviso | Efeito |
|---|---|---|---|
| **Cabeçada** | 2 a 5 | ergue a cabeça; uma sombra vermelha mira o jogador e trava | bate a cara no convés e fica **tonto** |
| **Espiral** | 2 a 5 | incha e joga a cabeça para trás | 2 braços de nanquim que vão e vêm por 2,8 s |
| **Leques** | 2 a 5 | o mesmo | 3 leques de 5, 4 e 5 tiros; o do meio sai pelos vãos |
| **Chuva de nanquim** | 2, 3 e 5 | o mesmo | 8 gotas caem onde há sombra; metade mira o jogador |
| **Polvinhos** | 2 a 5 | o mesmo | cospe 2, só com poucos bichos no convés |
| **Quebra do convés** | 3 e 5 | o pedaço pisca em vermelho por 2,1 s | o pedaço cai; quem estiver nele leva o golpe e volta para o meio |
| **Cortinas de nanquim** | 3 e 5 | o mar espirra dos dois lados | filas de tiros cruzam o convés |
| **Bombas de tinta** | 4 | uma luz acende no chão | 7 gotas; cada uma estoura em 5 tiros |
| **Cotos furiosos** | 5 | o mar espirra no lugar do próximo | leques que saem de onde os tentáculos foram arrancados |

- Prêmio: 1 pérola na primeira vitória.

### 4.4 Chefes das ilhas que aparecem depois
Tamboril (Abismo): 4.7. Crocodilo-marinho (Mangue): 4.8. As duas ilhas entram no sorteio depois da 1ª chegada até a macaquinha.

### 4.5 Peixe-leão (Recife de coral) — feito na R4, versão 1.0.36
Peixe grande, listrado, escuro e sujo, com um leque de espinhos venenosos nas costas. Na areia, se arrasta apoiado nas nadadeiras. É o chefe da **chuva de tiros** (4.0).

| Ataque | Aviso | Efeito |
|---|---|---|
| **Leque** | abre os espinhos como um pavão | 2 rajadas de 5 e 4 espinhos (fase 2: 3 rajadas de 6, 5 e 6); a segunda vem pelos vãos da primeira |
| **Roda** | encolhe rente ao chão | 9 espinhos para todos os lados, 2 vezes (3 na fase 2) |
| **Investida** | achata, dobra as nadadeiras e balança o rabo | nada em linha reta e **quebra os corais**; na fase 2 solta espinhos para os lados |
| **Veneno** | ergue a frente | cospe 3 bolotas; onde caem, uma mancha roxa machuca por 5 s |
| **Chuva de espinhos** (fase 2) | espinhos apontados para o alto | 14 espinhos caem onde há sombra no chão; metade mira o jogador |
| **Espiral** (fase 2) | empina com o leque aberto | gira soltando 3 braços de espinhos; anda-se junto com o vão |

- **O recife:** areia clara, mar mais claro e **9 corais** no lugar das pedras. Um coral quebra com **1 golpe** do jogador, com a investida ou com o **3º espinho**; 1 em cada 3, mais ou menos, solta um bicho (se houver menos de 3 na ilha).

### 4.6 Foca-leopardo (Gelo) — feita na R5, versão 1.0.37
Comprida, cinza-escura e manchada, com uma bocarra de cobra, cicatrizes e um trapo de rede no rabo.

| Ataque | Aviso | Efeito |
|---|---|---|
| **Deslize** | deita de barriga e recua | desliza reto e **ricocheteia** nos blocos e na beira, 2 vezes; na fase 2 cada batida solta 5 cacos |
| **Mordida** (de perto) | ergue o pescoço | bote curto para a frente |
| **Sopro de gelo** | enche o peito | 3 rajadas de 5, 4 e 5 cacos em leque (4 na fase 2), uma pelos vãos da outra |
| **Rabada na neve** | levanta o rabo | 2 rodas de 8 bolas de neve (3 na fase 2) que fazem curva |
| **Estalactites** (fase 2) | urra para o alto | 9 caem onde há sombra no chão e soltam 3 cacos cada; metade mira o jogador |

- **A ilha:** neve em volta de um **lago congelado que escorrega** (demora para arrancar, virar e parar), 5 blocos de gelo que quebram com 3 golpes, 3 colunas de gelo, mar azul-escuro e neve caindo. Na neve da beira e em cima dos blocos não escorrega.

### 4.7 Tamboril (Abismo) — feito na R12, versão 1.0.47
Peixe roxo-escuro que é quase só bocarra, com uma luz verde pendurada na testa, um peixe meio engolido e parasitas grudados na barriga.

| Ataque | Aviso | Efeito |
|---|---|---|
| **Isca** | apaga e some; volta parecendo uma planta da ilha | quem chega perto leva uma mordida (os olhos abrem antes) |
| **Bote** | a luz pisca | avança reto; na fase 2, dois seguidos |
| **Roda de luzes** | ergue a frente | bolinhas brilhantes para todos os lados |
| **Apagão** (fase 2) | tudo escurece | 5 luzes em volta; a verdadeira tem olhos e dentes |

- Um bicho jogado **apaga a luz e o deixa tonto** 2,2 s (dano em dobro), no máximo uma vez a cada 9 s, mais ou menos.

### 4.8 Crocodilo-marinho (Mangue) — feito na R12, versão 1.0.48
Enorme e velho, cor de lodo, com cicatrizes, cracas e dentes de todos os tamanhos.

| Ataque | Aviso | Efeito |
|---|---|---|
| **Emboscada** | some na lama; bolhas, um anel e dois olhos aparecem numa poça | salta dali de boca aberta; na fase 2, três seguidas |
| **Rabada** | dá as costas e ergue o rabo | leques de 5 e 4 bolas de lama (3 leques na fase 2); de perto, o rabo machuca |
| **Giro da morte** | encolhe de boca aberta e balança | rola em linha reta; se bate num nó de raiz ou numa árvore, fica **tonto 3 s** (dano em dobro) |
| **Chuva de lama** (fase 2) | urra para o alto | 14 bolas caem onde há sombra; metade mira o jogador |

- Um bicho jogado o acerta **até na lama**, quando os olhos aparecem (versão 1.0.71).

## 5. Habilidades da partida: os bichos capturados
- **Decisão do dono:** cada partida é diferente por causa dos bichos que o jogador captura. As frutas mágicas saíram do plano.
- Depois de cada chefe aparece **uma banana que enche a vida** (GDD 9.0.30).
- Próximos passos, um de cada vez, cada um testado pelo dono antes do seguinte:
  1. chefes com mais vida e o bicho arremessado como bomba (feito na versão 1.0.71);
  2. um bicho na mão e outro vestido de roupa, cada um com um poder (feito na versão 1.0.72, 5.1);
  3. duplas e bichos raros (feito na versão 1.0.73, 5.2 e 5.3);
  4. teste de estilo realista, só no visualizador.

### 5.1 Bicho na mão e bicho de roupa (versão 1.0.72, pedido do dono)
- O macaquinho leva **2 bichos**: um na mão, que ataca, e um vestido, que dá um poder. A roupa passa de uma ilha para a outra e some no fim da partida.
- **Duas vagas, mão e cabeça** (versão 1.0.75): com a cabeça vazia, tocar perto de um tonto (2 m) o pega, e o da mão vira roupa. **Com as duas cheias não captura:** o toque só ataca. Para abrir vaga, jogue o bicho da mão ou gaste ele.
- **Mão vazia** depois de jogar o bicho ou de ele se gastar: a roupa volta a ser bicho e vai para a mão. **Levar golpe derruba só o da mão.**

| Bicho | Jogado | Roupa | Poder |
|---|---|---|---|
| **Peixe** | quica em mais 1 alvo | gorro com a boca em volta do rosto | ataca 25% mais rápido |
| **Caranguejo** | gruda e belisca por 4 s | tiara com pinças que mexem | segura 1 golpe e volta em 20 s |
| **Polvo** | tinta: 3 s lento | touca com tentáculos nas bochechas | captura de mais longe (5 m) |
| **Água-viva** | choque em 3 m | touquinha com franja | cada 5º golpe que acerta solta um raio |
| **Arraia** | vai e volta como bumerangue | capinha com capuz e rabo | corre 15% mais rápido e plana no pulo |

### 5.2 Duplas (versão 1.0.73, pedido do dono)
O bicho da mão + a roupa, em qualquer ordem. O nome aparece na tela ao formar, e o poder da roupa continua valendo.

| Dupla | Nome | O que faz |
|---|---|---|
| Peixe + Água-viva | **PEIXE ELÉTRICO** | todo golpe dá choque no alvo e em quem estiver a até 2 m |
| Arraia + Água-viva | **RASTRO DE TROVÃO** | correr ou deslizar deixa um rastro elétrico por 2 s |
| Caranguejo + Polvo | **ABRAÇO BELISCÃO** | os golpes seguram o inimigo por 1 s e beliscam (o chefe só leva o beliscão) |

### 5.3 Bichos raros (versão 1.0.73, pedido do dono)
- Depois de cada chefe das ilhas (não no Kraken) caem **2 gaiolas**, com bichos dourados de tipos diferentes; em cima de cada uma, o desenho do poder. Um toque solta um; o outro foge para o mar. Depois vem a banana.
- O raro vai **para a mão** (versão 1.0.75), e o que estava nela vira roupa. Com a mão e a cabeça cheias, a gaiola não abre: só balança, e espera ele abrir uma vaga.
- Ele ataca como um bicho normal. Vestido, vale o **poder dobrado**.
- Pegando outro tonto, vira roupa dourada; com a mão vazia de novo, desce para ela.

| Raro | Poder dobrado |
|---|---|
| Peixe | ataca 50% mais rápido |
| Caranguejo | segura 2 golpes; cada pinça volta em 20 s |
| Polvo | captura a 6,6 m |
| Água-viva | o raio vale 2 golpes |
| Arraia | corre 30% mais rápido e cai na metade da velocidade |

## 6. Moedas
| Moeda | Onde ganha | Para que serve | Ao perder |
|---|---|---|---|
| **Pérolas** (moeda única desde a versão 1.0.51, pedido do dono) | 1 por onda vencida, sempre; 1 na primeira vitória de cada ilha e de cada chefe, saem de uma ostra; e os marcos | decoração e melhorias permanentes na ostra de casa: mais vida, vida extra (versão 1.0.35), abraço que cura, pegada firme, isca cheirosa, pés ligeiros e casca grossa (versão 1.0.37) | fica |

Preços e contas: GDD 9.0.51. Marcos: lista no GDD 9.0.45.

## 7. Hub
Desde a versão 1.0.53 é uma ilha comprida, de 3 partes desde a 1.0.77 (Casa, Praia com a ostra e Praça; GDD 9.0.77), que se percorre deslizando, e dá para entrar na casa (GDD 9.0.53).

Na primeira vez que o jogador vence certos chefes, solta um **prisioneiro**, que passa a morar no hub (versão 1.0.41; detalhes no GDD 9.0.40) ou a andar pelas ilhas (versão 1.0.59; GDD 9.0.59).

| Morador | Preso com | Função |
|---|---|---|
| **Tartaruga** | ninguém | mora lá desde o começo e explica o mundo |
| **Pelicano** | Tamarutaca | entrega os bilhetes da macaquinha e guarda os lidos |
| **Papagaio pirata** | Kraken | só nas ilhas (versão 1.0.59): às vezes, antes do chefe, conta o segredo dele |
| **Caranguejo-eremita** | Peixe-leão | só na ilha do vendedor (versão 1.0.59): troca pérolas por ajudas para a partida |
| **Lontra** | Foca-leopardo | troca pérolas por decoração, no botão Decorar (GDD 9.0.45) |

- **Decoração:** pontos fixos com 2 ou 3 opções cada. Só visual, não dá poder.

## 8. História dos macaquinhos
- Depois de **toda partida**, ganhando ou perdendo, chega um bilhete novo da macaquinha: numa garrafa na praia de casa; depois de solto, pelo Pelicano.
- Cada chegada até ela tem uma cena diferente (o Kraken sempre volta): 1ª, o tentáculo a leva; 2ª, a onda gigante; 3ª, o piquenique roubado; 4ª, ela luta.
- **Final verdadeiro na 5ª chegada:** o Kraken volta inteiro, os moradores ajudam e os dois dão juntos o último yoink. Créditos.
- **Depois do final** ela mora na casa dele, deixa os bilhetes ali e, na ilha final, espera com um piquenique. Dá para jogar à vontade.
- Perder não zera as chegadas. Detalhes no GDD 9.0.42.

## 9. Aparência
- **Macaquinho mais fofo:** cabeça com quase metade da altura, braços e pernas mais curtos; olhos maiores e mais baixos, com brilho branco; máscara redonda, bochechas rosadas e contorno mais fino no rosto. A macaquinha segue as mesmas proporções.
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
