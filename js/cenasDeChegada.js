// As cenas de chegada (versão 1.0.43, etapa R9; ROGUELITE.md 8, GDD 9.0.42): o que acontece quando o
// macaquinho encontra a macaquinha. São 5, uma por ilha do hub (historia.js, versão 1.1.34): o Kraken a
// leva para a próxima, e na do navio (o final verdadeiro) os dois o jogam longe. Depois do final, a 6ª é um piquenique
// em paz. O tentáculo que passa com ela pelo mar do hub também é daqui (comecarPassagem; quem chama é cenaDaIlhaNova.js).
// Cada cena é uma função do tempo: o lugar de cada um sai de uma lista de momentos [segundo, x, y, z]
// (seguirCaminho). Por isso pular é só pôr o tempo no fim.
// O palco (versão 1.0.77) é a ilha da macaquinha, e a câmera olha sempre para o norte: ele à esquerda (x < 0),
// ela à direita, z > 0 é para a câmera, e o mar com o sol descendo fica atrás (z < 0).
import * as THREE from 'three';
import { criarCorpoDeEnguia } from './corpoDeEnguia.js';
import { criarKrakenAbissal, posarKraken, POSE_ZERADA_DO_KRAKEN } from './chefesIlustrados/krakenAbissal.js';
import { criarModeloDoMorador, posarMorador } from './modelosDosMoradores.js';
import { criarBananaSolta } from './banana.js';
import { criarEstadoDaAnimacao, animarPersonagem, limitarDobraDosCotovelos, alcancarPonto } from './animacaoDoPersonagem.js';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, definirExpressao } from './personagem.js';
import { criarTuboPorCaminho } from './geometriaFacetada.js';
import { enquadrarLivre, tremerCamera } from './camera.js';
import { tocarBeijo, tocarSplash, tocarTapa, tocarRisadaDoChefe, tocarMacaco, tocarEstrelaAparecendo, tocarBaqueDeMadeira, tocarTerremoto, tocarYoink } from './sons.js';

// ===== Valores para ajustar testando =====
// Onde cada um fica no começo da cena (x dele é o negativo do dela) e quanto o palco fica na frente da toalha
const MARCAS = { 1: 0.5, 2: 1.7, 3: 1.05, 4: 0.65, 5: 0.6, 6: 1.05 };
const NA_FRENTE_DA_TOALHA = 1.9; // metros
const AVANCOS = { 1: 0, 2: NA_FRENTE_DA_TOALHA, 3: 0, 4: NA_FRENTE_DA_TOALHA, 5: NA_FRENTE_DA_TOALHA, 6: 0 };
const VELOCIDADE_ATE_A_MARCA = 2.2; // metros por segundo
const DURACOES = { 1: 13.6, 2: 10.5, 3: 12, 4: 12.5, 5: 21.5, 6: 10.5 }; // segundos
// O beijo na toalha: segundos desde que se sentam
const BEIJO = 3; // as cabeças se encostam
const FIM_DO_BEIJO = 4.4;
const LADO_NA_TOALHA = 0.44; // metros do meio até cada um
const VIRADOS_UM_PARA_O_OUTRO = 0.75; // radianos (0 = de frente para a câmera)
// Altura do sol em cada cena: [segundo, raios acima do mar]. 1 = encostando no mar, que é a hora do beijo
const SOL = {
  1: [[0, 1.5], [BEIJO, 1], [13, 0.75]], 2: [[0, 1.5], [10, 1]], 3: [[0, 1.5], [12, 1]], 4: [[0, 1.5], [12, 1]],
  5: [[0, 1.5], [14, 1.35], [18.2, 1], [21.5, 0.35]], 6: [[0, 1.5], [7.6, 1], [10.5, 0.35]],
};
const RAPIDEZ_DA_CAMERA = 3.2;
// ========================================

const NIVEL_DO_MAR = -0.45;
const GOMOS_DA_CURVA = 18;
const GOMOS_DA_PONTA = 11;
const GOMOS = GOMOS_DA_CURVA + GOMOS_DA_PONTA;
const RAIO_DO_ABRACO = 0.36; // metros: a volta da ponta em quem ele pega
const ALTURA_DA_CINTURA = 0.58;
const CORES_DO_TENTACULO = { costas: 0x8c1c3a, barriga: 0xd0a078, mancha: 0xf0862a, barbatana: 0x4a1030 }; // as do tentáculo da luta (krakenGigante.js);
const AMIGOS = [
  // chega: segundo em que entra; de onde e até onde; assiste: onde ficam vendo o beijo
  { id: 'eremita', chega: 6.6, de: [-5, 0, -2], ate: [-1.15, 0, -2.2], assiste: [-1.85, 0, -2.4], tamanho: 1.1 },
];

const limitar = (valor) => Math.min(1, Math.max(0, valor));
const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);
const passar = (tempo, comeco, fim) => suavizar(limitar((tempo - comeco) / (fim - comeco)));
// Sobe de 0 a 1 e volta, entre comeco e fim
const pulsar = (tempo, comeco, fim) => Math.sin(limitar((tempo - comeco) / (fim - comeco)) * Math.PI);

function seguirCaminho(chaves, tempo, saida) {
  let i = 0;
  while (i < chaves.length - 1 && tempo >= chaves[i + 1][0]) i++;
  const de = chaves[i];
  const para = chaves[Math.min(i + 1, chaves.length - 1)];
  const fracao = para === de ? 0 : suavizar(limitar((tempo - de[0]) / (para[0] - de[0])));
  return saida.set(de[1] + (para[1] - de[1]) * fracao, de[2] + (para[2] - de[2]) * fracao, de[3] + (para[3] - de[3]) * fracao);
}

// ---------- Modelos ----------

function criarTentaculo(opcoes) {
  const raios = Array.from({ length: GOMOS }, (_, i) => (i < GOMOS_DA_CURVA
    ? 0.6 - 0.44 * Math.pow(i / GOMOS_DA_CURVA, 0.8)
    : 0.16 - (0.09 * (i - GOMOS_DA_CURVA)) / GOMOS_DA_PONTA)); // a ponta fina deixa ver quem ele pegou
  return criarCorpoDeEnguia({ raios, alturasDaBarbatana: raios.map(() => 0), lados: 8, contorno: 0.045, semTorcer: true, cores: CORES_DO_TENTACULO }, opcoes);
}

// Uma parede de água com a crista virada para +x, e a espuma na ponta
function criarOnda(opcoes) {
  const grupo = new THREE.Group();
  const criarParede = () => {
    const perfil = new THREE.Shape([[-3.2, -1], [-2.2, 0.5], [-1.2, 1.9], [-0.2, 2.8], [0.7, 3], [1.4, 2.6], [1.5, 2.1], [0.9, 2.3], [0.5, 1.7], [0.5, 0.8], [1, -0.2], [1.6, -1]].map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(perfil, { depth: 9, bevelEnabled: false }).translate(0, 0, -9.2);
  };
  adicionarPecaComContorno(grupo, 'onda-parede', criarParede, obterMaterial(0x35a7d6, opcoes, { brilho: 0x0a3a50 }), opcoes, 0.05);
  const espuma = obterMaterial(0xffffff, opcoes, { brilho: 0x334455 });
  const criarEspuma = (x, y, raio) => () => criarTuboPorCaminho(Array.from({ length: 12 }, (_, i) => [x + (i % 2) * 0.12, y + (i % 3) * 0.08, -9.1 + i * 0.83, i === 11 ? raio * 0.35 : raio * (0.85 + (i % 2) * 0.3)]), { lados: 6 });
  adicionarPecaComContorno(grupo, 'onda-crista', criarEspuma(1.3, 2.45, 0.34), espuma, opcoes, 0.045);
  // A espuma que desce pela frente, acompanhando a curva
  adicionarPecaComContorno(grupo, 'onda-risco', () => criarTuboPorCaminho([[-2.1, 0.3, -0.18, 0.03], [-1.1, 1.6, -0.18, 0.09], [-0.1, 2.35, -0.18, 0.11], [0.7, 2.5, -0.18, 0.08], [1.2, 2.3, -0.18, 0.03]], { lados: 5 }), espuma, opcoes, 0.03);
  adicionarPecaComContorno(grupo, 'onda-pe', criarEspuma(1.2, 0, 0.3), espuma, opcoes, 0.045);
  return grupo;
}

// Casca de banana: quatro tiras caídas em volta do cabinho
function criarCasca(opcoes) {
  const casca = new THREE.Group();
  const amarelo = obterMaterial(0xffd83a, opcoes);
  for (let i = 0; i < 4; i++) {
    const tira = new THREE.Group();
    tira.rotation.y = (i * Math.PI) / 2;
    adicionarFolhaComContorno(tira, 'casca-tira', [[-0.05, 0.12, 0], [0.05, 0.12, 0], [0.1, 0.05, 0.16], [0.06, -0.12, 0.3], [0, -0.2, 0.34], [-0.06, -0.12, 0.3], [-0.1, 0.05, 0.16]], amarelo, opcoes, 1.2, [0, -0.01, -0.01]);
    casca.add(tira);
  }
  adicionarPecaComContorno(casca, 'casca-cabo', () => criarTuboPorCaminho([[0, 0.08, 0, 0.05], [0.02, 0.24, 0, 0.03]], { lados: 5 }), obterMaterial(0x8a6a2a, opcoes), opcoes, 0.02);
  return casca;
}

function criarEstrela(opcoes) {
  const estrela = new THREE.Group();
  const pontos = Array.from({ length: 8 }, (_, i) => {
    const raio = i % 2 ? 0.3 : 1.3;
    return [Math.cos((i * Math.PI) / 4) * raio, Math.sin((i * Math.PI) / 4) * raio, 0];
  });
  adicionarFolhaComContorno(estrela, 'estrela-do-kraken', pontos, obterMaterial(0xfff2a0, opcoes, { brilho: 0xffe070 }), opcoes, 1);
  return estrela;
}

// ---------- As cenas ----------

// efeitos: { espirro(x, y, z, tamanho), fumaca(x, y, z, tamanho), coracoes(x, y, z, quantidade), avisar(texto),
// derrubar(estaNaFrente(x, z)) } (no mundo)
// Devolve { cena, comecar(numero, dados), atualizar(segundos) => terminou, pular(), terminar() }
export function criarCenasDeChegada(opcoes, efeitos) {
  const palco = new THREE.Group();
  palco.visible = false;
  // Criados só quando a cena precisa (a do final tem o Kraken e os amigos)
  const pecas = {};
  const obterPeca = (nome, criar) => {
    if (!pecas[nome]) {
      pecas[nome] = criar();
      palco.add(pecas[nome].modelo);
    }
    return pecas[nome];
  };
  const obterTentaculo = () => obterPeca('tentaculo', () => {
    const corpo = criarTentaculo(opcoes);
    return { modelo: corpo.grupo, corpo };
  });
  const obterSimples = (nome, criar) => obterPeca(nome, () => ({ modelo: criar(opcoes) })).modelo;
  const obterAmigos = () => AMIGOS.map((amigo) => obterPeca(amigo.id, () => {
    const feito = criarModeloDoMorador(amigo.id, opcoes);
    feito.modelo.scale.setScalar(amigo.tamanho);
    return feito;
  }));

  let numero = 0;
  let tempo = 0;
  let tempoAntes = 0;
  let segundos = 0;
  let maosDadas = 0; // 0 a 1, na toalha
  let camera = null;
  let ele = null;
  let ela = null;
  const posicaoDaCamera = new THREE.Vector3();
  const alvoDaCamera = new THREE.Vector3();
  // Reaproveitados
  const ponto = new THREE.Vector3();
  const pontoDepois = new THREE.Vector3();
  const noMundo = new THREE.Vector3();
  const alvo = new THREE.Vector3();
  const base = new THREE.Vector3();
  const poseDoKraken = { ...POSE_ZERADA_DO_KRAKEN };

  const naHora = (instante) => tempoAntes < instante && tempo >= instante;
  const levarAoMundo = (x, y, z) => palco.localToWorld(noMundo.set(x, y, z));
  const espirrar = (x, z, tamanho) => {
    const { x: mundoX, y, z: mundoZ } = levarAoMundo(x, NIVEL_DO_MAR, z);
    efeitos.espirro(mundoX, y, mundoZ, tamanho);
    tocarSplash(tamanho > 1.2);
  };
  const soltarCoracoes = (x, y, z, quantidade) => {
    levarAoMundo(x, y, z);
    efeitos.coracoes(noMundo.x, noMundo.y, noMundo.z, quantidade);
  };
  const soltarFumaca = (x, y, z, tamanho) => {
    levarAoMundo(x, y, z);
    efeitos.fumaca(noMundo.x, noMundo.y, noMundo.z, tamanho);
  };

  // Põe um dos dois no lugar do caminho; andando, vira para onde vai e mexe as pernas
  function guiar(ator, chaves, olharX, olharZ) {
    seguirCaminho(chaves, tempo, ponto);
    seguirCaminho(chaves, tempo + 0.06, pontoDepois);
    const andouX = pontoDepois.x - ponto.x;
    const andouZ = pontoDepois.z - ponto.z;
    const rapidez = Math.hypot(andouX, andouZ) / 0.06;
    const estaNoChao = ponto.y < 0.02;
    const andando = estaNoChao ? limitar(rapidez / 3.5) : 0;
    const anguloDesejado = andando > 0.12 ? Math.atan2(andouX, andouZ) : Math.atan2((olharX - ponto.x), olharZ - ponto.z);
    const falta = Math.atan2(Math.sin(anguloDesejado - ator.angulo), Math.cos(anguloDesejado - ator.angulo));
    ator.angulo += falta * (segundos > 0 ? 1 - Math.exp(-14 * segundos) : 1);
    animarPersonagem(ator.juntas, ator.animacao, segundos, andando, 0);
    ator.x = ponto.x;
    ator.y = ponto.y;
    ator.z = ponto.z;
    ator.inclinar = 0;
    ator.tombar = 0;
    ator.giro = 0;
    ator.modelo.visible = true;
  }
  function assentar(ator) {
    levarAoMundo(ator.x, ator.y, ator.z);
    if (ator.modelo.parent) ator.modelo.parent.worldToLocal(noMundo);
    ator.modelo.position.copy(noMundo);
    if (ator.sombra) ator.sombra.visible = ator.y < 0.05; // no ar, ela subiria junto
    ator.modelo.rotation.set(ator.inclinar, palco.rotation.y + ator.angulo + ator.giro, ator.tombar);
  }
  const fazerCara = (ator, expressao) => definirExpressao(ator.juntas.rosto, expressao);
  // forca 0 a 1: leva os braços da pose de agora até o ângulo (-1.5: para a frente; -2.9: para cima)
  function erguerBracos(ator, angulo, forca, abertura = 0.25) {
    const { ombroDireito, ombroEsquerdo, cotoveloDireito, cotoveloEsquerdo } = ator.juntas;
    for (const [ombro, cotovelo, sinal] of [[ombroDireito, cotoveloDireito, -1], [ombroEsquerdo, cotoveloEsquerdo, 1]]) {
      ombro.rotation.x += (angulo - ombro.rotation.x) * forca;
      ombro.rotation.z += (sinal * abertura - ombro.rotation.z) * forca;
      cotovelo.rotation.x += (-0.25 - cotovelo.rotation.x) * forca;
    }
    limitarDobraDosCotovelos(ator.juntas);
  }
  function sentar(ator, forca) {
    const { quadril, pernaDireita, pernaEsquerda, joelhoDireito, joelhoEsquerdo } = ator.juntas;
    quadril.position.y += (0.2 - quadril.position.y) * forca;
    for (const [perna, joelho, sinal] of [[pernaDireita, joelhoDireito, -1], [pernaEsquerda, joelhoEsquerdo, 1]]) {
      perna.rotation.x += (-1.4 - perna.rotation.x) * forca;
      perna.rotation.z = sinal * 0.25 * forca;
      joelho.rotation.x += (0.2 - joelho.rotation.x) * forca;
    }
  }
  // O beijo na toalha (versão 1.0.77, no lugar do antigo, em que o corpo inteiro tombava): sentados lado a
  // lado, dão as mãos e se olham; só a cabeça e um pouco do tronco chegam perto. "desde": segundos sentados
  function namorar(desde, z, levantando = 0) {
    const sentados = passar(desde, 0, 0.6) * (1 - levantando);
    const seOlham = passar(desde, 0.9, 1.5) * (1 - levantando);
    const perto = passar(desde, 2.1, BEIJO) * (1 - passar(desde, FIM_DO_BEIJO, FIM_DO_BEIJO + 0.7));
    maosDadas = passar(desde, 0.6, 1.3) * (1 - levantando);
    for (const [ator, sinal] of [[ele, 1], [ela, -1]]) {
      ator.angulo += (sinal * VIRADOS_UM_PARA_O_OUTRO - ator.angulo) * passar(desde, 0, 0.6) * (1 - levantando);
      sentar(ator, sentados);
      const { cabeca, tronco } = ator.juntas;
      cabeca.rotation.y += (sinal * (Math.PI / 2 - VIRADOS_UM_PARA_O_OUTRO) * 0.92 - cabeca.rotation.y) * seOlham;
      cabeca.rotation.x += (0.05 * perto - cabeca.rotation.x) * seOlham;
      // De ladinho, cada um para um lado: os focinhos não batem de frente
      cabeca.rotation.z += (sinal * 0.05 - 0.16 * perto - cabeca.rotation.z) * seOlham;
      tronco.rotation.x += 0.07 * perto;
      tronco.rotation.z -= sinal * 0.07 * perto;
      if (desde > 0) fazerCara(ator, perto > 0.55 ? 'olhosFechados' : 'feliz');
    }
    if (naHora(tempo - desde + BEIJO)) {
      tocarBeijo();
      soltarCoracoes(0, 1.25, z + 0.1, 5);
    }
    if (desde > BEIJO && desde < FIM_DO_BEIJO + 1 && Math.floor(desde / 0.45) !== Math.floor((desde - segundos) / 0.45)) soltarCoracoes(0, 1.35, z, 1);
  }
  // As mãos de dentro se encontram no meio dos dois, na frente. Depois de assentar: usa o lugar de verdade
  function juntarMaos() {
    levarAoMundo((ele.x + ela.x) / 2, 0.36, (ele.z + ela.z) / 2 + 0.3);
    for (const [ator, mao] of [[ele, 'esquerda'], [ela, 'direita']]) {
      ator.modelo.updateWorldMatrix(true, true);
      alcancarPonto(ator.juntas, mao, ator.juntas.tronco.worldToLocal(ponto.copy(noMundo)), maosDadas);
    }
  }
  function espernear(ator, forca) {
    const { pernaDireita, pernaEsquerda } = ator.juntas;
    pernaDireita.rotation.x = Math.sin(tempo * 15) * 0.7 * forca;
    pernaEsquerda.rotation.x = -Math.sin(tempo * 15) * 0.7 * forca;
    erguerBracos(ator, -2.6 + Math.sin(tempo * 17) * 0.25, forca, 0.5);
  }
  function pularDeAlegria(ator, forca) {
    ator.y += Math.abs(Math.sin(tempo * 7)) * 0.35 * forca;
    erguerBracos(ator, -2.8, forca, 0.35);
  }

  // O corpo sobe do mar numa curva até o alvo; a ponta dá uma volta e meia nele (enrolado = 1) ou faz um gancho
  function moldarTentaculo(enrolado) {
    const { corpo } = obterTentaculo();
    corpo.grupo.visible = true;
    const { pontos } = corpo;
    const pescocoY = Math.max(alvo.y + 1.6, base.y + 5);
    const chegadaZ = alvo.z - RAIO_DO_ABRACO;
    for (let i = 0; i < GOMOS; i++) {
      let x;
      let y;
      let z;
      if (i < GOMOS_DA_CURVA) {
        const f = i / (GOMOS_DA_CURVA - 1);
        const g = 1 - f;
        const [a, b, c, d] = [g * g * g, 3 * g * g * f, 3 * g * f * f, f * f * f];
        const balanco = Math.sin(tempo * 2.6 - i * 0.4) * 0.18 * Math.sin(f * Math.PI);
        x = (a + b) * base.x + (c + d) * alvo.x + balanco;
        y = a * base.y + b * pescocoY + c * (alvo.y + 1.3) + d * alvo.y;
        z = a * base.z + b * (base.z + 0.6) + c * (chegadaZ - 1.8) + d * chegadaZ;
      } else {
        const f = (i - GOMOS_DA_CURVA + 1) / GOMOS_DA_PONTA;
        const volta = f * Math.PI * 2.9;
        const gancho = f * (3.6 + Math.sin(tempo * 4) * 0.3);
        x = alvo.x + Math.sin(volta) * RAIO_DO_ABRACO * enrolado;
        y = alvo.y + (0.16 - f * 0.34) * enrolado + (-Math.sin(gancho) * 0.45 + f * 0.1) * (1 - enrolado);
        z = alvo.z - Math.cos(volta) * RAIO_DO_ABRACO * enrolado + (-RAIO_DO_ABRACO + (1 - Math.cos(gancho)) * 0.45) * (1 - enrolado);
      }
      pontos[i * 3] = x;
      pontos[i * 3 + 1] = y;
      pontos[i * 3 + 2] = z;
    }
    corpo.atualizar();
  }

  // Sai do mar, mergulha em (x, z), enrola, ergue e leva para o fundo. "pega": o segundo do abraço.
  // Devolve 1 enquanto segura quem pegou (o lugar está em alvo)
  function levarParaOMar(pega, x, z) {
    base.set(x * 0.4 + 0.5, -2.4, -11);
    seguirCaminho([
      [pega - 3, base.x, -3.5, -9.5], [pega - 1.7, x, 3.9, z - 2.6], [pega - 0.65, x, 4.1, z - 2.4], [pega, x, ALTURA_DA_CINTURA, z],
      [pega + 0.3, x, ALTURA_DA_CINTURA, z], [pega + 1.1, x * 0.6, 3, z - 1.6], [pega + 2.4, x * 0.6, 2.7, z - 2], [pega + 3.1, base.x, 3.6, -8], [pega + 3.6, base.x, -3.5, -9.5],
    ], tempo, alvo);
    if (naHora(pega - 3)) tocarTerremoto();
    if (naHora(pega - 2.7)) espirrar(base.x, -9.5, 2);
    if (naHora(pega)) {
      tocarTapa();
      tremerCamera(0.2);
    }
    if (naHora(pega + 1.2)) tocarRisadaDoChefe();
    if (naHora(pega + 3.3)) espirrar(base.x, -9.5, 2.4);
    const estaNoMar = tempo < pega - 3 || tempo > pega + 3.6;
    if (estaNoMar) {
      if (pecas.tentaculo) pecas.tentaculo.modelo.visible = false;
    } else moldarTentaculo(passar(tempo, pega - 0.05, pega + 0.2));
    return tempo >= pega ? 1 : 0;
  }
  // Ela na ponta do tentáculo, esperneando; no fundo do mar, some
  function pendurar(ator, soltaBeijo) {
    ator.x = alvo.x;
    ator.y = Math.max(0, alvo.y - ALTURA_DA_CINTURA);
    ator.z = alvo.z;
    ator.angulo = 0; // de frente para a câmera
    ator.tombar = Math.sin(tempo * 5) * 0.15;
    espernear(ator, 1);
    fazerCara(ator, 'bocaAberta');
    if (alvo.y < -1.5) ator.modelo.visible = false;
    if (naHora(soltaBeijo)) {
      tocarBeijo();
      soltarCoracoes(alvo.x, alvo.y + 1, alvo.z + 0.4, 3);
    }
  }
  // ----- No hub (versão 1.1.34): o tentáculo leva a macaquinha por trás das ilhas -----
  // O corpo sai do mar atrás de quem ele segura; mais fundo, some inteiro
  const ATRAS_NA_PASSAGEM = 3.4;
  const FUNDO_PELA_PONTA = 6.4;
  function passarPeloMar(segundosDoQuadro, x, y) {
    segundos = segundosDoQuadro;
    tempoAntes = tempo;
    tempo += segundos;
    alvo.set(x, y, 0);
    base.set(x - 1.2, Math.min(-2.4, y - FUNDO_PELA_PONTA), -ATRAS_NA_PASSAGEM);
    animarPersonagem(ela.juntas, ela.animacao, segundos, 0, 0);
    ela.modelo.visible = true;
    pendurar(ela, -1);
    moldarTentaculo(1);
    assentar(ela);
  }

  // Ficou sozinho: corre até perto do mar, estica os braços e vira para a câmera, decidido
  function ficarParaTras(comeco) {
    const chamando = passar(tempo, comeco, comeco + 0.4) * (1 - passar(tempo, comeco + 1.6, comeco + 2));
    erguerBracos(ele, -1.7, chamando, 0.1);
    fazerCara(ele, tempo > comeco + 2 ? 'bravo' : 'bocaAberta');
    if (naHora(comeco + 2)) tocarMacaco();
  }

  function filmar(chaves, chavesDoAlvo) {
    const fracao = segundos > 0 ? 1 - Math.exp(-RAPIDEZ_DA_CAMERA * segundos) : 0;
    seguirCaminho(chaves, tempo, ponto);
    posicaoDaCamera.lerp(levarAoMundo(ponto.x, ponto.y, ponto.z), tempo === tempoAntes ? 1 : fracao);
    seguirCaminho(chavesDoAlvo, tempo, ponto);
    alvoDaCamera.lerp(levarAoMundo(ponto.x, ponto.y, ponto.z), tempo === tempoAntes ? 1 : fracao);
    // Acabou: olha mais para baixo, e eles sobem para cima do painel do fim
    const quantoBaixar = passar(tempo, DURACOES[numero], DURACOES[numero] + 1.2) * posicaoDaCamera.distanceTo(alvoDaCamera) * 0.32;
    ponto.set(alvoDaCamera.x, alvoDaCamera.y - quantoBaixar, alvoDaCamera.z);
    enquadrarLivre(camera, posicaoDaCamera, ponto, segundos);
  }

  const cenas = {
    // O beijo na toalha; depois, o tentáculo sai do mar e a leva
    1() {
      const SUSTO = 6.4;
      const PEGA = 8.1;
      const emPe = passar(tempo, SUSTO, SUSTO + 0.4);
      guiar(ele, [[PEGA + 0.4, -LADO_NA_TOALHA, 0, 0], [PEGA + 1.4, -0.3, 0, -1.6]], tempo > PEGA + 3 ? 0 : 0.4, tempo > PEGA + 3 ? 9 : tempo > SUSTO ? -9 : 0);
      guiar(ela, [[0, LADO_NA_TOALHA, 0, 0]], tempo > SUSTO ? 0.3 : -0.4, tempo > SUSTO ? -9 : 0);
      if (emPe < 1) namorar(tempo, 0, emPe);
      const foiPega = levarParaOMar(PEGA, LADO_NA_TOALHA, 0);
      if (tempo > SUSTO - 0.4) for (const ator of [ele, ela]) fazerCara(ator, 'bocaAberta');
      if (foiPega) pendurar(ela, PEGA + 1.8);
      if (tempo > PEGA + 0.4) ficarParaTras(PEGA + 1);
      filmar(
        [[0, 0, 1.5, 4.4], [BEIJO, 0, 1.2, 3], [FIM_DO_BEIJO + 0.6, 0, 1.2, 3], [SUSTO + 0.6, 0.2, 2, 6.2], [PEGA + 1.6, 0.2, 2.2, 5.4], [13.1, 0, 1.7, 2.6]],
        [[0, 0, 0.8, 0], [BEIJO, 0, 0.82, 0], [FIM_DO_BEIJO + 0.6, 0, 0.82, 0], [SUSTO + 0.6, 0.2, 1.7, -1.5], [PEGA + 2.4, 0.2, 1.9, -2], [13.1, -0.2, 0.9, -1.4]],
      );
    },

    // Ela corre e pula no colo dele; a onda gigante vem e ela vai embora surfando
    2() {
      const PULO = 1.1;
      const ONDA = 5.6; // segundo em que passa por ele
      const onda = obterSimples('onda', criarOnda);
      const ondaX = -9 + (tempo - (ONDA - 1.5)) * 4.8;
      onda.visible = tempo > ONDA - 1.5 && tempo < ONDA + 2.6;
      onda.position.set(ondaX, Math.sin(tempo * 9) * 0.05, 0);
      guiar(ele, [[0, -1.6, 0, 0]], tempo > ONDA + 1.6 ? -1.6 : 2, tempo > ONDA + 1.6 ? 9 : 0);
      const noColo = passar(tempo, PULO, PULO + 0.45);
      guiar(ela, [[0, 1.8, 0, 0], [PULO, -0.5, 0, 0], [PULO + 0.2, -0.9, 0.7, 0], [PULO + 0.45, -1.2, 0.55, 0]], -2, 0);
      fazerCara(ele, 'feliz');
      fazerCara(ela, 'feliz');
      if (tempo < PULO + 0.45) erguerBracos(ela, -1.6, passar(tempo, 0, 0.4), 0.6);
      if (naHora(PULO + 0.4)) {
        tocarBeijo();
        soltarCoracoes(-1.4, 1.6, 0, 4);
      }
      if (naHora(ONDA - 1.6)) tocarTerremoto();
      if (tempo < ONDA) {
        // Os dois rodando, ela agarrada no pescoço dele
        const rodando = passar(tempo, PULO + 0.6, PULO + 2.9) * Math.PI * 4;
        const angulo = Math.PI / 2 + rodando;
        ele.angulo = noColo > 0 ? angulo : ele.angulo;
        if (noColo >= 1) {
          ela.x = -1.6 + Math.sin(angulo) * 0.42;
          ela.z = Math.cos(angulo) * 0.42;
          ela.angulo = angulo + Math.PI;
          ela.inclinar = -0.12;
        }
        erguerBracos(ela, -1.5, noColo, -0.1);
        erguerBracos(ele, -1.15, noColo, 0.12);
        const { pernaDireita, pernaEsquerda, joelhoDireito, joelhoEsquerdo } = ela.juntas;
        pernaDireita.rotation.x = pernaEsquerda.rotation.x = -0.5 * noColo;
        joelhoDireito.rotation.x = joelhoEsquerdo.rotation.x = 1.5 * noColo;
        if (tempo > ONDA - 1) for (const ator of [ele, ela]) fazerCara(ator, 'bocaAberta');
      } else {
        if (naHora(ONDA)) {
          espirrar(-1.6, 0, 1.6);
          tremerCamera(0.35);
        }
        // Ela, em cima da crista, de braços abertos
        ela.x = Math.max(-1.2, ondaX + 0.3);
        ela.y = 0.55 + 2.35 * passar(tempo, ONDA, ONDA + 0.45);
        ela.z = 0.1;
        ela.angulo = Math.PI / 5;
        ela.tombar = Math.sin(tempo * 6) * 0.18;
        for (const ombro of [ela.juntas.ombroDireito, ela.juntas.ombroEsquerdo]) ombro.rotation.z = ombro === ela.juntas.ombroDireito ? -1.5 : 1.5;
        if (tempo > ONDA + 2.6) ela.modelo.visible = false;
        if (naHora(ONDA + 1)) soltarCoracoes(ela.x, 4, 0.6, 2);
        if (naHora(ONDA + 2.4)) espirrar(8, -1, 2);
        // Ele roda na água e cai sentado, tonto
        const rolando = passar(tempo, ONDA, ONDA + 1.2);
        ele.y = pulsar(tempo, ONDA, ONDA + 1.2) * 1.3;
        ele.inclinar = -rolando * Math.PI * 2;
        const levantando = passar(tempo, ONDA + 3.4, ONDA + 3.9);
        sentar(ele, rolando * (1 - levantando));
        fazerCara(ele, tempo < ONDA + 3.4 ? 'tonto' : 'bravo');
        if (naHora(ONDA + 1.15)) {
          soltarFumaca(-1.6, 0, 0, 0.8);
          tocarBaqueDeMadeira();
        }
        if (naHora(ONDA + 3.5)) tocarMacaco();
      }
      filmar([[0, 0, 1.9, 6.2], [1.6, -0.9, 1.9, 5], [ONDA - 1.2, -0.6, 2.2, 6.8], [ONDA + 0.3, -0.4, 2.4, 7], [ONDA + 0.9, 0.5, 2.4, 7], [ONDA + 2, -0.6, 2, 6.2], [9.6, -1.6, 1.6, 3.8]], [[0, 0, 1, 0], [1.6, -1.1, 1.1, 0], [ONDA - 1.2, -1, 1.4, 0], [ONDA + 0.3, -0.4, 1.7, 0], [ONDA + 0.9, 0.5, 1.9, 0], [ONDA + 2, -1, 1.2, 0], [9.6, -1.6, 0.8, 0]]);
    },

    // Piquenique: o tentáculo rouba a banana e, depois, ela
    3() {
      const ROUBA = 3.4;
      const PEGA = 7.4;
      const banana = obterSimples('banana', criarBananaSolta);
      const casca = obterSimples('casca', criarCasca);
      guiar(ele, [[PEGA + 0.4, -1.05, 0, 0], [PEGA + 1.4, -0.3, 0, -1.8]], tempo > PEGA + 3.4 ? -0.3 : 1, tempo > PEGA + 3.4 ? 9 : tempo > PEGA ? -9 : 0);
      guiar(ela, [[0, 1.05, 0, 0]], tempo > ROUBA && tempo < PEGA - 1.4 ? 1 : -1, tempo > ROUBA && tempo < PEGA - 1.4 ? -9 : 0);
      sentar(ele, passar(tempo, 0, 0.5) * (1 - passar(tempo, ROUBA + 0.1, ROUBA + 0.5)));
      const emPe = passar(tempo, ROUBA + 0.1, ROUBA + 0.5);
      sentar(ela, passar(tempo, 0, 0.5) * (1 - emPe));
      fazerCara(ele, tempo > ROUBA - 0.5 ? 'bocaAberta' : 'feliz');
      fazerCara(ela, tempo > ROUBA ? 'bravo' : 'feliz');
      // A banana na mão dela, oferecida a ele
      if (tempo < ROUBA + 0.6) erguerBracos(ela, -1.5, passar(tempo, 0.6, 1), 0);
      banana.visible = tempo > 0.6 && tempo < ROUBA + 1.4;
      banana.position.set(0.55, 0.62, 0);
      banana.rotation.z = 0;
      if (naHora(1)) soltarCoracoes(0, 1.6, 0, 2);
      let foiPega = 0;
      if (tempo < ROUBA + 1.7) {
        base.set(0.7, -2.4, -11);
        seguirCaminho([[1.2, 0.7, -3.5, -9.5], [2.4, 0.45, 2.7, -2.4], [ROUBA - 0.35, 0.45, 2.5, -1.7], [ROUBA, 0.55, 0.62, 0], [ROUBA + 0.25, 0.55, 0.62, 0], [ROUBA + 1.5, 0.7, -3.5, -9.5]], tempo, alvo);
        if (naHora(1.4)) espirrar(0.7, -9.5, 1.4);
        if (tempo > 1.2) moldarTentaculo(passar(tempo, ROUBA, ROUBA + 0.2) * 0.4);
        if (tempo > ROUBA) banana.position.set(alvo.x, alvo.y, alvo.z);
        if (naHora(ROUBA)) tocarTapa();
        if (naHora(ROUBA + 1.2)) espirrar(0.7, -9.5, 1.2);
      } else foiPega = levarParaOMar(PEGA, 1.05, 0);
      // "Ei!": ela pula de raiva
      const comRaiva = tempo > ROUBA + 0.5 && tempo < PEGA - 1.2 ? 1 : 0;
      ela.y += Math.abs(Math.sin(tempo * 9)) * 0.16 * comRaiva;
      erguerBracos(ela, -2.5 + Math.sin(tempo * 18) * 0.4, comRaiva, 0.3);
      if (naHora(ROUBA + 0.6)) tocarMacaco();
      if (foiPega) pendurar(ela, PEGA + 1.9);
      if (tempo > PEGA + 0.4) ficarParaTras(PEGA + 1.4);
      // A casca volta do mar e cai na cabeça dele
      const CAI = PEGA + 4.2;
      casca.visible = tempo > CAI - 0.9;
      seguirCaminho([[CAI - 0.9, 0.5, 0, -9.5], [CAI - 0.45, -0.2, 4.6, -5], [CAI, -0.3, 1.62, -1.8]], tempo, ponto);
      casca.position.set(ponto.x, ponto.y, ponto.z);
      casca.rotation.set((1 - passar(tempo, CAI - 0.9, CAI)) * 9, 0, 0);
      if (naHora(CAI)) tocarTapa();
      filmar([[0, 0, 1.9, 4.6], [2, 0, 2.1, 5.8], [PEGA + 2.4, 0, 2.2, 5.8], [PEGA + 4, -0.3, 1.8, 2]], [[0, 0, 0.8, 0], [2, 0, 1.3, -0.8], [PEGA - 2, 0.1, 1.6, -1.2], [PEGA + 2.4, 0, 1.8, -1.8], [PEGA + 4, -0.3, 1.15, -1.8]]);
    },

    // Ela está pronta para lutar: tapa, tapa, tapa... e o tentáculo volta por trás
    4() {
      const PEGA = 8.6;
      const TAPAS = [2.6, 3.9, 5.1];
      const festa = passar(tempo, 5.8, 6) * (1 - passar(tempo, 7.3, 7.5));
      const olhamParaOMar = tempo > 1 && tempo < 5.8;
      guiar(ele, [[PEGA + 0.4, -0.65, 0, 0], [PEGA + 1.4, -0.4, 0, -1.7]], tempo > PEGA + 3 ? -0.4 : olhamParaOMar ? 0 : 1, tempo > PEGA + 3 ? 9 : olhamParaOMar || tempo > PEGA ? -9 : 0);
      guiar(ela, [[0, 0.65, 0, 0]], olhamParaOMar ? 0.2 : -1, olhamParaOMar ? -9 : 0);
      fazerCara(ele, olhamParaOMar ? 'bravo' : 'feliz');
      fazerCara(ela, tempo < 5.8 ? 'bravo' : 'feliz');
      let foiPega = 0;
      if (tempo < 6.6) {
        // Mergulha três vezes; cada tapa o joga para trás
        base.set(0.4, -2.4, -11);
        const chaves = [[0.7, 0.4, -3.5, -9.5], [1.8, 0.4, 3.6, -2.8]];
        TAPAS.forEach((instante, i) => {
          const x = [0.7, -0.5, 0.1][i];
          chaves.push([instante - 0.4, x, 3, -2.6], [instante, x, 1.35, -0.85], [instante + 0.4, x * 2.2, 3.3, -4]);
        });
        chaves.push([6.5, 0.4, -3.5, -9.5]);
        seguirCaminho(chaves, tempo, alvo);
        if (tempo > 0.7) moldarTentaculo(0);
        if (naHora(1)) espirrar(0.4, -9.5, 2);
        if (naHora(6.2)) espirrar(0.4, -9.5, 1.6);
        TAPAS.forEach((instante, i) => {
          const golpe = pulsar(tempo, instante - 0.25, instante + 0.3);
          if (i !== 1) erguerBracos(ela, -1.7, golpe, -0.2);
          if (i !== 0) erguerBracos(ele, -1.7, golpe, -0.2);
          if (!naHora(instante)) return;
          tocarTapa();
          tremerCamera(0.15 + i * 0.08);
          soltarFumaca(alvo.x, 1, -0.9, 0.6);
          efeitos.avisar(['TAPA!', 'TAPA!', 'TAPÃO!'][i]);
        });
        if (naHora(TAPAS[2] + 0.5)) tocarMacaco();
      } else foiPega = levarParaOMar(PEGA, 0.65, 0);
      for (const ator of [ele, ela]) pularDeAlegria(ator, festa);
      if (naHora(6.4)) soltarCoracoes(0, 1.7, 0, 3);
      if (tempo > PEGA - 0.6) fazerCara(ele, 'bocaAberta');
      if (foiPega) pendurar(ela, PEGA + 1.8);
      if (tempo > PEGA + 0.4) ficarParaTras(PEGA + 1);
      filmar([[0, 0.3, 1.8, 4], [1.6, 0, 2, 5.6], [PEGA + 2, 0, 2.2, 5.6], [12, -0.4, 1.7, 2.4]], [[0, 0, 1, 0], [1.6, 0, 1.5, -1], [PEGA + 2, 0, 1.8, -1.6], [12, -0.4, 0.95, -1.6]]);
    },

    // O final verdadeiro
    5() {
      const PEGA = 4.6;
      const SOLTA = 8.4;
      const YOINK = 10.8;
      const SUMIU = 13.2;
      const kraken = obterPeca('kraken', () => criarKrakenAbissal(opcoes));
      const estrela = obterSimples('estrela', criarEstrela);
      const amigos = obterAmigos();
      const puxando = passar(tempo, YOINK - 1.4, YOINK - 0.9) * (1 - passar(tempo, YOINK + 0.1, YOINK + 0.5));
      const festa = passar(tempo, YOINK + 0.8, YOINK + 1.2) * (1 - passar(tempo, 14, 14.3));
      const SENTAM = 15.2;

      // O Kraken: sobe, ruge, apanha dos amigos e sai voando
      kraken.modelo.visible = tempo > 1.2 && tempo < SUMIU;
      seguirCaminho([[1.2, 0, -9, -17], [3, 0, -0.8, -16], [YOINK, 0, -0.8, -16], [YOINK + 0.7, -1, 8, -17], [SUMIU, 2.5, 15, -26]], tempo, ponto);
      const krakenX = ponto.x;
      kraken.modelo.position.set(ponto.x, ponto.y, ponto.z);
      kraken.modelo.scale.setScalar(0.6 - 0.55 * passar(tempo, YOINK + 0.5, SUMIU));
      const voando = limitar((tempo - YOINK) / (SUMIU - YOINK));
      kraken.modelo.rotation.set(voando > 0 ? 0.6 : 0, 0, voando * 9); // caído para a frente: embaixo ele é oco
      Object.assign(poseDoKraken, POSE_ZERADA_DO_KRAKEN);
      poseDoKraken.furia = pulsar(tempo, 2.8, 4.2);
      poseDoKraken.riso = tempo > PEGA && tempo < 6.6 ? 1 : 0;
      poseDoKraken.tonta = tempo > 7.2 ? 1 : 0;
      posarKraken(kraken.partes, poseDoKraken, tempo);
      if (naHora(1.2)) tocarTerremoto();
      if (naHora(1.9)) espirrar(-1.5, -12, 2.6);
      if (naHora(2.2)) espirrar(2, -12, 2.6);
      if (naHora(2.9)) {
        // O rugido derruba as pedras e os coqueiros na frente dele
        tocarRisadaDoChefe();
        efeitos.derrubar((x, z) => {
          palco.worldToLocal(noMundo.set(x, 0, z));
          return Math.abs(noMundo.x) < 2.8 && (noMundo.z < -1 || noMundo.z > 3); // (e na frente da câmera)
        });
      }
      if (tempo > 1.2 && tempo < 4 && Math.floor(tempo * 5) !== Math.floor(tempoAntes * 5)) tremerCamera(0.08);

      // Os dois
      const olhamParaOMar = tempo > 1.8 && tempo < YOINK + 2.4;
      guiar(ele, [[0, -0.6, 0, 0], [0.6, -0.38, 0, 0], [YOINK - 2, -0.38, 0, 0], [YOINK - 1.5, -0.42, 0, 0.1], [14.2, -0.42, 0, 0.1], [SENTAM, -LADO_NA_TOALHA, 0, -NA_FRENTE_DA_TOALHA]], olhamParaOMar ? -0.38 : 1, olhamParaOMar ? -9 : tempo > 14.2 ? -NA_FRENTE_DA_TOALHA : 0);
      guiar(ela, [[0, 0.6, 0, 0], [0.6, 0.38, 0, 0], [YOINK - 2, 0.38, 0, 0], [YOINK - 1.5, 0.42, 0, 0.1], [14.2, 0.42, 0, 0.1], [SENTAM, LADO_NA_TOALHA, 0, -NA_FRENTE_DA_TOALHA]], olhamParaOMar ? 0.38 : -1, olhamParaOMar ? -9 : tempo > 14.2 ? -NA_FRENTE_DA_TOALHA : 0);
      for (const ator of [ele, ela]) {
        fazerCara(ator, tempo > 1.6 && tempo < PEGA + 2 ? 'bocaAberta' : tempo >= PEGA + 2 && tempo < YOINK + 0.3 ? 'bravo' : 'feliz');
        erguerBracos(ator, -1.4, tempo < 1.6 ? passar(tempo, 0.4, 0.8) : 0, 0);
        erguerBracos(ator, -1.45, puxando, 0.05);
        ator.inclinar = -0.42 * puxando * passar(tempo, YOINK - 0.8, YOINK);
        pularDeAlegria(ator, festa);
      }
      if (tempo > SENTAM) namorar(tempo - SENTAM, -NA_FRENTE_DA_TOALHA);
      if (naHora(0.7)) soltarCoracoes(0, 1.5, 0, 3);

      // O tentáculo: pega a macaquinha, solta quando os amigos chegam e sobra na mão dos dois
      base.set(0.5, -2.4, -11.5);
      seguirCaminho([
        [2.6, 0.5, -3.5, -9.5], [3.4, 0.38, 4, -2.6], [PEGA - 0.4, 0.38, 4, -2.4], [PEGA, 0.38, ALTURA_DA_CINTURA, 0], [PEGA + 0.3, 0.38, ALTURA_DA_CINTURA, 0],
        [PEGA + 1.1, 0.5, 3, -1.5], [SOLTA, 0.4, 2.8, -1.2], [SOLTA + 0.7, 0, 1.7, -1.4], [YOINK - 1.4, 0, 1, -0.35], [YOINK - 0.7, 0, 1, -0.45], [YOINK, 0, 1, -0.05], [YOINK + 0.5, -1, 9, -14],
      ], tempo, alvo);
      const apanhando = tempo > 7 && tempo < SOLTA ? 1 : 0;
      alvo.x += Math.sin(tempo * 40) * 0.08 * Math.max(apanhando, puxando);
      base.y += passar(tempo, YOINK, YOINK + 0.5) * 12; // vai atrás do dono
      if (tempo > 2.6 && tempo < YOINK + 0.12) moldarTentaculo(passar(tempo, PEGA - 0.05, PEGA + 0.2) * (1 - passar(tempo, SOLTA - 0.1, SOLTA + 0.15)));
      else if (pecas.tentaculo) pecas.tentaculo.modelo.visible = false;
      if (naHora(PEGA)) {
        tocarTapa();
        tremerCamera(0.25);
      }
      if (tempo >= PEGA && tempo < SOLTA) {
        pendurar(ela, -1);
        ele.y = Math.abs(Math.sin(tempo * 6)) * 0.4 * (1 - passar(tempo, 7, 7.4)); // pula e não alcança
        erguerBracos(ele, -2.8, 1, 0.1);
      } else if (tempo >= SOLTA && tempo < SOLTA + 0.5) {
        ela.y = 2.05 * (1 - Math.pow((tempo - SOLTA) / 0.5, 2));
        ela.z = -1.2 * (1 - (tempo - SOLTA) / 0.5);
        espernear(ela, 1);
      }

      // Os amigos: chegam correndo, batem no tentáculo e depois comemoram
      amigos.forEach(({ modelo, partes }, i) => {
        const { chega, de, ate, assiste } = AMIGOS[i];
        const andou = passar(tempo, chega, chega + 0.9);
        const abriu = passar(tempo, 13.6, 14.4); // abrem espaço para os dois chegarem na toalha
        modelo.visible = tempo > chega;
        const batida = 7.1 + i * 0.26;
        const golpe = pulsar(tempo, batida - 0.25, batida + 0.3);
        const x = de[0] + (ate[0] - de[0]) * andou + (assiste[0] - ate[0]) * abriu;
        const z = de[2] + (ate[2] - de[2]) * andou + (assiste[2] - ate[2]) * abriu;
        const pulinho = Math.abs(Math.sin(tempo * 13)) * 0.2 * (andou < 1 ? 1 : 0);
        const y = de[1] + (ate[1] - de[1]) * andou + (assiste[1] - ate[1]) * abriu + pulinho + golpe * 1.5;
        modelo.position.set((x + (0.4 - x) * golpe * 0.75), y, z + (-1.4 - z) * golpe * 0.75);
        const olhaParaOCasal = tempo > YOINK + 1.4;
        modelo.rotation.y = Math.atan2(((olhaParaOCasal ? 0 : 0.4) - x), (olhaParaOCasal ? 1.4 - 2.6 * abriu : andou < 1 ? 0 : -5) - z);
        posarMorador(partes, { tempo: tempo + i, alegria: tempo > YOINK + 0.6 ? 1 : 0 });
        if (naHora(chega + 0.05)) tocarEstrelaAparecendo(i % 3);
        if (naHora(batida)) {
          tocarTapa();
          tremerCamera(0.14);
          soltarFumaca(0.4, 1.6, -1.3, 0.55);
        }
      });
      if (naHora(6.2)) efeitos.avisar('O EREMITA!');

      // O último yoink
      if (naHora(YOINK - 1.2)) efeitos.avisar('JUNTOS!');
      if (naHora(YOINK)) {
        tocarYoink();
        tremerCamera(0.6);
        espirrar(0, -12, 3);
        efeitos.avisar('YOINK!');
      }
      estrela.visible = tempo > SUMIU && tempo < SUMIU + 0.9;
      estrela.position.set(krakenX, 15, -26);
      estrela.scale.setScalar(0.01 + 1.6 * pulsar(tempo, SUMIU, SUMIU + 0.9));
      estrela.rotation.z = tempo * 2;
      if (naHora(SUMIU)) tocarEstrelaAparecendo(3);
      if (naHora(YOINK + 1)) tocarMacaco();
      filmar(
        [[0, 0, 1.7, 3.4], [2.6, 0, 2.5, 7.4], [YOINK, 0, 2.4, 7.2], [YOINK + 0.6, 0, 1.4, 7.6], [SUMIU + 0.6, 0, 1.4, 7.6], [14.7, 0, 1.7, 3.2], [SENTAM + BEIJO, 0, 1.2, 1.1], [SENTAM + FIM_DO_BEIJO, 0, 1.2, 1.1], [21, 0, 1.9, 4.1]],
        [[0, 0, 0.95, 0], [2.6, 0, 1.9, -3], [YOINK, 0, 1.7, -2], [YOINK + 0.8, 0, 4.6, -4], [SUMIU + 0.6, 0.2, 4.4, -4], [14.7, 0, 0.9, -1], [SENTAM + BEIJO, 0, 0.82, -NA_FRENTE_DA_TOALHA], [SENTAM + FIM_DO_BEIJO, 0, 0.82, -NA_FRENTE_DA_TOALHA], [21, 0, 1.15, -NA_FRENTE_DA_TOALHA]],
      );
    },

    // Depois do final: piquenique em paz
    6() {
      const SE_JUNTAM = 4;
      const sentados = passar(tempo, 0, 0.5);
      const banana = obterSimples('banana', criarBananaSolta);
      // Para o beijo, chegam para o meio da toalha
      const pertinho = passar(tempo, SE_JUNTAM, SE_JUNTAM + 0.6);
      guiar(ele, [[SE_JUNTAM, -MARCAS[6], 0, 0], [SE_JUNTAM + 0.6, -LADO_NA_TOALHA, 0, 0]], 1, 0);
      guiar(ela, [[SE_JUNTAM, MARCAS[6], 0, 0], [SE_JUNTAM + 0.6, LADO_NA_TOALHA, 0, 0]], -1, 0);
      for (const ator of [ele, ela]) {
        sentar(ator, sentados * (1 - pulsar(tempo, SE_JUNTAM - 0.1, SE_JUNTAM + 0.7) * 0.5) * (1 - pertinho));
        fazerCara(ator, tempo > 2 && tempo < 3.6 && Math.sin(tempo * 14) > 0 ? 'normal' : 'feliz');
      }
      if (tempo > SE_JUNTAM) namorar(tempo - SE_JUNTAM - 0.6, 0);
      // Ela dá uma banana a ele, que come
      const entregou = passar(tempo, 1, 1.7);
      erguerBracos(ela, -1.4, passar(tempo, 0.5, 0.9) * (1 - passar(tempo, 1.8, 2.2)), 0);
      erguerBracos(ele, -1.3 - 0.6 * passar(tempo, 1.8, 2.2), passar(tempo, 0.9, 1.3) * (1 - passar(tempo, 3.4, 3.8)), -0.05);
      banana.visible = tempo > 0.5 && tempo < 3.4;
      banana.position.set((0.5 - entregou * 1.15 - 0.15 * passar(tempo, 1.8, 2.2)), 0.55 + pulsar(tempo, 1, 1.7) * 0.25 + 0.25 * passar(tempo, 1.8, 2.2), 0.05);
      banana.scale.setScalar(1 - 0.6 * passar(tempo, 2.2, 3.4));
      if (naHora(3.4)) tocarMacaco();
      if (tempo < SE_JUNTAM && Math.floor(tempo / 1.1) !== Math.floor(tempoAntes / 1.1)) soltarCoracoes(0, 1.6, 0.2, 1);
      filmar([[0, 0, 1.7, 4.8], [4, 0, 1.6, 4.6], [7.6, 0, 1.2, 3], [9, 0, 1.2, 3], [10.5, 0, 1.6, 5]], [[0, 0, 0.8, 0], [7.6, 0, 0.82, 0], [9, 0, 0.82, 0], [10.5, 0, 0.95, 0]]);
    },
  };

  // Antes da cena (tempo negativo), os dois andam de onde estavam até as marcas
  let tempoAteAsMarcas = 0;
  function irAteAsMarcas() {
    for (const [ator, sinal, outro] of [[ele, -1, 1], [ela, 1, -1]]) {
      guiar(ator, [[-tempoAteAsMarcas, ...ator.inicio], [0, sinal * MARCAS[numero], 0, 0]], outro * MARCAS[numero], 0);
      fazerCara(ator, 'feliz');
    }
    filmar([[-tempoAteAsMarcas, 0, 2.2, 5.6], [0, 0, 1.8, 4 + MARCAS[numero] * 1.3]], [[-tempoAteAsMarcas, 0, 0.9, 0]]);
  }
  function rodar() {
    maosDadas = 0;
    if (tempo < 0) irAteAsMarcas();
    else cenas[numero]();
    assentar(ele);
    assentar(ela);
    if (maosDadas > 0) juntarMaos();
  }
  const criarAtor = ({ juntas, modelo, sombra }) => ({ juntas, modelo, sombra, animacao: criarEstadoDaAnimacao(), angulo: modelo.rotation.y, giro: 0, inclinar: 0, tombar: 0, x: 0, y: 0, z: 0 });

  return {
    palco,
    // Monta os modelos da cena antes da hora (sem travar no meio)
    preparar(qualCena) {
      if (qualCena === 1 || qualCena === 3 || qualCena === 4 || qualCena === 5) obterTentaculo();
      if (qualCena === 2) obterSimples('onda', criarOnda);
      if (qualCena === 3) obterSimples('casca', criarCasca);
      if (qualCena === 5) {
        obterPeca('kraken', () => criarKrakenAbissal(opcoes));
        obterAmigos();
      }
      for (const peca of Object.values(pecas)) peca.modelo.visible = false;
    },
    // toalha: o meio dela no mundo
    comecar(qualCena, dados) {
      numero = qualCena;
      camera = dados.camera;
      palco.position.copy(dados.toalha);
      palco.position.z += AVANCOS[numero];
      palco.visible = true;
      palco.updateMatrixWorld(true);
      ele = criarAtor(dados.jogador);
      ela = criarAtor(dados.macaquinha);
      tempoAteAsMarcas = 0.4;
      for (const ator of [ele, ela]) {
        ator.modelo.getWorldPosition(ponto);
        palco.worldToLocal(ponto);
        ator.inicio = [ponto.x, 0, ponto.z];
        const falta = Math.hypot(ponto.x - (ator === ele ? -1 : 1) * MARCAS[numero], ponto.z);
        tempoAteAsMarcas = Math.max(tempoAteAsMarcas, falta / VELOCIDADE_ATE_A_MARCA);
      }
      for (const peca of Object.values(pecas)) peca.modelo.visible = false;
      tempo = tempoAntes = -tempoAteAsMarcas;
      segundos = 0;
      // A câmera sai de onde está, sem corte
      posicaoDaCamera.copy(camera.position);
      alvoDaCamera.copy(camera.getWorldDirection(noMundo)).multiplyScalar(4).add(camera.position);
    },
    // z: a que distância do meio das ilhas ele passa
    comecarPassagem(macaquinha, z) {
      palco.position.set(0, 0, z);
      palco.visible = true;
      palco.add(macaquinha.modelo);
      palco.updateMatrixWorld(true);
      ele = null;
      ela = criarAtor(macaquinha);
      ela.modelo.visible = false; // até o tentáculo sair do mar
      for (const peca of Object.values(pecas)) peca.modelo.visible = false;
      tempo = tempoAntes = 0;
    },
    passarPeloMar,
    // Depois do fim continua (parados, respirando), atrás da tela do fim
    atualizar(segundosDoQuadro) {
      segundos = segundosDoQuadro;
      tempoAntes = tempo;
      tempo += segundosDoQuadro;
      rodar();
      return tempo >= DURACOES[numero];
    },
    // Raios acima do mar (porDoSol.js)
    lerAlturaDoSol() {
      seguirCaminho(SOL[numero].map(([instante, altura]) => [instante, altura, 0, 0]), tempo, ponto);
      return ponto.x;
    },
    pular() {
      tempo = tempoAntes = Math.max(tempo, DURACOES[numero]);
      segundos = 0;
      rodar();
    },
    terminar() {
      palco.visible = false;
      for (const ator of [ele, ela]) {
        if (!ator) continue;
        ator.modelo.visible = true;
        if (ator.sombra) ator.sombra.visible = true;
        ator.modelo.rotation.x = ator.modelo.rotation.z = 0;
        definirExpressao(ator.juntas.rosto, 'normal');
        if (ator.modelo.parent === palco) palco.remove(ator.modelo);
      }
      ele = ela = null;
    },
  };
}
