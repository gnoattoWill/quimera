// Chefes gigantes (versão 0.20.6, decisão do dono): versões grandes dos mobs (Seriema gigante
// no Cerrado, Cachorro-do-mato gigante na Caatinga), usadas como chefes mais fáceis da pasta ★★.
// Usam a mesma IA dos chefes (chefes.js) e o mesmo modelo do mob, só que maior.
// Aqui fica o que as duas fichas têm em comum: o modelo aumentado com os olhos da fúria,
// os machucados e a onda de choque no chão (pulável).
import * as THREE from 'three';
import { obterMaterial } from './personagem.js';
import { criarMachucados } from './efeitosDoChefe.js';
import { obterAlturaDoChao } from './terreno.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { MULTIPLICADOR_DO_DANO_DOS_CHEFES } from './chefes.js';

export const ESCALA_DOS_GIGANTES = 2.5; // 2,5 vezes o tamanho do mob
const COR_DO_OLHO_NA_FURIA = 0xff2a1a;

// criarModeloDoMob: a função do mob (ex.: criarModeloDaSeriema)
// corDoOlho: cor do olho do mob (os olhos ficam vermelhos e brilhando na fúria)
// listarLocaisDosMachucados(partes): onde os machucados aparecem (ver efeitosDoChefe.js)
// Devolve o que a ficha de chefe espera: { modelo, partes, machucados, mostrarFuria, mostrarParteQuebrada }.
// partes.gigante é o grupo aumentado: a ficha sobe ele nos pulos e balança na tremida.
export function criarModeloGigante(criarModeloDoMob, corDoOlho, listarLocaisDosMachucados, opcoes = {}) {
  const { modelo: modeloDoMob, partes } = criarModeloDoMob(opcoes);
  // O tamanho fica num grupo de dentro: o de fora é esticado pelo tranco (chefes.js)
  const gigante = new THREE.Group();
  gigante.scale.setScalar(ESCALA_DOS_GIGANTES);
  gigante.add(modeloDoMob);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(gigante);
  partes.gigante = gigante;

  const machucados = criarMachucados(listarLocaisDosMachucados(partes), opcoes);

  // Fúria: troca o material dos olhos por um vermelho que brilha
  const materialDoOlho = obterMaterial(corDoOlho, opcoes);
  const materialDaFuria = obterMaterial(COR_DO_OLHO_NA_FURIA, opcoes, { brilho: COR_DO_OLHO_NA_FURIA });
  const olhos = [];
  grupoDeFora.traverse((peca) => { if (peca.isMesh && peca.material === materialDoOlho) olhos.push(peca); });
  function mostrarFuria(furioso) {
    for (const olho of olhos) olho.material = furioso ? materialDaFuria : materialDoOlho;
  }
  // Os gigantes não têm partes que quebram (decisão do dono: mais fáceis)
  function mostrarParteQuebrada() {}

  return { modelo: grupoDeFora, partes, machucados, mostrarFuria, mostrarParteQuebrada };
}

// Tremida e manca, comuns aos dois (depois da pose do mob)
export function posarExtrasDoGigante(partes, pose, chefe) {
  const tempo = chefe?.tempoNoEstado ?? 0;
  partes.gigante.rotation.z = Math.sin(tempo * 40) * 0.04 * (pose.tremida || 0) + 0.06 * (pose.manca || 0);
  partes.gigante.position.y = pose.alturaDoPulo || 0;
}

// Itens no corpo: 3 do item do chefe (+1 com 50%) e 2 carnes cruas [PROPOSTA]
export function sortearItensDoGigante(tipoDoItem) {
  const itens = [tipoDoItem, tipoDoItem, tipoDoItem];
  if (Math.random() < 0.5) itens.push(tipoDoItem);
  itens.push('carne', 'carne');
  return itens;
}

// ---------- Onda de choque no chão (anel que cresce; pule para ela passar por baixo) ----------

const ALTURA_PARA_PULAR_A_ONDA = 0.4;
const LARGURA_DA_ONDA = 0.6;

export function criarOndaDeChoque(cena, cor = 0xffe0a0) {
  const geometria = new THREE.RingGeometry(0.85, 1, 24);
  geometria.rotateX(-Math.PI / 2);
  const material = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: cor, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
  }));
  const malha = new THREE.Mesh(geometria, material);
  malha.visible = false;
  cena.add(malha);
  return { malha, ativa: false, idade: 0, x: 0, z: 0, jaAcertou: false, raioInicial: 1, raioFinal: 7, duracao: 0.6, dano: 10 };
}

export function comecarOndaDeChoque(onda, x, z, { raioInicial, raioFinal, duracao, dano }) {
  Object.assign(onda, { ativa: true, idade: 0, x, z, jaAcertou: false, raioInicial, raioFinal, duracao, dano });
  onda.malha.position.set(x, obterAlturaDoChao(x, z) + 0.06, z);
  onda.malha.visible = true;
}

// O jogador está no chão (não pulando)?
export function estaNoChao(contexto) {
  const posicao = contexto.posicaoDoJogador;
  return posicao.y - obterAlturaDoChao(posicao.x, posicao.z, posicao.y) < ALTURA_PARA_PULAR_A_ONDA;
}

// A cada quadro: cresce e acerta uma vez quem está no chão dentro do anel
export function atualizarOndaDeChoque(onda, chefe, segundos, contexto) {
  if (!onda.ativa) return;
  onda.idade += segundos;
  const proporcao = Math.min(onda.idade / onda.duracao, 1);
  const raio = onda.raioInicial + (onda.raioFinal - onda.raioInicial) * proporcao;
  onda.malha.scale.setScalar(raio);
  onda.malha.material.opacity = 0.8 * (1 - proporcao);
  const jogador = contexto.posicaoDoJogador;
  const distancia = Math.hypot(jogador.x - onda.x, jogador.z - onda.z);
  if (!onda.jaAcertou && !chefe.foiDerrotado && Math.abs(distancia - raio) < LARGURA_DA_ONDA && estaNoChao(contexto)) {
    onda.jaAcertou = true;
    contexto.ferirJogador(Math.round(onda.dano * MULTIPLICADOR_DO_DANO_DOS_CHEFES), onda.x, onda.z, 0.1, undefined, false, true);
  }
  if (proporcao >= 1) esconderOndaDeChoque(onda);
}

export function esconderOndaDeChoque(onda) {
  onda.ativa = false;
  onda.malha.visible = false;
}

// O jogador está na frente/atrás e a que distância de lado, pela direção travada do chefe
const posicaoNoGolpe = { naFrente: 0, deLado: 0, distancia: 0 };
export function medirPosicaoNoGolpe(chefe, contexto) {
  const distanciaX = contexto.posicaoDoJogador.x - chefe.x;
  const distanciaZ = contexto.posicaoDoJogador.z - chefe.z;
  posicaoNoGolpe.naFrente = distanciaX * chefe.direcaoX + distanciaZ * chefe.direcaoZ;
  posicaoNoGolpe.deLado = Math.abs(distanciaX * chefe.direcaoZ - distanciaZ * chefe.direcaoX);
  posicaoNoGolpe.distancia = Math.hypot(distanciaX, distanciaZ);
  return posicaoNoGolpe;
}
