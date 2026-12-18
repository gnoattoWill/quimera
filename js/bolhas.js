// Bolhas do sapo de bolhas (GDD 12, versão 0.20.65, decisão do dono). Cada sapo tem as dele,
// criadas uma vez (nada é criado durante o jogo). Uma bolha solta flutua devagar na altura do
// peito, virando aos poucos atrás do jogador. Encostou nele: estoura e machuca. Também estoura
// numa parede ou depois de TEMPO_DE_VIDA. Dá para fugir dela (é mais lenta que o jogador) ou
// pular por cima (a mesma regra de altura dos outros ataques).
// Modelo segundo o MODELAGEM.md: bola facetada em anéis (nada de primitiva pronta), azul-clara,
// com um brilho-folha branco e contorno.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, adicionarFolhaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { obterAlturaDoChao } from './terreno.js';

const RAIO_DA_BOLHA = 0.26;
const ALTURA_DA_BOLHA = 0.85; // metros acima do chão de onde saiu
const VELOCIDADE_DA_BOLHA = 2.3; // m/s (o jogador anda a ~5,5)
const VIRADA_MAXIMA = 1.1; // radianos por segundo virando atrás do jogador
const TEMPO_DE_VIDA = 5; // segundos
const TEMPO_PARA_SUBIR = 0.35; // segundos da boca até a altura de flutuar
const DURACAO_DO_ESTOURO = 0.15;
const ALCANCE_NO_JOGADOR = 0.4; // além do raio da bolha
const COR_DA_BOLHA = 0x9ad8ea;
const COR_DO_BRILHO = 0xffffff;

const criarBola = () => criarPecaPorAneis([
  { y: -RAIO_DA_BOLHA, pontos: anelRedondo(6, 0.05, 0.05) },
  { y: -RAIO_DA_BOLHA * 0.55, pontos: anelRedondo(6, RAIO_DA_BOLHA * 0.83, RAIO_DA_BOLHA * 0.83) },
  { y: 0, pontos: anelRedondo(6, RAIO_DA_BOLHA, RAIO_DA_BOLHA) },
  { y: RAIO_DA_BOLHA * 0.55, pontos: anelRedondo(6, RAIO_DA_BOLHA * 0.83, RAIO_DA_BOLHA * 0.83) },
  { y: RAIO_DA_BOLHA, pontos: anelRedondo(6, 0.05, 0.05) },
]);
// Reflexo branco no alto da bolha (folha)
const PONTOS_DO_BRILHO = [[-0.12, 0.17, 0.13], [-0.04, 0.22, 0.12], [-0.09, 0.11, 0.2]];

export function criarBolhasDoSapo(quantidade, opcoes = {}) {
  const bolhas = [];
  for (let i = 0; i < quantidade; i++) {
    const malha = new THREE.Group();
    adicionarPecaComContorno(malha, 'bolha', criarBola, obterMaterial(COR_DA_BOLHA, opcoes), opcoes, CONTORNO_DOS_DETALHES);
    adicionarFolhaComContorno(malha, 'bolha-brilho', PONTOS_DO_BRILHO, obterMaterial(COR_DO_BRILHO, opcoes), opcoes, 1.0);
    malha.visible = false;
    bolhas.push({ malha, ativa: false, estourando: 0, tempo: 0, x: 0, z: 0, chao: 0, alturaDaBoca: 0, direcaoX: 0, direcaoZ: 1 });
  }

  function estourar(bolha) {
    if (!bolha.ativa || bolha.estourando > 0) return;
    bolha.estourando = DURACAO_DO_ESTOURO;
  }

  return {
    quantidade,
    malhas: bolhas.map((bolha) => bolha.malha),

    // Solta uma bolha livre da boca (x, y, z: y é o chão embaixo do sapo), indo na direção dada
    soltar(x, y, z, direcaoX, direcaoZ) {
      const bolha = bolhas.find((candidata) => !candidata.ativa);
      if (!bolha) return;
      bolha.ativa = true;
      bolha.estourando = 0;
      bolha.tempo = 0;
      bolha.x = x;
      bolha.z = z;
      bolha.chao = y;
      bolha.direcaoX = direcaoX;
      bolha.direcaoZ = direcaoZ;
      bolha.malha.visible = true;
      bolha.malha.scale.setScalar(0.4);
      bolha.malha.position.set(x, y + 0.35, z);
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
          malha.scale.setScalar(1 + 0.8 * (1 - Math.max(0, bolha.estourando) / DURACAO_DO_ESTOURO));
          if (bolha.estourando <= 0) {
            bolha.ativa = false;
            malha.visible = false;
          }
          continue;
        }
        bolha.tempo += segundos;
        // Vira aos poucos para o jogador
        const anguloAtual = Math.atan2(bolha.direcaoX, bolha.direcaoZ);
        const anguloDoJogador = Math.atan2(jogador.x - bolha.x, jogador.z - bolha.z);
        const diferenca = Math.atan2(Math.sin(anguloDoJogador - anguloAtual), Math.cos(anguloDoJogador - anguloAtual));
        const virada = Math.max(-VIRADA_MAXIMA * segundos, Math.min(VIRADA_MAXIMA * segundos, diferenca));
        bolha.direcaoX = Math.sin(anguloAtual + virada);
        bolha.direcaoZ = Math.cos(anguloAtual + virada);
        bolha.x += bolha.direcaoX * VELOCIDADE_DA_BOLHA * segundos;
        bolha.z += bolha.direcaoZ * VELOCIDADE_DA_BOLHA * segundos;
        // Sobe da boca até a altura de flutuar e balança um pouco
        const subida = Math.min(1, bolha.tempo / TEMPO_PARA_SUBIR);
        const altura = bolha.chao + 0.35 + (ALTURA_DA_BOLHA - 0.35) * subida + Math.sin(bolha.tempo * 5) * 0.06;
        malha.position.set(bolha.x, altura, bolha.z);
        malha.scale.setScalar(0.4 + 0.6 * subida);
        // Parede na frente (o chão mais alto que a bolha) ou tempo acabou: estoura
        if (obterAlturaDoChao(bolha.x, bolha.z, altura + 10) > altura - RAIO_DA_BOLHA || bolha.tempo >= TEMPO_DE_VIDA) {
          estourar(bolha);
          continue;
        }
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
      }
    },
  };
}
