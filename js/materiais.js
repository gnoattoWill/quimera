// Pontos de coleta (GDD 10.1, etapa 14) do Cerrado. Decisão do dono: modelos bem simples.
// - monte de sucata (com um cano) -> Sucata;
// - tufo de erva (folhas compridas no chão) -> Erva de agilidade;
// - toco com cogumelos -> Cogumelo de força.
// Caatinga (versão 0.20.0):
// - cactinho de 3 gomos -> Espinho de mandacaru;
// - pé de pimenta (moita com pimentas vermelhas) -> Pimenta-de-cheiro;
// - engrenagem quebrada meio enterrada -> Engrenagem de moinho.
// O jogador bate neles (como nos bonecos). No último golpe o ponto some e o material vai direto
// para a coleta, com a animação de mostrar o item (mostrarItem.js).
// Modelos segundo o MODELAGEM.md: vértices à mão, toon de 2 tons e contorno preto.
import * as THREE from 'three';
import { obterAlturaDoChao } from './terreno.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarModeloDoItem } from './modelosDosItens.js';

const COR_DO_LATAO = 0xd8a23a;
const COR_DO_LATAO_VELHO = 0x8a6a3a;
const COR_DA_FOLHA = 0x6aa03a;
const COR_DA_MADEIRA = 0x6a4a2e;
const QUANTIDADE_DE_FOLHAS = 5;

// Quanto tempo o ponto treme ao levar golpe e quanto demora para sumir
const DURACAO_DA_TREMIDA = 0.25;
const DURACAO_DO_SUMICO = 0.3;

// ---------- Geometrias (vértices à mão) ----------

// Monte de sucata: morrinho baixo de 6 lados
const criarGeometriaDoMonte = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.55, 0.45) },
  { y: 0.4, pontos: anelRedondo(6, 0.2, 0.17) },
], { fecharEmbaixo: false });
// Cano reto saindo do monte
const criarCano = () => criarPecaPorAneis([
  { y: 0.1, pontos: anelRedondo(4, 0.06, 0.06) },
  { y: 0.7, pontos: anelRedondo(4, 0.06, 0.06).map(([x, z]) => [x + 0.1, z]) },
], { fecharEmbaixo: false });
// Toco de árvore (onde crescem os cogumelos)
const criarToco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.34, 0.32) },
  { y: 0.6, pontos: anelRedondo(6, 0.26, 0.25) },
], { fecharEmbaixo: false });
// Folha comprida do tufo, deitada para fora a partir da base
const PONTOS_DA_FOLHA_DO_TUFO = [[0, 0, 0], [0.12, 0.25, 0.2], [0, 0.6, 0.35], [-0.12, 0.25, 0.2]];

// Cactinho: gomo de 6 lados, comprido e de ponta redonda
const criarGomoDoCactinho = (altura, raio) => () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, raio, raio) },
  { y: altura, pontos: anelRedondo(6, raio * 0.9, raio * 0.9) },
  { y: altura + raio * 0.7, pontos: [[0, 0]] },
], { fecharEmbaixo: false });
// Moita da pimenteira: bola baixa e achatada de 6 lados
const criarMoita = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.32, 0.3) },
  { y: 0.25, pontos: anelRedondo(6, 0.38, 0.36) },
  { y: 0.5, pontos: anelRedondo(6, 0.2, 0.2) },
  { y: 0.56, pontos: [[0, 0]] },
], { fecharEmbaixo: false });
// Engrenagem grande do moinho, deitada meio enterrada (12 dentes) e um eixo torto
const criarEngrenagemGrande = () => {
  const dentes = Array.from({ length: 24 }, (_, i) => {
    const angulo = (i / 24) * Math.PI * 2;
    const raio = i % 2 === 0 ? 0.5 : 0.4;
    return [Math.sin(angulo) * raio, Math.cos(angulo) * raio];
  });
  return criarPecaPorAneis([{ y: -0.06, pontos: dentes }, { y: 0.06, pontos: dentes }]);
};
const criarEixoTorto = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(5, 0.07, 0.07) },
  { y: 0.55, pontos: anelRedondo(5, 0.06, 0.06).map(([x, z]) => [x + 0.12, z]) },
]);

// ---------- Pontos de coleta (no mapa, para bater) ----------
// Cada um devolve { modelo, corpo } ("corpo" é a parte que treme ao levar golpe)

function criarMonteDeSucata(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  adicionarPecaComContorno(corpo, 'ponto-monte', criarGeometriaDoMonte, obterMaterial(COR_DO_LATAO_VELHO, opcoes), opcoes, CONTORNO_DO_CORPO);
  adicionarPecaComContorno(corpo, 'ponto-cano', criarCano, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES, -0.2, 0, 0.05);
  modelo.add(corpo);
  return { modelo, corpo };
}

function criarTufoDeErva(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  const materialDaFolha = obterMaterial(COR_DA_FOLHA, opcoes);
  for (let i = 0; i < QUANTIDADE_DE_FOLHAS; i++) {
    const folha = new THREE.Group();
    folha.rotation.y = (i / QUANTIDADE_DE_FOLHAS) * Math.PI * 2; // abrindo para todos os lados
    adicionarFolhaComContorno(folha, 'ponto-folha', PONTOS_DA_FOLHA_DO_TUFO, materialDaFolha, opcoes);
    corpo.add(folha);
  }
  modelo.add(corpo);
  return { modelo, corpo };
}

function criarTocoComCogumelos(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  adicionarPecaComContorno(corpo, 'ponto-toco', criarToco, obterMaterial(COR_DA_MADEIRA, opcoes), opcoes, CONTORNO_DO_CORPO);
  // Dois cogumelos (o mesmo modelo do item) em cima do toco
  for (const [x, z, tamanho] of [[0.08, 0.05, 1.3], [-0.12, -0.06, 0.9]]) {
    const cogumelo = criarModeloDoItem('fungoDeArvore', opcoes);
    cogumelo.position.set(x, 0.6 + 0.12 * tamanho, z);
    cogumelo.scale.setScalar(tamanho);
    corpo.add(cogumelo);
  }
  modelo.add(corpo);
  return { modelo, corpo };
}

const COR_DO_CACTO = 0x4f8a5a;
const COR_DA_MOITA = 0x5a7a3a;
const COR_DO_FERRO_VELHO = 0x8a6a52;

function criarCactinho(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  const materialDoCacto = obterMaterial(COR_DO_CACTO, opcoes);
  // Três gomos de alturas diferentes, um pouco abertos
  for (const [x, z, altura, raio, inclinacao] of [[0, 0, 0.7, 0.14, 0], [0.2, 0.05, 0.45, 0.1, 0.35], [-0.17, -0.06, 0.35, 0.09, -0.4]]) {
    const gomo = new THREE.Group();
    gomo.position.set(x, 0, z);
    gomo.rotation.z = -inclinacao;
    adicionarPecaComContorno(gomo, 'ponto-gomo-' + altura, criarGomoDoCactinho(altura, raio), materialDoCacto, opcoes, CONTORNO_DO_CORPO);
    corpo.add(gomo);
  }
  modelo.add(corpo);
  return { modelo, corpo };
}

function criarPeDePimenta(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  adicionarPecaComContorno(corpo, 'ponto-moita', criarMoita, obterMaterial(COR_DA_MOITA, opcoes), opcoes, CONTORNO_DO_CORPO);
  // Pimentas (o mesmo modelo do item, menores) penduradas em volta
  for (const [angulo, altura] of [[0.3, 0.38], [2.2, 0.3], [4.1, 0.42], [5.3, 0.25]]) {
    const pimenta = criarModeloDoItem('pimentaDeCheiro', opcoes);
    pimenta.position.set(Math.sin(angulo) * 0.33, altura, Math.cos(angulo) * 0.31);
    pimenta.scale.setScalar(0.7);
    corpo.add(pimenta);
  }
  modelo.add(corpo);
  return { modelo, corpo };
}

function criarEngrenagemEnterrada(opcoes) {
  const modelo = new THREE.Group();
  const corpo = new THREE.Group();
  const engrenagem = new THREE.Group();
  engrenagem.position.y = 0.2;
  engrenagem.rotation.x = 1.1; // quase em pé, meio enterrada
  adicionarPecaComContorno(engrenagem, 'ponto-engrenagem', criarEngrenagemGrande, obterMaterial(COR_DO_FERRO_VELHO, opcoes), opcoes, CONTORNO_DO_CORPO);
  corpo.add(engrenagem);
  adicionarPecaComContorno(corpo, 'ponto-eixo', criarEixoTorto, obterMaterial(COR_DO_LATAO, opcoes), opcoes, CONTORNO_DOS_DETALHES, 0.3, 0, -0.1);
  modelo.add(corpo);
  return { modelo, corpo };
}

// Tipos de ponto de coleta. golpes: quantos golpes até soltar; quantidade: [mínimo, máximo] que solta.
export const TIPOS_DE_PONTO_DE_COLETA = {
  sucata: { criar: criarMonteDeSucata, material: 'sucataDeLatao', golpes: 1, quantidade: [1, 2], raio: 0.5, alturaDoNumero: 0.7 },
  ervaMedicinal: { criar: criarTufoDeErva, material: 'ervaMedicinal', golpes: 1, quantidade: [1, 2], raio: 0.3, alturaDoNumero: 0.8 },
  fungoDeArvore: { criar: criarTocoComCogumelos, material: 'fungoDeArvore', golpes: 1, quantidade: [1, 1], raio: 0.4, alturaDoNumero: 1.1 },
  espinhoDeMandacaru: { criar: criarCactinho, material: 'espinhoDeMandacaru', golpes: 1, quantidade: [1, 2], raio: 0.35, alturaDoNumero: 1.0 },
  pimentaDeCheiro: { criar: criarPeDePimenta, material: 'pimentaDeCheiro', golpes: 1, quantidade: [1, 2], raio: 0.4, alturaDoNumero: 0.8 },
  engrenagem: { criar: criarEngrenagemEnterrada, material: 'engrenagem', golpes: 1, quantidade: [1, 1], raio: 0.5, alturaDoNumero: 0.9 },
};

// lista: [[tipo, x, z, y], ...] (y: altura do chão do ponto; sem y, o chão do andar 0). Devolve { pontos, atualizar(segundos), reiniciar() }.
// Cada ponto tem a mesma forma dos bonecos para o combate: x, z, raio, podeSerAcertado, receberGolpe.
// A tela coloca em ponto.aoSoltarMaterial(tipos, x, z, y) o que fazer quando ele solta o material.
export function criarPontosDeColeta(cena, obstaculos, lista, opcoes) {
  const pontos = lista.map(([tipo, x, z, y]) => {
    const regras = TIPOS_DE_PONTO_DE_COLETA[tipo];
    const { modelo, corpo } = regras.criar(opcoes);
    modelo.position.set(x, y ?? obterAlturaDoChao(x, z), z);
    modelo.rotation.y = x * 1.3 + z;
    cena.add(modelo);
    const obstaculo = { x, z, y: modelo.position.y, raio: regras.raio };
    obstaculos.push(obstaculo);
    const ponto = {
      tipo, x, z, regras, modelo, corpo, obstaculo,
      raio: regras.raio,
      alturaDoNumero: regras.alturaDoNumero, // onde fica a seta da mira e o "ERROU!"
      podeSerAcertado: true,
      golpesQueFaltam: regras.golpes,
      tempoDaTremida: 0,
      tempoDoSumico: -1, // >= 0: sumindo
      aoSoltarMaterial: null,
      receberGolpe() {
        if (!ponto.podeSerAcertado) return;
        ponto.tempoDaTremida = DURACAO_DA_TREMIDA;
        ponto.golpesQueFaltam -= 1;
        if (ponto.golpesQueFaltam > 0) return;
        // Último golpe: solta o material e começa a sumir
        ponto.podeSerAcertado = false;
        ponto.tempoDoSumico = 0;
        const [minimo, maximo] = regras.quantidade;
        const quantidade = minimo + Math.floor(Math.random() * (maximo - minimo + 1));
        ponto.aoSoltarMaterial?.(Array(quantidade).fill(regras.material), x, z, modelo.position.y);
      },
    };
    return ponto;
  });

  function atualizar(segundos) {
    for (const ponto of pontos) {
      // Tremida: balança de um lado para o outro e encolhe um pouquinho
      if (ponto.tempoDaTremida > 0) {
        ponto.tempoDaTremida = Math.max(0, ponto.tempoDaTremida - segundos);
        const forca = ponto.tempoDaTremida / DURACAO_DA_TREMIDA;
        ponto.corpo.rotation.z = Math.sin(ponto.tempoDaTremida * 60) * 0.12 * forca;
        ponto.corpo.scale.set(1 + 0.08 * forca, 1 - 0.1 * forca, 1 + 0.08 * forca);
      }
      // Sumiço: encolhe até desaparecer e deixa de ser obstáculo
      if (ponto.tempoDoSumico >= 0 && ponto.modelo.visible) {
        ponto.tempoDoSumico += segundos;
        const proporcao = Math.min(ponto.tempoDoSumico / DURACAO_DO_SUMICO, 1);
        ponto.modelo.scale.setScalar(1 - proporcao);
        if (proporcao >= 1) {
          ponto.modelo.visible = false;
          ponto.obstaculo.raio = 0;
        }
      }
    }
  }

  // Ao entrar no mapa: todos os pontos de volta
  function reiniciar() {
    for (const ponto of pontos) {
      ponto.podeSerAcertado = true;
      ponto.golpesQueFaltam = ponto.regras.golpes;
      ponto.tempoDaTremida = 0;
      ponto.tempoDoSumico = -1;
      ponto.modelo.visible = true;
      ponto.modelo.scale.setScalar(1);
      ponto.corpo.rotation.z = 0;
      ponto.corpo.scale.setScalar(1);
      ponto.obstaculo.raio = ponto.regras.raio;
    }
  }

  return { pontos, atualizar, reiniciar };
}

// Para o visualizador (?visualizar=materiais): os três pontos atrás e os itens na frente
export function criarModeloDosMateriaisParaVisualizar(opcoes = {}) {
  const modelo = new THREE.Group();
  // Duas fileiras de pontos: Cerrado atrás, Caatinga mais atrás ainda
  Object.values(TIPOS_DE_PONTO_DE_COLETA).forEach((regras, indice) => {
    const { modelo: ponto } = regras.criar(opcoes);
    ponto.position.set(((indice % 3) - 1) * 1.1, 0, -0.5 - Math.floor(indice / 3) * 1.2);
    modelo.add(ponto);
  });
  const itens = ['sucataDeLatao', 'ervaMedicinal', 'fungoDeArvore', 'carne', 'garraDoCapelobo', 'espinhoDeMandacaru', 'pimentaDeCheiro', 'engrenagem', 'ferraduraEmBrasa', 'penaDeSeriemaGigante', 'presaDeCachorroGigante'];
  itens.forEach((tipo, indice) => {
    const item = criarModeloDoItem(tipo, opcoes);
    item.position.set((indice - (itens.length - 1) / 2) * 0.4, 0.35, 0.6);
    modelo.add(item);
  });
  return { modelo, partes: {} };
}
