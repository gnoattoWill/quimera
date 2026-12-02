# Quimera — Guia de Modelagem 3D

> Estilo alvo: modelos de personagens e monstros do **Final Fantasy 7 (PS1)** e de RPGs da era PS1/PS2.
> Referências na pasta `referencias/` (arquivos `personagem-*` e `monstro-*`). Use só o **estilo**; nunca copie personagens ou monstros.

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
- Cabeça grande: cerca de 1/4 a 1/3 da altura.
- Ombros largos e quadrados, cintura fina.
- **Antebraços e mãos grandes**, que é onde ficam as armas. A linha de costura do GDD fica no meio do antebraço.
- Pés e botas grandes, com bico.
- Rosto simples: olhos, sobrancelhas e boca pintados como faces coloridas ou em textura pequena.

## 5. Monstros e chefes
- Silhuetas exageradas: bocas enormes com **fileiras de dentes-folha**, olhos grandes ou um olho só, corpos curvados e corcundas.
- **Chifres:** tubos facetados com 4 a 6 lados que afinam até a ponta e fazem curva.
- **Espinhos e garras:** triângulos finos e pontudos saindo do corpo.
- Corpos com formas irregulares (barriga redonda facetada, costas encurvadas), nunca esferas perfeitas.

## 6. Cor e textura
- Cor chapada por parte do corpo, com **vertex colors** para degradês leves (ex.: barriga mais clara que as costas).
- Texturas, quando usadas, pequenas (32–128 px), pintadas e com `NearestFilter`.
- Detalhes como boca, dentes e olhos podem ser pintados por cor de vértice ou textura minúscula.

## 7. Estrutura para animação
- Cada parte é um **mesh separado** num grupo hierárquico: quadril → tronco → cabeça; ombro → braço → antebraço → mão; coxa → canela → pé.
- A animação é **rígida por articulação**, girando as peças como no PS1, sem skinning.
- As **mãos são peças trocáveis**, porque são as armas do jogo.

## 8. Orçamento de polígonos
- Personagens: 300–800 triângulos.
- Monstros pequenos: 150–500 triângulos.
- Chefes: 800–2000 triângulos.

## 9. Visualizador
- Mantenha uma tela de visualização (ex.: `index.html?visualizar=personagem`) que mostra o modelo **girando devagar**, com botões para frente, lado, costas e zoom. O dono avalia os modelos ali antes de entrarem no jogo.
