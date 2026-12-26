// O editor de mapas (versão 1.1.13, pedido do dono: "faça um editor para mim"). Abre pelo tópico Testes da barra
// (salaDeTestes.js). O mapa aparece visto de cima, com o norte em cima, como no jogo. Escolhe-se uma peça embaixo e
// pinta-se com um dedo; dois dedos movem e aproximam. Cada pincelada já fica guardada no aparelho (mapasDoDono.js), e o
// jogo passa a usar o desenho se der para jogar nele. "Copiar" dá o texto que o dono manda para o desenho entrar no
// jogo de todos (mapasDoMundo.js).
// Aqui fica a tela. As letras são as de mapasDoMundo.js; quem monta a ilha é ilhaDeBlocos.js.
import { obterBioma, BIOMA_DE_GELO, BIOMA_DO_CEMITERIO, BIOMA_DO_ABISMO, BIOMA_VULCANICO } from './biomas.js';
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { CIRCULOS_DA_ILHA } from './gradeDosEnfeites.js';
import { LUGARES_OCUPADOS } from './ilhaDaMacaquinha.js';
import { BURACOS, RAIO_DO_BURACO } from './ilhaDeBlocos.js';
import { escreverMapaDaIlha } from './ilhaDoMapa.js';
import { MAPAS } from './mapasDoMundo.js';
import { apagarDesenho, conferirMapa, foiDesenhado, guardarDesenho, lerDesenho, lerFichaDoMapa, listarMapasDeOnda } from './mapasDoDono.js';
import { ehDoMiolo, OCUPADOS_NO_NAVIO } from './navio.js';
import { POCAS } from './pocasDeLama.js';
import { sortearIlha, MAXIMO_DE_ARMADILHAS, MAXIMO_DE_PLANTAS } from './sorteioDaIlha.js';

// ===== Valores para ajustar testando =====
const LIMITES = { pedras: 12, coqueiros: 8, plantas: MAXIMO_DE_PLANTAS, armadilhas: MAXIMO_DE_ARMADILHAS }; // de cada peça, por ilha
const RAIO_DO_CHEFE = 8.5; // metros, do meio da ilha: até onde ele pisa
const VOLTAS_GUARDADAS = 60; // quantas pinceladas o Desfazer lembra
const APROXIMACAO = [0.8, 4]; // do zoom: 1 = o mapa inteiro cabe na tela
const TEMPO_DO_SEGUNDO_DEDO = 250; // ms: se o outro dedo chega logo, era para mover, e a pincelada é desfeita
const TEMPO_DA_CERTEZA = 3000; // ms para tocar de novo e confirmar o Original
const TEMPO_DO_RECADO = 2500; // ms
// ========================================

const TEMAS = [['tropical', 'Tropical'], ['vulcanica', 'Vulcânica'], ['gelo', 'Gelo'], ['abismo', 'Abismo']];
const LUGARES = [['casa', 'Casa'], ['vendedor', 'Vendedor'], ['macaquinha', 'Macaquinha']];
const CHEFES = [['chefe-tropical', 'Tamarutaca'], ['chefe-lama', 'Crocodilo'], ['chefe-vulcanica', 'Moreia'], ['chefe-gelo', 'Foca-leopardo'], ['chefe-abismo', 'Tamboril'], ['navio', 'Kraken']];
const PONTES = [['ponteReta', 'Ponte reta'], ['ponteDaEsquerda', 'Ponte da esquerda'], ['ponteDaDireita', 'Ponte da direita']];
const PALETAS = { tropical: obterBioma().paleta, lama: obterBioma().paleta, vulcanica: BIOMA_VULCANICO.paleta, gelo: BIOMA_DE_GELO.paleta, abismo: BIOMA_DO_ABISMO.paleta, navio: { ...BIOMA_DO_CEMITERIO.paleta, grama: BIOMA_DO_CEMITERIO.paleta.madeira, rocha: 0x8a5a34, basalto: 0xd6a868 } };
const COR_DO_MAR = '#39b8e6';
const NOMES_DO_PISO = { tropical: 'Grama', lama: 'Grama', vulcanica: 'Rocha', gelo: 'Neve', abismo: 'Lodo' };
const NOMES_DO_ALTO = { tropical: 'Coqueiro', lama: 'Coqueiro', vulcanica: 'Coluna', gelo: 'Coluna', abismo: 'Costelas' };
const NOMES_DA_ARMADILHA = { tropical: 'Espinhos', vulcanica: 'Fogo', gelo: 'Gelo fino', abismo: 'Anêmona' };

// Até onde se pinta: [primeira coluna, primeira linha, última coluna, última linha]
const AREA_DA_ILHA = [-5, -5, 5, 5];
const AREAS = { casa: [-9, -5, 9, 5], ponteReta: [-4, -12, 4, -3], ponteDaEsquerda: [-11, -12, 1, -3], ponteDaDireita: [-1, -12, 11, -3] };

// O que já está em cada mapa e não sai do lugar: [x, z, raio]. Embaixo sempre há chão, e nenhuma peça vai em cima
const OCUPADOS = {
  casa: CIRCULOS_DA_ILHA,
  vendedor: [[0, 0, 2.2]],
  macaquinha: LUGARES_OCUPADOS,
  navio: OCUPADOS_NO_NAVIO,
  'chefe-lama': POCAS,
  'chefe-vulcanica': BURACOS.map(([x, z]) => [x, z, RAIO_DO_BURACO]),
};

const lerCor = (numero) => '#' + numero.toString(16).padStart(6, '0');
const lerNome = (id) => {
  const pronto = [...LUGARES, ...PONTES].find(([outro]) => outro === id) ?? CHEFES.find(([outro]) => outro === id);
  if (pronto) return (CHEFES.includes(pronto) ? 'Chefe: ' : '') + pronto[1];
  const [, tipo, numero] = id.split('-');
  return 'Onda: ' + TEMAS.find(([tema]) => tema === tipo)[1] + ' ' + numero;
};

// aoTestar(id): fecha tudo e leva o macaquinho até lá
export function criarEditorDeMapas({ aoTestar }) {
  const tela = document.getElementById('editorDeMapas');
  const quadro = document.getElementById('quadroDoEditor');
  const pincel = quadro.getContext('2d');
  const listaDeMapas = document.getElementById('listaDeMapas');
  const campoDaCopia = document.getElementById('textoDoMapa');
  const lerElemento = (id) => document.getElementById(id);
  const botoes = { nome: lerElemento('nomeDoMapa'), desfazer: lerElemento('desfazerNoMapa'), original: lerElemento('originalDoMapa'), copiar: lerElemento('copiarMapa'), testar: lerElemento('testarMapa'), fechar: lerElemento('fecharEditor') };

  let id = 'casa';
  let ficha = lerFichaDoMapa(id);
  let area = AREAS.casa;
  let letras = new Map(); // 'coluna,linha' -> letra (só o que não é mar)
  let coisas = { pedras: [], coqueiros: [], plantas: [], armadilhas: [] };
  let peca = null; // a escolhida
  let passado = []; // para desfazer
  let problema = null;
  let temCerteza = 0; // até quando o 2º toque em Original vale
  let temporizadorDoRecado = 0;
  const vista = { x: 0, z: 0, zoom: 1 }; // o meio da tela, em blocos
  const dedos = new Map();
  let pincelada = null; // { antes, comeco, ultimo }
  let pinca = null;

  // ---------- As peças de cada mapa ----------

  function listarPecas() {
    const { parte, tipo } = ficha;
    const paleta = PALETAS[tipo];
    const mar = { letra: '.', nome: 'Mar', cor: COR_DO_MAR };
    if (parte === 'ponte') return [{ letra: 'p', nome: 'Ponte', cor: lerCor(paleta.areia) }, mar];
    if (parte === 'navio') return [{ letra: 'm', nome: 'Madeira', cor: lerCor(paleta.madeira) }, mar, { lista: 'pedras', nome: 'Barril' }, { lista: 'coqueiros', nome: 'Caixote' }, { tira: true, nome: 'Tirar peça' }];
    const temLuta = parte === 'onda' || parte === 'chefe';
    return [
      { letra: 'g', nome: NOMES_DO_PISO[tipo], cor: lerCor(paleta.grama) },
      { letra: 'a', nome: 'Areia e trilha', cor: lerCor(paleta.areia) },
      ...(temLuta && tipo === 'gelo' ? [{ letra: 'l', nome: 'Gelo liso', cor: lerCor(paleta.lago) }] : []),
      mar,
      { lista: 'pedras', nome: 'Pedra' },
      { lista: 'coqueiros', nome: NOMES_DO_ALTO[tipo] },
      ...(temLuta && tipo === 'abismo' ? [{ lista: 'plantas', nome: 'Planta' }] : []),
      ...(parte === 'onda' ? [{ lista: 'armadilhas', nome: NOMES_DA_ARMADILHA[tipo] }] : []),
      { tira: true, nome: 'Tirar peça' },
    ];
  }
  function montarPecas() {
    lerElemento('pecasDoEditor').replaceChildren(...listarPecas().map((cada) => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.classList.toggle('escolhida', cada.nome === peca.nome);
      const amostra = document.createElement('canvas');
      amostra.width = amostra.height = 56;
      const desenho = amostra.getContext('2d');
      desenho.fillStyle = cada.cor ?? lerCor(PALETAS[ficha.tipo].grama);
      desenho.fillRect(0, 0, 56, 56);
      if (cada.lista) desenharCoisa(desenho, cada.lista, 28, 28, 22);
      else if (cada.tira) desenharXis(desenho, 28, 28, 14);
      const nome = document.createElement('span');
      nome.textContent = cada.nome;
      botao.append(amostra, nome);
      botao.addEventListener('click', () => {
        peca = cada;
        montarPecas();
      });
      return botao;
    }));
  }

  // ---------- Onde pode ----------

  const estaNaArea = (coluna, linha) => coluna >= area[0] && coluna <= area[2] && linha >= area[1] && linha <= area[3];
  // O chefe anda num círculo em volta do meio, sem olhar os blocos (chefes.js): embaixo dele tem de haver chão
  // No navio, é o miolo, que não cai
  const precisaDeChao = (coluna, linha) => estaPreso(coluna, linha) || (id === 'navio' && linha >= -4 && ehDoMiolo(coluna, linha)) || (ficha.parte === 'chefe' && Math.hypot(coluna, linha) * TAMANHO_DO_BLOCO <= RAIO_DO_CHEFE);
  // Blocos que têm de ter chão e ficar livres: o meio, onde ele chega, por onde sai e o que já está lá
  function estaPreso(coluna, linha) {
    if (ficha.parte === 'ponte') return false;
    if (Math.abs(coluna) <= 1 && (Math.abs(linha) <= 1 || Math.abs(linha) === 3 || Math.abs(linha) === 4)) return true;
    if (id === 'casa' && ((linha === 1 && Math.abs(coluna) <= 5) || (coluna === 0 && linha < 1))) return true;
    const [x, z] = [coluna * TAMANHO_DO_BLOCO, linha * TAMANHO_DO_BLOCO];
    return (OCUPADOS[id] ?? []).some(([doX, doZ, raio]) => Math.hypot(Math.max(0, Math.abs(x - doX) - 1), Math.max(0, Math.abs(z - doZ) - 1)) < raio);
  }
  const estaNoBloco = ([x, z], coluna, linha) => Math.round(x / TAMANHO_DO_BLOCO) === coluna && Math.round(z / TAMANHO_DO_BLOCO) === linha;
  function tirarCoisas(coluna, linha) {
    for (const nome of Object.keys(coisas)) coisas[nome] = coisas[nome].filter((coisa) => !estaNoBloco(coisa, coluna, linha));
  }

  // ---------- Pintar ----------

  function pintar(coluna, linha) {
    if (!estaNaArea(coluna, linha)) return;
    const chave = coluna + ',' + linha;
    if (peca.tira) tirarCoisas(coluna, linha);
    else if (peca.letra === '.') {
      if (precisaDeChao(coluna, linha)) return darRecado('Aqui precisa ter chão');
      letras.delete(chave);
      tirarCoisas(coluna, linha);
    } else if (peca.letra) letras.set(chave, peca.letra);
    else {
      if (!letras.has(chave)) return darRecado('Ponha chão antes');
      if (estaPreso(coluna, linha)) return darRecado('Este lugar fica livre');
      if (id === 'navio' && !ehDoMiolo(coluna, linha)) return darRecado('Só no meio: esta parte cai na luta');
      const lista = peca.lista;
      if (coisas[lista].some((coisa) => estaNoBloco(coisa, coluna, linha))) return;
      if (coisas[lista].length >= LIMITES[lista]) return darRecado('Máximo: ' + LIMITES[lista] + ' de "' + peca.nome + '"');
      tirarCoisas(coluna, linha);
      coisas[lista].push(criarCoisa(lista, coluna * TAMANHO_DO_BLOCO, linha * TAMANHO_DO_BLOCO));
    }
  }
  // Tamanhos e giros um pouco diferentes, para não ficarem todas iguais
  function criarCoisa(lista, x, z) {
    const giro = Math.round(Math.random() * 600) / 100;
    if (id === 'navio' && lista === 'pedras') return [x, z, 0.5, 1, giro]; // os barris são todos iguais
    if (lista === 'pedras') {
      const raio = 0.8 + Math.round(Math.random() * 20) / 100;
      return [x, z, raio, Math.round(raio * (1.55 + Math.random() * 0.5) * 100) / 100, giro];
    }
    if (lista === 'coqueiros') return [x, z, giro];
    if (lista === 'plantas') return [x, z, 1, 1.6, giro];
    return [x, z];
  }
  // Do último bloco até este, sem pular nenhum quando o dedo corre
  function pintarAte(coluna, linha) {
    const [deColuna, deLinha] = pincelada.ultimo ?? [coluna, linha];
    const passos = Math.max(Math.abs(coluna - deColuna), Math.abs(linha - deLinha), 1);
    for (let i = pincelada.ultimo ? 1 : 0; i <= passos; i++) pintar(Math.round(deColuna + ((coluna - deColuna) * i) / passos), Math.round(deLinha + ((linha - deLinha) * i) / passos));
    pincelada.ultimo = [coluna, linha];
    desenhar();
  }

  // ---------- O desenho em texto ----------

  // Só o retângulo que tem chão; nas ilhas, sempre a área toda (o meio fica no lugar)
  function escreverMapa() {
    let [coluna0, linha0, coluna1, linha1] = area;
    if (ficha.parte === 'ponte' && letras.size > 0) {
      const lugares = [...letras.keys()].map((chave) => chave.split(',').map(Number));
      [coluna0, linha0] = [0, 1].map((i) => Math.min(...lugares.map((lugar) => lugar[i])));
      [coluna1, linha1] = [0, 1].map((i) => Math.max(...lugares.map((lugar) => lugar[i])));
    }
    const blocos = [];
    for (let linha = linha0; linha <= linha1; linha++) {
      let texto = '';
      for (let coluna = coluna0; coluna <= coluna1; coluna++) texto += letras.get(coluna + ',' + linha) ?? '.';
      blocos.push(texto);
    }
    return { ...MAPAS[id], canto: [coluna0, linha0], blocos, ...coisas };
  }
  function lerMapaNoEditor(mapa) {
    letras = new Map();
    mapa.blocos.forEach((texto, i) => [...texto].forEach((letra, j) => {
      // A trilha e a areia são a mesma peça: areia
      if (letra !== '.') letras.set(mapa.canto[0] + j + ',' + (mapa.canto[1] + i), letra === 't' ? 'a' : letra);
    }));
    coisas = Object.fromEntries(Object.keys(coisas).map((nome) => [nome, (mapa[nome] ?? []).map((coisa) => [...coisa])]));
  }
  const tirarRetrato = () => JSON.stringify([[...letras], coisas]);
  function voltarAoRetrato(retrato) {
    const [asLetras, asCoisas] = JSON.parse(retrato);
    letras = new Map(asLetras);
    coisas = asCoisas;
  }
  function guardar() {
    if (!guardarDesenho(id, escreverMapa())) darRecado('Não deu para guardar: a memória do navegador está cheia');
    conferir();
  }
  function conferir() {
    problema = conferirMapa(id, escreverMapa());
    const sinal = lerElemento('sinalDoMapa');
    sinal.classList.toggle('temProblema', Boolean(problema));
    sinal.textContent = problema ? '⚠ ' + problema + '. O jogo não usa o mapa assim.' : foiDesenhado(id) ? '✓ Seu desenho está no jogo' : '✓ Mapa original';
    botoes.desfazer.disabled = passado.length === 0;
    botoes.original.disabled = !foiDesenhado(id);
    temCerteza = 0;
    botoes.original.textContent = ehSoDoDono() ? 'Apagar' : 'Original';
  }
  // Um desenho de onda que não veio com o jogo: não há original para onde voltar
  const ehSoDoDono = () => ficha.parte === 'onda' && !MAPAS[id];

  // ---------- Escolher o mapa ----------

  // Sem desenho ainda: começa de uma ilha sorteada, como as do jogo
  function criarComeco() {
    const { parte, tipo } = ficha;
    const evitar = (OCUPADOS[id] ?? []).map(([x, z, raio]) => ({ x, z, raio }));
    return escreverMapaDaIlha(sortearIlha(tipo, parte === 'chefe', Math.random, evitar));
  }
  function abrirMapa(novoId) {
    id = novoId;
    ficha = lerFichaDoMapa(id);
    area = AREAS[id] ?? AREA_DA_ILHA;
    passado = [];
    lerMapaNoEditor(lerDesenho(id) ?? criarComeco());
    // Uma onda nova já conta como desenho; o resto, só depois da primeira pincelada
    if (ehSoDoDono() && !foiDesenhado(id)) guardarDesenho(id, escreverMapa());
    peca = listarPecas()[0];
    Object.assign(vista, { x: (area[0] + area[2]) / 2, z: (area[1] + area[3]) / 2, zoom: 1 });
    botoes.nome.textContent = lerNome(id) + ' ▾';
    listaDeMapas.hidden = true;
    campoDaCopia.hidden = true;
    montarPecas();
    conferir();
    ajustarTamanho();
  }
  function montarLista() {
    const criarGrupo = (titulo, itens) => {
      const nome = document.createElement('div');
      nome.className = 'subtituloDoPainel';
      nome.textContent = titulo;
      const grupo = document.createElement('div');
      grupo.className = 'botoesDeTeste';
      grupo.append(...itens.map(([doId, texto]) => {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.textContent = (foiDesenhado(doId) ? '✎ ' : '') + texto;
        botao.classList.toggle('escolhida', doId === id);
        botao.addEventListener('click', () => abrirMapa(doId));
        return botao;
      }));
      return [nome, grupo];
    };
    const listarOndas = (tipo) => {
      const ids = listarMapasDeOnda(tipo);
      const numeros = ids.map((cada) => Number(cada.split('-')[2]));
      return [...ids.map((cada, i) => [cada, 'Desenho ' + numeros[i]]), ['onda-' + tipo + '-' + (Math.max(0, ...numeros) + 1), '+ Novo']];
    };
    const dica = document.createElement('div');
    dica.className = 'dicaDoPainel';
    dica.textContent = '✎ = desenho seu. Num tema com desenhos de onda, a partida sorteia só entre eles.';
    listaDeMapas.replaceChildren(
      ...criarGrupo('Lugares', LUGARES), ...criarGrupo('Pontes', PONTES), ...criarGrupo('Ilhas dos chefes', CHEFES),
      ...TEMAS.flatMap(([tipo, nome]) => criarGrupo('Ondas: ' + nome, listarOndas(tipo))), dica,
    );
  }

  // ---------- A tela ----------

  function ajustarTamanho() {
    const densidade = Math.min(2, window.devicePixelRatio || 1);
    quadro.width = quadro.clientWidth * densidade;
    quadro.height = quadro.clientHeight * densidade;
    desenhar();
  }
  // Pixels de um bloco: com zoom 1, o mapa inteiro mais um bloco de cada lado
  const medirBloco = () => Math.min(quadro.width / (area[2] - area[0] + 3), quadro.height / (area[3] - area[1] + 3)) * vista.zoom;
  const lerPixel = (coluna, linha) => [quadro.width / 2 + (coluna - vista.x) * medirBloco(), quadro.height / 2 + (linha - vista.z) * medirBloco()];
  // O lugar do dedo, em blocos (com vírgula)
  function lerLugar({ x, y }) {
    const densidade = quadro.width / quadro.clientWidth;
    return [vista.x + (x * densidade - quadro.width / 2) / medirBloco(), vista.z + (y * densidade - quadro.height / 2) / medirBloco()];
  }

  function desenhar() {
    const bloco = medirBloco();
    const paleta = PALETAS[ficha.tipo];
    const cores = { a: paleta.areia, p: paleta.areia, m: paleta.madeira, g: paleta.grama, l: paleta.lago ?? 0 };
    const clara = { g: paleta.gramaClara, l: paleta.lagoClaro ?? 0 };
    const encher = (coluna, linha, cor) => {
      const [x, y] = lerPixel(coluna, linha);
      pincel.fillStyle = cor;
      pincel.fillRect(Math.floor(x - bloco / 2), Math.floor(y - bloco / 2), Math.ceil(bloco) + 1, Math.ceil(bloco) + 1);
    };
    pincel.fillStyle = '#1f86b4'; // fora do mapa
    pincel.fillRect(0, 0, quadro.width, quadro.height);
    const visitar = (fazer) => { for (let linha = area[1]; linha <= area[3]; linha++) for (let coluna = area[0]; coluna <= area[2]; coluna++) fazer(coluna, linha, letras.get(coluna + ',' + linha)); };
    visitar((coluna, linha) => encher(coluna, linha, COR_DO_MAR));
    if (ficha.parte === 'ponte') desenharVizinhas(encher);
    visitar((coluna, linha, letra) => {
      if (!letra) return;
      const ehPar = (coluna + linha) % 2 === 0;
      encher(coluna, linha, lerCor(ehPar ? cores[letra] : clara[letra] ?? cores[letra]));
      if (!ehPar && clara[letra] === undefined) encher(coluna, linha, 'rgba(90, 46, 18, 0.07)');
    });
    pincel.strokeStyle = 'rgba(20, 50, 70, 0.22)';
    pincel.lineWidth = 1;
    visitar((coluna, linha, letra) => {
      const [x, y] = lerPixel(coluna, linha);
      pincel.strokeRect(x - bloco / 2, y - bloco / 2, bloco, bloco);
      if (letra && precisaDeChao(coluna, linha)) {
        pincel.fillStyle = 'rgba(90, 46, 18, 0.35)'; // pontinho: o chão daqui não sai
        pincel.beginPath();
        pincel.arc(x, y, bloco * 0.07, 0, Math.PI * 2);
        pincel.fill();
      }
    });
    for (const [x, z, raio] of OCUPADOS[id] ?? []) {
      const [pixelX, pixelY] = lerPixel(x / TAMANHO_DO_BLOCO, z / TAMANHO_DO_BLOCO);
      pincel.fillStyle = 'rgba(90, 46, 18, 0.55)';
      pincel.beginPath();
      pincel.arc(pixelX, pixelY, (raio / TAMANHO_DO_BLOCO) * bloco, 0, Math.PI * 2);
      pincel.fill();
    }
    for (const [lista, daLista] of Object.entries(coisas)) {
      for (const [x, z, raio] of daLista) desenharCoisa(pincel, lista, ...lerPixel(x / TAMANHO_DO_BLOCO, z / TAMANHO_DO_BLOCO), (lista === 'pedras' ? raio / TAMANHO_DO_BLOCO : 0.42) * bloco);
    }
    if (ficha.parte === 'ponte') return;
    escreverNoMapa('▲ saída', 0, area[1] - 1, bloco);
    if (id !== 'casa') escreverNoMapa('▲ chegada', 0, area[3] + 1, bloco);
  }
  // As ilhas que a ponte liga e a outra ponte, apagadas: só para se localizar
  function desenharVizinhas(encher) {
    const { leva } = MAPAS[id];
    const por = ({ canto, blocos }, deColuna, deLinha, cor) => blocos.forEach((texto, i) => [...texto].forEach((letra, j) => {
      const [coluna, linha] = [canto[0] + j + deColuna, canto[1] + i + deLinha];
      if (letra !== '.' && estaNaArea(coluna, linha)) encher(coluna, linha, cor);
    }));
    const outra = { ponteDaEsquerda: 'ponteDaDireita', ponteDaDireita: 'ponteDaEsquerda' }[id];
    if (outra) por(lerDesenho(outra), 0, 0, '#a9d6d2');
    por(MAPAS.chefe, 0, 0, '#93cfa6');
    por(MAPAS.chefe, ...leva, '#93cfa6');
  }
  function escreverNoMapa(texto, coluna, linha, bloco) {
    const [x, y] = lerPixel(coluna, linha);
    pincel.fillStyle = '#ffffff';
    pincel.font = '900 ' + Math.round(bloco * 0.55) + "px 'Trebuchet MS', sans-serif";
    pincel.textAlign = 'center';
    pincel.textBaseline = 'middle';
    pincel.fillText(texto, x, y);
  }

  // Um desenhinho para cada coisa. raio: em pixels
  function desenharCoisa(desenho, lista, x, y, raio) {
    const paleta = PALETAS[ficha.tipo];
    const fazerRoda = (quantas, cor, dentro = 0) => {
      desenho.beginPath();
      for (let i = 0; i < quantas; i++) {
        const angulo = (i / quantas) * Math.PI * 2 - Math.PI / 2;
        const longe = dentro && i % 2 ? raio * dentro : raio;
        desenho.lineTo(x + Math.cos(angulo) * longe, y + Math.sin(angulo) * longe);
      }
      desenho.closePath();
      desenho.fillStyle = cor;
      desenho.fill();
      desenho.stroke();
    };
    desenho.strokeStyle = '#2a1508';
    desenho.lineWidth = Math.max(1, raio * 0.1);
    if (lista === 'pedras') fazerRoda(7, lerCor(paleta.rocha));
    else if (lista === 'coqueiros') {
      if (ficha.tipo === 'tropical' || ficha.tipo === 'lama') fazerRoda(14, lerCor(paleta.folhaDoCoqueiro), 0.45);
      else fazerRoda(6, ficha.tipo === 'abismo' ? '#efe6d0' : lerCor(paleta.basalto));
    } else if (lista === 'plantas') fazerRoda(12, '#8dff9a', 0.7);
    else {
      desenho.fillStyle = { tropical: '#b98a55', vulcanica: '#ff6a1a', gelo: '#c9f0ff', abismo: '#ff7ad0' }[ficha.tipo];
      desenho.fillRect(x - raio * 0.85, y - raio * 0.85, raio * 1.7, raio * 1.7);
      desenho.strokeRect(x - raio * 0.85, y - raio * 0.85, raio * 1.7, raio * 1.7);
      desenharXis(desenho, x, y, raio * 0.45);
    }
  }
  function desenharXis(desenho, x, y, metade) {
    desenho.strokeStyle = '#b3261e';
    desenho.lineWidth = Math.max(2, metade * 0.35);
    desenho.beginPath();
    for (const lado of [-1, 1]) {
      desenho.moveTo(x - metade, y - metade * lado);
      desenho.lineTo(x + metade, y + metade * lado);
    }
    desenho.stroke();
  }

  function darRecado(texto) {
    const recado = lerElemento('recadoDoEditor');
    recado.textContent = texto;
    recado.hidden = false;
    clearTimeout(temporizadorDoRecado);
    temporizadorDoRecado = setTimeout(() => { recado.hidden = true; }, TEMPO_DO_RECADO);
  }

  // ---------- Dedos ----------

  const lerDedo = ({ clientX, clientY }) => {
    const { left, top } = quadro.getBoundingClientRect();
    return { x: clientX - left, y: clientY - top };
  };
  const medirPinca = () => {
    const [a, b] = [...dedos.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, abertura: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
  };
  function acabarPincelada() {
    if (!pincelada) return;
    const { antes } = pincelada;
    pincelada = null;
    if (tirarRetrato() === antes) return;
    passado.push(antes);
    if (passado.length > VOLTAS_GUARDADAS) passado.shift();
    guardar();
  }
  quadro.addEventListener('pointerdown', (evento) => {
    evento.preventDefault();
    if (dedos.size >= 2) return;
    quadro.setPointerCapture(evento.pointerId);
    dedos.set(evento.pointerId, lerDedo(evento));
    if (dedos.size === 1) {
      pincelada = { antes: tirarRetrato(), comeco: performance.now(), ultimo: null };
      pintarAte(...lerLugar(lerDedo(evento)).map(Math.round));
      return;
    }
    if (pincelada && performance.now() - pincelada.comeco < TEMPO_DO_SEGUNDO_DEDO) {
      voltarAoRetrato(pincelada.antes);
      desenhar();
    }
    acabarPincelada();
    pinca = medirPinca();
  });
  quadro.addEventListener('pointermove', (evento) => {
    if (!dedos.has(evento.pointerId)) return;
    dedos.set(evento.pointerId, lerDedo(evento));
    if (pincelada) return void pintarAte(...lerLugar(lerDedo(evento)).map(Math.round));
    if (dedos.size < 2) return; // sobrou um dedo do movimento: não pinta
    const agora = medirPinca();
    const [antesX, antesZ] = lerLugar(pinca);
    vista.zoom = Math.min(APROXIMACAO[1], Math.max(APROXIMACAO[0], (vista.zoom * agora.abertura) / pinca.abertura));
    // O ponto do mapa que estava entre os dedos continua entre eles
    const [depoisX, depoisZ] = lerLugar(agora);
    vista.x = Math.min(area[2], Math.max(area[0], vista.x + antesX - depoisX));
    vista.z = Math.min(area[3], Math.max(area[1], vista.z + antesZ - depoisZ));
    pinca = agora;
    desenhar();
  });
  for (const nome of ['pointerup', 'pointercancel']) {
    quadro.addEventListener(nome, (evento) => {
      if (!dedos.delete(evento.pointerId)) return;
      acabarPincelada();
    });
  }
  window.addEventListener('resize', () => { if (!tela.hidden) ajustarTamanho(); });

  // ---------- Botões ----------

  botoes.nome.addEventListener('click', () => {
    if (listaDeMapas.hidden) montarLista();
    listaDeMapas.hidden = !listaDeMapas.hidden;
  });
  botoes.desfazer.addEventListener('click', () => {
    if (passado.length === 0) return;
    voltarAoRetrato(passado.pop());
    guardar();
    desenhar();
  });
  botoes.original.addEventListener('click', () => {
    if (performance.now() > temCerteza) {
      temCerteza = performance.now() + TEMPO_DA_CERTEZA;
      botoes.original.textContent = 'Certeza?';
      setTimeout(() => { if (temCerteza && performance.now() > temCerteza) conferir(); }, TEMPO_DA_CERTEZA + 50);
      return;
    }
    const sumiu = ehSoDoDono();
    apagarDesenho(id);
    abrirMapa(sumiu ? listarMapasDeOnda(ficha.tipo)[0] ?? 'casa' : id);
    darRecado(sumiu ? 'Desenho apagado' : 'Voltou ao original');
  });
  botoes.copiar.addEventListener('click', () => {
    const texto = 'yoink! mapa ' + id + '\n' + JSON.stringify(escreverMapa());
    const mostrarTexto = () => {
      // O navegador não deixou: o texto aparece já marcado, para copiar com o dedo
      campoDaCopia.value = texto;
      campoDaCopia.hidden = false;
      campoDaCopia.focus();
      campoDaCopia.select();
    };
    if (!navigator.clipboard) return void mostrarTexto();
    navigator.clipboard.writeText(texto).then(() => darRecado('Mapa copiado! Agora é só colar na conversa'), mostrarTexto);
  });
  campoDaCopia.addEventListener('blur', () => { campoDaCopia.hidden = true; });
  botoes.testar.addEventListener('click', () => {
    if (problema) return darRecado(problema);
    fechar();
    aoTestar(id);
  });
  botoes.fechar.addEventListener('click', fechar);

  function fechar() {
    acabarPincelada();
    dedos.clear();
    tela.hidden = true;
  }

  return {
    // Abre no último mapa em que ele mexeu
    abrir() {
      tela.hidden = false;
      abrirMapa(id);
    },
    fechar,
    estaAberto: () => !tela.hidden,
  };
}
