// As pontes entre as ilhas (versão 1.1.12, pedido do dono: "as pontes fazem parte desse formato"). Uma ponte não é um
// objeto à parte: são blocos da mesma grade das ilhas, com o mesmo desenho de chão, beira e praia (pisoDeBlocos.js).
// O desenho de cada uma está em mapasDoMundo.js. Quem as põe, sobe e afunda é mapaDaArena.js.
import * as THREE from 'three';
import { criarGrade, fecharGrade, lerMapa } from './gradeDeBlocos.js';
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
  malha.frustumCulled = false; // o chão é redesenhado a cada ilha: a caixa guardada não vale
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
    desenhar(paleta, tipo, x, z, temVizinho) {
      escreverPiso(malha.geometry, { grade: ponte.grade, temTapete: () => false, temVizinho, x, z }, paleta, tipo, criarSorteio(SEMENTE_DOS_ENFEITES), () => true);
    },
  };
  return ponte;
}
