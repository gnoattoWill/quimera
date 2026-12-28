// O COMBO NO AR (versão 1.1.26, pedido do dono: "se deslizar depois de um golpe joga o mob para cima e o macaquinho pula
// junto; enquanto estiver batendo os dois caem em câmera lenta; se fizer em um chefe só o macaquinho pula").
// - Começa em combate.js (tentarPular): deslizar para cima num golpe do chão que acertou, ou logo depois.
// - Enquanto ele dura, a gravidade não vale para eles: este arquivo diz a altura de todos, no tempo do jogo.
// - Batendo, a queda é lenta (só ela: o resto do jogo segue normal). Parou de bater, caem como sempre.
// - O golpe 3 joga os bichos no chão (versão 1.1.28); o macaquinho continua lá em cima e solta as bolhas neles.
import { obterAlturaDoChao, estaNoAr, segurarNoAr, soltarNoAr } from './terreno.js';

// ===== Valores para ajustar testando =====
const ALTURA = 2.6; // metros que eles sobem
const ALTURA_NO_CHEFE = 1.8; // a do corpo dele, para os golpes pegarem
const DURACAO_DA_SUBIDA = 0.32; // segundos
const ESPERA_NO_ALTO = 0.45; // segundos caindo devagar antes do primeiro golpe
const PAUSA_QUE_FAZ_CAIR = 0.35; // segundos sem golpear
const QUEDA_LENTA = 0.7; // m/s
const GRAVIDADE_DA_QUEDA = 25; // a de sempre (terreno.js)
const QUEDA_DO_GOLPE_FINAL = 24; // m/s: o bicho jogado no chão
const DISTANCIA_DOS_BICHOS = [0.9, 1.35]; // metros do macaquinho: eles o acompanham, sempre ao alcance
// ========================================

// acoes: { lerCombate() (muda a cada partida), aoSubir(), aoBaterNoChao(mob) }
export function criarComboNoAr(jogador, acoes) {
  const caindoComForca = []; // os do golpe final, até o chão

  function largar(mob, velocidade = 0) {
    mob.noComboNoAr = false;
    if (!mob.saltoGuiado) soltarNoAr(mob.modelo.position, velocidade);
  }

  function acabar(combate) {
    const combo = combate.comboNoAr;
    combate.comboNoAr = null;
    for (const mob of combo.mobs) largar(mob, combo.velocidade);
    soltarNoAr(jogador.modelo.position, combo.velocidade);
  }

  function levarBicho(mob, altura) {
    const { x, z } = jogador.modelo.position;
    let deX = mob.x - x;
    let deZ = mob.z - z;
    let distancia = Math.hypot(deX, deZ);
    if (distancia < 0.01) {
      deX = Math.sin(jogador.anguloDoCorpo);
      deZ = Math.cos(jogador.anguloDoCorpo);
      distancia = 1;
    }
    const pedida = Math.max(DISTANCIA_DOS_BICHOS[0], Math.min(DISTANCIA_DOS_BICHOS[1], distancia));
    const posicao = mob.modelo.position;
    mob.x = posicao.x = x + (deX / distancia) * pedida;
    mob.z = posicao.z = z + (deZ / distancia) * pedida;
    segurarNoAr(posicao, altura);
  }

  // Solta os bichos para o chão, com força
  function jogarNoChao() {
    const combo = acoes.lerCombate().comboNoAr;
    if (!combo) return;
    const { mobs } = combo;
    combo.mobs = [];
    for (const mob of mobs) {
      largar(mob, QUEDA_DO_GOLPE_FINAL);
      caindoComForca.push(mob);
    }
  }

  return {
    // alvos: quem o golpe acertou. Os bichos sobem; o chefe e os tentáculos, não
    comecar(alvos) {
      const combate = acoes.lerCombate();
      const mobs = alvos.filter((alvo) => alvo.serLancado);
      const deOnde = jogador.modelo.position.y;
      for (const mob of mobs) mob.serLancado();
      combate.comboNoAr = {
        mobs, deOnde, topo: mobs.length === alvos.length ? ALTURA : ALTURA_NO_CHEFE, altura: deOnde, tempo: 0, velocidade: 0,
      };
      segurarNoAr(jogador.modelo.position, deOnde);
      acoes.aoSubir();
    },
    jogarNoChao, // o golpe final vai acertar
    // O mergulho (versão 1.1.31): os bichos caem na frente dele, e o combo acaba
    mergulhar() {
      jogarNoChao();
      acoes.lerCombate().comboNoAr = null;
    },
    // A cada quadro, depois do combate e antes dos bichos
    atualizar(segundos) {
      for (let i = caindoComForca.length - 1; i >= 0; i--) {
        const mob = caindoComForca[i];
        const saiu = mob.saltoGuiado || mob.capturado || !mob.modelo.visible;
        if (!saiu && estaNoAr(mob.modelo.position)) continue;
        caindoComForca.splice(i, 1);
        if (!saiu) acoes.aoBaterNoChao(mob);
      }
      const combate = acoes.lerCombate();
      const combo = combate.comboNoAr;
      if (!combo) {
        soltarNoAr(jogador.modelo.position); // a partida recomeçou no meio do combo
        return;
      }
      // Apanhou: quem bateu pode já o ter jogado para o lado dele, e aí soltarNoAr não muda nada
      if (combate.empurrao || combate.perdeu) {
        combo.velocidade = 0;
        acabar(combate);
        return;
      }
      if (combo.mobs.some((mob) => !mob.podeSerAcertado || mob.saltoGuiado || !mob.modelo.visible)) {
        combo.mobs = combo.mobs.filter((mob) => mob.podeSerAcertado && !mob.saltoGuiado && mob.modelo.visible);
      }
      combo.tempo += segundos;
      const { position: posicao } = jogador.modelo;
      if (combo.tempo < DURACAO_DA_SUBIDA) {
        const falta = 1 - combo.tempo / DURACAO_DA_SUBIDA;
        combo.altura = combo.deOnde + combo.topo * (1 - falta * falta);
      } else {
        const estaBatendo = combate.golpe || combate.tempoDesdeOGolpe < PAUSA_QUE_FAZ_CAIR || combo.tempo < DURACAO_DA_SUBIDA + ESPERA_NO_ALTO;
        combo.velocidade = estaBatendo ? QUEDA_LENTA : combo.velocidade + GRAVIDADE_DA_QUEDA * segundos;
        combo.altura -= combo.velocidade * segundos;
        if (combo.altura <= obterAlturaDoChao(posicao.x, posicao.z, combo.altura)) {
          acabar(combate);
          return;
        }
      }
      segurarNoAr(posicao, combo.altura);
      for (const mob of combo.mobs) levarBicho(mob, combo.altura);
    },
  };
}
