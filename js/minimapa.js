// Minimapa: no canto de cima, à direita da barra de vida (versão 0.20.2; de volta na 0.20.27).
// Desde a versão 0.20.41 (decisão do dono) é um retângulo mais baixo que largo: mostra a largura
// toda do mapa e corre para cima e para baixo seguindo o jogador (a beira some esmaecendo, CSS). Mostra o mapa visto de cima (chão, água, plataformas), uma seta para o jogador e
// pontinhos (versão 0.20.27, decisão do dono): todos os mobs vivos (vermelho), todos os itens
// (azul-claro: pontos de coleta e corpos com itens) e os chefes (amarelo, maior). Os alvos da
// missão (mobs na caçada, o item pedido na coleta) ficam um pouco maiores.
// Versão 0.20.42 (decisão do dono): o minimapa tem mais zoom (mostra uns METROS_VISIVEIS em
// volta do jogador, nos dois sentidos) e, nas missões com objetivo, mostra SÓ o objetivo:
// caçada = os mobs; coleta = os pontos do item pedido; chefe = o chefe. Exploração e teste do
// mapa (sem objetivo) mostram tudo. O mapa grande do menu usa o mesmo filtro, sem o zoom.
// O norte fica para cima, igual à câmera do jogo (que olha para -z).
import { TIPOS_DE_BLOCO } from './gradeDoMapa.js';

const QUADROS_POR_SEGUNDO_DO_MINIMAPA = 12; // não precisa redesenhar todo quadro
const RESOLUCAO_MAXIMA = 2; // pixels por pixel da tela (telas muito densas não ganham nada a mais)
const ALTURA_MAXIMA_DAS_CORES = 6; // plataformas acima disso ficam todas com a cor mais clara

// Cor do chão de cada mapa (o resto clareia conforme a altura)
const COR_DO_CHAO_POR_MAPA = { cerrado: [112, 150, 66], caatinga: [176, 148, 92] };
const COR_DO_CHAO_PADRAO = [112, 150, 66];
const COR_DA_AGUA_RASA = [96, 170, 210];
const COR_DA_AGUA_FUNDA = [40, 90, 170];
const COR_DA_CAVERNA = [60, 48, 44];
const COR_DO_MOB = '#ff3d3d';
const COR_DO_ITEM = '#5ce1ff';
const COR_DO_CHEFE = '#ffd23d';
const COR_DA_ESCADA = '#1a0d12'; // escada do labirinto (versão 0.20.64): quadradinho escuro de borda clara
const COR_DO_JOGADOR = '#ffffff';

// Quanto do mapa cabe na largura do minimapa (o mapa tem 128 m)
export const METROS_VISIVEIS_NO_MINIMAPA = 64; // versão 0.20.43 (decisão do dono: um pouco menos de zoom); era 48

// metrosVisiveis: metros na largura do canvas (zoom); sem ele, o mapa inteiro cabe na largura
export function criarMinimapa(canvas, { metrosVisiveis = 0 } = {}) {
  const contexto = canvas.getContext('2d');
  const desenhoDoTerreno = document.createElement('canvas'); // feito uma vez por mapa
  let grade = null;
  let tempoAteRedesenhar = 0;
  let pixelsPorMetro = 1;
  let deslocamentoHorizontal = 0; // pixels do mapa escondidos à esquerda da janela (segue o jogador)
  let deslocamentoVertical = 0; // pixels do mapa escondidos acima da janela (segue o jogador)

  // Ajusta a resolução do canvas ao tamanho dele na tela
  function ajustarResolucao() {
    const resolucao = Math.min(window.devicePixelRatio || 1, RESOLUCAO_MAXIMA);
    const largura = Math.round((canvas.clientWidth || 90) * resolucao);
    const altura = Math.round((canvas.clientHeight || 66) * resolucao);
    if (canvas.width !== largura) canvas.width = largura;
    if (canvas.height !== altura) canvas.height = altura;
  }

  // Desenha o terreno uma vez (1 pixel por quadradinho; depois é esticado sem borrar)
  function prepararTerreno(terreno, idDoMapa) {
    grade = terreno;
    canvas.hidden = !grade;
    if (!grade) return;
    desenhoDoTerreno.width = grade.colunas;
    desenhoDoTerreno.height = grade.linhas;
    const contextoDoTerreno = desenhoDoTerreno.getContext('2d');
    const imagem = contextoDoTerreno.createImageData(grade.colunas, grade.linhas);
    const corDoChao = COR_DO_CHAO_POR_MAPA[idDoMapa] || COR_DO_CHAO_PADRAO;
    for (let indice = 0; indice < grade.tipos.length; indice++) {
      const tipo = grade.tipos[indice];
      let cor = corDoChao;
      if (tipo === TIPOS_DE_BLOCO.aguaRasa) cor = COR_DA_AGUA_RASA;
      else if (tipo === TIPOS_DE_BLOCO.aguaFunda) cor = COR_DA_AGUA_FUNDA;
      else if (tipo === TIPOS_DE_BLOCO.caverna) cor = COR_DA_CAVERNA;
      // Mais alto = mais claro (as rampas ficam no meio do caminho entre os dois níveis)
      const clareado = cor === corDoChao ? Math.min(grade.alturaAlta[indice], ALTURA_MAXIMA_DAS_CORES) / ALTURA_MAXIMA_DAS_CORES * 0.55 : 0;
      imagem.data[indice * 4] = cor[0] + (255 - cor[0]) * clareado;
      imagem.data[indice * 4 + 1] = cor[1] + (255 - cor[1]) * clareado;
      imagem.data[indice * 4 + 2] = cor[2] + (255 - cor[2]) * clareado;
      imagem.data[indice * 4 + 3] = 255;
    }
    contextoDoTerreno.putImageData(imagem, 0, 0);
    tempoAteRedesenhar = 0;
  }

  // Posição no mundo → pixel do canvas
  function converterX(x) {
    return (x - grade.origemX) * pixelsPorMetro - deslocamentoHorizontal;
  }
  function converterZ(z) {
    return (z - grade.origemZ) * pixelsPorMetro - deslocamentoVertical;
  }

  function desenharPonto(x, z, raio, cor) {
    contexto.fillStyle = cor;
    contexto.beginPath();
    contexto.arc(converterX(x), converterZ(z), raio, 0, Math.PI * 2);
    contexto.fill();
    contexto.stroke();
  }

  // estado: { jogador, missao, mobs, pontosDeColeta, corpos, chefes, escada }
  function atualizar(segundos, estado) {
    if (!grade) return;
    tempoAteRedesenhar -= segundos;
    if (tempoAteRedesenhar > 0) return;
    tempoAteRedesenhar = 1 / QUADROS_POR_SEGUNDO_DO_MINIMAPA;

    ajustarResolucao();
    const tamanho = canvas.width; // a largura: os pontos e a seta seguem ela
    const altura = canvas.height;
    pixelsPorMetro = tamanho / (metrosVisiveis || Math.max(grade.colunas, grade.linhas));
    // Janela centrada no jogador, sem passar das beiras do mapa
    const larguraDoMapa = grade.colunas * pixelsPorMetro;
    const alturaDoMapa = grade.linhas * pixelsPorMetro;
    const posicaoDoJogador = estado.jogador.modelo.position;
    deslocamentoHorizontal = 0;
    deslocamentoVertical = 0;
    deslocamentoHorizontal = Math.max(0, Math.min(larguraDoMapa - tamanho, converterX(posicaoDoJogador.x) - tamanho / 2));
    deslocamentoVertical = Math.max(0, Math.min(alturaDoMapa - altura, converterZ(posicaoDoJogador.z) - altura / 2));
    contexto.imageSmoothingEnabled = false;
    contexto.clearRect(0, 0, tamanho, altura);
    contexto.drawImage(desenhoDoTerreno, -deslocamentoHorizontal, -deslocamentoVertical, larguraDoMapa, alturaDoMapa);

    // Pontinhos (borda escura para aparecer em cima de qualquer cor). Os itens vão primeiro,
    // embaixo; os alvos da missão ficam maiores.
    const raioDoPonto = tamanho * 0.022;
    const raioDoAlvo = tamanho * 0.03;
    contexto.lineWidth = Math.max(1, tamanho * 0.008);
    contexto.strokeStyle = '#1a0d12';
    const { missao } = estado;
    // Missão com objetivo: só os alvos dela; sem objetivo (exploração, teste do mapa): tudo
    const mostraTudo = !['cacada', 'coleta', 'chefe'].includes(missao.tipo);
    if (mostraTudo || missao.tipo === 'coleta') {
      for (const ponto of estado.pontosDeColeta) {
        if (!ponto.podeSerAcertado) continue;
        const ehAlvo = missao.tipo === 'coleta' && ponto.regras.material === missao.item;
        if (ehAlvo || mostraTudo) desenharPonto(ponto.x, ponto.z, ehAlvo ? raioDoAlvo : raioDoPonto, COR_DO_ITEM);
      }
    }
    if (mostraTudo) {
      for (const corpo of estado.corpos || []) {
        if (corpo.podeSerAcertado) desenharPonto(corpo.x, corpo.z, raioDoPonto, COR_DO_ITEM);
      }
    }
    if (mostraTudo || missao.tipo === 'cacada') {
      for (const mob of estado.mobs) {
        // Na caçada, só os mobs do tipo pedido são alvo (versão 0.20.49: há mais de um tipo por mapa)
        const ehAlvo = missao.tipo === 'cacada' && mob.idDoTipo === missao.idDaMiniatura;
        if (mob.podeSerAcertado && mob.modelo.visible && (ehAlvo || mostraTudo)) desenharPonto(mob.x, mob.z, ehAlvo ? raioDoAlvo : raioDoPonto, COR_DO_MOB);
      }
    }
    if (mostraTudo || missao.tipo === 'chefe') {
      for (const chefe of estado.chefes || []) if (chefe.podeSerAcertado !== false) desenharPonto(chefe.x, chefe.z, raioDoAlvo * 1.5, COR_DO_CHEFE);
    }

    // Labirinto (versão 0.20.64): a escada que desce, um quadrado escuro de borda clara
    if (estado.escada) {
      const ladoDaEscada = raioDoAlvo * 2.2;
      contexto.fillStyle = COR_DA_ESCADA;
      contexto.fillRect(converterX(estado.escada.x) - ladoDaEscada / 2, converterZ(estado.escada.z) - ladoDaEscada / 2, ladoDaEscada, ladoDaEscada);
      contexto.strokeStyle = '#f4e4c0';
      contexto.strokeRect(converterX(estado.escada.x) - ladoDaEscada / 2, converterZ(estado.escada.z) - ladoDaEscada / 2, ladoDaEscada, ladoDaEscada);
      contexto.strokeStyle = '#1a0d12';
    }

    // Seta do jogador, apontando para onde o corpo olha
    const posicao = estado.jogador.modelo.position;
    const centroX = converterX(posicao.x);
    const centroY = converterZ(posicao.z);
    const frenteX = Math.sin(estado.jogador.anguloDoCorpo);
    const frenteY = Math.cos(estado.jogador.anguloDoCorpo);
    const tamanhoDaSeta = tamanho * 0.06;
    contexto.fillStyle = COR_DO_JOGADOR;
    contexto.beginPath();
    contexto.moveTo(centroX + frenteX * tamanhoDaSeta, centroY + frenteY * tamanhoDaSeta);
    contexto.lineTo(centroX - frenteX * tamanhoDaSeta * 0.6 - frenteY * tamanhoDaSeta * 0.7, centroY - frenteY * tamanhoDaSeta * 0.6 + frenteX * tamanhoDaSeta * 0.7);
    contexto.lineTo(centroX - frenteX * tamanhoDaSeta * 0.3, centroY - frenteY * tamanhoDaSeta * 0.3);
    contexto.lineTo(centroX - frenteX * tamanhoDaSeta * 0.6 + frenteY * tamanhoDaSeta * 0.7, centroY - frenteY * tamanhoDaSeta * 0.6 - frenteX * tamanhoDaSeta * 0.7);
    contexto.closePath();
    contexto.fill();
    contexto.stroke();
  }

  return { prepararTerreno, atualizar };
}
