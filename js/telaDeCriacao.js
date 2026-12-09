// Criação de personagem (GDD 3 e 4), dentro do próprio laboratório, no tanque escolhido:
// 1. Aparência: personagem no tanque à esquerda, categorias à direita.
//    Tocar numa categoria abre a grade de prévias. Tocar numa opção mostra no personagem;
//    "Escolher" confirma e volta às categorias, "Cancelar" desfaz.
// 2. "Criar save" leva ao nome (no final). Em branco, o personagem se chama NOME_PADRAO.
// 3. Aviso de confirmação e, ao confirmar, o personagem desperta no tanque.
import { CURVATURA_DO_HUB } from './hub.js';
import {
  CATEGORIAS_DE_APARENCIA, APARENCIA_PADRAO, NOMES_DOS_AJUSTES, clonarAparencia,
} from './aparencia.js';
import { mostrarPessoaNoTanque } from './tanqueDeVidro.js';
import { desenharPrevia } from './previasDeAparencia.js';
import { atualizarMundoDoHub } from './mundoDoHub.js';
import { enquadrarTanque, comecarTransicaoDeCamera } from './camera.js';

// Categorias da cabeça: ao escolher estas, a câmera aproxima do rosto
const CATEGORIAS_DO_ROSTO = new Set(['formatoDaCabeca', 'cabelo', 'orelhas', 'sobrancelha', 'olhos', 'nariz', 'boca']);
const VELOCIDADE_DO_GIRO_COM_O_DEDO = 0.012; // radianos por pixel arrastado
const SUAVIDADE_DO_GIRO = 6; // ao voltar o rosto para a frente

export const NOME_PADRAO = 'Filho';
export const TAMANHO_MAXIMO_DO_NOME = 12;

// aoVoltar(): volta para a escolha do save sem criar nada.
// aoConcluir(indiceDoTanque, nome, aparencia): cria o save e o personagem desperta.
export function criarTelaDeCriacao({ mundo, renderizador, aoVoltar, aoConcluir }) {
  // ---------- Interface (HTML por cima do 3D) ----------
  const interfaceDeCriacao = document.getElementById('interfaceDeCriacao');
  const faseDaAparencia = document.getElementById('faseDaAparencia');
  const faseDoNome = document.getElementById('faseDoNome');
  const formularioDoNome = document.getElementById('formularioDoNome');
  const campoDoNome = document.getElementById('campoDoNome');
  const contadorDoNome = document.getElementById('contadorDoNome');
  const listaDeCategorias = document.getElementById('listaDeCategorias');
  // A lista fica no meio da tela: o "clique" do toque que escolheu o tanque poderia cair numa
  // categoria. Por isso a lista ignora toques logo depois de a tela abrir.
  const TEMPO_SEM_TOQUE_DEPOIS_DE_ABRIR = 400; // milissegundos
  let momentoQueAbriu = 0;
  listaDeCategorias.addEventListener('click', (evento) => {
    if (performance.now() - momentoQueAbriu < TEMPO_SEM_TOQUE_DEPOIS_DE_ABRIR) evento.stopPropagation();
  }, true); // fase de captura: chega antes dos botões
  const gradeDeOpcoes = document.getElementById('gradeDeOpcoes');
  const tituloDaGrade = document.getElementById('tituloDaGrade');
  const itensDaGrade = document.getElementById('itensDaGrade');
  const ajustesDaGrade = document.getElementById('ajustesDaGrade');
  const botoesDasCategorias = document.getElementById('botoesDasCategorias');
  const botoesDaGrade = document.getElementById('botoesDaGrade');
  const confirmacaoDeCriacao = document.getElementById('confirmacaoDeCriacao');
  const textoDaConfirmacaoDeCriacao = document.getElementById('textoDaConfirmacaoDeCriacao');

  campoDoNome.maxLength = TAMANHO_MAXIMO_DO_NOME;
  campoDoNome.placeholder = NOME_PADRAO;

  let indiceDoTanque = 0;
  let tanque = null;
  let nomeEscolhido = NOME_PADRAO;
  let aparenciaEscolhida = clonarAparencia(APARENCIA_PADRAO);
  let categoriaAberta = null; // categoria da grade aberta (null = mostrando a lista)
  let opcaoAntesDeAbrir = null; // para o "Cancelar" desfazer
  let ajustesAntesDeAbrir = null;
  let estaVendoORosto = false; // câmera perto do rosto
  let anguloDoPersonagem = 0; // giro do personagem no tubo (0 = de frente)
  let anguloDesejado = 0;

  function aproximarDoRosto(deveAproximar) {
    if (deveAproximar === estaVendoORosto) return;
    estaVendoORosto = deveAproximar;
    comecarTransicaoDeCamera();
    // Ao aproximar, vira o rosto para a frente (pela volta mais curta)
    if (deveAproximar) anguloDesejado = Math.round(anguloDoPersonagem / (Math.PI * 2)) * Math.PI * 2;
  }

  // O teclado de alguns celulares Android ignora o maxLength enquanto a palavra está sendo
  // digitada (com sugestões). Por isso o nome também é cortado aqui, a cada letra.
  function limitarNome() {
    const letras = Array.from(campoDoNome.value); // Array.from conta emoji como uma letra só
    if (letras.length > TAMANHO_MAXIMO_DO_NOME) {
      campoDoNome.value = letras.slice(0, TAMANHO_MAXIMO_DO_NOME).join('');
    }
    contadorDoNome.textContent = Array.from(campoDoNome.value).length + '/' + TAMANHO_MAXIMO_DO_NOME;
  }
  campoDoNome.addEventListener('input', limitarNome);
  campoDoNome.addEventListener('compositionend', limitarNome);

  // Um botão por categoria na lista da direita
  for (const categoria of CATEGORIAS_DE_APARENCIA) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'botaoDeCategoria';
    botao.textContent = categoria.nome;
    botao.addEventListener('click', () => abrirGrade(categoria));
    listaDeCategorias.appendChild(botao);
  }

  // ----- Parte 1: aparência -----
  function mostrarFaseDaAparencia() {
    faseDaAparencia.hidden = false;
    faseDoNome.hidden = true;
    fecharGrade();
    mostrarPessoaNoTanque(tanque, aparenciaEscolhida, 'normal');
  }

  function abrirGrade(categoria) {
    categoriaAberta = categoria;
    opcaoAntesDeAbrir = aparenciaEscolhida[categoria.id];
    ajustesAntesDeAbrir = categoria.ajustes ? { ...aparenciaEscolhida.ajustes[categoria.id] } : null;
    listaDeCategorias.hidden = true;
    gradeDeOpcoes.hidden = false;
    botoesDasCategorias.hidden = true;
    botoesDaGrade.hidden = false;
    tituloDaGrade.textContent = categoria.nome;
    aproximarDoRosto(CATEGORIAS_DO_ROSTO.has(categoria.id));
    criarControlesDeAjuste(categoria);
    desenharGrade();
  }

  // Controles deslizantes de tamanho, altura e distância (só nas partes do rosto que têm)
  function criarControlesDeAjuste(categoria) {
    ajustesDaGrade.replaceChildren();
    if (!categoria.ajustes) return;
    for (const nomeDoAjuste of categoria.ajustes) {
      const rotulo = document.createElement('label');
      rotulo.className = 'ajusteDaGrade';
      rotulo.textContent = NOMES_DOS_AJUSTES[nomeDoAjuste];
      const controle = document.createElement('input');
      controle.type = 'range';
      controle.min = '-1';
      controle.max = '1';
      controle.step = '0.05';
      controle.value = String(aparenciaEscolhida.ajustes[categoria.id][nomeDoAjuste]);
      // Enquanto arrasta: muda o personagem na hora
      controle.addEventListener('input', () => {
        aparenciaEscolhida.ajustes[categoria.id][nomeDoAjuste] = Number(controle.value);
        mostrarPessoaNoTanque(tanque, aparenciaEscolhida, 'normal');
      });
      // Ao soltar: redesenha as miniaturas com o novo ajuste
      controle.addEventListener('change', desenharGrade);
      rotulo.appendChild(controle);
      ajustesDaGrade.appendChild(rotulo);
    }
  }

  function desenharGrade() {
    const categoria = categoriaAberta;
    itensDaGrade.replaceChildren();
    for (const opcao of categoria.opcoes) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'opcaoDaGrade';
      if (aparenciaEscolhida[categoria.id] === opcao.id) botao.classList.add('escolhida');

      // Prévia: a cabeça atual, trocando só esta categoria pela opção do botão
      const aparenciaDaPrevia = { ...aparenciaEscolhida, [categoria.id]: opcao.id };
      botao.appendChild(desenharPrevia(renderizador, aparenciaDaPrevia));
      const nomeDaOpcao = document.createElement('span');
      nomeDaOpcao.textContent = opcao.nome;
      botao.appendChild(nomeDaOpcao);

      // Tocar numa opção só experimenta: mostra no personagem e marca na grade
      botao.addEventListener('click', () => {
        aparenciaEscolhida[categoria.id] = opcao.id;
        mostrarPessoaNoTanque(tanque, aparenciaEscolhida, 'normal');
        for (const outroBotao of itensDaGrade.children) outroBotao.classList.remove('escolhida');
        botao.classList.add('escolhida');
      });
      itensDaGrade.appendChild(botao);
    }
  }

  function fecharGrade() {
    aproximarDoRosto(false);
    categoriaAberta = null;
    gradeDeOpcoes.hidden = true;
    listaDeCategorias.hidden = false;
    botoesDaGrade.hidden = true;
    botoesDasCategorias.hidden = false;
  }

  // "Escolher": fica com a opção marcada
  document.getElementById('botaoEscolherOpcao').addEventListener('click', fecharGrade);
  // "Cancelar": volta para a opção que estava antes de abrir a grade
  document.getElementById('botaoCancelarOpcao').addEventListener('click', () => {
    aparenciaEscolhida[categoriaAberta.id] = opcaoAntesDeAbrir;
    if (ajustesAntesDeAbrir) aparenciaEscolhida.ajustes[categoriaAberta.id] = ajustesAntesDeAbrir;
    mostrarPessoaNoTanque(tanque, aparenciaEscolhida, 'normal');
    fecharGrade();
  });
  document.getElementById('botaoVoltarDaAparencia').addEventListener('click', () => aoVoltar());
  document.getElementById('botaoCriarSave').addEventListener('click', mostrarFaseDoNome);

  // ----- Parte 2: nome -----
  function mostrarFaseDoNome() {
    faseDaAparencia.hidden = true;
    faseDoNome.hidden = false;
    limitarNome();
  }

  formularioDoNome.addEventListener('submit', (evento) => {
    evento.preventDefault(); // não recarrega a página
    limitarNome();
    nomeEscolhido = Array.from(campoDoNome.value.trim()).slice(0, TAMANHO_MAXIMO_DO_NOME).join('') || NOME_PADRAO;
    campoDoNome.blur(); // fecha o teclado do celular
    // Aviso antes de criar: depois de criado, não dá para voltar atrás
    textoDaConfirmacaoDeCriacao.textContent =
      'Criar ' + nomeEscolhido + '? Depois de criado, o nome e a aparência não podem ser mudados.';
    confirmacaoDeCriacao.hidden = false;
  });
  document.getElementById('botaoVoltarDoNome').addEventListener('click', () => {
    campoDoNome.blur();
    mostrarFaseDaAparencia();
  });

  // ----- Parte 3: aviso -----
  document.getElementById('botaoCancelarCriacao').addEventListener('click', () => {
    confirmacaoDeCriacao.hidden = true;
  });
  document.getElementById('botaoConfirmarCriacao').addEventListener('click', () => {
    confirmacaoDeCriacao.hidden = true;
    aoConcluir(indiceDoTanque, nomeEscolhido, clonarAparencia(aparenciaEscolhida));
  });

  return {
    cena: mundo.cena,
    camera: mundo.camera,
    usaJoystick: false,
    curvaturaRedonda: CURVATURA_DO_HUB, // hub.js: o horizonte não entorta ao girar

    // parametros.indiceDoTanque: em qual tanque vazio o personagem está sendo criado
    entrar(parametros) {
      momentoQueAbriu = performance.now();
      indiceDoTanque = parametros.indiceDoTanque;
      tanque = mundo.tanquesDoHub[indiceDoTanque].tanque;
      nomeEscolhido = NOME_PADRAO;
      aparenciaEscolhida = clonarAparencia(APARENCIA_PADRAO);
      campoDoNome.value = '';
      confirmacaoDeCriacao.hidden = true;
      interfaceDeCriacao.hidden = false;
      estaVendoORosto = false;
      anguloDoPersonagem = 0;
      anguloDesejado = 0;
      mostrarFaseDaAparencia(); // a silhueta do tanque ganha cor
    },

    sair() {
      interfaceDeCriacao.hidden = true;
      confirmacaoDeCriacao.hidden = true;
      if (tanque) for (const bolha of tanque.bolhas) bolha.visible = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro);
      // O personagem fica virado para onde o jogador girou com o dedo
      const fracao = 1 - Math.exp(-SUAVIDADE_DO_GIRO * segundosDesdeUltimoQuadro);
      anguloDoPersonagem += (anguloDesejado - anguloDoPersonagem) * fracao;
      tanque.pessoa.rotation.y = anguloDoPersonagem;
      // Perto do rosto, as bolhas atrapalham a visão: somem até a câmera se afastar
      for (const bolha of tanque.bolhas) bolha.visible = !estaVendoORosto;
      enquadrarTanque(mundo.camera, tanque.grupo.position, estaVendoORosto ? 'criacaoRosto' : 'criacao', segundosDesdeUltimoQuadro);
    },

    // Arrastar o dedo para os lados gira o personagem dentro do tubo
    aoArrastar(deslocamentoX) {
      anguloDesejado += deslocamentoX * VELOCIDADE_DO_GIRO_COM_O_DEDO;
      anguloDoPersonagem = anguloDesejado;
    },
  };
}
