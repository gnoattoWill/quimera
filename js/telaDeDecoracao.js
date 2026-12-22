// Loja e arrumação da decoração (versão 1.0.46, etapa R10; GDD 9.0.45 e 9.0.56). Abre pelos botões "Arrumar"
// da ilha de casa e do quarto, pelo "Decorar" da Lontra e pelo baú de roupas. Ocupa a parte de baixo da
// tela; em cima se vê a casa, e o enfeite aparece na hora, mesmo antes de comprar (fechou sem comprar,
// some). Os enfeites soltos se arrastam com o dedo (versão 1.0.56, arrumadorDeEnfeites.js); arrastar o
// chão anda pela ilha. Na outra aba, os marcos que dão pérolas. O jogo espera enquanto ela está aberta.
import { comprarDecoracao, foiComprado, lerMontado, montarDecoracao } from './decoracao.js';
import { listarCopias } from './gradeDosEnfeites.js';
import { contarPerolasLivres, escreverPerolas } from './perolas.js';
import { MARCOS, marcoFoiCumprido } from './marcos.js';

const METROS_POR_LARGURA_DA_TELA = 8; // arrastando o chão da ilha

// aoMostrar(lugar, id): põe um enfeite fixo ou uma roupa (sem guardar); aoComprar(), aoTocar(): sons;
// aoFechar(): volta a casa ao que está guardado
export function criarTelaDeDecoracao({ aoMostrar, aoComprar, aoTocar, aoFechar }) {
  const achar = (id) => document.getElementById(id);
  const tela = achar('telaDeDecoracao');
  const abas = [achar('abaDeDecorar'), achar('abaDosMarcos')];
  const paginas = [achar('lojaDaDecoracao'), achar('listaDeMarcos')];
  const perolasDaLoja = achar('perolasDaLoja').querySelector('span');
  const botoesDosLugares = achar('lugaresDaDecoracao');
  const cartoes = achar('opcoesDaDecoracao');
  const botaoDeComprar = achar('botaoComprarDecoracao');
  const botaoDeGirar = achar('botaoGirarEnfeite');
  const botaoDeGuardar = achar('botaoGuardarEnfeite');
  const dica = achar('dicaDeArrumar');
  let lugares = []; // os da ilha, os do quarto (versão 1.0.53) ou as roupas
  let lugar = null;
  let escolhida = null; // o id da opção à mostra (null: nada)
  let arrumador = null; // null: roupas, que não têm grade
  let estaSemEspaco = false;
  let dedoNaTela = null; // { id, x, pegou }

  function criarBotaoDoLugar(este) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = este.nome;
    botao.addEventListener('click', () => {
      aoTocar();
      escolherLugar(este);
    });
    return botao;
  }

  function escolherLugar(novo) {
    // O que estava só à mostra volta ao que é dele
    if (!lugar.superficie) aoMostrar(lugar.id, lerMontado(lugar.id));
    comecarNoLugar(novo);
    mostrarLoja();
  }
  function comecarNoLugar(novo) {
    lugar = novo;
    estaSemEspaco = false;
    escolhida = lugar.superficie ? null : lerMontado(lugar.id);
    arrumador?.mostrarLugar(lugar.superficie ? lugar : null);
  }
  function escolherOpcao(id) {
    escolhida = id;
    if (lugar.superficie) estaSemEspaco = !arrumador.porOuEscolher(id);
    else {
      if (foiComprado(id)) montarDecoracao(lugar.id, id); // já é dele: troca na hora, de graça
      aoMostrar(lugar.id, id);
    }
    aoTocar();
    mostrarLoja();
  }
  // "À vista", "Guardado" ou, quando vêm vários, quantos estão à vista
  function descreverSolto(id) {
    const [quantos, total] = [arrumador.contarArrumados(id), listarCopias(id).length];
    if (total > 1) return quantos + ' de ' + total;
    return quantos ? 'À vista' : 'Guardado';
  }

  function mostrarLoja() {
    const livres = contarPerolasLivres();
    perolasDaLoja.textContent = String(livres);
    [...botoesDosLugares.children].forEach((botao, i) => botao.classList.toggle('escolhida', lugares[i] === lugar));
    cartoes.replaceChildren();
    cartoes.classList.toggle('emDuasLinhas', lugar.opcoes.length > 4);
    const montado = lugar.superficie ? undefined : lerMontado(lugar.id);
    const opcoes = lugar.superficie ? lugar.opcoes : [{ id: null, nome: lugar.semNada, preco: 0 }, ...lugar.opcoes];
    for (const { id, nome, preco, soNoVendedor } of opcoes) {
      const cartao = document.createElement('button');
      cartao.type = 'button';
      cartao.className = 'cartaoDaDecoracao';
      cartao.classList.toggle('escolhida', id === escolhida);
      const titulo = document.createElement('strong');
      titulo.textContent = nome;
      const situacao = document.createElement('small');
      if (id === montado) situacao.textContent = 'Usando';
      else if (id === null) situacao.textContent = 'Grátis';
      else if (foiComprado(id)) situacao.textContent = lugar.superficie ? descreverSolto(id) : 'É seu';
      else if (soNoVendedor) situacao.textContent = 'Nas ilhas';
      else {
        const icone = document.createElement('i');
        icone.className = 'iconeDePerola';
        situacao.append(icone, String(preco));
      }
      cartao.append(titulo, situacao);
      cartao.addEventListener('click', () => escolherOpcao(id));
      cartoes.appendChild(cartao);
    }
    // Só aparece com um enfeite ainda não comprado à mostra
    const opcao = lugar.opcoes.find(({ id }) => id === escolhida);
    const estaAVenda = Boolean(opcao) && !foiComprado(escolhida);
    const solto = lugar.superficie ? arrumador.lerEscolhida() : null;
    botaoDeGirar.hidden = !solto?.podeGirar;
    botaoDeGuardar.hidden = !solto || estaAVenda;
    dica.hidden = !lugar.superficie;
    dica.classList.toggle('alerta', estaSemEspaco);
    dica.textContent = estaSemEspaco ? 'Sem espaço! Guarde alguma coisa.' : solto ? 'Arraste para mudar de lugar' : 'Toque num enfeite para mexer nele';
    botaoDeComprar.hidden = !estaAVenda;
    if (!estaAVenda) return;
    // Versão 1.0.59: estas só se compram na ilha dele (vendedor.js)
    if (opcao.soNoVendedor) {
      botaoDeComprar.disabled = true;
      botaoDeComprar.textContent = 'Só no vendedor';
      return;
    }
    const faltam = opcao.preco - livres;
    botaoDeComprar.disabled = faltam > 0;
    botaoDeComprar.textContent = faltam > 0 ? (faltam === 1 ? 'Falta ' : 'Faltam ') + escreverPerolas(faltam) : 'Comprar';
  }

  // Primeiro os que faltam, com o quanto já foi feito
  function mostrarMarcos() {
    const lista = paginas[1];
    lista.replaceChildren();
    const daOnda = document.createElement('div');
    daOnda.className = 'linhaDoMarco';
    daOnda.innerHTML = '<span>Vença uma onda<small>Vale sempre</small></span><b>+1<i class="iconeDePerola"></i></b>';
    lista.appendChild(daOnda);
    for (const cumprido of [false, true]) {
      for (const marco of MARCOS) {
        if (marcoFoiCumprido(marco.id) !== cumprido) continue;
        const linha = document.createElement('div');
        linha.className = 'linhaDoMarco' + (cumprido ? ' cumprido' : '');
        const texto = document.createElement('span');
        texto.textContent = marco.nome;
        if (!cumprido && marco.meta > 1) {
          const quanto = document.createElement('small');
          quanto.textContent = Math.min(marco.medir(), marco.meta) + ' de ' + marco.meta;
          texto.appendChild(quanto);
        }
        const premio = document.createElement('b');
        const icone = document.createElement('i');
        icone.className = 'iconeDePerola';
        premio.append(cumprido ? '✓' : '+' + marco.perolas, icone);
        linha.append(texto, premio);
        lista.appendChild(linha);
      }
    }
    lista.scrollTop = 0;
  }

  function mostrarAba(aba) {
    abas.forEach((botao, i) => botao.classList.toggle('escolhida', i === aba));
    paginas.forEach((pagina, i) => { pagina.hidden = i !== aba; });
    if (aba === 0) mostrarLoja();
    else {
      mostrarMarcos();
      for (const coisa of [botaoDeGirar, botaoDeGuardar, botaoDeComprar, dica]) coisa.hidden = true;
    }
  }
  abas.forEach((botao, i) => botao.addEventListener('click', () => {
    aoTocar();
    mostrarAba(i);
  }));
  botaoDeComprar.addEventListener('click', () => {
    if (!(lugar.superficie ? comprarDecoracao(escolhida) : montarDecoracao(lugar.id, escolhida))) return;
    if (lugar.superficie) arrumador.ficarComProvisorio();
    aoComprar();
    mostrarLoja();
  });
  botaoDeGirar.addEventListener('click', () => {
    if (arrumador.girar()) aoTocar();
  });
  botaoDeGuardar.addEventListener('click', () => {
    arrumador.guardar();
    escolhida = null;
    estaSemEspaco = false;
    aoTocar();
    mostrarLoja();
  });

  // ---------- O dedo na parte de cima (versão 1.0.56) ----------
  // Em cima de um enfeite: pega e arrasta. Fora: anda pela ilha
  tela.addEventListener('pointerdown', (evento) => {
    if (evento.target !== tela || !arrumador || dedoNaTela || !lugar.superficie || paginas[0].hidden) return;
    const id = arrumador.pegar(evento.clientX, evento.clientY);
    dedoNaTela = { id: evento.pointerId, x: evento.clientX, pegou: Boolean(id) };
    tela.setPointerCapture?.(evento.pointerId);
    if (!id) return;
    lugar = lugares.find(({ opcoes }) => opcoes.some((opcao) => opcao.id === id));
    escolhida = id;
    estaSemEspaco = false;
    aoTocar();
    mostrarLoja();
  });
  tela.addEventListener('pointermove', (evento) => {
    if (evento.pointerId !== dedoNaTela?.id) return;
    if (dedoNaTela.pegou) arrumador.mover(evento.clientX, evento.clientY);
    else arrumador.andarComAVista(((dedoNaTela.x - evento.clientX) / window.innerWidth) * METROS_POR_LARGURA_DA_TELA);
    dedoNaTela.x = evento.clientX;
  });
  for (const nome of ['pointerup', 'pointercancel']) {
    tela.addEventListener(nome, (evento) => {
      if (evento.pointerId !== dedoNaTela?.id) return;
      if (dedoNaTela.pegou && arrumador.soltar()) aoTocar();
      dedoNaTela = null;
    });
  }
  function fechar() {
    tela.hidden = true;
    arrumador?.fechar();
    arrumador = dedoNaTela = null;
    document.body.classList.remove('naLoja');
  }
  achar('botaoFecharDecoracao').addEventListener('click', () => {
    fechar();
    aoFechar();
  });

  return {
    estaAberta: () => !tela.hidden,
    lerEnquadre: () => lugar.enquadre ?? null, // null: a grade inteira (camera.js)
    medirParteCoberta: () => tela.firstElementChild.offsetHeight / window.innerHeight,
    // Os lugares à venda (decoracao.js e roupas.js). arrumadorDaVez: já aberto
    abrir(lugaresDaVez, nomeDaAba, arrumadorDaVez = null) {
      arrumador = arrumadorDaVez;
      abas[0].textContent = nomeDaAba;
      lugares = lugaresDaVez;
      botoesDosLugares.replaceChildren(...lugares.map(criarBotaoDoLugar));
      tela.hidden = false;
      document.body.classList.add('naLoja'); // esconde o HUD: só a ilha e a loja
      comecarNoLugar(lugares[0]);
      mostrarAba(0);
    },
    fechar,
  };
}

// ---------- Aviso de pérola ganha ----------

const TEMPO_DO_AVISO = 3.4; // segundos

// { mostrar(ganhos), passarTempo(segundos), mostrarProximo(), esconder() }: um aviso por vez; muitos de uma vez (save de
// antes da R10) viram um só
export function criarAvisoDePerola(aoAparecer) {
  const aviso = document.getElementById('avisoDePerola');
  const titulo = aviso.querySelector('strong');
  const motivo = aviso.querySelector('small');
  const fila = [];
  let tempo = 0;

  return {
    mostrar(ganhos) {
      if (ganhos.length === 0) return;
      const total = ganhos.reduce((soma, ganho) => soma + ganho.perolas, 0);
      if (ganhos.length > 2) fila.push([total, 'Pelo que você já fez! Gaste na ostra ou decorando a casa.']);
      else for (const ganho of ganhos) fila.push([ganho.perolas, ganho.nome]);
    },
    // Todo quadro, até nas cenas e com telas abertas: o aviso some na hora certa
    passarTempo(segundos) {
      if (tempo <= 0) return;
      tempo -= segundos;
      if (tempo <= 0) aviso.hidden = true;
    },
    // Só quando nada importante está na tela
    mostrarProximo() {
      if (tempo > 0 || fila.length === 0) return;
      const [quantas, nome] = fila.shift();
      titulo.textContent = '+' + escreverPerolas(quantas) + '!';
      motivo.textContent = nome;
      aviso.hidden = false;
      tempo = TEMPO_DO_AVISO;
      aoAparecer();
    },
    // Fim da partida: o que ainda está na fila aparece na próxima
    esconder() {
      aviso.hidden = true;
      tempo = 0;
    },
  };
}
