// Editor de mapa (etapa 18): vista de cima do mapa do Cerrado, em quadradinhos de 1 m.
// Três abas embaixo:
// - Blocos: escolha um bloco e passe o dedo nos quadradinhos para pintar. Tocar de novo na
//   Plataforma troca o nível (1 a 9 m); tocar de novo na Rampa gira a seta (para onde sobe).
// - Pontos: toque num quadradinho para pôr o ponto escolhido (seriema, Capelobo, coleta ou o
//   início do jogador). Início e Capelobo são únicos: tocar muda eles de lugar. "Apagar" tira
//   os pontos do quadradinho tocado.
// - Texturas: escolha uma textura (capim, terra, pedra, tijolo...) e passe o dedo para pintar o
//   topo dos quadradinhos (texturasDoMapa.js). "Sem textura" volta à cor normal do bloco.
// Dois dedos: arrastam e dão zoom (pinça). No modo "Mover", um dedo só arrasta.
// Cada mudança é guardada no celular na hora (mapasEditados.js); Desfazer volta a última.
// Testar: entra no mapa para andar nele; "Voltar ao editor" volta para cá.
// Mais (⋯): copiar o texto do mapa (para colar no GitHub ou mandar), colar um texto, ou voltar ao original.
import * as THREE from 'three';
import { definirJoystickHabilitado } from './entrada.js';
import { BLOCOS, SIMBOLO_DA_RAMPA, PONTOS_DE_JOGO, NIVEL_MAXIMO_DAS_PLATAFORMAS, validarLinhas, validarPontos } from './gradeDoMapa.js';
import { guardarMapa, apagarMapaEditado } from './mapasEditados.js';
import { ID_DO_MAPA_DO_CERRADO, MAPA_ORIGINAL_DO_CERRADO, lerMapaDoCerrado } from './mapaDoCerrado.js';
import {
  TEXTURAS_DO_MAPA, SIMBOLOS_DAS_TEXTURAS, SIMBOLO_SEM_TEXTURA, obterCanvasDaTextura, obterArquivoDaTextura, aoCarregarTexturas, validarTexturas,
} from './texturasDoMapa.js';

const QUANTIDADE_MAXIMA_DE_DESFAZER = 40;
const ESCALA_MINIMA = 3; // pixels por quadradinho
const ESCALA_MAXIMA = 60;
const TAMANHO_DA_AREA = 16; // linhas mais grossas a cada 16 quadradinhos (as 16 áreas)
const ESCALA_PARA_MOSTRAR_DETALHES = 11; // números das plataformas
const DISTANCIA_MAXIMA_DE_UM_TOQUE = 12; // pixels: mais que isso é arrasto, não toque

// Cores da vista de cima (parecidas com as do 3D)
const CAPIM_BAIXO = new THREE.Color(0x8a7a3a);
const CAPIM_ALTO = new THREE.Color(0xd8cc94);
const CORES_DOS_BLOCOS = {
  0: '#7e5234', '^': '#b08a58', '>': '#b08a58', v: '#b08a58', '<': '#b08a58', c: '#3a2838', '.': '#5aa89a', '~': '#24606a',
};
for (let nivel = 1; nivel <= NIVEL_MAXIMO_DAS_PLATAFORMAS; nivel++) {
  CORES_DOS_BLOCOS[nivel] = '#' + CAPIM_BAIXO.clone().lerp(CAPIM_ALTO, (nivel - 1) / (NIVEL_MAXIMO_DAS_PLATAFORMAS - 1)).getHexString();
}
const CORES_DOS_PONTOS = {
  inicio: '#50e080', capelobo: '#e04040', seriema: '#d8b890', sucata: '#e0b040', ervaMedicinal: '#60c050', fungoDeArvore: '#ff8a30',
};
const SETAS = ['↑', '→', '↓', '←'];

// Botões da aba Blocos ('plataforma' e 'rampa' mudam de símbolo ao tocar de novo)
const PALETA_DE_BLOCOS = [
  { simbolo: '0', rotulo: 'Chão' },
  { simbolo: 'plataforma', rotulo: 'Plataforma' },
  { simbolo: 'rampa', rotulo: 'Rampa' },
  { simbolo: 'c', rotulo: 'Caverna' },
  { simbolo: '.', rotulo: 'Água rasa' },
  { simbolo: '~', rotulo: 'Água funda' },
];
// Botões da aba Pontos
const PALETA_DE_PONTOS = [...Object.keys(PONTOS_DE_JOGO), 'apagar'];

export function criarTelaDoEditorDeMapa({ camera, aoMudarOMapa, aoVoltar, aoTestar }) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x1a1210);

  // ---------- Elementos da tela ----------
  const painel = document.createElement('div');
  painel.id = 'editorDeMapa';
  painel.hidden = true;
  painel.innerHTML = `
    <div class="barraDoEditor">
      <button type="button" data-acao="voltar">Voltar</button>
      <button type="button" data-acao="desfazer">↶ Desfazer</button>
      <button type="button" data-acao="testar" class="botaoDeTestar">▶ Testar</button>
      <button type="button" data-acao="mais">⋯</button>
    </div>
    <div class="dicaDoEditor"></div>
    <canvas class="canvasDoEditor"></canvas>
    <div class="ferramentasDoEditor">
      <button type="button" data-acao="modo"></button>
      <button type="button" data-acao="pincel"></button>
      <button type="button" data-acao="afastar">−</button>
      <button type="button" data-acao="aproximar">+</button>
      <button type="button" data-acao="enquadrar">⛶</button>
    </div>
    <div class="abasDoEditor">
      <button type="button" data-acao="abaBlocos">🧱 Blocos</button>
      <button type="button" data-acao="abaPontos">📍 Pontos</button>
      <button type="button" data-acao="abaTexturas">🎨 Texturas</button>
    </div>
    <div class="paletaDoEditor"></div>
    <div class="maisDoEditor" hidden>
      <p>Texto do mapa: 64 linhas de 64 símbolos; depois de "pontos:", um ponto por linha (tipo coluna linha); e, se houver, depois de "texturas:", 64 linhas de texturas.</p>
      <textarea spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
      <div class="botoesDoMais">
        <button type="button" data-acao="copiar">Copiar texto</button>
        <button type="button" data-acao="usarTexto">Usar o texto colado</button>
        <button type="button" data-acao="original">Voltar ao original</button>
        <button type="button" data-acao="fecharMais">Fechar</button>
      </div>
      <p class="avisoDoMais"></p>
    </div>`;
  document.body.appendChild(painel);
  const canvas = painel.querySelector('.canvasDoEditor');
  const contexto = canvas.getContext('2d');
  const dica = painel.querySelector('.dicaDoEditor');
  const botaoDoModo = painel.querySelector('[data-acao="modo"]');
  const botaoDoPincel = painel.querySelector('[data-acao="pincel"]');
  const botaoDaAbaDeBlocos = painel.querySelector('[data-acao="abaBlocos"]');
  const botaoDaAbaDePontos = painel.querySelector('[data-acao="abaPontos"]');
  const botaoDaAbaDeTexturas = painel.querySelector('[data-acao="abaTexturas"]');
  const paleta = painel.querySelector('.paletaDoEditor');
  const mais = painel.querySelector('.maisDoEditor');
  const caixaDeTexto = mais.querySelector('textarea');
  const avisoDoMais = mais.querySelector('.avisoDoMais');

  // ---------- Estado ----------
  const quantidadeDeLinhas = MAPA_ORIGINAL_DO_CERRADO.linhas.length;
  const quantidadeDeColunas = MAPA_ORIGINAL_DO_CERRADO.linhas[0].length;
  let linhas = []; // matriz de símbolos (linha → coluna)
  let pontos = []; // [tipo, coluna, linha]
  let texturas = []; // matriz de símbolos de textura (linha → coluna)
  let aba = 'blocos'; // 'blocos', 'pontos' ou 'texturas'
  let texturaEscolhida = 'g';
  let simboloEscolhido = 'plataforma';
  let nivelDaPlataforma = 1;
  let direcaoDaRampa = 0;
  let pontoEscolhido = 'seriema';
  let tamanhoDoPincel = 1;
  let estaNoModoMover = false;
  const historico = []; // cópias do mapa antes de cada mudança (para desfazer)
  // Vista: quantos pixels tem um quadradinho e qual ponto da grade fica no meio do canvas
  let escala = 6;
  let centroColuna = quantidadeDeColunas / 2;
  let centroLinha = quantidadeDeLinhas / 2;
  // Dedos na tela e o traço (ou toque) em andamento
  const dedos = new Map();
  let traco = null; // { copiaAntes, mudou, ultimaColuna, ultimaLinha, inicioX, inicioY, andou }
  let gestoDeDoisDedos = null; // { distancia, meioX, meioY }

  const copiarMapa = () => ({
    linhas: linhas.map((linha) => linha.join('')), pontos: pontos.map((ponto) => ponto.slice()), texturas: texturas.map((linha) => linha.join('')),
  });
  const usarMapa = (mapa) => {
    linhas = mapa.linhas.map((linha) => [...linha]);
    pontos = mapa.pontos.map((ponto) => ponto.slice());
    texturas = (mapa.texturas || linhas.map((linha) => SIMBOLO_SEM_TEXTURA.repeat(linha.length))).map((linha) => [...linha]);
  };
  const simboloAtual = () => {
    if (simboloEscolhido === 'rampa') return SIMBOLO_DA_RAMPA[direcaoDaRampa];
    if (simboloEscolhido === 'plataforma') return String(nivelDaPlataforma);
    return simboloEscolhido;
  };

  // ---------- Paletas ----------
  function criarBotaoDaPaleta(aoTocar) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.addEventListener('click', () => {
      aoTocar();
      estaNoModoMover = false;
      atualizarBotoes();
    });
    return botao;
  }
  const botoesDeBlocos = PALETA_DE_BLOCOS.map((item) => ({
    item,
    botao: criarBotaoDaPaleta(() => {
      // Tocar de novo: a rampa gira e a plataforma sobe um nível (depois do 9 volta ao 1)
      if (item.simbolo === 'rampa' && simboloEscolhido === 'rampa') direcaoDaRampa = (direcaoDaRampa + 1) % 4;
      if (item.simbolo === 'plataforma' && simboloEscolhido === 'plataforma') nivelDaPlataforma = (nivelDaPlataforma % NIVEL_MAXIMO_DAS_PLATAFORMAS) + 1;
      simboloEscolhido = item.simbolo;
    }),
  }));
  const botoesDePontos = PALETA_DE_PONTOS.map((tipo) => ({ tipo, botao: criarBotaoDaPaleta(() => { pontoEscolhido = tipo; }) }));
  const botoesDeTexturas = SIMBOLOS_DAS_TEXTURAS.map((simbolo) => ({ simbolo, botao: criarBotaoDaPaleta(() => { texturaEscolhida = simbolo; }) }));
  // Amostra de cada textura (o próprio SVG)
  const amostraDaTextura = (simbolo) => {
    const arquivo = obterArquivoDaTextura(simbolo);
    return arquivo
      ? `<span class="amostraDoBloco amostraDaTextura" style="background-image:url(${arquivo})"></span>`
      : '<span class="amostraDoBloco" style="background:#7e5234">✕</span>';
  };
  // As imagens das texturas chegam depois (são arquivos): redesenha quando chegarem
  aoCarregarTexturas(() => {
    if (!painel.hidden) desenhar();
  });

  function atualizarBotoes() {
    botaoDaAbaDeBlocos.classList.toggle('escolhido', aba === 'blocos');
    botaoDaAbaDePontos.classList.toggle('escolhido', aba === 'pontos');
    botaoDaAbaDeTexturas.classList.toggle('escolhido', aba === 'texturas');
    if (aba === 'texturas') {
      paleta.replaceChildren(...botoesDeTexturas.map(({ botao }) => botao));
      for (const { simbolo, botao } of botoesDeTexturas) {
        botao.innerHTML = amostraDaTextura(simbolo) + TEXTURAS_DO_MAPA[simbolo].nome;
        botao.classList.toggle('escolhido', !estaNoModoMover && simbolo === texturaEscolhida);
      }
    } else if (aba === 'pontos') {
      paleta.replaceChildren(...botoesDePontos.map(({ botao }) => botao));
      for (const { tipo, botao } of botoesDePontos) {
        const nome = tipo === 'apagar' ? 'Apagar' : PONTOS_DE_JOGO[tipo].nome;
        const amostra = tipo === 'apagar' ? '✕' : PONTOS_DE_JOGO[tipo].letra || '';
        botao.innerHTML = `<span class="amostraDoBloco redonda" style="background:${CORES_DOS_PONTOS[tipo] || '#555'}">${amostra}</span>${nome}`;
        botao.classList.toggle('escolhido', !estaNoModoMover && tipo === pontoEscolhido);
      }
    } else {
      paleta.replaceChildren(...botoesDeBlocos.map(({ botao }) => botao));
      for (const { item, botao } of botoesDeBlocos) {
        let simbolo = item.simbolo;
        let marca = '';
        let rotulo = item.rotulo;
        if (simbolo === 'rampa') { simbolo = SIMBOLO_DA_RAMPA[direcaoDaRampa]; marca = SETAS[direcaoDaRampa]; }
        if (simbolo === 'plataforma') { simbolo = String(nivelDaPlataforma); marca = simbolo; rotulo += ' ' + nivelDaPlataforma + ' m'; }
        botao.innerHTML = `<span class="amostraDoBloco" style="background:${CORES_DOS_BLOCOS[simbolo]}">${marca}</span>${rotulo}`;
        botao.classList.toggle('escolhido', !estaNoModoMover && item.simbolo === simboloEscolhido);
      }
    }
    botaoDoModo.textContent = estaNoModoMover ? '✋ Mover' : (aba === 'pontos' ? '📍 Pôr' : '✏️ Pintar');
    botaoDoPincel.textContent = 'Pincel ' + tamanhoDoPincel + '×' + tamanhoDoPincel;
    botaoDoPincel.disabled = aba === 'pontos';
    if (estaNoModoMover) {
      dica.textContent = 'Arraste para mover a vista. Dois dedos: zoom.';
    } else if (aba === 'texturas') {
      dica.textContent = 'Pintando a textura: ' + TEXTURAS_DO_MAPA[texturaEscolhida].nome + ' (só o topo; o bloco não muda). Dois dedos: mover e zoom.';
    } else if (aba === 'pontos') {
      dica.textContent = pontoEscolhido === 'apagar'
        ? 'Toque num ponto para apagar (início, Capelobo e a última seriema ficam).'
        : 'Toque no mapa para pôr: ' + PONTOS_DE_JOGO[pontoEscolhido].nome + (PONTOS_DE_JOGO[pontoEscolhido].unico ? ' (só um: muda de lugar)' : '') + '.';
    } else {
      const nome = BLOCOS[simboloAtual()].nome;
      const extra = simboloEscolhido === 'rampa' ? ' (sobe para ' + ['o norte', 'o leste', 'o sul', 'o oeste'][direcaoDaRampa] + '; toque de novo para girar)'
        : simboloEscolhido === 'plataforma' ? ' (toque de novo para subir o nível)' : '';
      dica.textContent = 'Pintando: ' + nome + extra + '. Dois dedos: mover e zoom.';
    }
  }

  // ---------- Desenho da vista de cima ----------
  function ajustarCanvas() {
    const proporcao = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * proporcao);
    canvas.height = Math.round(canvas.clientHeight * proporcao);
  }

  // Ponto da tela (pixels do canvas) → coluna e linha (com fração)
  function converterParaGrade(xNaTela, yNaTela) {
    return [centroColuna + (xNaTela - canvas.width / 2) / escala, centroLinha + (yNaTela - canvas.height / 2) / escala];
  }

  function enquadrarTudo() {
    escala = Math.max(ESCALA_MINIMA, Math.min(canvas.width / quantidadeDeColunas, canvas.height / quantidadeDeLinhas));
    centroColuna = quantidadeDeColunas / 2;
    centroLinha = quantidadeDeLinhas / 2;
  }

  function desenhar() {
    // O canvas muda de tamanho na tela (troca de aba, dica maior): a imagem acompanha, senão
    // ela fica esticada e o toque cai fora do lugar desenhado
    const proporcao = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(canvas.clientWidth * proporcao) || canvas.height !== Math.round(canvas.clientHeight * proporcao)) ajustarCanvas();
    contexto.fillStyle = '#24606a'; // mar em volta da ilha (a mesma cor da água funda)
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    const origemX = canvas.width / 2 - centroColuna * escala;
    const origemY = canvas.height / 2 - centroLinha * escala;
    const mostrarDetalhes = escala >= ESCALA_PARA_MOSTRAR_DETALHES;
    contexto.imageSmoothingEnabled = true; // texturas reduzidas sem serrilhado
    contexto.textAlign = 'center';
    contexto.textBaseline = 'middle';
    contexto.font = 'bold ' + Math.round(escala * 0.6) + 'px sans-serif';
    for (let linha = 0; linha < quantidadeDeLinhas; linha++) {
      const y = origemY + linha * escala;
      if (y > canvas.height || y + escala < 0) continue;
      for (let coluna = 0; coluna < quantidadeDeColunas; coluna++) {
        const x = origemX + coluna * escala;
        if (x > canvas.width || x + escala < 0) continue;
        const simbolo = linhas[linha][coluna];
        const canvasDaTextura = obterCanvasDaTextura(texturas[linha][coluna]);
        if (canvasDaTextura) {
          contexto.drawImage(canvasDaTextura, x, y, escala + 0.5, escala + 0.5);
        } else {
          contexto.fillStyle = CORES_DOS_BLOCOS[simbolo];
          contexto.fillRect(x, y, escala + 0.5, escala + 0.5);
        }
        const direcao = SIMBOLO_DA_RAMPA.indexOf(simbolo);
        if (direcao >= 0 && escala >= 5) {
          contexto.fillStyle = '#4a3020';
          contexto.fillText(SETAS[direcao], x + escala / 2, y + escala / 2);
        } else if (mostrarDetalhes && simbolo >= '1' && simbolo <= '9') {
          contexto.fillStyle = 'rgba(40, 30, 10, 0.55)';
          contexto.fillText(simbolo, x + escala / 2, y + escala / 2);
        } else if (mostrarDetalhes && simbolo === '~') {
          contexto.fillStyle = 'rgba(160, 220, 230, 0.35)';
          contexto.fillText('≈', x + escala / 2, y + escala / 2);
        }
      }
    }
    // Linhas do quadriculado (finas) e das 16 áreas (grossas)
    contexto.beginPath();
    if (escala >= 6) {
      for (let i = 0; i <= quantidadeDeColunas; i++) {
        contexto.moveTo(origemX + i * escala, origemY);
        contexto.lineTo(origemX + i * escala, origemY + quantidadeDeLinhas * escala);
      }
      for (let i = 0; i <= quantidadeDeLinhas; i++) {
        contexto.moveTo(origemX, origemY + i * escala);
        contexto.lineTo(origemX + quantidadeDeColunas * escala, origemY + i * escala);
      }
    }
    contexto.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    contexto.lineWidth = 1;
    contexto.stroke();
    contexto.beginPath();
    for (let i = 0; i <= quantidadeDeColunas; i += TAMANHO_DA_AREA) {
      contexto.moveTo(origemX + i * escala, origemY);
      contexto.lineTo(origemX + i * escala, origemY + quantidadeDeLinhas * escala);
    }
    for (let i = 0; i <= quantidadeDeLinhas; i += TAMANHO_DA_AREA) {
      contexto.moveTo(origemX, origemY + i * escala);
      contexto.lineTo(origemX + quantidadeDeColunas * escala, origemY + i * escala);
    }
    contexto.strokeStyle = 'rgba(255, 230, 190, 0.35)';
    contexto.lineWidth = 2;
    contexto.stroke();
    // Pontos de jogo (os únicos por cima, maiores)
    const ordenados = pontos.slice().sort((a, b) => Number(Boolean(PONTOS_DE_JOGO[a[0]].unico)) - Number(Boolean(PONTOS_DE_JOGO[b[0]].unico)));
    for (const [tipo, coluna, linha] of ordenados) {
      const raio = Math.max(PONTOS_DE_JOGO[tipo].unico ? 4.5 : 2.5, escala * (PONTOS_DE_JOGO[tipo].unico ? 0.6 : 0.38));
      const centroX = origemX + (coluna + 0.5) * escala;
      const centroY = origemY + (linha + 0.5) * escala;
      contexto.beginPath();
      contexto.arc(centroX, centroY, raio, 0, Math.PI * 2);
      contexto.fillStyle = CORES_DOS_PONTOS[tipo];
      contexto.fill();
      contexto.lineWidth = Math.max(1, raio * 0.25);
      contexto.strokeStyle = '#111';
      contexto.stroke();
      if (PONTOS_DE_JOGO[tipo].letra && raio >= 6) {
        contexto.fillStyle = '#111';
        contexto.font = 'bold ' + Math.round(raio * 1.2) + 'px sans-serif';
        contexto.fillText(PONTOS_DE_JOGO[tipo].letra, centroX, centroY + 1);
      }
    }
  }

  // ---------- Pintar blocos ----------
  function pintarEm(coluna, linha) {
    // Na aba de texturas, pinta a camada das texturas; senão, os blocos
    const camada = aba === 'texturas' ? texturas : linhas;
    const simbolo = aba === 'texturas' ? texturaEscolhida : simboloAtual();
    const meio = Math.floor(tamanhoDoPincel / 2);
    for (let passoLinha = 0; passoLinha < tamanhoDoPincel; passoLinha++) {
      for (let passoColuna = 0; passoColuna < tamanhoDoPincel; passoColuna++) {
        const colunaPintada = coluna - meio + passoColuna;
        const linhaPintada = linha - meio + passoLinha;
        if (colunaPintada < 0 || colunaPintada >= quantidadeDeColunas || linhaPintada < 0 || linhaPintada >= quantidadeDeLinhas) continue;
        if (camada[linhaPintada][colunaPintada] === simbolo) continue;
        camada[linhaPintada][colunaPintada] = simbolo;
        traco.mudou = true;
      }
    }
  }

  // Pinta do último quadradinho até o novo (sem pular quadradinhos se o dedo andar rápido)
  function pintarAte(xNaTela, yNaTela) {
    const [colunaComFracao, linhaComFracao] = converterParaGrade(xNaTela, yNaTela);
    const coluna = Math.floor(colunaComFracao);
    const linha = Math.floor(linhaComFracao);
    const passos = Math.max(1, Math.abs(coluna - traco.ultimaColuna), Math.abs(linha - traco.ultimaLinha));
    for (let i = 1; i <= passos; i++) {
      pintarEm(Math.round(traco.ultimaColuna + ((coluna - traco.ultimaColuna) * i) / passos), Math.round(traco.ultimaLinha + ((linha - traco.ultimaLinha) * i) / passos));
    }
    traco.ultimaColuna = coluna;
    traco.ultimaLinha = linha;
    desenhar();
  }

  // ---------- Pôr e apagar pontos ----------
  // Devolve um aviso se não deu (ou null)
  function mexerNosPontos(coluna, linha) {
    if (coluna < 0 || coluna >= quantidadeDeColunas || linha < 0 || linha >= quantidadeDeLinhas) return null;
    const contar = (tipo) => pontos.filter((ponto) => ponto[0] === tipo).length;
    const noQuadradinho = (ponto) => ponto[1] === coluna && ponto[2] === linha;
    if (pontoEscolhido === 'apagar') {
      const podeApagar = (ponto) => contar(ponto[0]) > (PONTOS_DE_JOGO[ponto[0]].minimo || 0);
      const alvo = pontos.find((ponto) => noQuadradinho(ponto) && podeApagar(ponto));
      if (!alvo) return pontos.some(noQuadradinho) ? 'Esse ponto não pode sumir (o mapa precisa dele).' : null;
      pontos.splice(pontos.indexOf(alvo), 1);
      return '';
    }
    const regra = PONTOS_DE_JOGO[pontoEscolhido];
    if (regra.unico) {
      const unico = pontos.find((ponto) => ponto[0] === pontoEscolhido);
      unico[1] = coluna;
      unico[2] = linha;
      return '';
    }
    if (pontos.some((ponto) => noQuadradinho(ponto) && ponto[0] === pontoEscolhido)) return null;
    if (contar(pontoEscolhido) >= regra.maximo) return 'Máximo de ' + regra.maximo + ' (' + regra.nome + ').';
    pontos.push([pontoEscolhido, coluna, linha]);
    return '';
  }

  function guardarMudancas() {
    const mapa = copiarMapa();
    guardarMapa(ID_DO_MAPA_DO_CERRADO, mapa.linhas, mapa.pontos, mapa.texturas);
    aoMudarOMapa(ID_DO_MAPA_DO_CERRADO);
  }

  function lembrarParaDesfazer(copia) {
    historico.push(copia);
    if (historico.length > QUANTIDADE_MAXIMA_DE_DESFAZER) historico.shift();
  }

  // ---------- Dedos na tela ----------
  const posicaoNoCanvas = (evento) => {
    const retangulo = canvas.getBoundingClientRect();
    // Largura e altura com proporções próprias (a imagem pode estar esticada só num sentido)
    return [
      (evento.clientX - retangulo.left) * (canvas.width / retangulo.width),
      (evento.clientY - retangulo.top) * (canvas.height / retangulo.height),
    ];
  };
  const medirGestoDeDoisDedos = () => {
    const [primeiro, segundo] = [...dedos.values()];
    return { distancia: Math.hypot(primeiro[0] - segundo[0], primeiro[1] - segundo[1]), meioX: (primeiro[0] + segundo[0]) / 2, meioY: (primeiro[1] + segundo[1]) / 2 };
  };

  canvas.addEventListener('pointerdown', (evento) => {
    canvas.setPointerCapture(evento.pointerId);
    const posicao = posicaoNoCanvas(evento);
    dedos.set(evento.pointerId, posicao);
    if (dedos.size === 1 && !estaNoModoMover) {
      const [coluna, linha] = converterParaGrade(...posicao).map(Math.floor);
      traco = { copiaAntes: copiarMapa(), mudou: false, ultimaColuna: coluna, ultimaLinha: linha, inicioX: posicao[0], inicioY: posicao[1], andou: false };
      if (aba !== 'pontos') pintarAte(...posicao); // pontos: só ao soltar (é um toque)
    } else if (dedos.size === 2) {
      // O segundo dedo chegou: era para mover/zoom, não para pintar. Desfaz o começo do traço.
      if (traco) {
        if (traco.mudou) usarMapa(traco.copiaAntes);
        traco = null;
        desenhar();
      }
      gestoDeDoisDedos = medirGestoDeDoisDedos();
    }
  });

  canvas.addEventListener('pointermove', (evento) => {
    if (!dedos.has(evento.pointerId)) return;
    const anterior = dedos.get(evento.pointerId);
    const atual = posicaoNoCanvas(evento);
    dedos.set(evento.pointerId, atual);
    if (dedos.size >= 2 && gestoDeDoisDedos) {
      const gesto = medirGestoDeDoisDedos();
      // Zoom em volta do meio dos dedos, e arrasto pelo meio dos dedos
      const [colunaNoMeio, linhaNoMeio] = converterParaGrade(gestoDeDoisDedos.meioX, gestoDeDoisDedos.meioY);
      escala = Math.min(ESCALA_MAXIMA, Math.max(ESCALA_MINIMA, escala * (gesto.distancia / Math.max(1, gestoDeDoisDedos.distancia))));
      centroColuna = colunaNoMeio - (gesto.meioX - canvas.width / 2) / escala;
      centroLinha = linhaNoMeio - (gesto.meioY - canvas.height / 2) / escala;
      gestoDeDoisDedos = gesto;
      desenhar();
    } else if (dedos.size === 1 && traco) {
      if (Math.hypot(atual[0] - traco.inicioX, atual[1] - traco.inicioY) > DISTANCIA_MAXIMA_DE_UM_TOQUE) traco.andou = true;
      if (aba !== 'pontos') pintarAte(...atual);
    } else if (dedos.size === 1 && estaNoModoMover) {
      centroColuna -= (atual[0] - anterior[0]) / escala;
      centroLinha -= (atual[1] - anterior[1]) / escala;
      desenhar();
    }
  });

  const soltarDedo = (evento) => {
    if (!dedos.delete(evento.pointerId)) return;
    if (dedos.size < 2) gestoDeDoisDedos = null;
    if (dedos.size === 0 && traco) {
      if (aba === 'pontos' && !traco.andou && evento.type === 'pointerup') {
        const [coluna, linha] = converterParaGrade(traco.inicioX, traco.inicioY).map(Math.floor);
        const aviso = mexerNosPontos(coluna, linha);
        if (aviso === '') traco.mudou = true;
        else if (aviso) dica.textContent = aviso;
        desenhar();
      }
      if (traco.mudou) {
        lembrarParaDesfazer(traco.copiaAntes);
        guardarMudancas();
      }
      traco = null;
    }
  };
  canvas.addEventListener('pointerup', soltarDedo);
  canvas.addEventListener('pointercancel', soltarDedo);

  // ---------- Texto do mapa (copiar e colar) ----------
  const escreverTexto = () => {
    const mapa = copiarMapa();
    const temTextura = mapa.texturas.some((linha) => [...linha].some((simbolo) => simbolo !== SIMBOLO_SEM_TEXTURA));
    return mapa.linhas.join('\n') + '\npontos:\n' + mapa.pontos.map((ponto) => ponto.join(' ')).join('\n') +
      (temTextura ? '\ntexturas:\n' + mapa.texturas.join('\n') : '');
  };
  // Devolve { linhas, pontos, texturas } ou null se o texto não for um mapa válido.
  // Partes que faltarem (sem "pontos:" ou sem "texturas:") ficam como estão agora.
  const lerTexto = (texto) => {
    const todas = texto.split('\n').map((linha) => linha.trim().replace(/^['"]|['"],?$/g, '')).filter((linha) => linha.length > 0);
    // Separa as partes pelos títulos "pontos:" e "texturas:" (em qualquer ordem)
    const partes = { blocos: [] };
    let parteAtual = 'blocos';
    for (const linha of todas) {
      if (linha === 'pontos:' || linha === 'texturas:') {
        parteAtual = linha.slice(0, -1);
        partes[parteAtual] = [];
      } else {
        partes[parteAtual].push(linha);
      }
    }
    const atual = copiarMapa();
    const novosPontos = partes.pontos
      ? partes.pontos.map((linha) => linha.split(/\s+/)).map(([tipo, coluna, linha]) => [tipo, Number(coluna), Number(linha)])
      : atual.pontos;
    const novasTexturas = partes.texturas || atual.texturas;
    if (!validarLinhas(partes.blocos, quantidadeDeColunas, quantidadeDeLinhas) || !validarPontos(novosPontos, quantidadeDeColunas, quantidadeDeLinhas) ||
      !validarTexturas(novasTexturas, quantidadeDeColunas, quantidadeDeLinhas)) return null;
    return { linhas: partes.blocos, pontos: novosPontos, texturas: novasTexturas };
  };

  // ---------- Botões ----------
  function mostrarAvisoDoMais(texto) {
    avisoDoMais.textContent = texto;
  }
  const acoes = {
    voltar: () => aoVoltar(),
    testar: () => aoTestar(),
    desfazer: () => {
      if (historico.length === 0) return;
      usarMapa(historico.pop());
      guardarMudancas();
      desenhar();
    },
    modo: () => {
      estaNoModoMover = !estaNoModoMover;
      atualizarBotoes();
    },
    pincel: () => {
      tamanhoDoPincel = (tamanhoDoPincel % 3) + 1; // 1×1 → 2×2 → 3×3 → 1×1
      atualizarBotoes();
    },
    abaBlocos: () => { aba = 'blocos'; estaNoModoMover = false; atualizarBotoes(); },
    abaPontos: () => { aba = 'pontos'; estaNoModoMover = false; atualizarBotoes(); },
    abaTexturas: () => { aba = 'texturas'; estaNoModoMover = false; atualizarBotoes(); },
    aproximar: () => { escala = Math.min(ESCALA_MAXIMA, escala * 1.5); desenhar(); },
    afastar: () => { escala = Math.max(ESCALA_MINIMA, escala / 1.5); desenhar(); },
    enquadrar: () => { enquadrarTudo(); desenhar(); },
    mais: () => {
      caixaDeTexto.value = escreverTexto();
      mostrarAvisoDoMais('');
      mais.hidden = false;
    },
    fecharMais: () => { mais.hidden = true; },
    copiar: async () => {
      caixaDeTexto.value = escreverTexto();
      try {
        await navigator.clipboard.writeText(caixaDeTexto.value);
        mostrarAvisoDoMais('Copiado! Cole no GitHub ou mande para o Claude.');
      } catch {
        caixaDeTexto.select();
        mostrarAvisoDoMais('Não deu para copiar sozinho: o texto está selecionado, copie pelo menu do celular.');
      }
    },
    usarTexto: () => {
      const mapa = lerTexto(caixaDeTexto.value);
      if (!mapa) {
        mostrarAvisoDoMais('Texto inválido: precisa de ' + quantidadeDeLinhas + ' linhas de ' + quantidadeDeColunas + ' símbolos (0 a 9, ^ > v <, c, . e ~) e, nos pontos, 1 início, 1 Capelobo e pelo menos 1 seriema.');
        return;
      }
      lembrarParaDesfazer(copiarMapa());
      usarMapa(mapa);
      guardarMudancas();
      desenhar();
      mostrarAvisoDoMais('Mapa trocado pelo texto.');
    },
    original: () => {
      if (!window.confirm('Voltar ao mapa original? (dá para desfazer)')) return;
      lembrarParaDesfazer(copiarMapa());
      apagarMapaEditado(ID_DO_MAPA_DO_CERRADO);
      aoMudarOMapa(ID_DO_MAPA_DO_CERRADO);
      usarMapa(MAPA_ORIGINAL_DO_CERRADO);
      desenhar();
      mostrarAvisoDoMais('Voltou ao original.');
    },
  };
  painel.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-acao]');
    if (botao && acoes[botao.dataset.acao]) acoes[botao.dataset.acao]();
  });
  // O canvas muda de tamanho com a tela e com o resto do painel (aba de pontos, dica maior):
  // redesenha na hora no tamanho novo
  new ResizeObserver(() => {
    if (painel.hidden) return;
    desenhar();
  }).observe(canvas);

  let jaEnquadrou = false;
  return {
    cena,
    camera,
    usaJoystick: false,
    entrar() {
      definirJoystickHabilitado(false);
      painel.hidden = false;
      mais.hidden = true;
      usarMapa(lerMapaDoCerrado());
      ajustarCanvas();
      if (!jaEnquadrou) {
        enquadrarTudo();
        jaEnquadrou = true;
      }
      atualizarBotoes();
      desenhar();
    },
    sair() {
      painel.hidden = true;
      dedos.clear();
      traco = null;
    },
    atualizar() {},
  };
}
