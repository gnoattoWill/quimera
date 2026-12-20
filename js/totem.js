// Totem de 3 cabeças (versão 1.0.16, pedido do dono: "faça um totem com 3 cabeças espalhadas pelo
// mapa que se juntam e tombam em cima do personagem; quando tombam, eles se espalham e se
// organizam de novo com uma aura mágica roxa, um em cima do outro").
// Decisões do dono: é um OBSTÁCULO (não morre: os golpes passam por ele) e aparece só a partir da
// ilha 2, um por ilha, atacando junto com as ondas (não conta para a onda).
//
// Máquina de estados (um estado por função):
//   escondido ──aparecer──▶ caindo do céu ──▶ descansando ──▶ juntando (aura roxa: as cabeças
//   flutuam e se empilham perto do jogador) ──▶ balançando (o aviso: mira no jogador) ──▶
//   tombando (cai como uma árvore; a cabeça que encostar no jogador acerta 1 estrela) ──▶
//   rolando (versão 1.0.18: a pilha deitada rola inteira, como um tronco, para o lado do jogador;
//   também acerta 1 estrela, uma vez por tombo) ──▶ deitado ──▶
//   espalhando (cada cabeça pula para um canto da ilha) ──▶ descansando ──▶ juntando...
// Sem poder atacar (ilha 1, entre as ilhas, desmaiado), fica descansando.
//
// Modelo segundo o MODELAGEM.md: cada cabeça é um bloco de madeira entalhada (anéis facetados de
// 8 lados), olhos e boca em folhas, cara de mau, contorno grosso e toon de 2 tons. As 3 cabeças são
// grupos soltos na cena (nada muda de pai): na pilha, a posição de cada uma vem da conta do tombo.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { adicionarCaraDeMau } from './caraDeMau.js';
import { medirQuedaDaCurvatura } from './curvatura.js';
import { obterAlturaDoChao, obterSolidos } from './terreno.js';

// ===== Valores para ajustar testando [PROPOSTA] =====
// Versão 1.0.17 (pedido do dono: "faça o totem maior"): 1,5 vez maior (a pilha de 3 tem ~3,4 m;
// era 2,25 m). As medidas no mundo crescem junto; o modelo é feito no tamanho de antes.
const ESCALA_DO_TOTEM = 1.5;
const ALTURA_DA_CABECA_NO_MODELO = 0.75;
const ALTURA_DA_CABECA = ALTURA_DA_CABECA_NO_MODELO * ESCALA_DO_TOTEM; // metros no mundo
const RAIO_DA_CABECA = 0.42 * ESCALA_DO_TOTEM; // metros: para empurrar o jogador e para acertar
const TEMPO_DESCANSANDO = 3; // segundos espalhadas antes de se juntar de novo
const TEMPO_DO_VOO_MAGICO = 0.75; // segundos de cada cabeça voando para a pilha
const ATRASO_ENTRE_AS_CABECAS = 0.4; // segundos entre uma cabeça e a próxima subindo na pilha
const ALTURA_DO_VOO_MAGICO = 1.6; // metros a mais no alto do arco
const DISTANCIA_DA_PILHA_ATE_O_JOGADOR = 3.2; // metros (2,2 até a versão 1.0.16, com o totem menor): a pilha nasce aqui do jogador (alcança ao tombar)
const TEMPO_BALANCANDO = 1.1; // segundos de aviso (dá para sair do caminho)
const TEMPO_TOMBANDO = 0.45; // segundos do tombo
// Rolando (versão 1.0.18, pedido do dono: "quando o totem cai ele rola na direção do personagem";
// decisão: a pilha rola inteira). Rola voltas inteiras (assim a cara termina igual), 1 ou 2.
const RAIO_DO_ROLO = 0.38 * ESCALA_DO_TOTEM; // metros: o raio do bloco (deitado, fica em cima do chão)
const DISTANCIA_POR_VOLTA = Math.PI * 2 * RAIO_DO_ROLO; // ~3,6 m
const TEMPO_POR_VOLTA = 0.75; // segundos
const MAXIMO_DE_VOLTAS = 2;
const DISTANCIA_A_MAIS_DO_ROLO = 1.5; // metros além do jogador
const RAIO_ONDE_PODE_ROLAR = 8.5; // metros do meio da ilha (a ilha tem 10): não rola para a água
const TEMPO_DEITADO = 0.5; // segundos caídas no chão antes de pular para longe
const TEMPO_ESPALHANDO = 0.8; // segundos de cada pulo para longe
// Versão 1.0.21 (pedido do dono: "a partir da terceira ilha quando o totem cai ele fica girando e
// ricocheteia"): o pulo para longe ficou baixo e sem cambalhota (só desvira), e nada mais passa
// por dentro de pedras e coqueiros (veja estaLongeDosSolidos)
const ALTURA_DO_PULO_PARA_LONGE = 0.7; // metros (1,4 até a versão 1.0.20)
const FOLGA_DOS_SOLIDOS = 0.3; // metros a mais entre uma cabeça e uma pedra ou coqueiro
const PASSO_DA_CONFERIDA_DO_ROLO = 0.3; // metros entre os pontos conferidos no caminho do rolo
const RAIO_ONDE_SE_ESPALHAM = 7; // metros do meio da ilha (a ilha tem 10)
const DISTANCIA_MINIMA_ENTRE_ELAS = 3; // metros entre as cabeças espalhadas
const ALTURA_DA_QUEDA_DO_CEU = 7; // metros: aparecem caindo do céu
const TEMPO_CAINDO_DO_CEU = 0.7; // segundos
const DANO_DO_TOMBO = 1; // estrelinha (o dano das estrelas é sempre 1 golpe)
const FORCA_DO_LANCAMENTO = 1; // joga o jogador longe como os golpes dos mobs
const TAMANHO_DA_AURA = 1.6 * ESCALA_DO_TOTEM; // metros
// =========================================

// Cores das cabeças (madeira pintada, no tom tropical): de baixo para cima
const CORES_DAS_CABECAS = [0xc8442e, 0x2f9a8f, 0xe0a93a];
const COR_DO_OLHO = 0xfff4d8;
const COR_DA_PUPILA = 0x14101a;
const COR_DA_BOCA = 0x3a1a12;
const COR_DOS_DENTES = 0xfff4d8;
const COR_DAS_PENAS = 0x7a3fb0; // o cocar roxo da cabeça de cima (a cor da magia)

// Bloco da cabeça: 8 lados, um pouco mais largo no meio, com uma "testa" saliente
const criarBlocoDaCabeca = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(8, 0.34, 0.3, true, false) },
  { y: 0.08, pontos: anelRedondo(8, 0.38, 0.33, true, false) },
  { y: 0.5, pontos: anelRedondo(8, 0.38, 0.33, true, false) },
  { y: 0.58, pontos: anelRedondo(8, 0.41, 0.36, true, false) }, // a testa
  { y: 0.68, pontos: anelRedondo(8, 0.36, 0.31, true, false) },
  { y: ALTURA_DA_CABECA_NO_MODELO, pontos: anelRedondo(8, 0.3, 0.26, true, false) },
]);

// Olho redondo na frente (+z), colado na cara
const criarPontosDoOlho = (raio, lado, frente) => anelRedondo(6, raio, raio, false, false).map(([x, y]) => [lado * 0.15 + x, 0.43 + y, frente]);
// Boca larga com dentes (folhas na frente)
const PONTOS_DA_BOCA = [[-0.22, 0.24, 0.345], [0.22, 0.24, 0.345], [0.17, 0.12, 0.34], [-0.17, 0.12, 0.34]];
const criarPontosDoDente = (centroX) => [[centroX - 0.035, 0.235, 0.352], [centroX + 0.035, 0.235, 0.352], [centroX, 0.17, 0.352]];
// Cocar: três penas em leque em cima da cabeça de cima
const PONTOS_DAS_PENAS = [
  [[-0.06, 0.72, 0], [0.06, 0.72, 0], [-0.32, 1.15, -0.02]],
  [[-0.06, 0.72, 0], [0.06, 0.72, 0], [0, 1.25, -0.02]],
  [[-0.06, 0.72, 0], [0.06, 0.72, 0], [0.32, 1.15, -0.02]],
];

// Uma cabeça (olha para +z; a origem é o meio da base)
function criarCabeca(indice, opcoes) {
  const grupo = new THREE.Group();
  grupo.rotation.order = 'YXZ'; // vira para o alvo e depois tomba para a frente
  const nome = 'totem-' + indice;
  adicionarPecaComContorno(grupo, 'totem-bloco', criarBlocoDaCabeca, obterMaterial(CORES_DAS_CABECAS[indice], opcoes), opcoes, CONTORNO_DO_CORPO);
  for (const lado of [-1, 1]) {
    adicionarFolhaComContorno(grupo, 'totem-olho-' + lado, criarPontosDoOlho(0.085, lado, 0.35), obterMaterial(COR_DO_OLHO, opcoes), opcoes, 1.25);
    adicionarFolhaComContorno(grupo, 'totem-pupila-' + lado, criarPontosDoOlho(0.035, lado, 0.356), obterMaterial(COR_DA_PUPILA, opcoes), opcoes, 1.0);
  }
  adicionarCaraDeMau(grupo, opcoes, { nome: 'totem', papel: 'frente', raio: 0.085, folga: 0.012, centro: (lado) => [lado * 0.15, 0.43, 0.356] });
  adicionarFolhaComContorno(grupo, 'totem-boca', PONTOS_DA_BOCA, obterMaterial(COR_DA_BOCA, opcoes), opcoes, 1.12);
  for (const centroX of [-0.1, 0, 0.1]) {
    adicionarFolhaComContorno(grupo, 'totem-dente-' + centroX, criarPontosDoDente(centroX), obterMaterial(COR_DOS_DENTES, opcoes), opcoes, 1.0);
  }
  if (indice === 2) {
    for (let i = 0; i < PONTOS_DAS_PENAS.length; i++) {
      adicionarFolhaComContorno(grupo, 'totem-pena-' + i, PONTOS_DAS_PENAS[i], obterMaterial(COR_DAS_PENAS, opcoes), opcoes, 1.2, [0, 0, -0.006]);
    }
  }
  grupo.name = nome;
  grupo.scale.setScalar(ESCALA_DO_TOTEM);
  return grupo;
}

// Aura roxa: brilho redondo que some na borda (somado à cor de trás, como luz)
function criarTexturaDaAura() {
  const tamanho = 64;
  const canvas = document.createElement('canvas');
  canvas.width = tamanho;
  canvas.height = tamanho;
  const contexto = canvas.getContext('2d');
  const meio = tamanho / 2;
  const degrade = contexto.createRadialGradient(meio, meio, 0, meio, meio, meio);
  degrade.addColorStop(0, 'rgba(230, 170, 255, 1)');
  degrade.addColorStop(0.35, 'rgba(170, 70, 240, 0.85)');
  degrade.addColorStop(0.7, 'rgba(110, 30, 200, 0.35)');
  degrade.addColorStop(1, 'rgba(80, 0, 160, 0)');
  contexto.fillStyle = degrade;
  contexto.fillRect(0, 0, tamanho, tamanho);
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

// Suaviza o começo e o fim de um movimento de 0 a 1
const suavizar = (fracao) => fracao * fracao * (3 - 2 * fracao);

// Reaproveitados a cada quadro (nada de objetos novos no loop)
const EIXO_DA_PILHA = new THREE.Vector3(0, 1, 0); // o "em pé" da cabeça: deitada, é o eixo do rolo
const GIRO_DO_ROLO = new THREE.Quaternion();

// cena: onde as cabeças ficam. opcoes: as dos mapas (curvatura do mundo).
// efeitos: { tremerCamera(forca), mostrarImpactoNoChao(x, y, z), soltarFumaca(x, y, z),
//            tocarBaque(), tocarMagia() } (a tela de missão liga nos dela)
export function criarTotem(cena, opcoes, efeitos) {
  const texturaDaAura = criarTexturaDaAura();
  const cabecas = [];
  for (let i = 0; i < 3; i++) {
    const modelo = criarCabeca(i, opcoes);
    modelo.visible = false;
    cena.add(modelo);
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texturaDaAura, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    aura.visible = false;
    aura.renderOrder = 3;
    cena.add(aura);
    // de: de onde saiu no movimento atual; para: onde chega; x/y/z: onde está (y = base)
    cabecas.push({ modelo, aura, x: 0, y: 0, z: 0, deX: 0, deY: 0, deZ: 0, paraX: 0, paraZ: 0, giroInicial: 0, brilho: 0 });
  }
  const totem = {
    estado: estadoEscondido,
    tempoNoEstado: 0,
    centroDaIlha: { x: 0, z: 0 },
    // A pilha: onde fica a base, para onde tomba e o quanto já tombou
    pilhaX: 0,
    pilhaZ: 0,
    pilhaY: 0,
    anguloDaPilha: 0, // para onde a cara da pilha olha (e tomba)
    tombo: 0, // radianos: 0 em pé, PI/2 deitada
    giroDoRolo: 0, // radianos em volta do próprio eixo (rolando deitada)
    ladoDoRolo: 0, // 1 ou -1: para que lado (da cara da pilha) rola
    distanciaDoRolo: 0, // metros que vai rolar
    rolouAte: 0, // metros já rolados
    jaAcertou: false,
    podeAtacar: false,
    posicaoDoJogador: null,
    contexto: null, // { ferirJogador(...) } da tela de missão
  };

  function mudarDeEstado(estado) {
    totem.estado = estado;
    totem.tempoNoEstado = 0;
  }

  // ---------- Contas de posição ----------

  // A aura acompanha o meio da cabeça (sprites não curvam com o mundo: desconta a queda)
  function posicionarAura(cabeca) {
    const meioY = cabeca.modelo.position.y + Math.cos(cabeca.modelo.rotation.x) * ALTURA_DA_CABECA * 0.5;
    cabeca.aura.position.set(cabeca.modelo.position.x, meioY - medirQuedaDaCurvatura(cabeca.x, cabeca.z), cabeca.modelo.position.z);
    cabeca.aura.visible = cabeca.brilho > 0.01 && cabeca.modelo.visible;
    const pulso = 1 + Math.sin(performance.now() * 0.012 + cabeca.giroInicial) * 0.12;
    cabeca.aura.scale.setScalar(TAMANHO_DA_AURA * pulso * (0.6 + 0.4 * cabeca.brilho));
    cabeca.aura.material.opacity = cabeca.brilho;
  }

  // Cabeça solta no mundo, em pé, olhando para "angulo"
  function colocarCabeca(cabeca, x, y, z, angulo) {
    cabeca.x = x;
    cabeca.y = y;
    cabeca.z = z;
    cabeca.modelo.position.set(x, y, z);
    cabeca.modelo.rotation.set(0, angulo, 0);
  }

  // Cabeça na pilha (índice 0 embaixo), com a pilha tombada "tombo" radianos para a frente
  function colocarNaPilha(cabeca, indice) {
    const alturaDaBase = indice * ALTURA_DA_CABECA;
    const frenteX = Math.sin(totem.anguloDaPilha);
    const frenteZ = Math.cos(totem.anguloDaPilha);
    const deitada = Math.sin(totem.tombo) * alturaDaBase;
    cabeca.x = totem.pilhaX + frenteX * deitada;
    cabeca.z = totem.pilhaZ + frenteZ * deitada;
    // Tombando, sobe o raio do bloco: deitada, fica EM CIMA do chão (e rola sobre ele)
    const levantada = Math.sin(Math.min(Math.PI / 2, Math.max(0, totem.tombo))) * RAIO_DO_ROLO;
    cabeca.y = totem.pilhaY + Math.cos(totem.tombo) * alturaDaBase + levantada;
    cabeca.modelo.position.set(cabeca.x, cabeca.y, cabeca.z);
    cabeca.modelo.rotation.set(totem.tombo, totem.anguloDaPilha, 0);
    if (totem.giroDoRolo !== 0) cabeca.modelo.quaternion.multiply(GIRO_DO_ROLO.setFromAxisAngle(EIXO_DA_PILHA, totem.giroDoRolo));
  }

  // Uma cabeça de raio "raio" em (x, z) fica fora das pedras e dos coqueiros?
  function estaLongeDosSolidos(x, z, raio = RAIO_DA_CABECA) {
    for (const solido of obterSolidos()) {
      if (Math.hypot(x - solido.x, z - solido.z) < solido.raio + raio + FOLGA_DOS_SOLIDOS) return false;
    }
    return true;
  }

  // Sorteia 3 lugares na ilha, longe uns dos outros e das pedras e coqueiros
  function sortearLugaresEspalhados() {
    for (let i = 0; i < cabecas.length; i++) {
      const cabeca = cabecas[i];
      for (let tentativa = 0; tentativa < 24; tentativa++) {
        const angulo = Math.random() * Math.PI * 2;
        const distancia = 2 + Math.random() * (RAIO_ONDE_SE_ESPALHAM - 2);
        cabeca.paraX = totem.centroDaIlha.x + Math.sin(angulo) * distancia;
        cabeca.paraZ = totem.centroDaIlha.z + Math.cos(angulo) * distancia;
        let estaLonge = true;
        for (let j = 0; j < i; j++) {
          if (Math.hypot(cabecas[j].paraX - cabeca.paraX, cabecas[j].paraZ - cabeca.paraZ) < DISTANCIA_MINIMA_ENTRE_ELAS) estaLonge = false;
        }
        if (!estaLongeDosSolidos(cabeca.paraX, cabeca.paraZ)) estaLonge = false;
        if (estaLonge) break;
      }
    }
  }

  // Guarda de onde cada cabeça sai no movimento que começa agora
  function guardarPontoDeSaida() {
    for (const cabeca of cabecas) {
      cabeca.deX = cabeca.x;
      cabeca.deY = cabeca.y;
      cabeca.deZ = cabeca.z;
      cabeca.giroInicial = cabeca.modelo.rotation.y;
    }
  }

  // Empurra o jogador para fora das cabeças paradas (é um obstáculo: não dá para atravessar)
  function empurrarJogador() {
    const posicao = totem.posicaoDoJogador;
    if (!posicao) return;
    for (const cabeca of cabecas) {
      if (!cabeca.modelo.visible || cabeca.y > posicao.y + 1 || cabeca.y + ALTURA_DA_CABECA < posicao.y) continue;
      const distanciaX = posicao.x - cabeca.x;
      const distanciaZ = posicao.z - cabeca.z;
      const distancia = Math.hypot(distanciaX, distanciaZ);
      const minimo = RAIO_DA_CABECA + 0.3;
      if (distancia < minimo && distancia > 0.0001) {
        posicao.x = cabeca.x + (distanciaX / distancia) * minimo;
        posicao.z = cabeca.z + (distanciaZ / distancia) * minimo;
      }
    }
  }

  // ---------- Estados ----------

  function estadoEscondido() {}

  // Caem do céu nos lugares sorteados, com fumaça ao bater no chão
  function estadoCaindoDoCeu(segundos) {
    const proporcao = Math.min(1, totem.tempoNoEstado / TEMPO_CAINDO_DO_CEU);
    for (const cabeca of cabecas) {
      const chao = obterAlturaDoChao(cabeca.paraX, cabeca.paraZ);
      const altura = chao + ALTURA_DA_QUEDA_DO_CEU * (1 - proporcao * proporcao);
      colocarCabeca(cabeca, cabeca.paraX, altura, cabeca.paraZ, cabeca.modelo.rotation.y + segundos * 6 * (1 - proporcao));
    }
    if (proporcao < 1) return;
    for (const cabeca of cabecas) {
      efeitos.soltarFumaca(cabeca.x, cabeca.y, cabeca.z);
      efeitos.mostrarImpactoNoChao(cabeca.x, cabeca.y, cabeca.z);
    }
    efeitos.tocarBaque();
    efeitos.tremerCamera(0.1);
    mudarDeEstado(estadoDescansando);
  }

  // Paradas, cada uma num canto, balançando de leve
  function estadoDescansando() {
    for (let i = 0; i < cabecas.length; i++) {
      const cabeca = cabecas[i];
      cabeca.brilho = Math.max(0, cabeca.brilho - 0.05);
      cabeca.modelo.rotation.z = Math.sin(performance.now() * 0.004 + i * 2) * 0.06;
      // Olham para o jogador
      if (totem.posicaoDoJogador) {
        const anguloDesejado = Math.atan2(totem.posicaoDoJogador.x - cabeca.x, totem.posicaoDoJogador.z - cabeca.z);
        const diferenca = Math.atan2(Math.sin(anguloDesejado - cabeca.modelo.rotation.y), Math.cos(anguloDesejado - cabeca.modelo.rotation.y));
        cabeca.modelo.rotation.y += diferenca * 0.08;
      }
    }
    if (totem.tempoNoEstado < TEMPO_DESCANSANDO || !totem.podeAtacar || !totem.posicaoDoJogador) return;
    // Hora de se juntar: a pilha nasce perto do jogador, num lado qualquer, dentro da ilha e fora
    // das pedras e coqueiros (na falta, o primeiro lado dentro da ilha)
    const posicao = totem.posicaoDoJogador;
    const anguloSorteado = Math.random() * Math.PI * 2;
    let angulo = anguloSorteado;
    let achouDentroDaIlha = false;
    for (let tentativa = 0; tentativa < 16; tentativa++) {
      const anguloDaVez = anguloSorteado + tentativa * (Math.PI / 8);
      const x = posicao.x + Math.sin(anguloDaVez) * DISTANCIA_DA_PILHA_ATE_O_JOGADOR;
      const z = posicao.z + Math.cos(anguloDaVez) * DISTANCIA_DA_PILHA_ATE_O_JOGADOR;
      if (Math.hypot(x - totem.centroDaIlha.x, z - totem.centroDaIlha.z) >= RAIO_ONDE_SE_ESPALHAM + 0.5) continue;
      if (!achouDentroDaIlha) angulo = anguloDaVez;
      achouDentroDaIlha = true;
      if (estaLongeDosSolidos(x, z)) {
        angulo = anguloDaVez;
        break;
      }
    }
    totem.pilhaX = posicao.x + Math.sin(angulo) * DISTANCIA_DA_PILHA_ATE_O_JOGADOR;
    totem.pilhaZ = posicao.z + Math.cos(angulo) * DISTANCIA_DA_PILHA_ATE_O_JOGADOR;
    totem.pilhaY = obterAlturaDoChao(totem.pilhaX, totem.pilhaZ);
    totem.anguloDaPilha = Math.atan2(posicao.x - totem.pilhaX, posicao.z - totem.pilhaZ);
    totem.tombo = 0;
    totem.giroDoRolo = 0;
    guardarPontoDeSaida();
    efeitos.tocarMagia();
    mudarDeEstado(estadoJuntando);
  }

  // Aura roxa: uma de cada vez, as cabeças flutuam em arco (girando) e se empilham
  function estadoJuntando() {
    let todasChegaram = true;
    for (let i = 0; i < cabecas.length; i++) {
      const cabeca = cabecas[i];
      const proporcao = Math.min(1, Math.max(0, (totem.tempoNoEstado - i * ATRASO_ENTRE_AS_CABECAS) / TEMPO_DO_VOO_MAGICO));
      if (proporcao < 1) todasChegaram = false;
      cabeca.brilho = Math.min(1, totem.tempoNoEstado * 3);
      if (proporcao <= 0) continue;
      const andado = suavizar(proporcao);
      const paraY = totem.pilhaY + i * ALTURA_DA_CABECA;
      const x = cabeca.deX + (totem.pilhaX - cabeca.deX) * andado;
      const z = cabeca.deZ + (totem.pilhaZ - cabeca.deZ) * andado;
      const y = cabeca.deY + (paraY - cabeca.deY) * andado + Math.sin(proporcao * Math.PI) * ALTURA_DO_VOO_MAGICO;
      // Gira uma volta inteira no ar e chega já olhando para o jogador
      const giroQueFalta = Math.atan2(Math.sin(totem.anguloDaPilha - cabeca.giroInicial), Math.cos(totem.anguloDaPilha - cabeca.giroInicial));
      colocarCabeca(cabeca, x, y, z, cabeca.giroInicial + (giroQueFalta + Math.PI * 2) * andado);
    }
    if (todasChegaram) {
      efeitos.tocarBaque();
      mudarDeEstado(estadoBalancando);
      // A tela pode apresentar o totem (versão 1.0.19): manda a base da pilha
      efeitos.aoEmpilhar?.(totem.pilhaX, totem.pilhaY, totem.pilhaZ);
    }
  }

  // O aviso: a pilha (ainda brilhando) vira para o jogador e balança para trás e para a frente
  function estadoBalancando() {
    const proporcao = Math.min(1, totem.tempoNoEstado / TEMPO_BALANCANDO);
    // Mira no jogador até a metade do aviso; depois trava (dá para fugir)
    if (proporcao < 0.5 && totem.posicaoDoJogador) {
      const anguloDesejado = Math.atan2(totem.posicaoDoJogador.x - totem.pilhaX, totem.posicaoDoJogador.z - totem.pilhaZ);
      const diferenca = Math.atan2(Math.sin(anguloDesejado - totem.anguloDaPilha), Math.cos(anguloDesejado - totem.anguloDaPilha));
      totem.anguloDaPilha += diferenca * 0.15;
    }
    // Recua (inclina para trás) cada vez mais e treme
    totem.tombo = -0.18 * suavizar(proporcao) + Math.sin(totem.tempoNoEstado * 40) * 0.025 * proporcao;
    for (let i = 0; i < cabecas.length; i++) {
      cabecas[i].brilho = 0.6 + 0.4 * Math.abs(Math.sin(totem.tempoNoEstado * 10));
      colocarNaPilha(cabecas[i], i);
    }
    if (proporcao >= 1) {
      totem.jaAcertou = false;
      mudarDeEstado(estadoTombando);
    }
  }

  // Cai para a frente como uma árvore; a cabeça que encostar no jogador acerta
  function estadoTombando() {
    const proporcao = Math.min(1, totem.tempoNoEstado / TEMPO_TOMBANDO);
    totem.tombo = -0.18 + (Math.PI / 2 + 0.18) * proporcao * proporcao; // acelera caindo
    for (let i = 0; i < cabecas.length; i++) {
      const cabeca = cabecas[i];
      cabeca.brilho = Math.max(0, cabeca.brilho - 0.1);
      colocarNaPilha(cabeca, i);
      if (totem.jaAcertou || !totem.posicaoDoJogador || !totem.podeAtacar) continue;
      // Meio da cabeça contra o meio do corpo do jogador
      const meioY = cabeca.y + Math.cos(totem.tombo) * ALTURA_DA_CABECA * 0.5;
      const posicao = totem.posicaoDoJogador;
      const distancia = Math.hypot(posicao.x - cabeca.x, posicao.z - cabeca.z, (posicao.y + 0.5) - meioY);
      if (distancia < RAIO_DA_CABECA + 0.45) {
        totem.jaAcertou = true;
        totem.contexto?.ferirJogador(DANO_DO_TOMBO, totem.pilhaX, totem.pilhaZ, 0.2, posicao.y, false, FORCA_DO_LANCAMENTO);
      }
    }
    if (proporcao < 1) return;
    efeitos.tocarBaque();
    efeitos.tremerCamera(0.25);
    for (const cabeca of cabecas) efeitos.mostrarImpactoNoChao(cabeca.x, totem.pilhaY, cabeca.z);
    escolherORolo();
    mudarDeEstado(totem.distanciaDoRolo > 0 ? estadoRolando : estadoDeitado);
  }

  // Para que lado e quanto rolar: para o lado em que o jogador está, voltas inteiras até passar
  // dele, sem sair da ilha
  function escolherORolo() {
    totem.rolouAte = 0;
    totem.distanciaDoRolo = 0;
    const posicao = totem.posicaoDoJogador;
    if (!posicao || !totem.podeAtacar) return;
    // O lado da pilha deitada (de frente para a cara, à direita é +)
    const ladoX = Math.cos(totem.anguloDaPilha);
    const ladoZ = -Math.sin(totem.anguloDaPilha);
    const meioDaPilha = ALTURA_DA_CABECA * 1.5; // o meio das 3 cabeças deitadas
    const meioX = totem.pilhaX + Math.sin(totem.anguloDaPilha) * meioDaPilha;
    const meioZ = totem.pilhaZ + Math.cos(totem.anguloDaPilha) * meioDaPilha;
    const doLado = (posicao.x - meioX) * ladoX + (posicao.z - meioZ) * ladoZ;
    totem.ladoDoRolo = Math.abs(doLado) < 0.2 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(doLado);
    let voltas = Math.min(MAXIMO_DE_VOLTAS, Math.max(1, Math.ceil((Math.abs(doLado) + DISTANCIA_A_MAIS_DO_ROLO) / DISTANCIA_POR_VOLTA)));
    // Não rola para fora da ilha (o meio da pilha passaria da borda) nem por dentro de pedras e
    // coqueiros: tira voltas até o caminho ficar livre (versão 1.0.21)
    while (voltas > 0) {
      const fimX = meioX + ladoX * totem.ladoDoRolo * voltas * DISTANCIA_POR_VOLTA;
      const fimZ = meioZ + ladoZ * totem.ladoDoRolo * voltas * DISTANCIA_POR_VOLTA;
      const ficaNaIlha = Math.hypot(fimX - totem.centroDaIlha.x, fimZ - totem.centroDaIlha.z) < RAIO_ONDE_PODE_ROLAR;
      if (ficaNaIlha && oCaminhoDoRoloEstaLivre(ladoX * totem.ladoDoRolo, ladoZ * totem.ladoDoRolo, voltas * DISTANCIA_POR_VOLTA)) break;
      voltas--;
    }
    totem.distanciaDoRolo = voltas * DISTANCIA_POR_VOLTA;
  }

  // As 3 cabeças deitadas andando "distancia" metros na direção (direcaoX, direcaoZ) não entram
  // em nenhuma pedra ou coqueiro? Confere pontos a cada PASSO_DA_CONFERIDA_DO_ROLO.
  function oCaminhoDoRoloEstaLivre(direcaoX, direcaoZ, distancia) {
    const frenteX = Math.sin(totem.anguloDaPilha);
    const frenteZ = Math.cos(totem.anguloDaPilha);
    for (let andado = PASSO_DA_CONFERIDA_DO_ROLO; andado <= distancia + 0.001; andado += PASSO_DA_CONFERIDA_DO_ROLO) {
      for (let i = 0; i < cabecas.length; i++) {
        const meioDaCabeca = (i + 0.5) * ALTURA_DA_CABECA;
        const x = totem.pilhaX + frenteX * meioDaCabeca + direcaoX * andado;
        const z = totem.pilhaZ + frenteZ * meioDaCabeca + direcaoZ * andado;
        if (!estaLongeDosSolidos(x, z, RAIO_DO_ROLO)) return false;
      }
    }
    return true;
  }

  // Rola deitada, inteira, para o lado: anda e gira junto (sem escorregar no chão)
  function estadoRolando(segundos) {
    const duracao = (totem.distanciaDoRolo / DISTANCIA_POR_VOLTA) * TEMPO_POR_VOLTA;
    const proporcao = Math.min(1, totem.tempoNoEstado / duracao);
    const andado = 1 - (1 - proporcao) * (1 - proporcao); // perde força no fim
    const novaDistancia = totem.distanciaDoRolo * andado;
    const passo = novaDistancia - totem.rolouAte;
    totem.rolouAte = novaDistancia;
    totem.pilhaX += Math.cos(totem.anguloDaPilha) * totem.ladoDoRolo * passo;
    totem.pilhaZ += -Math.sin(totem.anguloDaPilha) * totem.ladoDoRolo * passo;
    totem.pilhaY = obterAlturaDoChao(totem.pilhaX, totem.pilhaZ);
    // Rolando para +lado, gira para trás em volta do eixo (conta de rolar sem escorregar)
    totem.giroDoRolo = proporcao < 1 ? -totem.ladoDoRolo * novaDistancia / RAIO_DO_ROLO : 0;
    const frenteX = Math.sin(totem.anguloDaPilha);
    const frenteZ = Math.cos(totem.anguloDaPilha);
    for (let i = 0; i < cabecas.length; i++) {
      const cabeca = cabecas[i];
      colocarNaPilha(cabeca, i);
      if (totem.jaAcertou || !totem.posicaoDoJogador || !totem.podeAtacar || passo <= 0) continue;
      // O meio da cabeça deitada contra o meio do corpo do jogador
      const meioX = cabeca.x + frenteX * ALTURA_DA_CABECA * 0.5;
      const meioZ = cabeca.z + frenteZ * ALTURA_DA_CABECA * 0.5;
      const posicao = totem.posicaoDoJogador;
      const distancia = Math.hypot(posicao.x - meioX, posicao.z - meioZ, (posicao.y + 0.5) - cabeca.y);
      if (distancia < RAIO_DA_CABECA + 0.45) {
        totem.jaAcertou = true;
        totem.contexto?.ferirJogador(DANO_DO_TOMBO, meioX, meioZ, 0.2, posicao.y, false, FORCA_DO_LANCAMENTO);
      }
    }
    if (segundos > 0 && Math.random() < segundos * 6) efeitos.soltarFumaca(cabecas[1].x, totem.pilhaY, cabecas[1].z);
    if (proporcao < 1) return;
    efeitos.tocarBaque();
    mudarDeEstado(estadoDeitado);
  }

  // Caídas um instante (a hora de correr para longe); depois cada uma pula para um canto
  function estadoDeitado() {
    if (totem.tempoNoEstado < TEMPO_DEITADO) return;
    sortearLugaresEspalhados();
    guardarPontoDeSaida();
    mudarDeEstado(estadoEspalhando);
  }

  function estadoEspalhando() {
    const proporcao = Math.min(1, totem.tempoNoEstado / TEMPO_ESPALHANDO);
    const andado = suavizar(proporcao);
    for (const cabeca of cabecas) {
      const chao = obterAlturaDoChao(cabeca.paraX, cabeca.paraZ);
      const x = cabeca.deX + (cabeca.paraX - cabeca.deX) * andado;
      const z = cabeca.deZ + (cabeca.paraZ - cabeca.deZ) * andado;
      const y = cabeca.deY + (chao - cabeca.deY) * andado + Math.sin(proporcao * Math.PI) * ALTURA_DO_PULO_PARA_LONGE;
      cabeca.x = x;
      cabeca.y = y;
      cabeca.z = z;
      cabeca.modelo.position.set(x, y, z);
      // Só desvira no ar (estava deitada): sem cambalhota, para não parecer que quica girando
      cabeca.modelo.rotation.x = (Math.PI / 2) * (1 - andado);
    }
    if (proporcao < 1) return;
    for (const cabeca of cabecas) {
      cabeca.modelo.rotation.x = 0;
      efeitos.mostrarImpactoNoChao(cabeca.x, cabeca.y, cabeca.z);
    }
    mudarDeEstado(estadoDescansando);
  }

  return {
    // As cabeças caem do céu na ilha de centro (x, z)
    aparecer(x, z) {
      totem.centroDaIlha.x = x;
      totem.centroDaIlha.z = z;
      sortearLugaresEspalhados();
      for (const cabeca of cabecas) {
        cabeca.modelo.visible = true;
        cabeca.brilho = 0;
        colocarCabeca(cabeca, cabeca.paraX, obterAlturaDoChao(cabeca.paraX, cabeca.paraZ) + ALTURA_DA_QUEDA_DO_CEU, cabeca.paraZ, Math.random() * Math.PI * 2);
      }
      mudarDeEstado(estadoCaindoDoCeu);
    },
    // Some numa fumaça (a ilha vai afundar) ou sem efeito (recomeço)
    esconder(comFumaca = false) {
      for (const cabeca of cabecas) {
        if (comFumaca && cabeca.modelo.visible) efeitos.soltarFumaca(cabeca.x, cabeca.y, cabeca.z);
        cabeca.modelo.visible = false;
        cabeca.aura.visible = false;
      }
      mudarDeEstado(estadoEscondido);
    },
    estaAparecendo: () => totem.estado !== estadoEscondido,
    lerEstado: () => totem.estado.name,
    modelos: cabecas.map((cabeca) => cabeca.modelo), // para os testes (?depurar)
    // A cada quadro. podeAtacar: false na ilha 1, entre as ilhas e desmaiado (fica descansando)
    atualizar(segundos, posicaoDoJogador, podeAtacar, contexto) {
      if (totem.estado === estadoEscondido) return;
      totem.posicaoDoJogador = posicaoDoJogador;
      totem.podeAtacar = podeAtacar;
      totem.contexto = contexto;
      totem.tempoNoEstado += segundos;
      totem.estado(segundos);
      for (const cabeca of cabecas) posicionarAura(cabeca);
      const estaParado = totem.estado === estadoDescansando || totem.estado === estadoBalancando || totem.estado === estadoDeitado;
      if (estaParado) empurrarJogador();
    },
  };
}
