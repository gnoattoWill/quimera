// Peixe (versão 1.0.61, pedido do dono: "troque o peixe-espada por um peixe normal que fica se
// debatendo, grotesco como os chefes"). Um peixe comum fora d'água: deitado de lado, se dobra e pula
// sem parar, virando de um lado para o outro. Para atacar, se dobra todo (o aviso) e se debate com
// força, espirrando escamas. Capturado, vira arma: o macaquinho bate com ele, seguro pelo rabo
// (mobPego.js, jeito 'comoArma').
// Modelo segundo o MODELAGEM.md: anéis facetados, nadadeiras rasgadas em folhas e o kit dos chefes
// (detalhesGrotescos.js): olhos desiguais, dentes demais, carne e costelas à mostra, verrugas.
// Olha para +z. Juntas: corpo, cabeca, mandibula, cauda e pegada (onde a mão segura).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, obterGeometria, criarPeca, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES,
} from './personagem.js';
import { anelRedondo, criarFolha, criarPecaPorAneis, montarSemMaisLados } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';
import {
  adicionarPelancas, adicionarPresas, adicionarRemendo, adicionarTubo, adicionarVerrugas, colocarPelaPele, criarMedidorDeitado, seguirPele,
  COR_DA_CARNE, COR_DA_GENGIVA,
} from './detalhesGrotescos.js';

// Cores de peixe velho: cinza-azulado sujo, com cor forte só no olho e na boca
const COR_DA_PELE = 0x4f8094;
const COR_DA_BARRIGA = 0xd9cda6;
const COR_DAS_NADADEIRAS = 0x2f5262;
const COR_DO_OSSO = 0xf0e6c4;
const COR_DO_OLHO_BOM = 0xffd23a;
const COR_DO_OLHO_CEGO = 0xe8efe4;
const COR_DA_PUPILA = 0x14101a;

const ESCALA_DO_PEIXE = 1.3;
// ----- Se debatendo -----
const RITMO = 8; // radianos por segundo (cada pulinho é meia volta)
const ALTURA_DEITADO = 0.17; // metros do chão até o meio do corpo
const ALTURA_DO_PULINHO = 0.16;
const DEITADO = 1.3; // radianos: quase todo de lado
const TROCA_DE_LADO = 0.8; // radianos por segundo
const DOBRA = 0.5; // radianos em cada junta
// Quando vira arma, o "para a frente" (+z) tem que apontar para a lâmina do Espadão escondido (-y nas
// peças dele): um quarto de volta em x (mobPego.js, colocarComoArma)
export const GIRO_COMO_ARMA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

// Peça deitada. aneis: [z, meia largura, meia altura, altura do meio]
const criarDeitada = (aneis, lados = 7) => criarPecaPorAneis(aneis.map(([z, largura, altura, meio]) => ({
  y: z, pontos: anelRedondo(lados, largura, altura).map(([x, y]) => [x, y - meio]),
}))).rotateX(Math.PI / 2);

const ANEIS_DO_CORPO = [[-0.34, 0.04, 0.07, 0.01], [-0.2, 0.08, 0.145, 0.015], [0, 0.125, 0.225, 0.01], [0.14, 0.135, 0.23, 0], [0.24, 0.12, 0.19, 0]];
const ANEIS_DA_BARRIGA = [[-0.2, 0.06, 0.1, -0.045], [0, 0.112, 0.17, -0.07], [0.14, 0.122, 0.17, -0.075], [0.23, 0.1, 0.13, -0.07]];
// A boca é uma cunha: o focinho sobe na frente e a mandíbula passa dele
const ANEIS_DA_CABECA = [[-0.03, 0.115, 0.18, 0.005], [0.08, 0.125, 0.165, 0.02], [0.17, 0.105, 0.115, 0.055], [0.25, 0.06, 0.055, 0.075]];
const ANEIS_DA_MANDIBULA = [[-0.04, 0.075, 0.05, 0], [0.1, 0.105, 0.055, -0.01], [0.23, 0.095, 0.045, 0.005], [0.31, 0.05, 0.03, 0.02]];
const ANEIS_DA_GARGANTA = [[-0.02, 0.08, 0.1, -0.05], [0.12, 0.09, 0.075, -0.045], [0.18, 0.07, 0.04, -0.03]];
const ANEIS_DO_TALO = [[-0.13, 0.03, 0.055, 0], [0.03, 0.045, 0.08, 0.01]];
const medirNoCorpo = criarMedidorDeitado(ANEIS_DO_CORPO);

const criarBola = () => criarPecaPorAneis([-0.92, -0.45, 0.2, 0.75, 0.98].map((y) => {
  const raio = Math.sqrt(Math.max(0.04, 1 - y * y));
  return { y, pontos: anelRedondo(7, raio, raio, true, false) };
})).rotateZ(-Math.PI / 2); // o polo aponta para +x

// Nadadeiras rasgadas: folhas de pontas desiguais
const NADADEIRA_DE_CIMA = [[0, 0.2, 0.17], [0, 0.37, 0.1], [0, 0.28, 0.05], [0, 0.41, -0.03], [0, 0.27, -0.07], [0, 0.31, -0.17], [0, 0.13, -0.21]];
const NADADEIRA_DE_BAIXO = [[0, -0.18, 0.02], [0, -0.14, -0.16], [0, -0.28, -0.18], [0, -0.23, -0.1], [0, -0.33, -0.08]];
const RABO_DE_CIMA = [[0, 0.05, -0.08], [0, 0.29, -0.31], [0, 0.17, -0.27], [0, 0.13, -0.34], [0, 0.0, -0.2]];
const RABO_DE_BAIXO = [[0, -0.05, -0.08], [0, 0.0, -0.2], [0, -0.09, -0.26], [0, -0.24, -0.36], [0, -0.19, -0.2]];
const criarNadadeiraDoPeito = (lado) => [[lado * 0.12, -0.05, 0.13], [lado * 0.12, -0.12, 0.05], [lado * 0.24, -0.27, -0.1], [lado * 0.22, -0.17, -0.07], [lado * 0.27, -0.13, -0.12]];

// Olhos: o bom é amarelo; o outro, bem maior, é cego e leitoso
const OLHOS = [{ lado: 1, raio: 0.082, cor: COR_DO_OLHO_CEGO, pupila: 0.24 }, { lado: -1, raio: 0.062, cor: COR_DO_OLHO_BOM, pupila: 0.42 }];

// Uma folha com contorno e outra igual do lado de lá, sem contorno: a cor aparece dos dois lados
function adicionarNadadeira(pai, nome, pontos, material, opcoes, eixo = 0) {
  const deslocar = (valor) => pontos.map((ponto) => ponto.map((medida, i) => medida + (i === eixo ? valor : 0)));
  adicionarFolhaComContorno(pai, nome, pontos, material, opcoes, 1.12, eixo === 0 ? [0.006, 0, 0] : [0, 0.006, 0]);
  pai.add(criarPeca(obterGeometria(nome + '-outroLado', () => criarFolha(deslocar(0.012))), material));
}

// opcoes: { usarCurvatura } (no mapa a curvatura do mundo vale também para o mob)
export function criarModeloDoPeixe(opcoes = {}) {
  const modelo = new THREE.Group();
  const pele = obterMaterial(COR_DA_PELE, opcoes);
  const barriga = obterMaterial(COR_DA_BARRIGA, opcoes);
  const nadadeiras = obterMaterial(COR_DAS_NADADEIRAS, opcoes);
  const corpo = criarJunta(0, ALTURA_DEITADO, 0);
  corpo.rotation.order = 'YXZ'; // primeiro vira para o lado, depois deita
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'peixe-corpo', () => criarDeitada(ANEIS_DO_CORPO), pele, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(corpo, 'peixe-barriga', () => criarDeitada(ANEIS_DA_BARRIGA), barriga, opcoes, CONTORNO_DO_CORPO);
  adicionarNadadeira(corpo, 'peixe-nadadeira-cima', NADADEIRA_DE_CIMA, nadadeiras, opcoes);
  adicionarNadadeira(corpo, 'peixe-nadadeira-baixo', NADADEIRA_DE_BAIXO, nadadeiras, opcoes);
  for (const lado of [-1, 1]) adicionarNadadeira(corpo, 'peixe-peito-' + lado, criarNadadeiraDoPeito(lado), nadadeiras, opcoes, 1);

  const cabeca = criarJunta(0, 0, 0.22);
  corpo.add(cabeca);
  adicionarPecaComContorno(cabeca, 'peixe-cabeca', () => criarDeitada(ANEIS_DA_CABECA), pele, opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(cabeca, 'peixe-garganta', () => criarDeitada(ANEIS_DA_GARGANTA), obterMaterial(COR_DA_CARNE, opcoes), opcoes, 0);
  const mandibula = criarJunta(0, -0.13, 0.03);
  cabeca.add(mandibula);
  adicionarPecaComContorno(mandibula, 'peixe-mandibula', () => criarDeitada(ANEIS_DA_MANDIBULA), pele, opcoes, CONTORNO_DO_CORPO);
  for (const { lado, raio, cor, pupila } of OLHOS) {
    const olho = criarJunta(lado * 0.1, 0.075, 0.085);
    olho.scale.set(lado * raio, raio, raio);
    adicionarPecaComContorno(olho, 'peixe-olho', () => montarSemMaisLados(criarBola), obterMaterial(cor, opcoes), opcoes, 0.16);
    const bolinha = criarJunta(1 - pupila * 0.55, 0.05, 0.12);
    bolinha.scale.setScalar(pupila);
    adicionarPecaComContorno(bolinha, 'peixe-olho', () => montarSemMaisLados(criarBola), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 0);
    olho.add(bolinha);
    cabeca.add(olho);
  }
  adicionarCaraDeMau(cabeca, opcoes, { nome: 'peixe', papel: 'lado', raio: 0.075, centro: (lado) => [lado * (lado > 0 ? 0.178 : 0.158), 0.085, 0.085] });

  const cauda = criarJunta(0, 0.01, -0.32);
  corpo.add(cauda);
  adicionarPecaComContorno(cauda, 'peixe-talo', () => criarDeitada(ANEIS_DO_TALO, 6), pele, opcoes, CONTORNO_DO_CORPO);
  adicionarNadadeira(cauda, 'peixe-rabo-cima', RABO_DE_CIMA, nadadeiras, opcoes);
  adicionarNadadeira(cauda, 'peixe-rabo-baixo', RABO_DE_BAIXO, nadadeiras, opcoes);
  const pegada = criarJunta(0, 0.01, -0.38);
  corpo.add(pegada);
  if (!opcoes.materialUnico) montarSemMaisLados(() => adicionarNojeiras(corpo, cabeca, mandibula, opcoes));

  const partes = { corpo, cabeca, mandibula, cauda, pegada };
  // São até 10 peixes na tela: tudo o que está em grupinhos (olhos, caroços) vai direto para a junta,
  // para as peças da mesma cor virarem uma só
  for (const junta of [mandibula, cabeca, cauda, corpo]) soltarGrupinhos(junta, Object.values(partes));
  juntarPecasParadas(modelo, Object.values(partes)); // menos pedidos de desenho
  partes.comecoDoRitmo = Math.random() * 20; // cada um se debate no seu tempo
  // O tamanho fica num grupo de dentro: o de fora pode ser esticado pelos efeitos (tranco)
  modelo.scale.setScalar(ESCALA_DO_PEIXE);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

function soltarGrupinhos(junta, juntas) {
  junta.updateMatrixWorld(true);
  for (const grupinho of junta.children.filter((filho) => filho.children.length > 0 && !juntas.includes(filho))) {
    const pecas = [];
    grupinho.traverse((objeto) => { if (objeto.isMesh) pecas.push(objeto); });
    for (const peca of pecas) junta.attach(peca);
    junta.remove(grupinho);
  }
}

function adicionarNojeiras(corpo, cabeca, mandibula, opcoes) {
  // Lado direito: a pele que falta, com as costelas
  adicionarRemendo(corpo, 'peixe-ferida', COR_DA_CARNE, opcoes, medirNoCorpo, [[-0.17, 1.35, 1.75], [-0.1, 0.95, 2.05], [0.0, 0.85, 1.95], [0.09, 1.1, 2.1], [0.13, 1.4, 1.75]], 1.05, 0.012);
  for (const [i, z] of [-0.1, -0.035, 0.03, 0.085].entries()) {
    adicionarTubo(corpo, 'peixe-costela-' + i, COR_DO_OSSO, opcoes, seguirPele(medirNoCorpo, [[1.05, z + 0.015, 0.01], [1.45, z, 0.016], [1.95 - i * 0.05, z - 0.01, 0.008]], 1.09), { lados: 4, contorno: 0.007 });
  }
  // Lado esquerdo: verrugas e um caroço inchado
  adicionarVerrugas(corpo, COR_DA_BARRIGA, opcoes, colocarPelaPele(medirNoCorpo, [[-0.7, 0.12, 0.03], [-1.0, 0.02, 0.04], [-1.35, 0.1, 0.024], [-0.8, -0.1, 0.028], [0.5, 0.15, 0.03], [0.35, -0.12, 0.024]]));
  adicionarPelancas(corpo, 'peixe', COR_DA_CARNE, opcoes, colocarPelaPele(medirNoCorpo, [[-1.75, -0.02, 0.06], [-1.55, -0.11, 0.035]]));
  // Dentes demais: tortos para baixo e, na mandíbula, presas por fora do lábio
  for (const lado of [-1, 1]) {
    adicionarPresas(cabeca, 'peixe-cima-' + lado, COR_DO_OSSO, opcoes, [
      [[lado * 0.03, 0.03, 0.235], [lado * 0.035, -0.05, 0.25], 0.017], [[lado * 0.07, 0.01, 0.19], [lado * 0.08, -0.075, 0.2], 0.018, 0.01], [[lado * 0.09, -0.015, 0.13], [lado * 0.1, -0.08, 0.13], 0.016],
    ]);
    adicionarPresas(mandibula, 'peixe-baixo-' + lado, COR_DO_OSSO, opcoes, [
      [[lado * 0.03, 0.03, 0.29], [lado * 0.045, 0.15, 0.3], 0.02, 0.012], [[lado * 0.075, 0.025, 0.23], [lado * 0.105, lado > 0 ? 0.17 : 0.1, 0.225], 0.021], [[lado * 0.09, 0.02, 0.15], [lado * 0.11, 0.09, 0.145], 0.016],
    ]);
  }
  adicionarTubo(mandibula, 'peixe-gengiva', COR_DA_GENGIVA, opcoes, [[-0.09, 0.03, 0.13, 0.018], [-0.075, 0.035, 0.24, 0.02], [0, 0.04, 0.31, 0.02], [0.075, 0.035, 0.24, 0.02], [0.09, 0.03, 0.13, 0.018]], { contorno: 0 });
  // Língua caída para o lado
  adicionarTubo(mandibula, 'peixe-lingua', 0xd8607a, opcoes, [[0.01, 0.045, 0.1, 0.03], [0.05, 0.065, 0.24, 0.032], [0.12, 0.03, 0.33, 0.03], [0.15, -0.05, 0.35, 0.02]], { lados: 5, contorno: 0.012 });
}

// Pose a cada quadro (a mesma IA que era do peixe-espada, mobs.js):
// - tempoVivo e fasePasso: o ritmo de se debater; corrida: 0 parado, 1 correndo (pula mais alto);
// - aviso: 0 a 1, se dobra todo, tremendo, de boca escancarada;
// - bicada e pendulo (-1 a 1): se debate com força, varrendo a frente;
// - estaPego: na mão, só se contorce; tempoAtordoado: tonto, quase não se mexe.
export function posarPeixe(partes, { tempoVivo = 0, fasePasso = 0, corrida = 0, aviso = 0, bicada = 0, pendulo = 0, estaPego = false, tempoAtordoado = 0 }) {
  const { corpo, cabeca, mandibula, cauda } = partes;
  const tempo = tempoVivo * RITMO + fasePasso * 0.5 + partes.comecoDoRitmo;
  const onda = Math.sin(tempo);
  if (estaPego) {
    corpo.position.set(0, ALTURA_DEITADO, 0);
    corpo.rotation.set(0, 0, 0);
    cabeca.rotation.y = onda * 0.3;
    cauda.rotation.y = -onda * 0.15;
    mandibula.rotation.x = 0.3 + onda * 0.2;
    return;
  }
  const forca = tempoAtordoado > 0 ? 0.25 : 1 - aviso;
  const estaAtacando = Math.min(1, bicada * 1.7);
  // Troca de lado num tranco: passa em pé só um instante
  const lado = Math.tanh(7 * Math.sin((tempo / RITMO) * TROCA_DE_LADO));
  const pulo = Math.abs(onda) * forca * (ALTURA_DO_PULINHO * (1 + corrida * 0.5) + estaAtacando * 0.16);
  corpo.position.y = ALTURA_DEITADO + pulo + (1 - Math.abs(lado)) * 0.13;
  corpo.position.z = -0.08 * aviso + 0.12 * bicada;
  corpo.rotation.z = lado * DEITADO + Math.sin(tempo * 0.5) * 0.2 * forca;
  corpo.rotation.y = Math.sin(tempo * 0.53) * 0.35 * forca * (1 - estaAtacando) + pendulo;
  corpo.rotation.x = Math.cos(tempo) * 0.2 * forca;
  // A cabeça e o rabo sobem juntos (o corpo vira um U) e batem no chão
  const dobra = lado * (forca * onda * (DOBRA + estaAtacando * 0.3) + aviso * (0.85 + Math.sin(tempo * 5) * 0.06));
  cabeca.rotation.y = dobra * 0.8;
  cauda.rotation.y = -dobra * 1.3;
  mandibula.rotation.x = 0.12 + Math.max(aviso * 0.55, estaAtacando * 0.5, Math.max(0, Math.sin(tempo * 0.7)) * 0.35);
}
