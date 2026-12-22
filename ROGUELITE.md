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
2. Passa por **4 ilhas sorteadas** (sem repetir tema quando houver 4 ou mais prontos).
3. Enfrenta o **Kraken** no **Cemitério de navios**, sempre a última luta.
4. Encontra a macaquinha na ilha final.
5. Ganhando ou perdendo, volta ao hub.

Cada ilha: **uma onda curta → chefe → recompensa → travessia**.

| Trecho | Tempo-alvo [PROPOSTA] |
|---|---|
| Onda curta | 30 s |
| Chefe | 45 a 60 s |
| Recompensa e travessia | 15 s |
| Kraken | 2 min |
| Encontro e volta | 30 s |

O jogo guarda o tempo de cada trecho para ajustar com números reais.

## 3. Ilhas e chefes
| Ilha | O que muda no jogo | Chefe | Quando |
|---|---|---|---|
| **Tropical** | ensina o básico | Tamarutaca | primeiras |
| **Vulcânica** | chão que esquenta | Moreia | primeiras |
| **Recife de coral** | corais que quebram | Peixe-leão | primeiras |
| **Gelo** | chão que escorrega | Foca-leopardo | primeiras |
| **Abismo** | tudo escuro | Tamboril | depois |
| **Mangue** | lama que deixa lento | Crocodilo-marinho | depois |
| **Cemitério de navios** | convés que se quebra | **Kraken** (fixo, final) | depois das 4 primeiras |

## 4. Chefes: regras gerais
- São **criaturas do mar malignas**, nunca sobrenaturais (sem maldição, fumaça mágica ou possessão). Não viram personagens.
- **Visual:** olhos pequenos e semicerrados, sobrancelha pesada, sorriso torto com dentes demais; corpo curvado e assimétrico, com cicatrizes, arpões e redes velhas presas; tons escuros e sujos, com cor forte só nos olhos e na boca. Sem sangue exagerado.
- **Atitude:** provocam na apresentação, encaram o jogador e riem quando acertam.
- **Aviso antes de todo ataque**, lido pela postura do corpo.
- **Abertura:** todo ataque forte deixa o chefe vulnerável por um instante.
- **Fase 2** com metade da vida: mais rápido e com um ataque novo.
- **Soltam bichos** durante a luta, para sempre haver o que capturar.
- **O bicho capturado é a única arma contra o chefe** (versão 1.0.34, decisão do dono: o tapa não dá dano). Arremessado, causa mais dano que golpeando.
- **Final com yoink:** sem vida, o chefe fica tonto. O tapa faz o macaquinho agarrá-lo e jogá-lo no mar.

### 4.1 Tamarutaca (Tropical)
Camarão boxeador do tamanho de 3 macaquinhos, com luvas naturais enormes e carapaça escura com restos de cor.

| Ataque | Aviso | Efeito | Abertura |
|---|---|---|---|
| **Um-dois** | ergue as luvas e balança | 2 socos rápidos para a frente | curta |
| **Soco-canhão** | recua um braço e treme | soco forte com onda de areia em linha reta | a luva fica **presa na areia** 2 s |
| **Investida** | abaixa a cabeça e raspa a areia | corre em linha reta | se bater em pedra ou coqueiro, fica **tonta** 2,5 s |
| **Terremoto** (fase 2) | levanta as duas luvas | bate no chão; anel de areia que se pula | média |

- **Vida:** 30 na ilha 1, +25% por ilha (versão 1.0.34; era 20). **O tapa não dá dano** (decisão do dono). Golpe com o bicho vale 2; bicho arremessado vale 4.
- **Bichos:** quando não houver nenhum solto nem na mão, 3 pulam do mar depois de 4 s. Enquanto o chefe luta, no máximo 2 deles atacam por vez.

### 4.2 Moreia (Vulcânica) — feita na R3, versão 1.0.33
Enguia comprida e suja, com cicatrizes, dentes demais e um anzol velho no lábio. Vive em **5 buracos** na rocha. O buraco de onde ela vai sair **sempre avisa** (pedrinhas tremendo, fumaça e um clarão, 0,75 s).

| Ataque | Aviso | Efeito | Hora de bater |
|---|---|---|---|
| **Bote** | sai, recua a cabeça e treme | se lança em linha reta e morde (até 6 m; pedra no caminho segura) | fica **esticada** 1,2 s |
| **Rabada** | a cabeça ri longe e o rabo sai de outro buraco, balançando num anel laranja | varre uma volta inteira; é preciso **pular** | a cabeça fica para fora |
| **Caçada** (fase 2) | 3 buracos avisam em sequência | 3 botes, na mesma ordem | depois do 3º bote |

- **Vida:** 34 na ilha 3, 40 na ilha 4 (versão 1.0.34; eram 24 e 28). Cada acerto dela tira 3. Sem tontura e sem dano em dobro.
- **Dentro do buraco** o tapa não acerta. O **bicho jogado** no buraco que avisa tira **4 e cancela o ataque**.
- **Chão que esquenta** (ilha toda): 3 das 9 rachaduras de lava piscam 1,2 s e queimam 2 s (2 rachaduras na luta com o chefe). Pisar tira 1 de vida e dá um pulinho; no ar ou em cima de uma pedra não queima.
- **Ordem por enquanto:** ilhas 1 e 2 tropicais (Tamarutaca), 3 e 4 vulcânicas (Moreia). O sorteio vem na R5.

### 4.3 Kraken (Cemitério de navios)
Luta no convés de um navio quebrado, em 3 partes:
1. **Tentáculos:** batem no convés e ficam presos. Nocauteado, o tentáculo é arrancado com um yoink.
2. **Cabeça:** sobe e cospe **polvinhos**, que o jogador captura e arremessa no olho dele.
3. **Fúria:** quebra partes do navio e o espaço diminui. Arremessar um bicho na boca aberta dá o golpe final.

### 4.4 Demais chefes [A DEFINIR em detalhe]
- **Peixe-leão:** abre um leque de espinhos venenosos.
- **Foca-leopardo:** desliza no gelo e morde; bate nas paredes de gelo.
- **Tamboril:** no escuro, a luz dele é isca.
- **Crocodilo-marinho:** some na água e embosca.

## 5. Habilidades da partida: frutas mágicas
> **Decisão do dono (versão 1.0.32):** por enquanto, no lugar das 3 frutas aparece **só uma banana que enche a vida** (GDD 9.0.30). As frutas abaixo ficam guardadas para depois.

- Depois de cada chefe aparecem **3 frutas diferentes; o jogador escolhe 1**. Duram até o fim da partida.

| Fruta | Efeito [PROPOSTA] |
|---|---|
| **Coco** | +2 de vida máxima, e cura 2 |
| **Pimenta** | [A DEFINIR: era tapa +50%, mas o tapa não dá mais dano] |
| **Maracujá** | o nocaute dura mais 3 s |
| **Jaca** | bicho arremessado explode em área |
| **Caju** | o bicho não cai da mão no primeiro golpe levado em cada luta |
| **Açaí** | corre 15% mais rápido |
| **Manga** | o bicho aguenta mais 4 golpes |
| **Carambola** | arremesso ricocheteia em mais 1 alvo |
| **Pitanga** | capturar um bicho cura 1 |
| **Abacaxi** | quem acerta o macaquinho leva 1 de dano |
| **Guaraná** | cada captura deixa os golpes mais rápidos por 5 s |
| **Graviola** | os bichos já aparecem meio tontos |

## 6. Moedas
| Moeda | Onde ganha | Para que serve | Ao perder |
|---|---|---|---|
| **Conchas** | bichos e ilhas | loja durante a partida | some |
| **Pérolas** | primeira vitória de cada ilha e de cada chefe (1 cada), saem de uma ostra | melhorias permanentes na ostra de casa: força dos bichos, mais vida, vida extra (versão 1.0.35) | fica |
| **Cocos dourados** | marcos da história e conquistas | decorar o hub | fica |

Preços das pérolas: GDD 9.0.33. Conchas e cocos dourados: [A DEFINIR].

## 7. Hub
Na primeira vez que o jogador vence certos chefes, solta um **prisioneiro**, que passa a morar no hub. Quem fica preso com quem: [A DEFINIR].

| Morador | Função |
|---|---|
| **Tartaruga** | mora lá desde o começo e explica o mundo |
| **Pelicano** | entrega os bilhetes da macaquinha |
| **Papagaio pirata** | [A DEFINIR: as melhorias ficaram na ostra de casa] |
| **Caranguejo-eremita** | loja de conchas |
| **Lontra** | decoração |

- **Decoração:** pontos fixos com 2 ou 3 opções cada. Só visual, não dá poder.

## 8. História dos macaquinhos
- Depois de **toda partida**, ganhando ou perdendo, chega uma garrafa com um bilhete novo da macaquinha.
- Cada chegada até ela tem uma cena diferente.
- **Final verdadeiro na 5ª chegada.**

## 9. Aparência
- **Macaquinho mais fofo:** cabeça com quase metade da altura, braços e pernas mais curtos; olhos maiores e mais baixos, com brilho branco; máscara redonda, bochechas rosadas e contorno mais fino no rosto. A macaquinha segue as mesmas proporções.
- **Moradores:** fofos e redondos. **Chefes:** o oposto, angulosos e malignos.

## 10. Etapas
- [x] R1. Ilha completa: 1 onda curta, Tamarutaca e escolha entre 3 frutas. (versão 1.0.28; detalhes no GDD 9.0.26)
- [ ] R2. Todas as frutas, conchas e loja da partida.
- [x] R3. Vulcânica com a Moreia.
- [ ] R4. Recife de coral com o Peixe-leão.
- [ ] R5. Gelo com a Foca-leopardo, e sorteio das ilhas.
- [ ] R6. Cemitério de navios com o Kraken.
- [x] R7. Pérolas e melhorias permanentes. (versão 1.0.35, adiantada a pedido do dono; GDD 9.0.33)
- [ ] R8. Prisioneiros e moradores do hub.
- [ ] R9. Bilhetes, cenas de chegada e final verdadeiro.
- [ ] R10. Cocos dourados e decoração do hub.
- [ ] R11. Macaquinhos mais fofos (pode ser adiantada).
- [ ] R12. Abismo com o Tamboril e Mangue com o Crocodilo-marinho.
