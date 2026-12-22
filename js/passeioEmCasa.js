// O passeio em casa (versão 1.0.53, pedido do dono: "desliza pra um lado e pro outro para passar por
// diferentes partes do mapa"; GDD 9.0.53). Sem joystick: deslizar troca de parte e o macaquinho corre
// até lá; tocar numa coisa (ou na etiqueta dela) faz ele ir até ela e usar. Vale na ilha e no quarto.
// A tela de missão diz que coisas existem (listarCoisas) e desenha tudo; aqui ficam a parte de agora,
// para onde ele anda e as etiquetas.
import * as THREE from 'three';
import { moverJogador } from './jogador.js';
import { acharDirecaoDoCaminho } from './terreno.js';
import { medirQuedaDaCurvatura } from './curvatura.js';
import { PARTES_DE_CASA, Z_DA_TRILHA } from './ilhaDeCasa.js';

// ===== Valores para ajustar testando =====
const PARTE_DO_COMECO = 3; // a Praia: um toque e a partida começa
const METROS_POR_LARGURA_DA_TELA = 8; // quanto o mapa anda quando o dedo atravessa a tela
const METROS_PARA_TROCAR = 1.7; // arrastou mais que isto: troca de parte
const VELOCIDADE_ENTRE_PARTES = 1.9; // vezes a velocidade normal
const VELOCIDADE_ATE_A_COISA = 1.2;
const DISTANCIA_DE_CHEGADA = 0.15; // metros
const TEMPO_MAXIMO_ATE_USAR = 1.6; // segundos: se algo estiver no caminho, usa de onde estiver
const ALCANCE_DO_TOQUE = 60; // px em volta do meio da coisa...
const ALTURA_DO_CORPO = 0.6; // ...que fica a estes metros do chão
const ESPERA_AO_APARECER = 0.5; // segundos: o segundo toque de quem tocou duas vezes na tela de início não vale
const MARGEM_DA_ETIQUETA = 8; // px da beira da tela
// =========================================

// listarCoisas(parte): [{ nome, x, altura, z, ateX, ateZ, temNovidade, usar() }]. altura: onde fica a
// etiqueta; (ateX, ateZ): onde ele para. aoTrocarDeParte(): som; aoArrumar(): abre a arrumação da ilha
export function criarPasseioEmCasa({ jogador, camera, listarCoisas, aoTrocarDeParte, aoArrumar }) {
  const botaoDeArrumar = document.getElementById('botaoArrumarCasa'); // versão 1.0.56
  botaoDeArrumar.addEventListener('click', aoArrumar);
  const barra = document.getElementById('partesDeCasa');
  const etiquetas = document.getElementById('etiquetasDeCasa');
  const comando = { direcaoX: 0, direcaoY: 0, estaAtivo: false }; // o "joystick" que anda sozinho
  const caminho = { x: 0, z: 0 };
  const pontoNaTela = new THREE.Vector3();
  let indice = PARTE_DO_COMECO;
  let desvio = 0; // metros que o dedo puxou a câmera
  let trocouNoArrasto = false;
  let destino = null; // { x, z, velocidade }
  let coisaEscolhida = null;
  let tempoAteUsar = 0;
  let coisas = [];
  let botoes = [];
  const lugaresDasEtiquetas = []; // { x, y, largura, altura }, reaproveitados a cada quadro
  let estaMostrando = false;
  let tempoMostrando = 0;

  const botoesDasPartes = PARTES_DE_CASA.map((parte, i) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = parte.nome;
    botao.addEventListener('click', () => irParaAParte(i));
    barra.appendChild(botao);
    return botao;
  });

  function irParaAParte(novo) {
    desvio = 0;
    const limitado = Math.min(PARTES_DE_CASA.length - 1, Math.max(0, novo));
    if (limitado === indice) return false;
    indice = limitado;
    coisaEscolhida = null;
    destino = { x: PARTES_DE_CASA[indice].x, z: Z_DA_TRILHA, velocidade: VELOCIDADE_ENTRE_PARTES };
    aoTrocarDeParte();
    arrumar();
    return true;
  }
  // Refaz as etiquetas (mudou de parte, leu um bilhete, gastou pérolas...)
  function arrumar() {
    coisas = estaMostrando ? listarCoisas(PARTES_DE_CASA[indice].id).sort((a, b) => b.z - a.z) : [];
    botoesDasPartes.forEach((botao, i) => botao.classList.toggle('escolhida', i === indice));
    botoes = coisas.map((coisa) => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.textContent = coisa.nome;
      botao.classList.toggle('temNovidade', Boolean(coisa.temNovidade));
      botao.classList.toggle('principal', Boolean(coisa.ehPrincipal));
      botao.addEventListener('click', () => escolher(coisa));
      return botao;
    });
    etiquetas.replaceChildren(...botoes);
  }
  function escolher(coisa) {
    if (coisaEscolhida || tempoMostrando < ESPERA_AO_APARECER) return;
    coisaEscolhida = coisa;
    tempoAteUsar = TEMPO_MAXIMO_ATE_USAR;
    destino = { x: coisa.ateX, z: coisa.ateZ, velocidade: VELOCIDADE_ATE_A_COISA };
  }
  // Onde a coisa aparece na tela (px)
  function projetar(coisa, altura = coisa.altura) {
    pontoNaTela.set(coisa.x, altura - medirQuedaDaCurvatura(coisa.x, coisa.z), coisa.z).project(camera);
    pontoNaTela.x = ((pontoNaTela.x + 1) / 2) * window.innerWidth;
    pontoNaTela.y = ((1 - pontoNaTela.y) / 2) * window.innerHeight;
    return pontoNaTela;
  }

  return {
    arrumar,
    lerParte: () => PARTES_DE_CASA[indice],
    lerCentroDaCamera: () => PARTES_DE_CASA[indice].x + desvio,
    // Partida nova: volta para a Praia
    reiniciar() {
      indice = PARTE_DO_COMECO;
      desvio = 0;
      destino = coisaEscolhida = null;
    },
    // comPartes: false no quarto (só as etiquetas)
    mostrar(estaVisivel, comPartes = true) {
      estaMostrando = estaVisivel;
      tempoMostrando = 0;
      barra.hidden = botaoDeArrumar.hidden = !estaVisivel || !comPartes;
      etiquetas.hidden = !estaVisivel;
      arrumar();
    },
    parar() {
      destino = coisaEscolhida = null;
    },
    // Anda até (x, z), sem usar nada
    andarAte(x, z, velocidade = VELOCIDADE_ATE_A_COISA) {
      coisaEscolhida = null;
      destino = { x, z, velocidade };
    },
    // Toque: na etiqueta (ela deixa o dedo passar, para dar para deslizar em cima dela) ou perto da
    // coisa. Devolve se achou
    tocar(x, y) {
      let escolhida = coisas[botoes.findIndex((botao) => {
        const { left, right, top, bottom } = botao.getBoundingClientRect();
        return x >= left && x <= right && y >= top && y <= bottom;
      })];
      if (escolhida) {
        escolher(escolhida);
        return true;
      }
      let menorDistancia = ALCANCE_DO_TOQUE;
      for (const coisa of coisas) {
        if (coisa.ehPrincipal) continue; // começar a partida é só pelo botão: um toque à toa não conta
        const ponto = projetar(coisa, ALTURA_DO_CORPO);
        const distancia = Math.hypot(ponto.x - x, ponto.y - y);
        if (distancia < menorDistancia) {
          menorDistancia = distancia;
          escolhida = coisa;
        }
      }
      if (escolhida) escolher(escolhida);
      return Boolean(escolhida);
    },
    arrastar(pixels) {
      desvio -= (pixels / window.innerWidth) * METROS_POR_LARGURA_DA_TELA;
      // Nas pontas a câmera resiste
      const passouDaPonta = (indice === 0 && desvio < 0) || (indice === PARTES_DE_CASA.length - 1 && desvio > 0);
      const limite = passouDaPonta ? 1 : METROS_POR_LARGURA_DA_TELA;
      desvio = Math.min(limite, Math.max(-limite, desvio));
    },
    terminarArrasto() {
      trocouNoArrasto = Math.abs(desvio) > METROS_PARA_TROCAR && irParaAParte(indice + Math.sign(desvio));
      desvio = 0;
    },
    // Vem logo depois de terminarArrasto, quando o dedo foi rápido
    deslizar(nomeDaDirecao) {
      if (trocouNoArrasto) return;
      if (nomeDaDirecao === 'esquerda') irParaAParte(indice + 1);
      if (nomeDaDirecao === 'direita') irParaAParte(indice - 1);
    },
    // Um quadro: anda, usa a coisa quando chega e põe as etiquetas no lugar
    atualizar(segundos, limiteDoMapa) {
      tempoMostrando += segundos;
      const { position: posicao } = jogador.modelo;
      comando.direcaoX = comando.direcaoY = 0;
      let velocidade = 1;
      let chegou = !destino;
      if (destino) {
        const falta = Math.hypot(destino.x - posicao.x, destino.z - posicao.z);
        velocidade = destino.velocidade;
        chegou = falta < DISTANCIA_DE_CHEGADA;
        if (chegou) destino = null;
        else {
          acharDirecaoDoCaminho(posicao.x, posicao.z, destino.x, destino.z, caminho);
          const tamanho = Math.hypot(caminho.x, caminho.z) || 1;
          const forca = Math.min(1, 0.35 + falta); // freia no fim
          comando.direcaoX = (caminho.x / tamanho) * forca;
          comando.direcaoY = (caminho.z / tamanho) * forca;
        }
      }
      moverJogador(jogador, comando, segundos, limiteDoMapa, [], velocidade, chegou ? coisaEscolhida : null);
      if (coisaEscolhida) {
        tempoAteUsar -= segundos;
        if (chegou || tempoAteUsar <= 0) {
          const { usar } = coisaEscolhida;
          destino = coisaEscolhida = null;
          usar();
        }
      }
    },
    // Depois de mexer a câmera
    posicionarEtiquetas() {
      camera.updateMatrixWorld();
      coisas.forEach((coisa, i) => {
        const ponto = projetar(coisa);
        const botao = botoes[i];
        const meiaLargura = botao.offsetWidth / 2 + MARGEM_DA_ETIQUETA;
        let y = ponto.y;
        const estaLonge = ponto.x < -40 || ponto.x > window.innerWidth + 40;
        const x = estaLonge ? ponto.x : Math.min(window.innerWidth - meiaLargura, Math.max(meiaLargura, ponto.x));
        // Em cima de outra? Sobe até caber (as de quem está mais na frente ficam no lugar)
        const [largura, altura] = [botao.offsetWidth, botao.offsetHeight];
        for (let k = 0; k < i; k++) {
          const outra = lugaresDasEtiquetas[k];
          if (Math.abs(outra.x - x) < (outra.largura + largura) / 2 + 4 && y > outra.y - outra.altura - 6 && y - altura < outra.y + 6) y = outra.y - outra.altura - 6;
        }
        const lugar = (lugaresDasEtiquetas[i] ??= {});
        lugar.x = x;
        lugar.y = y;
        lugar.largura = largura;
        lugar.altura = altura;
        botao.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)';
      });
    },
  };
}
