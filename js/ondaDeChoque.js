// A onda de choque dos socos da Tamarutaca (versão 1.1.19, pedido do dono; era um monte de areia): arcos finos, um
// atrás do outro como no desenho de um som, que correm rente ao chão e se abrem enquanto andam. A pequena, de cada
// soco, é um tiro (projeteis.js, tipo ondaDeChoque); a grande, do soco-canhão, fica em tamarutaca.js. Escapa quem pula
// ou sai do lado.
import * as THREE from 'three';
import { criarPecaPorAneis, juntarGeometrias } from './geometriaFacetada.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

// ===== Valores para ajustar testando =====
export const COR_DA_ONDA_DE_CHOQUE = 0xffc061; // a do estouro e a do anel do terremoto
// Metade da largura do arco, em metros: ao sair da luva, e quanto cresce a cada metro andado
const ONDA_PEQUENA = { comeco: 0.42, porMetro: 0.08 };
const ONDA_GRANDE = { comeco: 0.75, porMetro: 0.13 };
const PONTAS_PARA_TRAS = 0.95; // quanto as pontas ficam atrás do meio (vezes a metade da largura)
const FOLGA_DO_ACERTO = 0.4; // metros para a frente e para trás do arco
const PEDACOS = 8;
// Da frente para trás. tamanho e atras: vezes a metade da largura; altura: vezes a do arco da frente
const ARCOS = [
  { cor: 0xfff0a0, tamanho: 1, altura: 1, atras: 0 },
  { cor: 0xffa21a, tamanho: 0.7, altura: 0.85, atras: 0.32 },
  { cor: 0xff5a14, tamanho: 0.42, altura: 0.7, atras: 0.62 },
];
// ========================================

export const medirMeiaLargura = (distancia, ehGrande = false) => {
  const { comeco, porMetro } = ehGrande ? ONDA_GRANDE : ONDA_PEQUENA;
  return comeco + porMetro * distancia;
};

// O arco deitado, de ponta a ponta em x (de -1 a 1), com a frente em +z.
// O tamanho vem da escala: a metade da largura em x e z, e a altura em y
export function criarGeometriaDaOndaDeChoque() {
  return juntarGeometrias(ARCOS.map(criarArco).map((geometria) => ({ geometria, matriz: new THREE.Matrix4() })));
}
function criarArco({ cor, tamanho, altura, atras }) {
  const aneis = [];
  for (let i = 0; i <= PEDACOS; i++) {
    const lugar = (i / PEDACOS) * 2 - 1;
    const grosso = Math.sqrt(1.04 - lugar ** 4); // quase igual no arco todo; só as pontas afinam
    const z = -PONTAS_PARA_TRAS * lugar * lugar * tamanho - atras;
    aneis.push({
      y: lugar * tamanho,
      pontos: [[0, z - 0.05 * grosso], [-altura * grosso, z + 0.02], [0, z + 0.07 * grosso]],
    });
  }
  const geometria = criarPecaPorAneis(aneis).rotateZ(-Math.PI / 2);
  const cores = geometria.attributes.color;
  const daFrente = new THREE.Color(cor);
  for (let i = 0; i < cores.count; i++) cores.setXYZ(i, daFrente.r, daFrente.g, daFrente.b);
  return geometria;
}

// Não recebe luz: a cor é a da geometria
let materialDaOnda = null;
export function obterMaterialDaOndaDeChoque() {
  materialDaOnda ??= aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  return materialDaOnda;
}

// O arco encosta no jogador? x, z: a frente do arco; meiaLargura: a de medirMeiaLargura
export function ondaDeChoqueAlcanca(x, z, direcaoX, direcaoZ, meiaLargura, jogador) {
  const paraX = jogador.x - x;
  const paraZ = jogador.z - z;
  const deLado = (paraX * direcaoZ - paraZ * direcaoX) / meiaLargura;
  if (Math.abs(deLado) > 1) return false;
  const doArco = paraX * direcaoX + paraZ * direcaoZ + PONTAS_PARA_TRAS * meiaLargura * deLado * deLado;
  return Math.abs(doArco) < FOLGA_DO_ACERTO;
}
