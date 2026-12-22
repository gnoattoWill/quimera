// O Papagaio pirata nas ilhas (versão 1.0.59, pedido do dono: "certos npcs só dê para encontrar nas ilhas";
// GDD 9.0.59). Depois de solto, às vezes ele pousa perto do macaquinho entre a onda e o chefe, conta o segredo
// daquele chefe num balão e vai embora voando. O jogo não para: dá para andar enquanto ele fala.
import * as THREE from 'three';
import { criarModeloDoMorador, posarMorador } from './modelosDosMoradores.js';

// ===== Valores para ajustar testando =====
const CHANCE_DE_APARECER = 1 / 3;
const TEMPO_CHEGANDO = 0.9; // segundos
const TEMPO_FALANDO = 6;
const TEMPO_INDO = 0.9;
export const DURACAO_DA_VISITA = TEMPO_CHEGANDO + TEMPO_FALANDO + TEMPO_INDO; // o chefe espera
const ALTURA_DE_ONDE_VEM = 7; // metros
const LONGE_DE_ONDE_VEM = 6;
const TAMANHO = 1.25;
// ========================================

export const vaiAparecerPapagaio = () => Math.random() < CHANCE_DE_APARECER;

export function criarPapagaioDasIlhas(cena, opcoes) {
  const balao = document.getElementById('falaDoPapagaio');
  const texto = balao.querySelector('span');
  const lugar = new THREE.Vector3();
  let ave = null; // { modelo, partes }: feito quando ele é solto
  let tempo = -1; // -1: não está aqui

  const papagaio = {
    // Monta antes da luta, para não travar no meio dela
    preparar() {
      if (ave) return;
      ave = criarModeloDoMorador('papagaio', opcoes);
      ave.modelo.scale.setScalar(TAMANHO);
      ave.modelo.visible = false;
      cena.add(ave.modelo);
    },
    chamar(x, y, z, dica) {
      papagaio.preparar();
      lugar.set(x, y, z);
      texto.textContent = dica;
      tempo = 0;
      ave.modelo.visible = true;
    },
    estaAqui: () => tempo >= 0,
    esconder() {
      tempo = -1;
      balao.hidden = true;
      if (ave) ave.modelo.visible = false;
    },
    atualizar(segundos, posicaoDoJogador) {
      if (tempo < 0) return;
      tempo += segundos;
      const { modelo, partes } = ave;
      const estaFalando = tempo >= TEMPO_CHEGANDO && tempo < TEMPO_CHEGANDO + TEMPO_FALANDO;
      if (balao.hidden === estaFalando) balao.hidden = !estaFalando;
      // 1: lá no alto; 0: no chão. Chega de um lado e sai pelo outro
      const chegando = Math.max(0, 1 - tempo / TEMPO_CHEGANDO);
      const indo = Math.max(0, (tempo - TEMPO_CHEGANDO - TEMPO_FALANDO) / TEMPO_INDO);
      const alto = chegando * chegando + indo * indo;
      modelo.position.set(lugar.x + (chegando - indo) * LONGE_DE_ONDE_VEM, lugar.y + alto * ALTURA_DE_ONDE_VEM, lugar.z - alto * 2);
      modelo.rotation.y = estaFalando ? Math.atan2(posicaoDoJogador.x - lugar.x, posicaoDoJogador.z - lugar.z) : -Math.PI / 2;
      posarMorador(partes, { tempo, fala: estaFalando ? 1 : 0, alegria: estaFalando ? 0 : 1 });
      if (tempo >= DURACAO_DA_VISITA) papagaio.esconder();
    },
  };
  return papagaio;
}
