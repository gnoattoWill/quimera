// Criação de personagem (GDD 3 e 4), dentro do próprio laboratório, no tanque escolhido:
// 1. O personagem aparece no tanque (o modelo é fixo, do arquivo personagem.fbx).
//    Arrastar o dedo para os lados gira ele. "Criar save" leva ao nome.
// 2. Nome. Em branco, o personagem se chama NOME_PADRAO.
// 3. Aviso de confirmação e, ao confirmar, o personagem desperta no tanque.
import { APARENCIA_PADRAO, clonarAparencia } from './aparencia.js';
import { mostrarPessoaNoTanque } from './tanqueDeVidro.js';
import { atualizarMundoDoHub } from './mundoDoHub.js';
import { enquadrarTanque } from './camera.js';

const VELOCIDADE_DO_GIRO_COM_O_DEDO = 0.012; // radianos por pixel arrastado
const SUAVIDADE_DO_GIRO = 6;

export const NOME_PADRAO = 'Filho';
export const TAMANHO_MAXIMO_DO_NOME = 12;

// aoVoltar(): volta para a escolha do save sem criar nada.
// aoConcluir(indiceDoTanque, nome, aparencia): cria o save e o personagem desperta.
export function criarTelaDeCriacao({ mundo, aoVoltar, aoConcluir }) {
  // ---------- Interface (HTML por cima do 3D) ----------
  const interfaceDeCriacao = document.getElementById('interfaceDeCriacao');
  const faseDaAparencia = document.getElementById('faseDaAparencia');
  const faseDoNome = document.getElementById('faseDoNome');
  const formularioDoNome = document.getElementById('formularioDoNome');
  const campoDoNome = document.getElementById('campoDoNome');
  const contadorDoNome = document.getElementById('contadorDoNome');
  const confirmacaoDeCriacao = document.getElementById('confirmacaoDeCriacao');
  const textoDaConfirmacaoDeCriacao = document.getElementById('textoDaConfirmacaoDeCriacao');

  campoDoNome.maxLength = TAMANHO_MAXIMO_DO_NOME;
  campoDoNome.placeholder = NOME_PADRAO;

  let indiceDoTanque = 0;
  let tanque = null;
  let nomeEscolhido = NOME_PADRAO;
  let anguloDoPersonagem = 0; // giro do personagem no tubo (0 = de frente)
  let anguloDesejado = 0;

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

  // ----- Parte 1: o personagem no tanque -----
  function mostrarFaseDoPersonagem() {
    faseDaAparencia.hidden = false;
    faseDoNome.hidden = true;
    mostrarPessoaNoTanque(tanque, APARENCIA_PADRAO, 'normal');
  }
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
    textoDaConfirmacaoDeCriacao.textContent = 'Criar ' + nomeEscolhido + '? Depois de criado, o nome não pode ser mudado.';
    confirmacaoDeCriacao.hidden = false;
  });
  document.getElementById('botaoVoltarDoNome').addEventListener('click', () => {
    campoDoNome.blur();
    mostrarFaseDoPersonagem();
  });

  // ----- Parte 3: aviso -----
  document.getElementById('botaoCancelarCriacao').addEventListener('click', () => {
    confirmacaoDeCriacao.hidden = true;
  });
  document.getElementById('botaoConfirmarCriacao').addEventListener('click', () => {
    confirmacaoDeCriacao.hidden = true;
    aoConcluir(indiceDoTanque, nomeEscolhido, clonarAparencia(APARENCIA_PADRAO));
  });

  return {
    cena: mundo.cena,
    camera: mundo.camera,
    usaJoystick: false,

    // parametros.indiceDoTanque: em qual tanque vazio o personagem está sendo criado
    entrar(parametros) {
      indiceDoTanque = parametros.indiceDoTanque;
      tanque = mundo.tanquesDoHub[indiceDoTanque].tanque;
      nomeEscolhido = NOME_PADRAO;
      campoDoNome.value = '';
      confirmacaoDeCriacao.hidden = true;
      interfaceDeCriacao.hidden = false;
      anguloDoPersonagem = 0;
      anguloDesejado = 0;
      mostrarFaseDoPersonagem(); // a silhueta do tanque ganha cor
    },

    sair() {
      interfaceDeCriacao.hidden = true;
      confirmacaoDeCriacao.hidden = true;
    },

    atualizar(segundosDesdeUltimoQuadro) {
      atualizarMundoDoHub(mundo, segundosDesdeUltimoQuadro);
      // O personagem fica virado para onde o jogador girou com o dedo
      const fracao = 1 - Math.exp(-SUAVIDADE_DO_GIRO * segundosDesdeUltimoQuadro);
      anguloDoPersonagem += (anguloDesejado - anguloDoPersonagem) * fracao;
      tanque.pessoa.rotation.y = anguloDoPersonagem;
      enquadrarTanque(mundo.camera, tanque.grupo.position, 'criacao', segundosDesdeUltimoQuadro);
    },

    // Arrastar o dedo para os lados gira o personagem dentro do tubo
    aoArrastar(deslocamentoX) {
      anguloDesejado += deslocamentoX * VELOCIDADE_DO_GIRO_COM_O_DEDO;
      anguloDoPersonagem = anguloDesejado;
    },
  };
}
