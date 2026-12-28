// Armadilhas das ilhas de onda (versão 1.1.8, pedido do dono: "faça obstáculos e armadilhas gerados
// proceduralmente"). O lugar é sorteado (sorteioDaIlha.js), e cada tema tem a sua:
// - tropical: ESPINHOS que sobem de uma placa, meio segundo depois de pisada (versão 1.1.14, pedido do dono);
// - vulcânica: BLOCO DE FOGO, uma pedra (sólida) que cospe fogo para um lado (fogo.js);
// - gelo: GELO FINO, que racha quando pisam e vira um buraco por uns segundos;
// - abismo: ANÊMONA que dá choque em volta.
// Todas avisam antes, e no chão aparece a área que vai machucar. Quem pula escapa. Machucam o macaquinho e, desde a
// versão 1.1.38 (pedido do dono), os bichos: cada um, uma vez a cada ataque. Só ligam durante a onda (telaDeMissao.js) e, ao fim dela, se recolhem.
// Cada modelo de ilha tem as dele, no máximo que pode sair; o sorteio só as muda de lugar.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelChanfrado, anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarFogo } from './fogo.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { MAXIMO_DE_ARMADILHAS } from './sorteioDaIlha.js';

// ===== Valores para ajustar testando =====
// Segundos parada, avisando e machucando. alturaSegura: com os pés acima disto, não acerta (metros)
const TEMPOS = {
  espinhos: { aviso: 0.5, ativa: 1.1, alturaSegura: 0.55 }, // parada até alguém (ou um bicho) pisar
  fogo: { parada: 2.6, aviso: 1, ativa: 1.4, alturaSegura: 0.95 },
  geloFino: { aviso: 0.8, ativa: 3.2, alturaSegura: 0.12 }, // parada até alguém pisar
  anemona: { parada: 2.6, aviso: 1, ativa: 0.6, alturaSegura: 0.6 },
};
const ARMADILHA_DO_TEMA = { tropical: 'espinhos', vulcanica: 'fogo', gelo: 'geloFino', abismo: 'anemona' };
const MEIO_LADO_DA_PLACA = 0.85; // metros: os espinhos e o gelo fino
const ALTURA_DO_PASSO = 0.2; // metros: passando por cima, mais alto que isto, não pisou
const FUNDURA_DA_PLACA = 0.015; // metros: quanto a dos espinhos desce quando pisam (mais que isto, a grama a cobre)
const FOLGA_DO_ACERTO = 0.1; // o corpo do macaquinho pega um pouco além
const MEIA_LARGURA_DO_FOGO = 0.55;
const DO_MEIO_ATE_A_BOCA = 0.75;
const RAIO_DO_CHOQUE = 1.55;
const ENTRE_QUEDAS_NO_BURACO = 1.1; // segundos: quem fica em cima do buraco leva de novo
const CORES = {
  placa: 0xb98a55, espinho: 0xe9e4d8, furo: 0x4a3524,
  bloco: 0x5d5056, boca: 0x160a0c, brasa: 0xffa02a, brilhoDaBrasa: 0xd04a00,
  gelo: 0xc9f0ff, rachadura: 0x3f86b8, agua: 0x17476e,
  anemona: 0xb14ad8, tentaculo: 0xff7ad0, brilhoDoTentaculo: 0x7a1c58, ponta: 0xfff27a, brilhoDaPonta: 0xb08a10, raio: 0xe8ff9a, brilhoDoRaio: 0x9ab020,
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

  geloFino(opcoes) {
    const grupo = new THREE.Group();
    const tampa = new THREE.Group();
    adicionarPecaComContorno(tampa, 'armadilha-gelo', criarBloco(MEIO_LADO_DA_PLACA, 0.012, 0.16, 0.056), obterMaterial(CORES.gelo, opcoes), opcoes, 0);
    // Rachaduras: riscos saindo do meio. Uns já aparecem; no aviso surgem os outros
    const criarRisco = (pontos) => () => criarTuboPorCaminho(pontos.map(([x, z], i) => [x, 0.066, z, 0.035 - i * 0.008]), { lados: 4 });
    const azul = obterMaterial(CORES.rachadura, opcoes);
    adicionarPecaComContorno(tampa, 'armadilha-risco1', criarRisco([[-0.1, 0], [-0.4, 0.2], [-0.72, 0.1]]), azul, opcoes, 0);
    adicionarPecaComContorno(tampa, 'armadilha-risco2', criarRisco([[0, 0], [0.2, -0.35], [0.5, -0.5]]), azul, opcoes, 0);
    const riscosDoAviso = new THREE.Group();
    [[[0, 0], [0.1, 0.4], [-0.15, 0.75]], [[0, 0], [0.4, 0.15], [0.75, 0.45]], [[0, 0], [-0.25, -0.4], [-0.6, -0.65]], [[0.2, -0.35], [0.1, -0.6], [0.2, -0.78]], [[0.4, 0.15], [0.65, 0], [0.78, -0.15]]].forEach((pontos, i) => {
      adicionarPecaComContorno(riscosDoAviso, 'armadilha-riscoDoAviso' + i, criarRisco(pontos), azul, opcoes, 0);
    });
    const buraco = new THREE.Group();
    adicionarPecaComContorno(buraco, 'armadilha-agua', criarBloco(MEIO_LADO_DA_PLACA, 0.008, 0.2, 0.054), obterMaterial(CORES.agua, opcoes), opcoes, 0);
    const branco = obterMaterial(CORES.gelo, opcoes);
    [[-0.45, 0.3], [0.4, 0.45], [0.35, -0.4]].forEach(([x, z], i) => adicionarPecaComContorno(buraco, 'armadilha-caco' + i, criarDisco(0.13 + i * 0.03, 0.075), branco, opcoes, 0, x, 0, z));
    grupo.add(juntarPecasParadas(tampa), juntarPecasParadas(riscosDoAviso), juntarPecasParadas(buraco));
    return {
      grupo,
      mostrar(fase, quanto, tempo) {
        tampa.visible = fase !== 'ativa';
        riscosDoAviso.visible = fase === 'aviso';
        buraco.visible = fase === 'ativa';
        const treme = fase === 'aviso' ? Math.sin(tempo * 55) * 0.02 : 0;
        tampa.position.x = riscosDoAviso.position.x = treme;
        riscosDoAviso.scale.setScalar(0.4 + 0.6 * quanto);
        riscosDoAviso.position.y = 0.04 * (1 - riscosDoAviso.scale.y); // encolhido, não afunda no gelo
        // O gelo fecha de volta no fim
        buraco.scale.set(1, 1, 1).multiplyScalar(fase === 'ativa' ? Math.min(1, (1 - quanto) * 8 + 0.05) : 1);
        buraco.position.y = 0.06 * (1 - buraco.scale.y);
      },
      acertou: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < MEIO_LADO_DA_PLACA - 0.05,
      mancha: null, // as rachaduras já são o aviso
    };
  },

  anemona(opcoes) {
    const grupo = new THREE.Group();
    const corpo = new THREE.Group();
    adicionarPecaComContorno(corpo, 'armadilha-anemona', () => criarPecaPorAneis([
      { y: 0, pontos: anelRedondo(8, 0.42, 0.42), luz: 0.8 }, { y: 0.2, pontos: anelRedondo(8, 0.34, 0.34) }, { y: 0.36, pontos: anelRedondo(8, 0.4, 0.4), luz: 1.1 }, { y: 0.4, pontos: anelRedondo(8, 0.2, 0.2), luz: 0.7 },
    ], { fecharEmbaixo: false }), obterMaterial(CORES.anemona, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    const rosa = obterMaterial(CORES.tentaculo, opcoes, { brilho: CORES.brilhoDoTentaculo });
    const pontas = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const [paraX, paraZ] = [Math.sin((i / 7) * Math.PI * 2), Math.cos((i / 7) * Math.PI * 2)];
      adicionarPecaComContorno(corpo, 'armadilha-tentaculo' + i, () => criarTuboPorCaminho([[paraX * 0.26, 0.32, paraZ * 0.26, 0.09], [paraX * 0.42, 0.55, paraZ * 0.42, 0.07], [paraX * 0.62, 0.68, paraZ * 0.62, 0.05]], { lados: 5 }), rosa, opcoes, CONTORNO_DOS_DETALHES);
      adicionarPecaComContorno(pontas, 'armadilha-ponta', () => new THREE.SphereGeometry(0.11, 6, 4), obterMaterial(CORES.ponta, opcoes, { brilho: CORES.brilhoDaPonta }), opcoes, 0, paraX * 0.64, 0.7, paraZ * 0.64);
    }
    // O choque: um raio em zigue-zague em volta, com 1 m de raio
    const choque = new THREE.Group();
    const criarRaio = (torto) => () => criarTuboPorCaminho(Array.from({ length: 25 }, (_, i) => {
      const angulo = (i / 24) * Math.PI * 2;
      const longe = 0.9 + (i % 2 ? 0.1 : -0.1) * torto;
      return [Math.sin(angulo) * longe, 0.12 + (i % 2) * 0.16, Math.cos(angulo) * longe, 0.03];
    }), { lados: 4, lado: [0, 1, 0] });
    for (const torto of [1, -0.6]) adicionarPecaComContorno(choque, 'armadilha-raio' + torto, criarRaio(torto), obterMaterial(CORES.raio, opcoes, { brilho: CORES.brilhoDoRaio }), opcoes, 0);
    choque.traverse((peca) => { peca.frustumCulled = false; });
    grupo.add(juntarPecasParadas(corpo), pontas, juntarPecasParadas(choque));
    juntarPecasParadas(pontas);
    return {
      grupo,
      mostrar(fase, quanto, tempo) {
        choque.visible = fase === 'ativa';
        choque.scale.set(1, 1, 1).multiplyScalar(RAIO_DO_CHOQUE * Math.min(1, 0.35 + quanto * 2.5));
        choque.scale.y = 1.4;
        choque.rotation.y = tempo * 23;
        const incha = fase === 'aviso' ? 1 + quanto * 0.18 + Math.sin(tempo * 34) * 0.06 : 1 + Math.sin(tempo * 2) * 0.03;
        corpo.scale.set(incha, incha, incha);
        pontas.scale.copy(corpo.scale);
        pontas.visible = fase !== 'aviso' || Math.sin(tempo * 26) > -0.3; // pisca
      },
      acertou: (x, z) => Math.hypot(x, z) < RAIO_DO_CHOQUE + FOLGA_DO_ACERTO,
      mancha: () => [RAIO_DO_CHOQUE * 2, RAIO_DO_CHOQUE * 2, 0],
    };
  },
};

// As armadilhas de um modelo de ilha (null: o tema não tem). eventos, em atualizar: { ferir(x, z), ferirBicho(mob, x, z), atacar(tipo) }
export function criarArmadilhasDaIlha(tema, opcoes) {
  const tipo = ARMADILHA_DO_TEMA[tema];
  if (!tipo) return null;
  const tempos = TEMPOS[tipo];
  const grupo = new THREE.Group();
  const geometriaDaMancha = (tipo === 'anemona' ? new THREE.CircleGeometry(0.5, 20) : new THREE.PlaneGeometry(1, 1, 1, 6)).rotateX(-Math.PI / 2);
  const armadilhas = Array.from({ length: MAXIMO_DE_ARMADILHAS }, () => {
    const desenho = MONTADORES[tipo](opcoes);
    const materialDaMancha = criarMaterialDeMancha(CORES.perigo, 0);
    const mancha = new THREE.Mesh(geometriaDaMancha, materialDaMancha);
    mancha.position.y = 0.09;
    mancha.visible = false;
    desenho.grupo.add(mancha);
    grupo.add(desenho.grupo);
    return { desenho, mancha, materialDaMancha, x: 0, z: 0, giro: 0, alcance: 0, fase: 'parada', tempo: 0, espera: 0, estaEmUso: false, bichosFeridos: new Set() };
  });
  let relogio = 0;

  function mudarFase(armadilha, fase) {
    armadilha.fase = fase;
    armadilha.tempo = 0;
    armadilha.espera = 0;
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
    // O gelo fino que abriu: ali não se escorrega
    temBuraco: (x, z) => tipo === 'geloFino' && armadilhas.some((armadilha) => armadilha.estaEmUso && armadilha.fase === 'ativa' && armadilha.desenho.acertou(x - armadilha.x, z - armadilha.z)),
    // As que têm luz própria no escuro do Abismo: escreve cada uma em pedir(x, z, estaPerigosa)
    iluminar(pedir) {
      if (tipo !== 'anemona') return;
      for (const { estaEmUso, x, z, fase } of armadilhas) if (estaEmUso) pedir(x, z, fase !== 'parada');
    },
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
        armadilha.espera -= segundos;
        if (armadilha.fase === 'ativa' && estaLigada) {
          const doMundoX = meioX + armadilha.x;
          const doMundoZ = meioZ + armadilha.z;
          if (armadilha.espera <= 0 && estaNaArea(armadilha, x, y, z)) {
            armadilha.espera = tipo === 'geloFino' ? ENTRE_QUEDAS_NO_BURACO : Infinity; // uma vez por ataque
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
