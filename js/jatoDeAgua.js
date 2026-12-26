// O jato do Bochechudo (versão 1.1.7, pedido do dono): água sem parar, varrendo 120 graus na frente dele, de um lado ao
// outro. Escapa quem pula, quem fica atrás dele ou quem se esconde atrás de uma pedra ou de um coqueiro.
// mobs.js diz a hora (contexto.comecarSopro e contexto.soprar), como nas bolhas do peixe (tirosDosMobs.js); aqui se
// decide para onde o jato aponta, até onde vai e quem ele molha. A pose é a de bochechudo.js.
// O jato é uma peça de 1 metro de comprimento, esticada até onde a água chega: nada é criado durante o jogo.
import * as THREE from 'three';
import { obterMaterial, obterMaterialDoContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarGeometriaDoContorno, criarPecaPorAneis, criarTuboPorCaminho, juntarGeometrias } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { obterSolidos } from './terreno.js';

// ===== Valores para ajustar testando =====
const ABERTURA = (120 * Math.PI) / 180;
const TEMPO_MIRANDO = 0.25; // segundos virando para o lado de onde o jato começa, ainda sem água
const DURACAO = 1.7; // segundos de uma ponta à outra
const ALCANCE = 6.5; // metros
const TEMPO_CRESCENDO = 0.2;
const TEMPO_ACABANDO = 0.15;
const MEIA_LARGURA_DO_ACERTO = 0.42; // metros, do meio do jato ao meio do jogador
const ALTURA_QUE_PASSA_POR_CIMA = 0.75; // metros: com os pés acima disto, a água passa embaixo (projeteis.js)
const ALTURA_DO_JATO = 0.5;
const DO_MEIO_ATE_A_BOCA = 0.62; // metros
const ENTRE_ESPIRROS = 0.12; // segundos: na ponta, com o som
const JATOS_AO_MESMO_TEMPO = 4; // atacam 2 de cada vez (mobs.js): sobra
const CORES = { agua: 0x4cc4ff, brilhoDaAgua: 0x0e4a86, espuma: 0xf2fdff, brilhoDaEspuma: 0x5a7a8c, mancha: 0x0a5a86 };
// ========================================

// A água: um tubo que engrossa e entorta. Girando em volta de si, parece correr
const PEDACOS = 12; // o mundo curvo dobra por eles
const criarCaminho = (raioDaBoca, raioDaPonta, longeDoMeio, voltas, comeco = 0) => Array.from({ length: PEDACOS + 1 }, (_, i) => {
  const fracao = i / PEDACOS;
  const angulo = comeco + fracao * voltas * Math.PI * 2;
  const longe = longeDoMeio * (0.35 + 0.65 * fracao);
  return [Math.cos(angulo) * longe, Math.sin(angulo) * longe, fracao, raioDaBoca + (raioDaPonta - raioDaBoca) * fracao];
});
const criarAgua = () => criarTuboPorCaminho(criarCaminho(0.1, 0.21, 0.035, 3), { lados: 8, lado: [1, 0, 0], pontaRedonda: false });
// Três fios de espuma enrolados nela
const criarEspuma = () => juntarGeometrias([0, 1, 2].map((i) => ({
  geometria: criarTuboPorCaminho(criarCaminho(0.03, 0.055, 0.19, 2.5, (i * Math.PI * 2) / 3), { lados: 4, lado: [1, 0, 0] }), matriz: new THREE.Matrix4(),
})));
const criarBolota = (raio) => criarPecaPorAneis([-0.95, -0.5, 0, 0.5, 0.95].map((altura) => {
  const largura = raio * Math.sqrt(1 - altura * altura);
  return { y: altura * raio, pontos: anelRedondo(8, largura, largura), luz: 1 + altura * 0.15 };
}));
// A ponta: bolotas de espuma em volta de onde a água bate
const criarPonta = () => juntarGeometrias([[0, 0, 0.05, 0.27], [0.24, 0.05, 0, 0.16], [-0.12, 0.22, 0, 0.17], [-0.14, -0.2, 0, 0.16]].map(([x, y, z, raio]) => ({
  geometria: criarBolota(raio), matriz: new THREE.Matrix4().makeTranslation(x, y, z),
})));

// eventos: { espirrar(x, y, z): na ponta, de tempos em tempos }
export function criarJatosDeAgua(cena, opcoes, eventos) {
  const agua = criarAgua();
  const ponta = criarPonta();
  const materialDaAgua = obterMaterial(CORES.agua, opcoes, { brilho: CORES.brilhoDaAgua });
  const materialDaEspuma = obterMaterial(CORES.espuma, opcoes, { brilho: CORES.brilhoDaEspuma });
  const contorno = obterMaterialDoContorno(opcoes);
  const pecas = [
    [agua, materialDaAgua], [criarGeometriaDoContorno(agua, CONTORNO_DO_CORPO * 1.4), contorno], [criarEspuma(), materialDaEspuma],
  ];
  const pecasDaPonta = [[ponta, materialDaEspuma], [criarGeometriaDoContorno(ponta, CONTORNO_DO_CORPO * 1.4), contorno]];
  const geometriaDaMancha = new THREE.PlaneGeometry(0.5, 1, 1, PEDACOS).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const materialDaMancha = criarMaterialDeMancha(CORES.mancha, 0.35);
  const criarGrupo = (lista) => {
    const grupo = new THREE.Group();
    for (const [geometria, material] of lista) {
      const malha = new THREE.Mesh(geometria, material);
      malha.frustumCulled = false; // o mundo curvo tira a peça do lugar que a câmera espera
      grupo.add(malha);
    }
    return grupo;
  };
  const jatos = Array.from({ length: JATOS_AO_MESMO_TEMPO }, () => {
    const grupo = new THREE.Group();
    const corrente = criarGrupo(pecas);
    const batida = criarGrupo(pecasDaPonta);
    const mancha = new THREE.Mesh(geometriaDaMancha, materialDaMancha);
    mancha.frustumCulled = false;
    mancha.renderOrder = 1;
    corrente.position.y = batida.position.y = ALTURA_DO_JATO;
    mancha.position.y = 0.06;
    grupo.add(corrente, batida, mancha);
    grupo.visible = false;
    cena.add(grupo);
    return { grupo, corrente, batida, mancha, dono: null, foiUsado: false };
  });

  function mostrar(mob, comprimento, grossura) {
    const jato = jatos.find(({ dono }) => dono === mob) || jatos.find(({ dono }) => !dono);
    if (!jato) return;
    jato.dono = mob;
    jato.foiUsado = true;
    const { sopro } = mob;
    jato.grupo.visible = true;
    jato.grupo.position.set(mob.x + Math.sin(mob.angulo) * DO_MEIO_ATE_A_BOCA, mob.modelo.position.y, mob.z + Math.cos(mob.angulo) * DO_MEIO_ATE_A_BOCA);
    jato.grupo.rotation.y = mob.angulo;
    const pulso = grossura * (1 + Math.sin(sopro.tempo * 40) * 0.07);
    jato.corrente.scale.set(pulso, pulso, comprimento);
    jato.corrente.rotation.z = -sopro.tempo * 16;
    jato.batida.position.z = comprimento;
    jato.batida.scale.setScalar(grossura * (1 + Math.sin(sopro.tempo * 55) * 0.18));
    jato.batida.rotation.z = sopro.tempo * 11;
    jato.mancha.scale.set(grossura, 1, comprimento);
  }

  return {
    // As bochechas encheram: a frente fica presa em quem ele mirava, e o lado de onde começa troca a cada vez
    comecar(mob) {
      Object.assign(mob.sopro, { frente: mob.angulo, lado: -mob.sopro.lado, quantidade: 1, feitas: 0, tempo: -TEMPO_MIRANDO, espera: 0, jaAcertou: false });
    },
    // A cada quadro do jato. ferir(x, z): molhou o jogador, com a água vindo dali. Devolve 1 quando a ponta espirra (o som e o tranco)
    soprar(mob, segundos, jogador, podeFerir, ferir, alturaDoJogador) {
      const { sopro } = mob;
      sopro.tempo += segundos;
      sopro.feitas = THREE.MathUtils.clamp(sopro.tempo / DURACAO, 0, 1);
      const paraOnde = sopro.frente + sopro.lado * ABERTURA * (sopro.feitas - 0.5);
      if (sopro.tempo < 0) {
        mob.angulo += (paraOnde - mob.angulo) * (1 - Math.exp(-14 * segundos));
        return 0;
      }
      mob.angulo = paraOnde;
      const direcaoX = Math.sin(paraOnde);
      const direcaoZ = Math.cos(paraOnde);
      const daBocaX = mob.x + direcaoX * DO_MEIO_ATE_A_BOCA;
      const daBocaZ = mob.z + direcaoZ * DO_MEIO_ATE_A_BOCA;
      const comprimento = medirAteOSolido(daBocaX, daBocaZ, direcaoX, direcaoZ) * Math.min(1, sopro.tempo / TEMPO_CRESCENDO);
      const grossura = Math.min(1, 0.3 + sopro.tempo / TEMPO_CRESCENDO, Math.max(0.01, (DURACAO - sopro.tempo) / TEMPO_ACABANDO));
      mostrar(mob, comprimento, grossura);
      if (podeFerir && !sopro.jaAcertou && alturaDoJogador - mob.modelo.position.y < ALTURA_QUE_PASSA_POR_CIMA) {
        const ateElaX = jogador.x - daBocaX;
        const ateElaZ = jogador.z - daBocaZ;
        const aoLongo = ateElaX * direcaoX + ateElaZ * direcaoZ;
        const deLado = Math.abs(ateElaX * direcaoZ - ateElaZ * direcaoX);
        // Uma vez só por jato
        if (aoLongo > -0.3 && aoLongo < comprimento + 0.2 && deLado < MEIA_LARGURA_DO_ACERTO) {
          sopro.jaAcertou = true;
          ferir(jogador.x - direcaoX, jogador.z - direcaoZ);
        }
      }
      sopro.espera -= segundos;
      if (sopro.espera > 0) return 0;
      sopro.espera = ENTRE_ESPIRROS;
      eventos.espirrar(daBocaX + direcaoX * comprimento, mob.modelo.position.y + 0.1, daBocaZ + direcaoZ * comprimento);
      return 1;
    },
    // Do jogador (versão 1.1.25, especiais.js): reto, sem varrer. Devolve até onde a água chegou
    soltarReto(dono, alcance, grossura) {
      const direcaoX = Math.sin(dono.angulo);
      const direcaoZ = Math.cos(dono.angulo);
      const comprimento = Math.min(alcance, medirAteOSolido(dono.x + direcaoX * DO_MEIO_ATE_A_BOCA, dono.z + direcaoZ * DO_MEIO_ATE_A_BOCA, direcaoX, direcaoZ));
      mostrar(dono, comprimento, grossura);
      return comprimento;
    },
    // A cada quadro, depois dos bichos: quem parou de soprar (apanhou, foi pego, acabou) fica sem jato
    atualizar() {
      for (const jato of jatos) {
        if (!jato.foiUsado) {
          jato.grupo.visible = false;
          jato.dono = null;
        }
        jato.foiUsado = false;
      }
    },
    // Só para testes
    lerJatos: () => jatos.filter(({ grupo }) => grupo.visible).map(({ corrente, grupo }) => ({ comprimento: corrente.scale.z, angulo: grupo.rotation.y })),
  };
}

// Até onde a água vai a partir da boca: para na primeira pedra ou coqueiro
function medirAteOSolido(x, z, direcaoX, direcaoZ) {
  let maisPerto = ALCANCE;
  for (const solido of obterSolidos()) {
    const raio = solido.raio || 0;
    const aoLongo = (solido.x - x) * direcaoX + (solido.z - z) * direcaoZ;
    const deLado = Math.abs((solido.x - x) * direcaoZ - (solido.z - z) * direcaoX);
    if (aoLongo < 0 || deLado >= raio) continue;
    maisPerto = Math.min(maisPerto, Math.max(0.1, aoLongo - Math.sqrt(raio * raio - deLado * deLado)));
  }
  return maisPerto;
}
