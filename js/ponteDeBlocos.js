// As pontes entre as ilhas (versão 1.1.12, pedido do dono: "as pontes fazem parte desse formato"). Uma ponte não é um
// objeto à parte: são blocos da mesma grade das ilhas, com o mesmo desenho de chão, beira e praia (pisoDeBlocos.js).
// O desenho de cada uma está em mapasDoMundo.js. Quem as põe, sobe e afunda é mapaDaArena.js.
import * as THREE from 'three';
import { criarGrade, fecharGrade, lerMapa, TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { criarMapaDaCosta, medirCosta } from './mapaDaCosta.js';
import { obterMaterial } from './personagem.js';
import { escreverPiso } from './pisoDeBlocos.js';
import { criarSorteio } from './texturasDoRelevo.js';

const SEMENTE_DOS_ENFEITES = 5;
const costasGuardadas = new WeakMap(); // uma para cada desenho de ponte

// Devolve { grupo, grade, meio, mapaDaCosta, escolher(mapa, temIlha), desenhar(...) }. O grupo fica no meio da ilha de
// onde a ponte sai
export function criarPonte(opcoes) {
  const grupo = new THREE.Group();
  const malha = new THREE.Mesh(new THREE.BufferGeometry(), obterMaterial(0xffffff, opcoes, { degrade: true }));
  malha.frustumCulled = false; // a curvatura mexe nos pontos
  grupo.add(malha);
  const ponte = {
    grupo,
    grade: null,
    meio: null,
    mapaDaCosta: null,
    // mapa: um dos desenhos de ponte. temIlha(coluna, linha): ali já há o chão de uma ilha, e a ponte não põe outro
    escolher(mapa, temIlha) {
      const desenho = lerMapa(mapa);
      ponte.meio = desenho.meio;
      if (!costasGuardadas.has(mapa)) costasGuardadas.set(mapa, medirCosta(desenho.grade, criarMapaDaCosta(), desenho.meio));
      ponte.mapaDaCosta = costasGuardadas.get(mapa);
      const { blocos } = desenho.grade;
      const grade = criarGrade(...[0, 1].map((i) => Math.max(...blocos.map((bloco) => Math.abs(bloco[i]))) + 1));
      for (const [coluna, linha] of blocos) if (!temIlha(coluna, linha)) grade.por(coluna, linha);
      // Um bloco que só toca a ilha pela quina: outro os liga
      for (const [coluna, linha] of grade.listar()) {
        for (const [ladoX, ladoZ] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const temAlgo = (daColuna, daLinha) => grade.tem(daColuna, daLinha) || temIlha(daColuna, daLinha);
          if (temIlha(coluna + ladoX, linha + ladoZ) && !temAlgo(coluna + ladoX, linha) && !temAlgo(coluna, linha + ladoZ)) grade.por(coluna + ladoX, linha);
        }
      }
      ponte.grade = fecharGrade(grade);
    },
    // paleta e tipo: os da ilha de onde ela sai. x, z: o meio dessa ilha. temVizinho(coluna, linha): há chão, de quem for
    // navios: [{ x, z, raio }], a partir dali. O convés cobre a ponta da ponte: o bloco que fica todo embaixo não é
    // desenhado (apareceria nas frestas), e nenhum enfeite fura as tábuas
    desenhar(paleta, tipo, x, z, temVizinho, navios = []) {
      const estaLivre = (doX, doZ) => navios.every((navio) => Math.hypot(doX - navio.x, doZ - navio.z) > navio.raio + 0.3);
      const estaEmbaixo = ([coluna, linha]) => navios.some((navio) => [-1, 1].every((ladoX) => [-1, 1].every((ladoZ) => (
        Math.hypot(coluna * TAMANHO_DO_BLOCO + ladoX - navio.x, linha * TAMANHO_DO_BLOCO + ladoZ - navio.z) < navio.raio))));
      const grade = { ...ponte.grade, blocos: ponte.grade.blocos.filter((bloco) => !estaEmbaixo(bloco)) };
      escreverPiso(malha.geometry, { grade, temTapete: () => false, temVizinho, x, z }, paleta, tipo, criarSorteio(SEMENTE_DOS_ENFEITES), estaLivre);
    },
  };
  return ponte;
}
