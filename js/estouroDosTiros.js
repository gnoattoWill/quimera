// O estouro (versão 1.0.71, pedido do dono: "bicho arremessado estoura todos os tiros da tela, com um efeito bem
// visível"). O bicho jogado bate no chefe e um anel claro sai dali e cruza a ilha; cada tiro estoura quando o anel
// passa por ele, com um clarão e respingos da cor dele.
// Quem estoura: os tiros (projeteis.js), o que cai do céu (chuvaDoChefe.js) e os extras de cada chefe (estourarExtras,
// na ficha). Eles param de machucar na hora: o anel só diz QUANDO cada um some (medirEspera).
// Desempenho: o anel são 2 peças e todos os respingos são uma InstancedMesh só (um desenho), criados uma vez.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo, criarMaterialDeMancha } from './curvatura.js';

// ===== Valores para ajustar testando =====
const VELOCIDADE_DO_ANEL = 30; // metros por segundo
const ALCANCE_DO_ANEL = 24; // metros: do Kraken, no mar, até o fundo do navio
const COR_DO_ANEL = 0xfffbe0;
const COR_DA_BEIRA_DO_ANEL = 0xff9a2e;
const ALTURA_DO_ANEL = 0.16; // metros do chão
const RESPINGOS_POR_TIRO = 6;
const MAXIMO_DE_RESPINGOS = 360;
const TEMPO_DO_RESPINGO = 0.5; // segundos
const TAMANHO_DO_RESPINGO = 0.15; // metros
const TAMANHO_DO_CLARAO = 0.5; // a bola branca no lugar do tiro
const VELOCIDADE_DO_RESPINGO = 3.4; // m/s para os lados
const PULO_DO_RESPINGO = 4; // m/s para cima
const GRAVIDADE = 12;
// ========================================

const matriz = new THREE.Matrix4();
const lugar = new THREE.Vector3();
const tamanho = new THREE.Vector3();
const SEM_GIRO = new THREE.Quaternion();
const corDoRespingo = new THREE.Color();

// aoEstourar: cada tiro que estoura (a tela faz o som)
export function criarEstouroDosTiros(aoEstourar) {
  const criarAnel = (cor, dentro, fora, ordem) => {
    const malha = new THREE.Mesh(new THREE.RingGeometry(dentro, fora, 56).rotateX(-Math.PI / 2), criarMaterialDeMancha(cor, 1));
    malha.renderOrder = ordem;
    malha.frustumCulled = false; // a curvatura do mundo muda onde ele aparece
    return malha;
  };
  const anel = new THREE.Group();
  const partesDoAnel = [criarAnel(COR_DA_BEIRA_DO_ANEL, 0.87, 1.03, 3), criarAnel(COR_DO_ANEL, 0.91, 1, 4)];
  anel.add(...partesDoAnel);
  anel.visible = false;
  const centroDoAnel = { x: 0, z: 0 };
  let raioDoAnel = 0;

  const respingos = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial()), MAXIMO_DE_RESPINGOS);
  respingos.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  respingos.setColorAt(0, corDoRespingo); // cria a lista de cores antes do primeiro desenho
  respingos.frustumCulled = false;
  respingos.visible = false;
  // Os vivos ficam sempre no começo da lista
  const lista = Array.from({ length: MAXIMO_DE_RESPINGOS }, () => ({ x: 0, y: 0, z: 0, velocidadeX: 0, velocidadeY: 0, velocidadeZ: 0, tempo: 0, tamanho: 0, cor: 0 }));
  let vivos = 0;
  function soltarRespingo(x, y, z, cor, tamanhoDele, angulo, forca) {
    if (vivos >= MAXIMO_DE_RESPINGOS) return;
    const respingo = lista[vivos++];
    respingo.x = x;
    respingo.y = y;
    respingo.z = z;
    respingo.velocidadeX = Math.sin(angulo) * VELOCIDADE_DO_RESPINGO * forca;
    respingo.velocidadeZ = Math.cos(angulo) * VELOCIDADE_DO_RESPINGO * forca;
    respingo.velocidadeY = PULO_DO_RESPINGO * forca;
    respingo.tempo = 0;
    respingo.tamanho = tamanhoDele;
    respingo.cor = cor;
  }

  const estouro = {
    colocarNaCena(cena) {
      cena.add(anel, respingos);
      estouro.esconderTudo();
    },
    comecar(x, z) {
      centroDoAnel.x = x;
      centroDoAnel.z = z;
      raioDoAnel = 0.5;
      anel.position.set(x, ALTURA_DO_ANEL, z);
      anel.scale.setScalar(raioDoAnel);
      anel.visible = true;
    },
    // Segundos até o anel chegar em (x, z)
    medirEspera: (x, z) => Math.min(ALCANCE_DO_ANEL, Math.hypot(x - centroDoAnel.x, z - centroDoAnel.z)) / VELOCIDADE_DO_ANEL,
    // Um tiro estourou
    estourar(x, y, z, cor) {
      soltarRespingo(x, y, z, 0xffffff, TAMANHO_DO_CLARAO, 0, 0);
      const primeiroAngulo = Math.random() * Math.PI * 2;
      for (let i = 0; i < RESPINGOS_POR_TIRO; i++) {
        soltarRespingo(x, y, z, cor, TAMANHO_DO_RESPINGO * (0.7 + Math.random() * 0.6), primeiroAngulo + (i / RESPINGOS_POR_TIRO) * Math.PI * 2, 0.7 + Math.random() * 0.5);
      }
      aoEstourar();
    },
    // Gotas sem som nem clarão (a tinta do polvo, versão 1.0.72)
    respingar(x, y, z, cor, quantas) {
      const primeiroAngulo = Math.random() * Math.PI * 2;
      for (let i = 0; i < quantas; i++) soltarRespingo(x, y, z, cor, TAMANHO_DO_RESPINGO * (0.8 + Math.random() * 0.7), primeiroAngulo + (i / quantas) * Math.PI * 2, quantas > 1 ? 0.6 + Math.random() * 0.7 : 0.25);
    },
    atualizar(segundos) {
      if (anel.visible) {
        raioDoAnel += VELOCIDADE_DO_ANEL * segundos;
        anel.scale.set(raioDoAnel, 1, raioDoAnel);
        const quantoFalta = 1 - raioDoAnel / ALCANCE_DO_ANEL;
        for (const parte of partesDoAnel) parte.material.opacity = Math.min(1, Math.max(0, quantoFalta) * 1.6);
        if (quantoFalta <= 0) anel.visible = false;
      }
      respingos.visible = vivos > 0;
      if (vivos === 0) return;
      for (let i = vivos - 1; i >= 0; i--) {
        const respingo = lista[i];
        respingo.tempo += segundos;
        if (respingo.tempo >= TEMPO_DO_RESPINGO) {
          vivos -= 1;
          lista[i] = lista[vivos];
          lista[vivos] = respingo;
          continue;
        }
        const estaParado = respingo.velocidadeX === 0 && respingo.velocidadeZ === 0; // o clarão
        if (!estaParado) respingo.velocidadeY -= GRAVIDADE * segundos;
        respingo.x += respingo.velocidadeX * segundos;
        respingo.y = Math.max(0.05, respingo.y + respingo.velocidadeY * segundos);
        respingo.z += respingo.velocidadeZ * segundos;
      }
      for (let i = 0; i < vivos; i++) {
        const respingo = lista[i];
        const quantoFalta = 1 - respingo.tempo / TEMPO_DO_RESPINGO;
        lugar.set(respingo.x, respingo.y, respingo.z);
        tamanho.setScalar(Math.max(0.001, respingo.tamanho * quantoFalta));
        matriz.compose(lugar, SEM_GIRO, tamanho);
        respingos.setMatrixAt(i, matriz);
        respingos.setColorAt(i, corDoRespingo.setHex(respingo.cor));
      }
      respingos.count = vivos;
      respingos.instanceMatrix.needsUpdate = true;
      respingos.instanceColor.needsUpdate = true;
    },
    esconderTudo() {
      vivos = 0;
      respingos.visible = false;
      anel.visible = false;
    },
  };
  return estouro;
}
