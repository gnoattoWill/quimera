// Editor de mapa (etapas 18 e 19): vista de cima dos mapas feitos de grade (Cerrado e Caatinga), em quadradinhos de 1 m.
// Duas abas embaixo (as texturas saíram, decisão do dono):
// - Blocos: escolha um bloco e passe o dedo nos quadradinhos para pintar. Tocar de novo na
//   Plataforma troca o nível (1 a 9 m); tocar de novo na Rampa gira a seta (para onde sobe).
// - Pontos: toque num quadradinho para pôr o ponto escolhido (mob, chefe, coleta, decoração ou o
//   início do jogador). Só aparecem os pontos do bioma do mapa (biomas.js). Início e chefe são únicos: tocar muda eles de lugar. "Apagar" tira
//   os pontos do quadradinho tocado.
// Dois dedos: arrastam e dão zoom (pinça). No modo "Mover", um dedo só arrasta.
// Cada mudança é guardada no celular na hora (mapasEditados.js); Desfazer volta a última.
// Testar: entra no mapa para andar nele; "Voltar ao editor" volta para cá.
// Mais (⋯): copiar o texto do mapa (para colar no GitHub ou mandar), colar um texto, voltar ao
// original ou apagar o andar escolhido. "Detalhes do relevo" (versão 0.19.12): porcentagem de
// cada detalhe automático do mapa (capim, pedras, cipós, rocha torta...), em detalhesDoRelevo.js.
// Andares (etapa 19): a barra de andares troca o mapa editado (botão do mapa: Cerrado ou Caatinga)
// e o andar (▼ ▲; ▲ no andar mais alto cria um andar novo). Nos andares de cima, − e + mudam a
// base (a altura do andar) e os blocos são Vazio, Bloco (1 a 9 m acima da base), Rampa e Ponte.
// Os andares de baixo aparecem escurecidos por baixo, e os de cima, como uma sombra clara.
import * as THREE from 'three';
import { definirJoystickHabilitado } from './entrada.js';
import {
  BLOCOS, BLOCOS_DOS_ANDARES, SIMBOLOS_DA_AGUA_NO_ALTO, SIMBOLO_DA_RAMPA, SIMBOLO_VAZIO, SIMBOLO_DA_PONTE, PONTOS_DE_JOGO, NIVEL_MAXIMO_DAS_PLATAFORMAS,
  MAXIMO_DE_ANDARES, BASE_MAXIMA_DOS_ANDARES, validarPontos, criarLinhasVazias, PONTOS_DO_CERRADO,
} from './gradeDoMapa.js';
import { guardarMapa, apagarMapaEditado, lerMapa, conferirAndares } from './mapasEditados.js';
import { DETALHES_DO_RELEVO, PORCENTAGEM_MAXIMA, lerDetalhesDoRelevo, guardarDetalhesDoRelevo, apagarDetalhesDoRelevo } from './detalhesDoRelevo.js';
import { ID_DO_MAPA_DO_CERRADO, MAPA_ORIGINAL_DO_CERRADO } from './mapaDoCerrado.js';
import { ID_DO_MAPA_DA_CAATINGA, MAPA_ORIGINAL_DA_CAATINGA } from './mapaDaCaatinga.js';

// Mapas que dá para editar (o botão do mapa passa de um para o outro)
const MAPAS_EDITAVEIS = [
  { id: ID_DO_MAPA_DO_CERRADO, nome: 'Cerrado', original: MAPA_ORIGINAL_DO_CERRADO },
  { id: ID_DO_MAPA_DA_CAATINGA, nome: 'Caatinga', original: MAPA_ORIGINAL_DA_CAATINGA },
];
const COR_DA_PONTE = '#8a6038';
const DISTANCIA_ENTRE_ANDARES_NOVOS = 3; // metros: um andar novo fica 3 m acima do de baixo

const QUANTIDADE_MAXIMA_DE_DESFAZER = 40;
const ESCALA_MINIMA = 1.5; // pixels por quadradinho (o mapa inteiro cabe na tela)
const ESCALA_MAXIMA = 60;
const TAMANHO_DA_AREA = 16; // linhas mais grossas a cada 16 quadradinhos (as 16 áreas)
const ESCALA_PARA_MOSTRAR_DETALHES = 11; // números das plataformas
const DISTANCIA_MAXIMA_DE_UM_TOQUE = 12; // pixels: mais que isso é arrasto, não toque
// Apagar ponto: pega o ponto mais perto do dedo dentro deste raio (em quadradinhos), ou
// de RAIO_MINIMO_NA_TELA pixels, o que for maior (com o mapa longe, o quadradinho é pequeno)
const RAIO_PARA_APAGAR = 2;
const RAIO_MINIMO_NA_TELA_PARA_APAGAR = 36;

// Cores da vista de cima (parecidas com as do 3D)
const CAPIM_BAIXO = new THREE.Color(0x8a7a3a);
const CAPIM_ALTO = new THREE.Color(0xd8cc94);
const CORES_DOS_BLOCOS = {
  0: '#7e5234', '^': '#b08a58', '>': '#b08a58', v: '#b08a58', '<': '#b08a58', c: '#3a2838', '.': '#5aa89a', '~': '#24606a',
  '=': COR_DA_PONTE, '-': 'rgba(0,0,0,0)',
};
for (let nivel = 1; nivel <= NIVEL_MAXIMO_DAS_PLATAFORMAS; nivel++) {
  CORES_DOS_BLOCOS[nivel] = '#' + CAPIM_BAIXO.clone().lerp(CAPIM_ALTO, (nivel - 1) / (NIVEL_MAXIMO_DAS_PLATAFORMAS - 1)).getHexString();
  // Água no alto: turquesa, mais clara quanto mais alta
  CORES_DOS_BLOCOS[SIMBOLOS_DA_AGUA_NO_ALTO[nivel - 1]] = '#' + new THREE.Color(0x5aa89a).lerp(new THREE.Color(0xa8f0e2), (nivel - 1) / (NIVEL_MAXIMO_DAS_PLATAFORMAS - 1)).getHexString();
}
const CORES_DOS_PONTOS = {
  inicio: '#50e080', capelobo: '#e04040', seriema: '#d8b890', sucata: '#e0b040', ervaMedicinal: '#60c050', fungoDeArvore: '#ff8a30',
  arvore: '#2f7a3a',
  cachorroDoMato: '#c87a3a', engrenagem: '#b0b0b8', pimentaDeCheiro: '#e03a2a', espinhoDeMandacaru: '#7ab05a',
  mandacaru: '#3a8a5a', moinho: '#8a5a3a', ruina: '#a89a88', mula: '#ff6a1a',
  ema: '#9a9284', gaviao: '#c8a070', teiu: '#e8e4d8', carcara: '#e85a2a', // versão 0.20.49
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
  { simbolo: 'aguaNoAlto', rotulo: 'Água no alto' }, // versão 0.20.12: rios no alto e cachoeiras
];
// Blocos dos andares de cima
const PALETA_DOS_ANDARES = [
  { simbolo: SIMBOLO_VAZIO, rotulo: 'Vazio' },
  { simbolo: 'plataforma', rotulo: 'Bloco' },
  { simbolo: 'rampa', rotulo: 'Rampa' },
  { simbolo: SIMBOLO_DA_PONTE, rotulo: 'Ponte' },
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
      <button type="button" data-acao="desfazer">Desfazer</button>
      <button type="button" data-acao="testar" class="botaoDeTestar">▶ Testar</button>
      <button type="button" data-acao="mais">⋯</button>
    </div>
    <div class="barraDosAndares">
      <button type="button" data-acao="trocarMapa"></button>
      <button type="button" data-acao="andarDeBaixo">▼</button>
      <span class="nomeDoAndar"></span>
      <button type="button" data-acao="andarDeCima">▲</button>
      <button type="button" data-acao="baixarBase">−1m</button>
      <button type="button" data-acao="subirBase">+1m</button>
    </div>
    <div class="dicaDoEditor"></div>
    <canvas class="canvasDoEditor"></canvas>
    <div class="ferramentasDoEditor">
      <button type="button" data-acao="modo"></button>
      <button type="button" data-acao="pincel"></button>
      <button type="button" data-acao="afastar">−</button>
      <button type="button" data-acao="aproximar">+</button>
      <button type="button" data-acao="enquadrar">Ver tudo</button>
    </div>
    <div class="abasDoEditor">
      <button type="button" data-acao="abaBlocos">Blocos</button>
      <button type="button" data-acao="abaPontos">Pontos</button>
    </div>
    <div class="paletaDoEditor"></div>
    <div class="maisDoEditor" hidden>
      <p>Texto do mapa: as linhas do andar 0 (um símbolo por quadradinho); depois de "pontos:", um ponto por linha (tipo coluna linha andar); e cada andar de cima (até 3) começa com "andar N base B:".</p>
      <textarea spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
      <div class="botoesDoMais">
        <button type="button" data-acao="copiar">Copiar texto</button>
        <button type="button" data-acao="usarTexto">Usar o texto colado</button>
        <button type="button" data-acao="original">Voltar ao original</button>
        <button type="button" data-acao="apagarAndar">Apagar este andar</button>
        <button type="button" data-acao="abrirDetalhes">Detalhes do relevo</button>
        <button type="button" data-acao="fecharMais">Fechar</button>
      </div>
      <p class="avisoDoMais"></p>
    </div>
    <div class="maisDoEditor detalhesDoEditor" hidden>
      <p class="tituloDosDetalhes"></p>
      <p>O que o jogo põe sozinho no mapa. 100% = o normal; 0% = nada. Vale ao testar ou entrar na missão.</p>
      <div class="listaDeDetalhes"></div>
      <div class="botoesDoMais">
        <button type="button" data-acao="detalhesPadrao">Tudo em 100%</button>
        <button type="button" data-acao="fecharDetalhes">Fechar</button>
      </div>
    </div>`;
  document.body.appendChild(painel);
  const canvas = painel.querySelector('.canvasDoEditor');
  const contexto = canvas.getContext('2d');
  const dica = painel.querySelector('.dicaDoEditor');
  const botaoDoModo = painel.querySelector('[data-acao="modo"]');
  const botaoDoPincel = painel.querySelector('[data-acao="pincel"]');
  const botaoDaAbaDeBlocos = painel.querySelector('[data-acao="abaBlocos"]');
  const botaoDaAbaDePontos = painel.querySelector('[data-acao="abaPontos"]');
  const paleta = painel.querySelector('.paletaDoEditor');
  const mais = painel.querySelector('.maisDoEditor');
  const caixaDeTexto = mais.querySelector('textarea');
  const painelDeDetalhes = painel.querySelector('.detalhesDoEditor');
  const listaDeDetalhes = painelDeDetalhes.querySelector('.listaDeDetalhes');
  // Uma linha por detalhe: nome, valor e o controle deslizante (de 0% a 200%, de 10 em 10)
  for (const { id, nome } of DETALHES_DO_RELEVO) {
    const linhaDoDetalhe = document.createElement('label');
    linhaDoDetalhe.className = 'linhaDoDetalhe';
    linhaDoDetalhe.innerHTML = `<span class="nomeDoDetalhe">${nome}</span><span class="valorDoDetalhe"></span>
      <input type="range" min="0" max="${PORCENTAGEM_MAXIMA}" step="10" data-detalhe="${id}">`;
    listaDeDetalhes.appendChild(linhaDoDetalhe);
  }
  // Mostra os valores guardados do mapa editado
  const mostrarDetalhes = () => {
    const detalhes = lerDetalhesDoRelevo(mapaEditado.id);
    painelDeDetalhes.querySelector('.tituloDosDetalhes').textContent = 'Detalhes do relevo · ' + mapaEditado.nome;
    for (const controle of listaDeDetalhes.querySelectorAll('input')) {
      const porcentagem = Math.round(detalhes[controle.dataset.detalhe] * 100);
      controle.value = porcentagem;
      controle.parentElement.querySelector('.valorDoDetalhe').textContent = porcentagem + '%';
    }
  };
  // Mexeu num controle: guarda na hora
  listaDeDetalhes.addEventListener('input', (evento) => {
    const controle = evento.target.closest('input');
    if (!controle) return;
    const detalhes = lerDetalhesDoRelevo(mapaEditado.id);
    detalhes[controle.dataset.detalhe] = Number(controle.value) / 100;
    guardarDetalhesDoRelevo(mapaEditado.id, detalhes);
    controle.parentElement.querySelector('.valorDoDetalhe').textContent = controle.value + '%';
  });
  const avisoDoMais = mais.querySelector('.avisoDoMais');
  const botaoDoMapa = painel.querySelector('[data-acao="trocarMapa"]');
  const nomeDoAndar = painel.querySelector('.nomeDoAndar');
  const botaoDoAndarDeBaixo = painel.querySelector('[data-acao="andarDeBaixo"]');
  const botaoDoAndarDeCima = painel.querySelector('[data-acao="andarDeCima"]');
  const botaoDeBaixarBase = painel.querySelector('[data-acao="baixarBase"]');
  const botaoDeSubirBase = painel.querySelector('[data-acao="subirBase"]');
  const botaoDeApagarAndar = painel.querySelector('[data-acao="apagarAndar"]');

  // ---------- Estado ----------
  let mapaEditado = MAPAS_EDITAVEIS[0];
  let quantidadeDeLinhas = 64;
  let quantidadeDeColunas = 64;
  let andares = []; // [{ base, linhas }] com matrizes de símbolos (linha → coluna)
  let andarAtual = 0;
  let linhas = []; // matriz de símbolos do andar escolhido (linha → coluna)
  let pontos = []; // [tipo, coluna, linha, andar]
  // Imagens dos outros andares (1 pixel por quadradinho), refeitas só quando muda o andar
  // ou o mapa todo (pintar o andar escolhido não muda os outros)
  const canvasDeBaixo = document.createElement('canvas');
  const canvasDeCima = document.createElement('canvas');
  let fantasmasEstaoVelhos = true;
  let aba = 'blocos'; // 'blocos' ou 'pontos'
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
    andares: andares.map((andar) => ({ base: andar.base, linhas: andar.linhas.map((linha) => linha.join('')) })),
    pontos: pontos.map((ponto) => ponto.slice()),
  });
  // Escolhe o andar que aparece e é pintado
  const escolherAndar = (numero) => {
    andarAtual = Math.max(0, Math.min(andares.length - 1, numero));
    linhas = andares[andarAtual].linhas;
    fantasmasEstaoVelhos = true;
  };
  // mapa: { andares: [{ base, linhas }], pontos }
  const usarMapa = (mapa) => {
    andares = mapa.andares.map((andar) => ({
      base: andar.base,
      linhas: andar.linhas.map((linha) => [...linha]),
    }));
    pontos = mapa.pontos.map(([tipo, coluna, linha, andar = 0]) => [tipo, coluna, linha, andar]);
    quantidadeDeLinhas = andares[0].linhas.length;
    quantidadeDeColunas = andares[0].linhas[0].length;
    escolherAndar(andarAtual);
  };
  const ehAndarDeCima = () => andarAtual > 0;
  const temChefe = () => mapaEditado.original.temChefe !== false;
  // Pontos do bioma do mapa (biomas.js); sem o chefe nos mapas sem chefe
  const pontosPermitidos = () => mapaEditado.original.pontosPermitidos || PONTOS_DO_CERRADO;
  const pontosDaPaleta = () => pontosPermitidos().filter((tipo) => !PONTOS_DE_JOGO[tipo].ehChefe || temChefe());
  const tipoDoMob = () => pontosPermitidos().find((tipo) => PONTOS_DE_JOGO[tipo].ehMob);
  const tipoDoChefe = () => pontosPermitidos().find((tipo) => PONTOS_DE_JOGO[tipo].ehChefe);
  const simboloAtual = () => {
    if (simboloEscolhido === 'rampa') return SIMBOLO_DA_RAMPA[direcaoDaRampa];
    if (simboloEscolhido === 'plataforma') return String(nivelDaPlataforma);
    if (simboloEscolhido === 'aguaNoAlto') return SIMBOLOS_DA_AGUA_NO_ALTO[nivelDaPlataforma - 1];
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
      if (item.simbolo === 'aguaNoAlto' && simboloEscolhido === 'aguaNoAlto') nivelDaPlataforma = (nivelDaPlataforma % NIVEL_MAXIMO_DAS_PLATAFORMAS) + 1;
      simboloEscolhido = item.simbolo;
    }),
  }));
  const botoesDosAndares = PALETA_DOS_ANDARES.map((item) => ({
    item,
    botao: criarBotaoDaPaleta(() => {
      if (item.simbolo === 'rampa' && simboloEscolhido === 'rampa') direcaoDaRampa = (direcaoDaRampa + 1) % 4;
      if (item.simbolo === 'plataforma' && simboloEscolhido === 'plataforma') nivelDaPlataforma = (nivelDaPlataforma % NIVEL_MAXIMO_DAS_PLATAFORMAS) + 1;
      simboloEscolhido = item.simbolo;
    }),
  }));
  const botoesDePontos = PALETA_DE_PONTOS.map((tipo) => ({ tipo, botao: criarBotaoDaPaleta(() => { pontoEscolhido = tipo; }) }));

  function atualizarBotoes() {
    botaoDaAbaDeBlocos.classList.toggle('escolhido', aba === 'blocos');
    botaoDaAbaDePontos.classList.toggle('escolhido', aba === 'pontos');
    if (aba === 'pontos') {
      // Só os pontos do bioma do mapa (sem o chefe nos mapas sem chefe)
      paleta.replaceChildren(...botoesDePontos.filter(({ tipo }) => tipo === 'apagar' || pontosDaPaleta().includes(tipo)).map(({ botao }) => botao));
      for (const { tipo, botao } of botoesDePontos) {
        const nome = tipo === 'apagar' ? 'Apagar' : PONTOS_DE_JOGO[tipo].nome;
        const amostra = tipo === 'apagar' ? '✕' : PONTOS_DE_JOGO[tipo].letra || '';
        botao.innerHTML = `<span class="amostraDoBloco redonda" style="background:${CORES_DOS_PONTOS[tipo] || '#555'}">${amostra}</span>${nome}`;
        botao.classList.toggle('escolhido', !estaNoModoMover && tipo === pontoEscolhido);
      }
    } else {
      // Andar 0: os blocos de sempre; andares de cima: vazio, bloco, rampa e ponte
      const botoes = ehAndarDeCima() ? botoesDosAndares : botoesDeBlocos;
      const simbolosQueValem = ehAndarDeCima() ? PALETA_DOS_ANDARES : PALETA_DE_BLOCOS;
      if (!simbolosQueValem.some((item) => item.simbolo === simboloEscolhido)) simboloEscolhido = 'plataforma';
      paleta.replaceChildren(...botoes.map(({ botao }) => botao));
      for (const { item, botao } of botoes) {
        let simbolo = item.simbolo;
        let marca = '';
        let rotulo = item.rotulo;
        if (simbolo === 'rampa') { simbolo = SIMBOLO_DA_RAMPA[direcaoDaRampa]; marca = SETAS[direcaoDaRampa]; }
        if (simbolo === 'plataforma') { simbolo = String(nivelDaPlataforma); marca = simbolo; rotulo += ' ' + nivelDaPlataforma + ' m'; }
        if (simbolo === 'aguaNoAlto') { simbolo = SIMBOLOS_DA_AGUA_NO_ALTO[nivelDaPlataforma - 1]; marca = String(nivelDaPlataforma); rotulo += ' ' + nivelDaPlataforma + ' m'; }
        if (simbolo === SIMBOLO_VAZIO) marca = '✕';
        const fundo = simbolo === SIMBOLO_VAZIO ? '#1a1210' : CORES_DOS_BLOCOS[simbolo];
        botao.innerHTML = `<span class="amostraDoBloco" style="background:${fundo}">${marca}</span>${rotulo}`;
        botao.classList.toggle('escolhido', !estaNoModoMover && item.simbolo === simboloEscolhido);
      }
    }
    // Barra dos andares
    const andar = andares[andarAtual];
    botaoDoMapa.textContent = 'Mapa: ' + mapaEditado.nome;
    nomeDoAndar.textContent = andarAtual === 0 ? 'Andar 0 · chão' : 'Andar ' + andarAtual + ' · base ' + andar.base + ' m';
    botaoDoAndarDeBaixo.disabled = andarAtual === 0;
    const ehOMaisAlto = andarAtual === andares.length - 1;
    botaoDoAndarDeCima.textContent = ehOMaisAlto && andares.length < MAXIMO_DE_ANDARES ? '＋' : '▲';
    botaoDoAndarDeCima.disabled = ehOMaisAlto && andares.length >= MAXIMO_DE_ANDARES;
    botaoDeBaixarBase.disabled = !ehAndarDeCima() || andar.base <= 1;
    botaoDeSubirBase.disabled = !ehAndarDeCima() || andar.base >= BASE_MAXIMA_DOS_ANDARES;
    botaoDeApagarAndar.disabled = !ehAndarDeCima();
    botaoDoModo.textContent = estaNoModoMover ? 'Mover' : (aba === 'pontos' ? 'Pôr' : 'Pintar');
    botaoDoPincel.textContent = 'Pincel ' + tamanhoDoPincel + '×' + tamanhoDoPincel;
    botaoDoPincel.disabled = aba === 'pontos';
    if (estaNoModoMover) {
      dica.textContent = 'Arraste para mover a vista. Dois dedos: zoom.';
    } else if (aba === 'pontos') {
      dica.textContent = pontoEscolhido === 'apagar'
        ? 'Toque perto de um ponto (ou passe o dedo) para apagar. O início' + (temChefe() ? ', o chefe' : '') + ' e o último ' + PONTOS_DE_JOGO[tipoDoMob()].nome.toLowerCase() + ' ficam.'
        : 'Toque no mapa para pôr: ' + PONTOS_DE_JOGO[pontoEscolhido].nome + (PONTOS_DE_JOGO[pontoEscolhido].unico ? ' (só um: muda de lugar)' : '') + '.';
    } else {
      const nome = (ehAndarDeCima() ? BLOCOS_DOS_ANDARES : BLOCOS)[simboloAtual()].nome;
      const extra = simboloEscolhido === 'rampa' ? ' (sobe para ' + ['o norte', 'o leste', 'o sul', 'o oeste'][direcaoDaRampa] + '; toque de novo para girar)'
        : simboloEscolhido === 'aguaNoAlto' ? ' (água rasa em cima da plataforma; degrau de 2 m ou mais vira cachoeira; toque de novo para subir)'
        : simboloEscolhido === 'plataforma' ? (ehAndarDeCima() ? ' (de ' + andar.base + ' a ' + (andar.base + nivelDaPlataforma) + ' m; toque de novo para subir)' : ' (toque de novo para subir o nível)')
          : simboloEscolhido === SIMBOLO_DA_PONTE ? ' (laje fina com o topo em ' + andar.base + ' m)' : '';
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

  // Cor (r, g, b de 0 a 255) de cada símbolo, para as imagens dos outros andares
  const coresEmNumeros = {};
  const lerCor = (simbolo) => {
    if (!coresEmNumeros[simbolo]) {
      const cor = new THREE.Color(CORES_DOS_BLOCOS[simbolo] || '#7e5234');
      coresEmNumeros[simbolo] = [cor.r * 255, cor.g * 255, cor.b * 255];
    }
    return coresEmNumeros[simbolo];
  };

  // Imagens dos outros andares: embaixo, o bloco mais alto dos andares de baixo, escurecido;
  // em cima, uma sombra clara onde houver bloco num andar de cima
  function refazerFantasmas() {
    fantasmasEstaoVelhos = false;
    for (const canvasDoFantasma of [canvasDeBaixo, canvasDeCima]) {
      canvasDoFantasma.width = quantidadeDeColunas;
      canvasDoFantasma.height = quantidadeDeLinhas;
    }
    const contextoDeBaixo = canvasDeBaixo.getContext('2d');
    const contextoDeCima = canvasDeCima.getContext('2d');
    const imagemDeBaixo = contextoDeBaixo.createImageData(quantidadeDeColunas, quantidadeDeLinhas);
    const imagemDeCima = contextoDeCima.createImageData(quantidadeDeColunas, quantidadeDeLinhas);
    for (let linha = 0; linha < quantidadeDeLinhas; linha++) {
      for (let coluna = 0; coluna < quantidadeDeColunas; coluna++) {
        const pixel = (linha * quantidadeDeColunas + coluna) * 4;
        let simbolo = andares[0].linhas[linha][coluna];
        for (let numero = 1; numero < andarAtual; numero++) {
          if (andares[numero].linhas[linha][coluna] !== SIMBOLO_VAZIO) simbolo = andares[numero].linhas[linha][coluna];
        }
        const [vermelho, verde, azul] = lerCor(simbolo);
        imagemDeBaixo.data.set([vermelho * 0.5, verde * 0.5, azul * 0.5, 255], pixel);
        let temEmCima = false;
        for (let numero = andarAtual + 1; numero < andares.length; numero++) {
          if (andares[numero].linhas[linha][coluna] !== SIMBOLO_VAZIO) temEmCima = true;
        }
        if (temEmCima) imagemDeCima.data.set([255, 240, 200, 80], pixel);
      }
    }
    contextoDeBaixo.putImageData(imagemDeBaixo, 0, 0);
    contextoDeCima.putImageData(imagemDeCima, 0, 0);
  }

  function desenhar() {
    if (fantasmasEstaoVelhos) refazerFantasmas();
    // O canvas muda de tamanho na tela (troca de aba, dica maior): a imagem acompanha, senão
    // ela fica esticada e o toque cai fora do lugar desenhado
    const proporcao = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(canvas.clientWidth * proporcao) || canvas.height !== Math.round(canvas.clientHeight * proporcao)) ajustarCanvas();
    contexto.fillStyle = '#24606a'; // mar em volta da ilha (a mesma cor da água funda)
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    const origemX = canvas.width / 2 - centroColuna * escala;
    const origemY = canvas.height / 2 - centroLinha * escala;
    const mostrarDetalhes = escala >= ESCALA_PARA_MOSTRAR_DETALHES;
    contexto.textAlign = 'center';
    contexto.textBaseline = 'middle';
    contexto.font = 'bold ' + Math.round(escala * 0.6) + 'px sans-serif';
    // Andar de cima: por baixo, os andares de baixo escurecidos (1 pixel por quadradinho, esticado)
    if (ehAndarDeCima()) {
      contexto.imageSmoothingEnabled = false;
      contexto.drawImage(canvasDeBaixo, origemX, origemY, quantidadeDeColunas * escala, quantidadeDeLinhas * escala);
    }
    for (let linha = 0; linha < quantidadeDeLinhas; linha++) {
      const y = origemY + linha * escala;
      if (y > canvas.height || y + escala < 0) continue;
      for (let coluna = 0; coluna < quantidadeDeColunas; coluna++) {
        const x = origemX + coluna * escala;
        if (x > canvas.width || x + escala < 0) continue;
        const simbolo = linhas[linha][coluna];
        if (simbolo === SIMBOLO_VAZIO) continue; // andar de cima: o ar deixa ver o de baixo
        contexto.fillStyle = CORES_DOS_BLOCOS[simbolo];
        contexto.fillRect(x, y, escala + 0.5, escala + 0.5);
        const direcao = SIMBOLO_DA_RAMPA.indexOf(simbolo);
        if (direcao >= 0 && escala >= 5) {
          contexto.fillStyle = '#4a3020';
          contexto.fillText(SETAS[direcao], x + escala / 2, y + escala / 2);
        } else if (mostrarDetalhes && simbolo >= '1' && simbolo <= '9') {
          contexto.fillStyle = 'rgba(40, 30, 10, 0.55)';
          contexto.fillText(simbolo, x + escala / 2, y + escala / 2);
        } else if (mostrarDetalhes && SIMBOLOS_DA_AGUA_NO_ALTO.includes(simbolo)) {
          contexto.fillStyle = 'rgba(20, 60, 70, 0.6)';
          contexto.fillText(String(SIMBOLOS_DA_AGUA_NO_ALTO.indexOf(simbolo) + 1), x + escala / 2, y + escala / 2);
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
    // Andares de cima: uma sombra clara por cima
    if (andarAtual < andares.length - 1) {
      contexto.imageSmoothingEnabled = false;
      contexto.drawImage(canvasDeCima, origemX, origemY, quantidadeDeColunas * escala, quantidadeDeLinhas * escala);
    }
    // Pontos de jogo (os únicos por cima, maiores); os de outros andares, apagadinhos
    const ordenados = pontos.slice().sort((a, b) => Number(Boolean(PONTOS_DE_JOGO[a[0]].unico)) - Number(Boolean(PONTOS_DE_JOGO[b[0]].unico)));
    for (const [tipo, coluna, linha, andarDoPonto] of ordenados) {
      contexto.globalAlpha = andarDoPonto === andarAtual ? 1 : 0.3;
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
    contexto.globalAlpha = 1;
  }

  // ---------- Pintar blocos ----------
  function pintarEm(coluna, linha) {
    const camada = linhas;
    const simbolo = simboloAtual();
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
    const noQuadradinho = (ponto) => ponto[1] === coluna && ponto[2] === linha && ponto[3] === andarAtual;
    if (pontoEscolhido === 'apagar') return apagarPontoPerto(coluna + 0.5, linha + 0.5);
    const regra = PONTOS_DE_JOGO[pontoEscolhido];
    if (PONTOS_DE_JOGO[pontoEscolhido].ehChefe && ehAndarDeCima()) return 'O chefe fica no andar 0 (ainda não sobe andares).';
    if (regra.unico) {
      const unico = pontos.find((ponto) => ponto[0] === pontoEscolhido);
      if (!unico) return null;
      unico[1] = coluna;
      unico[2] = linha;
      unico[3] = andarAtual;
      return '';
    }
    if (pontos.some((ponto) => noQuadradinho(ponto) && ponto[0] === pontoEscolhido)) return null;
    if (contar(pontoEscolhido) >= regra.maximo) return 'Máximo de ' + regra.maximo + ' (' + regra.nome + ').';
    pontos.push([pontoEscolhido, coluna, linha, andarAtual]);
    return '';
  }

  // Apaga o ponto (do andar escolhido) mais perto de (coluna, linha), que podem ser quebrados.
  // Devolve '' se apagou, um aviso se o ponto mais perto não pode sumir, ou null se não há nada perto.
  function apagarPontoPerto(coluna, linha) {
    const contar = (tipo) => pontos.filter((ponto) => ponto[0] === tipo).length;
    const raio = Math.max(RAIO_PARA_APAGAR, RAIO_MINIMO_NA_TELA_PARA_APAGAR / escala);
    let maisPerto = null;
    let menorDistancia = raio;
    for (const ponto of pontos) {
      if (ponto[3] !== andarAtual) continue;
      const distancia = Math.hypot(ponto[1] + 0.5 - coluna, ponto[2] + 0.5 - linha);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        maisPerto = ponto;
      }
    }
    if (!maisPerto) return null;
    if (contar(maisPerto[0]) <= (PONTOS_DE_JOGO[maisPerto[0]].minimo || 0)) return 'Esse ponto não pode sumir (o mapa precisa dele).';
    pontos.splice(pontos.indexOf(maisPerto), 1);
    return '';
  }

  // Apagando com o dedo andando: apaga tudo o que o dedo passar perto
  function apagarNoArrasto(posicaoX, posicaoY) {
    const [coluna, linha] = converterParaGrade(posicaoX, posicaoY);
    if (apagarPontoPerto(coluna, linha) === '') {
      traco.mudou = true;
      desenhar();
    }
  }

  function guardarMudancas() {
    const mapa = copiarMapa();
    guardarMapa(mapaEditado.id, mapa.andares, mapa.pontos, mapaEditado.original.versaoDoDesenho);
    aoMudarOMapa(mapaEditado.id);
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
      else if (pontoEscolhido === 'apagar' && traco.andou) apagarNoArrasto(...atual);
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
        const [colunaExata, linhaExata] = converterParaGrade(traco.inicioX, traco.inicioY);
        // Apagar usa a posição exata do dedo (o ponto mais perto); pôr usa o quadradinho
        const aviso = pontoEscolhido === 'apagar'
          ? apagarPontoPerto(colunaExata, linhaExata)
          : mexerNosPontos(Math.floor(colunaExata), Math.floor(linhaExata));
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
    const [andarZero, ...deCima] = mapa.andares;
    let texto = andarZero.linhas.join('\n') + '\npontos:\n' +
      mapa.pontos.map(([tipo, coluna, linha, andar]) => [tipo, coluna, linha, ...(andar ? [andar] : [])].join(' ')).join('\n');
    deCima.forEach((andar, posicao) => {
      texto += '\nandar ' + (posicao + 1) + ' base ' + andar.base + ':\n' + andar.linhas.join('\n');
    });
    return texto;
  };
  // Devolve { andares, pontos } ou null se o texto não for um mapa válido.
  // Sem "pontos:", ficam os pontos de agora. Partes de texturas (de textos antigos) são ignoradas.
  const lerTexto = (texto) => {
    const todas = texto.split('\n').map((linha) => linha.trim().replace(/^['"]|['"],?$/g, '')).filter((linha) => linha.length > 0);
    // Separa as partes pelos títulos
    const blocosPorAndar = [[]];
    const bases = [0];
    let pontosDoTexto = null;
    let parteAtual = blocosPorAndar[0];
    for (const linha of todas) {
      const tituloDoAndar = linha.match(/^andar (\d+) base ([\d.]+):$/);
      if (linha === 'pontos:') {
        pontosDoTexto = [];
        parteAtual = pontosDoTexto;
      } else if (linha === 'texturas:' || /^texturas do andar \d+:$/.test(linha)) {
        parteAtual = []; // ignorada
      } else if (tituloDoAndar) {
        const numero = Number(tituloDoAndar[1]);
        if (numero !== blocosPorAndar.length || numero >= MAXIMO_DE_ANDARES) return null; // fora de ordem ou andares demais
        blocosPorAndar.push([]);
        bases.push(Number(tituloDoAndar[2]));
        parteAtual = blocosPorAndar[numero];
      } else {
        parteAtual.push(linha);
      }
    }
    const colunas = blocosPorAndar[0][0]?.length;
    const quantidade = blocosPorAndar[0].length;
    if (colunas !== quantidadeDeColunas || quantidade !== quantidadeDeLinhas) return null;
    const novosAndares = conferirAndares(blocosPorAndar.map((linhasDoAndar, numero) => ({ base: bases[numero], linhas: linhasDoAndar })), colunas, quantidade);
    const novosPontos = pontosDoTexto
      ? pontosDoTexto.map((linha) => linha.split(/\s+/)).map(([tipo, coluna, linha, andar = '0']) => [tipo, Number(coluna), Number(linha), Number(andar)])
      : copiarMapa().pontos;
    if (!novosAndares || !validarPontos(novosPontos, colunas, quantidade, novosAndares.length, temChefe(), pontosPermitidos())) return null;
    return { andares: novosAndares, pontos: novosPontos };
  };

  // ---------- Andares e mapas ----------
  function mudarDeMapa(proximo) {
    mapaEditado = proximo;
    historico.length = 0;
    andarAtual = 0;
    // O ponto escolhido pode não existir no bioma do outro mapa: volta para o mob dele
    if (pontoEscolhido !== 'apagar' && !pontosDaPaleta().includes(pontoEscolhido)) pontoEscolhido = tipoDoMob();
    usarMapa(lerMapa(mapaEditado.id, mapaEditado.original));
    ajustarCanvas();
    enquadrarTudo();
    atualizarBotoes();
    desenhar();
  }

  function criarAndarNovo() {
    lembrarParaDesfazer(copiarMapa());
    const baseDoNovo = Math.min(BASE_MAXIMA_DOS_ANDARES, (andares[andares.length - 1].base || 0) + DISTANCIA_ENTRE_ANDARES_NOVOS);
    andares.push({
      base: Math.max(1, baseDoNovo),
      linhas: criarLinhasVazias(quantidadeDeColunas, quantidadeDeLinhas).map((linha) => [...linha]),
    });
    escolherAndar(andares.length - 1);
    guardarMudancas();
  }

  // Apaga o andar escolhido: os pontos dele que o mapa precisa descem para o andar 0
  function apagarAndarAtual() {
    if (!ehAndarDeCima()) return;
    lembrarParaDesfazer(copiarMapa());
    const apagado = andarAtual;
    andares.splice(apagado, 1);
    pontos = pontos.filter((ponto) => ponto[3] !== apagado || PONTOS_DE_JOGO[ponto[0]].unico || pontos.filter((outro) => outro[0] === ponto[0]).length <= (PONTOS_DE_JOGO[ponto[0]].minimo || 0));
    for (const ponto of pontos) {
      if (ponto[3] === apagado) ponto[3] = 0;
      else if (ponto[3] > apagado) ponto[3] -= 1;
    }
    escolherAndar(apagado - 1);
    guardarMudancas();
  }

  function mudarBase(passo) {
    if (!ehAndarDeCima()) return;
    const andar = andares[andarAtual];
    const novaBase = Math.max(1, Math.min(BASE_MAXIMA_DOS_ANDARES, andar.base + passo));
    if (novaBase === andar.base) return;
    lembrarParaDesfazer(copiarMapa());
    andar.base = novaBase;
    guardarMudancas();
  }

  // ---------- Botões ----------
  function mostrarAvisoDoMais(texto) {
    avisoDoMais.textContent = texto;
  }
  const acoes = {
    voltar: () => aoVoltar(),
    testar: () => aoTestar(mapaEditado.id),
    desfazer: () => {
      if (historico.length === 0) return;
      usarMapa(historico.pop());
      guardarMudancas();
      atualizarBotoes();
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
    aproximar: () => { escala = Math.min(ESCALA_MAXIMA, escala * 1.5); desenhar(); },
    afastar: () => { escala = Math.max(ESCALA_MINIMA, escala / 1.5); desenhar(); },
    enquadrar: () => { enquadrarTudo(); desenhar(); },
    mais: () => {
      caixaDeTexto.value = escreverTexto();
      mostrarAvisoDoMais('');
      mais.hidden = false;
    },
    fecharMais: () => { mais.hidden = true; },
    abrirDetalhes: () => {
      mostrarDetalhes();
      mais.hidden = true;
      painelDeDetalhes.hidden = false;
    },
    fecharDetalhes: () => { painelDeDetalhes.hidden = true; },
    detalhesPadrao: () => {
      apagarDetalhesDoRelevo(mapaEditado.id);
      mostrarDetalhes();
    },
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
        mostrarAvisoDoMais('Texto inválido: precisa de ' + quantidadeDeLinhas + ' linhas de ' + quantidadeDeColunas + ' símbolos em cada andar (andar 0: 0 a 9, ^ > v <, c, . e ~; andares de cima: - = 1 a 9 e ^ > v <) e, nos pontos, 1 início' + (temChefe() ? ', 1 ' + PONTOS_DE_JOGO[tipoDoChefe()].nome : '') + ' e pelo menos 1 ' + PONTOS_DE_JOGO[tipoDoMob()].nome.toLowerCase() + '.');
        return;
      }
      lembrarParaDesfazer(copiarMapa());
      usarMapa(mapa);
      guardarMudancas();
      atualizarBotoes();
      desenhar();
      mostrarAvisoDoMais('Mapa trocado pelo texto.');
    },
    original: () => {
      if (!window.confirm('Voltar ao mapa original? (dá para desfazer)')) return;
      lembrarParaDesfazer(copiarMapa());
      apagarMapaEditado(mapaEditado.id);
      aoMudarOMapa(mapaEditado.id);
      usarMapa(lerMapa(mapaEditado.id, mapaEditado.original));
      atualizarBotoes();
      desenhar();
      mostrarAvisoDoMais('Voltou ao original.');
    },
    apagarAndar: () => {
      if (!ehAndarDeCima() || !window.confirm('Apagar o andar ' + andarAtual + '? (dá para desfazer)')) return;
      apagarAndarAtual();
      atualizarBotoes();
      desenhar();
      mais.hidden = true;
    },
    trocarMapa: () => {
      const indice = MAPAS_EDITAVEIS.indexOf(mapaEditado);
      mudarDeMapa(MAPAS_EDITAVEIS[(indice + 1) % MAPAS_EDITAVEIS.length]);
    },
    andarDeBaixo: () => { escolherAndar(andarAtual - 1); atualizarBotoes(); desenhar(); },
    andarDeCima: () => {
      if (andarAtual === andares.length - 1) {
        if (andares.length >= MAXIMO_DE_ANDARES) return;
        criarAndarNovo();
      } else {
        escolherAndar(andarAtual + 1);
      }
      atualizarBotoes();
      desenhar();
    },
    baixarBase: () => { mudarBase(-1); atualizarBotoes(); },
    subirBase: () => { mudarBase(1); atualizarBotoes(); },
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
      usarMapa(lerMapa(mapaEditado.id, mapaEditado.original));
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
