// Visualizador das animações dos NPCs: abre com index.html?visualizar=animacoes.
// Mostra um NPC por vez, grande no meio da tela, e botões para tocar cada animação:
// parado (respirando), falar (gestos de conversa), martelar (cutscene da forja) e mexer (sem
// uso desde que o restaurante virou de espetos, versão 0.20.55). Os botões ‹ e › trocam de NPC.
// Objetos (Baú, Quadro) não se mexem, então os botões de animação ficam apagados neles.
import * as THREE from 'three';
import { criarNpc, IDS_DOS_NPCS } from './npcs.js';

const VELOCIDADE_DO_GIRO = 0.5; // radianos por segundo quando está girando sozinho
const SUAVIDADE_DO_GIRO = 6;
const NOMES_DOS_NPCS = {
  bauDeArmas: 'Baú de armas', ferreiro: 'Ferreiro', cozinheiro: 'Cozinheiro',
  quadroDeMissoes: 'Quadro de missões',
};
// Animações: nome no botão e ação da cutscene (null = só a animação normal)
const ANIMACOES = {
  parado: { nome: 'Parado', estaFalando: false, acao: null },
  falar: { nome: 'Falar', estaFalando: true, acao: null },
  martelar: { nome: 'Martelar', estaFalando: false, acao: 'martelar' },
  mexer: { nome: 'Mexer', estaFalando: false, acao: 'mexer' },
};

export function criarTelaDasAnimacoes() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x24183a);
  cena.add(new THREE.HemisphereLight(0xc8b8ff, 0x3a2a1a, 1.6));
  const luzPrincipal = new THREE.DirectionalLight(0xfff0dd, 2.2);
  luzPrincipal.position.set(2, 4, 3);
  cena.add(luzPrincipal);
  const chao = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshLambertMaterial({ color: 0x3a2c50 }));
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 30);
  const suporte = new THREE.Group(); // gira o NPC
  cena.add(suporte);

  // Interface montada aqui mesmo (título, nome do NPC e a grade de botões)
  const interfaceDasAnimacoes = document.createElement('div');
  interfaceDasAnimacoes.id = 'interfaceDasAnimacoes';
  interfaceDasAnimacoes.hidden = true;
  const titulo = document.createElement('div');
  titulo.className = 'tituloDasAnimacoes';
  titulo.textContent = 'Animações dos NPCs';
  const informacao = document.createElement('div');
  informacao.className = 'informacaoDasAnimacoes';
  const botoes = document.createElement('div');
  botoes.className = 'botoesDoVisualizador';
  interfaceDasAnimacoes.append(titulo, informacao, botoes);
  document.body.append(interfaceDasAnimacoes);

  let indiceDoNpc = 0;
  let npc = null;
  let nomeDaAnimacao = 'parado';
  let tempoDaAnimacao = 0;
  let estaGirando = false;
  let anguloAtual = 0;
  let anguloDesejado = 0;
  const caixa = new THREE.Box3();
  const tamanho = new THREE.Vector3();
  let alturaDoNpc = 2;

  function criarBotao(texto, aoTocar) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = texto;
    botao.addEventListener('click', aoTocar);
    botoes.append(botao);
    return botao;
  }

  criarBotao('‹ NPC', () => mostrarNpc(indiceDoNpc - 1));
  criarBotao('NPC ›', () => mostrarNpc(indiceDoNpc + 1));
  const botaoGirar = criarBotao('Girar', () => {
    estaGirando = !estaGirando;
    botaoGirar.textContent = estaGirando ? 'Parar giro' : 'Girar';
    anguloDesejado = anguloAtual;
  });
  criarBotao('Frente', () => {
    estaGirando = false;
    botaoGirar.textContent = 'Girar';
    anguloDesejado = anguloAtual - Math.atan2(Math.sin(anguloAtual), Math.cos(anguloAtual));
  });
  const botoesDasAnimacoes = {};
  for (const [nome, animacao] of Object.entries(ANIMACOES)) {
    botoesDasAnimacoes[nome] = criarBotao(animacao.nome, () => tocarAnimacao(nome));
  }

  function tocarAnimacao(nome) {
    if (npc.ehObjeto) return;
    escolherAnimacao(nome);
  }

  // Começa a animação do zero e marca o botão dela
  function escolherAnimacao(nome) {
    nomeDaAnimacao = nome;
    tempoDaAnimacao = 0;
    for (const [nomeDoBotao, botao] of Object.entries(botoesDasAnimacoes)) {
      botao.classList.toggle('botaoEscolhido', nomeDoBotao === nome);
    }
    escreverInformacao();
  }

  function escreverInformacao() {
    const nomeDoNpc = NOMES_DOS_NPCS[npc.id] || npc.id;
    informacao.textContent = (indiceDoNpc + 1) + '/' + IDS_DOS_NPCS.length + ' · ' + nomeDoNpc +
      (npc.ehObjeto ? ' (objeto: não se mexe)' : ' · ' + ANIMACOES[nomeDaAnimacao].nome);
  }

  // Troca o NPC mostrado (dá a volta na lista)
  function mostrarNpc(indice) {
    indiceDoNpc = (indice + IDS_DOS_NPCS.length) % IDS_DOS_NPCS.length;
    suporte.clear();
    npc = criarNpc(IDS_DOS_NPCS[indiceDoNpc]);
    npc.modelo.position.set(0, 0, 0);
    npc.modelo.rotation.set(0, 0, 0);
    suporte.add(npc.modelo);
    caixa.setFromObject(npc.modelo);
    caixa.getSize(tamanho);
    alturaDoNpc = Math.max(tamanho.y, tamanho.x * 0.8, 0.6);
    for (const botao of Object.values(botoesDasAnimacoes)) botao.classList.toggle('apagado', npc.ehObjeto);
    escolherAnimacao('parado');
  }

  return {
    cena,
    camera,
    usaJoystick: false,

    entrar() {
      interfaceDasAnimacoes.hidden = false;
      mostrarNpc(0);
    },

    sair() {
      interfaceDasAnimacoes.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      if (estaGirando) {
        anguloDesejado += VELOCIDADE_DO_GIRO * segundosDesdeUltimoQuadro;
        anguloAtual = anguloDesejado;
      } else {
        anguloAtual += (anguloDesejado - anguloAtual) * (1 - Math.exp(-SUAVIDADE_DO_GIRO * segundosDesdeUltimoQuadro));
      }
      suporte.rotation.y = anguloAtual;
      // A câmera enquadra o NPC inteiro, um pouco acima do meio (os botões ficam embaixo)
      const distancia = alturaDoNpc * 2.1 + 1.2;
      camera.position.set(0, alturaDoNpc * 0.75, distancia);
      camera.lookAt(0, alturaDoNpc * 0.42, 0);

      tempoDaAnimacao += segundosDesdeUltimoQuadro;
      const animacao = ANIMACOES[nomeDaAnimacao];
      npc.atualizar(segundosDesdeUltimoQuadro, animacao.estaFalando);
      if (animacao.acao) npc.aplicarAcao(animacao.acao, tempoDaAnimacao);
    },

    // Deslizar para os lados troca de NPC
    aoDeslizar(direcaoX, direcaoY, nomeDaDirecao) {
      if (nomeDaDirecao === 'direita') mostrarNpc(indiceDoNpc - 1);
      else if (nomeDaDirecao === 'esquerda') mostrarNpc(indiceDoNpc + 1);
    },
  };
}
