// O poste com duas setas de madeira: o nome da ilha de cada lado (versão 1.0.49, pedido do dono:
// "faça duas ilhas emergirem e o jogador escolhe qual delas seguir"). O arquipélago (mapaDaArena.js)
// o põe entre as duas passagens. As letras são desenhadas numa textura pequena por seta, a mesma a
// partida toda.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

const COR_DA_MADEIRA = 0xb9783f;
const COR_DO_POSTE = 0x8a5630;
const COR_DAS_LETRAS = '#4a2612';
const COR_DA_TABUA = '#e8b877';
const COMPRIMENTO = 2.5; // metros, sem a ponta da seta
const PONTA = 0.5;
const MEIA_ALTURA = 0.38;
const ALTURAS = [2.35, 1.45]; // da seta da esquerda e da direita
const DO_POSTE_PARA_O_LADO = 0.45; // metros: cada seta puxa para o lado dela
const LARGURA_DA_TEXTURA = 256; // pixels
const ALTURA_DA_TEXTURA = 68;

const criarPoste = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(6, 0.15, 0.15, true, false) },
  { y: ALTURAS[0] + MEIA_ALTURA + 0.25, pontos: anelRedondo(6, 0.11, 0.11, true, false) },
]);
// Seta para o lado (-1 esquerda, 1 direita): a tábua deitada, em pé no eixo z
const criarSeta = (lado) => () => {
  const perfil = [[-COMPRIMENTO / 2, -MEIA_ALTURA], [COMPRIMENTO / 2, -MEIA_ALTURA], [COMPRIMENTO / 2 + PONTA, 0], [COMPRIMENTO / 2, MEIA_ALTURA], [-COMPRIMENTO / 2, MEIA_ALTURA]]
    .map(([x, y]) => [x * lado, y]);
  if (lado > 0) perfil.reverse();
  // Os anéis são feitos em pé e deitados: a espessura vira o z
  return criarPecaPorAneis([-0.06, 0.06].map((y) => ({ y, pontos: perfil }))).rotateX(Math.PI / 2);
};

// Devolve { grupo, escrever(nomeDaEsquerda, nomeDaDireita) }. A frente é o +z (de onde a câmera olha).
export function criarPlacaDaEscolha(opcoes) {
  const grupo = new THREE.Group();
  adicionarPecaComContorno(grupo, 'posteDaEscolha', criarPoste, obterMaterial(COR_DO_POSTE, opcoes), opcoes, CONTORNO_DO_CORPO, 0, 0, -0.16);
  const letreiros = [-1, 1].map((lado, i) => {
    const seta = new THREE.Group();
    seta.position.set(lado * DO_POSTE_PARA_O_LADO, ALTURAS[i], 0);
    seta.rotation.z = lado * -0.05; // torta, pregada à mão
    adicionarPecaComContorno(seta, 'setaDaEscolha' + lado, criarSeta(lado), obterMaterial(COR_DA_MADEIRA, opcoes), opcoes, CONTORNO_DO_CORPO);
    const tela = document.createElement('canvas');
    tela.width = LARGURA_DA_TEXTURA;
    tela.height = ALTURA_DA_TEXTURA;
    const textura = new THREE.CanvasTexture(tela);
    textura.colorSpace = THREE.SRGBColorSpace;
    const papel = new THREE.Mesh(
      new THREE.PlaneGeometry(COMPRIMENTO - 0.14, MEIA_ALTURA * 2 - 0.14),
      aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ map: textura })),
    );
    papel.position.z = 0.08;
    seta.add(papel);
    grupo.add(seta);
    return { desenho: tela.getContext('2d'), textura };
  });
  grupo.visible = false;

  return {
    grupo,
    escrever(...nomes) {
      letreiros.forEach(({ desenho, textura }, i) => {
        desenho.fillStyle = COR_DA_TABUA;
        desenho.fillRect(0, 0, LARGURA_DA_TEXTURA, ALTURA_DA_TEXTURA);
        desenho.fillStyle = COR_DAS_LETRAS;
        desenho.font = '900 48px sans-serif';
        desenho.textAlign = 'center';
        desenho.textBaseline = 'middle';
        desenho.fillText(nomes[i], LARGURA_DA_TEXTURA / 2, ALTURA_DA_TEXTURA / 2 + 3, LARGURA_DA_TEXTURA - 12);
        textura.needsUpdate = true;
      });
    },
  };
}
