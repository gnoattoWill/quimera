// O rastro da dupla Arraia + Água-viva (versão 1.0.73, duplas.js): zigue-zagues no chão por onde o macaquinho
// passou. Tudo sai em dois desenhos (InstancedMesh): a borda roxa e o amarelo por cima.
import * as THREE from 'three';
import { criarMaterialDeMancha } from './curvatura.js';
import { obterAlturaDoChao } from './terreno.js';

// ===== Valores para ajustar testando =====
const DURACAO = 2; // segundos no chão
const DISTANCIA_ENTRE_PEDACOS = 0.5; // metros
const SALTO_MAXIMO = 3; // metros num quadro: mais que isso é troca de lugar, não corrida
const LARGURA_QUE_PEGA = 0.45; // metros para cada lado
const TEMPO_ENTRE_CHOQUES = 1; // segundos, em cada inimigo
const ALTURA_DO_CHEFE_NO_AR = 1; // metros: pulando, não pisa nele
const MAXIMO_DE_PEDACOS = 48;
const COR = 0xfff27a;
const COR_DA_BORDA = 0x7a5cff;
const TREMIDAS_POR_SEGUNDO = 14;
// ========================================

// Fita em zigue-zague deitada no chão, ao longo de z, de -0.5 a 0.5
function criarZigueZague(meiaLargura) {
  const linha = [[0, -0.52], [0.2, -0.26], [-0.2, 0], [0.18, 0.24], [0, 0.52]];
  const pontos = [];
  for (let i = 1; i < linha.length; i++) {
    const [[ax, az], [bx, bz]] = [linha[i - 1], linha[i]];
    pontos.push(ax - meiaLargura, 0, az, bx - meiaLargura, 0, bz, bx + meiaLargura, 0, bz, ax - meiaLargura, 0, az, bx + meiaLargura, 0, bz, ax + meiaLargura, 0, az);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  return geometria;
}

const lugar = new THREE.Vector3();
const tamanho = new THREE.Vector3();
const giro = new THREE.Quaternion();
const matriz = new THREE.Matrix4();
const PARA_CIMA = new THREE.Vector3(0, 1, 0);

// mundo: { bater(alvo, dano), medirDano(alvo), listarAlvos(), podeApanhar(alvo), tocarChoque() }
export function criarRastroEletrico(mundo) {
  const malhas = [[COR_DA_BORDA, 0.13, 1], [COR, 0.06, 2]].map(([cor, meiaLargura, ordem]) => {
    const malha = new THREE.InstancedMesh(criarZigueZague(meiaLargura), criarMaterialDeMancha(cor, 1), MAXIMO_DE_PEDACOS);
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.frustumCulled = false;
    malha.visible = false;
    malha.renderOrder = ordem;
    return malha;
  });
  const pedacos = Array.from({ length: MAXIMO_DE_PEDACOS }, () => ({ tempo: Infinity, x: 0, y: 0, z: 0, angulo: 0 }));
  const esperas = new Map(); // alvo → segundos até ele poder levar outro choque
  let proximo = 0;
  let relogio = 0;
  let ultimoX = null;
  let ultimoZ = 0;

  function porPedacos(posicao) {
    if (ultimoX === null) {
      ultimoX = posicao.x;
      ultimoZ = posicao.z;
      return;
    }
    let distancia = Math.hypot(posicao.x - ultimoX, posicao.z - ultimoZ);
    if (distancia > SALTO_MAXIMO) {
      ultimoX = null;
      return;
    }
    const angulo = Math.atan2(posicao.x - ultimoX, posicao.z - ultimoZ);
    while (distancia >= DISTANCIA_ENTRE_PEDACOS) {
      const pedaco = pedacos[proximo];
      proximo = (proximo + 1) % MAXIMO_DE_PEDACOS;
      pedaco.tempo = 0;
      pedaco.x = ultimoX + Math.sin(angulo) * DISTANCIA_ENTRE_PEDACOS * 0.5;
      pedaco.z = ultimoZ + Math.cos(angulo) * DISTANCIA_ENTRE_PEDACOS * 0.5;
      pedaco.y = obterAlturaDoChao(pedaco.x, pedaco.z, posicao.y) + 0.05;
      pedaco.angulo = angulo;
      ultimoX += Math.sin(angulo) * DISTANCIA_ENTRE_PEDACOS;
      ultimoZ += Math.cos(angulo) * DISTANCIA_ENTRE_PEDACOS;
      distancia -= DISTANCIA_ENTRE_PEDACOS;
    }
  }
  const estaPisando = (alvo) => {
    if (alvo.ehChefe && alvo.modelo.position.y > ALTURA_DO_CHEFE_NO_AR) return false;
    const alcance = LARGURA_QUE_PEGA + (alvo.raio || 0);
    for (const pedaco of pedacos) {
      if (pedaco.tempo < DURACAO && Math.abs(alvo.x - pedaco.x) < alcance && Math.abs(alvo.z - pedaco.z) < alcance
        && Math.hypot(alvo.x - pedaco.x, alvo.z - pedaco.z) < alcance) return true;
    }
    return false;
  };
  function darChoques(segundos) {
    for (const [alvo, espera] of esperas) {
      if (espera <= segundos) esperas.delete(alvo);
      else esperas.set(alvo, espera - segundos);
    }
    for (const alvo of mundo.listarAlvos()) {
      if (esperas.has(alvo) || !mundo.podeApanhar(alvo) || !estaPisando(alvo)) continue;
      esperas.set(alvo, TEMPO_ENTRE_CHOQUES);
      mundo.tocarChoque();
      mundo.bater(alvo, mundo.medirDano(alvo));
    }
  }
  function desenhar() {
    let quantos = 0;
    const tremida = Math.floor(relogio * TREMIDAS_POR_SEGUNDO);
    for (let i = 0; i < pedacos.length; i++) {
      const pedaco = pedacos[i];
      if (pedaco.tempo >= DURACAO) continue;
      const acabando = Math.min(1, (DURACAO - pedaco.tempo) / 0.4); // afina antes de sumir
      const lado = (i + tremida) % 2 ? 1 : -1;
      giro.setFromAxisAngle(PARA_CIMA, pedaco.angulo);
      lugar.set(pedaco.x, pedaco.y, pedaco.z);
      matriz.compose(lugar, giro, tamanho.set(lado * acabando * (0.8 + ((i * 7 + tremida * 3) % 5) * 0.12), 1, DISTANCIA_ENTRE_PEDACOS * 1.05));
      for (const malha of malhas) malha.setMatrixAt(quantos, matriz);
      quantos += 1;
    }
    for (const malha of malhas) {
      malha.visible = quantos > 0;
      malha.count = quantos;
      if (quantos > 0) malha.instanceMatrix.needsUpdate = true;
    }
    return quantos > 0;
  }

  const rastro = {
    colocarNaCena(cena) {
      cena.add(...malhas);
      rastro.apagar();
    },
    // estaLigado: a dupla está formada e ele está no chão
    atualizar(segundos, posicaoDoJogador, estaLigado) {
      relogio += segundos;
      for (const pedaco of pedacos) pedaco.tempo += segundos;
      if (estaLigado) porPedacos(posicaoDoJogador);
      else ultimoX = null;
      if (desenhar()) darChoques(segundos);
      else esperas.clear();
    },
    apagar() {
      for (const pedaco of pedacos) pedaco.tempo = Infinity;
      for (const malha of malhas) malha.visible = false;
      esperas.clear();
      ultimoX = null;
    },
  };
  return rastro;
}
