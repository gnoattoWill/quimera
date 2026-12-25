// O poste com duas setas de madeira: o nome da ilha de cada lado (versão 1.0.49, pedido do dono:
// "faça duas ilhas emergirem e o jogador escolhe qual delas seguir"). O arquipélago (mapaDaArena.js)
// o põe entre as duas passagens. Versão 1.1.5 (pedido do dono): mostra o PRÊMIO de cada lado (premios.js), com o
// desenho dele; o nome da ilha só aparece quando muda o tema. As letras são desenhadas numa textura pequena por seta, a mesma a
// partida toda.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { desenharIcone } from './iconesDosPremios.js';
import { escreverPremio } from './premios.js';

const COR_DA_MADEIRA = 0xb9783f;
const COR_DO_POSTE = 0x8a5630;
const COR_DAS_LETRAS = '#4a2612';
const COR_DA_TABUA = '#e8b877';
const COMPRIMENTO = 2.5; // metros, sem a ponta da seta
const PONTA = 0.5;
const MEIA_ALTURA = 0.5;
const ALTURAS = [2.6, 1.46]; // da seta da esquerda e da direita
const TAMANHO = 1.3; // a placa inteira (versão 1.1.5: maior, para ler o prêmio de longe)
const DO_POSTE_PARA_O_LADO = 0.45; // metros: cada seta puxa para o lado dela
const LARGURA_DA_TEXTURA = 384; // pixels
const ALTURA_DA_TEXTURA = 140;

const criarPoste = () => criarPecaPorAneis([
  { y: -0.1, pontos: anelRedondo(6, 0.15, 0.15) },
  { y: ALTURAS[0] + MEIA_ALTURA + 0.25, pontos: anelRedondo(6, 0.11, 0.11) },
]);
// Seta para o lado (-1 esquerda, 1 direita): a tábua deitada, em pé no eixo z
const criarSeta = (lado) => () => {
  const perfil = [[-COMPRIMENTO / 2, -MEIA_ALTURA], [COMPRIMENTO / 2, -MEIA_ALTURA], [COMPRIMENTO / 2 + PONTA, 0], [COMPRIMENTO / 2, MEIA_ALTURA], [-COMPRIMENTO / 2, MEIA_ALTURA]]
    .map(([x, y]) => [x * lado, y]);
  if (lado > 0) perfil.reverse();
  // Os anéis são feitos em pé e deitados: a espessura vira o z
  return criarPecaPorAneis([-0.06, 0.06].map((y) => ({ y, pontos: perfil }))).rotateX(Math.PI / 2);
};

// Uma linha no meio da tábua, com o desenho antes (se houver); letras menores se não couber
function escreverLinha(desenho, texto, tamanho, y, icone = null) {
  const larguraDoIcone = icone ? tamanho * 1.35 : 0;
  const cabe = LARGURA_DA_TEXTURA - 20 - larguraDoIcone;
  desenho.font = '900 ' + tamanho + 'px sans-serif';
  const largura = Math.min(cabe, desenho.measureText(texto).width);
  const comeco = (LARGURA_DA_TEXTURA - larguraDoIcone - largura) / 2;
  if (icone) desenharIcone(desenho, icone, comeco + tamanho * 0.6, y, tamanho * 1.2);
  desenho.textAlign = 'left';
  desenho.fillStyle = COR_DAS_LETRAS;
  desenho.fillText(texto, comeco + larguraDoIcone, y + 3, cabe);
}

// Devolve { grupo, escrever([lado esquerdo, lado direito]) }, cada lado
// { nome (null: sem ele), premio (null: a loja do vendedor), ehDoChefe }. A frente é o +z (de onde a câmera olha).
export function criarPlacaDaEscolha(opcoes) {
  const grupo = new THREE.Group();
  grupo.scale.setScalar(TAMANHO);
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
    escrever(lados) {
      letreiros.forEach(({ desenho, textura }, i) => {
        const { nome, premio, ehDoChefe } = lados[i];
        desenho.fillStyle = COR_DA_TABUA;
        desenho.fillRect(0, 0, LARGURA_DA_TEXTURA, ALTURA_DA_TEXTURA);
        desenho.textBaseline = 'middle';
        if (nome) escreverLinha(desenho, nome, 56, 34);
        const texto = (premio ? escreverPremio(premio, ehDoChefe) : 'Loja').toUpperCase();
        escreverLinha(desenho, texto, nome ? 50 : 64, nome ? 100 : ALTURA_DA_TEXTURA / 2, premio ?? 'moedas');
        textura.needsUpdate = true;
      });
    },
  };
}
