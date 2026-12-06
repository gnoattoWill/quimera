// Editor de mapa (etapa 18): vista de cima do mapa do Cerrado, em quadradinhos de 1 m.
// Escolha um bloco embaixo e passe o dedo nos quadradinhos para pintar.
// - Dois dedos: arrastam e dão zoom (pinça). No modo "Mover", um dedo só arrasta.
// - Rampa: tocar de novo no botão da rampa gira a seta (a seta aponta para onde ela sobe).
// - Cada traço é guardado no celular na hora (mapasEditados.js); Desfazer volta o último traço.
// - Testar: entra no mapa para andar nele; "Voltar ao editor" volta para cá.
// - Mais: copiar o texto do mapa (para colar no GitHub ou mandar), colar um texto, ou voltar ao original.
// Os pontos de jogo (início, seriemas, coleta e Capelobo) aparecem como marcas, mas ainda não
// são editáveis.
import * as THREE from 'three';
import { definirJoystickHabilitado } from './entrada.js';
import { BLOCOS, SIMBOLO_DA_RAMPA, validarLinhas } from './gradeDoMapa.js';
import { GRADE_PADRAO_DO_CERRADO } from './gradePadraoDoCerrado.js';
import { guardarLinhasDoMapa, apagarMapaEditado } from './mapasEditados.js';
import { ID_DO_MAPA_DO_CERRADO, PONTOS_DO_CERRADO, lerLinhasDoCerrado } from './mapaDoCerrado.js';

const QUANTIDADE_MAXIMA_DE_DESFAZER = 40;
const ESCALA_MINIMA = 3; // pixels por quadradinho
const ESCALA_MAXIMA = 60;
const TAMANHO_DA_AREA = 16; // linhas mais grossas a cada 16 quadradinhos (as 16 áreas)
const ESCALA_PARA_MOSTRAR_DETALHES = 11; // números das plataformas e setas grandes

// Cores da vista de cima (parecidas com as do 3D)
const CORES_DOS_BLOCOS = {
  0: '#7e5234', 1: '#8a7a3a', 2: '#9a8a46', 3: '#b8a85c',
  '#': '#a08e7e', '^': '#b08a58', '>': '#b08a58', v: '#b08a58', '<': '#b08a58', c: '#3a2838',
};
const CORES_DA_COLETA = { sucata: '#e0b040', ervaMedicinal: '#60c050', fungoDeArvore: '#ff8a30' };
const SETAS = ['↑', '→', '↓', '←'];

// Botões da paleta: símbolo (a rampa troca conforme a direção) e nome curto
const PALETA = [
  { simbolo: '0', rotulo: 'Chão' },
  { simbolo: '1', rotulo: 'Plat. 1' },
  { simbolo: '2', rotulo: 'Plat. 2' },
  { simbolo: '3', rotulo: 'Plat. 3' },
  { simbolo: '#', rotulo: 'Parede' },
  { simbolo: 'rampa', rotulo: 'Rampa' },
  { simbolo: 'c', rotulo: 'Caverna' },
];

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
    <div class="paletaDoEditor"></div>
    <div class="maisDoEditor" hidden>
      <p>Texto do mapa (64 linhas de 64 símbolos):</p>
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
  const paleta = painel.querySelector('.paletaDoEditor');
  const mais = painel.querySelector('.maisDoEditor');
  const caixaDeTexto = mais.querySelector('textarea');
  const avisoDoMais = mais.querySelector('.avisoDoMais');

  // ---------- Estado ----------
  const quantidadeDeLinhas = GRADE_PADRAO_DO_CERRADO.length;
  const quantidadeDeColunas = GRADE_PADRAO_DO_CERRADO[0].length;
  let linhas = []; // matriz de símbolos (linha → coluna)
  let simboloEscolhido = '#';
  let direcaoDaRampa = 0;
  let tamanhoDoPincel = 1;
  let estaNoModoMover = false;
  const historico = []; // cópias do mapa antes de cada traço (para desfazer)
  // Vista: quantos pixels tem um quadradinho e qual ponto da grade fica no meio do canvas
  let escala = 6;
  let centroColuna = quantidadeDeColunas / 2;
  let centroLinha = quantidadeDeLinhas / 2;
  // Dedos na tela e o traço em andamento
  const dedos = new Map();
  let traco = null; // { copiaAntes, mudou, ultimaColuna, ultimaLinha }
  let gestoDeDoisDedos = null; // { distancia, meioX, meioY }

  const copiarLinhas = () => linhas.map((linha) => linha.join(''));
  const simboloAtual = () => (simboloEscolhido === 'rampa' ? SIMBOLO_DA_RAMPA[direcaoDaRampa] : simboloEscolhido);

  // ---------- Paleta ----------
  const botoesDaPaleta = PALETA.map((item) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.addEventListener('click', () => {
      if (item.simbolo === 'rampa' && simboloEscolhido === 'rampa') direcaoDaRampa = (direcaoDaRampa + 1) % 4; // gira a seta
      simboloEscolhido = item.simbolo;
      estaNoModoMover = false;
      atualizarBotoes();
    });
    paleta.appendChild(botao);
    return { botao, item };
  });

  function atualizarBotoes() {
    for (const { botao, item } of botoesDaPaleta) {
      const simbolo = item.simbolo === 'rampa' ? SIMBOLO_DA_RAMPA[direcaoDaRampa] : item.simbolo;
      botao.innerHTML = `<span class="amostraDoBloco" style="background:${CORES_DOS_BLOCOS[simbolo]}">${item.simbolo === 'rampa' ? SETAS[direcaoDaRampa] : ''}</span>${item.rotulo}`;
      botao.classList.toggle('escolhido', !estaNoModoMover && item.simbolo === simboloEscolhido);
    }
    botaoDoModo.textContent = estaNoModoMover ? '✋ Mover' : '✏️ Pintar';
    botaoDoPincel.textContent = 'Pincel ' + tamanhoDoPincel + '×' + tamanhoDoPincel;
    const nome = BLOCOS[simboloAtual()].nome;
    dica.textContent = estaNoModoMover
      ? 'Arraste para mover a vista. Dois dedos: zoom.'
      : 'Pintando: ' + nome + (simboloEscolhido === 'rampa' ? ' (sobe para ' + ['o norte', 'o leste', 'o sul', 'o oeste'][direcaoDaRampa] + '; toque de novo para girar)' : '') + '. Dois dedos: mover e zoom.';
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

  // Coordenada do mundo (metros) → pixels do canvas
  const xNaTelaDoMundo = (x) => canvas.width / 2 + (x + quantidadeDeColunas / 2 - centroColuna) * escala;
  const yNaTelaDoMundo = (z) => canvas.height / 2 + (z + quantidadeDeLinhas / 2 - centroLinha) * escala;

  function desenhar() {
    contexto.fillStyle = '#1c3434'; // água em volta da ilha
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    const origemX = canvas.width / 2 - centroColuna * escala;
    const origemY = canvas.height / 2 - centroLinha * escala;
    const mostrarDetalhes = escala >= ESCALA_PARA_MOSTRAR_DETALHES;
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
        contexto.fillStyle = CORES_DOS_BLOCOS[simbolo];
        contexto.fillRect(x, y, escala + 0.5, escala + 0.5);
        if (simbolo === '#') {
          contexto.fillStyle = '#6e5a52'; // sombra embaixo: parece um bloco alto
          contexto.fillRect(x, y + escala * 0.75, escala + 0.5, escala * 0.25 + 0.5);
        }
        const direcao = SIMBOLO_DA_RAMPA.indexOf(simbolo);
        if (direcao >= 0 && escala >= 5) {
          contexto.fillStyle = '#4a3020';
          contexto.fillText(SETAS[direcao], x + escala / 2, y + escala / 2);
        } else if (mostrarDetalhes && (simbolo === '1' || simbolo === '2' || simbolo === '3')) {
          contexto.fillStyle = 'rgba(40, 30, 10, 0.55)';
          contexto.fillText(simbolo, x + escala / 2, y + escala / 2);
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
    desenharPontosDeJogo();
  }

  // Marcas dos pontos de jogo (não editáveis por enquanto)
  function desenharMarca(x, z, cor, raio, letra) {
    contexto.beginPath();
    contexto.arc(xNaTelaDoMundo(x), yNaTelaDoMundo(z), raio, 0, Math.PI * 2);
    contexto.fillStyle = cor;
    contexto.fill();
    contexto.lineWidth = Math.max(1, raio * 0.25);
    contexto.strokeStyle = '#111';
    contexto.stroke();
    if (letra && raio >= 7) {
      contexto.fillStyle = '#111';
      contexto.font = 'bold ' + Math.round(raio * 1.2) + 'px sans-serif';
      contexto.fillText(letra, xNaTelaDoMundo(x), yNaTelaDoMundo(z) + 1);
    }
  }
  function desenharPontosDeJogo() {
    const raioPequeno = Math.max(2.5, escala * 0.35);
    for (const [tipo, x, z] of PONTOS_DO_CERRADO.coleta) desenharMarca(x, z, CORES_DA_COLETA[tipo], raioPequeno);
    for (const [x, z] of PONTOS_DO_CERRADO.seriemas) desenharMarca(x, z, '#d8b890', raioPequeno, 'S');
    desenharMarca(PONTOS_DO_CERRADO.capelobo.x, PONTOS_DO_CERRADO.capelobo.z, '#e04040', Math.max(4, escala * 0.8), 'C');
    desenharMarca(PONTOS_DO_CERRADO.inicio.x, PONTOS_DO_CERRADO.inicio.z, '#50e080', Math.max(4, escala * 0.6), 'J');
  }

  // ---------- Pintar ----------
  function pintarEm(coluna, linha) {
    const simbolo = simboloAtual();
    const meio = Math.floor(tamanhoDoPincel / 2);
    for (let passoLinha = 0; passoLinha < tamanhoDoPincel; passoLinha++) {
      for (let passoColuna = 0; passoColuna < tamanhoDoPincel; passoColuna++) {
        const colunaPintada = coluna - meio + passoColuna;
        const linhaPintada = linha - meio + passoLinha;
        if (colunaPintada < 0 || colunaPintada >= quantidadeDeColunas || linhaPintada < 0 || linhaPintada >= quantidadeDeLinhas) continue;
        if (linhas[linhaPintada][colunaPintada] === simbolo) continue;
        linhas[linhaPintada][colunaPintada] = simbolo;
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

  function guardarMapa() {
    guardarLinhasDoMapa(ID_DO_MAPA_DO_CERRADO, copiarLinhas());
    aoMudarOMapa(ID_DO_MAPA_DO_CERRADO);
  }

  function lembrarParaDesfazer(copia) {
    historico.push(copia);
    if (historico.length > QUANTIDADE_MAXIMA_DE_DESFAZER) historico.shift();
  }

  // ---------- Dedos na tela ----------
  const posicaoNoCanvas = (evento) => {
    const retangulo = canvas.getBoundingClientRect();
    const proporcao = canvas.width / retangulo.width;
    return [(evento.clientX - retangulo.left) * proporcao, (evento.clientY - retangulo.top) * proporcao];
  };
  const medirGestoDeDoisDedos = () => {
    const [primeiro, segundo] = [...dedos.values()];
    return { distancia: Math.hypot(primeiro[0] - segundo[0], primeiro[1] - segundo[1]), meioX: (primeiro[0] + segundo[0]) / 2, meioY: (primeiro[1] + segundo[1]) / 2 };
  };

  canvas.addEventListener('pointerdown', (evento) => {
    canvas.setPointerCapture(evento.pointerId);
    dedos.set(evento.pointerId, posicaoNoCanvas(evento));
    if (dedos.size === 1 && !estaNoModoMover) {
      const [coluna, linha] = converterParaGrade(...dedos.get(evento.pointerId)).map(Math.floor);
      traco = { copiaAntes: copiarLinhas(), mudou: false, ultimaColuna: coluna, ultimaLinha: linha };
      pintarAte(...dedos.get(evento.pointerId));
    } else if (dedos.size === 2) {
      // O segundo dedo chegou: era para mover/zoom, não para pintar. Desfaz o começo do traço.
      if (traco) {
        if (traco.mudou) linhas = traco.copiaAntes.map((linha) => [...linha]);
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
      pintarAte(...atual);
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
      if (traco.mudou) {
        lembrarParaDesfazer(traco.copiaAntes);
        guardarMapa();
      }
      traco = null;
    }
  };
  canvas.addEventListener('pointerup', soltarDedo);
  canvas.addEventListener('pointercancel', soltarDedo);

  // ---------- Botões ----------
  function mostrarAvisoDoMais(texto) {
    avisoDoMais.textContent = texto;
  }
  const acoes = {
    voltar: () => aoVoltar(),
    testar: () => aoTestar(),
    desfazer: () => {
      if (historico.length === 0) return;
      linhas = historico.pop().map((linha) => [...linha]);
      guardarMapa();
      desenhar();
    },
    modo: () => {
      estaNoModoMover = !estaNoModoMover;
      atualizarBotoes();
    },
    pincel: () => {
      tamanhoDoPincel = tamanhoDoPincel === 1 ? 3 : 1;
      atualizarBotoes();
    },
    aproximar: () => { escala = Math.min(ESCALA_MAXIMA, escala * 1.5); desenhar(); },
    afastar: () => { escala = Math.max(ESCALA_MINIMA, escala / 1.5); desenhar(); },
    enquadrar: () => { enquadrarTudo(); desenhar(); },
    mais: () => {
      caixaDeTexto.value = copiarLinhas().join('\n');
      mostrarAvisoDoMais('');
      mais.hidden = false;
    },
    fecharMais: () => { mais.hidden = true; },
    copiar: async () => {
      caixaDeTexto.value = copiarLinhas().join('\n');
      try {
        await navigator.clipboard.writeText(caixaDeTexto.value);
        mostrarAvisoDoMais('Copiado! Cole no GitHub ou mande para o Claude.');
      } catch {
        caixaDeTexto.select();
        mostrarAvisoDoMais('Não deu para copiar sozinho: o texto está selecionado, copie pelo menu do celular.');
      }
    },
    usarTexto: () => {
      const novasLinhas = caixaDeTexto.value.split('\n').map((linha) => linha.trim().replace(/^['"]|['"],?$/g, '')).filter((linha) => linha.length > 0);
      if (!validarLinhas(novasLinhas, quantidadeDeColunas, quantidadeDeLinhas)) {
        mostrarAvisoDoMais('Texto inválido: precisa de ' + quantidadeDeLinhas + ' linhas de ' + quantidadeDeColunas + ' símbolos (0 1 2 3 # ^ > v < c).');
        return;
      }
      lembrarParaDesfazer(copiarLinhas());
      linhas = novasLinhas.map((linha) => [...linha]);
      guardarMapa();
      desenhar();
      mostrarAvisoDoMais('Mapa trocado pelo texto.');
    },
    original: () => {
      if (!window.confirm('Voltar ao mapa original? (dá para desfazer)')) return;
      lembrarParaDesfazer(copiarLinhas());
      apagarMapaEditado(ID_DO_MAPA_DO_CERRADO);
      aoMudarOMapa(ID_DO_MAPA_DO_CERRADO);
      linhas = GRADE_PADRAO_DO_CERRADO.map((linha) => [...linha]);
      desenhar();
      mostrarAvisoDoMais('Voltou ao original.');
    },
  };
  painel.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-acao]');
    if (botao && acoes[botao.dataset.acao]) acoes[botao.dataset.acao]();
  });
  const aoMudarOTamanhoDaTela = () => {
    if (painel.hidden) return;
    ajustarCanvas();
    desenhar();
  };
  window.addEventListener('resize', aoMudarOTamanhoDaTela);

  return {
    cena,
    camera,
    usaJoystick: false,
    entrar() {
      definirJoystickHabilitado(false);
      painel.hidden = false;
      mais.hidden = true;
      linhas = lerLinhasDoCerrado().map((linha) => [...linha]);
      ajustarCanvas();
      if (!this.jaEnquadrou) {
        enquadrarTudo();
        this.jaEnquadrou = true;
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
