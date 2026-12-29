// Foca-leopardo, chefe da ilha de gelo (versão 1.0.37, etapa R5; ROGUELITE.md 4.6).
// Cinza-azulada, de barriga clara, com um pescoço comprido e uma bocarra de dentes finos. Na 2ª fase abrem três olhos na
// barriga e as costas viram gelo (versão 1.2.7, pedido do dono: os chefes abissais).
// Modelo: chefesIlustrados/focaAbissal.js. Olha para +z.
//
// A luta (versão 1.2.13, desenhada pelo dono; golpesDaFoca.js): ESPIRAL QUE FECHA, BUMERANGUE DE GELO e, com o jogador
// encostado, RABADA. Da 2ª fase em diante, também MERGULHO e NEVASCA DE OLHOS.
import * as THREE from 'three';
import { criarFocaAbissal, posarFocaLeopardo } from './chefesIlustrados/focaAbissal.js';
import { criarEfeitosDosMinichefes } from './efeitosDosMinichefes.js';
import { ALCANCE_DE_PERTO, sortearGolpe } from './moldeDosGolpes.js';
import { GOLPE_ESPIRAL, GOLPE_BUMERANGUE, GOLPE_RABADA, GOLPE_MERGULHO, GOLPE_NEVASCA, voltarDoMergulho } from './golpesDaFoca.js';
import { mudarDeEstadoDoChefe, obedecerOrdens, medirAteOJogador, virarChefePara, sortearEntre, andarComChefe } from './chefes.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.25;
const RAIO_DO_CORPO = 0.95; // metros (para golpes e empurrão)
const VELOCIDADE_ANDANDO = 2.7; // metros por segundo
const VELOCIDADE_DE_VIRAR = 3.6; // radianos por segundo
const DISTANCIA_QUE_ELA_QUER_FICAR = 3.4; // metros do jogador
const ESPERA_ENTRE_ATAQUES_MINIMA = 0.45; // segundos
const ESPERA_ENTRE_ATAQUES_MAXIMA = 0.95;
const CHANCE_DA_RABADA = 0.8; // com o jogador encostado; nunca duas vezes seguidas
const PECAS = { linhas: 90, discos: 48, aneis: 6, bolas: 16, cristais: 50, laminas: 2 }; // dos golpes (efeitosDosMinichefes.js)
// ========================================

// ---------- Pose ----------
// passo/corrida: arrasta-se ondulando; erguido: pescoço para o alto; achatado: de barriga, esticada;
// recuo: puxa o corpo para trás (negativo: joga para a frente); peito: estufado; raboAlto: rabo no ar;
// boca: aberta; urro: cabeça para o céu; transformacao: a cara da 2ª fase; mais as da base (chefes.js).
// Quem põe no corpo é focaAbissal.js.
export const POSE_ZERADA_DA_FOCA = {
  passo: 0, corrida: 0, erguido: 0, achatado: 0, recuo: 0, peito: 0, raboAlto: 0, boca: 0, urro: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0, transformacao: 0,
};

// ---------- Estados de luta (máquina de estados) ----------

// Rondando: ondula em volta do jogador e depois escolhe um ataque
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
    const paraPerto = THREE.MathUtils.clamp((distancia - DISTANCIA_QUE_ELA_QUER_FICAR) / 1.5, -1, 1);
    const { lado } = chefe.dados;
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.6;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.6;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, VELOCIDADE_ANDANDO * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    chefe.poseAlvo.corrida = 1;
    chefe.pose.passo += segundos * 8;
    chefe.poseAlvo.passo = chefe.pose.passo; // a fase anda sozinha (não é suavizada)
    if (chefe.tempoNoEstado >= chefe.dados.espera) mudarDeEstadoDoChefe(chefe, escolherAtaque(chefe, distancia));
  },
};

// Encostado, quase sempre a rabada; senão, os outros, sem repetir o anterior
function escolherAtaque(chefe, distancia) {
  const daRabada = distancia < ALCANCE_DE_PERTO && chefe.ultimoAtaque !== GOLPE_RABADA && Math.random() < CHANCE_DA_RABADA;
  chefe.ultimoAtaque = daRabada ? GOLPE_RABADA : sortearGolpe(chefe, [GOLPE_ESPIRAL, GOLPE_BUMERANGUE], [GOLPE_MERGULHO, GOLPE_NEVASCA]);
  return chefe.ultimoAtaque;
}

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_FOCA_LEOPARDO = {
  nome: 'FOCA-LEOPARDO',
  criarModelo: criarFocaAbissal,
  posar: posarFocaLeopardo,
  criarExtras: (cena, opcoes) => ({ desenho: criarEfeitosDosMinichefes(cena, opcoes, PECAS) }),
  atualizarExtras(chefe) {
    chefe.extras.desenho.limpar(); // o golpe deste quadro desenha de novo
    voltarDoMergulho(chefe);
  },
  esconderExtras({ extras: { desenho } }) {
    desenho.limpar();
    desenho.tirarDaPlaca();
  },
  mostrarEscondido: () => true, // a câmera acompanha a rachadura
  raio: RAIO_DO_CORPO,
  alturaAMaisDoAlvo: 0.9,
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  golpes: [
    { nome: 'Espiral que fecha', estado: GOLPE_ESPIRAL },
    { nome: 'Bumerangue de gelo', estado: GOLPE_BUMERANGUE },
    { nome: 'Rabada', estado: GOLPE_RABADA },
    { nome: 'Mergulho', estado: GOLPE_MERGULHO },
    { nome: 'Nevasca de olhos', estado: GOLPE_NEVASCA },
  ],
  estadoInicialDaLuta: ESTADO_RONDANDO,
  cara: {
    junta: (partes) => partes.cabeca, olhos: (partes) => partes.olhosVivos, raioDoOlho: 0.11, giro: 0.8, boca: [0, 0, 1.05], galo: { lugar: [0.04, 0.46, -0.08], raio: 0.13 },
  },
  poseZerada: POSE_ZERADA_DA_FOCA,
};

// Visualizador (index.html?visualizar=focaLeopardo)
const poseDoVisualizador = { ...POSE_ZERADA_DA_FOCA };
export function posarFocaNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DA_FOCA);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  poseDoVisualizador.passo = valores.fasePasso || 0;
  posarFocaLeopardo(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DA_FOCA_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Aviso: espiral', valores: { achatado: 1, recuo: 1, boca: 0.4, tremor: 1 } },
  { nome: 'Espiral que fecha', valores: { achatado: 1, boca: 0.7 } },
  { nome: 'Aviso: bumerangue', valores: { recuo: 0.8, erguido: 0.6, boca: 0.3, tremor: 1 } },
  { nome: 'Aviso: rabada', valores: { raboAlto: 1, tremor: 1 } },
  { nome: 'Aviso: mergulho', valores: { erguido: 1, recuo: 0.6, tremor: 1 } },
  { nome: 'Saltando do gelo', valores: { erguido: 1, boca: 1 } },
  { nome: 'Aviso: nevasca', valores: { peito: 1, recuo: 0.6, tremor: 1 } },
  { nome: 'Nevasca de olhos', valores: { boca: 1, urro: 0.4 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Fúria (fase 2)', valores: { furia: 1, transformacao: 1 } },
  { nome: 'Da 2ª fase em diante', valores: { transformacao: 1 } },
  { nome: 'Sem vida', valores: { tonta: 1 } },
];
