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
- ser feito de **placas grossas e facetadas** (desenhos de conceito do dono): blocos com volume que saem do couro cabeludo e terminam numa **ponta afiada**, sobrepostos em camadas;
- ter **volume na silhueta**: visto de lado e de trás, o cabelo deve ser maior que o crânio.
- Por baixo das placas fica uma **casca** com o formato da cabeça, para não aparecer pele entre elas.
- Função reutilizável: `criarPlaca` (caminho em volta da cabeça, larguras, grossura). Os penteados são listas de placas.
- **Penteados do personagem (desenhos de conceito):**
  - **Longo:** placas abrindo da coroa (vista de cima), franja que passa por cima da testa como uma **viseira**, cortina reta nas costas terminando em **ponta em V** e mechas dos lados.
  - **Curto:** franja **penteada de lado** com pontas afiadas, nuca curta e costeletas.

## 4. Proporções dos personagens
- **Personagem do jogador (desenhos de conceito do dono):**
  - corpo **esguio**, com cerca de **5 cabeças de altura** (cabeça ≈ 1/5 da altura, ~1,7 m no total);
  - **cabeça** facetada: topo largo e reto com quinas chanfradas, lados quase retos, mandíbula afinando até um queixo estreito e nuca funda (vista de lado); orelhas em meio-oval; olhos pequenos;
  - **peito em trapézio**, ombros retos, cintura fina com cinto, pernas compridas, braços chegando no meio da coxa, botas em cunha;
  - **mão:** punho quadrado que abre numa palma larga, com **3 pontas** de dedo como garras.
- Monstros e o Pai podem ter cabeça maior (1/4 a 1/3 da altura), quando o desenho pedir.
- A linha de costura do GDD fica no meio do antebraço e da canela.
- Pés e botas com bico.
- Rosto simples: olhos, sobrancelhas e boca pintados como faces coloridas ou em textura pequena.

## 5. Monstros e chefes
- Silhuetas exageradas: bocas enormes com **fileiras de dentes-folha**, olhos grandes ou um olho só, corpos curvados e corcundas.
- **Chifres:** tubos facetados com 4 a 6 lados que afinam até a ponta e fazem curva.
- **Espinhos e garras:** triângulos finos e pontudos saindo do corpo.
- Corpos com formas irregulares (barriga redonda facetada, costas encurvadas), nunca esferas perfeitas.

## 6. Cor, traço e textura: anime de traço grosso
> Referências: arquivos `anime-*` na pasta `referencias/`. Estilo de desenho animado ocidental-anime: **traços pretos grossos e dinâmicos**, cores chapadas e fortes, expressões exageradas. Só o estilo; nunca copie personagens.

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
- **Cílios em forma de costura** (traços grossos e espaçados) combinam com a costura do personagem e são a marca do Quimera.
- **Expressões trocáveis**: várias texturas de rosto trocadas na hora: normal, boca enorme aberta (rindo/gritando), olhos esbugalhados (susto), raiva com **dentes em zigue-zague** e sobrancelhas em V.
- As texturas do rosto podem ser maiores que o resto (128–256 px), para o traço ficar legível, mas sempre com `NearestFilter`.

**Texturas do corpo**
- Pequenas (64–128 px), pintadas com cores chapadas e traços grossos. Nada de traço fino, hachura ou ruído.

## 7. Estrutura para animação
- Cada parte é um **mesh separado** num grupo hierárquico: quadril → tronco → cabeça; ombro → braço → antebraço → mão; coxa → canela → pé.
- A animação é **rígida por articulação**, girando as peças como no PS1, sem skinning.
- As **mãos são peças trocáveis**, porque são as armas do jogo.

## 8. Orçamento de polígonos
- Personagem do jogador: **3 níveis de detalhe**, contando só os triângulos do modelo (sem o contorno):
  - **256** (~260): membros de 3 lados, placas de cabelo de corte triangular, sem ombreira;
  - **512** (padrão do jogo): membros de 5 lados, cinto;
  - **800**: membros de 6 lados, ombros, mais placas no cabelo com corte em losango.
  - Peças escondidas não têm tampa (topo da cabeça sob o cabelo, queixo, sola, gancho do short).
- Outros personagens: 300–800 triângulos.
- Monstros pequenos: 150–500 triângulos.
- Chefes: 800–2000 triângulos.

## 9. Visualizador
- Mantenha uma tela de visualização (ex.: `index.html?visualizar=personagem`) que mostra o modelo **girando devagar**, com botões para frente, lado, costas e zoom. O dono avalia os modelos ali antes de entrarem no jogo.
- No personagem, o botão **Detalhe** troca entre 256, 512 e 800, e **Lado a lado** mostra os três juntos com a contagem de triângulos (`index.html?visualizar=comparacao`).
