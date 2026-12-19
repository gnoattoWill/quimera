// Estrela-do-mar (GDD 12, versão 1.0.9, pedido do dono): mob da praia que levanta do chão e se
// joga GIRANDO como um disco (mobs.js, ataque 'ricochete', o mesmo caminho do tatu: quica nas
// paredes). Capturada, o personagem a lança como estrela ninja: ela quica entre até 3 inimigos e
// volta para a mão (mobPego.js e estadoArremessado em mobs.js).
// Modelo segundo o MODELAGEM.md: vértices à mão (anéis em forma de estrela), olhos em cima,
// bolinhas nos braços em polígonos-folha, contorno e toon de 2 tons. Olha para +z.
//
// Juntas: corpo (a estrela toda, que sobe e gira).
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import {
  obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, criarJunta, CONTORNO_DO_CORPO,
} from './personagem.js';
import { anelRedondo, anelPorPontos, criarPecaPorAneis } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';

const COR_DA_ESTRELA = 0xff7a4a; // coral
const COR_DAS_BOLINHAS = 0xffd6a0;
const COR_DO_OLHO = 0xffffff;
const COR_DA_PUPILA = 0x14101a;
const COR_DA_BOCA = 0xc8304a;

const ESCALA_DA_ESTRELA = 1.15;
const QUANTIDADE_DE_BRACOS = 5;
const ALTURA_GIRANDO = 0.28; // metros que sobe do chão para girar (antes da escala)

// Contorno de estrela: ponta, vale, ponta... (a 1ª ponta aponta para +z)
function criarPontosDaEstrela(raioDaPonta, raioDoVale) {
  const pontos = [];
  for (let i = 0; i < QUANTIDADE_DE_BRACOS * 2; i++) {
    const angulo = (i / (QUANTIDADE_DE_BRACOS * 2)) * Math.PI * 2;
    const raio = i % 2 === 0 ? raioDaPonta : raioDoVale;
    pontos.push([Math.sin(angulo) * raio, Math.cos(angulo) * raio]);
  }
  return anelPorPontos(pontos);
}

// Corpo: estrela gordinha, mais fina nas pontas e alta no meio
const criarCorpo = () => criarPecaPorAneis([
  { y: 0, pontos: criarPontosDaEstrela(0.27, 0.11), luz: 0.85 },
  { y: 0.035, pontos: criarPontosDaEstrela(0.26, 0.115) },
  { y: 0.065, pontos: criarPontosDaEstrela(0.18, 0.09), luz: 1.1 },
  { y: 0.085, pontos: criarPontosDaEstrela(0.08, 0.06), luz: 1.15 },
]);

// Folha deitada, virada para cima, no ponto (x, y, z)
const criarPontosDeCima = (quantidade, raio, x, y, z) => anelRedondo(quantidade, raio, raio).map(([px, pz]) => [x + px, y, z + pz]);

export function criarModeloDaEstrelaDoMar(opcoes = {}) {
  const modelo = new THREE.Group();
  const corpo = criarJunta(0, 0, 0);
  modelo.add(corpo);
  adicionarPecaComContorno(corpo, 'estrela-corpo', criarCorpo, obterMaterial(COR_DA_ESTRELA, opcoes), opcoes, CONTORNO_DO_CORPO);
  // Bolinhas ao longo de cada braço
  const corDasBolinhas = obterMaterial(COR_DAS_BOLINHAS, opcoes);
  for (let braco = 0; braco < QUANTIDADE_DE_BRACOS; braco++) {
    const angulo = (braco / QUANTIDADE_DE_BRACOS) * Math.PI * 2;
    [[0.13, 0.072, 0.018], [0.19, 0.055, 0.014]].forEach(([distancia, altura, raio], i) => {
      const pontos = criarPontosDeCima(5, raio, Math.sin(angulo) * distancia, altura, Math.cos(angulo) * distancia);
      adicionarFolhaComContorno(corpo, 'estrela-bolinha-' + braco + '-' + i, pontos, corDasBolinhas, opcoes, 1.0, [0, -0.004, 0]);
    });
  }
  // Olhos e boquinha no meio, virados para cima (a câmera vê de cima)
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(corpo, 'estrela-olho-' + lado, criarPontosDeCima(6, 0.028, lado * 0.034, 0.087, 0.012), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.15, [0, -0.004, 0]);
    adicionarFolhaComContorno(corpo, 'estrela-pupila-' + lado, criarPontosDeCima(5, 0.014, lado * 0.034, 0.089, 0.02), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0, [0, -0.002, 0]);
  }
  adicionarCaraDeMau(corpo, opcoes, { nome: 'estrela', papel: 'cima', raio: 0.028, folga: 0.006, centro: (lado) => [lado * 0.034, 0.087, 0.012] });
  adicionarFolhaComContorno(corpo, 'estrela-boca', criarPontosDeCima(5, 0.013, 0, 0.087, -0.03), obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.1, [0, -0.003, 0]);

  const partes = { corpo };
  juntarPecasParadas(modelo, [corpo]);
  modelo.scale.setScalar(ESCALA_DA_ESTRELA);
  const grupoDeFora = new THREE.Group();
  grupoDeFora.add(modelo);
  return { modelo: grupoDeFora, partes };
}

// Pose da estrela a cada quadro (valores do mob, mobs.js):
// - fasePasso / corrida: anda rebolando no chão;
// - aviso: 0 a 1, levanta inclinada e começa a girar;
// - enrolado: 0 no chão, 1 em pé no ar girando como disco; giroDaBola: quanto já girou (radianos).
export function posarEstrelaDoMar(partes, { fasePasso = 0, corrida = 0, aviso = 0, enrolado = 0, giroDaBola = 0 }) {
  const noAr = Math.max(enrolado, aviso * 0.5);
  const rebolado = Math.sin(fasePasso * 0.6) * (0.1 + 0.15 * corrida) * (1 - noAr);
  partes.corpo.position.y = ALTURA_GIRANDO * noAr + Math.abs(Math.sin(fasePasso * 0.6)) * 0.02 * corrida;
  partes.corpo.rotation.set(0.35 * aviso * (1 - enrolado), rebolado + giroDaBola * noAr, 0);
}
