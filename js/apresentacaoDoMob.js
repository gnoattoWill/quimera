// Apresentação do inimigo novo (versão 1.0.18, pedido do dono: "vá introduzindo os inimigos por
// onda em uma cutscene pequena"; decisão: um tipo novo por onda). Na onda em que um tipo aparece
// pela primeira vez, assim que o primeiro bicho desse tipo cai do pulo do mar o jogo CONGELA
// (como na comemoração da captura) e ele é apresentado.
// Versão 1.0.19 (pedido do dono: "faça a introdução dos mobs mais dramática" e "faça a
// introdução do totem também"): virou uma cena de cinema em 3 partes:
//   1. ENTRADA: faixas pretas entram em cima e embaixo, a tela escurece nas bordas, um zumbido
//      sobe e a câmera voa até o alvo, BAIXA (olhando de baixo para cima) e girando devagar;
//   2. IMPACTO: o bicho dá um pulo alto girando e cai com tudo (amassa e estica): tremor, poeira,
//      onda no chão, um "BUM" grave, e o nome BATE na tela, enorme;
//   3. SAÍDA: o bicho fica maior por um instante, a câmera chega mais perto e depois volta para o
//      jogador; as faixas saem.
// O totem (sem modelo único: 3 cabeças) não pula: o impacto é a aura e o "toc" da pilha.
// Versão 1.0.20 (pedido do dono: "na cutscene de introdução dos mobs mostre eles saindo do mar
// também"): o bicho novo é apresentado desde o MAR. A câmera vai até a água, ele pula para fora
// num arco alto e lento, girando, e o impacto é a queda na ilha. A ilha nova subindo do mar
// também ganhou uma cena (sem modelo, câmera bem longe: tamanho grande).
// Quem chama (telaDeMissao.js) para de atualizar o resto do jogo enquanto estaApresentando() e
// faz os efeitos (som, partículas, texto) pelo que atualizarApresentacao devolve.
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const DURACAO_DA_APRESENTACAO = 3.4; // segundos
const FIM_DA_ENTRADA = 0.6; // segundos até a câmera chegar no alvo
const COMECO_DO_PULO = 0.5; // segundos: o bicho pula
const MOMENTO_DO_IMPACTO = 1.15; // segundos: cai (o nome bate na tela)
const COMECO_DA_SAIDA = 2.75; // segundos: a câmera começa a voltar
const ALTURA_DO_PULO = 1.4; // metros
const GIRO_NO_PULO = Math.PI * 2; // uma volta no ar
const AMASSADO_NO_IMPACTO = 0.35; // o quanto achata ao cair (some em ~0,3 s)
const CRESCIMENTO_NA_POSE = 0.18; // depois do impacto fica um pouco maior, ameaçador
const GIRO_DA_CAMERA_NO_COMECO = -0.7; // radianos em volta do alvo (de trás = 0)
const GIRO_DA_CAMERA_NO_FIM = 0.35;
const APROXIMACAO_NO_COMECO = 1.3; // a câmera começa mais longe...
const APROXIMACAO_NO_IMPACTO = 0.8; // ...dá um "soco" para perto no impacto...
const APROXIMACAO_NO_FIM = 0.7; // ...e continua chegando devagar
// Pulo do mar (versão 1.0.20)
const SAIDA_DA_AGUA = 0.55; // segundos: a câmera chega na água e o bicho salta
const IMPACTO_DEPOIS_DO_MAR = 1.7; // segundos: cai na ilha (o arco dura ~1,15 s, meio em câmera lenta)
const ALTURA_DO_PULO_DO_MAR = 2.4; // metros acima da linha reta, no meio do arco
const PERTO_DO_BICHO = 9; // quanto a mira da câmera segue o bicho voando (maior = mais grudada)
const DEPOIS_DO_IMPACTO = COMECO_DA_SAIDA - MOMENTO_DO_IMPACTO; // o resto da cena é igual
const TEMPO_DA_SAIDA = DURACAO_DA_APRESENTACAO - COMECO_DA_SAIDA;
// ========================================

// O que atualizarApresentacao devolve a cada quadro
export const APRESENTACAO_CONTINUA = 0;
export const APRESENTACAO_IMPACTO = 1; // o bicho caiu agora: tremor, som, nome na tela
export const APRESENTACAO_ACABOU = 2;
export const APRESENTACAO_SAIU_DO_MAR = 3; // o bicho rompeu a água agora: espirro e splash

export function criarApresentacao() {
  return {
    tempo: -1,
    modelo: null, // o modelo que pula (null: o totem)
    escala: 1,
    tamanho: 1, // 1 para os mobs; o totem é maior (a câmera fica mais longe)
    centro: new THREE.Vector3(), // o meio do alvo, para onde a câmera olha
    anguloOriginal: 0,
    alturaOriginal: 0,
    xOriginal: 0,
    zOriginal: 0,
    jaBateu: false,
    // Pulo do mar (versão 1.0.20): de onde ele sai e quando cada parte acontece
    temPuloDoMar: false,
    jaSaiuDoMar: false,
    puloDoMar: new THREE.Vector3(),
    momentoDoImpacto: MOMENTO_DO_IMPACTO,
    comecoDaSaida: COMECO_DA_SAIDA,
    duracao: DURACAO_DA_APRESENTACAO,
  };
}

// modelo: o do mob (ou null); escala: a dele; centroX/Y/Z: o meio do alvo; tamanho: ver acima.
// doMar ({ x, y, z } ou null): o bicho pula dali até onde o modelo está agora (o pouso).
// momentoDoImpacto (segundos, opcional): outro momento para o nome bater (a ilha só rompe a água
// depois de um tempo subindo); o resto da cena dura o mesmo depois dele.
export function comecarApresentacao(apresentacao, modelo, escala, centroX, centroY, centroZ, tamanho, doMar = null, momentoDoImpacto = null) {
  apresentacao.tempo = 0;
  apresentacao.temPuloDoMar = Boolean(doMar && modelo);
  apresentacao.jaSaiuDoMar = false;
  // Com o pulo do mar, o impacto vem depois do voo; o resto da cena dura o mesmo
  apresentacao.momentoDoImpacto = momentoDoImpacto ?? (apresentacao.temPuloDoMar ? IMPACTO_DEPOIS_DO_MAR : MOMENTO_DO_IMPACTO);
  apresentacao.comecoDaSaida = apresentacao.momentoDoImpacto + DEPOIS_DO_IMPACTO;
  apresentacao.duracao = apresentacao.comecoDaSaida + TEMPO_DA_SAIDA;
  if (apresentacao.temPuloDoMar) {
    apresentacao.puloDoMar.set(doMar.x, doMar.y, doMar.z);
    centroX = doMar.x; // a câmera começa olhando a água de onde ele vai sair
    centroZ = doMar.z;
  }
  apresentacao.modelo = modelo;
  apresentacao.escala = escala;
  apresentacao.tamanho = tamanho;
  apresentacao.centro.set(centroX, centroY, centroZ);
  apresentacao.jaBateu = false;
  if (modelo) {
    apresentacao.anguloOriginal = modelo.rotation.y;
    apresentacao.alturaOriginal = modelo.position.y;
    apresentacao.xOriginal = modelo.position.x;
    apresentacao.zOriginal = modelo.position.z;
  }
}

export function estaApresentando(apresentacao) {
  return apresentacao.tempo >= 0;
}

// Termina (no fim do tempo, ou cortada pelo fim da partida): o bicho volta como estava
export function pararApresentacao(apresentacao) {
  if (apresentacao.tempo < 0) return;
  const modelo = apresentacao.modelo;
  apresentacao.tempo = -1;
  apresentacao.modelo = null;
  if (!modelo) return;
  modelo.visible = true;
  modelo.rotation.y = apresentacao.anguloOriginal;
  modelo.position.set(apresentacao.xOriginal, apresentacao.alturaOriginal, apresentacao.zOriginal);
  modelo.scale.setScalar(apresentacao.escala);
}

function suavizar(valor) {
  const limitado = THREE.MathUtils.clamp(valor, 0, 1);
  return limitado * limitado * (3 - 2 * limitado);
}

// 0 = câmera no jogador, 1 = câmera no alvo
export function medirFocoNoAlvo(apresentacao) {
  const entrada = suavizar(apresentacao.tempo / FIM_DA_ENTRADA);
  const saida = suavizar((apresentacao.tempo - apresentacao.comecoDaSaida) / (apresentacao.duracao - apresentacao.comecoDaSaida));
  return entrada * (1 - saida);
}

// Giro da câmera em volta do alvo: anda devagar a cena toda
export function medirGiroDaCamera(apresentacao) {
  const fracao = THREE.MathUtils.clamp(apresentacao.tempo / apresentacao.duracao, 0, 1);
  return GIRO_DA_CAMERA_NO_COMECO + (GIRO_DA_CAMERA_NO_FIM - GIRO_DA_CAMERA_NO_COMECO) * fracao;
}

// Distância da câmera (1 = normal): longe → soco para perto no impacto → chega mais devagar
export function medirAproximacaoDaCamera(apresentacao) {
  const tempo = apresentacao.tempo;
  const impacto = apresentacao.momentoDoImpacto;
  if (tempo < impacto) return APROXIMACAO_NO_COMECO;
  const depois = (tempo - impacto) / (apresentacao.comecoDaSaida - impacto);
  const soco = suavizar((tempo - impacto) / 0.12);
  return APROXIMACAO_NO_COMECO + (APROXIMACAO_NO_IMPACTO - APROXIMACAO_NO_COMECO) * soco
    + (APROXIMACAO_NO_FIM - APROXIMACAO_NO_IMPACTO) * THREE.MathUtils.clamp(depois, 0, 1);
}

// A cada quadro da apresentação. Devolve APRESENTACAO_CONTINUA, _IMPACTO (só no quadro em que o
// bicho cai), _SAIU_DO_MAR (só no quadro em que ele rompe a água) ou _ACABOU.
export function atualizarApresentacao(apresentacao, segundos) {
  apresentacao.tempo += segundos;
  if (apresentacao.tempo >= apresentacao.duracao) {
    pararApresentacao(apresentacao);
    return APRESENTACAO_ACABOU;
  }
  const tempo = apresentacao.tempo;
  const modelo = apresentacao.modelo;
  if (modelo) {
    if (apresentacao.temPuloDoMar && tempo < apresentacao.momentoDoImpacto) posarPulandoDoMar(apresentacao, modelo, tempo);
    else posarAlvo(apresentacao, modelo, tempo);
    // A mira da câmera segue o bicho voando (no fim do pulo ela já está no pouso)
    if (apresentacao.temPuloDoMar && tempo >= SAIDA_DA_AGUA) {
      const seguir = 1 - Math.exp(-PERTO_DO_BICHO * segundos);
      apresentacao.centro.x += (modelo.position.x - apresentacao.centro.x) * seguir;
      apresentacao.centro.y += (Math.max(modelo.position.y, apresentacao.alturaOriginal) - apresentacao.centro.y) * seguir;
      apresentacao.centro.z += (modelo.position.z - apresentacao.centro.z) * seguir;
    }
  }
  if (apresentacao.temPuloDoMar && !apresentacao.jaSaiuDoMar && tempo >= SAIDA_DA_AGUA) {
    apresentacao.jaSaiuDoMar = true;
    return APRESENTACAO_SAIU_DO_MAR;
  }
  if (!apresentacao.jaBateu && tempo >= apresentacao.momentoDoImpacto) {
    apresentacao.jaBateu = true;
    return APRESENTACAO_IMPACTO;
  }
  return APRESENTACAO_CONTINUA;
}

// O bicho: vira para a câmera, pula alto girando, cai amassando e fica maior, respirando
function posarAlvo(apresentacao, modelo, tempo) {
  const foco = medirFocoNoAlvo(apresentacao);
  // De frente para a câmera (ela fica atrás, em +z, girando um pouco)
  const anguloParaACamera = medirGiroDaCamera(apresentacao);
  const diferenca = Math.atan2(Math.sin(anguloParaACamera - apresentacao.anguloOriginal), Math.cos(anguloParaACamera - apresentacao.anguloOriginal));
  let angulo = apresentacao.anguloOriginal + diferenca * foco;
  let altura = apresentacao.alturaOriginal;
  let escalaX = 1;
  let escalaY = 1;
  if (!apresentacao.temPuloDoMar && tempo >= COMECO_DO_PULO && tempo < MOMENTO_DO_IMPACTO) {
    // No ar: arco e uma volta inteira; encolhe antes de sair do chão
    const fracao = (tempo - COMECO_DO_PULO) / (MOMENTO_DO_IMPACTO - COMECO_DO_PULO);
    altura += Math.sin(fracao * Math.PI) * ALTURA_DO_PULO;
    angulo += GIRO_NO_PULO * suavizar(fracao);
    escalaY = 1 + 0.15 * Math.sin(fracao * Math.PI); // estica subindo
    escalaX = 1 - 0.08 * Math.sin(fracao * Math.PI);
  } else if (tempo >= apresentacao.momentoDoImpacto) {
    // Caiu: amassa e volta (mola), e fica um pouco maior, respirando
    const depois = tempo - apresentacao.momentoDoImpacto;
    const mola = Math.exp(-depois * 9) * Math.cos(depois * 28);
    const crescimento = CRESCIMENTO_NA_POSE * suavizar(depois / 0.4) * foco;
    const respiro = Math.sin(depois * 9) * 0.03 * foco;
    escalaY = 1 + crescimento + respiro - AMASSADO_NO_IMPACTO * mola;
    escalaX = 1 + crescimento - respiro + AMASSADO_NO_IMPACTO * 0.6 * mola;
  } else {
    // Antes do pulo: agacha, juntando força
    const fracao = tempo / COMECO_DO_PULO;
    escalaY = 1 - 0.18 * suavizar(fracao);
    escalaX = 1 + 0.1 * suavizar(fracao);
  }
  modelo.visible = true;
  modelo.rotation.y = angulo;
  modelo.position.set(apresentacao.xOriginal, altura, apresentacao.zOriginal);
  modelo.scale.set(apresentacao.escala * escalaX, apresentacao.escala * escalaY, apresentacao.escala * escalaX);
}

// Pulo do mar (versão 1.0.20): escondido na água até SAIDA_DA_AGUA; depois um arco alto do mar
// até o pouso, girando uma volta e esticado (a pose depois do impacto é a de posarAlvo)
function posarPulandoDoMar(apresentacao, modelo, tempo) {
  if (tempo < SAIDA_DA_AGUA) {
    modelo.visible = false;
    return;
  }
  modelo.visible = true;
  const pulo = apresentacao.puloDoMar;
  // Sai rápido da água, fica um tempo lá no alto (câmera lenta) e desce rápido
  const linear = (tempo - SAIDA_DA_AGUA) / (apresentacao.momentoDoImpacto - SAIDA_DA_AGUA);
  const fracao = THREE.MathUtils.clamp(linear + Math.sin(linear * Math.PI * 2) * 0.12, 0, 1);
  const alturaDaReta = pulo.y + (apresentacao.alturaOriginal - pulo.y) * fracao;
  modelo.position.set(
    pulo.x + (apresentacao.xOriginal - pulo.x) * fracao,
    alturaDaReta + 4 * ALTURA_DO_PULO_DO_MAR * fracao * (1 - fracao),
    pulo.z + (apresentacao.zOriginal - pulo.z) * fracao,
  );
  // De frente para a câmera aos poucos, mais uma volta inteira no ar
  const foco = medirFocoNoAlvo(apresentacao);
  const anguloParaACamera = medirGiroDaCamera(apresentacao);
  const diferenca = Math.atan2(Math.sin(anguloParaACamera - apresentacao.anguloOriginal), Math.cos(anguloParaACamera - apresentacao.anguloOriginal));
  modelo.rotation.y = apresentacao.anguloOriginal + diferenca * foco + GIRO_NO_PULO * suavizar(fracao);
  const esticado = Math.sin(fracao * Math.PI);
  modelo.scale.set(apresentacao.escala * (1 - 0.1 * esticado), apresentacao.escala * (1 + 0.2 * esticado), apresentacao.escala * (1 - 0.1 * esticado));
}

// Já está voltando para o jogador (a tela tira as faixas e o nome)
export function estaSaindoDaApresentacao(apresentacao) {
  return apresentacao.tempo >= apresentacao.comecoDaSaida;
}
