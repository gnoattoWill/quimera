// O HUB: um acampamento nômade à noite (GDD 3.1). Chão de terra batida, uma fogueira no
// meio e, em volta, os lugares: a carroça-laboratório com os 3 tanques, o Poleiro da harpia
// e as barracas dos NPCs (cenário e NPCs em lugaresDoHub.js).
import * as THREE from 'three';
import { criarMaterialCurvado } from './curvatura.js';
import { criarTanqueDeVidro } from './tanqueDeVidro.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { obterTexturasDoRelevo } from './texturasDoRelevo.js';

const COR_DO_FUNDO = 0x1a0b2e;
const TAMANHO_DO_PISO = 24; // lado do piso quadrado, em metros
const REPETICOES_DA_TEXTURA_DO_CHAO = 8;
const COR_DA_TERRA = 0x8a6a4c;

// Distâncias da neblina com o zoom normal (a câmera ajusta conforme o zoom)
export const INICIO_DA_NEBLINA_DO_HUB = 10;
export const FIM_DA_NEBLINA_DO_HUB = 26;

// Metade do piso menos uma margem: o jogador não passa daqui
export const LIMITE_DO_HUB = TAMANHO_DO_PISO / 2 - 0.6;

// Objetos sólidos do HUB, como círculos no chão: { x, z, raio }
export const obstaculosDoHub = [];

// Os 3 tanques do laboratório, na mesma ordem dos saves: { tanque, obstaculo }
export const tanquesDoHub = [];
export const ESCALA_DOS_TANQUES_DO_HUB = 1.15; // maiores que nos menus: o jogador cabe dentro em tamanho real
const RAIO_DE_COLISAO_DO_TANQUE = 0.8;

export function criarHub() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR_DO_FUNDO);
  cena.fog = new THREE.Fog(COR_DO_FUNDO, INICIO_DA_NEBLINA_DO_HUB, FIM_DA_NEBLINA_DO_HUB);

  const luzAmbiente = new THREE.AmbientLight(0x6a4c9c, 1.3);
  const luzPrincipal = new THREE.DirectionalLight(0xffb070, 2.0);
  luzPrincipal.position.set(4, 8, 3);
  cena.add(luzAmbiente, luzPrincipal);

  cena.add(criarChaoDeTerra(), criarFogueira());
  adicionarObjetosDoLaboratorio(cena);

  return cena;
}

// Chão de terra: a mesma textura desenhada (SVG) do chão dos mapas, tingida de marrom
function criarChaoDeTerra() {
  const textura = obterTexturasDoRelevo().chao.clone();
  textura.repeat.set(REPETICOES_DA_TEXTURA_DO_CHAO, REPETICOES_DA_TEXTURA_DO_CHAO);
  textura.needsUpdate = true;
  const geometria = new THREE.PlaneGeometry(TAMANHO_DO_PISO, TAMANHO_DO_PISO, 12, 12);
  const chao = new THREE.Mesh(geometria, criarMaterialCurvado({ color: COR_DA_TERRA, map: textura }));
  chao.rotation.x = -Math.PI / 2;
  return chao;
}

// Fogueira no meio do acampamento: lenha cruzada e chamas que brilham no escuro.
// Nos lugares, a câmera fica logo atrás dela: só a ponta das chamas aparece embaixo da tela.
function criarFogueira() {
  const opcoes = { usarCurvatura: true };
  const fogueira = new THREE.Group();
  for (const giro of [0.5, -0.6, 1.8]) {
    const lenha = new THREE.Group();
    lenha.rotation.set(Math.PI / 2, giro, 0);
    lenha.position.y = 0.07;
    adicionarPecaComContorno(lenha, 'hub-lenha', () => criarPecaPorAneis([
      { y: -0.5, pontos: anelRedondo(5, 0.07, 0.07) },
      { y: 0.5, pontos: anelRedondo(5, 0.07, 0.07) },
    ]), obterMaterial(0x5a3a22, opcoes), opcoes, CONTORNO_DO_CORPO);
    fogueira.add(lenha);
  }
  // Chamas: dois cones de fogo, um dentro do outro (laranja por fora, amarelo por dentro)
  const chamaDeFora = new THREE.Mesh(criarPecaPorAneis([
    { y: 0.05, pontos: anelRedondo(5, 0.36, 0.36) },
    { y: 0.3, pontos: anelRedondo(5, 0.24, 0.24) },
    { y: 0.62, pontos: [[0, 0]] },
  ]), criarMaterialCurvado({ color: 0xff7a20, emissive: 0xff5a10 }));
  const chamaDeDentro = new THREE.Mesh(criarPecaPorAneis([
    { y: 0.05, pontos: anelRedondo(4, 0.2, 0.2) },
    { y: 0.45, pontos: [[0, 0]] },
  ]), criarMaterialCurvado({ color: 0xffe070, emissive: 0xffc040 }));
  chamaDeDentro.position.y = 0.05;
  fogueira.add(chamaDeFora, chamaDeDentro);
  chamasDaFogueira.push(chamaDeFora, chamaDeDentro);
  return fogueira;
}

// As chamas tremem (chamado a cada quadro pelo mundo do HUB)
const chamasDaFogueira = [];
let tempoDaFogueira = 0;
export function animarFogueira(segundosDesdeUltimoQuadro) {
  tempoDaFogueira += segundosDesdeUltimoQuadro;
  chamasDaFogueira.forEach((chama, indice) => {
    const tremor = Math.sin(tempoDaFogueira * (11 + indice * 4)) * 0.5 + Math.sin(tempoDaFogueira * (7 + indice * 3)) * 0.5;
    chama.scale.set(1 + 0.06 * tremor, 1 + 0.14 * tremor, 1 + 0.06 * tremor);
    chama.rotation.y = tempoDaFogueira * (indice ? -1.5 : 1);
  });
}

function adicionarObjetosDoLaboratorio(cena) {
  // Tanques de vidro dentro da carroça-laboratório (tanque 1 à esquerda, 3 à direita)
  for (let i = 0; i < 3; i++) {
    const tanque = criarTanqueDeVidro({ usarCurvatura: true });
    tanque.grupo.scale.setScalar(ESCALA_DOS_TANQUES_DO_HUB);
    tanque.grupo.position.set((i - 1) * 2.5, 0, -8);
    cena.add(tanque.grupo);
    const obstaculo = { x: tanque.grupo.position.x, z: tanque.grupo.position.z, raio: RAIO_DE_COLISAO_DO_TANQUE };
    obstaculosDoHub.push(obstaculo);
    tanquesDoHub.push({ tanque, obstaculo });
  }
}
