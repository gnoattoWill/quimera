// O passeio em casa (versão 1.0.53, pedido do dono: "desliza pra um lado e pro outro para passar por
// diferentes partes do mapa"; GDD 9.0.53). Sem joystick: deslizar troca de parte e o macaquinho corre
// até lá; tocar numa coisa (ou na etiqueta dela) usa na hora, e ele fica embaixo, na trilha (versão
// 1.0.62). Dentro da casa só as etiquetas valem: lá ele anda com o joystick (quartoDeCasa.js).
// A tela de missão diz que coisas existem (listarCoisas) e desenha tudo; aqui ficam a parte de agora,
// para onde ele anda e as etiquetas.
import * as THREE from 'three';
import { moverJogador } from './jogador.js';
import { acharDirecaoDoCaminho } from './terreno.js';
import { medirQuedaDaCurvatura } from './curvatura.js';
import { PARTES_DO_HUB, Z_DA_TRILHA } from './ilhaDeCasa.js';

// ===== Valores para ajustar testando =====
const PARTE_DO_COMECO = 0; // a Casa
const VIZINHAS_NA_BARRA = 1; // de cada lado da parte de agora (versão 1.1.29: são muitas partes)
const METROS_POR_LARGURA_DA_TELA = 8; // quanto o mapa anda quando o dedo atravessa a tela
const METROS_PARA_TROCAR = 1.7; // arrastou mais que isto: troca de parte
const VELOCIDADE_ENTRE_PARTES = 1.9; // vezes a velocidade normal
const RAPIDEZ_DE_VIRAR = 9; // parado, ele se vira para a tela (versão 1.1.35, pedido do dono)
const DISTANCIA_DE_CHEGADA = 0.15; // metros
const ALCANCE_DO_TOQUE = 60; // px em volta do meio da coisa...
const ALTURA_DO_CORPO = 0.6; // ...que fica a estes metros do chão
const ESPERA_AO_APARECER = 0.5; // segundos: o segundo toque de quem tocou duas vezes na tela de início não vale
const MARGEM_DA_ETIQUETA = 8; // px da beira da tela
// =========================================

// listarCoisas(parte): [{ nome, x, altura, z, temNovidade, usar() }]. ehDica (versão 1.1.9; "Toque para jogar", nas ilhas): só o texto, sem botão; vale
// para qualquer toque que não acerte outra coisa. altura: onde fica a
// etiqueta. aoTrocarDeParte(): som; aoMostrar(estaVisivel): o Arrumar e o Catálogo da barra do menu aparecem junto; aoSair(): da casa
// contarLiberadas(): quantas ilhas da fila já se pode visitar; nas outras só a câmera chega (versão 1.1.29)
export function criarPasseioEmCasa({ jogador, camera, listarCoisas, contarLiberadas, aoTrocarDeParte, aoMostrar, aoSair }) {
  const botaoDeSair = document.getElementById('botaoSairDaCasa'); // versão 1.0.62
  botaoDeSair.addEventListener('click', aoSair);
  const barra = document.getElementById('partesDeCasa');
  const etiquetas = document.getElementById('etiquetasDeCasa');
  const comando = { direcaoX: 0, direcaoY: 0, estaAtivo: false }; // o "joystick" que anda sozinho
  const caminho = { x: 0, z: 0 };
  const pontoNaTela = new THREE.Vector3();
  let indice = PARTE_DO_COMECO;
  let desvio = 0; // metros que o dedo puxou a câmera
  let trocouNoArrasto = false;
  let destino = null; // { x, z, velocidade }
  let coisas = [];
  let botoes = [];
  const lugaresDasEtiquetas = []; // { x, y, largura, altura }, reaproveitados a cada quadro
  let estaMostrando = false;
  let tempoMostrando = 0;

  const botoesDasPartes = PARTES_DO_HUB.map((parte, i) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = parte.nome;
    botao.addEventListener('click', () => {
      // O toque de "Toque para começar" termina em cima destes botões, que acabaram de aparecer: não vale (versão 1.0.82)
      if (tempoMostrando >= ESPERA_AO_APARECER) irParaAParte(i);
    });
    barra.appendChild(botao);
    return botao;
  });

  // Até onde dá para andar: nas bloqueadas não há ponte
  const lerLugar = () => {
    const ultima = PARTES_DO_HUB.filter(({ ehIlha }) => !ehIlha).length + contarLiberadas() - 1;
    return { x: PARTES_DO_HUB[Math.min(indice, ultima)].x, z: Z_DA_TRILHA, velocidade: VELOCIDADE_ENTRE_PARTES };
  };
  function irParaAParte(novo) {
    desvio = 0;
    const limitado = Math.min(PARTES_DO_HUB.length - 1, Math.max(0, novo));
    if (limitado === indice) return false;
    indice = limitado;
    destino = lerLugar();
    aoTrocarDeParte();
    arrumar();
    return true;
  }
  // Refaz as etiquetas (mudou de parte, leu um bilhete, gastou moedas...)
  function arrumar() {
    coisas = estaMostrando ? listarCoisas(PARTES_DO_HUB[indice].id).sort((a, b) => b.z - a.z) : [];
    const comeco = Math.min(PARTES_DO_HUB.length - 1 - VIZINHAS_NA_BARRA * 2, Math.max(0, indice - VIZINHAS_NA_BARRA));
    const bloqueadas = PARTES_DO_HUB.length - PARTES_DO_HUB.filter(({ ehIlha }) => ehIlha).length + contarLiberadas();
    botoesDasPartes.forEach((botao, i) => {
      botao.hidden = i < comeco || i > comeco + VIZINHAS_NA_BARRA * 2;
      botao.classList.toggle('escolhida', i === indice);
      botao.classList.toggle('bloqueada', i >= bloqueadas);
    });
    botoes = coisas.map((coisa) => {
      const botao = document.createElement(coisa.ehDica ? 'div' : 'button');
      if (!coisa.ehDica) botao.type = 'button';
      botao.textContent = coisa.nome;
      botao.classList.toggle('temNovidade', Boolean(coisa.temNovidade));
      botao.classList.toggle('dica', Boolean(coisa.ehDica));
      if (!coisa.ehDica) botao.addEventListener('click', () => escolher(coisa));
      return botao;
    });
    etiquetas.replaceChildren(...botoes);
  }
  function escolher(coisa) {
    if (!estaMostrando || tempoMostrando < ESPERA_AO_APARECER) return;
    coisa.usar();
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
    lerParte: () => PARTES_DO_HUB[indice],
    lerCentroDaCamera: () => PARTES_DO_HUB[indice].x + desvio,
    // Partida nova: volta para a Casa, ou para a parte pedida (id)
    reiniciar(id = null) {
      indice = id ? PARTES_DO_HUB.findIndex((parte) => parte.id === id) : PARTE_DO_COMECO;
      desvio = 0;
      destino = null;
    },
    // comPartes: false no quarto (só as etiquetas e os botões)
    mostrar(estaVisivel, comPartes = true) {
      estaMostrando = estaVisivel;
      tempoMostrando = 0;
      barra.hidden = !estaVisivel || !comPartes;
      aoMostrar(estaVisivel);
      botaoDeSair.hidden = !estaVisivel || comPartes;
      etiquetas.hidden = !estaVisivel;
      arrumar();
    },
    parar() {
      destino = null;
    },
    // Corre até a parte (id): a da ilha liberada
    irPara: (id) => irParaAParte(PARTES_DO_HUB.findIndex((parte) => parte.id === id)),
    // Anda até (x, z), sem usar nada
    andarAte(x, z, velocidade) {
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
        if (coisa.ehDica) continue;
        const ponto = projetar(coisa, ALTURA_DO_CORPO);
        const distancia = Math.hypot(ponto.x - x, ponto.y - y);
        if (distancia < menorDistancia) {
          menorDistancia = distancia;
          escolhida = coisa;
        }
      }
      escolhida ??= coisas.find((coisa) => coisa.ehDica);
      if (escolhida) escolher(escolhida);
      return Boolean(escolhida);
    },
    arrastar(pixels) {
      desvio -= (pixels / window.innerWidth) * METROS_POR_LARGURA_DA_TELA;
      // Nas pontas a câmera resiste
      const passouDaPonta = (indice === 0 && desvio < 0) || (indice === PARTES_DO_HUB.length - 1 && desvio > 0);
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
    // Um quadro na ilha: ele anda até a parte de agora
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
      const falta = Math.atan2(Math.sin(jogador.anguloDoCorpo), Math.cos(jogador.anguloDoCorpo)); // 0 = de frente para a câmera
      jogador.anguloDoCorpo = falta * Math.exp(-RAPIDEZ_DE_VIRAR * segundos);
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
    },
    // Depois de mexer a câmera
    posicionarEtiquetas(segundos) {
      tempoMostrando += segundos;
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
