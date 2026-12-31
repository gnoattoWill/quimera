// Armadilhas das ilhas de onda (versão 1.1.8, pedido do dono: "faça obstáculos e armadilhas gerados
// proceduralmente"). O lugar é sorteado (sorteioDaIlha.js), e cada tema tem a sua:
// - tropical: ESPINHOS que sobem de uma placa, meio segundo depois de pisada (versão 1.1.14, pedido do dono);
// - vulcânica: BLOCO DE FOGO, uma pedra (sólida) que cospe fogo para um lado (fogo.js).
// Todas avisam antes, e no chão aparece a área que vai machucar. Quem pula escapa. Machucam o macaquinho e, desde a
// versão 1.1.38 (pedido do dono), os bichos: cada um, uma vez a cada ataque. Só ligam durante a onda (telaDeMissao.js) e, ao fim dela, se recolhem.
// Cada modelo de ilha tem as dele, no máximo que pode sair; o sorteio só as muda de lugar.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelChanfrado, anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './manchaNoChao.js';
import { criarFogo } from './fogo.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { MAXIMO_DE_ARMADILHAS } from './sorteioDaIlha.js';

// ===== Valores para ajustar testando =====
// Segundos parada, avisando e machucando. alturaSegura: com os pés acima disto, não acerta (metros)
const TEMPOS = {
  espinhos: { aviso: 0.5, ativa: 1.1, alturaSegura: 0.55 }, // parada até alguém (ou um bicho) pisar
  fogo: { parada: 2.6, aviso: 1, ativa: 1.4, alturaSegura: 0.95 },
};
const ARMADILHA_DO_TEMA = { tropical: 'espinhos', vulcanica: 'fogo' };
const MEIO_LADO_DA_PLACA = 0.85; // metros: os espinhos
const ALTURA_DO_PASSO = 0.2; // metros: passando por cima, mais alto que isto, não pisou
const FUNDURA_DA_PLACA = 0.015; // metros: quanto a dos espinhos desce quando pisam (mais que isto, a grama a cobre)
const FOLGA_DO_ACERTO = 0.1; // o corpo do macaquinho pega um pouco além
const MEIA_LARGURA_DO_FOGO = 0.55;
const DO_MEIO_ATE_A_BOCA = 0.75;
const CORES = {
  placa: 0xb98a55, espinho: 0xe9e4d8, furo: 0x4a3524,
  bloco: 0x5d5056, boca: 0x160a0c, brasa: 0xffa02a, brilhoDaBrasa: 0xd04a00,
  perigo: 0xff3a1a,
};
// ========================================

const criarBloco = (meioLado, altura, chanfro, base = 0) => () => criarPecaPorAneis([
  { y: base, pontos: anelChanfrado(meioLado, meioLado, chanfro), luz: 0.85 }, { y: base + altura * 0.8, pontos: anelChanfrado(meioLado, meioLado, chanfro) },
  { y: base + altura, pontos: anelChanfrado(meioLado * 0.9, meioLado * 0.9, chanfro), luz: 1.1 },
], { fecharEmbaixo: false });
const criarCone = (raio, altura) => () => criarPecaPorAneis([{ y: 0, pontos: anelRedondo(5, raio, raio), luz: 0.8 }, { y: altura, pontos: [[0, 0]], luz: 1.1 }], { fecharEmbaixo: false });
const criarDisco = (raio, altura) => () => criarPecaPorAneis([{ y: altura - 0.004, pontos: anelRedondo(8, raio, raio) }, { y: altura, pontos: [[0, 0]] }], { fecharEmbaixo: false });

// ---------- Uma de cada: { grupo, mostrar(fase, quanto, tempo), acertou(x, z) } ----------
// quanto: 0 a 1 da fase; tempo: o relógio; x e z: a partir da armadilha, já girados para a frente dela (+z)

const MONTADORES = {
  espinhos(opcoes) {
    const grupo = new THREE.Group();
    const placa = new THREE.Group();
    const espinhos = new THREE.Group();
    adicionarPecaComContorno(placa, 'armadilha-placa', criarBloco(MEIO_LADO_DA_PLACA, 0.07, 0.14), obterMaterial(CORES.placa, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    for (const x of [-0.52, 0, 0.52]) {
      for (const z of [-0.52, 0, 0.52]) {
        adicionarPecaComContorno(placa, 'armadilha-furo', criarDisco(0.17, 0.082), obterMaterial(CORES.furo, opcoes), opcoes, 0, x, 0, z);
        adicionarPecaComContorno(espinhos, 'armadilha-espinho', criarCone(0.13, 0.85), obterMaterial(CORES.espinho, opcoes), opcoes, CONTORNO_DOS_DETALHES, x, 0, z);
      }
    }
    const placaInteira = juntarPecasParadas(placa);
    grupo.add(placaInteira, juntarPecasParadas(espinhos));
    return {
      grupo,
      mostrar(fase, quanto, tempo) {
        // Pisada, a placa desce de uma vez; no fim, volta devagar
        placaInteira.position.y = fase === 'parada' ? -FUNDURA_DA_PLACA * Math.max(0, 1 - quanto * 4) : -FUNDURA_DA_PLACA * (fase === 'ativa' ? 1 : Math.min(1, quanto * 6));
        // Parados, ficam embaixo da placa; no aviso, só as pontas, tremendo
        espinhos.visible = fase !== 'parada' || quanto < 0.08;
        espinhos.position.y = fase === 'ativa' ? -0.62 + 0.62 * Math.min(1, quanto * 12) : fase === 'aviso' ? -0.66 + Math.sin(tempo * 60) * 0.025 : -0.9 * Math.min(1, quanto / 0.08);
      },
      acertou: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < MEIO_LADO_DA_PLACA + FOLGA_DO_ACERTO,
      mancha: () => [MEIO_LADO_DA_PLACA * 2, MEIO_LADO_DA_PLACA * 2, 0],
    };
  },

  fogo(opcoes) {
    const grupo = new THREE.Group();
    const bloco = new THREE.Group();
    adicionarPecaComContorno(bloco, 'armadilha-bloco', criarBloco(0.75, 1.15, 0.16), obterMaterial(CORES.bloco, opcoes), opcoes, CONTORNO_DO_CORPO);
    // A cara: dois olhos de brasa e a boca, na frente
    const naFrente = (criar, y, x = 0) => () => criar().rotateX(Math.PI / 2).translate(x, y, 0.75);
    adicionarPecaComContorno(bloco, 'armadilha-boca', naFrente(criarDisco(0.33, 0.02), 0.45), obterMaterial(CORES.boca, opcoes), opcoes, 0);
    const brasa = obterMaterial(CORES.brasa, opcoes, { brilho: CORES.brilhoDaBrasa });
    for (const lado of [-1, 1]) adicionarPecaComContorno(bloco, 'armadilha-olho' + lado, naFrente(criarDisco(0.11, 0.02), 0.92, lado * 0.32), brasa, opcoes, 0);
    const luzDaBoca = new THREE.Group();
    adicionarPecaComContorno(luzDaBoca, 'armadilha-luzDaBoca', () => criarDisco(0.26, 0.03)().rotateX(Math.PI / 2), brasa, opcoes, 0);
    luzDaBoca.position.set(0, 0.45, 0.76);
    const fogo = criarFogo(0.45);
    fogo.grupo.position.set(0, 0.45, DO_MEIO_ATE_A_BOCA);
    grupo.add(juntarPecasParadas(bloco), luzDaBoca, fogo.grupo);
    return {
      grupo,
      mostrar(fase, quanto, tempo, alcance) {
        if (fase === 'ativa') fogo.cuspir(quanto * TEMPOS.fogo.ativa, TEMPOS.fogo.ativa, alcance);
        else if (fase === 'aviso') fogo.bufar(quanto * TEMPOS.fogo.aviso, quanto);
        else fogo.apagar();
        luzDaBoca.visible = fase !== 'parada';
        luzDaBoca.scale.setScalar(fase === 'aviso' ? 0.3 + quanto * 0.8 + Math.sin(tempo * 40) * 0.12 : 1);
        bloco.scale.set(1, fase === 'aviso' ? 1 + Math.sin(tempo * 38) * 0.03 * quanto : 1, 1);
      },
      medirAlcance: (tempo, alcance) => fogo.medirAlcance(tempo, TEMPOS.fogo.ativa, alcance),
      acertou: (x, z, alcance) => alcance > 0 && Math.abs(x) < MEIA_LARGURA_DO_FOGO + FOLGA_DO_ACERTO && z > 0 && z < DO_MEIO_ATE_A_BOCA + alcance,
      mancha: (alcance) => [MEIA_LARGURA_DO_FOGO * 2, alcance, DO_MEIO_ATE_A_BOCA + alcance / 2],
    };
  },
};

// As armadilhas de um modelo de ilha (null: o tema não tem). eventos, em atualizar: { ferir(x, z), ferirBicho(mob, x, z), atacar(tipo) }
export function criarArmadilhasDaIlha(tema, opcoes) {
  const tipo = ARMADILHA_DO_TEMA[tema];
  if (!tipo) return null;
  const tempos = TEMPOS[tipo];
  const grupo = new THREE.Group();
  const geometriaDaMancha = new THREE.PlaneGeometry(1, 1, 1, 6).rotateX(-Math.PI / 2);
  const armadilhas = Array.from({ length: MAXIMO_DE_ARMADILHAS }, () => {
    const desenho = MONTADORES[tipo](opcoes);
    const materialDaMancha = criarMaterialDeMancha(CORES.perigo, 0);
    const mancha = new THREE.Mesh(geometriaDaMancha, materialDaMancha);
    mancha.position.y = 0.09;
    mancha.visible = false;
    desenho.grupo.add(mancha);
    grupo.add(desenho.grupo);
    return { desenho, mancha, materialDaMancha, x: 0, z: 0, giro: 0, alcance: 0, fase: 'parada', tempo: 0, jaFeriu: false, estaEmUso: false, bichosFeridos: new Set() };
  });
  let relogio = 0;

  function mudarFase(armadilha, fase) {
    armadilha.fase = fase;
    armadilha.tempo = 0;
    armadilha.jaFeriu = false;
    armadilha.bichosFeridos.clear();
  }
  function desenhar(armadilha) {
    const { desenho, mancha, materialDaMancha, fase, tempo, alcance } = armadilha;
    const quanto = Math.min(1, tempo / (tempos[fase] || 1));
    desenho.mostrar(fase, quanto, relogio, alcance);
    mancha.visible = Boolean(desenho.mancha) && fase === 'aviso';
    if (mancha.visible) materialDaMancha.opacity = 0.16 + 0.2 * quanto + 0.1 * Math.sin(relogio * 22);
  }

  // Está em cima dela, ou no fogo dela? (x, y, z): os pés, com x e z a partir do meio da ilha
  function estaNaArea(armadilha, x, y, z) {
    if (y >= tempos.alturaSegura) return false;
    const { desenho, giro, fase, tempo } = armadilha;
    // Do ponto de vista dela: +z é a frente
    const deX = x - armadilha.x;
    const deZ = z - armadilha.z;
    const alcance = fase === 'ativa' && desenho.medirAlcance ? desenho.medirAlcance(tempo, armadilha.alcance) : armadilha.alcance;
    return desenho.acertou(deX * Math.cos(giro) - deZ * Math.sin(giro), deX * Math.sin(giro) + deZ * Math.cos(giro), alcance);
  }
  // O que está tonto (esperando ser pego), na mão, voando ou no meio do combo no ar não conta
  const podeFerirBicho = (mob) => mob.podeSerAcertado && mob.modelo.visible && !mob.estaNocauteado && !mob.capturado && !mob.saltoGuiado && !mob.vooAteOAlvo && !mob.noComboNoAr;
  const bichoEstaNaArea = (armadilha, mob, meioX, meioZ) => podeFerirBicho(mob) && estaNaArea(armadilha, mob.x - meioX, mob.modelo.position.y, mob.z - meioZ);
  function foiPisada(armadilha, x, y, z, bichos, meioX, meioZ) {
    if (y < ALTURA_DO_PASSO && estaNaArea(armadilha, x, y, z)) return true;
    for (const mob of bichos) if (mob.modelo.position.y < ALTURA_DO_PASSO && bichoEstaNaArea(armadilha, mob, meioX, meioZ)) return true;
    return false;
  }

  return {
    tipo,
    grupo,
    // lugares: [{ x, z, giro, alcance }]
    arrumar(lugares) {
      armadilhas.forEach((armadilha, i) => {
        armadilha.estaEmUso = i < lugares.length;
        armadilha.desenho.grupo.visible = armadilha.estaEmUso;
        if (!armadilha.estaEmUso) return;
        Object.assign(armadilha, lugares[i]);
        armadilha.desenho.grupo.position.set(armadilha.x, 0, armadilha.z);
        armadilha.desenho.grupo.rotation.y = armadilha.giro;
        const medidas = armadilha.desenho.mancha?.(armadilha.alcance);
        if (medidas) {
          armadilha.mancha.scale.set(medidas[0], 1, medidas[1]);
          armadilha.mancha.position.z = medidas[2];
        }
        mudarFase(armadilha, 'parada');
        // Cada uma no seu tempo: nunca todas juntas
        armadilha.tempo = tempos.parada ? (i / lugares.length) * tempos.parada : 1;
        desenhar(armadilha);
      });
    },
    // Os blocos de fogo são pedras que não quebram
    lerSolidos: () => (tipo === 'fogo' ? armadilhas.filter(({ estaEmUso }) => estaEmUso).map(({ x, z }) => ({ x, z, raio: 0.8, altura: 1.15, raioDoTopo: 0.6 })) : []),
    // jogador: onde está o macaquinho; bichos: os mobs do mapa; (meioX, meioZ): o meio da ilha
    atualizar(segundos, jogador, bichos, estaLigada, eventos, meioX, meioZ) {
      relogio = (relogio + segundos) % 1000;
      const x = jogador.x - meioX;
      const z = jogador.z - meioZ;
      const { y } = jogador;
      for (const armadilha of armadilhas) {
        if (!armadilha.estaEmUso) continue;
        armadilha.tempo += segundos;
        if (armadilha.fase === 'parada') {
          // Só começa um ataque com a onda valendo
          if (estaLigada && (tempos.parada ? armadilha.tempo >= tempos.parada : foiPisada(armadilha, x, y, z, bichos, meioX, meioZ))) mudarFase(armadilha, 'aviso');
          else if (!estaLigada && tempos.parada) armadilha.tempo = Math.min(armadilha.tempo, tempos.parada * 0.5);
        } else if (armadilha.fase === 'aviso' && armadilha.tempo >= tempos.aviso) {
          mudarFase(armadilha, estaLigada ? 'ativa' : 'parada');
          if (estaLigada) eventos.atacar(tipo);
        } else if (armadilha.fase === 'ativa' && armadilha.tempo >= tempos.ativa) mudarFase(armadilha, 'parada');
        if (armadilha.fase === 'ativa' && estaLigada) {
          const doMundoX = meioX + armadilha.x;
          const doMundoZ = meioZ + armadilha.z;
          if (!armadilha.jaFeriu && estaNaArea(armadilha, x, y, z)) {
            armadilha.jaFeriu = true; // uma vez por ataque
            eventos.ferir(doMundoX, doMundoZ);
          }
          for (const mob of bichos) {
            if (armadilha.bichosFeridos.has(mob) || !bichoEstaNaArea(armadilha, mob, meioX, meioZ)) continue;
            armadilha.bichosFeridos.add(mob);
            eventos.ferirBicho(mob, doMundoX, doMundoZ);
          }
        }
        desenhar(armadilha);
      }
    },
    lerArmadilhas: () => armadilhas.filter(({ estaEmUso }) => estaEmUso), // só para testes
  };
}
