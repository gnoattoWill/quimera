// Bolhas do sapo de bolhas (GDD 12, versão 0.20.65, decisão do dono). Cada sapo tem as dele,
// criadas uma vez (nada é criado durante o jogo). Uma bolha solta flutua devagar na altura do
// peito, virando aos poucos atrás do jogador. Encostou nele: estoura e machuca. Também estoura
// numa parede ou depois de TEMPO_DE_VIDA. Dá para fugir dela (é mais lenta que o jogador) ou
// pular por cima (a mesma regra de altura dos outros ataques).
// Versão 0.20.66 (decisão do dono): maiores, andando em zigue-zague, e um golpe do jogador estoura
// a bolha (cada uma é um alvo dos golpes: lista "alvos", com a mesma forma dos mobs).
// Versão 0.20.68 (decisão do dono): de volta ao 3D (era billboard na 0.20.66 e 0.20.67) e bem
// mais devagar. Versão 0.20.69: o jogador com o sapo na mão também solta bolhas (as "do jogador",
// rápidas, que vão atrás dos inimigos). Modelo segundo o MODELAGEM.md: bola facetada em anéis (nada de primitiva pronta),
// azul-clara, com um brilho-folha branco e contorno.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterAlturaDoChao } from './terreno.js';

const RAIO_DA_BOLHA = 0.4; // metros (0,26 até a versão 0.20.65)
const ALTURA_DA_BOLHA = 0.9; // metros acima do chão de onde saiu
const VELOCIDADE_DA_BOLHA = 1.0; // m/s (o jogador anda a ~5,5; era 2,3 até a versão 0.20.67)
const VIRADA_MAXIMA = 0.8; // radianos por segundo virando atrás do jogador
const LARGURA_DO_ZIGUE_ZAGUE = 0.7; // metros para cada lado do caminho
const TEMPO_DE_CADA_ZIGUE = 1.0; // segundos indo para um lado (mais lento junto com a bolha)
const TEMPO_DE_VIDA = 10; // segundos (mais lenta, precisa de mais tempo para chegar)
const TEMPO_PARA_SUBIR = 0.35; // segundos da boca até a altura de flutuar
const DURACAO_DO_ESTOURO = 0.15;
const ALCANCE_NO_JOGADOR = 0.3; // além do raio da bolha
const DEGRAU_QUE_ESTOURA = 0.6; // metros: o chão subindo mais que isso é uma parede
// Bolhas soltas pelo jogador com o sapo na mão (versão 0.20.69): rápidas, viram forte atrás do
// inimigo mais perto e não machucam o jogador
const VELOCIDADE_DA_BOLHA_DO_JOGADOR = 4.5; // m/s
const VIRADA_DA_BOLHA_DO_JOGADOR = 3.5; // radianos por segundo
const TEMPO_DE_VIDA_DA_BOLHA_DO_JOGADOR = 4; // segundos
const ALCANCE_DA_MIRA_DA_BOLHA_DO_JOGADOR = 12; // metros: inimigo mais longe que isso não puxa a bolha

const COR_DA_BOLHA = 0x9ad8ea;
const COR_DO_BRILHO = 0xffffff;
const LADOS_DA_BOLHA = 8; // facetas em volta

const criarBola = () => criarPecaPorAneis([
  { y: -RAIO_DA_BOLHA, pontos: anelRedondo(LADOS_DA_BOLHA, 0.06, 0.06) },
  { y: -RAIO_DA_BOLHA * 0.6, pontos: anelRedondo(LADOS_DA_BOLHA, RAIO_DA_BOLHA * 0.8, RAIO_DA_BOLHA * 0.8) },
  { y: 0, pontos: anelRedondo(LADOS_DA_BOLHA, RAIO_DA_BOLHA, RAIO_DA_BOLHA) },
  { y: RAIO_DA_BOLHA * 0.6, pontos: anelRedondo(LADOS_DA_BOLHA, RAIO_DA_BOLHA * 0.8, RAIO_DA_BOLHA * 0.8) },
  { y: RAIO_DA_BOLHA, pontos: anelRedondo(LADOS_DA_BOLHA, 0.06, 0.06) },
]);
// Reflexo branco no alto da bolha, de frente (folha); proporcional ao raio
const PONTOS_DO_BRILHO = [[-0.46, 0.65, 0.5], [-0.15, 0.85, 0.46], [-0.35, 0.42, 0.77]].map((ponto) => ponto.map((valor) => valor * RAIO_DA_BOLHA));

// Onda triangular entre -1 e 1 (o zigue-zague: vai reto para um lado e vira de uma vez)
function medirZigueZague(tempo) {
  const fase = (tempo / TEMPO_DE_CADA_ZIGUE) % 2;
  return fase < 1 ? fase * 2 - 1 : 3 - fase * 2;
}

export function criarBolhasDoSapo(quantidade, opcoes = {}) {
  const bolhas = [];
  for (let i = 0; i < quantidade; i++) {
    const malha = new THREE.Group();
    adicionarPecaComContorno(malha, 'bolha', criarBola, obterMaterial(COR_DA_BOLHA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarFolhaComContorno(malha, 'bolha-brilho', PONTOS_DO_BRILHO, obterMaterial(COR_DO_BRILHO, opcoes), opcoes, 1.0);
    malha.visible = false;
    const bolha = {
      malha, ativa: false, estourando: 0, tempo: 0, x: 0, z: 0, chao: 0, direcaoX: 0, direcaoZ: 1,
      caminhoX: 0, caminhoZ: 0, // o ponto do meio do zigue-zague (a bolha anda dos lados dele)
      ladoDoZigue: 1, // 1 ou -1: as bolhas do leque não ziguezagueiam todas juntas
      doJogador: false, // solta pelo jogador (versão 0.20.69): vai atrás dos inimigos
      danoDoJogador: 0,
    };
    // Alvo dos golpes (mesma forma dos mobs, para o combate): o golpe estoura a bolha. Sem
    // "modelo": a altura do golpe é a do chão embaixo dela (pega com o jogador no chão).
    bolha.alvo = {
      x: 0, z: 0, raio: RAIO_DA_BOLHA, podeSerAcertado: false, ehBolha: true,
      receberGolpe() { estourar(bolha); },
    };
    bolhas.push(bolha);
  }

  let ladoDaProxima = 1; // cada bolha solta começa o zigue-zague para um lado diferente

  function estourar(bolha) {
    if (!bolha.ativa || bolha.estourando > 0) return;
    bolha.estourando = DURACAO_DO_ESTOURO;
    bolha.alvo.podeSerAcertado = false;
  }

  // Bolha do jogador: reta e rápida, virando forte para o inimigo mais perto; estoura no primeiro
  // inimigo que encostar (tirando o dano dela), numa parede ou no fim do tempo
  function moverBolhaDoJogador(bolha, segundos, contexto) {
    const malha = bolha.malha;
    let alvoDaBolha = null;
    let menorDistancia = ALCANCE_DA_MIRA_DA_BOLHA_DO_JOGADOR;
    for (const inimigo of contexto.inimigos || []) {
      if (inimigo.podeSerAcertado === false) continue;
      const distancia = Math.hypot(inimigo.x - bolha.x, inimigo.z - bolha.z);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        alvoDaBolha = inimigo;
      }
    }
    if (alvoDaBolha) {
      const anguloAtual = Math.atan2(bolha.direcaoX, bolha.direcaoZ);
      const anguloDoAlvo = Math.atan2(alvoDaBolha.x - bolha.x, alvoDaBolha.z - bolha.z);
      const diferenca = Math.atan2(Math.sin(anguloDoAlvo - anguloAtual), Math.cos(anguloDoAlvo - anguloAtual));
      const virada = Math.max(-VIRADA_DA_BOLHA_DO_JOGADOR * segundos, Math.min(VIRADA_DA_BOLHA_DO_JOGADOR * segundos, diferenca));
      bolha.direcaoX = Math.sin(anguloAtual + virada);
      bolha.direcaoZ = Math.cos(anguloAtual + virada);
    }
    bolha.x += bolha.direcaoX * VELOCIDADE_DA_BOLHA_DO_JOGADOR * segundos;
    bolha.z += bolha.direcaoZ * VELOCIDADE_DA_BOLHA_DO_JOGADOR * segundos;
    const chaoAqui = obterAlturaDoChao(bolha.x, bolha.z, bolha.chao + 1);
    if (chaoAqui > bolha.chao + DEGRAU_QUE_ESTOURA || bolha.tempo >= TEMPO_DE_VIDA_DA_BOLHA_DO_JOGADOR) {
      estourar(bolha);
      return;
    }
    bolha.chao += (chaoAqui - bolha.chao) * (1 - Math.exp(-6 * segundos));
    const subida = Math.min(1, bolha.tempo / TEMPO_PARA_SUBIR);
    const altura = bolha.chao + 0.5 + Math.sin(bolha.tempo * 8) * 0.05;
    malha.position.set(bolha.x, altura, bolha.z);
    malha.scale.setScalar(0.4 + 0.6 * subida);
    for (const inimigo of contexto.inimigos || []) {
      if (inimigo.podeSerAcertado === false) continue;
      if (Math.hypot(inimigo.x - bolha.x, inimigo.z - bolha.z) > RAIO_DA_BOLHA + (inimigo.raio || 0)) continue;
      if (inimigo.modelo && Math.abs(inimigo.modelo.position.y - bolha.chao) > 1.5) continue;
      inimigo.receberGolpe(bolha.danoDoJogador, bolha.direcaoX, bolha.direcaoZ, 0);
      contexto.tremerCamera?.(0.06);
      estourar(bolha);
      return;
    }
  }

  function soltarBolha(x, y, z, direcaoX, direcaoZ, doJogador, dano) {
    const bolha = bolhas.find((candidata) => !candidata.ativa);
    if (!bolha) return;
    bolha.ativa = true;
    bolha.doJogador = doJogador;
    bolha.danoDoJogador = dano;
    bolha.estourando = 0;
    bolha.tempo = 0;
    bolha.x = x;
    bolha.z = z;
    bolha.caminhoX = x;
    bolha.caminhoZ = z;
    bolha.chao = y;
    bolha.direcaoX = direcaoX;
    bolha.direcaoZ = direcaoZ;
    bolha.ladoDoZigue = ladoDaProxima;
    ladoDaProxima = -ladoDaProxima;
    bolha.malha.visible = true;
    bolha.malha.scale.setScalar(0.4);
    bolha.malha.position.set(x, y + 0.35, z);
    bolha.alvo.x = x;
    bolha.alvo.z = z;
    bolha.alvo.podeSerAcertado = !doJogador; // a do jogador não é alvo dos golpes
  }

  return {
    quantidade,
    malhas: bolhas.map((bolha) => bolha.malha),
    alvos: bolhas.map((bolha) => bolha.alvo),

    // Solta uma bolha livre da boca (x, y, z: y é o chão embaixo do sapo), indo na direção dada
    soltar(x, y, z, direcaoX, direcaoZ) {
      soltarBolha(x, y, z, direcaoX, direcaoZ, false, 0);
    },
    // O jogador, com o sapo na mão, solta uma bolha (versão 0.20.69): y é a altura do sapo
    soltarDoJogador(x, y, z, direcaoX, direcaoZ, dano) {
      soltarBolha(x, y, z, direcaoX, direcaoZ, true, dano);
    },

    // contexto (o mesmo dos mobs): posicaoDoJogador e ferirJogador. dano: o de cada bolha.
    atualizar(segundos, contexto, dano) {
      const jogador = contexto.posicaoDoJogador;
      for (const bolha of bolhas) {
        if (!bolha.ativa) continue;
        const malha = bolha.malha;
        // Estourando: incha rápido e some
        if (bolha.estourando > 0) {
          bolha.estourando -= segundos;
          malha.scale.setScalar((1 + 0.8 * (1 - Math.max(0, bolha.estourando) / DURACAO_DO_ESTOURO)));
          if (bolha.estourando <= 0) {
            bolha.ativa = false;
            malha.visible = false;
          }
          continue;
        }
        bolha.tempo += segundos;
        if (bolha.doJogador) {
          moverBolhaDoJogador(bolha, segundos, contexto);
          continue;
        }
        // O meio do caminho vira aos poucos para o jogador
        const anguloAtual = Math.atan2(bolha.direcaoX, bolha.direcaoZ);
        const anguloDoJogador = Math.atan2(jogador.x - bolha.caminhoX, jogador.z - bolha.caminhoZ);
        const diferenca = Math.atan2(Math.sin(anguloDoJogador - anguloAtual), Math.cos(anguloDoJogador - anguloAtual));
        const virada = Math.max(-VIRADA_MAXIMA * segundos, Math.min(VIRADA_MAXIMA * segundos, diferenca));
        bolha.direcaoX = Math.sin(anguloAtual + virada);
        bolha.direcaoZ = Math.cos(anguloAtual + virada);
        bolha.caminhoX += bolha.direcaoX * VELOCIDADE_DA_BOLHA * segundos;
        bolha.caminhoZ += bolha.direcaoZ * VELOCIDADE_DA_BOLHA * segundos;
        // Zigue-zague: para os lados do caminho (de lado = perpendicular à direção). Começa no
        // meio e vai abrindo enquanto sobe, para sair da boca do sapo.
        const subida = Math.min(1, bolha.tempo / TEMPO_PARA_SUBIR);
        const lado = medirZigueZague(bolha.tempo + TEMPO_DE_CADA_ZIGUE / 2) * LARGURA_DO_ZIGUE_ZAGUE * subida * bolha.ladoDoZigue;
        bolha.x = bolha.caminhoX + bolha.direcaoZ * lado;
        bolha.z = bolha.caminhoZ - bolha.direcaoX * lado;
        bolha.alvo.x = bolha.x;
        bolha.alvo.z = bolha.z;
        // Parede na frente (o chão sobe de repente mais que DEGRAU_QUE_ESTOURA): estoura. Num
        // chão que sobe e desce devagar ela acompanha a altura dele (versão 0.20.67: antes uma
        // ondinha de poucos centímetros no chão já estourava a bolha logo depois de sair).
        const chaoAqui = obterAlturaDoChao(bolha.x, bolha.z, bolha.chao + ALTURA_DA_BOLHA + 1);
        if (chaoAqui > bolha.chao + DEGRAU_QUE_ESTOURA || bolha.tempo >= TEMPO_DE_VIDA) {
          estourar(bolha);
          continue;
        }
        bolha.chao += (chaoAqui - bolha.chao) * (1 - Math.exp(-6 * segundos));
        // Sobe da boca até a altura de flutuar e balança um pouco (a curvatura do mundo vem do
        // material, como nos outros modelos)
        const altura = bolha.chao + 0.35 + (ALTURA_DA_BOLHA - 0.35) * subida + Math.sin(bolha.tempo * 5) * 0.06;
        malha.position.set(bolha.x, altura, bolha.z);
        malha.scale.setScalar((0.4 + 0.6 * subida));
        // Encostou no jogador: estoura e machuca (pulando alto por cima, não pega)
        if (Math.hypot(jogador.x - bolha.x, jogador.z - bolha.z) < RAIO_DA_BOLHA + ALCANCE_NO_JOGADOR
          && jogador.y < altura + RAIO_DA_BOLHA && jogador.y > altura - 1.8) {
          contexto.ferirJogador(dano, bolha.x, bolha.z, 0.06, bolha.chao);
          estourar(bolha);
        }
      }
    },

    // Some com todas na hora (o sapo morreu, foi guardado ou o mapa recomeçou)
    estourarTodas() {
      for (const bolha of bolhas) {
        bolha.ativa = false;
        bolha.malha.visible = false;
        bolha.alvo.podeSerAcertado = false;
      }
    },
  };
}
