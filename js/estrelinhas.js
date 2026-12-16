// Estrelinhas do atordoamento (versão 0.20.59, decisão do dono): 3 estrelas amarelas girando em
// roda em cima da cabeça de quem está atordoado (mob, chefe ou jogador).
// Uma geometria e um material para todas; cada um ganha só o grupo dele (criado uma vez, fora do loop).
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

const QUANTIDADE_DE_ESTRELAS = 3;
const RAIO_DA_RODA = 0.4; // metros
const TAMANHO_DA_ESTRELA = 0.2; // metros (raio das pontas)
const VOLTAS_POR_SEGUNDO = 0.8;

let geometriaDaEstrela = null;
let materialDaEstrela = null;

// Estrela de 5 pontas, deitada de pé (plano XY), dos dois lados
function criarGeometriaDaEstrela() {
  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const raio = i % 2 === 0 ? TAMANHO_DA_ESTRELA : TAMANHO_DA_ESTRELA * 0.45;
    const angulo = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angulo) * raio;
    const y = Math.sin(angulo) * raio;
    if (i === 0) forma.moveTo(x, y);
    else forma.lineTo(x, y);
  }
  forma.closePath();
  return new THREE.ShapeGeometry(forma);
}

// alturaNoModelo: onde fica o meio da roda, na medida do modelo (sem a escala dele).
// escalaDoModelo: a escala do modelo pai, para as estrelas terem sempre o mesmo tamanho.
// tamanho: 1 = mob e jogador; maior nos chefes.
export function criarEstrelinhas(modelo, alturaNoModelo, escalaDoModelo = 1, tamanho = 1) {
  geometriaDaEstrela ??= criarGeometriaDaEstrela();
  materialDaEstrela ??= aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide }));
  const grupo = new THREE.Group();
  grupo.position.y = alturaNoModelo;
  grupo.scale.setScalar(tamanho / escalaDoModelo);
  grupo.visible = false;
  const estrelas = [];
  for (let i = 0; i < QUANTIDADE_DE_ESTRELAS; i++) {
    const estrela = new THREE.Mesh(geometriaDaEstrela, materialDaEstrela);
    const angulo = (i / QUANTIDADE_DE_ESTRELAS) * Math.PI * 2;
    estrela.position.set(Math.sin(angulo) * RAIO_DA_RODA, 0, Math.cos(angulo) * RAIO_DA_RODA);
    grupo.add(estrela);
    estrelas.push(estrela);
  }
  modelo.add(grupo);
  let giro = 0;
  return {
    grupo,
    // A cada quadro: mostra (girando) ou esconde
    atualizar(segundos, estaAtordoado) {
      grupo.visible = estaAtordoado;
      if (!estaAtordoado) return;
      giro += segundos * VOLTAS_POR_SEGUNDO * Math.PI * 2;
      grupo.rotation.y = giro;
      // Cada estrela gira no próprio eixo e sobe e desce um pouco (roda torta)
      estrelas.forEach((estrela, indice) => {
        estrela.rotation.y = giro * 1.7 + indice;
        estrela.position.y = Math.sin(giro + (indice / QUANTIDADE_DE_ESTRELAS) * Math.PI * 2) * 0.05;
      });
    },
  };
}
