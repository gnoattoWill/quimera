// Chão com altura (etapa 18) e andares (etapa 19): o mapa é uma grade de quadradinhos de 1 m
// (gradeDoMapa.js) com chão, plataformas, rampas, cavernas, água rasa e água funda, e por cima
// andares com blocos que flutuam (pontes, plataformas no ar, rampas).
// - Cada quadradinho vira uma pilha de "sólidos" (de uma altura até outra): o chão do andar 0
//   (vai lá para baixo), o teto da caverna (de 2,4 m a 3 m) e um sólido por andar de cima.
// - Quem anda (jogador, mobs, chefe) pisa no topo mais alto que esteja abaixo dos pés (até um
//   degrau acima). Um sólido na altura do corpo bloqueia o passo (lado de plataforma, de ponte
//   baixa...): desliza ao longo dele. Subindo no ar, bate a cabeça no fundo do que estiver em cima.
// - Para baixo, dá para cair de qualquer beirada: o corpo cai com gravidade até o chão de baixo.
// - Água funda (no andar 0) ninguém atravessa; por cima dela, numa ponte, pode.
// - Na água rasa, todos andam um pouco mais devagar.
// - Caminhos (acharDirecaoDoCaminho): o chefe contorna beiradas e água funda e procura a rampa
//   (só no andar 0).
// - No ar (pulo da parede, ataque aéreo): lancarNoAr, acelerarAQueda e estaNoAr; quem está no ar
//   pode pousar numa plataforma se o corpo estiver quase na altura dela.
// - Escalada (escalada.js): procurarParedeParaEscalar acha a parede alta na frente e
//   prenderNaPosicao segura o corpo onde a escalada o colocou.
// - Fora de um mapa com grade, o chão é plano (altura 0) e nada disso muda o jogo.
import { TIPOS_DE_BLOCO, acharQuadradinho, medirAlturaNoQuadradinho, ehAguaNoAlto } from './gradeDoMapa.js';
import { ALTURA_DO_TETO_DAS_CAVERNAS, ALTURA_DE_BAIXO_DO_TETO } from './malhaDaGrade.js';

// Maior diferença de altura que dá para subir de uma vez (descer, dá qualquer uma: cai)
export const DEGRAU_MAXIMO = 0.45;
// Altura do corpo: um sólido entre o degrau e esta altura bloqueia o passo; a cabeça bate aqui
export const ALTURA_DO_CORPO = 1.6;
// Queda das beiradas: aceleração para baixo (m/s²) e o maior intervalo entre dois quadros
// Versão 0.20.49 (decisão do dono): de volta a 25, para o personagem e os mobs caírem mais rápido
// (era 14 desde a queda mais lenta). Os pulos foram acelerados junto (×1,34) para subirem a mesma altura.
export const GRAVIDADE = 25;
const MAIOR_INTERVALO_DA_QUEDA = 0.1;
// Diferença de altura a partir da qual um golpe não alcança (um em cima da plataforma, outro embaixo)
export const DIFERENCA_DE_ALTURA_PARA_ACERTAR = 1.3;
// Chefes (versão 0.20.49, decisão do dono): o golpe pega do pé até esta altura acima da cabeça
// do alcance normal, para dar para acertá-los pulando
export const ALTURA_A_MAIS_PARA_ACERTAR_CHEFES = 2.2;
// Na água rasa, cada passo anda só esta fração
const RAPIDEZ_NA_AGUA_RASA = 0.75;
// Caminhos: quantos quadradinhos à frente o chefe tenta mirar direto (se o caminho reto estiver livre)
const QUADRADINHOS_DE_ANTECIPACAO = 4;
const FUNDO_DO_MUNDO = -1000; // o chão do andar 0 vai até aqui embaixo

let gradeAtual = null; // null = chão plano

// Liga a grade do mapa atual (montarMapaComAndares, em gradeDoMapa.js) ou null para chão plano
export function definirTerreno(grade) {
  // Outro mapa: esquece as alturas e quedas do mapa de antes (no plano, elas atrapalhariam o pulo)
  if (grade !== gradeAtual) ultimosLugares = new WeakMap();
  gradeAtual = grade;
  passagens = null; // as passagens entre quadradinhos são calculadas no primeiro caminho pedido
  indiceDoDestino = -1;
}

export function temTerreno() {
  return gradeAtual !== null;
}

// ---------- Sólidos extras (árvores, arvores.js) ----------
// Uma coluna de fundo a topo ocupando um quadradinho inteiro, por cima do que a grade já tem.
// Conta como parede (escalada), chão (dá para ficar em cima) e bloqueio (ninguém atravessa).
// Fica guardada na própria grade (cada mapa tem as suas). Devolve o índice do quadradinho.
export function colocarSolidoExtra(grade, x, z, fundo, topo) {
  const indice = acharQuadradinho(grade, x, z);
  if (indice < 0) return -1;
  if (!grade.solidosExtras) grade.solidosExtras = new Map();
  grade.solidosExtras.set(indice, [fundo, topo]);
  if (grade === gradeAtual) passagens = null; // os caminhos mudaram
  return indice;
}

export function tirarSolidoExtra(grade, indice) {
  if (!grade.solidosExtras?.delete(indice)) return;
  if (grade === gradeAtual) passagens = null;
}

// Centro do quadradinho onde fica (x, z) numa grade (para a árvore ficar no meio da coluna)
export function acharCentroDoQuadradinho(grade, x, z) {
  const indice = acharQuadradinho(grade, x, z);
  if (indice < 0) return [x, z];
  return [grade.origemX + (indice % grade.colunas) + 0.5, grade.origemZ + Math.floor(indice / grade.colunas) + 0.5];
}

// ---------- Pilha de sólidos de cada quadradinho ----------
// Preenchida em solidos (de baixo, de cima, de baixo, de cima...); devolve quantos.
// O primeiro é sempre o chão do andar 0. Reaproveitada (nada é criado a cada quadro).
const solidos = new Float64Array(2 * 12);
function listarSolidos(indice, x, z) {
  solidos[0] = FUNDO_DO_MUNDO;
  solidos[1] = gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.caverna ? 0 : medirAlturaNoQuadradinho(gradeAtual, indice, x, z);
  let quantidade = 1;
  if (gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.caverna) {
    solidos[2] = ALTURA_DE_BAIXO_DO_TETO;
    solidos[3] = ALTURA_DO_TETO_DAS_CAVERNAS;
    quantidade = 2;
  }
  const andares = gradeAtual.andaresDeCima;
  if (andares) {
    for (let i = 0; i < andares.length && quantidade < 12; i++) {
      const andar = andares[i];
      if (!andar.existe[indice]) continue;
      solidos[quantidade * 2] = andar.fundo;
      solidos[quantidade * 2 + 1] = medirAlturaNoQuadradinho(andar, indice, x, z);
      quantidade++;
    }
  }
  const extra = gradeAtual.solidosExtras?.get(indice);
  if (extra && quantidade < 12) {
    solidos[quantidade * 2] = extra[0];
    solidos[quantidade * 2 + 1] = extra[1];
    quantidade++;
  }
  return quantidade;
}

// O último chão medido é o do andar 0? (para a água funda e a água rasa)
let ultimoChaoEhDoAndarZero = true;

// Topo mais alto que esteja até a altura "limite" (fora da grade: 0). Se nenhum estiver
// abaixo do limite (o corpo dentro do chão), devolve o chão do andar 0.
function medirChaoAbaixo(x, z, limite) {
  ultimoChaoEhDoAndarZero = true;
  const indice = acharQuadradinho(gradeAtual, x, z);
  if (indice < 0) return 0;
  const quantidade = listarSolidos(indice, x, z);
  let melhor = solidos[1] <= limite ? solidos[1] : -Infinity;
  for (let i = 1; i < quantidade; i++) {
    const topo = solidos[i * 2 + 1];
    if (topo <= limite && topo > melhor) {
      melhor = topo;
      ultimoChaoEhDoAndarZero = false;
    }
  }
  return melhor === -Infinity ? solidos[1] : melhor;
}

// Algum sólido ocupa a altura do corpo (do degrau até a cabeça) de quem tem os pés em "pes"?
function temSolidoNoCorpo(x, z, pes) {
  const indice = acharQuadradinho(gradeAtual, x, z);
  if (indice < 0) return false;
  const quantidade = listarSolidos(indice, x, z);
  const baixo = pes + DEGRAU_MAXIMO;
  const alto = pes + ALTURA_DO_CORPO;
  for (let i = 0; i < quantidade; i++) {
    if (solidos[i * 2] < alto && solidos[i * 2 + 1] > baixo) return true;
  }
  return false;
}

// Fundo mais baixo dos sólidos que estão acima da cabeça (ou Infinity)
function medirTetoAcima(x, z, pes) {
  const indice = acharQuadradinho(gradeAtual, x, z);
  if (indice < 0) return Infinity;
  const quantidade = listarSolidos(indice, x, z);
  let teto = Infinity;
  for (let i = 1; i < quantidade; i++) {
    const fundo = solidos[i * 2];
    if (fundo >= pes + DEGRAU_MAXIMO && fundo < teto) teto = fundo;
  }
  return teto;
}

// É água funda? (ninguém entra; só vale com os pés no andar 0)
function ehAguaFunda(x, z) {
  const indice = acharQuadradinho(gradeAtual, x, z);
  return indice >= 0 && gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.aguaFunda;
}

// Está na água rasa? (também usado pela tela de missão para as pisadas na água)
// y: altura dos pés (em cima de uma ponte sobre a água, não está na água)
export function estaNaAguaRasa(x, z, y = 0) {
  if (!gradeAtual) return false;
  const indice = acharQuadradinho(gradeAtual, x, z);
  // A água no alto (versão 0.20.12) fica em cima da plataforma dela
  return indice >= 0 && gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.aguaRasa && y < gradeAtual.alturaAlta[indice] + 0.3;
}

// Está debaixo do teto de uma caverna? (y: altura dos pés; em cima do teto, não está)
export function estaNaCaverna(x, z, y = 0) {
  if (!gradeAtual) return false;
  const indice = acharQuadradinho(gradeAtual, x, z);
  return indice >= 0 && gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.caverna && y < ALTURA_DE_BAIXO_DO_TETO - 0.5;
}

// Altura do chão em (x, z): o topo mais alto até um degrau acima de "referencia" (a altura
// dos pés de quem pergunta). Sem referência, vale o chão do andar 0 (como antes dos andares).
export function obterAlturaDoChao(x, z, referencia = 0) {
  if (!gradeAtual) return 0;
  return medirChaoAbaixo(x, z, referencia + DEGRAU_MAXIMO);
}

// Altura onde fica um ponto de jogo no andar pedido (0 = chão; nos de cima, o bloco do andar
// ou, se ali for vazio, o que houver embaixo)
export function obterAlturaNoAndar(x, z, numeroDoAndar) {
  if (!gradeAtual || !numeroDoAndar) return obterAlturaDoChao(x, z);
  const andar = gradeAtual.andaresDeCima?.[numeroDoAndar - 1];
  if (!andar) return obterAlturaDoChao(x, z);
  const indice = acharQuadradinho(gradeAtual, x, z);
  if (indice >= 0 && andar.existe[indice]) return medirAlturaNoQuadradinho(andar, indice, x, z);
  return medirChaoAbaixo(x, z, andar.base);
}

// Guarda o último lugar válido de cada posição (jogador, mob, chefe), para voltar se ela
// tentar subir ou descer um degrau alto
let ultimosLugares = new WeakMap(); // recomeça a cada troca de mapa (definirTerreno)
const DISTANCIA_DE_TELETRANSPORTE = 1.5; // mudou mais que isso de uma vez: foi colocado ali (não bloqueia)
// Num quadro lento o passo pode ser maior que um quadradinho de 1 m, então o caminho é conferido
// em pedacinhos deste tamanho
const PASSO_DA_CONFERENCIA = 0.2;

// Altura do chão no fim de um passo em linha reta, ou null se no meio houver um sólido na
// altura do corpo (degrau alto, lado de um bloco do andar de cima) ou água funda (descer
// qualquer altura pode: quem anda cai da beirada).
// alturaDoCorpo: no ar, o corpo pode pousar em chão até um degrau acima dele
function medirAlturaNoFimDoPasso(deX, deZ, alturaDoComeco, ateX, ateZ, alturaDoCorpo = alturaDoComeco) {
  const pedacos = Math.max(1, Math.ceil(Math.hypot(ateX - deX, ateZ - deZ) / PASSO_DA_CONFERENCIA));
  let alturaAnterior = alturaDoComeco;
  for (let i = 1; i <= pedacos; i++) {
    const x = deX + ((ateX - deX) * i) / pedacos;
    const z = deZ + ((ateZ - deZ) * i) / pedacos;
    const pes = Math.max(alturaAnterior, alturaDoCorpo);
    if (temSolidoNoCorpo(x, z, pes)) return null;
    const altura = medirChaoAbaixo(x, z, pes + DEGRAU_MAXIMO);
    if (ultimoChaoEhDoAndarZero && ehAguaFunda(x, z)) return null;
    alturaAnterior = altura;
  }
  return alturaAnterior;
}

// Dá para ir andando em linha reta de (deX, deZ) até (ateX, ateZ)? Devolve a altura do chão no
// fim, ou null se houver parede, degrau alto ou água funda no meio (arcade: onde nascem os mobs)
export function medirChaoNoCaminhoReto(deX, deZ, alturaDoComeco, ateX, ateZ) {
  if (!gradeAtual) return alturaDoComeco;
  return medirAlturaNoFimDoPasso(deX, deZ, alturaDoComeco, ateX, ateZ);
}

// Segue a altura do chão e não deixa subir degraus altos, atravessar o lado dos blocos nem
// entrar na água funda (desliza ao longo da beirada). Saindo de uma beirada, o corpo cai com
// gravidade até o chão de baixo; subindo no ar, para ao bater a cabeça.
// Na água rasa, encurta o passo (todos andam mais devagar).
// Chamado por manterDentroDoMapa (jogador.js) depois de mover a posição.
export function seguirOChao(posicao) {
  if (!gradeAtual) {
    seguirOChaoPlano(posicao);
    return;
  }
  let ultimo = ultimosLugares.get(posicao);
  if (!ultimo || Math.hypot(posicao.x - ultimo.x, posicao.z - ultimo.z) > DISTANCIA_DE_TELETRANSPORTE) {
    if (!ultimo) {
      ultimo = { x: 0, z: 0, altura: 0, alturaDoCorpo: 0, velocidadeDaQueda: 0, momento: 0 };
      ultimosLugares.set(posicao, ultimo);
    }
    // Foi colocado aqui: pisa no chão que estiver embaixo da altura em que foi colocado
    ultimo.x = posicao.x;
    ultimo.z = posicao.z;
    ultimo.altura = obterAlturaDoChao(posicao.x, posicao.z, posicao.y);
    ultimo.alturaDoCorpo = ultimo.altura;
    ultimo.velocidadeDaQueda = 0;
    ultimo.momento = performance.now();
    posicao.y = ultimo.altura;
    return;
  }
  if (estaNaAguaRasa(ultimo.x, ultimo.z, ultimo.alturaDoCorpo)) {
    posicao.x = ultimo.x + (posicao.x - ultimo.x) * RAPIDEZ_NA_AGUA_RASA;
    posicao.z = ultimo.z + (posicao.z - ultimo.z) * RAPIDEZ_NA_AGUA_RASA;
  }
  const corpo = ultimo.alturaDoCorpo;
  let altura = medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, posicao.x, posicao.z, corpo);
  if (altura === null) {
    // Bateu num degrau alto: tenta andar só em x, depois só em z; senão fica onde estava
    const alturaSoEmX = medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, posicao.x, ultimo.z, corpo);
    const alturaSoEmZ = alturaSoEmX === null ? medirAlturaNoFimDoPasso(ultimo.x, ultimo.z, ultimo.altura, ultimo.x, posicao.z, corpo) : null;
    if (alturaSoEmX !== null) {
      posicao.z = ultimo.z;
      altura = alturaSoEmX;
    } else if (alturaSoEmZ !== null) {
      posicao.x = ultimo.x;
      altura = alturaSoEmZ;
    } else {
      posicao.x = ultimo.x;
      posicao.z = ultimo.z;
      altura = ultimo.altura;
    }
  }
  ultimo.x = posicao.x;
  ultimo.z = posicao.z;
  ultimo.altura = altura;
  // Queda: o corpo desce com gravidade até o chão (subindo rampa, acompanha o chão na hora)
  const agora = performance.now();
  const segundos = Math.min(MAIOR_INTERVALO_DA_QUEDA, Math.max(0, (agora - ultimo.momento) / 1000));
  ultimo.momento = agora;
  // Descida pequena (rampa, degrauzinho) sem estar caindo: acompanha o chão, sem flutuar
  if (ultimo.velocidadeDaQueda === 0 && ultimo.alturaDoCorpo - altura <= DEGRAU_MAXIMO) ultimo.alturaDoCorpo = altura;
  // (velocidadeDaQueda negativa = subindo, depois de um pulo)
  if (ultimo.alturaDoCorpo > altura || ultimo.velocidadeDaQueda < 0) {
    ultimo.velocidadeDaQueda += GRAVIDADE * segundos;
    let novaAltura = ultimo.alturaDoCorpo - ultimo.velocidadeDaQueda * segundos;
    if (ultimo.velocidadeDaQueda < 0) {
      // Subindo: a cabeça bate no fundo do que estiver em cima e o corpo começa a cair
      const teto = medirTetoAcima(posicao.x, posicao.z, ultimo.alturaDoCorpo);
      if (novaAltura + ALTURA_DO_CORPO > teto) {
        novaAltura = Math.max(ultimo.alturaDoCorpo, teto - ALTURA_DO_CORPO);
        ultimo.velocidadeDaQueda = 0;
      }
    }
    ultimo.alturaDoCorpo = Math.max(altura, novaAltura);
  }
  if (ultimo.alturaDoCorpo <= altura) {
    ultimo.alturaDoCorpo = altura;
    if (ultimo.velocidadeDaQueda > 0) ultimo.velocidadeDaQueda = 0; // pousou (subindo, continua o pulo)
  }
  posicao.y = ultimo.alturaDoCorpo;
}

// ---------- No ar (pulos e ataque aéreo) ----------

// Mapa plano, sem grade (ex.: o Treino dos tutoriais; versão 0.20.32): só quem pulou tem
// registro. O chão é a altura de onde pulou; ao pousar, o registro sai e tudo volta ao normal.
function seguirOChaoPlano(posicao) {
  const ultimo = ultimosLugares.get(posicao);
  if (!ultimo) return;
  const agora = performance.now();
  const segundos = Math.min(MAIOR_INTERVALO_DA_QUEDA, Math.max(0, (agora - ultimo.momento) / 1000));
  ultimo.momento = agora;
  ultimo.x = posicao.x;
  ultimo.z = posicao.z;
  ultimo.velocidadeDaQueda += GRAVIDADE * segundos;
  ultimo.alturaDoCorpo = Math.max(ultimo.altura, ultimo.alturaDoCorpo - ultimo.velocidadeDaQueda * segundos);
  posicao.y = ultimo.alturaDoCorpo;
  if (ultimo.alturaDoCorpo <= ultimo.altura && ultimo.velocidadeDaQueda > 0) ultimosLugares.delete(posicao); // pousou
}

// Registro da posição (cria se ainda não tiver, como no primeiro seguirOChao)
function obterRegistro(posicao) {
  let ultimo = ultimosLugares.get(posicao);
  if (!ultimo) {
    // Sem grade (chão plano), o chão é onde o corpo está agora (só se cria o registro no pulo)
    const altura = gradeAtual ? obterAlturaDoChao(posicao.x, posicao.z, posicao.y) : posicao.y;
    ultimo = { x: posicao.x, z: posicao.z, altura, alturaDoCorpo: posicao.y, velocidadeDaQueda: 0, momento: performance.now() };
    ultimosLugares.set(posicao, ultimo);
  }
  return ultimo;
}

// Está no ar? (caindo de uma beirada, pulando ou mergulhando)
export function estaNoAr(posicao) {
  const ultimo = ultimosLugares.get(posicao);
  return Boolean(ultimo) && (ultimo.velocidadeDaQueda < 0 || ultimo.alturaDoCorpo > ultimo.altura + 0.001);
}

// Joga o corpo para cima (metros por segundo); a gravidade traz de volta
export function lancarNoAr(posicao, velocidadeParaCima) {
  const ultimo = obterRegistro(posicao);
  ultimo.velocidadeDaQueda = -velocidadeParaCima;
  // O voo conta daqui (versão 0.20.53): quem estava parado (registro antigo) não dá um salto
  // de uma vez no primeiro quadro, e o mob lançado sobe junto com o jogador
  ultimo.momento = performance.now();
}

// Faz o corpo descer pelo menos a esta velocidade (ataque aéreo: mergulho)
export function acelerarAQueda(posicao, velocidadeParaBaixo) {
  if (!gradeAtual && !ultimosLugares.has(posicao)) return; // chão plano: só quem está no ar
  const ultimo = obterRegistro(posicao);
  ultimo.velocidadeDaQueda = Math.max(ultimo.velocidadeDaQueda, velocidadeParaBaixo);
}

// Não deixa o corpo cair mais rápido que isso (atacando no ar: cai bem devagar)
export function limitarQueda(posicao, velocidadeMaxima) {
  if (!gradeAtual && !ultimosLugares.has(posicao)) return; // chão plano: só quem está no ar
  const ultimo = obterRegistro(posicao);
  if (ultimo.velocidadeDaQueda > velocidadeMaxima) ultimo.velocidadeDaQueda = velocidadeMaxima;
}

// O corpo fica exatamente onde está (escalada: quem move é a escalada, não o chão).
// Parado no ar: quando a escalada soltar, ele começa a cair daqui.
export function prenderNaPosicao(posicao) {
  if (!gradeAtual) return;
  const ultimo = obterRegistro(posicao);
  ultimo.x = posicao.x;
  ultimo.z = posicao.z;
  ultimo.altura = obterAlturaDoChao(posicao.x, posicao.z, posicao.y);
  ultimo.alturaDoCorpo = Math.max(posicao.y, ultimo.altura);
  ultimo.velocidadeDaQueda = 0;
  ultimo.momento = performance.now();
  posicao.y = ultimo.alturaDoCorpo;
}

// ---------- Escalada ----------
// Procura uma parede para escalar logo na frente, na direção (direcaoX, direcaoZ): o
// quadradinho vizinho (em x ou em z, as paredes da grade são retas) mais alto que um degrau
// acima do corpo. Preenche saida = { ehNoEixoX, sinal (+1/-1, para onde fica a parede),
// borda (x ou z da parede), alturaDoTopo } e devolve true se achou.
const DISTANCIA_MAXIMA_ATE_A_PAREDE = 0.55; // metros do meio do corpo até a parede
const DIRECAO_MINIMA_PARA_A_PAREDE = 0.35; // quanto o joystick precisa apontar para ela
export function procurarParedeParaEscalar(x, z, alturaDoCorpo, direcaoX, direcaoZ, saida) {
  if (!gradeAtual) return false;
  // Testa primeiro o eixo para onde o joystick mais aponta
  const xPrimeiro = Math.abs(direcaoX) >= Math.abs(direcaoZ);
  return testarParede(x, z, alturaDoCorpo, xPrimeiro, xPrimeiro ? direcaoX : direcaoZ, saida) ||
    testarParede(x, z, alturaDoCorpo, !xPrimeiro, xPrimeiro ? direcaoZ : direcaoX, saida);
}

function testarParede(x, z, alturaDoCorpo, ehNoEixoX, direcao, saida) {
  if (Math.abs(direcao) < DIRECAO_MINIMA_PARA_A_PAREDE) return false;
  const sinal = Math.sign(direcao);
  const coordenada = ehNoEixoX ? x : z;
  const origem = ehNoEixoX ? gradeAtual.origemX : gradeAtual.origemZ;
  const borda = origem + Math.floor(coordenada - origem) + (sinal > 0 ? 1 : 0);
  if (Math.abs(borda - coordenada) > DISTANCIA_MAXIMA_ATE_A_PAREDE) return false;
  // Um pouquinho depois da parede: o sólido na altura do corpo e o topo dele lá em cima
  const depoisX = ehNoEixoX ? borda + sinal * 0.3 : x;
  const depoisZ = ehNoEixoX ? z : borda + sinal * 0.3;
  const indice = acharQuadradinho(gradeAtual, depoisX, depoisZ);
  if (indice < 0) return false;
  // Cachoeira (água no alto caindo pela parede): não dá para escalar (decisão do dono, 0.20.12)
  if (ehAguaNoAlto(gradeAtual, indice)) return false;
  // Labirinto (versão 0.20.64): as paredes não dão para escalar (senão era só passar por cima)
  if (gradeAtual.semEscalada) return false;
  const alturaDoTopo = medirTopoDaParede(indice, depoisX, depoisZ, alturaDoCorpo);
  if (alturaDoTopo === null || alturaDoTopo - alturaDoCorpo <= DEGRAU_MAXIMO) return false;
  saida.ehNoEixoX = ehNoEixoX;
  saida.sinal = sinal;
  saida.borda = borda;
  saida.alturaDoTopo = alturaDoTopo;
  return true;
}

// Topo da parede que fica na altura do corpo (blocos encostados um em cima do outro contam
// como uma parede só), ou null se não houver parede ou se lá em cima não couber o corpo
function medirTopoDaParede(indice, x, z, alturaDoCorpo) {
  const quantidade = listarSolidos(indice, x, z);
  const baixo = alturaDoCorpo + DEGRAU_MAXIMO;
  const alto = alturaDoCorpo + ALTURA_DO_CORPO;
  let topo = null;
  for (let i = 0; i < quantidade; i++) {
    if (solidos[i * 2] < alto && solidos[i * 2 + 1] > baixo) topo = Math.max(topo ?? -Infinity, solidos[i * 2 + 1]);
  }
  if (topo === null) return null;
  // Junta o que estiver colado em cima
  let juntou = true;
  while (juntou) {
    juntou = false;
    for (let i = 0; i < quantidade; i++) {
      if (solidos[i * 2] <= topo + 0.05 && solidos[i * 2 + 1] > topo) {
        topo = solidos[i * 2 + 1];
        juntou = true;
      }
    }
  }
  // Lá em cima precisa caber o corpo em pé
  for (let i = 0; i < quantidade; i++) {
    if (solidos[i * 2] > topo && solidos[i * 2] < topo + ALTURA_DO_CORPO) return null;
  }
  return topo;
}

// ---------- Caminhos (o chefe contorna beiradas e acha a rampa) ----------
// A grade vira um labirinto: de cada quadradinho dá para ir para o vizinho (norte, leste, sul,
// oeste) se o passo reto de centro a centro for permitido (não sobe degrau alto, não entra na
// água funda; descer pode). A partir do destino, uma "onda" conta quantos passos cada
// quadradinho está dele; quem anda segue sempre para o vizinho mais perto. A onda só é refeita
// quando o destino muda de quadradinho.
const PASSOS_DOS_VIZINHOS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
let passagens = null; // Uint8Array: bit d ligado = dá para ir do quadradinho para o vizinho d
let passosAteODestino = null; // Int16Array: -1 = não chega
let filaDaOnda = null;
let indiceDoDestino = -1;

function centroDoQuadradinho(indice) {
  return [gradeAtual.origemX + (indice % gradeAtual.colunas) + 0.5, gradeAtual.origemZ + Math.floor(indice / gradeAtual.colunas) + 0.5];
}

function calcularPassagens() {
  const total = gradeAtual.colunas * gradeAtual.linhas;
  passagens = new Uint8Array(total);
  passosAteODestino = new Int16Array(total);
  filaDaOnda = new Int32Array(total);
  for (let indice = 0; indice < total; indice++) {
    if (gradeAtual.tipos[indice] === TIPOS_DE_BLOCO.aguaFunda) continue;
    const coluna = indice % gradeAtual.colunas;
    const linha = Math.floor(indice / gradeAtual.colunas);
    const [x, z] = centroDoQuadradinho(indice);
    PASSOS_DOS_VIZINHOS.forEach(([passoX, passoZ], direcao) => {
      const colunaVizinha = coluna + passoX;
      const linhaVizinha = linha + passoZ;
      if (colunaVizinha < 0 || colunaVizinha >= gradeAtual.colunas || linhaVizinha < 0 || linhaVizinha >= gradeAtual.linhas) return;
      if (medirAlturaNoFimDoPasso(x, z, obterAlturaDoChao(x, z), x + passoX, z + passoZ) !== null) passagens[indice] |= 1 << direcao;
    });
  }
}

// A onda a partir do destino (de trás para a frente: quem pode CHEGAR em cada quadradinho)
function espalharAOnda(destino) {
  passosAteODestino.fill(-1);
  passosAteODestino[destino] = 0;
  filaDaOnda[0] = destino;
  let inicio = 0;
  let fim = 1;
  while (inicio < fim) {
    const atual = filaDaOnda[inicio++];
    const coluna = atual % gradeAtual.colunas;
    const linha = Math.floor(atual / gradeAtual.colunas);
    for (let direcao = 0; direcao < 4; direcao++) {
      // Vizinho que, andando na direção contrária (para cá), chega no atual
      const colunaVizinha = coluna - PASSOS_DOS_VIZINHOS[direcao][0];
      const linhaVizinha = linha - PASSOS_DOS_VIZINHOS[direcao][1];
      if (colunaVizinha < 0 || colunaVizinha >= gradeAtual.colunas || linhaVizinha < 0 || linhaVizinha >= gradeAtual.linhas) continue;
      const vizinho = linhaVizinha * gradeAtual.colunas + colunaVizinha;
      if (passosAteODestino[vizinho] !== -1 || !(passagens[vizinho] & (1 << direcao))) continue;
      passosAteODestino[vizinho] = passosAteODestino[atual] + 1;
      filaDaOnda[fim++] = vizinho;
    }
  }
}

// Para onde andar, saindo de (deX, deZ), para chegar em (ateX, ateZ) pelo chão. Escreve a
// direção (sem tamanho fixo) em saida.x / saida.z. Sem grade, sem caminho ou já perto: em linha reta.
export function acharDirecaoDoCaminho(deX, deZ, ateX, ateZ, saida) {
  saida.x = ateX - deX;
  saida.z = ateZ - deZ;
  if (!gradeAtual) return saida;
  const destino = acharQuadradinho(gradeAtual, ateX, ateZ);
  let atual = acharQuadradinho(gradeAtual, deX, deZ);
  if (destino < 0 || atual < 0 || destino === atual) return saida;
  if (!passagens) calcularPassagens();
  if (destino !== indiceDoDestino) {
    indiceDoDestino = destino;
    espalharAOnda(destino);
  }
  if (passosAteODestino[atual] <= 0) return saida; // não há caminho: tenta em linha reta
  // Segue a onda alguns quadradinhos e mira no mais longe que dá para alcançar em linha reta
  const alturaDaqui = obterAlturaDoChao(deX, deZ);
  let alvoX = saida.x;
  let alvoZ = saida.z;
  let achouAlvo = false;
  for (let passo = 0; passo < QUADRADINHOS_DE_ANTECIPACAO && passosAteODestino[atual] > 0; passo++) {
    const coluna = atual % gradeAtual.colunas;
    const linha = Math.floor(atual / gradeAtual.colunas);
    let proximo = -1;
    for (let direcao = 0; direcao < 4; direcao++) {
      if (!(passagens[atual] & (1 << direcao))) continue;
      const vizinho = (linha + PASSOS_DOS_VIZINHOS[direcao][1]) * gradeAtual.colunas + coluna + PASSOS_DOS_VIZINHOS[direcao][0];
      if (passosAteODestino[vizinho] === passosAteODestino[atual] - 1) {
        proximo = vizinho;
        break;
      }
    }
    if (proximo < 0) break;
    atual = proximo;
    const [centroX, centroZ] = centroDoQuadradinho(atual);
    // O primeiro passo sempre vale; os seguintes só se o caminho reto até lá estiver livre
    if (achouAlvo && medirAlturaNoFimDoPasso(deX, deZ, alturaDaqui, centroX, centroZ) === null) break;
    alvoX = centroX - deX;
    alvoZ = centroZ - deZ;
    achouAlvo = true;
  }
  saida.x = alvoX;
  saida.z = alvoZ;
  return saida;
}

// Para onde fugir: o lugar que dá para alcançar andando, saindo de (deX, deZ), que fica mais
// longe de (longeDeX, longeDeZ) (o jogador). Escreve em saida.x / saida.z. Sem grade: aponta
// para longe do jogador, a "distanciaSemGrade" metros.
export function acharLugarMaisLongeAlcancavel(deX, deZ, longeDeX, longeDeZ, saida, distanciaSemGrade = 14) {
  const fugaX = deX - longeDeX;
  const fugaZ = deZ - longeDeZ;
  const tamanho = Math.hypot(fugaX, fugaZ) || 1;
  saida.x = deX + (fugaX / tamanho) * distanciaSemGrade;
  saida.z = deZ + (fugaZ / tamanho) * distanciaSemGrade;
  if (!gradeAtual) return saida;
  const atual = acharQuadradinho(gradeAtual, deX, deZ);
  if (atual < 0) return saida;
  if (!passagens) calcularPassagens();
  // A onda a partir de onde o chefe está: quem ele consegue alcançar é quem consegue chegar
  // nele pelo caminho de volta. Para mapas de chão comum (rampas nos dois sentidos) serve.
  espalharAOnda(atual);
  indiceDoDestino = atual;
  let melhorIndice = -1;
  let melhorDistancia = -1;
  for (let indice = 0; indice < passosAteODestino.length; indice++) {
    if (passosAteODestino[indice] < 0) continue;
    const [x, z] = centroDoQuadradinho(indice);
    const distancia = (x - longeDeX) ** 2 + (z - longeDeZ) ** 2;
    if (distancia > melhorDistancia) {
      melhorDistancia = distancia;
      melhorIndice = indice;
    }
  }
  if (melhorIndice < 0) return saida;
  const [x, z] = centroDoQuadradinho(melhorIndice);
  saida.x = x;
  saida.z = z;
  return saida;
}
