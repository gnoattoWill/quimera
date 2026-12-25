// As ilhas onde se luta, montadas com blocos e sorteadas a cada vez que sobem do mar (versão 1.1.8, pedido do dono).
// Junta as partes: o sorteio (sorteioDaIlha.js), o piso (pisoDeBlocos.js), as pedras, os coqueiros e as plantas
// (peças de ilhas.js) e as armadilhas (armadilhas.js). Quem as sobe, afunda e troca é mapaDaArena.js.
// Cada modelo nasce com o MÁXIMO de pedras e coqueiros, e o sorteio só os muda de lugar: nada é criado no meio da
// partida além do desenho do chão. Os que sobram ficam guardados bem no fundo (estaFora).
import * as THREE from 'three';
import { obterMaterial } from './personagem.js';
import { criarSorteio } from './texturasDoRelevo.js';
import { adicionarBuraco, adicionarFitaNoChao, criarAltoDaIlha, criarPedraDoTema, criarPedraSolta } from './ilhas.js';
import { criarArmadilhasDaIlha } from './armadilhas.js';
import { escreverPiso } from './pisoDeBlocos.js';
import { criarChaoDeLama, POCAS } from './pocasDeLama.js';
import { criarPlantaQueBrilha, lerCorDaPlanta } from './plantasDoAbismo.js';
import { acharBloco, criarGradeFixa, sortearIlha, MAXIMO_DE_ALTOS, MAXIMO_DE_PEDRAS, MAXIMO_DE_PLANTAS, TAMANHO_DO_BLOCO } from './sorteioDaIlha.js';

// ===== Valores para ajustar testando =====
const GOLPES_NA_PEDRA_DA_LAMA = 6; // aguenta mais: é nela que o Crocodilo-marinho bate a cabeça
// Buracos da Moreia (versão 1.0.33, moreia.js), só na ilha dela: a 4 m ou mais uns dos outros
const BURACOS = [[0.6, -0.4], [0, 5.2], [-4.6, 2.6], [-2.2, -5.4], [2.2, -4.6]];
const RAIO_DO_BURACO = 1.05;
// Rachaduras de lava (versão 1.0.21): fitas tortas saindo de perto do meio
const RACHADURAS = 9;
const PASSO_DA_RACHADURA = 0.6; // metros de cada trecho (a curvatura do mundo dobra por eles)
const LARGURA_DA_RACHADURA = 0.13; // no começo; afina até a ponta
const LONGE_DA_BEIRA = 1.1; // metros: onde elas acabam
const RAIO_MAXIMO_DAS_RACHADURAS = 7.4;
// Plantas do Abismo: [forma, cor], uma de cada
const PLANTAS = [['cogumelo', 'verde'], ['dedos', 'azul'], ['cogumelo', 'rosa'], ['cogumelo', 'verde'], ['dedos', 'rosa'], ['dedos', 'azul']];
// Pedras e coqueiros das ilhas que não são sorteadas (criarIlhaFixa).
// Ângulo: 0 = sul (+z, entrada), π = norte (saída); a entrada e a saída ficam livres (±40°).
// Pedra: { raio da roda, ângulo, tamanho (raio), altura }. Coqueiro: { raio da roda, ângulo, giro }.
const DISPOSICAO_DO_VENDEDOR = {
  meioOcupado: 3,
  pedras: [[4.5, 1.25, 1.0, 2.0], [4.2, -1.9, 0.9, 1.6], [6.3, 2.15, 1.1, 2.3]],
  coqueiros: [[8.6, 0.95, 0.4], [8.8, 1.7, 2.1], [8.4, -1.15, 4.0], [8.7, -2.15, 1.2]],
};

// A da macaquinha: só nas beiras, para nada tapar o piquenique nem o sol
const DISPOSICAO_DA_FINAL = {
  meioOcupado: 6.5,
  pedras: [[7.9, 1.15, 0.8, 1]],
  coqueiros: [[8.8, -2.05, 0.4], [8.6, -1.4, 2.1], [8.7, -0.8, 1.2], [8.8, 1.6, 5.5], [8.7, 0.75, 4]],
};
const SEMENTE_DO_PISO_FIXO = 7; // dos enfeites do chão delas e da casa
const FUNDO = -60; // metros: onde ficam as peças que não saíram no sorteio
// O mapa da costa para o mar (aguaDaIlha.js): a distância de cada ponto até o chão mais perto
export const METROS_DO_MAPA_DA_COSTA = 40;
const PONTOS_DO_MAPA_DA_COSTA = 64;
// ========================================

function sortearRachaduras(sorteio, grade) {
  return Array.from({ length: RACHADURAS }, (_, i) => {
    const angulo = (i / RACHADURAS) * Math.PI * 2 + sorteio() * 0.5;
    const comeco = 0.8 + sorteio() * 1.8;
    const pontos = [[Math.sin(angulo) * comeco, Math.cos(angulo) * comeco]];
    let direcao = angulo + (sorteio() - 0.5) * 0.8;
    for (let passo = 0; passo < 20; passo++) {
      const [x, z] = pontos[pontos.length - 1];
      direcao += (sorteio() - 0.5) * 1.1; // zigue-zague...
      const paraFora = Math.atan2(x, z);
      direcao += Math.atan2(Math.sin(paraFora - direcao), Math.cos(paraFora - direcao)) * 0.35; // ...sem voltar para o meio
      const proximoX = x + Math.sin(direcao) * PASSO_DA_RACHADURA;
      const proximoZ = z + Math.cos(direcao) * PASSO_DA_RACHADURA;
      if (Math.hypot(proximoX, proximoZ) > RAIO_MAXIMO_DAS_RACHADURAS || !grade.cabe(proximoX, proximoZ, LONGE_DA_BEIRA)) break;
      pontos.push([proximoX, proximoZ]);
    }
    return pontos;
  });
}

// paleta: a do bioma. tipo: 'tropical', 'lama' (a Tropical do Crocodilo-marinho), 'vulcanica', 'gelo' ou 'abismo'.
// Devolve o modelo: o mesmo que criarIlhaFixa e mais
// - sortear(semente, ehDoChefe): monta outra ilha com as mesmas peças;
// - grade: onde há chão; temGelo(x, z); caminhosDaLava; armadilhas; mapaDaCosta: a textura para o mar.
// temArmadilhas: falso só nas da abertura, onde ninguém pisa
export function criarModeloDeBlocos(paleta, opcoes, tipo, temArmadilhas = true) {
  const grupo = new THREE.Group();
  const materialDoPiso = obterMaterial(0xffffff, opcoes, { degrade: true });
  const piso = new THREE.Mesh(new THREE.BufferGeometry(), materialDoPiso);
  piso.frustumCulled = false; // a curvatura mexe nos pontos
  grupo.add(piso);
  const temLama = tipo === 'lama';
  if (temLama) grupo.add(criarChaoDeLama(opcoes));

  const buracos = new THREE.Group();
  const fitasDaLava = [];
  if (tipo === 'vulcanica') {
    for (const [x, z] of BURACOS) adicionarBuraco(buracos, paleta, opcoes, x, z);
    grupo.add(buracos);
    // A borda alaranjada, larga, por baixo, e o meio brilhante por cima: [largura, altura, cor, brilho]
    for (const [largura, altura, cor, brilho] of [[2.2, 0.04, paleta.bordaDaLava, paleta.brilhoDaBorda], [1, 0.05, paleta.lava, paleta.brilhoDaLava]]) {
      const malha = new THREE.Mesh(new THREE.BufferGeometry(), obterMaterial(cor, opcoes, { brilho }));
      malha.frustumCulled = false;
      grupo.add(malha);
      fitasDaLava.push({ malha, largura, altura });
    }
  }

  // Todas as peças que podem sair. Cada sólido é o mesmo a vida toda; o sorteio muda os números dele
  const malhasQueEscondem = [];
  const criarSolido = (peca, dados) => {
    grupo.add(peca);
    malhasQueEscondem.push(peca.children[0]);
    return { x: 0, z: 0, raio: 1, altura: 1, raioDoTopo: 0, ehCoqueiro: false, estaFora: true, modelo: peca, ...dados };
  };
  const pedras = Array.from({ length: MAXIMO_DE_PEDRAS }, () => criarSolido(criarPedraDoTema(paleta, opcoes, tipo), { golpesParaQuebrar: temLama ? GOLPES_NA_PEDRA_DA_LAMA : undefined, coresDosPedacos: [paleta.rocha] }));
  const altos = Array.from({ length: MAXIMO_DE_ALTOS }, () => {
    const { modelo, ...dados } = criarAltoDaIlha(paleta, opcoes, tipo);
    return criarSolido(modelo, dados);
  });
  const plantas = tipo === 'abismo' ? PLANTAS.slice(0, MAXIMO_DE_PLANTAS).map(([forma, cor]) => {
    const planta = new THREE.Group();
    planta.add(criarPlantaQueBrilha(forma, cor, opcoes));
    // acende: o golpe não quebra, ilumina em volta (objetosDestrutiveis.js e escuridao.js)
    return criarSolido(planta, { acende: true, coresDosPedacos: [lerCorDaPlanta(cor)] });
  }) : [];
  const armadilhas = temArmadilhas ? criarArmadilhasDaIlha(tipo, opcoes) : null;
  if (armadilhas) grupo.add(armadilhas.grupo);

  const mapaDaCosta = criarMapaDaCosta();

  // Põe cada peça onde o sorteio mandou; as que sobraram vão para o fundo
  function arrumarPecas(solidos, lugares, medir) {
    solidos.forEach((solido, i) => {
      const lugar = lugares[i];
      solido.estaFora = !lugar;
      if (!lugar) {
        solido.modelo.position.set(0, FUNDO, 0);
        return;
      }
      solido.x = lugar.x;
      solido.z = lugar.z;
      solido.modelo.position.set(lugar.x, 0, lugar.z);
      solido.modelo.rotation.set(0, lugar.giro, 0);
      medir?.(solido, lugar);
    });
  }

  const modelo = {
    grupo,
    solidosLocais: [...pedras, ...altos, ...plantas],
    malhasQueEscondem,
    buracosLocais: [],
    pocasLocais: temLama ? POCAS : [],
    caminhosDaLava: [],
    armadilhas,
    mapaDaCosta,
    grade: null,
    gelo: null,
    semente: 0,
    temGelo: (x, z) => Boolean(modelo.gelo?.temEm(x, z)) && !armadilhas?.temBuraco(x, z),
    sortear(semente, ehDoChefe) {
      const sorteio = criarSorteio(semente);
      const temBuracos = tipo === 'vulcanica' && ehDoChefe;
      const evitar = temLama ? POCAS.map(([x, z, raio]) => ({ x, z, raio })) : temBuracos ? BURACOS.map(([x, z]) => ({ x, z, raio: RAIO_DO_BURACO })) : [];
      const ilha = sortearIlha(tipo, ehDoChefe, sorteio, evitar);
      Object.assign(modelo, { semente, grade: ilha.grade, gelo: ilha.gelo, buracosLocais: temBuracos ? BURACOS : [] });
      buracos.visible = temBuracos;
      arrumarPecas(pedras, ilha.pedras, (solido, { raio, altura }) => {
        solido.modelo.scale.set(raio, altura, raio);
        Object.assign(solido, { raio, altura, raioDoTopo: raio * 0.5 }); // dá para ficar em cima
      });
      arrumarPecas(altos, ilha.altos);
      arrumarPecas(plantas, ilha.plantas, (solido, { tamanho, altura }) => {
        solido.modelo.children[0].scale.set(tamanho, altura, tamanho);
        Object.assign(solido, { raio: tamanho * 0.7, altura, raioDoTopo: tamanho * 0.35 });
      });
      armadilhas?.arrumar(ilha.armadilhas);
      if (fitasDaLava.length > 0) {
        modelo.caminhosDaLava = sortearRachaduras(sorteio, ilha.grade);
        for (const { malha, largura, altura } of fitasDaLava) {
          const pontos = [];
          for (const caminho of modelo.caminhosDaLava) adicionarFitaNoChao(pontos, caminho, LARGURA_DA_RACHADURA * largura, altura);
          malha.geometry.dispose();
          malha.geometry.deleteAttribute('normal');
          malha.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
          malha.geometry.computeVertexNormals();
        }
      }
      const ocupados = [...ilha.solidos, ...ilha.armadilhas.map(({ x, z }) => ({ x, z, raio: 1.1 })), ...evitar];
      piso.geometry.dispose(); // solta da placa de vídeo o chão de antes
      escreverPiso(piso.geometry, ilha, paleta, tipo, sorteio, (x, z) => ocupados.every((lugar) => Math.hypot(x - lugar.x, z - lugar.z) > lugar.raio + 0.15));
      medirCosta(ilha.grade, mapaDaCosta);
    },
  };
  return modelo;
}

// O chão que não muda: o da casa, o do vendedor e o da macaquinha. Devolve { malha, mapaDaCosta }.
// desenho: { grade, trilha, temTapete } (escreverPiso); estaLivre(x, z): dá para pôr um enfeite ali
export function criarPisoFixo(paleta, opcoes, desenho, estaLivre) {
  const malha = new THREE.Mesh(escreverPiso(new THREE.BufferGeometry(), desenho, paleta, 'tropical', criarSorteio(SEMENTE_DO_PISO_FIXO), estaLivre), obterMaterial(0xffffff, opcoes, { degrade: true }));
  malha.frustumCulled = false; // a curvatura mexe nos pontos
  const mapaDaCosta = criarMapaDaCosta();
  medirCosta(desenho.grade, mapaDaCosta);
  return { malha, mapaDaCosta };
}

// A ilha do vendedor e, com ehFinal, a da macaquinha (versão 1.1.10; eram redondas): sempre iguais, com a forma da do
// chefe. O mesmo formato dos modelos sorteados
export function criarIlhaFixa(paleta, opcoes, ehFinal) {
  const grupo = new THREE.Group();
  const grade = criarGradeFixa();
  const disposicao = ehFinal ? DISPOSICAO_DA_FINAL : DISPOSICAO_DO_VENDEDOR;
  const solidosLocais = [];
  const malhasQueEscondem = [];
  const porPeca = (peca, raioDaRoda, angulo, giro, dados) => {
    const x = Math.sin(angulo) * raioDaRoda;
    const z = Math.cos(angulo) * raioDaRoda;
    peca.position.set(x, 0, z);
    peca.rotation.y = giro;
    grupo.add(peca);
    malhasQueEscondem.push(peca.children[0]);
    solidosLocais.push({ x, z, ...dados, modelo: peca });
  };
  for (const [raioDaRoda, angulo, tamanho, altura] of disposicao.pedras) {
    const pedra = criarPedraSolta(paleta, opcoes);
    pedra.scale.set(tamanho, altura, tamanho);
    // O topo plano da pedra tem uns 55% do raio: dá para ficar em cima dele
    porPeca(pedra, raioDaRoda, angulo, angulo * 2.3, { raio: tamanho, altura, raioDoTopo: tamanho * 0.5, ehCoqueiro: false, coresDosPedacos: [paleta.rocha] });
  }
  for (const [raioDaRoda, angulo, giro] of disposicao.coqueiros) {
    const { modelo, ...dados } = criarAltoDaIlha(paleta, opcoes, 'tropical');
    porPeca(modelo, raioDaRoda, angulo, giro, dados);
  }
  // Nada de enfeite no meio, onde ficam a barraca ou o piquenique
  const estaLivre = (x, z) => Math.hypot(x, z) > disposicao.meioOcupado && solidosLocais.every((solido) => Math.hypot(x - solido.x, z - solido.z) > solido.raio + 0.15);
  const { malha, mapaDaCosta } = criarPisoFixo(paleta, opcoes, { grade }, estaLivre);
  grupo.add(malha);
  return { grupo, solidosLocais, malhasQueEscondem, buracosLocais: [], pocasLocais: [], grade, mapaDaCosta };
}

function criarMapaDaCosta() {
  const mapa = new THREE.DataTexture(new Uint16Array(PONTOS_DO_MAPA_DA_COSTA ** 2), PONTOS_DO_MAPA_DA_COSTA, PONTOS_DO_MAPA_DA_COSTA, THREE.RedFormat, THREE.HalfFloatType);
  mapa.minFilter = mapa.magFilter = THREE.LinearFilter;
  return mapa;
}

// Metros de cada ponto até o bloco de chão mais perto (0 em cima dele), para a espuma seguir a forma da ilha
function medirCosta(grade, mapa) {
  const distancias = mapa.image.data;
  const meio = TAMANHO_DO_BLOCO / 2;
  // Só os da beira: os de dentro nunca são os mais perto de quem está fora
  const daBeira = grade.listar().filter(([coluna, linha]) => grade.contarVizinhos(coluna, linha) < 4);
  for (let linha = 0; linha < PONTOS_DO_MAPA_DA_COSTA; linha++) {
    for (let coluna = 0; coluna < PONTOS_DO_MAPA_DA_COSTA; coluna++) {
      const x = ((coluna + 0.5) / PONTOS_DO_MAPA_DA_COSTA - 0.5) * METROS_DO_MAPA_DA_COSTA;
      const z = ((linha + 0.5) / PONTOS_DO_MAPA_DA_COSTA - 0.5) * METROS_DO_MAPA_DA_COSTA;
      let menor = 0;
      if (!grade.tem(acharBloco(x), acharBloco(z))) {
        menor = Infinity;
        for (const bloco of daBeira) {
          const foraX = Math.max(0, Math.abs(x - bloco[0] * TAMANHO_DO_BLOCO) - meio);
          const foraZ = Math.max(0, Math.abs(z - bloco[1] * TAMANHO_DO_BLOCO) - meio);
          menor = Math.min(menor, foraX * foraX + foraZ * foraZ);
        }
        menor = Math.sqrt(menor);
      }
      distancias[linha * PONTOS_DO_MAPA_DA_COSTA + coluna] = THREE.DataUtils.toHalfFloat(menor);
    }
  }
  mapa.needsUpdate = true;
}
