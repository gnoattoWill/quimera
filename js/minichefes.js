// Os 5 minichefes (versão 1.2.10, etapa 5 do pacote abissal do dono): um por ilha, num encontro raro no lugar de uma onda,
// como o Crocodilo-marinho (mapaDaArena.js). O Martelo-âncora, do navio, por enquanto só luta na sala de testes.
// Uma fase só, metade da vida do chefe da ilha (telaDeMissao.js) e 3 golpes cada: 2 de longe e 1 de perto, que joga longe
// (golpesDosMinichefes.js). Aqui ficam a ronda, a escolha do golpe, a pose e as FICHAS para a base (chefes.js).
// Modelos: bichosAbissais/grandes.js, sem mudar a forma. Olham para +z.
import * as THREE from 'three';
import { criarChefeAbissal, maior, tremer } from './chefesIlustrados/chefeAbissal.js';
import { criarEfeitosDosMinichefes } from './efeitosDosMinichefes.js';
import { mudarDeEstadoDoChefe, obedecerOrdens, medirAteOJogador, virarChefePara, andarComChefe, sortearEntre } from './chefes.js';
import { pedirLuz } from './escuridao.js';
import {
  ligarGolpesDosMinichefes, estourarTirosDoMinichefe, ALCANCE_DE_PERTO,
  QUIQUE_DO_BAIACU, BOLHAS_EM_CRUZ, INFLADA, XADREZ_DE_FOGO, COLUNAS_DE_COR, PORTINHOLA_DE_FOGO, MUROS_DE_GELO, CERCA_DE_GELO, PRESAS_NO_CHAO,
  VAI_E_VOLTA_DA_LULA, OLHOS_NO_ESCURO, CAPA_FECHADA, CORRENTE_DA_ANCORA, BARRIS_QUE_ROLAM, CABECADA_DO_MARTELO,
} from './golpesDosMinichefes.js';

// ===== Valores para ajustar testando =====
const VELOCIDADE_DE_VIRAR = 3.4; // radianos por segundo
const DISTANCIA_QUE_ELE_QUER_FICAR = 3.8; // metros do jogador
const ESPERA_ENTRE_ATAQUES = [0.5, 1]; // segundos: a menor e a maior
const CHANCE_DO_DE_PERTO = 0.8; // com o jogador encostado; nunca duas vezes seguidas
const RAIO_DO_CORPO = 0.95; // metros
const LUZ_DA_LULA = { raio: 2.4, forca: 0.8 }; // no Abismo ela se ilumina um pouco
// ========================================

// ---------- Pose ----------
// corrida: andando; aviso, soprando, bafo e perto: os do modelo; mais as da base (chefes.js)
const POSE_ZERADA = { corrida: 0, aviso: 0, soprando: 0, bafo: 0, perto: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0 };

function posarMinichefe(partes, pose, tempo = 0) {
  const { corpo } = partes;
  partes.posarBicho({
    tempoVivo: tempo,
    corrida: pose.corrida > 0.5 ? 1 : 0, // o passo dele é contado pelo tempo: um valor no meio do caminho daria um tranco
    aviso: maior(pose.aviso, pose.provocacao * (0.5 + 0.5 * Math.sin(tempo * 5))),
    soprando: maior(pose.soprando, pose.riso, pose.furia), bafo: pose.bafo, perto: pose.perto, tempoAtordoado: pose.tonta,
  });
  corpo.position.y += Math.abs(Math.sin(tempo * 14)) * 0.07 * pose.riso;
  corpo.rotation.z += tremer(tempo, pose);
}

// ---------- A luta ----------

const ESTADO_RONDANDO = {
  nome: 'rondando',
  entrar(chefe) {
    chefe.dados.espera = sortearEntre(...ESPERA_ENTRE_ATAQUES);
    chefe.dados.lado = Math.random() < 0.5 ? -1 : 1;
  },
  atualizar(chefe, segundos) {
    const { distancia, direcaoX, direcaoZ, angulo } = medirAteOJogador(chefe);
    virarChefePara(chefe, angulo, VELOCIDADE_DE_VIRAR, segundos);
    if (obedecerOrdens(chefe)) return;
    const paraPerto = THREE.MathUtils.clamp((distancia - DISTANCIA_QUE_ELE_QUER_FICAR) / 1.5, -1, 1);
    const { lado } = chefe.dados;
    const andarX = direcaoX * paraPerto + direcaoZ * lado * 0.6;
    const andarZ = direcaoZ * paraPerto - direcaoX * lado * 0.6;
    const tamanho = Math.hypot(andarX, andarZ) || 1;
    const passo = andarComChefe(chefe, andarX / tamanho, andarZ / tamanho, chefe.ficha.velocidadeAndando * segundos);
    if (passo.bateuNaBeira || passo.bateuEmSolido) chefe.dados.lado = -lado;
    chefe.poseAlvo.corrida = 1;
    if (chefe.tempoNoEstado < chefe.dados.espera) return;
    chefe.ultimoAtaque = escolherGolpe(chefe, distancia);
    mudarDeEstadoDoChefe(chefe, chefe.ultimoAtaque);
  },
};
ligarGolpesDosMinichefes(ESTADO_RONDANDO);

// Encostado, o de perto; senão, o de longe que não acabou de dar
function escolherGolpe({ ficha: { golpes }, ultimoAtaque }, distancia) {
  const [primeiro, segundo, dePerto] = golpes.map(({ estado }) => estado);
  if (distancia < ALCANCE_DE_PERTO && ultimoAtaque !== dePerto && Math.random() < CHANCE_DO_DE_PERTO) return dePerto;
  if (ultimoAtaque === primeiro) return segundo;
  if (ultimoAtaque === segundo) return primeiro;
  return Math.random() < 0.5 ? primeiro : segundo;
}

// ---------- As fichas (chefes.js) ----------

// efeitos: quantas peças os golpes dele desenham (efeitosDosMinichefes.js); golpes: 2 de longe e, por último, o de perto
const criarFicha = ({ id, tamanho, efeitos, golpes, ajeitarPose = null, aCadaQuadro = null, ...resto }) => ({
  id,
  ehMinichefe: true,
  fases: 1,
  criarModelo: (opcoes = {}) => criarChefeAbissal(id, tamanho, opcoes),
  posar(partes, pose, tempo) {
    posarMinichefe(partes, pose, tempo);
    ajeitarPose?.(partes);
  },
  criarExtras: (cena, opcoes) => ({ desenho: criarEfeitosDosMinichefes(cena, opcoes, efeitos) }),
  atualizarExtras(chefe) {
    chefe.extras.desenho.limpar(); // o golpe deste quadro desenha de novo
    chefe.partes.ancoraEstaLonge = false;
    aCadaQuadro?.(chefe);
  },
  esconderExtras(chefe) {
    chefe.extras.desenho.limpar();
    chefe.extras.desenho.tirarDaPlaca();
    chefe.partes.ancoraEstaLonge = false;
  },
  estourarExtras: estourarTirosDoMinichefe,
  raio: RAIO_DO_CORPO,
  velocidadeAndando: 2.6, // metros por segundo
  aceleracaoPorFase: 1,
  golpes: golpes.map(([nome, estado]) => ({ nome, estado })),
  estadoInicialDaLuta: ESTADO_RONDANDO,
  poseZerada: POSE_ZERADA,
  ...resto,
});
const olhosDe = (partes) => partes.olhosVivos;

export const FICHAS_DOS_MINICHEFES = {
  baiacu: criarFicha({
    id: 'baiacu', nome: 'BAIACU-ANCIÃO', tamanho: 1, alturaAMaisDoAlvo: 1, velocidadeAndando: 2.4,
    efeitos: { discos: 8, aneis: 8, linhas: 24, bolhas: 5 },
    golpes: [['Quique', QUIQUE_DO_BAIACU], ['Bolhas em cruz', BOLHAS_EM_CRUZ], ['Inflada', INFLADA]],
    cara: { junta: (partes) => partes.corpo, olhos: olhosDe, raioDoOlho: 0.2, giro: 0.25, boca: [0, -0.1, 1.05], galo: { lugar: [0.3, 0.8, 0], raio: 0.13 } },
  }),
  fornalha: criarFicha({
    id: 'fornalha', nome: 'CARANGUEJO-CHAMINÉ', tamanho: 1, alturaAMaisDoAlvo: 1.4, raio: 1.05, velocidadeAndando: 3,
    efeitos: { discos: 10, aneis: 20, fundos: 64, linhas: 20, bolas: 24, chamas: 200, colunas: 24 },
    golpes: [['Xadrez', XADREZ_DE_FOGO], ['Colunas de cor', COLUNAS_DE_COR], ['Portinhola', PORTINHOLA_DE_FOGO]],
    cara: { junta: (partes) => partes.torre, olhos: olhosDe, raioDoOlho: 0.2, giro: 0.4, galo: { lugar: [0.4, 0.9, 0.2], raio: 0.13 } },
  }),
  morsa: criarFicha({
    id: 'morsa', nome: 'MORSA-CEGA', tamanho: 1, alturaAMaisDoAlvo: 0.9, raio: 1.05, velocidadeAndando: 2.4,
    efeitos: { discos: 14, aneis: 14, linhas: 20, cristais: 90, colunas: 12 },
    golpes: [['Muros', MUROS_DE_GELO], ['Cerca de gelo', CERCA_DE_GELO], ['Presas no chão', PRESAS_NO_CHAO]],
    cara: { junta: (partes) => partes.cabeca, olhos: olhosDe, raioDoOlho: 0.12, giro: 0.5, boca: [0, -0.1, 0.6], galo: { lugar: [0.2, 0.6, 0], raio: 0.12 } },
  }),
  sombrinha: criarFicha({
    id: 'sombrinha', nome: 'LULA-SOMBRINHA', tamanho: 1, alturaAMaisDoAlvo: 1.2, velocidadeAndando: 2.6,
    efeitos: { discos: 2, aneis: 4, linhas: 8, bolas: 144, colunas: 4 },
    golpes: [['Vai e volta', VAI_E_VOLTA_DA_LULA], ['Olhos no escuro', OLHOS_NO_ESCURO], ['Capa fechada', CAPA_FECHADA]],
    aCadaQuadro: ({ estaLutando, x, z }) => { if (estaLutando) pedirLuz(x, z, LUZ_DA_LULA.raio, LUZ_DA_LULA.forca); },
    // Um olho só: vale pelos dois
    cara: { junta: (partes) => partes.cabeca, olhos: ({ olhosVivos: [olho] }) => [olho, olho], raioDoOlho: 0.25, giro: 0.6, boca: [0, 0, 0.6], galo: { lugar: [0.3, 0.9, 0], raio: 0.13 } },
  }),
  martelo: criarFicha({
    id: 'martelo', nome: 'MARTELO-ÂNCORA', tamanho: 1, alturaAMaisDoAlvo: 1, velocidadeAndando: 3,
    vidaMaxima: 880, // a do Kraken; ele fica com a metade
    efeitos: { discos: 2, aneis: 4, fundos: 2, linhas: 24, bolas: 16, barris: 7 },
    golpes: [['Corrente', CORRENTE_DA_ANCORA], ['Barris', BARRIS_QUE_ROLAM], ['Cabeçada', CABECADA_DO_MARTELO]],
    criarModelo(opcoes = {}) {
      const chefe = criarChefeAbissal('martelo', 1, opcoes);
      Object.assign(chefe.partes, { ancoraNoLugar: chefe.partes.ancora.position.clone(), ancoraNoMundo: new THREE.Vector3(), ancoraEstaLonge: false });
      return chefe;
    },
    // Na Corrente, a âncora dele sai do corpo e vai até onde o golpe a pôs
    ajeitarPose({ corpo, ancora, ancoraNoLugar, ancoraNoMundo, ancoraEstaLonge }) {
      ancora.position.copy(ancoraNoLugar);
      if (!ancoraEstaLonge) return;
      corpo.updateWorldMatrix(true, false);
      corpo.worldToLocal(ancora.position.copy(ancoraNoMundo));
    },
    cara: { junta: (partes) => partes.cabeca, olhos: olhosDe, raioDoOlho: 0.17, giro: 0.35, boca: [0, -0.15, 0.7], galo: { lugar: [0.2, 0.35, 0.3], raio: 0.12 } },
  }),
};

// ---------- Visualizador (index.html?visualizar=baiacu, fornalha, morsa, sombrinha ou martelo) ----------

const poseDoVisualizador = { ...POSE_ZERADA };
export const criarPosarNoVisualizador = (id) => (partes, valores) => {
  Object.assign(poseDoVisualizador, POSE_ZERADA);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  FICHAS_DOS_MINICHEFES[id].posar(partes, poseDoVisualizador, valores.tempoVivo || 0);
};
export const POSES_DOS_MINICHEFES_NO_VISUALIZADOR = [
  { nome: 'Rondando', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1 } },
  { nome: 'Aviso', valores: { aviso: 1, tremor: 1 } },
  { nome: 'Golpe de longe', valores: { soprando: 1, bafo: 0.5 } },
  { nome: 'Golpe de perto', valores: { perto: 1 } },
  { nome: 'Rindo (acertou)', valores: { riso: 1 } },
  { nome: 'Sem vida', valores: { tonta: 1 } },
];
