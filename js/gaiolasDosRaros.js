// As 2 gaiolas com bichos raros (versão 1.0.73, pedido do dono; ROGUELITE 5.3): caem do céu depois do chefe de
// cada ilha. Um toque abre uma; o bicho dela vai para a mão (versão 1.0.75) e o outro foge para o mar. Sem vaga na mão
// nem na cabeça, ela só balança.
// O bicho é um dos do mapa (mobs.js), pintado de dourado; quem o entrega é a tela, pelos eventos.
import * as THREE from 'three';
import { criarJaula, RAIO_DA_JAULA } from './gaiola.js';
import { DESENHOS_DOS_PODERES } from './iconeDoPoder.js';
import { medirQuedaDaCurvatura } from './curvatura.js';

// ===== Valores para ajustar testando =====
const TAMANHO = 0.85; // em relação à gaiola do prisioneiro
export const MEIA_DISTANCIA_DAS_GAIOLAS = 1.15; // metros do meio até cada uma
const ALTURA_DA_QUEDA = 9; // metros
const TEMPO_CAINDO = 0.6; // segundos
const ATRASO_DA_SEGUNDA = 0.18;
const TEMPO_DOS_PEDACOS = 1.1;
const [LARGURA_DO_BICHO, ALTURA_DO_BICHO] = [1.0, 1.05]; // metros: ele encolhe para caber
const ALTURA_DO_PULINHO = 0.1;
const TEMPO_ENTRE_BRILHOS = 0.16;
const DURACAO_DA_BALANCADA = 0.4; // segundos: tocou sem ter vaga
const FORCA_DA_BALANCADA = 0.16; // radianos
const ALTURA_DO_ICONE = 2.05; // metros: o desenho do bicho e do poder, em cima de cada gaiola
// ========================================

const caixa = new THREE.Box3();
const medida = new THREE.Vector3();
const naTela = new THREE.Vector3();
const raio = RAIO_DA_JAULA * TAMANHO;

// eventos (a tela preenche): aoCair(x, z), aoFechar() (as 2 no chão), aoEscolher(bicho, outro, gaiola, outraGaiola), aoGuardar(bicho),
//   aoBrilhar(x, y, z, raio), aoAcabar(), temVaga(): cabe mais um bicho?, aoRecusar(gaiola)
export function criarGaiolasDosRaros(cena, opcoes) {
  let estado = 'nada'; // 'nada' | 'esperando' | 'caindo' | 'fechadas' | 'abertas'
  let tempo = 0;
  let espera = 0;
  let preparar = null;
  let tempoAteOBrilho = 0;

  const criarGaiola = (lado) => {
    const grupo = new THREE.Group();
    const jaula = criarJaula(opcoes);
    grupo.scale.setScalar(TAMANHO);
    grupo.add(jaula.modelo);
    grupo.visible = false;
    cena.add(grupo);
    const icone = document.createElement('div');
    icone.className = 'iconeDoRaro';
    icone.hidden = true;
    document.getElementById('nomesDasFrutas').appendChild(icone);
    return {
      lado, modelo: grupo, jaula, icone, x: 0, y: 0, z: 0, raio, podeSerAcertado: false, ehObjeto: true, bicho: null, escala: 1, jaCaiu: false, balancada: 0,
      receberGolpe() { abrir(this); },
    };
  };
  const gaiolas = [criarGaiola(-1), criarGaiola(1)];

  function abrir(escolhida) {
    if (estado !== 'fechadas') return;
    if (!raros.eventos.temVaga()) {
      if (escolhida.balancada > 0) return;
      escolhida.balancada = DURACAO_DA_BALANCADA;
      raros.eventos.aoRecusar(escolhida);
      return;
    }
    estado = 'abertas';
    tempo = 0;
    const outra = gaiolas[escolhida === gaiolas[0] ? 1 : 0];
    const [bicho, outroBicho] = [escolhida.bicho, outra.bicho];
    for (const gaiola of gaiolas) {
      gaiola.podeSerAcertado = false;
      gaiola.icone.hidden = true;
      gaiola.bicho = null;
    }
    raros.eventos.aoEscolher(bicho, outroBicho, escolhida, outra);
  }

  function porBicho(gaiola, altura, posicaoDoJogador) {
    const { bicho, x, z } = gaiola;
    const pulinho = Math.abs(Math.sin(tempo * 5 + gaiola.lado)) * ALTURA_DO_PULINHO;
    bicho.posicionarPego(x, altura + 0.12 * TAMANHO + pulinho, z, Math.atan2(posicaoDoJogador.x - x, posicaoDoJogador.z - z));
    bicho.modelo.scale.setScalar(gaiola.escala);
  }

  function empurrar(gaiola, posicao) {
    const deX = posicao.x - gaiola.x;
    const deZ = (posicao.z - gaiola.z) || 0.01;
    const distancia = Math.hypot(deX, deZ);
    const minimo = raio + 0.35;
    if (distancia >= minimo || posicao.y > gaiola.y + 1.3) return;
    posicao.x = gaiola.x + (deX / distancia) * minimo;
    posicao.z = gaiola.z + (deZ / distancia) * minimo;
  }

  const raros = {
    gaiolas,
    meio: { x: 0, z: 0, raio: MEIA_DISTANCIA_DAS_GAIOLAS + raio }, // para a câmera
    eventos: {},
    // A partida espera enquanto uma não for aberta
    estaPendente: () => estado !== 'nada',
    estaoFechadas: () => estado === 'fechadas',
    // aoPreparar(): chamado só na hora de cair; devolve { bichos: [um, outro], x, z, y }
    chamar(segundosDeEspera, aoPreparar) {
      raros.esconder();
      estado = 'esperando';
      espera = segundosDeEspera;
      preparar = aoPreparar;
    },
    esconder() {
      for (const gaiola of gaiolas) {
        if (gaiola.bicho) raros.eventos.aoGuardar(gaiola.bicho);
        gaiola.bicho = null;
        gaiola.podeSerAcertado = false;
        gaiola.modelo.visible = false;
        gaiola.balancada = gaiola.modelo.rotation.z = 0;
        gaiola.icone.hidden = true;
      }
      estado = 'nada';
    },
    // podeCair: a gaiola do prisioneiro já se resolveu
    atualizar(segundos, posicaoDoJogador, podeCair) {
      if (estado === 'nada') return;
      if (estado === 'esperando') {
        if (podeCair) espera -= segundos;
        if (espera > 0) return;
        cair(posicaoDoJogador);
      }
      tempo += segundos;
      if (estado === 'caindo') {
        let quantasCairam = 0;
        for (const gaiola of gaiolas) {
          const fracao = THREE.MathUtils.clamp((tempo - (gaiola.lado > 0 ? ATRASO_DA_SEGUNDA : 0)) / TEMPO_CAINDO, 0, 1);
          gaiola.modelo.position.y = gaiola.y + ALTURA_DA_QUEDA * (1 - fracao * fracao);
          if (fracao < 1) continue;
          quantasCairam += 1;
          if (gaiola.jaCaiu) continue;
          gaiola.jaCaiu = true;
          raros.eventos.aoCair(gaiola.x, gaiola.z);
        }
        if (quantasCairam === gaiolas.length) {
          estado = 'fechadas';
          for (const gaiola of gaiolas) {
            gaiola.podeSerAcertado = true;
            gaiola.icone.innerHTML = `<svg viewBox="0 0 64 64">${DESENHOS_DOS_PODERES[gaiola.bicho.idDoTipo].desenho}</svg>`;
          }
          raros.eventos.aoFechar();
        }
      }
      if (estado === 'abertas') {
        for (const gaiola of gaiolas) gaiola.jaula.voarPedacos(tempo);
        if (tempo < TEMPO_DOS_PEDACOS) return;
        raros.esconder();
        raros.eventos.aoAcabar();
        return;
      }
      tempoAteOBrilho -= segundos;
      const vaiBrilhar = tempoAteOBrilho <= 0;
      if (vaiBrilhar) tempoAteOBrilho = TEMPO_ENTRE_BRILHOS;
      for (const gaiola of gaiolas) {
        gaiola.balancada = Math.max(0, gaiola.balancada - segundos);
        gaiola.modelo.rotation.z = Math.sin(gaiola.balancada * 40) * FORCA_DA_BALANCADA * (gaiola.balancada / DURACAO_DA_BALANCADA);
        porBicho(gaiola, gaiola.modelo.position.y, posicaoDoJogador);
        empurrar(gaiola, posicaoDoJogador);
        if (vaiBrilhar) raros.eventos.aoBrilhar(gaiola.x, gaiola.modelo.position.y + 0.7, gaiola.z, raio + 0.1);
      }
    },
  };

  // Os desenhos seguem as gaiolas na tela, depois de a câmera se mexer
  raros.porIconesNaTela = (camera) => {
    if (estado !== 'fechadas') return;
    for (const { icone, x, y, z } of gaiolas) {
      naTela.set(x, y + ALTURA_DO_ICONE - medirQuedaDaCurvatura(x, z), z).project(camera);
      icone.hidden = naTela.z >= 1;
      icone.style.transform = `translate(-50%, -100%) translate(${((naTela.x + 1) / 2) * window.innerWidth}px, ${((1 - naTela.y) / 2) * window.innerHeight}px)`;
    }
  };

  function cair(posicaoDoJogador) {
    const { bichos, x, z, y } = preparar();
    raros.meio.x = x;
    raros.meio.z = z;
    gaiolas.forEach((gaiola, i) => {
      const bicho = bichos[i];
      gaiola.bicho = bicho;
      gaiola.x = x + gaiola.lado * MEIA_DISTANCIA_DAS_GAIOLAS;
      gaiola.y = y;
      gaiola.z = z;
      gaiola.jaCaiu = false;
      gaiola.jaula.arrumarPedacos();
      gaiola.modelo.position.set(gaiola.x, y + ALTURA_DA_QUEDA, z);
      gaiola.modelo.rotation.y = Math.atan2(posicaoDoJogador.x - gaiola.x, posicaoDoJogador.z - z);
      gaiola.modelo.visible = true;
      // O tamanho que cabe na jaula
      bicho.modelo.rotation.set(0, 0, 0);
      bicho.modelo.scale.setScalar(1);
      bicho.modelo.updateMatrixWorld(true);
      caixa.setFromObject(bicho.modelo).getSize(medida);
      gaiola.escala = Math.min(LARGURA_DO_BICHO / Math.max(medida.x, medida.z), ALTURA_DO_BICHO / medida.y, bicho.escalaNaMao);
    });
    estado = 'caindo';
    tempo = 0;
  }
  return raros;
}
