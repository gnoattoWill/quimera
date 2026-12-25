// Chão que esquenta (versão 1.0.33, etapa R3 do ROGUELITE.md; seção 3: "Vulcânica: chão que
// esquenta"). Na ilha vulcânica, de tempos em tempos algumas das 9 rachaduras de lava PISCAM
// (aviso) e depois QUEIMAM: quem pisa perto delas leva dano e pula de dor. No ar, em cima de uma
// pedra ou agarrado não queima. As outras rachaduras ficam frias: sempre há lugar seguro.
// Os caminhos das rachaduras são os do desenho de cada ilha (ilhaDeBlocos.js), sorteados desde a versão 1.1.8.
import * as THREE from 'three';
import { adicionarFitaNoChao } from './ilhas.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

// ===== Valores para ajustar testando =====
const TEMPO_FRIO = 3; // segundos entre uma queimada e outra
const TEMPO_DE_AVISO = 1.2; // segundos piscando
const TEMPO_QUEIMANDO = 2;
const RACHADURAS_DE_CADA_VEZ = 3; // de 9
const RACHADURAS_COM_O_CHEFE = 2; // a luta com o chefe já tem muito para olhar
const DISTANCIA_QUE_QUEIMA = 0.55; // metros da linha da rachadura
const LARGURA_DA_FAIXA = 1.35; // metros no começo (ela afina até a ponta, como a rachadura)
const ALTURA_DA_FAIXA = 0.075; // metros acima do chão (por cima da lava desenhada)
const PISCADAS_NO_AVISO = 4; // no aviso todo
const TEMPO_ENTRE_QUEIMADURAS = 1; // segundos: parado em cima, não queima a cada quadro (versão 1.0.82)
const ALTURA_MAXIMA_PARA_QUEIMAR = 0.3; // metros: em cima de uma pedra não queima
const COR_DO_AVISO = new THREE.Color(0xffb020);
const COR_QUEIMANDO = new THREE.Color(0xff3a08);
// ========================================

const pontoMaisPerto = { x: 0, z: 0, distancia: 0 }; // reaproveitado

// eventos: { aoQueimar(), ferir(x, z) } (x, z: o ponto quente mais perto do jogador)
// Devolve { atualizar(segundos, posicaoDoJogador, estaNoAr, estaLigado, comChefe, centro, caminhos), apagar(), ... }
export function criarChaoQuente(cena, eventos) {
  let caminhos = []; // os da ilha de agora
  const material = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: COR_DO_AVISO, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
  }));
  const grupo = new THREE.Group();
  const faixas = [];
  function trocarCaminhos(novos) {
    caminhos = novos;
    caminhos.forEach((pontos, i) => {
      if (!faixas[i]) {
        faixas.push(new THREE.Mesh(new THREE.BufferGeometry(), material));
        faixas[i].frustumCulled = false; // a forma muda a cada ilha
        grupo.add(faixas[i]);
      }
      const vertices = [];
      adicionarFitaNoChao(vertices, pontos, LARGURA_DA_FAIXA, ALTURA_DA_FAIXA);
      faixas[i].geometry.dispose();
      faixas[i].geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      faixas[i].visible = false;
    });
  }
  grupo.visible = false;
  cena.add(grupo);

  let fase = 'frio'; // 'frio' | 'aviso' | 'queimando'
  let tempo = 0;
  let tempoParaQueimarDeNovo = 0;

  function apagar() {
    fase = 'frio';
    tempo = 0;
    grupo.visible = false;
    for (const faixa of faixas) faixa.visible = false;
  }

  // Sorteia rachaduras espalhadas: pula de 2 em 2 (ou mais), para nunca queimar duas vizinhas
  function acender(quantidade) {
    const primeira = Math.floor(Math.random() * faixas.length);
    const salto = Math.floor(faixas.length / quantidade);
    for (const faixa of faixas) faixa.visible = false;
    for (let i = 0; i < quantidade; i++) faixas[(primeira + i * salto) % faixas.length].visible = true;
    grupo.visible = true;
  }

  // Escreve em pontoMaisPerto o ponto quente mais perto de (x, z), em volta do meio da ilha
  function acharPontoQuente(x, z) {
    pontoMaisPerto.distancia = Infinity;
    caminhos.forEach((pontos, indice) => {
      if (!faixas[indice].visible) return;
      for (let k = 0; k < pontos.length - 1; k++) {
        const [ax, az] = pontos[k];
        const [bx, bz] = pontos[k + 1];
        const ladoX = bx - ax;
        const ladoZ = bz - az;
        const fracao = THREE.MathUtils.clamp(((x - ax) * ladoX + (z - az) * ladoZ) / (ladoX * ladoX + ladoZ * ladoZ || 1), 0, 1);
        const pertoX = ax + ladoX * fracao;
        const pertoZ = az + ladoZ * fracao;
        const distancia = Math.hypot(x - pertoX, z - pertoZ);
        if (distancia >= pontoMaisPerto.distancia) continue;
        pontoMaisPerto.distancia = distancia;
        pontoMaisPerto.x = pertoX;
        pontoMaisPerto.z = pertoZ;
      }
    });
    return pontoMaisPerto;
  }

  // caminhosDaIlha: [[[x, z], ...], ...], em volta do centro dela
  function atualizar(segundos, posicaoDoJogador, estaNoAr, estaLigado, comChefe, centro, caminhosDaIlha) {
    if (!estaLigado) {
      if (grupo.visible || tempo > 0) apagar();
      return;
    }
    if (caminhosDaIlha !== caminhos) trocarCaminhos(caminhosDaIlha);
    tempo += segundos;
    if (fase === 'frio') {
      if (tempo < TEMPO_FRIO) return;
      fase = 'aviso';
      tempo = 0;
      grupo.position.set(centro.x, 0, centro.z);
      acender(comChefe ? RACHADURAS_COM_O_CHEFE : RACHADURAS_DE_CADA_VEZ);
      material.color.copy(COR_DO_AVISO);
    }
    if (fase === 'aviso') {
      // Pisca, cada vez mais forte
      const fracao = Math.min(1, tempo / TEMPO_DE_AVISO);
      const piscada = 0.5 - 0.5 * Math.cos(fracao * PISCADAS_NO_AVISO * Math.PI * 2);
      material.opacity = piscada * (0.35 + 0.35 * fracao);
      if (fracao < 1) return;
      fase = 'queimando';
      tempo = 0;
      material.color.copy(COR_QUEIMANDO);
      eventos.aoQueimar();
    }
    // Queimando: brilha tremendo e apaga no fim
    const resto = TEMPO_QUEIMANDO - tempo;
    material.opacity = Math.min(1, resto * 4) * (0.82 + 0.12 * Math.sin(tempo * 22));
    if (resto <= 0) {
      apagar();
      return;
    }
    tempoParaQueimarDeNovo -= segundos;
    if (tempoParaQueimarDeNovo > 0 || estaNoAr || posicaoDoJogador.y > ALTURA_MAXIMA_PARA_QUEIMAR) return;
    const ponto = acharPontoQuente(posicaoDoJogador.x - centro.x, posicaoDoJogador.z - centro.z);
    if (ponto.distancia >= DISTANCIA_QUE_QUEIMA) return;
    tempoParaQueimarDeNovo = TEMPO_ENTRE_QUEIMADURAS;
    eventos.ferir(centro.x + ponto.x, centro.z + ponto.z);
  }

  return { atualizar, apagar, lerFase: () => fase, faixas };
}
