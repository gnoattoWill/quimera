// O ESPECIAL do combo (versão 1.1.25, pedido do dono: "golpe1, golpe2, golpe3, especial, onde o especial é um golpe do bicho
// capturado"): o 4º toque seguido aponta o bicho da mão, e ele solta o golpe que usa contra o jogador, agora nos inimigos.
// As bolhas são DOURADAS em todos os peixes, para não se confundirem com as que machucam.
// combate.js diz a hora (combate.aoSoltarEspecial); as bolhas são de projeteis.js e o jato, de jatoDeAgua.js.
import { DANO_DE_UM_GOLPE } from './estrelinhas.js';
import { estaNaAlturaDoGolpe } from './combate.js';
import { ALTURA_DO_VOO } from './projeteis.js';

// ===== Valores para ajustar testando =====
const PESO_DO_ESPECIAL = 2; // vezes o dano do golpe 1, uma vez só em cada inimigo
const VELOCIDADE = 6; // m/s
const RAIO_DO_ACERTO = 0.45; // metros, somados ao raio do inimigo
const DA_MAO_ATE_A_BOCA = 0.55; // metros na frente do jogador: de onde sai a bolha
const ALCANCE_DE_QUEM_PERSEGUE = 8; // metros
const JATO = { duracao: 0.5, alcance: 5.5, meiaLargura: 0.5, naFrente: 0.45, abrir: 0.1, fechar: 0.1 };
// Um para cada peixe, no lugar do desenho de tirosDosMobs.js. intervalo: segundos entre duas bolhas;
// mirar(tiro, i, quantidade): preenche o tiro da bolha i
const ESPECIAIS = {
  // Leque para a frente
  peixe: {
    quantidade: 9, intervalo: 0.035,
    mirar(tiro, i, quantidade) {
      tiro.desvio = (i / (quantidade - 1) - 0.5) * 1.3;
    },
  },
  // Uma volta inteira
  baiacu: {
    quantidade: 16, intervalo: 0.02,
    mirar(tiro, i, quantidade) {
      tiro.desvio = (i / quantidade) * Math.PI * 2;
    },
  },
  // Duas fileiras que se abrem e se fecham na frente, e uma reta no meio
  peixePalhaco: {
    quantidade: 12, intervalo: 0.03,
    mirar(tiro, i) {
      const lado = (i % 3) - 1;
      tiro.desvio = lado * 0.75;
      tiro.curva = -lado * 2.3;
    },
  },
  // Poucas, que perseguem
  piranha: {
    quantidade: 5, intervalo: 0.07, bolha: 'bolhaDoJogadorQueSegue',
    mirar(tiro, i) {
      tiro.desvio = (i % 2 ? 1 : -1) * 0.35 * Math.ceil(i / 2);
    },
  },
  // Uma flor em volta: rápidas e lentas fazem as pétalas
  peixeBorboleta: {
    quantidade: 20, intervalo: 0.015,
    mirar(tiro, i, quantidade) {
      const volta = (i / quantidade) * Math.PI * 2;
      tiro.desvio = volta;
      tiro.velocidade = VELOCIDADE * (0.75 + 0.3 * Math.cos(volta * 5));
    },
  },
  bochechudo: { ehJato: true },
};
// ========================================

const mira = { desvio: 0, curva: 0, velocidade: 0 }; // reaproveitada

// acoes: { lerCombate() (muda a cada partida), lerMapa(), listarAlvos(), aoAcertar() (o 1º inimigo de cada especial),
//   jogarNoChao(golpe) (o golpe final do combo no ar: devolve os bichos que estavam lá em cima), tocarBolha(), tocarJato() }
export function criarEspecial(jogador, acoes) {
  // O especial que ainda está saindo do bicho (as bolhas já soltas seguem sozinhas, cada uma com o "ataque" dela)
  let saindo = null; // { golpe, mob, desenho, tempo, feitas, ataque }
  const donoDoJato = { x: 0, z: 0, angulo: 0, modelo: { position: { y: 0 } }, sopro: { tempo: 0 } };

  const podeAcertar = (ataque, alvo, altura) => alvo.podeSerAcertado && !alvo.estaNocauteado && !ataque.atingidos.includes(alvo) && estaNaAlturaDoGolpe(alvo, altura);
  function acertar(ataque, alvo, direcaoX, direcaoZ) {
    ataque.atingidos.push(alvo);
    if (ataque.atingidos.length === 1) acoes.aoAcertar();
    alvo.receberGolpe(1, direcaoX, direcaoZ, 0, DANO_DE_UM_GOLPE * PESO_DO_ESPECIAL * ataque.forca);
  }

  function soltarBolhas(segundos) {
    const { desenho, ataque } = saindo;
    const { projeteis } = acoes.lerMapa();
    const posicao = jogador.modelo.position;
    const prontas = Math.min(desenho.quantidade, 1 + Math.floor(saindo.tempo / desenho.intervalo));
    saindo.tempo += segundos;
    for (; saindo.feitas < prontas; saindo.feitas++) {
      Object.assign(mira, { desvio: 0, curva: 0, velocidade: VELOCIDADE });
      desenho.mirar(mira, saindo.feitas, desenho.quantidade);
      const angulo = saindo.golpe.angulo + mira.desvio;
      const bolha = projeteis?.soltar(
        desenho.bolha ?? 'bolhaDoJogador', posicao.x + Math.sin(angulo) * DA_MAO_ATE_A_BOCA, posicao.z + Math.cos(angulo) * DA_MAO_ATE_A_BOCA, angulo, mira.velocidade, mira.curva,
      );
      if (!bolha) continue;
      bolha.ataque = ataque;
      bolha.altura += posicao.y; // no ar, desce até o chão (projeteis.js)
      bolha.tamanho = 0.8 + Math.random() * 0.4;
      saindo.mob.bafo = 1; // a boca abre
      if (saindo.feitas % 3 === 0) acoes.tocarBolha();
    }
    return saindo.feitas < desenho.quantidade;
  }

  function soltarJato(segundos) {
    const { ataque } = saindo;
    const { angulo } = saindo.golpe;
    const direcaoX = Math.sin(angulo);
    const direcaoZ = Math.cos(angulo);
    const posicao = jogador.modelo.position;
    if (saindo.tempo === 0) acoes.tocarJato();
    saindo.tempo += segundos;
    donoDoJato.x = posicao.x + direcaoX * JATO.naFrente;
    donoDoJato.z = posicao.z + direcaoZ * JATO.naFrente;
    donoDoJato.angulo = angulo;
    donoDoJato.modelo.position.y = posicao.y;
    donoDoJato.sopro.tempo = saindo.tempo;
    const grossura = Math.min(1, 0.3 + saindo.tempo / JATO.abrir, Math.max(0.01, (JATO.duracao - saindo.tempo) / JATO.fechar));
    const comprimento = acoes.lerMapa().jatos?.soltarReto(donoDoJato, JATO.alcance * Math.min(1, saindo.tempo / JATO.abrir), grossura) ?? 0;
    for (const alvo of acoes.listarAlvos()) {
      if (!podeAcertar(ataque, alvo, posicao.y)) continue;
      const ateElaX = alvo.x - posicao.x;
      const ateElaZ = alvo.z - posicao.z;
      const aoLongo = ateElaX * direcaoX + ateElaZ * direcaoZ;
      const deLado = Math.abs(ateElaX * direcaoZ - ateElaZ * direcaoX);
      if (aoLongo > -0.2 && aoLongo - (alvo.raio || 0) < comprimento + JATO.naFrente + 0.6 && deLado < JATO.meiaLargura + (alvo.raio || 0)) acertar(ataque, alvo, direcaoX, direcaoZ);
    }
    return saindo.tempo < JATO.duracao;
  }

  return {
    comecar(golpe) {
      const combate = acoes.lerCombate();
      const mob = combate.mobPego?.mob;
      if (!mob) return;
      const ataque = { atingidos: [], forca: combate.forcaDoGolpe };
      for (const alvo of acoes.jogarNoChao(golpe)) acertar(ataque, alvo, Math.sin(golpe.angulo), Math.cos(golpe.angulo));
      saindo = { golpe, mob, desenho: ESPECIAIS[mob.idDoTipo] ?? ESPECIAIS.peixe, tempo: 0, feitas: 0, ataque };
    },
    // A cada quadro, antes dos jatos e dos projéteis. Apanhou, pulou ou jogou o bicho: para de sair
    atualizar(segundos) {
      if (!saindo) return;
      const combate = acoes.lerCombate();
      if (combate.golpe !== saindo.golpe || combate.mobPego?.mob !== saindo.mob) {
        saindo = null;
        return;
      }
      saindo.mob.soprando = 1; // a pose de quem ataca, na mão
      const continua = saindo.desenho.ehJato ? soltarJato(segundos) : soltarBolhas(segundos);
      if (!continua) saindo = null;
    },
    // projeteis.js pergunta por cada bolha. Devolve true se ela bateu em alguém
    acertarComBolha(tiro) {
      const { ataque } = tiro;
      if (!ataque) return false;
      for (const alvo of acoes.listarAlvos()) {
        const distanciaX = alvo.x - tiro.x;
        const distanciaZ = alvo.z - tiro.z;
        if (Math.hypot(distanciaX, distanciaZ) > RAIO_DO_ACERTO + (alvo.raio || 0) || !podeAcertar(ataque, alvo, tiro.altura - ALTURA_DO_VOO)) continue;
        acertar(ataque, alvo, Math.sin(tiro.angulo), Math.cos(tiro.angulo));
        return true;
      }
      return false;
    },
    // Quem a bolha da piranha persegue: o mais perto que ainda não levou deste especial (ou null)
    acharPerseguido({ x, z, ataque, altura }) {
      let maisPerto = null;
      let menorDistancia = ALCANCE_DE_QUEM_PERSEGUE;
      if (!ataque) return null;
      for (const alvo of acoes.listarAlvos()) {
        const distancia = Math.hypot(alvo.x - x, alvo.z - z);
        if (distancia >= menorDistancia || !podeAcertar(ataque, alvo, altura - ALTURA_DO_VOO)) continue;
        menorDistancia = distancia;
        maisPerto = alvo;
      }
      return maisPerto;
    },
  };
}
