// Cemitério de navios (versão 1.0.40, etapa R6; ROGUELITE.md 4.3): a ilha 5, onde se luta com o
// Kraken. É o convés de um galeão partido ao meio, no lugar da areia e da grama (o mesmo círculo de
// RAIO_DA_ILHA metros onde se anda), com mastros quebrados, barris e caixotes, e outros navios
// afundados em volta.
// O convés tem um miolo firme e 3 PEDAÇOS que quebram durante a luta (lados e fundo): piscam em
// vermelho (avisar) e caem no mar (quebrar); o chão encolhe junto, pelos "cortes" que terreno.js lê.
// Low poly: tábuas à mão numa geometria só por pedaço, contorno preto e toon de 2 tons.
import * as THREE from 'three';
import { obterMaterial, obterMaterialDoContorno, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, anelChanfrado, criarPecaPorAneis, criarTuboPorCaminho, criarGeometriaDoContorno } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarSorteio } from './texturasDoRelevo.js';

// ===== Valores para ajustar testando =====
const RAIO_DO_CONVES = 10.4; // metros: um pouco maior que o chão onde se anda
const LARGURA_DA_TABUA = 1;
const VAO_ENTRE_TABUAS = 0.05;
const GROSSURA_DA_TABUA = 0.62;
const ALTURA_DO_CONVES = 0.03;
const PASSO_DA_CURVATURA = 1.3; // metros: a curvatura do mundo dobra as tábuas por estas divisões
const LADO_DO_MIOLO = 5; // metros: o que sobra do convés para cada lado...
const FUNDO_DO_MIOLO = 5.5; // ...e para o sul
const TEMPO_ENCOLHENDO = 0.4; // segundos: o chão encolhe (e arrasta quem estiver em cima) quando quebra
const TEMPO_CAINDO = 1.6;
// ========================================

const TONS_DA_MADEIRA = [1, 0.9, 0.82, 0.95, 0.76];

// Tábua: uma caixa comprida (ao longo de z), dividida para a curvatura
function adicionarTabua(vertices, cores, x, deZ, ateZ, cor) {
  const meia = (LARGURA_DA_TABUA - VAO_ENTRE_TABUAS) / 2;
  const cima = ALTURA_DO_CONVES;
  const baixo = cima - GROSSURA_DA_TABUA;
  const pedacos = Math.max(1, Math.ceil((ateZ - deZ) / PASSO_DA_CURVATURA));
  const quadrado = (a, b, c, d, luz) => {
    vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) cores.push(cor.r * luz, cor.g * luz, cor.b * luz);
  };
  const [esquerda, direita] = [x - meia, x + meia];
  for (let i = 0; i < pedacos; i++) {
    const z0 = deZ + ((ateZ - deZ) * i) / pedacos;
    const z1 = deZ + ((ateZ - deZ) * (i + 1)) / pedacos;
    quadrado([esquerda, cima, z1], [direita, cima, z1], [direita, cima, z0], [esquerda, cima, z0], 1);
    // Fundo escuro da fresta entre esta tábua e a próxima
    quadrado([direita, cima - 0.08, z1], [direita + VAO_ENTRE_TABUAS, cima - 0.08, z1], [direita + VAO_ENTRE_TABUAS, cima - 0.08, z0], [direita, cima - 0.08, z0], 0.12);
    quadrado([direita, cima, z1], [direita, baixo, z1], [direita, baixo, z0], [direita, cima, z0], 0.6);
    quadrado([esquerda, cima, z0], [esquerda, baixo, z0], [esquerda, baixo, z1], [esquerda, cima, z1], 0.6);
  }
  quadrado([esquerda, cima, ateZ], [esquerda, baixo, ateZ], [direita, baixo, ateZ], [direita, cima, ateZ], 0.7);
  quadrado([direita, cima, deZ], [direita, baixo, deZ], [esquerda, baixo, deZ], [esquerda, cima, deZ], 0.7);
}

// As tábuas de um pedaço: serve(x) diz quais; limitar(deZ, ateZ) corta o comprimento
function criarGeometriaDoConves(paleta, semente, serve, limitar) {
  const sorteio = criarSorteio(semente);
  const vertices = [];
  const cores = [];
  const cor = new THREE.Color();
  for (let x = -9.5; x <= 9.5; x += LARGURA_DA_TABUA) {
    const meioComprimento = Math.sqrt(RAIO_DO_CONVES ** 2 - x * x);
    const pontaNorte = -meioComprimento - sorteio() * 0.35; // pontas tortas: o navio partiu
    const pontaSul = meioComprimento + sorteio() * 0.35;
    if (!serve(x)) continue;
    const [deZ, ateZ] = limitar(pontaNorte, pontaSul);
    // Emendas a cada 3 a 5 m, com tons diferentes
    let z = deZ;
    while (z < ateZ - 0.05) {
      let fim = z + 3 + sorteio() * 2;
      if (ateZ - fim < 1.2) fim = ateZ;
      cor.set(sorteio() < 0.22 ? paleta.madeiraMolhada : paleta.madeira).multiplyScalar(TONS_DA_MADEIRA[Math.floor(sorteio() * TONS_DA_MADEIRA.length)]);
      adicionarTabua(vertices, cores, x, z, fim - (fim < ateZ ? 0.05 : 0), cor);
      z = fim;
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  geometria.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2));
  geometria.computeVertexNormals();
  return geometria;
}

// ---------- Enfeites ----------

const criarToco = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.52, 0.52), luz: 0.8 }, { y: 0.35, pontos: anelRedondo(8, 0.42, 0.42), luz: 0.9 },
  { y: 2.1, pontos: anelRedondo(8, 0.36, 0.36), luz: 1.05 }, { y: 2.5, pontos: anelRedondo(8, 0.34, 0.3).map(([x, z], i) => [x * (i % 2 ? 0.7 : 1), z]), luz: 1.2 },
]);
const criarCintaDoToco = () => criarPecaPorAneis([
  { y: 1.15, pontos: anelRedondo(8, 0.42, 0.42) }, { y: 1.42, pontos: anelRedondo(8, 0.41, 0.41) },
]);
const criarBarril = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.36, 0.36), luz: 0.85 }, { y: 0.5, pontos: anelRedondo(8, 0.47, 0.47) }, { y: 1, pontos: anelRedondo(8, 0.36, 0.36), luz: 1.15 },
]);
const criarArcoDoBarril = (altura) => () => criarPecaPorAneis([
  { y: altura - 0.05, pontos: anelRedondo(8, 0.45, 0.45) }, { y: altura + 0.05, pontos: anelRedondo(8, 0.45, 0.45) },
]);
const criarCaixote = () => criarPecaPorAneis([
  { y: 0, pontos: anelChanfrado(0.98, 0.98, 0.05), luz: 0.85 }, { y: 0.92, pontos: anelChanfrado(1, 1, 0.05), luz: 1.1 },
]);
const criarRipaDoCaixote = () => criarTuboPorCaminho([[-0.42, 0.1, 0.51, 0.06], [0.42, 0.82, 0.51, 0.06]], { lados: 4, lado: [0, 0, 1] });
const criarPoste = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(5, 0.1, 0.1), luz: 0.85 }, { y: 0.8, pontos: anelRedondo(5, 0.08, 0.08) }, { y: 0.92, pontos: anelRedondo(5, 0.13, 0.13), luz: 1.2 },
]);

// Amurada quebrada: postes na beira com um corrimão entre alguns deles
function criarAmurada(angulos, madeira, opcoes) {
  const grupo = new THREE.Group();
  const raio = RAIO_DO_CONVES - 0.35;
  angulos.forEach((angulo, i) => {
    const [x, z] = [Math.sin(angulo) * raio, Math.cos(angulo) * raio];
    adicionarPecaComContorno(grupo, 'navio-poste', criarPoste, madeira, opcoes, CONTORNO_DO_CORPO, x, 0, z);
    const proximo = angulos[i + 1];
    if (proximo === undefined || Math.abs(proximo - angulo) > 0.3) return;
    const [ateX, ateZ] = [Math.sin(proximo) * raio, Math.cos(proximo) * raio];
    adicionarPecaComContorno(grupo, 'navio-corrimao-' + angulo.toFixed(2), () => criarTuboPorCaminho([[x, 0.76, z, 0.07], [ateX, 0.72, ateZ, 0.06]], { lados: 4, lado: [0, 1, 0] }), madeira, opcoes, CONTORNO_DO_CORPO);
  });
  return grupo;
}

// Roda do leme, torta, no fundo do convés
function criarLeme(madeira, opcoes) {
  const leme = new THREE.Group();
  adicionarPecaComContorno(leme, 'navio-peDoLeme', () => criarTuboPorCaminho([[0, 0, 0.25, 0.2], [0, 1.1, 0, 0.13]], { lados: 5 }), madeira, opcoes, CONTORNO_DO_CORPO);
  const roda = new THREE.Group();
  const pontosDaRoda = Array.from({ length: 11 }, (_, i) => [Math.sin((i / 10) * Math.PI * 2) * 0.55, Math.cos((i / 10) * Math.PI * 2) * 0.55, 0, 0.06]);
  adicionarPecaComContorno(roda, 'navio-rodaDoLeme', () => criarTuboPorCaminho(pontosDaRoda, { lados: 4, lado: [0, 0, 1] }), madeira, opcoes, CONTORNO_DO_CORPO);
  for (let i = 0; i < 3; i++) {
    const [x, y] = [Math.sin((i / 3) * Math.PI) * 0.78, Math.cos((i / 3) * Math.PI) * 0.78];
    adicionarPecaComContorno(roda, 'navio-raio-' + i, () => criarTuboPorCaminho([[-x, -y, 0, 0.04], [x, y, 0, 0.04]], { lados: 4, lado: [0, 0, 1] }), madeira, opcoes, CONTORNO_DOS_DETALHES);
  }
  roda.position.set(0, 1.15, -0.16);
  roda.rotation.set(-0.15, 0, 0.3);
  leme.add(roda);
  return leme;
}

// Navio afundado ao longe: a ponta do casco, um mastro torto com a verga e um trapo de vela
function criarNavioAfundado(numero, paleta, opcoes) {
  const navio = new THREE.Group();
  const madeira = obterMaterial(paleta.madeiraEscura, opcoes);
  const criarCasco = () => criarPecaPorAneis([
    { y: -2.4, pontos: [[-0.9, -3], [0.9, -3], [1.2, 0.5], [0, 3.4], [-1.2, 0.5]], luz: 0.7 }, { y: 1.1, pontos: [[-1.5, -3.4], [1.5, -3.4], [1.9, 0.6], [0, 5], [-1.9, 0.6]] },
  ]);
  adicionarPecaComContorno(navio, 'navio-casco', criarCasco, madeira, opcoes, 0.05);
  adicionarPecaComContorno(navio, 'navio-mastro', () => criarTuboPorCaminho([[0, 0.8, -0.6, 0.26], [0, 4, -0.6, 0.2], [0.15, 7, -0.6, 0.12]], { lados: 6 }), madeira, opcoes, 0.05);
  adicionarPecaComContorno(navio, 'navio-verga', () => criarTuboPorCaminho([[-2.1, 5.2, -0.5, 0.08], [0, 5.35, -0.5, 0.13], [2.1, 5.1, -0.5, 0.08]], { lados: 5, lado: [0, 1, 0] }), madeira, opcoes, 0.05);
  adicionarFolhaComContorno(navio, 'navio-vela', [[-1.8, 5.15, -0.4], [1.7, 5.05, -0.4], [1.5, 3.4, -0.2], [0.9, 3.9, -0.25], [0.3, 2.6, -0.1], [-0.5, 3.5, -0.2], [-1.2, 2.9, -0.15], [-1.6, 3.8, -0.25]], obterMaterial(paleta.vela, opcoes), opcoes, 1.05);
  navio.rotation.set([-0.45, 0.3, -0.3, 0.5][numero], [0.9, -1.2, 2.4, -2.2][numero], [0.3, -0.35, 0.25, -0.2][numero], 'YXZ');
  return navio;
}
const LUGARES_DOS_NAVIOS = [[19, 1.15], [21, -1.25], [18, 2.25], [20, -2.1]]; // [metros do meio, ângulo a partir do norte]

// ---------- Modelo ----------

// O mesmo formato de criarModeloDaIlha (ilhas.js), mais o "conves" (os pedaços que quebram)
export function criarModeloDoNavio(paleta, opcoes) {
  const grupo = new THREE.Group();
  const madeira = obterMaterial(paleta.madeiraEscura, opcoes);
  const materialDasTabuas = obterMaterial(0xffffff, opcoes, { degrade: true });
  const criarPedaco = (semente, serve, limitar) => {
    const pedaco = new THREE.Group();
    const geometria = criarGeometriaDoConves(paleta, semente, serve, limitar);
    pedaco.add(new THREE.Mesh(geometria, materialDasTabuas), new THREE.Mesh(criarGeometriaDoContorno(geometria, 0.035), obterMaterialDoContorno(opcoes)));
    grupo.add(pedaco);
    return { pedaco, geometria };
  };
  const inteira = (deZ, ateZ) => [deZ, ateZ];
  const ehDoMiolo = (x) => Math.abs(x) < LADO_DO_MIOLO;
  criarPedaco(11, ehDoMiolo, (deZ) => [deZ, FUNDO_DO_MIOLO]);
  const pedacos = [
    { ...criarPedaco(12, (x) => x < -LADO_DO_MIOLO, inteira), direcaoX: -1, direcaoZ: 0, limite: LADO_DO_MIOLO },
    { ...criarPedaco(13, (x) => x > LADO_DO_MIOLO, inteira), direcaoX: 1, direcaoZ: 0, limite: LADO_DO_MIOLO },
    { ...criarPedaco(14, ehDoMiolo, (deZ, ateZ) => [FUNDO_DO_MIOLO + VAO_ENTRE_TABUAS, ateZ]), direcaoX: 0, direcaoZ: 1, limite: FUNDO_DO_MIOLO },
  ];
  // Aviso: o próprio pedaço, por cima, em vermelho piscando
  for (const pedaco of pedacos) {
    pedaco.aviso = new THREE.Mesh(pedaco.geometria, criarMaterialDeMancha(0xff2418, 0));
    pedaco.aviso.position.y = 0.04;
    pedaco.aviso.visible = false;
    pedaco.pedaco.add(pedaco.aviso);
    pedaco.corte = { direcaoX: pedaco.direcaoX, direcaoZ: pedaco.direcaoZ, limite: Infinity }; // Infinity: inteiro
    pedaco.estado = 'inteiro'; // 'inteiro' | 'avisando' | 'caindo' | 'quebrado'
    pedaco.tempo = 0;
  }
  // Amurada (ângulo: 0 = sul) e leme: caem junto com o pedaço deles
  pedacos[0].pedaco.add(criarAmurada([-1.0, -1.22, -1.44, -1.9, -2.12], madeira, opcoes));
  pedacos[1].pedaco.add(criarAmurada([0.98, 1.2, 1.7, 1.92, 2.14], madeira, opcoes));
  pedacos[2].pedaco.add(criarAmurada([-0.45, -0.28, 0.3, 0.46], madeira, opcoes));
  const leme = criarLeme(madeira, opcoes);
  leme.position.set(-2.6, 0, 8.3);
  leme.rotation.y = 0.35;
  pedacos[2].pedaco.add(leme);

  LUGARES_DOS_NAVIOS.forEach(([longe, angulo], i) => {
    const navio = criarNavioAfundado(i, paleta, opcoes);
    navio.position.set(Math.sin(angulo) * longe, -0.6, -Math.cos(angulo) * longe);
    grupo.add(navio);
  });

  // Sólidos: só no miolo (o resto do convés cai)
  const solidosLocais = [];
  const malhasQueEscondem = [];
  const adicionarSolido = (x, z, giro, dados, montar) => {
    const modelo = new THREE.Group();
    montar(modelo);
    modelo.position.set(x, 0, z);
    modelo.rotation.y = giro;
    grupo.add(modelo);
    solidosLocais.push({ x, z, ehCoqueiro: false, modelo, coresDosPedacos: [paleta.madeira], ...dados });
    return modelo;
  };
  const toco = adicionarSolido(-2.9, -2.2, 0.4, { raio: 0.55, altura: 2.4, raioDoTopo: 0.3 }, (modelo) => {
    adicionarPecaComContorno(modelo, 'navio-toco', criarToco, madeira, opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(modelo, 'navio-cintaDoToco', criarCintaDoToco, obterMaterial(paleta.ferro, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  });
  malhasQueEscondem.push(toco.children[0]);
  const montarBarril = (modelo) => {
    adicionarPecaComContorno(modelo, 'navio-barril', criarBarril, obterMaterial(paleta.madeira, opcoes), opcoes, CONTORNO_DO_CORPO);
    for (const altura of [0.26, 0.74]) adicionarPecaComContorno(modelo, 'navio-arco-' + altura, criarArcoDoBarril(altura), obterMaterial(paleta.ferro, opcoes), opcoes, CONTORNO_DOS_DETALHES);
  };
  for (const [x, z, giro] of [[3.5, -0.6, 0.3], [3.0, 0.4, 1.4]]) adicionarSolido(x, z, giro, { raio: 0.5, altura: 1, raioDoTopo: 0.35 }, montarBarril);
  adicionarSolido(-3.1, 3.0, 0.5, { raio: 0.68, altura: 0.92, raioDoTopo: 0.5 }, (modelo) => {
    adicionarPecaComContorno(modelo, 'navio-caixote', criarCaixote, obterMaterial(paleta.madeira, opcoes), opcoes, CONTORNO_DO_CORPO);
    adicionarPecaComContorno(modelo, 'navio-ripa', criarRipaDoCaixote, madeira, opcoes, CONTORNO_DOS_DETALHES);
  });

  // ---------- Pedaços que quebram ----------
  const cortes = pedacos.map((pedaco) => pedaco.corte);
  const conves = {
    cortes,
    quantidade: pedacos.length,
    // (deX, deZ): do meio do navio. Está em cima do pedaço "indice"?
    estaNoPedaco: (indice, deX, deZ) => deX * cortes[indice].direcaoX + deZ * cortes[indice].direcaoZ > pedacos[indice].limite,
    // Ainda tem chão ali? (os pedaços que já caíram)
    temChao: (deX, deZ) => cortes.every((corte) => deX * corte.direcaoX + deZ * corte.direcaoZ < corte.limite),
    estaInteiro: (indice) => pedacos[indice].estado === 'inteiro',
    avisar(indice) {
      Object.assign(pedacos[indice], { estado: 'avisando', tempo: 0 });
    },
    quebrar(indice) {
      Object.assign(pedacos[indice], { estado: 'caindo', tempo: 0 });
      pedacos[indice].aviso.visible = false;
    },
    // Parou no meio do aviso (o Kraken caiu): o pedaço fica
    cancelarAvisos() {
      for (const pedaco of pedacos) {
        if (pedaco.estado !== 'avisando') continue;
        pedaco.estado = 'inteiro';
        pedaco.aviso.visible = false;
      }
    },
    restaurar() {
      for (const pedaco of pedacos) {
        pedaco.estado = 'inteiro';
        pedaco.corte.limite = Infinity;
        pedaco.aviso.visible = false;
        pedaco.pedaco.visible = true;
        pedaco.pedaco.position.set(0, 0, 0);
        pedaco.pedaco.rotation.set(0, 0, 0);
      }
    },
    atualizar(segundos) {
      for (const pedaco of pedacos) {
        if (pedaco.estado === 'inteiro' || pedaco.estado === 'quebrado') continue;
        pedaco.tempo += segundos;
        if (pedaco.estado === 'avisando') {
          pedaco.aviso.visible = true;
          pedaco.aviso.material.opacity = 0.5 + 0.22 * Math.sin(pedaco.tempo * (9 + pedaco.tempo * 4));
          pedaco.pedaco.position.y = Math.sin(pedaco.tempo * 50) * 0.02; // treme
          continue;
        }
        const encolhido = Math.min(1, pedaco.tempo / TEMPO_ENCOLHENDO);
        pedaco.corte.limite = RAIO_DO_CONVES + (pedaco.limite - RAIO_DO_CONVES) * encolhido;
        // Vira para fora e afunda
        const queda = Math.min(1, pedaco.tempo / TEMPO_CAINDO);
        pedaco.pedaco.position.set(pedaco.direcaoX * queda * 1.5, -8 * queda * queda, pedaco.direcaoZ * queda * 1.5);
        pedaco.pedaco.rotation.set(pedaco.direcaoZ * queda * 0.25, 0, -pedaco.direcaoX * queda * 0.25);
        if (queda < 1) continue;
        pedaco.estado = 'quebrado';
        pedaco.pedaco.visible = false;
      }
    },
  };
  return { grupo, solidosLocais, malhasQueEscondem, buracosLocais: [], conves };
}
