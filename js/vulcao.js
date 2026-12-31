// Vulcão do fundo (versão 1.0.21, pedido do dono: "depois da terceira ilha faça uma ilha
// vulcânica, mude gradualmente a skybox também"; decisão: "só visual", com um vulcão soltando
// fumaça ao fundo).
// - É um cenário de fundo, como o céu: fica sempre lá longe, na frente da câmera e um pouco para a
//   esquerda, como uma ilha dentro do mar. Não dá para chegar perto dele.
// - Enquanto o céu muda (mapaDaArena.js, na passagem para a ilha 3), ele SOBE do mar;
//   depois fica parado, soltando fumaça pela cratera, com lava brilhando no alto.
// - A fumaça são bolas facetadas que sobem, crescem, vão com o vento e somem (reaproveitadas).
// Modelo segundo o MODELAGEM.md: cone facetado de poucos lados, contorno preto e toon de 2 tons.
// Uso: criarVulcaoDoFundo() → { grupo, atualizar(segundos, camera, mistura) } (mistura de 0 a 1).
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { NIVEL_DO_MAR } from './ilhas.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_DA_CAMERA = 52; // metros na frente da câmera (ela enxerga até 60)
const PARA_O_LADO = -7; // metros para o lado (negativo: esquerda da tela)
const ESCALA_DO_VULCAO = 8; // o modelo tem 1 m de raio na base; ~0,85 m de altura
const QUANTIDADE_DE_FUMACAS = 8;
const TEMPO_DE_CADA_FUMACA = 5; // segundos subindo até sumir
const SUBIDA_DA_FUMACA = 12; // metros
const VENTO_NA_FUMACA = 6; // metros para o lado ao subir
const TAMANHO_DA_FUMACA_NO_COMECO = 1.4; // metros
const TAMANHO_DA_FUMACA_NO_FIM = 5;
const OPACIDADE_DA_FUMACA = 0.8;
// Cores
const COR_DO_VULCAO = 0x3a2c30;
const COR_DA_LAVA = 0xffb23a;
const BRILHO_DA_LAVA = 0xff6a10;
const COR_DA_FUMACA = 0x3e3434;
const COR_DA_ESPUMA = 0xf2d9cc;
// =========================================

const ALTURA_DO_MODELO = 0.85; // altura da cratera no modelo

// Cone de 9 lados com a boca larga e um pouco torta; a cratera é afundada
const criarConeDoVulcao = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(9, 1, 0.92).map(([x, z], i) => [x * (i % 2 ? 1.05 : 0.95), z]) },
  { y: 0.3, pontos: anelRedondo(9, 0.66, 0.6).map(([x, z], i) => [x + 0.03, z * (i % 3 ? 1 : 1.08)]) },
  { y: 0.62, pontos: anelRedondo(9, 0.36, 0.33).map(([x, z]) => [x + 0.05, z]) },
  { y: ALTURA_DO_MODELO, pontos: anelRedondo(9, 0.24, 0.22).map(([x, z], i) => [x + 0.06, z * (i % 2 ? 1 : 1.06)]) },
  { y: ALTURA_DO_MODELO - 0.06, pontos: anelRedondo(9, 0.17, 0.15).map(([x, z]) => [x + 0.06, z]) },
], { fecharEmbaixo: false });

// Lava: a boca da cratera (um disco facetado) e dois filetes descendo pela encosta da frente
const criarLavaDaCratera = () => criarPecaPorAneis([
  { y: ALTURA_DO_MODELO - 0.07, pontos: anelRedondo(9, 0.17, 0.15).map(([x, z]) => [x + 0.06, z]) },
  { y: ALTURA_DO_MODELO - 0.05, pontos: [[0.06, 0]] },
]);
const criarFileteDeLava = (lado) => () => criarPecaPorAneis([
  { y: ALTURA_DO_MODELO - 0.02, pontos: [[0.06 + lado * 0.05, 0.2], [0.06 + lado * 0.11, 0.2], [0.06 + lado * 0.08, 0.26]] },
  { y: 0.5, pontos: [[lado * 0.1, 0.44], [lado * 0.2, 0.42], [lado * 0.15, 0.5]] },
  { y: 0.32, pontos: [[lado * 0.18, 0.6], [lado * 0.24, 0.58], [lado * 0.21, 0.64]] },
]);

const frenteDaCamera = new THREE.Vector3();
const ladoDaCamera = new THREE.Vector3();

export function criarVulcaoDoFundo() {
  const opcoes = {}; // sem a escuridão
  const grupo = new THREE.Group();
  grupo.name = 'vulcaoDoFundo';
  const vulcao = new THREE.Group();
  vulcao.scale.setScalar(ESCALA_DO_VULCAO);
  grupo.add(vulcao);
  adicionarPecaComContorno(vulcao, 'coneDoVulcao', criarConeDoVulcao, obterMaterial(COR_DO_VULCAO, opcoes), opcoes, CONTORNO_DO_CORPO * 2);
  const materialDaLava = obterMaterial(COR_DA_LAVA, opcoes, { brilho: BRILHO_DA_LAVA });
  vulcao.add(new THREE.Mesh(criarLavaDaCratera(), materialDaLava));
  for (const lado of [-1, 1]) vulcao.add(new THREE.Mesh(criarFileteDeLava(lado)(), materialDaLava));

  // A espuma do mar em volta do pé dele (versão 1.3.2)
  const espuma = new THREE.Mesh(new THREE.CircleGeometry(ESCALA_DO_VULCAO * 1.13, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COR_DA_ESPUMA, transparent: true }));
  grupo.add(espuma);

  // Fumaça: bolas facetadas, cada uma com seu material (a transparência muda sozinha)
  const geometriaDaFumaca = new THREE.IcosahedronGeometry(0.5, 0);
  const fumacas = [];
  for (let i = 0; i < QUANTIDADE_DE_FUMACAS; i++) {
    const malha = new THREE.Mesh(geometriaDaFumaca, new THREE.MeshBasicMaterial({
      color: COR_DA_FUMACA, transparent: true, opacity: 0, depthWrite: false,
    }));
    malha.rotation.set(i * 1.3, i * 0.7, 0);
    grupo.add(malha);
    fumacas.push({ malha, fase: i / QUANTIDADE_DE_FUMACAS });
  }
  grupo.visible = false;
  const alturaDaCratera = ALTURA_DO_MODELO * ESCALA_DO_VULCAO;

  return {
    grupo,
    // A cada quadro. mistura: 0 = escondido no fundo do mar; 1 = todo à vista
    atualizar(segundos, camera, mistura) {
      grupo.visible = mistura > 0.01;
      if (!grupo.visible || !camera) return;
      // Na frente da câmera (só na horizontal), um pouco para o lado, com a base no mar
      camera.getWorldDirection(frenteDaCamera);
      frenteDaCamera.y = 0;
      frenteDaCamera.normalize();
      ladoDaCamera.set(-frenteDaCamera.z, 0, frenteDaCamera.x);
      grupo.position.copy(camera.position)
        .addScaledVector(frenteDaCamera, DISTANCIA_DA_CAMERA)
        .addScaledVector(ladoDaCamera, PARA_O_LADO);
      // Subindo do mar enquanto o céu muda
      const afundado = (1 - mistura) * alturaDaCratera * 1.1;
      grupo.position.y = NIVEL_DO_MAR - afundado;
      espuma.position.y = afundado + 0.03; // sempre na linha da água
      espuma.material.opacity = mistura;
      grupo.rotation.y = Math.atan2(frenteDaCamera.x, frenteDaCamera.z) + Math.PI; // a frente (filetes) para a câmera
      for (const fumaca of fumacas) {
        fumaca.fase = (fumaca.fase + segundos / TEMPO_DE_CADA_FUMACA) % 1;
        const subida = fumaca.fase;
        fumaca.malha.position.set(0.06 * ESCALA_DO_VULCAO + subida * VENTO_NA_FUMACA, alturaDaCratera + subida * SUBIDA_DA_FUMACA, 0);
        fumaca.malha.scale.setScalar(TAMANHO_DA_FUMACA_NO_COMECO + (TAMANHO_DA_FUMACA_NO_FIM - TAMANHO_DA_FUMACA_NO_COMECO) * subida);
        // Aparece rápido na boca e some aos poucos lá em cima
        const aparecendo = Math.min(1, subida / 0.1);
        fumaca.malha.material.opacity = OPACIDADE_DA_FUMACA * aparecendo * (1 - subida) * mistura;
      }
    },
  };
}
