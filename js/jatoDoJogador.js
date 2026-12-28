// O JATO DO BOCHECHUDO NA MÃO (versão 1.1.31, pedido do dono: "faça golpe com bochechudo ser um jato"): cada toque é um jato
// reto para a frente, no lugar dos 3 golpes e das 3 bolhas. Molha todos os que estão na linha.
// combate.js diz a hora (o passo de COMBOS.jato) e quem ele acerta, com a conta daqui; o desenho é o de jatoDeAgua.js.
import { medirAteOSolido, DO_MEIO_ATE_A_BOCA } from './jatoDeAgua.js';

// ===== Valores para ajustar testando =====
const ALCANCE = 6; // metros, da boca
const MEIA_LARGURA = 0.45; // metros, somados ao raio do inimigo
const DURACAO = 0.28; // segundos que a água fica na tela
const TEMPO_CRESCENDO = 0.07;
const TEMPO_ACABANDO = 0.1;
const ALTURA_NA_MAO = 0.12; // metros a mais que o jato do bicho solto
const ALCANCE_NO_TONTO = 1.9; // metros, como um golpe: o tonto longe fica lá para ser pego
const ABERTURA_DA_MIRA = Math.PI / 3; // radianos para cada lado: sem ninguém colado, vira para o mais perto dentro disto
// ========================================

const daBoca = (posicao, angulo) => [posicao.x + Math.sin(angulo) * DO_MEIO_ATE_A_BOCA, posicao.z + Math.cos(angulo) * DO_MEIO_ATE_A_BOCA];
const medirComprimento = (posicao, angulo) => medirAteOSolido(...daBoca(posicao, angulo), Math.sin(angulo), Math.cos(angulo), ALCANCE, posicao.y);

// A função que diz se o jato solto agora molha um alvo (a altura quem confere é combate.js)
export function criarTesteDoJato(posicao, angulo) {
  const comprimento = medirComprimento(posicao, angulo) + DO_MEIO_ATE_A_BOCA;
  const direcaoX = Math.sin(angulo);
  const direcaoZ = Math.cos(angulo);
  return (alvo) => {
    const ateEleX = alvo.x - posicao.x;
    const ateEleZ = alvo.z - posicao.z;
    const raio = alvo.raio || 0;
    const aoLongo = ateEleX * direcaoX + ateEleZ * direcaoZ;
    const deLado = Math.abs(ateEleX * direcaoZ - ateEleZ * direcaoX);
    if (alvo.estaNocauteado && aoLongo - raio > ALCANCE_NO_TONTO) return false;
    return aoLongo > -raio && aoLongo - raio < comprimento + 0.2 && deLado < MEIA_LARGURA + raio;
  };
}

// acoes: { lerCombate() (muda a cada partida), lerMapa(), listarAlvos(), tocarJato() }
export function criarJatoDoJogador(jogador, acoes) {
  let tempo = -1; // segundos desde que saiu (-1: sem jato)
  let angulo = 0;

  return {
    // Sem ninguém na mira: para onde virar, saindo de "anguloDeAgora"
    mirar(anguloDeAgora) {
      const { x, z } = jogador.modelo.position;
      let melhor = anguloDeAgora;
      let menorDistancia = ALCANCE + DO_MEIO_ATE_A_BOCA;
      for (const alvo of acoes.listarAlvos()) {
        const distancia = Math.hypot(alvo.x - x, alvo.z - z) - (alvo.raio || 0);
        if (distancia >= menorDistancia || !alvo.podeSerAcertado || alvo.estaNocauteado || alvo.capturado) continue;
        const paraEle = Math.atan2(alvo.x - x, alvo.z - z);
        const giro = paraEle - anguloDeAgora;
        if (Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro))) > ABERTURA_DA_MIRA) continue;
        menorDistancia = distancia;
        melhor = paraEle;
      }
      return melhor;
    },
    soltar(golpe) {
      tempo = 0;
      ({ angulo } = golpe);
      acoes.tocarJato();
    },
    // A cada quadro, depois do combate e antes dos bichos: as bochechas enchem e se esvaziam (bochechudo.js), e a água corre
    atualizar(segundos) {
      const { golpe, mobPego } = acoes.lerCombate();
      if (!mobPego?.mob.regras.soltaJato) {
        tempo = -1;
        return;
      }
      const { mob } = mobPego;
      if (golpe?.passo.ehJato && !golpe.jaAcertou) mob.aviso = Math.min(1, golpe.tempo / golpe.passo.preparo);
      if (tempo < 0) return;
      const { jatos } = acoes.lerMapa();
      if (tempo >= DURACAO || !jatos) {
        tempo = -1;
        return;
      }
      const { position: posicao } = jogador.modelo;
      const [x, z] = daBoca(posicao, angulo);
      const comprimento = medirComprimento(posicao, angulo) * Math.min(1, 0.25 + tempo / TEMPO_CRESCENDO);
      const altura = posicao.y + ALTURA_NA_MAO;
      jatos.mostrar(mob, x, altura, z, angulo, comprimento, Math.max(0.01, Math.min(1, (DURACAO - tempo) / TEMPO_ACABANDO)), tempo);
      const antes = tempo;
      tempo += segundos;
      if (antes < TEMPO_CRESCENDO && tempo >= TEMPO_CRESCENDO) jatos.espirrar(x + Math.sin(angulo) * comprimento, altura, z + Math.cos(angulo) * comprimento);
      mob.aviso = Math.max(0, 1 - tempo / DURACAO) * 0.8;
      mob.bafo = 1;
    },
  };
}
