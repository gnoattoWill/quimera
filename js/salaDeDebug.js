// A sala quadriculada dos testes (versão 1.1.18, pedido do dono: "uma sala que pareça uma debug room"): chão e paredes
// em xadrez cinza e laranja, uma linha a cada 2 m (um bloco) e números que dizem quantos metros faltam até o meio. No canto,
// um poste com a altura marcada e blocos de 1, 2 e 3 m; no meio do caminho, dois blocos que servem de obstáculo.
// Qualquer chefe luta aqui, menos o Kraken, que precisa do navio: os buracos da Moreia e as poças do Crocodilo só aparecem
// quando o chefe é deles (vestirPara). Quem a põe no mundo é mapaDaArena.js, no lugar de uma ilha.
import * as THREE from 'three';
import { BIOMA_VULCANICO } from './biomas.js';
import { criarGrade, fecharGrade, TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { BURACOS } from './ilhaDeBlocos.js';
import { adicionarBuraco, NIVEL_DO_MAR } from './ilhas.js';
import { Malha } from './malhaDeCores.js';
import { obterMaterial } from './personagem.js';
import { criarChaoDeLama, POCAS } from './pocasDeLama.js';

// ===== Valores para ajustar testando =====
const BLOCOS_ATE_A_PAREDE = 5; // a partir do bloco do meio: a sala tem 22 m de lado
const ALTURA_DA_PAREDE = 2; // metros; do lado de cá não há parede, por causa da câmera
const GROSSURA_DA_PAREDE = 0.3;
const FORA_DA_SALA = 24; // metros do meio: até onde vai o quadriculado escuro em volta
const LINHA = 0.05; // metros de largura
const ALTURA_DA_LINHA = 0.03; // acima do chão, e embaixo dos buracos e das poças
const NUMERO = { altura: 0.62, largura: 0.34, traco: 0.09 }; // metros
const MARCA = 0.08; // metros: meio lado do quadradinho no lugar exato de cada número
const POSTE = { x: -9, z: -9, lado: 0.5, metros: 5 };
const LADO_DO_BLOCO = 1.7; // metros
const BLOCOS = [[9, -9, 3], [9, -7, 2], [7, -9, 1], [-7.7, -1, 1], [7.7, -1, 2]]; // [x, z, altura]
const CORES = { clara: 0xb4bac4, escura: 0x8f96a3, linha: 0xff8a2a, parede: 0xff8a2a, paredeEscura: 0x6a707c, foraClara: 0x565c69, foraEscura: 0x4a505c, branco: 0xffffff, preto: 0x23262e };
export const CEU_DA_SALA = {
  ceuAlto: 0x3a404c, corDaNeblina: 0x6c7482, corDaLuzAmbiente: 0xf2f4ff, corDoSol: 0xfff6ea, corDasNuvens: 0x6c7482,
  coresDoMar: { espuma: 0x6c7482, raso: 0x6c7482, meio: 0x565c69, fundo: 0x4a505c, luz: 0x6c7482 },
};
// ========================================

const MEIO_BLOCO = TAMANHO_DO_BLOCO / 2;
const PAREDE = BLOCOS_ATE_A_PAREDE * TAMANHO_DO_BLOCO + MEIO_BLOCO; // metros do meio até ela
const cores = Object.fromEntries(Object.entries(CORES).map(([nome, cor]) => [nome, new THREE.Color(cor)]));

// Que traços cada número acende, como num relógio digital
const TRACOS = { cima: [0, 1, true], meio: [0, 0.5, true], baixo: [0, 0, true], cimaEsquerda: [0, 0.5], cimaDireita: [1, 0.5], baixoEsquerda: [0, 0], baixoDireita: [1, 0] }; // [x, y (0 a 1), deitado]
const NUMEROS = {
  0: ['cima', 'baixo', 'cimaEsquerda', 'cimaDireita', 'baixoEsquerda', 'baixoDireita'],
  1: ['cimaDireita', 'baixoDireita'],
  2: ['cima', 'meio', 'baixo', 'cimaDireita', 'baixoEsquerda'],
  3: ['cima', 'meio', 'baixo', 'cimaDireita', 'baixoDireita'],
  4: ['meio', 'cimaEsquerda', 'cimaDireita', 'baixoDireita'],
  5: ['cima', 'meio', 'baixo', 'cimaEsquerda', 'baixoDireita'],
  6: ['cima', 'meio', 'baixo', 'cimaEsquerda', 'baixoEsquerda', 'baixoDireita'],
  8: ['cima', 'meio', 'baixo', 'cimaEsquerda', 'cimaDireita', 'baixoEsquerda', 'baixoDireita'],
};
// por(x0, y0, x1, y1): desenha um retângulo; (0, 0) é o meio do número
function escreverNumero(numero, por) {
  const { altura, largura, traco } = NUMERO;
  const digitos = [...String(numero)];
  digitos.forEach((digito, i) => {
    const meioX = (i - (digitos.length - 1) / 2) * (largura + traco * 2);
    for (const nome of NUMEROS[digito]) {
      const [paraX, paraY, estaDeitado] = TRACOS[nome];
      const x = meioX + (paraX - 0.5) * largura;
      const y = (paraY - 0.5) * altura;
      if (estaDeitado) por(x - traco / 2, y - traco / 2, x + largura + traco / 2, y + traco / 2);
      else por(x - traco / 2, y, x + traco / 2, y + altura / 2);
    }
  });
}

function montarChao(malha) {
  // Quadrados de 1 m, 4 de cada cor por bloco: a curvatura do mundo dobra por eles
  for (let x = -PAREDE; x < PAREDE; x++) {
    for (let z = -PAREDE; z < PAREDE; z++) {
      const ehClaro = (Math.floor((x + PAREDE) / TAMANHO_DO_BLOCO) + Math.floor((z + PAREDE) / TAMANHO_DO_BLOCO)) % 2 === 0;
      malha.chao(x, z, x + 1, z + 1, 0, ehClaro ? cores.clara : cores.escura);
    }
  }
  // O quadriculado escuro em volta, um degrau abaixo
  for (let x = -FORA_DA_SALA; x < FORA_DA_SALA; x += TAMANHO_DO_BLOCO) {
    for (let z = -FORA_DA_SALA; z < FORA_DA_SALA; z += TAMANHO_DO_BLOCO) {
      if (Math.max(Math.abs(x + MEIO_BLOCO), Math.abs(z + MEIO_BLOCO)) < PAREDE - MEIO_BLOCO) continue;
      malha.chao(x, z, x + TAMANHO_DO_BLOCO, z + TAMANHO_DO_BLOCO, NIVEL_DO_MAR, ((x + z) / TAMANHO_DO_BLOCO) % 2 === 0 ? cores.foraClara : cores.foraEscura);
    }
  }
  // As linhas, nas emendas dos blocos; as duas que passam pelo meio da sala são mais largas
  const riscar = (metros, largura) => {
    for (let passo = -PAREDE; passo < PAREDE; passo++) {
      malha.chao(metros - largura / 2, passo, metros + largura / 2, passo + 1, ALTURA_DA_LINHA, cores.linha);
      malha.chao(passo, metros - largura / 2, passo + 1, metros + largura / 2, ALTURA_DA_LINHA, cores.linha);
    }
  };
  for (let metros = -PAREDE + TAMANHO_DO_BLOCO; metros < PAREDE; metros += TAMANHO_DO_BLOCO) riscar(metros, LINHA);
  riscar(0, LINHA * 2.4);
  // Os números: de 2 em 2 metros, nos quatro sentidos, de pé para quem olha do sul
  for (let metros = TAMANHO_DO_BLOCO; metros < PAREDE; metros += TAMANHO_DO_BLOCO) {
    for (const [paraX, paraZ] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, z] = [paraX * metros + (paraZ ? 0.6 : 0), paraZ * metros + (paraX ? 0.55 : 0)];
      escreverNumero(metros, (x0, y0, x1, y1) => malha.chao(x + x0, z - y1, x + x1, z - y0, ALTURA_DA_LINHA + 0.01, cores.branco));
      malha.chao(paraX * metros - MARCA, paraZ * metros - MARCA, paraX * metros + MARCA, paraZ * metros + MARCA, ALTURA_DA_LINHA + 0.01, cores.branco);
    }
  }
}

function montarParedes(malha) {
  const fora = PAREDE + GROSSURA_DA_PAREDE;
  // [x, z do meio da parede, para onde ela olha]
  for (const [paraX, paraZ] of [[1, 0], [-1, 0], [0, 1]]) {
    for (let passo = -PAREDE + 0.5; passo < PAREDE; passo++) {
      const [x, z] = paraX ? [-paraX * PAREDE, passo] : [passo, -PAREDE];
      for (let y = 0; y < ALTURA_DA_PAREDE; y++) {
        const cor = (Math.floor(passo) + y) % 2 === 0 ? cores.parede : cores.paredeEscura;
        malha.parede(x, z, paraX, paraZ, 0.5, y, y + 1, cor);
      }
      const [foraX, foraZ] = [x - paraX * GROSSURA_DA_PAREDE, z - paraZ * GROSSURA_DA_PAREDE];
      malha.parede(foraX, foraZ, -paraX, -paraZ, 0.5, NIVEL_DO_MAR, ALTURA_DA_PAREDE, cores.paredeEscura, 0.8);
      const [meiaX, meiaZ] = paraX ? [0, 0.5] : [0.5, 0];
      malha.chao(Math.min(x, foraX) - meiaX, Math.min(z, foraZ) - meiaZ, Math.max(x, foraX) + meiaX, Math.max(z, foraZ) + meiaZ, ALTURA_DA_PAREDE, cores.branco);
    }
  }
  // As pontas do lado de cá, e o degrau do chão
  for (const lado of [-1, 1]) malha.parede(lado * (PAREDE + fora) / 2, PAREDE, 0, 1, GROSSURA_DA_PAREDE / 2, NIVEL_DO_MAR, ALTURA_DA_PAREDE, cores.paredeEscura, 0.9);
  for (let x = -PAREDE + 0.5; x < PAREDE; x++) malha.parede(x, PAREDE, 0, 1, 0.5, NIVEL_DO_MAR, 0, cores.linha, 0.85);
}

// Uma caixa em pé, com uma faixa por metro e o número da altura virado para a câmera
function montarCaixa(malha, lado, metros, ehPoste) {
  const meio = lado / 2;
  for (let y = 0; y < metros; y++) {
    const cor = ehPoste ? (y % 2 ? cores.branco : cores.linha) : (y % 2 ? cores.parede : cores.paredeEscura);
    for (const [paraX, paraZ, luz] of [[1, 0, 0.85], [-1, 0, 0.85], [0, 1, 1], [0, -1, 0.7]]) malha.parede(paraX * meio, paraZ * meio, paraX, paraZ, meio, y, y + 1, cor, luz);
    if (!ehPoste) continue;
    // A marca de cada metro sai para o lado, com o número dela
    malha.parede(meio + 0.35, meio, 0, 1, 0.35, y + 0.96, y + 1.04, cores.branco);
    escreverNumero(y + 1, (x0, y0, x1, y1) => malha.parede(meio + 1.05 + (x0 + x1) / 2, meio, 0, 1, (x1 - x0) / 2, y + 1 + y0, y + 1 + y1, cores.branco));
  }
  malha.chao(-meio, -meio, meio, meio, metros, ehPoste ? cores.linha : cores.clara);
  if (!ehPoste) escreverNumero(metros, (x0, y0, x1, y1) => malha.parede((x0 + x1) / 2, meio + 0.02, 0, 1, (x1 - x0) / 2, metros - 0.5 + y0, metros - 0.5 + y1, cores.branco));
}

// O mesmo formato de criarModeloDeBlocos (ilhaDeBlocos.js), mais vestirPara(dono): de quem é a luta
export function criarModeloDaSalaDeDebug(opcoes) {
  const grupo = new THREE.Group();
  const material = obterMaterial(0xffffff, opcoes, { degrade: true });
  const criarMalha = (dentroDe, montar) => {
    const malha = new Malha();
    montar(malha);
    const desenho = new THREE.Mesh(new THREE.BufferGeometry(), material);
    malha.escrever(desenho.geometry);
    desenho.frustumCulled = false; // a curvatura mexe nos pontos
    dentroDe.add(desenho);
    return desenho;
  };
  criarMalha(grupo, (malha) => {
    montarChao(malha);
    montarParedes(malha);
  });

  // Os blocos e o poste, como as pedras das ilhas: dá para subir, e os blocos quebram
  const malhasQueEscondem = [];
  const criarCaixa = (x, z, lado, metros, ehPoste) => {
    const modelo = new THREE.Group();
    modelo.position.set(x, 0, z);
    grupo.add(modelo);
    malhasQueEscondem.push(criarMalha(modelo, (malha) => montarCaixa(malha, lado, metros, ehPoste)));
    return {
      x, z, modelo, raio: lado * 0.56, altura: metros, raioDoTopo: ehPoste ? 0 : lado * 0.62, ehCoqueiro: false,
      golpesParaQuebrar: ehPoste ? Infinity : undefined, coresDosPedacos: [CORES.linha],
    };
  };
  const solidosLocais = [...BLOCOS.map(([x, z, metros]) => criarCaixa(x, z, LADO_DO_BLOCO, metros, false)), criarCaixa(POSTE.x, POSTE.z, POSTE.lado, POSTE.metros, true)];

  const buracos = new THREE.Group();
  for (const [x, z] of BURACOS) adicionarBuraco(buracos, BIOMA_VULCANICO.paleta, opcoes, x, z);
  const lama = criarChaoDeLama(opcoes);
  grupo.add(buracos, lama);

  const grade = criarGrade(BLOCOS_ATE_A_PAREDE, BLOCOS_ATE_A_PAREDE);
  for (const [coluna, linha] of grade.todos) grade.por(coluna, linha);
  fecharGrade(grade);

  const modelo = {
    grupo, solidosLocais, malhasQueEscondem, grade, buracosLocais: [], pocasLocais: [],
    desenharPiso() {}, // já nasce desenhada
    vestirPara(dono) {
      buracos.visible = dono === 'vulcanica';
      lama.visible = dono === 'lama';
      modelo.buracosLocais = buracos.visible ? BURACOS : [];
      modelo.pocasLocais = lama.visible ? POCAS : [];
    },
  };
  return modelo;
}
