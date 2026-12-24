// O chefe fica bravo quando apanha muito (versão 1.0.80, pedido do dono: "faça o chefe reagir quando ele
// apanha muito"). Aqui fica o que aparece: o corpo vermelho tremendo e a onda de choque que corre pelo chão.
// Quem decide a hora é o chefes.js (ESTADO_BRAVO). Serve para todos os chefes, sem nada na ficha deles.
import * as THREE from 'three';
import { criarAnelDeOnda } from './anelDeOnda.js';

// ===== Valores para ajustar testando =====
const COR_DA_RAIVA = new THREE.Color(1, 0.3, 0.22); // multiplica a pintura da pele
const COR_DO_BRILHO_DA_RAIVA = new THREE.Color(1, 0.03, 0.01); // soma por cima: sem ele, a pele verde não fica vermelha
const FORCA_DO_BRILHO_DA_RAIVA = 0.5;
const TREMIDA = 0.07; // metros
const VELOCIDADE_DA_TREMIDA = 75; // radianos por segundo
const COR_DA_ONDA = 0xff8a4a;
const VELOCIDADE_DA_ONDA = 11; // metros por segundo
const ALCANCE_DA_ONDA = 9; // metros
const MEIA_LARGURA_DA_ONDA = 0.6; // metros: onde ela acerta
const FORCA_DA_ONDA = 1.6; // o quanto o jogador voa (1 = 5,5 metros)
// ========================================

// O brilho da pele vem da pintura dela; com raiva, vem de uma textura branca, para o vermelho sair por igual
const pinturaBranca = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
pinturaBranca.needsUpdate = true;

export function criarRaiva(modelo, cena) {
  const pinturas = new Map(); // do corpo inteiro: em vários a cabeça e o corpo são uma peça só
  modelo.traverse(({ material }) => {
    if (material?.map && material.emissiveMap) {
      const { color, emissive, emissiveMap, emissiveIntensity } = material;
      pinturas.set(material, { cor: color.clone(), brilho: emissive.clone(), pinturaDoBrilho: emissiveMap, forca: emissiveIntensity });
    }
  });
  const anel = criarAnelDeOnda(COR_DA_ONDA);
  cena.add(anel);
  return { pinturas, quanto: 0, anel, onda: { x: 0, z: 0, raio: 0, alcance: 0, jaAcertou: false } };
}

// quanto: 0 = a cor de sempre; 1 = vermelho de raiva
export function corar(raiva, quanto) {
  if (quanto === raiva.quanto) return;
  raiva.quanto = quanto;
  for (const [material, { cor, brilho, pinturaDoBrilho, forca }] of raiva.pinturas) {
    material.color.copy(cor).lerp(COR_DA_RAIVA, quanto);
    material.emissive.copy(quanto > 0 ? COR_DO_BRILHO_DA_RAIVA : brilho);
    material.emissiveMap = quanto > 0 ? pinturaBranca : pinturaDoBrilho;
    material.emissiveIntensity = quanto > 0 ? quanto * FORCA_DO_BRILHO_DA_RAIVA : forca;
  }
}
// Metros para o lado, neste instante
export const medirTremidaDaRaiva = (raiva, tempo) => Math.sin(tempo * VELOCIDADE_DA_TREMIDA) * TREMIDA * raiva.quanto;

export function zerarRaiva(raiva) {
  corar(raiva, 0);
  raiva.anel.visible = false;
}

export function soltarOndaDeRaiva({ raiva, x, z, raio, ficha }) {
  const longe = ficha.distanciaDoMeio ?? 0; // o Kraken fica fora do navio
  Object.assign(raiva.onda, { x, z, raio: raio * 0.6, alcance: ALCANCE_DA_ONDA + longe, jaAcertou: false });
  raiva.anel.visible = true;
}
// A onda corre sozinha, mesmo com o chefe já em outro estado. Pular na hora certa passa por cima dela
export function moverOndaDeRaiva({ raiva: { anel, onda }, contexto }, segundos) {
  if (!anel.visible) return;
  onda.raio += VELOCIDADE_DA_ONDA * segundos;
  anel.visible = onda.raio < onda.alcance;
  anel.position.set(onda.x, 0, onda.z);
  anel.scale.set(onda.raio, 1, onda.raio);
  anel.material.opacity = 1 - 0.8 * (onda.raio / onda.alcance);
  const { x, z } = contexto.posicaoDoJogador;
  if (onda.jaAcertou || Math.abs(Math.hypot(x - onda.x, z - onda.z) - onda.raio) > MEIA_LARGURA_DA_ONDA || contexto.jogadorEstaNoAr()) return;
  onda.jaAcertou = contexto.empurrarJogador(onda.x, onda.z, FORCA_DA_ONDA);
}
