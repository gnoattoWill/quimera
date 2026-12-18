// Bolhas do sapo de bolhas (GDD 12, versão 0.20.65, decisão do dono). Cada sapo tem as dele,
// criadas uma vez (nada é criado durante o jogo). Uma bolha solta flutua devagar na altura do
// peito, virando aos poucos atrás do jogador. Encostou nele: estoura e machuca. Também estoura
// numa parede ou depois de TEMPO_DE_VIDA. Dá para fugir dela (é mais lenta que o jogador) ou
// pular por cima (a mesma regra de altura dos outros ataques).
// Versão 0.20.66 (decisão do dono): billboard (sprite: imagem SVG sempre de frente para a câmera),
// maiores, andando em zigue-zague, e um golpe do jogador estoura a bolha (cada uma é um alvo dos
// golpes: lista "alvos", com a mesma forma dos mobs).
import * as THREE from 'three';
import { obterAlturaDoChao } from './terreno.js';
import { medirQuedaDaCurvatura } from './curvatura.js';
import { criarTexturaDoSvg } from './texturasDoRelevo.js';

const RAIO_DA_BOLHA = 0.4; // metros (0,26 até a versão 0.20.65)
const ALTURA_DA_BOLHA = 0.9; // metros acima do chão de onde saiu
const VELOCIDADE_DA_BOLHA = 2.3; // m/s (o jogador anda a ~5,5)
const VIRADA_MAXIMA = 1.1; // radianos por segundo virando atrás do jogador
const LARGURA_DO_ZIGUE_ZAGUE = 0.9; // metros para cada lado do caminho
const TEMPO_DE_CADA_ZIGUE = 0.55; // segundos indo para um lado
const TEMPO_DE_VIDA = 5; // segundos
const TEMPO_PARA_SUBIR = 0.35; // segundos da boca até a altura de flutuar
const DURACAO_DO_ESTOURO = 0.15;
const ALCANCE_NO_JOGADOR = 0.3; // além do raio da bolha
const DEGRAU_QUE_ESTOURA = 0.6; // metros: o chão subindo mais que isso é uma parede

// Desenho da bolha: círculo azul-claro com contorno preto, um miolo mais claro e o brilho branco
function montarSvgDaBolha() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="44" fill="#9ad8ea" fill-opacity="0.85" stroke="#000" stroke-width="5"/>
    <circle cx="54" cy="55" r="30" fill="#c8eef7" fill-opacity="0.7"/>
    <path d="M28 40 Q32 26 46 22" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
    <circle cx="28" cy="52" r="4" fill="#fff"/>
  </svg>`;
}

// Material único, criado na primeira bolha e dividido por todas
let materialDasBolhas = null;
function obterMaterialDasBolhas() {
  if (!materialDasBolhas) {
    materialDasBolhas = new THREE.SpriteMaterial({ map: criarTexturaDoSvg(montarSvgDaBolha(), false, 128), transparent: true, depthWrite: false });
  }
  return materialDasBolhas;
}

// Onda triangular entre -1 e 1 (o zigue-zague: vai reto para um lado e vira de uma vez)
function medirZigueZague(tempo) {
  const fase = (tempo / TEMPO_DE_CADA_ZIGUE) % 2;
  return fase < 1 ? fase * 2 - 1 : 3 - fase * 2;
}

export function criarBolhasDoSapo(quantidade) {
  const bolhas = [];
  for (let i = 0; i < quantidade; i++) {
    const malha = new THREE.Sprite(obterMaterialDasBolhas());
    malha.visible = false;
    malha.renderOrder = 2; // transparente: desenhada depois do cenário
    const bolha = {
      malha, ativa: false, estourando: 0, tempo: 0, x: 0, z: 0, chao: 0, direcaoX: 0, direcaoZ: 1,
      caminhoX: 0, caminhoZ: 0, // o ponto do meio do zigue-zague (a bolha anda dos lados dele)
      ladoDoZigue: 1, // 1 ou -1: as bolhas do leque não ziguezagueiam todas juntas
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

  return {
    quantidade,
    malhas: bolhas.map((bolha) => bolha.malha),
    alvos: bolhas.map((bolha) => bolha.alvo),

    // Solta uma bolha livre da boca (x, y, z: y é o chão embaixo do sapo), indo na direção dada
    soltar(x, y, z, direcaoX, direcaoZ) {
      const bolha = bolhas.find((candidata) => !candidata.ativa);
      if (!bolha) return;
      bolha.ativa = true;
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
      bolha.malha.scale.setScalar(RAIO_DA_BOLHA * 2 * 0.4);
      bolha.malha.position.set(x, y + 0.35, z);
      bolha.alvo.x = x;
      bolha.alvo.z = z;
      bolha.alvo.podeSerAcertado = true;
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
          malha.scale.setScalar(RAIO_DA_BOLHA * 2 * (1 + 0.8 * (1 - Math.max(0, bolha.estourando) / DURACAO_DO_ESTOURO)));
          if (bolha.estourando <= 0) {
            bolha.ativa = false;
            malha.visible = false;
          }
          continue;
        }
        bolha.tempo += segundos;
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
        // Sobe da boca até a altura de flutuar e balança um pouco. A imagem desce junto com a
        // curvatura do mundo (rolling log), como o chão longe do jogador.
        const altura = bolha.chao + 0.35 + (ALTURA_DA_BOLHA - 0.35) * subida + Math.sin(bolha.tempo * 5) * 0.06;
        malha.position.set(bolha.x, altura - medirQuedaDaCurvatura(bolha.x, bolha.z), bolha.z);
        malha.scale.setScalar(RAIO_DA_BOLHA * 2 * (0.4 + 0.6 * subida));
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
