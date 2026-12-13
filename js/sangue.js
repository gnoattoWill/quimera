// Sangue (versão 0.20.31, decisão do dono): quando um golpe acerta mob ou chefe, um jato de
// gotas sai na mesma direção em que a lâmina estava passando (paralelo ao corte), cai com a
// gravidade e some. As gotas são pedacinhos esticados na direção em que voam.
// Uma só malha "instanciada" (InstancedMesh: a mesma peça desenhada muitas vezes num pedido
// só) com uma piscina fixa de gotas: nada é criado durante o jogo.
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_GOTAS = 60; // na piscina (as mais velhas são reaproveitadas)
const GOTAS_POR_ACERTO = 18;
const VIDA_DA_GOTA = 0.7; // segundos (cada gota varia um pouco)
const VELOCIDADE_MINIMA = 2.5; // m/s ao longo do corte
const VELOCIDADE_MAXIMA = 7;
const ESPALHAMENTO = 1.2; // m/s para os lados (o jato não sai certinho numa linha)
const SUBIDA = 1.2; // m/s para cima no começo
const GRAVIDADE_DO_SANGUE = 14;
const FRACAO_PARA_TRAS = 0.2; // algumas gotas saem no sentido contrário do corte
const COR_DO_SANGUE = 0x8e0d16;
const GROSSURA_DA_GOTA = 0.1;
const COMPRIMENTO_DA_GOTA = 0.22;
// =========================================

const EIXO_DA_GOTA = new THREE.Vector3(0, 0, 1);
const direcaoDaGota = new THREE.Vector3();
const giroDaGota = new THREE.Quaternion();
const tamanhoDaGota = new THREE.Vector3();
const matrizDaGota = new THREE.Matrix4();
const MATRIZ_ESCONDIDA = new THREE.Matrix4().makeScale(0, 0, 0);

export function criarSangue() {
  const geometria = new THREE.OctahedronGeometry(0.5, 0); // losango de 8 faces (low poly)
  const material = new THREE.MeshBasicMaterial({ color: COR_DO_SANGUE });
  const malha = new THREE.InstancedMesh(geometria, material, QUANTIDADE_DE_GOTAS);
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malha.frustumCulled = false; // as gotas andam pelo mapa todo; a caixa da malha não acompanharia
  const gotas = [];
  for (let i = 0; i < QUANTIDADE_DE_GOTAS; i++) {
    gotas.push({ posicao: new THREE.Vector3(), velocidade: new THREE.Vector3(), idade: 0, vida: 0, tamanho: 1, viva: false });
    malha.setMatrixAt(i, MATRIZ_ESCONDIDA);
  }
  let proxima = 0;
  let temGotaViva = false;

  return {
    colocarNaCena(cena) {
      cena.add(malha);
    },

    // Jato de sangue em (x, y, z) ao longo do corte (direcaoDoCorte: vetor, não precisa ser unitário)
    espirrar(x, y, z, direcaoDoCorte) {
      direcaoDaGota.copy(direcaoDoCorte);
      if (direcaoDaGota.lengthSq() < 1e-6) direcaoDaGota.set(0, -1, 0);
      direcaoDaGota.normalize();
      for (let i = 0; i < GOTAS_POR_ACERTO; i++) {
        const gota = gotas[proxima];
        proxima = (proxima + 1) % QUANTIDADE_DE_GOTAS;
        const sentido = Math.random() < FRACAO_PARA_TRAS ? -0.5 : 1;
        const rapidez = (VELOCIDADE_MINIMA + Math.random() * (VELOCIDADE_MAXIMA - VELOCIDADE_MINIMA)) * sentido;
        gota.posicao.set(x, y, z);
        gota.velocidade.set(
          direcaoDaGota.x * rapidez + (Math.random() - 0.5) * ESPALHAMENTO,
          direcaoDaGota.y * rapidez + (Math.random() - 0.5) * ESPALHAMENTO + SUBIDA,
          direcaoDaGota.z * rapidez + (Math.random() - 0.5) * ESPALHAMENTO,
        );
        gota.idade = 0;
        gota.vida = VIDA_DA_GOTA * (0.7 + Math.random() * 0.6);
        gota.tamanho = 0.6 + Math.random() * 0.8;
        gota.viva = true;
      }
      temGotaViva = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      if (!temGotaViva) return;
      temGotaViva = false;
      for (let i = 0; i < QUANTIDADE_DE_GOTAS; i++) {
        const gota = gotas[i];
        if (!gota.viva) continue;
        gota.idade += segundosDesdeUltimoQuadro;
        if (gota.idade >= gota.vida) {
          gota.viva = false;
          malha.setMatrixAt(i, MATRIZ_ESCONDIDA);
          continue;
        }
        temGotaViva = true;
        gota.velocidade.y -= GRAVIDADE_DO_SANGUE * segundosDesdeUltimoQuadro;
        gota.posicao.addScaledVector(gota.velocidade, segundosDesdeUltimoQuadro);
        // Esticada na direção do voo; encolhe no fim da vida
        direcaoDaGota.copy(gota.velocidade).normalize();
        giroDaGota.setFromUnitVectors(EIXO_DA_GOTA, direcaoDaGota);
        const encolher = gota.tamanho * (1 - gota.idade / gota.vida);
        const esticar = Math.min(2.5, 0.6 + gota.velocidade.length() * 0.25);
        tamanhoDaGota.set(GROSSURA_DA_GOTA * encolher, GROSSURA_DA_GOTA * encolher, COMPRIMENTO_DA_GOTA * encolher * esticar);
        matrizDaGota.compose(gota.posicao, giroDaGota, tamanhoDaGota);
        malha.setMatrixAt(i, matrizDaGota);
      }
      malha.instanceMatrix.needsUpdate = true;
    },

    esconderTudo() {
      for (let i = 0; i < QUANTIDADE_DE_GOTAS; i++) {
        gotas[i].viva = false;
        malha.setMatrixAt(i, MATRIZ_ESCONDIDA);
      }
      malha.instanceMatrix.needsUpdate = true;
      temGotaViva = false;
    },
  };
}
