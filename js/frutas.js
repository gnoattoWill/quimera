// Banana de depois do chefe (versão 1.0.28; desde a 1.0.32 só ela, no lugar das 3 frutas mágicas):
// flutua girando em cima de um brilho no chão, com o nome e o efeito escritos embaixo (um texto da
// página que a segue na tela). Encostar nela enche a vida toda.
import * as THREE from 'three';
import { criarBananaSolta } from './bananeira.js';
import { aplicarCurvaturaDoMundo, medirQuedaDaCurvatura } from './curvatura.js';
import { obterAlturaDoChao } from './terreno.js';

// ===== Valores para ajustar testando =====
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
// Aplica a fruta escolhida (combate: o estado do jogador)
export function aplicarFruta(id, combate) {
  if (id === 'banana') combate.vida = combate.vidaMaxima;
}

// ---------- Modelos ----------


// Banana (centro no meio dela)
function criarModeloDaBanana(opcoes) {
  const banana = criarBananaSolta(opcoes);
  banana.scale.setScalar(TAMANHO_DA_BANANA / TAMANHO_DAS_FRUTAS); // o grupo de fora aumenta de novo
  const centro = new THREE.Group();
  centro.add(banana);
  return centro;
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
    const modelo = criarModeloDaBanana(opcoes);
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
