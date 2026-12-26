// Os ataques de tiros da Tamarutaca, feitos de ondas de choque (ondaDeChoque.js):
// - RAJADA DE SOCOS (versão 1.1.21): soca o ar varrendo de um lado para o outro; um soco, uma onda pelo chão. Escapa quem
//   passa entre as ondas ou pula;
// - CHUVA DE SOCOS (versão 1.1.24, escolhida pelo dono entre 3 exemplos): soca para o céu e as ondas caem de cima, cada
//   uma numa sombra que cresce no chão. Escapa quem sai das sombras. Ela não sai do lugar: dá para bater nela.
// Nas outras fases, os dois têm mais socos. Os golpes físicos (investida e um-dois) estão em tamarutaca.js.
import * as THREE from 'three';
import { mudarDeEstadoDoChefe, medirAteOJogador, virarChefePara, andarComChefe } from './chefes.js';
import { virarRostoNoGolpe } from './rostoDoChefe.js';
import { criarChuva, prenderNaIlha } from './chuvaDoChefe.js';
import { criarGeometriaDaOndaDeChoque, obterMaterialDaOndaDeChoque } from './ondaDeChoque.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_DA_LUVA = 1.5; // metros do centro dela
const LUVA_PARA_O_LADO = 0.32;
const VELOCIDADE_DE_VIRAR = 4; // radianos por segundo, no aviso
const VELOCIDADE_DE_GIRAR_SOCANDO = 16;
// varridas: uma para cada fase. A velocidade (m/s) ainda é multiplicada pelo ritmo dos chefes (projeteis.js)
const RAJADA = {
  aviso: 0.75, varridas: [2, 3, 4], socosPorVarrida: 7, abertura: 1.15, intervalo: 0.21,
  velocidade: 5.8, // (3,8 na 1.1.21; pedido do dono: mais rápidas)
  bracoEsticado: 0.65, // parte do intervalo entre dois socos
  andar: 0.9, distanciaParaAndar: 3, descanso: 0.15,
};
const CHUVA = {
  aviso: 0.7, socos: [14, 20, 26], intervalo: 0.2, bracoEsticado: 0.9, descanso: 0.5, // socos: um número para cada fase
  noJogador: 3, // a cada 3 socos, um cai onde o jogador está; os outros, em volta dele
  distancias: [1.9, 3.3, 2.6, 4.2], // metros do jogador
};
const ONDA_QUE_CAI = { quantidade: 12, tamanho: 1.3, raio: 0.8, altura: 9, tempoCaindo: 1.1, tempoFincada: 0.2 };
const VOLTA_DE_OURO = 2.4; // radianos (~137 graus) de um soco para o outro: espalha sem amontoar
// ========================================

const lerLado = (indiceDoSoco) => (indiceDoSoco % 2 ? 1 : -1); // -1 = a luva grande, que começa

function soltarSoco(chefe, lado) {
  const { projeteis, efeitos } = chefe.contexto;
  const frenteX = Math.sin(chefe.angulo);
  const frenteZ = Math.cos(chefe.angulo);
  const x = chefe.x + frenteX * DISTANCIA_DA_LUVA + frenteZ * lado * LUVA_PARA_O_LADO;
  const z = chefe.z + frenteZ * DISTANCIA_DA_LUVA - frenteX * lado * LUVA_PARA_O_LADO;
  projeteis.soltar('ondaDeChoque', x, z, chefe.angulo, RAJADA.velocidade);
  virarRostoNoGolpe(chefe, -lado); // a cara acompanha o ombro que vai para a frente
  efeitos.projeteis();
  efeitos.tremer(0.06);
}

// Cada varrida começa em volta de onde o jogador está naquela hora
function comecarVarrida(chefe, varrida) {
  const { dados } = chefe;
  dados.varrida = varrida;
  dados.meio = medirAteOJogador(chefe).angulo;
  dados.lado = -dados.lado;
}

export const criarRajadaDeSocos = ({ lerProximo }) => ({
  nome: 'rajadaDeSocos',
  entrar(chefe) {
    Object.assign(chefe.dados, { socos: 0, total: RAJADA.varridas[chefe.fase - 1] * RAJADA.socosPorVarrida, varrida: -1, meio: 0, lado: Math.random() < 0.5 ? -1 : 1 });
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe, segundos) {
    const { dados } = chefe;
    const tempo = chefe.tempoNoEstado - RAJADA.aviso;
    const ateOJogador = medirAteOJogador(chefe);
    if (tempo < 0) {
      virarChefePara(chefe, ateOJogador.angulo, VELOCIDADE_DE_VIRAR, segundos);
      chefe.poseAlvo.avisoRajada = 1;
      chefe.poseAlvo.tremor = 1;
      return;
    }
    if (ateOJogador.distancia > RAJADA.distanciaParaAndar) andarComChefe(chefe, ateOJogador.direcaoX, ateOJogador.direcaoZ, RAJADA.andar * segundos);
    if (dados.socos < dados.total) {
      const varrida = Math.floor(dados.socos / RAJADA.socosPorVarrida);
      if (varrida !== dados.varrida) comecarVarrida(chefe, varrida);
      const fracao = (dados.socos % RAJADA.socosPorVarrida) / (RAJADA.socosPorVarrida - 1);
      const angulo = dados.meio + dados.lado * (fracao * 2 - 1) * RAJADA.abertura;
      virarChefePara(chefe, angulo, VELOCIDADE_DE_GIRAR_SOCANDO, segundos);
      if (tempo >= (dados.socos + 0.5) * RAJADA.intervalo) {
        chefe.angulo = angulo;
        soltarSoco(chefe, lerLado(dados.socos));
        dados.socos += 1;
      }
    }
    // O braço da vez estica; antes do próximo soco, recolhe
    const desdeOSoco = tempo - (dados.socos - 0.5) * RAJADA.intervalo;
    if (dados.socos > 0 && desdeOSoco < RAJADA.intervalo * RAJADA.bracoEsticado) chefe.poseAlvo[lerLado(dados.socos - 1) < 0 ? 'socoA' : 'socoB'] = 1;
    if (tempo >= dados.total * RAJADA.intervalo + RAJADA.descanso) mudarDeEstadoDoChefe(chefe, lerProximo());
  },
});

// ---------- Chuva de socos ----------

export function criarChuvaDeOndas(cena, opcoes) {
  const geometria = criarGeometriaDaOndaDeChoque();
  geometria.rotateX(Math.PI / 2).scale(ONDA_QUE_CAI.tamanho, ONDA_QUE_CAI.tamanho, ONDA_QUE_CAI.tamanho); // o bico para baixo...
  geometria.computeBoundingBox();
  geometria.translate(0, -geometria.boundingBox.min.y, 0); // ...e no y = 0
  return criarChuva(cena, opcoes, {
    ...ONDA_QUE_CAI, corDaPeca: 0xdfeefb, corDaSombra: 0x4a1410, parteSoComASombra: 0.25,
    criarMalha() {
      const onda = new THREE.Mesh(geometria, obterMaterialDaOndaDeChoque());
      onda.frustumCulled = false; // a curvatura mexe nos pontos
      onda.renderOrder = 2; // depois das sombras no chão
      return onda;
    },
    moverFincada: (peca, fracao) => peca.scale.set(1 + fracao * 0.8, 1 - fracao * 0.9, 1 + fracao * 0.8), // se espalha no chão
    aoBater: ({ efeitos }) => efeitos.tremer(0.05),
  });
}

function soltarSocoParaOCeu(chefe) {
  const { dados, contexto, extras } = chefe;
  const { posicaoDoJogador, centroDaIlha, efeitos } = contexto;
  const soco = dados.socos;
  const longe = soco % CHUVA.noJogador === 0 ? 0 : CHUVA.distancias[soco % CHUVA.distancias.length];
  const angulo = dados.comeco + soco * VOLTA_DE_OURO;
  const lugar = prenderNaIlha(centroDaIlha, posicaoDoJogador.x + Math.sin(angulo) * longe, posicaoDoJogador.z + Math.cos(angulo) * longe);
  extras.chuva.soltar(soco % ONDA_QUE_CAI.quantidade, lugar.x, lugar.z);
  efeitos.projeteis();
}

export const criarChuvaDeSocos = ({ lerProximo }) => ({
  nome: 'chuvaDeSocos',
  entrar(chefe) {
    Object.assign(chefe.dados, { socos: 0, total: CHUVA.socos[chefe.fase - 1], comeco: Math.random() * Math.PI * 2 });
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe, segundos) {
    const { dados } = chefe;
    const tempo = chefe.tempoNoEstado - CHUVA.aviso;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    if (tempo < 0) {
      chefe.poseAlvo.avisoChuva = 1;
      chefe.poseAlvo.tremor = 1;
      return;
    }
    if (dados.socos < dados.total && tempo >= dados.socos * CHUVA.intervalo) {
      soltarSocoParaOCeu(chefe);
      dados.socos += 1;
    }
    const desdeOSoco = tempo - (dados.socos - 1) * CHUVA.intervalo;
    if (desdeOSoco < CHUVA.intervalo * CHUVA.bracoEsticado) chefe.poseAlvo[lerLado(dados.socos - 1) < 0 ? 'socoAltoA' : 'socoAltoB'] = 1;
    if (tempo >= dados.total * CHUVA.intervalo + CHUVA.descanso) mudarDeEstadoDoChefe(chefe, lerProximo());
  },
});
