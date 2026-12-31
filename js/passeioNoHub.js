// O passeio no hub (versão 1.0.53, pedido do dono: "desliza pra um lado e pro outro para passar por diferentes partes do
// mapa"). Sem joystick: deslizar (ou tocar no botão da ilha) troca de ilha, e o macaquinho corre até lá; tocar na tela joga
// nela. Desde a versão 1.3.1 (pedido do dono) só há as ilhas dos biomas.
// A tela de missão decide o que acontece e desenha tudo; aqui ficam a ilha de agora, para onde ele anda, os botões e a dica.
import * as THREE from 'three';
import { GIRO_DA_CAMERA } from './camera.js';
import { moverJogador } from './jogador.js';
import { acharDirecaoDoCaminho } from './terreno.js';
import { PARTES_DO_HUB, Z_DA_TRILHA } from './partesDoHub.js';

// ===== Valores para ajustar testando =====
const METROS_POR_LARGURA_DA_TELA = 8; // quanto o mapa anda quando o dedo atravessa a tela
const METROS_PARA_TROCAR = 1.7; // arrastou mais que isto: troca de ilha
const VELOCIDADE_ENTRE_ILHAS = 1.9; // vezes a velocidade normal
const RAPIDEZ_DE_VIRAR = 9; // parado, ele se vira para a tela (versão 1.1.35, pedido do dono)
const DISTANCIA_DE_CHEGADA = 0.15; // metros
const LUGAR_DA_DICA = { altura: 1.5, paraOFundo: 5 }; // metros: acima dele na tela, no fundo da ilha
const ESPERA_AO_APARECER = 0.5; // segundos: o segundo toque de quem tocou duas vezes na tela de início não vale
const MARGEM_DA_DICA = 8; // px da beira da tela
// =========================================

// contarLiberadas(): quantas ilhas já se pode visitar; nas outras só a câmera chega (versão 1.1.29).
// aoTrocarDeIlha(): som; aoMostrar(estaVisivel): o Catálogo da barra do menu aparece junto; aoTocar(id): tocou para jogar
export function criarPasseioNoHub({ jogador, camera, contarLiberadas, aoTrocarDeIlha, aoMostrar, aoTocar }) {
  const barra = document.getElementById('botoesDasIlhas');
  const dica = document.getElementById('dicaDaIlha');
  const comando = { direcaoX: 0, direcaoY: 0, estaAtivo: false }; // o "joystick" que anda sozinho
  const caminho = { x: 0, z: 0 };
  const pontoNaTela = new THREE.Vector3();
  let indice = 0;
  let desvio = 0; // metros que o dedo puxou a câmera
  let trocouNoArrasto = false;
  let destino = null; // { x, z, velocidade }
  let estaMostrando = false;
  let tempoMostrando = 0;

  const botoes = PARTES_DO_HUB.map((parte, i) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = parte.nome;
    botao.addEventListener('click', () => {
      // O toque de "Toque para começar" termina em cima destes botões, que acabaram de aparecer: não vale (versão 1.0.82)
      if (tempoMostrando >= ESPERA_AO_APARECER) trocarDeIlha(i);
    });
    barra.appendChild(botao);
    return botao;
  });

  // Até onde dá para andar: nas bloqueadas não há ponte
  const lerLugar = () => ({ x: PARTES_DO_HUB[Math.min(indice, contarLiberadas() - 1)].x, z: Z_DA_TRILHA, velocidade: VELOCIDADE_ENTRE_ILHAS });
  function trocarDeIlha(nova) {
    desvio = 0;
    const limitada = Math.min(PARTES_DO_HUB.length - 1, Math.max(0, nova));
    if (limitada === indice) return false;
    indice = limitada;
    destino = lerLugar();
    aoTrocarDeIlha();
    arrumar();
    return true;
  }
  // Os botões e a dica da ilha de agora
  function arrumar() {
    const liberadas = contarLiberadas();
    botoes.forEach((botao, i) => {
      botao.classList.toggle('escolhida', i === indice);
      botao.classList.toggle('bloqueada', i >= liberadas);
    });
    dica.textContent = indice < liberadas ? 'Toque para jogar' : 'Complete a ilha anterior';
  }

  return {
    lerParte: () => PARTES_DO_HUB[indice],
    lerCentroDaCamera: () => PARTES_DO_HUB[indice].x + desvio,
    // Partida nova: volta para a primeira, a Tropical
    reiniciar() {
      indice = 0;
      desvio = 0;
      destino = null;
    },
    mostrar(estaVisivel) {
      estaMostrando = estaVisivel;
      tempoMostrando = 0;
      barra.hidden = dica.hidden = !estaVisivel;
      aoMostrar(estaVisivel);
      arrumar();
    },
    parar() {
      destino = null;
    },
    // Corre até a ilha (id): a que acabou de ser liberada
    irPara: (id) => trocarDeIlha(PARTES_DO_HUB.findIndex((parte) => parte.id === id)),
    // Anda até (x, z)
    andarAte(x, z, velocidade) {
      destino = { x, z, velocidade };
    },
    tocar() {
      if (estaMostrando && tempoMostrando >= ESPERA_AO_APARECER) aoTocar(PARTES_DO_HUB[indice].id);
    },
    arrastar(pixels) {
      desvio -= (pixels / window.innerWidth) * METROS_POR_LARGURA_DA_TELA;
      // Nas pontas a câmera resiste
      const passouDaPonta = (indice === 0 && desvio < 0) || (indice === PARTES_DO_HUB.length - 1 && desvio > 0);
      const limite = passouDaPonta ? 1 : METROS_POR_LARGURA_DA_TELA;
      desvio = Math.min(limite, Math.max(-limite, desvio));
    },
    terminarArrasto() {
      trocouNoArrasto = Math.abs(desvio) > METROS_PARA_TROCAR && trocarDeIlha(indice + Math.sign(desvio));
      desvio = 0;
    },
    // Vem logo depois de terminarArrasto, quando o dedo foi rápido
    deslizar(nomeDaDirecao) {
      if (trocouNoArrasto) return;
      if (nomeDaDirecao === 'esquerda') trocarDeIlha(indice + 1);
      if (nomeDaDirecao === 'direita') trocarDeIlha(indice - 1);
    },
    // Um quadro: ele anda até a ilha de agora
    atualizar(segundos, limiteDoMapa) {
      const { position: posicao } = jogador.modelo;
      comando.direcaoX = comando.direcaoY = 0;
      let velocidade = 1;
      if (destino) {
        const falta = Math.hypot(destino.x - posicao.x, destino.z - posicao.z);
        velocidade = destino.velocidade;
        if (falta < DISTANCIA_DE_CHEGADA) destino = null;
        else {
          acharDirecaoDoCaminho(posicao.x, posicao.z, destino.x, destino.z, caminho);
          const tamanho = Math.hypot(caminho.x, caminho.z) || 1;
          const forca = Math.min(1, 0.35 + falta); // freia no fim
          comando.direcaoX = (caminho.x / tamanho) * forca;
          comando.direcaoY = (caminho.z / tamanho) * forca;
        }
      }
      moverJogador(jogador, comando, segundos, limiteDoMapa, [], velocidade);
      if (destino || !estaMostrando) return;
      const doGiro = jogador.anguloDoCorpo - GIRO_DA_CAMERA; // 0 = de frente para a câmera
      jogador.anguloDoCorpo = GIRO_DA_CAMERA + Math.atan2(Math.sin(doGiro), Math.cos(doGiro)) * Math.exp(-RAPIDEZ_DE_VIRAR * segundos);
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    },
    // Depois de mexer a câmera
    posicionarDica(segundos) {
      tempoMostrando += segundos;
      if (!estaMostrando) return;
      camera.updateMatrixWorld();
      const { x } = PARTES_DO_HUB[indice];
      const { altura, paraOFundo } = LUGAR_DA_DICA;
      pontoNaTela.set(x - paraOFundo * Math.sin(GIRO_DA_CAMERA), altura, Z_DA_TRILHA - paraOFundo * Math.cos(GIRO_DA_CAMERA)).project(camera);
      const meiaLargura = dica.offsetWidth / 2 + MARGEM_DA_DICA;
      const naTela = ((pontoNaTela.x + 1) / 2) * window.innerWidth;
      const pixelX = Math.min(window.innerWidth - meiaLargura, Math.max(meiaLargura, naTela));
      const pixelY = ((1 - pontoNaTela.y) / 2) * window.innerHeight;
      dica.style.transform = 'translate(' + Math.round(pixelX) + 'px,' + Math.round(pixelY) + 'px) translate(-50%,-100%)';
    },
  };
}
