// Tamboril, chefe do Abismo (versão 1.0.47, etapa R12; ROGUELITE.md 4.7).
// Uma bola roxa que é quase só boca, com uma BANANA acesa pendurada na testa. Na 2ª fase a banana abre um olho e ele se
// levanta em tentáculos (versão 1.2.7, pedido do dono: os chefes abissais). No escuro só se vê o que a banana ilumina
// (escuridao.js). Modelo: chefesIlustrados/tamborilAbissal.js. Olha para +z.
//
// A luta (versão 1.2.13, desenhada pelo dono; golpesDoTamboril.js): FAROL, BANANAS FALSAS e, com o jogador encostado, BOCADA.
// Da 2ª fase em diante, também REDEMOINHO e MANDÍBULA.

import * as THREE from 'three';
import { criarTamborilAbissal, criarBananaFalsa, posarTamboril } from './chefesIlustrados/tamborilAbissal.js';
import { pedirLuz } from './escuridao.js';
import { criarEfeitosDosMinichefes } from './efeitosDosMinichefes.js';
import { ALCANCE_DE_PERTO, sortearGolpe } from './moldeDosGolpes.js';
import { BANANAS, GOLPE_FAROL, GOLPE_BANANAS, GOLPE_BOCADA, GOLPE_REDEMOINHO, GOLPE_MANDIBULA, estourarTirosDoTamboril } from './golpesDoTamboril.js';
import { mudarDeEstadoDoChefe, obedecerOrdens, medirAteOJogador, virarChefePara, sortearEntre, andarComChefe } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.2;
const RAIO_DO_CORPO = 1.05; // metros
const VELOCIDADE_ANDANDO = 2.4; // m/s
const VELOCIDADE_DE_VIRAR = 3.4; // rad/s
const DISTANCIA_QUE_ELE_QUER_FICAR = 4.2; // metros
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.6; // segundos
const ESPERA_ENTRE_ATAQUES_MAXIMA = 1.1;
const RAIO_DA_LUZ_DELE = 2.7; // metros
const CHANCE_DA_BOCADA = 0.8; // com o jogador encostado; nunca duas vezes seguidas
const PECAS = { linhas: 40, discos: 18, aneis: 12, bolas: 100, cristais: 64, colunas: 2, dentes: 20 }; // dos golpes (efeitosDosMinichefes.js)
// ========================================

// ---------- Pose ----------
// passo/corrida: arrastando-se; recuo: puxa o corpo para trás; achatado: rente ao chão; empinado: ergue
// a frente; boca: aberta; apagada: a luz da testa; pisca: a luz pisca; isca: a haste desce à frente;
// olhosFechados; transformacao: a cara da 2ª fase (chefes.js); mais as da base. Quem a põe no corpo é tamborilAbissal.js.
export const POSE_ZERADA_DO_TAMBORIL = {
  passo: 0, corrida: 0, recuo: 0, achatado: 0, empinado: 0, boca: 0, apagada: 0, pisca: 0, isca: 0, olhosFechados: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0, transformacao: 0,
};

// ---------- As bananas falsas e o desenho dos golpes ----------

function criarExtrasDoTamboril(cena, opcoes) {
  const bananas = Array.from({ length: BANANAS.quantas }, () => {
    const banana = criarBananaFalsa(opcoes); // igualzinha à da testa dele
    banana.grupo.visible = false;
    cena.add(banana.grupo);
    return { ...banana, x: 0, z: 0 };
  });
  return { bananas, desenho: criarEfeitosDosMinichefes(cena, opcoes, PECAS), lugarDaLuz: new THREE.Vector3() };
}
const guardarBananas = ({ bananas }) => { for (const { grupo } of bananas) grupo.visible = false; };
function esconderExtrasDoTamboril({ extras }) {
  guardarBananas(extras);
  extras.desenho.limpar();
  extras.desenho.tirarDaPlaca();
}

// A cada quadro: some o que o golpe deste quadro desenha de novo, e a luz da testa ilumina o chão
function atualizarExtrasDoTamboril(chefe) {
  const { extras, partes } = chefe;
  guardarBananas(extras);
  extras.desenho.limpar();
  if (!chefe.modelo.visible) return;
  partes.lampada.getWorldPosition(extras.lugarDaLuz);
  if (partes.acesa.visible) pedirLuz(extras.lugarDaLuz.x, extras.lugarDaLuz.z, RAIO_DA_LUZ_DELE);
  if (chefe.estado.nome === 'furia') pedirLuz(chefe.x, chefe.z, 3); // furioso: ele aparece
}

// ---------- Estados de luta (máquina de estados) ----------

function arrastar(chefe, segundos, ritmo) {
  chefe.poseAlvo.corrida = 1;
  chefe.pose.passo += segundos * ritmo;
  chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
}

// Apresentação: o rosto aparece na luz dele mesma
const ESTADO_APRESENTANDO_TAMBORIL = {
  nome: 'apresentando',
  tempoReal: true,
  atualizar(chefe) {
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.isca = 0.35;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 2.2) > 0.3 ? 1 : 0;
    pedirLuz(chefe.modelo.position.x + Math.sin(chefe.angulo), chefe.modelo.position.z + Math.cos(chefe.angulo), 3.4);
  },
};

// Rondando: fica de longe, andando de lado em volta do jogador; depois escolhe um ataque
const ESTADO_RONDANDO = {
  nome: 'rondando',
  entrar(chefe) {
    chefe.dados.espera = sortearEntre(ESPERA_ENTRE_ATAQUES_MINIMA, ESPERA_ENTRE_ATAQUES_MAXIMA);
    chefe.dados.lado = Math.random() < 0.5 ? -1 : 1;
  },
  atualizar(chefe, segundos) {
    const { distancia, direcaoX, direcaoZ, angulo } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    if (obedecerOrdens(chefe)) return;
    const paraPerto = THREE.MathUtils.clamp((distancia - DISTANCIA_QUE_ELE_QUER_FICAR) / 1.5, -1, 1);
    const { lado } = chefe.dados;
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.7;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.7;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_ANDANDO * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    arrastar(chefe, segundos, 8);
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe, distancia));
  },
};

// Encostado, quase sempre a bocada; senão, os outros, sem repetir o anterior
function escolherAtaque(chefe, distancia) {
  const daBocada = distancia < ALCANCE_DE_PERTO && chefe.ultimoAtaque !== GOLPE_BOCADA && Math.random() < CHANCE_DA_BOCADA;
  chefe.ultimoAtaque = daBocada ? GOLPE_BOCADA : sortearGolpe(chefe, [GOLPE_FAROL, GOLPE_BANANAS], [GOLPE_REDEMOINHO, GOLPE_MANDIBULA]);
  return chefe.ultimoAtaque;
}

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DO_TAMBORIL = {
  nome: 'TAMBORIL',
  ehMasculino: true,
  criarModelo: criarTamborilAbissal,
  posar: posarTamboril,
  criarExtras: criarExtrasDoTamboril,
  atualizarExtras: atualizarExtrasDoTamboril,
  esconderExtras: esconderExtrasDoTamboril,
  estourarExtras: estourarTirosDoTamboril,
  mostrarEscondido: () => true, // com o jogador na boca (golpesDoTamboril.js)
  raio: RAIO_DO_CORPO,
  alturaAMaisDoAlvo: 1.0,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoDaApresentacao: ESTADO_APRESENTANDO_TAMBORIL,
  golpes: [
    { nome: 'Farol', estado: GOLPE_FAROL },
    { nome: 'Bananas falsas', estado: GOLPE_BANANAS },
    { nome: 'Bocada', estado: GOLPE_BOCADA },
    { nome: 'Redemoinho', estado: GOLPE_REDEMOINHO },
    { nome: 'Mandíbula', estado: GOLPE_MANDIBULA },
  ],
  estadoInicialDaLuta: ESTADO_RONDANDO,
  cara: {
    junta: (partes) => partes.corpo, olhos: (partes) => partes.olhosVivos, raioDoOlho: 0.2, giro: 0.7, boca: [0, -0.1, 1.3], galo: { lugar: [0.42, 0.88, 0.1], raio: 0.17 },
  },
  poseZerada: POSE_ZERADA_DO_TAMBORIL,
};

// Visualizador (index.html?visualizar=tamboril)
const poseDoVisualizador = { ...POSE_ZERADA_DO_TAMBORIL };
export function posarTamborilNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_TAMBORIL);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarTamboril(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DO_TAMBORIL_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1, isca: 0.35 } },
  { nome: 'Aviso: farol', valores: { empinado: 1, pisca: 1, tremor: 1 } },
  { nome: 'Farol', valores: { isca: 0.5, boca: 0.4 } },
  { nome: 'Aviso: bananas falsas', valores: { recuo: 1, pisca: 1, tremor: 1 } },
  { nome: 'Aviso: bocada', valores: { recuo: 1, empinado: 0.5, tremor: 1 } },
  { nome: 'Bocada', valores: { achatado: 1, boca: 1 } },
  { nome: 'Redemoinho', valores: { empinado: 1, boca: 1, transformacao: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1, transformacao: 1 } },
  { nome: 'Da 2ª fase em diante', valores: { transformacao: 1 } },
  { nome: 'Sem vida (luz apagada)', valores: { tonta: 1, apagada: 1 } },
];
