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
- **Antebraços e mãos grandes**, que seguram as armas (facões, um em cada mão). O corpo não tem linha de costura.
- Pés e botas grandes, com bico.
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
- Use a técnica de **casco invertido (inverted hull)**: a malha empurrada para fora pelas normais, com material preto e `side: THREE.BackSide`. Isso desenha um contorno grosso em volta de cada peça. No jogo, o empurrão é feito **no shader** (`js/contorno.js`, `criarMalhaDoContorno`): use `adicionarPecaComContorno`, sem criar cópias à mão.
- **Espessura variável**, para o traço ficar dinâmico: mais grosso na silhueta externa, na cabeça, no cabelo, nas mãos e nas botas; mais fino em detalhes pequenos.
- As pontas de mechas, espinhos e garras terminam **afinando em ponta**, como pincelada.
- Polígonos-folha (cabelo, orelhas, capas) também recebem contorno nas bordas.

**Linhas internas**
- Linhas dentro do corpo (dobras de roupa, divisão de mechas, contorno de olhos e boca) são **pintadas na textura com traço grosso**, nunca com linhas de 1 px.

**Cores e sombra**
- Cores **chapadas e saturadas**, sem textura de ruído.
- Sombra em **3 tons** (luz, meio-tom e sombra; decisão do dono), com troca seca, sombra puxando para roxo-azulado e luz de borda fraca. Use sempre `obterMaterial` (personagem.js), que aplica o shader `js/estiloDeDesenho.js`; não crie `MeshToonMaterial` à mão.
- **Degradês só em áreas grandes e escolhidas**, como cabelo que muda de cor da raiz à ponta (amarelo → rosa, azul → lilás), feitos por vertex colors.

**Rosto e expressões**
- O rosto é uma **textura pintada** com traço grosso: olhos grandes com contorno preto forte, pupilas pequenas, boca grande.
- **Cílios em forma de costura** (traços grossos e espaçados) são a marca do Quimera.
- **Expressões trocáveis**: várias texturas de rosto trocadas na hora: normal, boca enorme aberta (rindo/gritando), olhos esbugalhados (susto), raiva com **dentes em zigue-zague** e sobrancelhas em V.
- As texturas do rosto podem ser maiores que o resto (128–256 px), para o traço ficar legível, mas sempre com `NearestFilter`.

**Texturas do corpo**
- Pequenas (64–128 px), pintadas com cores chapadas e traços grossos. Nada de traço fino, hachura ou ruído.

## 7. Estrutura para animação
- Cada parte é um **mesh separado** num grupo hierárquico: quadril → tronco → cabeça; ombro → braço → antebraço → mão; coxa → canela → pé.
- A animação é **rígida por articulação**, girando as peças como no PS1, sem skinning.
- As **armas (facões) são peças separadas** presas no encaixe de cada mão, para serem trocadas sem mexer no corpo.

## 8. Orçamento de polígonos
- Personagens: 300–800 triângulos.
- Monstros pequenos: 150–500 triângulos.
- Chefes: 800–2000 triângulos.

## 9. Visualizador
- Mantenha uma tela de visualização (ex.: `index.html?visualizar=personagem`) que mostra o modelo **girando devagar**, com botões para frente, lado, costas e zoom. O dono avalia os modelos ali antes de entrarem no jogo.
