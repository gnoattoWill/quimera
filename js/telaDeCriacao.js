// Criação de personagem (GDD 3 e 4), em duas partes:
// 1. Nome: campo de texto. Em branco, o personagem se chama NOME_PADRAO.
// 2. Aparência: personagem no tanque à esquerda, categorias à direita.
//    Tocar numa categoria abre a grade de prévias das opções.
import * as THREE from 'three';
import { CATEGORIAS_DE_APARENCIA, APARENCIA_PADRAO } from './aparencia.js';
import { criarTanqueDeVidro, mostrarPessoaNoTanque, animarTanque } from './tanqueDeVidro.js';
import { desenharPrevia } from './previasDeAparencia.js';

export const NOME_PADRAO = 'Filho';
export const TAMANHO_MAXIMO_DO_NOME = 12;
const COR_DO_FUNDO = 0x0b0614;

// aoVoltar(): volta para a tela dos tanques sem criar nada.
// aoConcluir(indiceDoTanque, nome, aparencia): cria o save e começa a jogar.
export function criarTelaDeCriacao({ renderizador, aoVoltar, aoConcluir }) {
  // ---------- Cena 3D: um tanque grande ----------
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR_DO_FUNDO);
  cena.fog = new THREE.Fog(COR_DO_FUNDO, 8, 16);
  cena.add(new THREE.AmbientLight(0x8a7abc, 1.5));
  const luzDaFrente = new THREE.DirectionalLight(0xffd0a0, 1.8);
  luzDaFrente.position.set(1, 4, 5);
  cena.add(luzDaFrente);

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshLambertMaterial({ color: 0x2a1f1a }));
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);

  const tanque = criarTanqueDeVidro();
  cena.add(tanque.grupo);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 30);
  camera.position.set(0, 1.75, 6.4);
  camera.lookAt(0, 1.5, 0);
  // Desloca a imagem para o tanque ficar na metade esquerda da tela (a direita é das categorias).
  // Os números são proporções da tela, então funciona em qualquer tamanho.
  camera.setViewOffset(1, 1, 0.22, 0, 1, 1);

  // ---------- Interface (HTML por cima do 3D) ----------
  const interfaceDeCriacao = document.getElementById('interfaceDeCriacao');
  const faseDoNome = document.getElementById('faseDoNome');
  const faseDaAparencia = document.getElementById('faseDaAparencia');
  const formularioDoNome = document.getElementById('formularioDoNome');
  const campoDoNome = document.getElementById('campoDoNome');
  const nomeNaCriacao = document.getElementById('nomeNaCriacao');
  const listaDeCategorias = document.getElementById('listaDeCategorias');
  const gradeDeOpcoes = document.getElementById('gradeDeOpcoes');
  const tituloDaGrade = document.getElementById('tituloDaGrade');
  const itensDaGrade = document.getElementById('itensDaGrade');

  const contadorDoNome = document.getElementById('contadorDoNome');
  const confirmacaoDeCriacao = document.getElementById('confirmacaoDeCriacao');
  const textoDaConfirmacaoDeCriacao = document.getElementById('textoDaConfirmacaoDeCriacao');

  campoDoNome.maxLength = TAMANHO_MAXIMO_DO_NOME;
  campoDoNome.placeholder = NOME_PADRAO;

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

  let indiceDoTanque = 0;
  let nomeEscolhido = NOME_PADRAO;
  let aparenciaEscolhida = { ...APARENCIA_PADRAO };
  let tempoDaAnimacao = 0;

  // Um botão por categoria na lista da direita
  for (const categoria of CATEGORIAS_DE_APARENCIA) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'botaoDeCategoria';
    botao.textContent = categoria.nome;
    botao.addEventListener('click', () => abrirGrade(categoria));
    listaDeCategorias.appendChild(botao);
  }

  // ----- Parte 1: nome -----
  function mostrarFaseDoNome() {
    faseDoNome.hidden = false;
    faseDaAparencia.hidden = true;
    mostrarPessoaNoTanque(tanque, null); // ainda é só uma silhueta
  }

  formularioDoNome.addEventListener('submit', (evento) => {
    evento.preventDefault(); // não recarrega a página
    limitarNome();
    nomeEscolhido = Array.from(campoDoNome.value.trim()).slice(0, TAMANHO_MAXIMO_DO_NOME).join('') || NOME_PADRAO;
    campoDoNome.blur(); // fecha o teclado do celular
    mostrarFaseDaAparencia();
  });
  document.getElementById('botaoVoltarDoNome').addEventListener('click', () => {
    campoDoNome.blur();
    aoVoltar();
  });

  // ----- Parte 2: aparência -----
  function mostrarFaseDaAparencia() {
    faseDoNome.hidden = true;
    faseDaAparencia.hidden = false;
    nomeNaCriacao.textContent = nomeEscolhido;
    fecharGrade();
    mostrarPessoaNoTanque(tanque, aparenciaEscolhida); // a silhueta ganha cor
  }

  function abrirGrade(categoria) {
    listaDeCategorias.hidden = true;
    gradeDeOpcoes.hidden = false;
    tituloDaGrade.textContent = categoria.nome;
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

      botao.addEventListener('click', () => {
        aparenciaEscolhida[categoria.id] = opcao.id;
        mostrarPessoaNoTanque(tanque, aparenciaEscolhida);
        // Redesenha a grade: a marcação muda e as prévias de pele e cabeça afetam as outras
        abrirGrade(categoria);
      });
      itensDaGrade.appendChild(botao);
    }
  }

  function fecharGrade() {
    gradeDeOpcoes.hidden = true;
    listaDeCategorias.hidden = false;
  }

  document.getElementById('botaoVoltarDaGrade').addEventListener('click', fecharGrade);
  document.getElementById('botaoVoltarDaAparencia').addEventListener('click', mostrarFaseDoNome);
  // Aviso antes de criar: depois de criado, não dá para voltar atrás
  document.getElementById('botaoPronto').addEventListener('click', () => {
    textoDaConfirmacaoDeCriacao.textContent =
      'Criar ' + nomeEscolhido + '? Depois de criado, o nome e a aparência não podem ser mudados.';
    confirmacaoDeCriacao.hidden = false;
  });
  document.getElementById('botaoCancelarCriacao').addEventListener('click', () => {
    confirmacaoDeCriacao.hidden = true;
  });
  document.getElementById('botaoConfirmarCriacao').addEventListener('click', () => {
    confirmacaoDeCriacao.hidden = true;
    aoConcluir(indiceDoTanque, nomeEscolhido, { ...aparenciaEscolhida });
  });

  return {
    cena,
    camera,
    usaJoystick: false,

    // parametros.indiceDoTanque: em qual tanque vazio o personagem está sendo criado
    entrar(parametros) {
      indiceDoTanque = parametros.indiceDoTanque;
      nomeEscolhido = NOME_PADRAO;
      aparenciaEscolhida = { ...APARENCIA_PADRAO };
      campoDoNome.value = '';
      limitarNome();
      confirmacaoDeCriacao.hidden = true;
      interfaceDeCriacao.hidden = false;
      mostrarFaseDoNome();
    },

    sair() {
      interfaceDeCriacao.hidden = true;
      confirmacaoDeCriacao.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      tempoDaAnimacao += segundosDesdeUltimoQuadro;
      animarTanque(tanque, segundosDesdeUltimoQuadro, tempoDaAnimacao, 0);
      // Gira mais que no menu, para mostrar os lados e a nuca (rabo de cavalo, moicano)
      tanque.pessoa.rotation.y = Math.sin(tempoDaAnimacao * 0.6) * 0.7;
    },
  };
}
