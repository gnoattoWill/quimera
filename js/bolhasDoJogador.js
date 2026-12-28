// AS BOLHAS DO JOGADOR (versão 1.1.28, pedido do dono: "golpe 1, golpe 2, golpe 3, bolha 1, bolha 2, bolha 3 e volta pro
// golpe"; na 1.1.27 cada golpe soltava uma). Com o cavalo-marinho e o polvo; o peixe solta um jato (jatoDoJogador.js).
// combate.js diz a hora (combate.aoSoltarBolha); quem move e desenha é projeteis.js, que pergunta aqui quem ela segue e acerta.
import { DANO_DE_UM_GOLPE } from './estrelinhas.js';
import { medirAlturaDoAlvo } from './combate.js';
import { ALTURA_DO_VOO } from './projeteis.js';

// ===== Valores para ajustar testando =====
const PESO_DA_BOLHA = 1; // vezes o dano do golpe 1
const VELOCIDADE = 6.5; // m/s
const DESVIO_AO_SAIR = 1.1; // radianos: a 1ª sai para um lado, a 2ª para o outro e a 3ª reta (combos.js), e elas fazem a curva até o inimigo
const TEMPO_SEM_ACERTAR = 0.16; // segundos: com o inimigo colado, dá para vê-la sair
const RAIO_DO_ACERTO = 0.45; // metros, somados ao raio do inimigo
const DIFERENCA_DE_ALTURA = 1.3; // metros, da bolha à altura do voo dela em cima do inimigo
const DA_MAO_ATE_A_BOCA = 1.05; // metros na frente do jogador
const ALCANCE = 9; // metros: até onde ela procura quem seguir
// ========================================

// acoes: { lerCombate() (muda a cada partida), lerMapa(), listarAlvos(), tocarBolha() }
export function criarBolhasDoJogador(jogador, acoes) {
  // O tonto não: jogado no mar, não daria para pegar
  const podeSeguir = (alvo) => alvo.podeSerAcertado && !alvo.estaNocauteado && !alvo.capturado;
  function acharMaisPerto(x, z) {
    let maisPerto = null;
    let menorDistancia = ALCANCE;
    for (const alvo of acoes.listarAlvos()) {
      const distancia = Math.hypot(alvo.x - x, alvo.z - z);
      if (distancia >= menorDistancia || !podeSeguir(alvo)) continue;
      menorDistancia = distancia;
      maisPerto = alvo;
    }
    return maisPerto;
  }

  return {
    // A cada quadro, antes dos bichos: ele incha enquanto o macaquinho o abraça
    atualizar() {
      const { golpe, mobPego } = acoes.lerCombate();
      if (golpe?.passo.ehBolha && !golpe.jaAcertou && mobPego) mobPego.mob.aviso = Math.min(1, golpe.tempo / golpe.passo.preparo);
    },
    soltar(golpe) {
      const combate = acoes.lerCombate();
      const mob = combate.mobPego?.mob;
      if (!mob) return;
      const { x, y, z } = jogador.modelo.position;
      const bolha = acoes.lerMapa().projeteis?.soltar(
        'bolhaDoJogador', x + Math.sin(golpe.angulo) * DA_MAO_ATE_A_BOCA, z + Math.cos(golpe.angulo) * DA_MAO_ATE_A_BOCA, golpe.angulo + golpe.passo.lado * DESVIO_AO_SAIR, VELOCIDADE,
      );
      mob.aviso = 0;
      if (!bolha) return;
      bolha.altura += y;
      bolha.forca = combate.forcaDoGolpe;
      const daMira = combate.alvoDaMira;
      bolha.perseguido = daMira && podeSeguir(daMira) ? daMira : acharMaisPerto(x, z);
      mob.bafo = 1; // a boca abre
      acoes.tocarBolha();
    },
    // Quem ela segue: o mesmo até ele cair; daí, o mais perto dela (ou null)
    acharPerseguido(bolha) {
      if (!bolha.perseguido || !podeSeguir(bolha.perseguido)) bolha.perseguido = acharMaisPerto(bolha.x, bolha.z);
      return bolha.perseguido;
    },
    // Devolve true se ela bateu em alguém
    acertarComBolha(bolha) {
      if (bolha.tempo < TEMPO_SEM_ACERTAR) return false;
      for (const alvo of acoes.listarAlvos()) {
        if (Math.hypot(alvo.x - bolha.x, alvo.z - bolha.z) > RAIO_DO_ACERTO + (alvo.raio || 0) || !podeSeguir(alvo)) continue;
        const acima = bolha.altura - ALTURA_DO_VOO - medirAlturaDoAlvo(alvo);
        if (acima < -DIFERENCA_DE_ALTURA || acima > DIFERENCA_DE_ALTURA + (alvo.alturaAMaisDoAlvo || 0)) continue;
        alvo.receberGolpe(1, Math.sin(bolha.angulo), Math.cos(bolha.angulo), 0, DANO_DE_UM_GOLPE * PESO_DA_BOLHA * bolha.forca);
        return true;
      }
      return false;
    },
  };
}
