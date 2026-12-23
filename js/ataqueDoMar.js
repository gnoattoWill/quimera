// O mar ataca (versão 1.0.50, pedido do dono: mais bullet hell): da ilha 2 em diante, durante a
// onda, a espuma ferve num lado da praia (o aviso) e uma fileira de bolhas atravessa a ilha, com um
// buraco por onde se passa. A espuma já mostra o buraco: ali ela não ferve. As pedras seguram as
// bolhas. Tomou o lugar do totem, removido na 1.0.49.
import { RAIO_DA_ILHA } from './ilhas.js';

// ===== Valores para ajustar testando =====
const PRIMEIRA_ILHA = 2;
const PRIMEIRA_ILHA_COM_DUAS_FILEIRAS = 4;
const ESPERA_DO_PRIMEIRO = 7; // segundos desde o começo da onda
const ESPERA_MINIMA = 10;
const ESPERA_MAXIMA = 14;
const AVISO = 1.4;
const ENTRE_FILEIRAS = 2.5;
const VELOCIDADE = 2.4; // m/s
const ENTRE_BOLHAS = 1.55; // metros
const MEIO_DO_VAO = 1.9;
const DESVIO_MAXIMO_DO_VAO = 2.5; // metros, para os lados do jogador
const ABERTURA_DO_LADO = 1.7; // radianos para cada lado do norte: nunca vem de trás da câmera
const MAXIMO_DE_TIROS_ANTES = 34; // com mais que isto na tela, o mar espera
const ESPUMAS_NO_AVISO = 8;
// ========================================

const RAIO_DA_SAIDA = RAIO_DA_ILHA + 0.7; // metros: nasce na beira da areia

// eventos: { espirrar(x, z, tamanho), aoAvisar(), aoSoltar() }
export function criarAtaqueDoMar(eventos) {
  let espera = ESPERA_DO_PRIMEIRO;
  let tempoDoAviso = -1; // -1: não está avisando
  let espumas = 0;
  let fileirasQueFaltam = 0;
  let angulo = 0; // para onde a fileira vai
  let vao = 0; // metros para o lado, a partir do meio da ilha

  function parar() {
    espera = ESPERA_DO_PRIMEIRO;
    tempoDoAviso = -1;
    fileirasQueFaltam = 0;
  }
  function sortearVao(jogador, centro) {
    const doJogador = (jogador.x - centro.x) * Math.cos(angulo) - (jogador.z - centro.z) * Math.sin(angulo);
    const maximo = RAIO_DA_ILHA * 0.6;
    vao = Math.max(-maximo, Math.min(maximo, doJogador + (Math.random() * 2 - 1) * DESVIO_MAXIMO_DO_VAO));
  }
  // O ponto da beira "deLado" metros para o lado; a fileira sai curva, como a praia
  const pontoDaBeira = { x: 0, z: 0 };
  function acharPontoDaBeira(deLado, centro, raio) {
    const atras = Math.sqrt(Math.max(0, raio * raio - deLado * deLado));
    pontoDaBeira.x = centro.x - Math.sin(angulo) * atras + Math.cos(angulo) * deLado;
    pontoDaBeira.z = centro.z - Math.cos(angulo) * atras - Math.sin(angulo) * deLado;
    return pontoDaBeira;
  }
  function comecarAviso(jogador, centro) {
    tempoDoAviso = 0;
    espumas = 0;
    sortearVao(jogador, centro);
  }
  function soltarFileira(projeteis, centro) {
    const metade = Math.floor((RAIO_DA_ILHA * 0.9) / ENTRE_BOLHAS);
    for (let i = -metade; i <= metade; i++) {
      const deLado = i * ENTRE_BOLHAS;
      if (Math.abs(deLado - vao) < MEIO_DO_VAO) continue;
      const { x, z } = acharPontoDaBeira(deLado, centro, RAIO_DA_SAIDA);
      projeteis.soltar('bolhaDoMar', x, z, angulo, VELOCIDADE);
    }
    eventos.aoSoltar();
  }

  return {
    parar,
    estaAvisando: () => tempoDoAviso >= 0,
    lerVao: () => ({ vao, angulo }), // para testes
    // estaLigado: há uma onda acontecendo; podeComecar: nada mais grave está avisando agora
    atualizar(segundos, projeteis, jogador, centro, numeroDaIlha, estaLigado, podeComecar) {
      if (!estaLigado || numeroDaIlha < PRIMEIRA_ILHA) {
        parar();
        return;
      }
      if (tempoDoAviso < 0) {
        espera -= segundos;
        if (espera > 0) return;
        if (fileirasQueFaltam === 0) {
          if (!podeComecar || projeteis.contar() > MAXIMO_DE_TIROS_ANTES) return;
          fileirasQueFaltam = numeroDaIlha >= PRIMEIRA_ILHA_COM_DUAS_FILEIRAS ? 2 : 1;
          angulo = (Math.random() * 2 - 1) * ABERTURA_DO_LADO; // do norte (-z) para o sul
          eventos.aoAvisar();
        }
        comecarAviso(jogador, centro);
      }
      tempoDoAviso += segundos;
      while (espumas < ESPUMAS_NO_AVISO && tempoDoAviso >= (espumas / ESPUMAS_NO_AVISO) * AVISO * 0.8) {
        // De uma ponta à outra, pulando o buraco
        const deLado = (espumas / (ESPUMAS_NO_AVISO - 1) - 0.5) * RAIO_DA_ILHA * 1.7;
        espumas += 1;
        if (Math.abs(deLado - vao) < MEIO_DO_VAO) continue;
        const { x, z } = acharPontoDaBeira(deLado, centro, RAIO_DA_SAIDA + 1.4);
        eventos.espirrar(x, z, 1);
      }
      if (tempoDoAviso < AVISO) return;
      soltarFileira(projeteis, centro);
      tempoDoAviso = -1;
      fileirasQueFaltam -= 1;
      espera = fileirasQueFaltam > 0 ? ENTRE_FILEIRAS - AVISO : ESPERA_MINIMA + Math.random() * (ESPERA_MAXIMA - ESPERA_MINIMA);
    },
  };
}
