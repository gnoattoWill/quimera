// Estrelinhas dos golpes (versão 1.0.6, decisão do dono; no lugar da vida e da barra de vida).
// Cada golpe que alguém leva (mob, chefe ou jogador) acende uma estrela amarela girando em roda
// em cima da cabeça dele. Com a roda cheia (3 nos mobs e no jogador, 9 nos chefes) ele é
// derrotado. Sem apanhar, uma estrela some a cada TEMPO_PARA_UMA_ESTRELA_SUMIR segundos.
// - "vida" de quem apanha passou a ser os golpes que ainda faltam: vidaMaxima - vida = estrelas.
// - criarEstrelinhas: só o desenho (e os sons de aparecer e sumir).
// - levarUmGolpe / deixarEstrelasSumirem: a conta, igual para todos.
// Uma geometria e um material para todas; cada um ganha só o grupo dele (criado uma vez, fora do loop).
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { tocarEstrelaAparecendo, tocarEstrelaSumindo } from './sons.js';

export const GOLPES_PARA_DERROTAR_MOB = 3;
export const GOLPES_PARA_DERROTAR_CHEFE = 9;
// Versão 1.0.22 (pedido do dono): o jogador tem uma barra de vida de 5 golpes (na tela); as
// estrelinhas dele só aparecem quando está tonto. Os mobs têm barrinha e estrelas no nocaute.
// Versão 1.0.27 (pedido do dono: "faça jogador ter o dobro da vida"): 10 golpes.
export const GOLPES_PARA_DERROTAR_JOGADOR = 10;
export const TEMPO_PARA_UMA_ESTRELA_SUMIR = 2; // segundos sem apanhar

const RAIO_DA_RODA = 0.4; // metros (roda de 3); rodas maiores abrem um pouco
const TAMANHO_DA_ESTRELA = 0.2; // metros (raio das pontas)
const VOLTAS_POR_SEGUNDO = 0.8;
const VELOCIDADE_DE_CRESCER = 9; // quanto a escala da estrela anda por segundo (aparecer e sumir)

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

// Um golpe acertou "alvo" (precisa de vida e tempoSemApanhar): acende uma estrela.
// golpes: quanto o golpe vale (1; o tapa com a Pimenta vale 1,5, versão 1.0.28).
// Devolve true se foi o golpe que derrota.
export function levarUmGolpe(alvo, golpes = 1) {
  alvo.vida = Math.max(0, alvo.vida - golpes);
  alvo.tempoSemApanhar = 0;
  return alvo.vida <= 0;
}

// A cada quadro: sem apanhar, uma estrela some a cada TEMPO_PARA_UMA_ESTRELA_SUMIR segundos
export function deixarEstrelasSumirem(alvo, vidaMaxima, segundos) {
  if (alvo.vida <= 0 || alvo.vida >= vidaMaxima) {
    alvo.tempoSemApanhar = 0;
    return;
  }
  alvo.tempoSemApanhar += segundos;
  if (alvo.tempoSemApanhar >= TEMPO_PARA_UMA_ESTRELA_SUMIR) {
    alvo.tempoSemApanhar = 0;
    alvo.vida += 1;
  }
}

// alturaNoModelo: onde fica o meio da roda, na medida do modelo (sem a escala dele).
// escalaDoModelo: a escala do modelo pai, para as estrelas terem sempre o mesmo tamanho.
// tamanho: 1 = mob e jogador; maior nos chefes. maximo: quantas estrelas cabem na roda.
export function criarEstrelinhas(modelo, alturaNoModelo, escalaDoModelo = 1, tamanho = 1, maximo = 3) {
  geometriaDaEstrela ??= criarGeometriaDaEstrela();
  materialDaEstrela ??= aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide }));
  const grupo = new THREE.Group();
  grupo.position.y = alturaNoModelo;
  grupo.scale.setScalar(tamanho / escalaDoModelo);
  grupo.visible = false;
  const raioDaRoda = RAIO_DA_RODA * Math.max(1, maximo / 5);
  const estrelas = [];
  const escalas = []; // 0 = apagada, 1 = acesa (anda aos poucos: a estrela cresce e encolhe)
  for (let i = 0; i < maximo; i++) {
    const estrela = new THREE.Mesh(geometriaDaEstrela, materialDaEstrela);
    const angulo = (i / maximo) * Math.PI * 2;
    estrela.position.set(Math.sin(angulo) * raioDaRoda, 0, Math.cos(angulo) * raioDaRoda);
    estrela.visible = false;
    grupo.add(estrela);
    estrelas.push(estrela);
    escalas.push(0);
  }
  modelo.add(grupo);
  let giro = 0;
  let quantidadeAnterior = 0;
  return {
    grupo,
    // Apaga tudo na hora, sem som (quem volta para casa ou reaparece)
    zerar() {
      quantidadeAnterior = 0;
      escalas.fill(0);
      for (const estrela of estrelas) estrela.visible = false;
      grupo.visible = false;
    },
    // A cada quadro: quantidade de estrelas acesas (0 apaga). podeTocar: false fica mudo.
    atualizar(segundos, quantidade, podeTocar = true) {
      const quantidadeAcesa = Math.max(0, Math.min(maximo, quantidade));
      if (quantidadeAcesa !== quantidadeAnterior && podeTocar) {
        // Cada estrela nova toca uma nota mais alta que a anterior; a que some toca para baixo
        if (quantidadeAcesa > quantidadeAnterior) tocarEstrelaAparecendo(quantidadeAcesa);
        else tocarEstrelaSumindo(quantidadeAcesa);
      }
      quantidadeAnterior = quantidadeAcesa;
      let algumaAparece = false;
      for (let i = 0; i < maximo; i++) {
        const alvoDaEscala = i < quantidadeAcesa ? 1 : 0;
        const passo = segundos * VELOCIDADE_DE_CRESCER;
        escalas[i] = alvoDaEscala > escalas[i] ? Math.min(1, escalas[i] + passo) : Math.max(0, escalas[i] - passo);
        estrelas[i].visible = escalas[i] > 0.01;
        if (estrelas[i].visible) algumaAparece = true;
      }
      grupo.visible = algumaAparece;
      if (!algumaAparece) return;
      giro += segundos * VOLTAS_POR_SEGUNDO * Math.PI * 2;
      grupo.rotation.y = giro;
      // Cada estrela gira no próprio eixo, sobe e desce um pouco (roda torta) e pula ao aparecer
      estrelas.forEach((estrela, indice) => {
        const pulo = escalas[indice] < 1 ? Math.sin(escalas[indice] * Math.PI) * 0.4 : 0;
        estrela.scale.setScalar(escalas[indice] + pulo);
        estrela.rotation.y = giro * 1.7 + indice;
        estrela.position.y = Math.sin(giro + (indice / maximo) * Math.PI * 2) * 0.05;
      });
    },
  };
}
