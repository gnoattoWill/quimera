// Frutas mágicas (versão 1.0.28, etapa R1; ROGUELITE.md seção 5): depois de cada chefe aparecem 3
// frutas diferentes; encostar numa escolhe (as outras somem) e o efeito dura até o fim da partida.
// Nesta etapa são 3: Coco, Pimenta e Maracujá (as outras chegam na R2). Escolher a mesma de novo
// numa ilha seguinte soma o efeito.
// Cada fruta flutua girando em cima de um brilho no chão, com o nome e o efeito escritos em cima
// (um texto da página que segue a fruta na tela).
// Modelos segundo o MODELAGEM.md: anéis facetados e folhas, contorno preto, toon de 2 tons.
// Versão 1.0.32 (pedido do dono: "substitua as 3 frutas por uma banana que regenera vida"): depois
// do chefe aparece só UMA BANANA, que enche a vida toda. Coco, Pimenta e Maracujá saíram da lista
// (os modelos e os efeitos ficam aqui, para voltar se o dono quiser).
import * as THREE from 'three';
import { criarBananaSolta } from './bananeira.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DOS_DETALHES, CONTORNO_DO_CORPO,
} from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarComMaisLados } from './geometriaFacetada.js';
import { aplicarCurvaturaDoMundo, medirQuedaDaCurvatura } from './curvatura.js';
import { obterAlturaDoChao } from './terreno.js';
import { definirForcaDoTapa, lerForcaDoTapa } from './tapa.js';
import { definirNocauteAMais, lerNocauteAMais } from './mobs.js';

// ===== Valores para ajustar testando =====
const VIDA_A_MAIS_DO_COCO = 2; // golpes de vida máxima a mais
const CURA_DO_COCO = 2;
const FORCA_A_MAIS_DA_PIMENTA = 0.5; // o tapa vale +50%
const NOCAUTE_A_MAIS_DO_MARACUJA = 3; // segundos
const DISTANCIA_ENTRE_AS_FRUTAS = 2.4; // metros
const DISTANCIA_PARA_PEGAR = 0.95; // metros do jogador até a fruta
const ALTURA_DAS_FRUTAS = 1.0; // metros acima do chão
const TAMANHO_DAS_FRUTAS = 1.7;
const TAMANHO_DA_BANANA = 2.6; // a banana do cacho é pequena: aqui ela aparece bem maior
const TEMPO_APARECENDO = 0.5; // segundos crescendo
const TEMPO_SUMINDO = 0.35;
// Versão 1.0.29 (bug visual): o nome fica EMBAIXO da fruta, no chão (em cima ele batia no aviso
// grande e nos outros nomes) e desce junto com a curvatura do mundo, como a fruta
const ALTURA_DO_NOME = 0.1; // metros acima do chão (o texto na tela, logo abaixo do brilho)
const ALTURA_DO_BRILHO = 0.06; // metros acima do chão (antes ficava meio enterrado na grama)
// ========================================

// O que cada fruta faz (o texto aparece em cima dela)
export const FRUTAS = [
  { id: 'banana', nome: 'Banana', efeito: 'Enche toda a vida' },
];
// Fora desde a versão 1.0.32:
// { id: 'coco', nome: 'Coco', efeito: '+2 de vida máxima e cura 2' },
// { id: 'pimenta', nome: 'Pimenta', efeito: 'Tapa causa +50%' },
// { id: 'maracuja', nome: 'Maracujá', efeito: 'Nocaute dura +3 s' },

// Aplica a fruta escolhida (combate: o estado do jogador, para o Coco)
export function aplicarFruta(id, combate) {
  if (id === 'banana') {
    combate.vida = combate.vidaMaxima;
  } else if (id === 'coco') {
    combate.vidaMaxima += VIDA_A_MAIS_DO_COCO;
    combate.vida = Math.min(combate.vidaMaxima, combate.vida + CURA_DO_COCO);
  } else if (id === 'pimenta') {
    definirForcaDoTapa(lerForcaDoTapa() + FORCA_A_MAIS_DA_PIMENTA);
  } else if (id === 'maracuja') {
    definirNocauteAMais(lerNocauteAMais() + NOCAUTE_A_MAIS_DO_MARACUJA);
  }
}

// Partida nova: nenhuma fruta (a vida máxima volta sozinha: o combate é criado de novo)
export function zerarFrutasDaPartida() {
  definirForcaDoTapa(1);
  definirNocauteAMais(0);
}

// ---------- Modelos ----------

// Coco: bola marrom peluda, um pouco achatada, com os 3 "olhinhos" escuros em cima
const criarCoco = () => criarPecaPorAneis([
  { y: -0.13, pontos: anelRedondo(7, 0.06, 0.06), luz: 0.8 },
  { y: -0.09, pontos: anelRedondo(7, 0.13, 0.13), luz: 0.9 },
  { y: 0.0, pontos: anelRedondo(7, 0.16, 0.16), luz: 1.0 },
  { y: 0.09, pontos: anelRedondo(7, 0.13, 0.13), luz: 1.1 },
  { y: 0.14, pontos: anelRedondo(7, 0.05, 0.05), luz: 1.15 },
]);
const OLHOS_DO_COCO = [[0.0, 0.145, 0.03], [-0.03, 0.145, -0.02], [0.03, 0.145, -0.02]].map(([x, y, z]) => [
  [x - 0.018, y, z - 0.012], [x + 0.018, y, z - 0.012], [x, y, z + 0.02],
]);
const FIAPOS_DO_COCO = [
  [[0.1, 0.1, 0.06], [0.16, 0.12, 0.1], [0.12, 0.06, 0.1]],
  [[-0.12, 0.04, 0.08], [-0.19, 0.06, 0.1], [-0.15, 0.0, 0.12]],
  [[0.05, -0.05, -0.15], [0.08, -0.02, -0.21], [0.11, -0.08, -0.17]],
];
// Pimenta: comprida e curvada, vermelha, com o cabinho verde
const criarPimenta = () => criarTuboPorCaminho([
  [0, 0.16, 0, 0.06], [0.03, 0.04, 0.01, 0.07], [0.02, -0.08, 0.02, 0.055], [-0.04, -0.17, 0.02, 0.03], [-0.1, -0.21, 0.01, 0.008],
], { lados: 6, pontaRedonda: true });
const criarCabinho = () => criarTuboPorCaminho([[0, 0.15, 0, 0.022], [0.01, 0.22, 0, 0.018], [0.05, 0.27, 0, 0.012]], { lados: 4 });
const FOLHAS_DA_PIMENTA = [
  [[0, 0.17, 0], [0.07, 0.15, 0.04], [0.03, 0.12, 0.06]],
  [[0, 0.17, 0], [-0.07, 0.15, 0.02], [-0.04, 0.12, -0.05]],
];
// Maracujá: amarelo, um pouco comprido, com pintinhas claras e o cabinho verde
const criarMaracuja = () => criarPecaPorAneis([
  { y: -0.15, pontos: anelRedondo(7, 0.05, 0.05), luz: 0.85 },
  { y: -0.1, pontos: anelRedondo(7, 0.12, 0.12), luz: 0.95 },
  { y: 0.0, pontos: anelRedondo(7, 0.145, 0.145), luz: 1.0 },
  { y: 0.1, pontos: anelRedondo(7, 0.12, 0.12), luz: 1.1 },
  { y: 0.15, pontos: anelRedondo(7, 0.05, 0.05), luz: 1.15 },
]);
const PINTAS_DO_MARACUJA = [[0.08, 0.04, 0.12], [-0.1, -0.03, 0.1], [0.02, -0.08, 0.13], [0.12, -0.05, -0.07], [-0.06, 0.08, -0.11]].map(([x, y, z]) => {
  const tamanho = Math.hypot(x, z) || 1;
  const ladoX = -z / tamanho;
  const ladoZ = x / tamanho;
  return [[x - ladoX * 0.015, y - 0.012, z - ladoZ * 0.015], [x + ladoX * 0.015, y - 0.012, z + ladoZ * 0.015], [x, y + 0.018, z]];
});
const criarCabinhoDoMaracuja = () => criarTuboPorCaminho([[0, 0.14, 0, 0.02], [0.02, 0.21, 0, 0.016], [0.07, 0.25, 0.01, 0.01]], { lados: 4 });

// Monta o modelo de uma fruta (centro no meio dela)
function criarModeloDaFruta(id, opcoes) {
  if (id === 'banana') {
    const banana = criarBananaSolta(opcoes);
    banana.scale.setScalar(TAMANHO_DA_BANANA / TAMANHO_DAS_FRUTAS); // o grupo de fora aumenta de novo
    const centro = new THREE.Group();
    centro.add(banana);
    return centro;
  }
  return montarComMaisLados(() => {
    const grupo = new THREE.Group();
    const verde = obterMaterial(0x4aa83a, opcoes);
    if (id === 'coco') {
      adicionarPecaComContorno(grupo, 'fruta-coco', criarCoco, obterMaterial(0x7a4a24, opcoes), opcoes, CONTORNO_DO_CORPO);
      OLHOS_DO_COCO.forEach((pontos, i) => adicionarFolhaComContorno(grupo, 'fruta-olhoDoCoco-' + i, pontos, obterMaterial(0x2a160a, opcoes), opcoes, 1.0, [0, -0.004, 0]));
      FIAPOS_DO_COCO.forEach((pontos, i) => adicionarFolhaComContorno(grupo, 'fruta-fiapoDoCoco-' + i, pontos, obterMaterial(0xb88a50, opcoes), opcoes, 1.1));
    } else if (id === 'pimenta') {
      adicionarPecaComContorno(grupo, 'fruta-pimenta', criarPimenta, obterMaterial(0xe8241a, opcoes), opcoes, CONTORNO_DO_CORPO);
      adicionarPecaComContorno(grupo, 'fruta-cabinhoDaPimenta', criarCabinho, verde, opcoes, CONTORNO_DOS_DETALHES);
      FOLHAS_DA_PIMENTA.forEach((pontos, i) => adicionarFolhaComContorno(grupo, 'fruta-folhaDaPimenta-' + i, pontos, verde, opcoes, 1.15, [0, -0.004, 0]));
    } else {
      adicionarPecaComContorno(grupo, 'fruta-maracuja', criarMaracuja, obterMaterial(0xf4c428, opcoes), opcoes, CONTORNO_DO_CORPO);
      PINTAS_DO_MARACUJA.forEach((pontos, i) => adicionarFolhaComContorno(grupo, 'fruta-pintaDoMaracuja-' + i, pontos, obterMaterial(0xfff1b0, opcoes), opcoes, 1.0, [0, 0, 0]));
      adicionarPecaComContorno(grupo, 'fruta-cabinhoDoMaracuja', criarCabinhoDoMaracuja, verde, opcoes, CONTORNO_DOS_DETALHES);
    }
    return grupo;
  });
}

// Brilho no chão embaixo de cada fruta (um disco claro somado à cor de trás)
function criarGeometriaDoBrilho() {
  const LADOS = 16;
  const posicoes = [];
  for (let i = 0; i < LADOS; i++) {
    const anguloA = (i / LADOS) * Math.PI * 2;
    const anguloB = ((i + 1) / LADOS) * Math.PI * 2;
    posicoes.push(0, 0, 0, Math.sin(anguloB) * 0.6, 0, Math.cos(anguloB) * 0.6, Math.sin(anguloA) * 0.6, 0, Math.cos(anguloA) * 0.6);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  return geometria;
}

// ---------- As 3 frutas na ilha ----------
// criarFrutas(cena, opcoes) => { mostrar(x, z, direcaoX, direcaoZ), atualizar(segundos, posicaoDoJogador,
// camera) => id escolhido (ou null), esconder(), estaoNaIlha() }
export function criarFrutas(cena, opcoes) {
  const geometriaDoBrilho = criarGeometriaDoBrilho();
  const materialDoBrilho = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: 0xfff2a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  const camadaDosNomes = document.getElementById('nomesDasFrutas');
  const pontoNaTela = new THREE.Vector3();
  const frutas = FRUTAS.map((dados) => {
    const grupo = new THREE.Group();
    const modelo = criarModeloDaFruta(dados.id, opcoes);
    modelo.scale.setScalar(TAMANHO_DAS_FRUTAS);
    modelo.position.y = ALTURA_DAS_FRUTAS;
    grupo.add(modelo);
    const brilho = new THREE.Mesh(geometriaDoBrilho, materialDoBrilho);
    brilho.position.y = ALTURA_DO_BRILHO;
    grupo.add(brilho);
    grupo.visible = false;
    cena.add(grupo);
    const nome = document.createElement('div');
    nome.className = 'nomeDaFruta';
    nome.innerHTML = '<strong>' + dados.nome + '</strong><small>' + dados.efeito + '</small>';
    nome.hidden = true;
    camadaDosNomes.appendChild(nome);
    return { ...dados, grupo, modelo, nome, tempo: 0, sumindo: false, escolhida: false };
  });
  let estaoNaIlha = false;

  // As 3 aparecem numa fileira com o meio em (x, z), atravessada à direção dada
  function mostrar(x, z, direcaoX, direcaoZ) {
    const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
    const ladoX = -direcaoZ / tamanho;
    const ladoZ = direcaoX / tamanho;
    frutas.forEach((fruta, indice) => {
      const deslocamento = (indice - (frutas.length - 1) / 2) * DISTANCIA_ENTRE_AS_FRUTAS; // uma só: no meio
      const frutaX = x + ladoX * deslocamento;
      const frutaZ = z + ladoZ * deslocamento;
      fruta.grupo.position.set(frutaX, obterAlturaDoChao(frutaX, frutaZ, 0), frutaZ);
      fruta.grupo.visible = true;
      fruta.grupo.scale.setScalar(0.001);
      fruta.tempo = indice * -0.12; // uma depois da outra
      fruta.sumindo = false;
      fruta.escolhida = false;
      fruta.nome.hidden = false;
    });
    estaoNaIlha = true;
  }

  function esconder() {
    for (const fruta of frutas) {
      fruta.grupo.visible = false;
      fruta.nome.hidden = true;
    }
    estaoNaIlha = false;
  }

  // A cada quadro: giram e flutuam; encostar numa escolhe (devolve o id) e as outras somem
  function atualizar(segundos, posicaoDoJogador, camera) {
    let escolhida = null;
    let algumaVisivel = false;
    for (const fruta of frutas) {
      if (!fruta.grupo.visible) continue;
      algumaVisivel = true;
      fruta.tempo += segundos;
      const aparecendo = THREE.MathUtils.clamp(fruta.tempo / TEMPO_APARECENDO, 0, 1);
      let tamanho = aparecendo * aparecendo * (3 - 2 * aparecendo);
      if (fruta.sumindo) {
        fruta.tempoSumindo += segundos;
        const fracao = fruta.tempoSumindo / TEMPO_SUMINDO;
        // A escolhida sobe e cresce; as outras encolhem
        tamanho = fruta.escolhida ? 1 + fracao * 0.6 : 1 - fracao;
        fruta.modelo.position.y = ALTURA_DAS_FRUTAS + (fruta.escolhida ? fracao * 1.2 : 0);
        if (fracao >= 1) {
          fruta.grupo.visible = false;
          fruta.nome.hidden = true;
          continue;
        }
      } else {
        fruta.modelo.position.y = ALTURA_DAS_FRUTAS + Math.sin(fruta.tempo * 2.5) * 0.12;
      }
      fruta.grupo.scale.setScalar(Math.max(0.001, tamanho));
      fruta.modelo.rotation.y = fruta.tempo * 1.6;
      // Encostou: escolhe esta
      const posicao = fruta.grupo.position;
      if (estaoNaIlha && !fruta.sumindo && aparecendo >= 1
        && Math.hypot(posicaoDoJogador.x - posicao.x, posicaoDoJogador.z - posicao.z) < DISTANCIA_PARA_PEGAR) {
        escolhida = fruta.id;
      }
      // O nome segue a fruta na tela
      pontoNaTela.set(posicao.x, posicao.y + ALTURA_DO_NOME - medirQuedaDaCurvatura(posicao.x, posicao.z), posicao.z).project(camera);
      const naFrente = pontoNaTela.z < 1;
      fruta.nome.hidden = !naFrente || fruta.sumindo;
      if (naFrente) {
        fruta.nome.style.transform = 'translate(-50%, 0) translate(' + ((pontoNaTela.x + 1) / 2) * window.innerWidth + 'px, ' + ((1 - pontoNaTela.y) / 2) * window.innerHeight + 'px)';
      }
    }
    if (escolhida) {
      estaoNaIlha = false;
      for (const fruta of frutas) {
        fruta.nome.hidden = true; // os nomes somem na hora (versão 1.0.30)
        fruta.sumindo = true;
        fruta.tempoSumindo = 0;
        fruta.escolhida = fruta.id === escolhida;
      }
    }
    if (!algumaVisivel) estaoNaIlha = false;
    return escolhida;
  }

  return { mostrar, esconder, atualizar, estaoNaIlha: () => estaoNaIlha, frutas };
}
