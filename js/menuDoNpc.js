// Menu do Quadro de missões (GDD 7): placa no topo com o título e a lista das fases à direita
// (o Quadro fica na metade esquerda da tela, com zoom). Desde a versão 1.0.1 (decisão do dono) é
// o único NPC do HUB: o Ferreiro (conversa), o Cozinheiro (espeto) e o Baú de armas (inventário)
// saíram, e com eles a conversa e a grade de itens.

import { obterSaveAtual } from './save.js';
import { obterMiniaturaDoChefe } from './miniaturasDosChefes.js';
import { ARCADES, estaLiberadoNoArcade } from './missoes.js';

// Nome de cada NPC (aparece em cima dele no HUB)
const NOMES_DOS_NPCS = {
  quadroDeMissoes: 'Quadro de missões',
};

export function obterNomeDoNpc(idDoNpc) {
  return NOMES_DOS_NPCS[idDoNpc];
}

// aoEscolherMissao(missao): o jogador escolheu uma fase (ver missoes.js)
// aoSair(): o menu fechou
export function criarMenuDoNpc({ aoSair, aoEscolherMissao }) {
  const interfaceDoNpc = document.getElementById('interfaceDoNpc');
  const listaDoNpc = document.getElementById('listaDoNpc');
  const balao = document.getElementById('balaoDoNpc');
  const textoDoBalao = document.getElementById('textoDoBalaoDoNpc');
  // A lista fica no meio da tela, às vezes em cima do Quadro: o "clique" do mesmo toque que
  // abriu o menu cairia num botão da lista. Por isso a lista ignora toques logo depois de abrir.
  const TEMPO_SEM_TOQUE_DEPOIS_DE_ABRIR = 400; // milissegundos
  let momentoQueAbriu = 0;
  const estaLogoDepoisDeAbrir = () => performance.now() - momentoQueAbriu < TEMPO_SEM_TOQUE_DEPOIS_DE_ABRIR;
  listaDoNpc.addEventListener('click', (evento) => {
    if (estaLogoDepoisDeAbrir()) evento.stopPropagation();
  }, true); // fase de captura: chega antes dos botões

  let npcAberto = null; // o NPC do menu aberto (de npcs.js), ou null

  // O Quadro não fala: a placa mostra o texto inteiro na hora
  function mostrarNaPlaca(texto) {
    textoDoBalao.textContent = texto;
    balao.hidden = false;
  }

  function criarBotao(nome, aoTocar) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'opcaoDoNpc';
    botao.textContent = nome;
    botao.addEventListener('click', aoTocar);
    return botao;
  }

  // ---------- Quadro de missões (GDD 8) ----------

  // O quadro (versão 0.20.58, decisão do dono): mostra direto a lista do Arcade, uma fase por
  // chefe. As fases ainda trancadas aparecem mais escuras e não abrem. As pastas Missões e
  // Exploração saíram na versão 0.20.65, junto com os mapas grandes.
  // A lista é refeita toda vez (o save muda).
  function mostrarQuadro() {
    const missoesCompletas = obterSaveAtual()?.missoesCompletas || [];
    const botoes = ARCADES.map((fase, indice) => {
      const estaTrancada = !estaLiberadoNoArcade(indice, missoesCompletas);
      return criarCartaoDaMissao(fase, '3 ondas e o chefe', missoesCompletas.includes(fase.id), estaTrancada);
    });
    // O Labirinto (versão 0.20.64) saiu na versão 0.20.67 (decisão do dono)
    botoes.push(criarBotao('Sair', fechar));
    listaDoNpc.replaceChildren(...botoes);
    mostrarNaPlaca('Arcade: 3 ondas de inimigos e o chefe. Vença uma fase para liberar a próxima.');
  }

  // Cartão da missão: ícone quadrado do alvo (miniatura 3D) no canto esquerdo, o nome e uma
  // linha de texto embaixo. estaTrancada (arcade): mais escuro, com cadeado, e o toque não faz nada
  function criarCartaoDaMissao(missao, textoDeBaixo, estaCompleta, estaTrancada = false) {
    const cartao = document.createElement('button');
    cartao.type = 'button';
    cartao.className = 'cartaoDaMissao' + (estaCompleta ? ' completa' : '') + (estaTrancada ? ' trancada' : '');
    const imagem = obterMiniaturaDoChefe(missao.idDoChefe);
    const icone = document.createElement(imagem ? 'img' : 'span');
    icone.className = 'iconeDaMissao';
    if (!imagem && missao.icone) icone.textContent = missao.icone;
    if (imagem) {
      icone.src = imagem;
      icone.alt = '';
      icone.draggable = false;
    }
    const textos = document.createElement('span');
    textos.className = 'textosDaMissao';
    const nome = document.createElement('span');
    nome.className = 'nomeDaMissao';
    nome.textContent = missao.nome;
    const lugar = document.createElement('span');
    lugar.className = 'lugarDaMissao';
    lugar.textContent = estaTrancada ? '🔒 Vença a fase anterior' : textoDeBaixo;
    textos.append(nome, lugar);
    cartao.append(icone, textos);
    // Fase vencida (versão 0.20.61, pedido do dono): um ✓ grande no lado direito do cartão
    if (estaCompleta) {
      const marca = document.createElement('span');
      marca.className = 'marcaDeCompleta';
      marca.setAttribute('aria-label', 'Vencida');
      cartao.append(marca);
    }
    if (estaTrancada) cartao.setAttribute('aria-disabled', 'true');
    else cartao.addEventListener('click', () => entrarNaMissao(missao));
    return cartao;
  }

  // Escolheu a missão: parte na hora
  function entrarNaMissao(missao) {
    fechar();
    aoEscolherMissao(missao);
  }

  // ---------- Abrir e fechar ----------

  function fechar() {
    npcAberto = null;
    interfaceDoNpc.hidden = true;
    balao.hidden = true;
    aoSair();
  }

  return {
    estaAberto: () => npcAberto !== null,

    abrir(npc) {
      npcAberto = npc;
      momentoQueAbriu = performance.now();
      interfaceDoNpc.hidden = false;
      balao.classList.add('placa');
      listaDoNpc.hidden = false;
      mostrarQuadro();
    },

    // Fecha sem avisar (ex.: saiu da tela)
    esconder() {
      npcAberto = null;
      interfaceDoNpc.hidden = true;
      balao.hidden = true;
    },
  };
}
