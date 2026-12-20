// Bolhas do cavalo-marinho (versão 1.0.20, pedido do dono: "faça um mob que solta bolhas para
// atacar; essas bolhas podem ser estouradas").
// - Bolha do INIMIGO: voa devagar na direção do jogador, ondulando. Qualquer ataque do jogador
//   (tapa, golpe, bicho da mão) a estoura. Se ela encostar no jogador, ele fica PRESO dentro dela,
//   flutuando e sem poder fazer nada, até ela estourar sozinha (decisão do dono).
// - Bolha do JOGADOR (cavalo-marinho capturado): voa rápido no inimigo mais perto; ao encostar,
//   acerta (uma estrela) e o prende numa bolha, atordoado, pelo mesmo tempo.
// Cada bolha é também um "alvo" dos golpes (mesma forma dos mobs: x, z, raio, modelo,
// podeSerAcertado, receberGolpe). O modelo dela fica no chão; a bola aparece na altura certa.
// Tudo é criado uma vez (um estoque de bolhas): nada é criado a cada quadro.
import * as THREE from 'three';
import { MAPA_DE_SOMBRA_DE_2_TONS } from './personagem.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { obterAlturaDoChao } from './terreno.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_BOLHAS = 16; // no máximo ao mesmo tempo
const RAIO_DA_BOLHA = 0.28; // metros (bolha voando)
const ALTURA_DA_BOLHA = 0.8; // metros acima do chão
const VELOCIDADE_DA_BOLHA_DO_INIMIGO = 3.2; // m/s: dá tempo de estourar ou desviar
const VELOCIDADE_DA_BOLHA_DO_JOGADOR = 9;
const MIRA_DA_BOLHA_DO_INIMIGO = 1.2; // quanto ela vira para o jogador por segundo (segue um pouco)
const DURACAO_DA_BOLHA_VOANDO = 4; // segundos: depois disso estoura sozinha
const DURACAO_PRESO_NA_BOLHA = 2; // segundos preso (jogador ou inimigo)
const ALTURA_DO_JOGADOR_PRESO = 0.7; // metros que o jogador flutua dentro da bolha
const RAIO_DA_BOLHA_EM_VOLTA_DO_JOGADOR = 0.75;
const ONDULACAO = 0.08; // metros: a bolha sobe e desce voando
const PROTECAO_DEPOIS_DE_SOLTO = 1.5; // segundos: solto da bolha, outra bolha só estoura nele
// ========================================

const geometriaDaBola = new THREE.IcosahedronGeometry(1, 1);
const geometriaDoBrilho = new THREE.IcosahedronGeometry(1, 0);
let materialDaBola = null;
let materialDoBrilho = null;
function obterMateriais(opcoes) {
  if (!materialDaBola) {
    materialDaBola = new THREE.MeshToonMaterial({
      color: 0x9fe8ff, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, transparent: true, opacity: 0.45, depthWrite: false,
    });
    materialDoBrilho = new THREE.MeshBasicMaterial({ color: 0xffffff });
    if (opcoes.usarCurvatura) {
      aplicarCurvaturaDoMundo(materialDaBola);
      aplicarCurvaturaDoMundo(materialDoBrilho);
    }
  }
  return { materialDaBola, materialDoBrilho };
}

// A tela preenche "efeitos" (devolvido): { aoEstourar(x, y, z), aoPrenderOJogador(duracao),
// aoAcertarInimigo(alvo, direcaoX, direcaoZ, dano) }
export function criarBolhas(cena, opcoes) {
  const efeitos = {};
  let tempoDeProtecao = 0; // > 0: o jogador acabou de sair de uma bolha
  const { materialDaBola: material, materialDoBrilho: brilho } = obterMateriais(opcoes);
  const bolhas = [];
  for (let i = 0; i < QUANTIDADE_DE_BOLHAS; i++) {
    const modelo = new THREE.Group();
    const bola = new THREE.Mesh(geometriaDaBola, material);
    bola.renderOrder = 2; // transparente: depois dos bichos
    const pontoDeBrilho = new THREE.Mesh(geometriaDoBrilho, brilho);
    pontoDeBrilho.position.set(-0.4, 0.45, 0.55);
    pontoDeBrilho.scale.setScalar(0.18);
    bola.add(pontoDeBrilho);
    modelo.add(bola);
    modelo.visible = false;
    cena.add(modelo);
    const bolha = {
      x: 0,
      z: 0,
      raio: RAIO_DA_BOLHA,
      modelo,
      bola,
      ehObjeto: true, // o tapa não tenta capturar
      ehBolha: true,
      capturado: false,
      podeSerAcertado: false,
      estado: 'livre', // 'livre' | 'voando' | 'prendendo'
      doJogador: false,
      direcaoX: 0,
      direcaoZ: 1,
      tempo: 0,
      fase: Math.random() * 6,
      presoNela: null, // prendendo: o mob preso (ou null: o jogador)
      // Qualquer ataque estoura (decisão do dono)
      receberGolpe() {
        if (bolha.estado === 'voando') estourar(bolha);
      },
    };
    bolhas.push(bolha);
  }

  function pegarBolhaLivre() {
    return bolhas.find((bolha) => bolha.estado === 'livre') || null;
  }

  function estourar(bolha) {
    efeitos.aoEstourar?.(bolha.modelo.position.x, bolha.modelo.position.y + bolha.bola.position.y, bolha.modelo.position.z);
    soltar(bolha);
  }
  function soltar(bolha) {
    if (bolha.estado === 'prendendo' && bolha.presoNela) bolha.presoNela.estaNaBolha = false;
    if (bolha.estado === 'prendendo' && !bolha.presoNela) tempoDeProtecao = PROTECAO_DEPOIS_DE_SOLTO;
    bolha.estado = 'livre';
    bolha.podeSerAcertado = false;
    bolha.presoNela = null;
    bolha.modelo.visible = false;
  }

  // Sopra uma bolha de (x, z) para a direção dada. doJogador: a bolha do cavalo-marinho capturado.
  function soprar(x, z, direcaoX, direcaoZ, doJogador, dano = 0) {
    const bolha = pegarBolhaLivre();
    if (!bolha) return false;
    const tamanho = Math.hypot(direcaoX, direcaoZ) || 1;
    bolha.estado = 'voando';
    bolha.doJogador = doJogador;
    bolha.dano = dano;
    bolha.podeSerAcertado = !doJogador; // a do jogador não é alvo dos golpes dele
    bolha.x = x;
    bolha.z = z;
    bolha.direcaoX = direcaoX / tamanho;
    bolha.direcaoZ = direcaoZ / tamanho;
    bolha.tempo = 0;
    bolha.raio = RAIO_DA_BOLHA;
    bolha.modelo.position.set(x, obterAlturaDoChao(x, z), z);
    bolha.bola.scale.setScalar(0.3); // nasce pequena e enche
    bolha.modelo.visible = true;
    return true;
  }

  // Prende alguém numa bolha grande que o segue (posicao: a dele; mob: o mob preso, ou null para o jogador)
  function prender(bolha, mob) {
    bolha.estado = 'prendendo';
    bolha.podeSerAcertado = false;
    bolha.tempo = 0;
    bolha.presoNela = mob;
    if (mob) mob.estaNaBolha = true;
  }

  // A cada quadro. posicaoDoJogador: onde ele está; inimigos: os alvos das bolhas do jogador
  // (mobs); podePrenderOJogador: false se ele já está preso ou desmaiado.
  function atualizar(segundos, posicaoDoJogador, inimigos, podePrenderOJogador) {
    tempoDeProtecao = Math.max(0, tempoDeProtecao - segundos);
    for (const bolha of bolhas) {
      if (bolha.estado === 'livre') continue;
      bolha.tempo += segundos;
      if (bolha.estado === 'voando') atualizarVoando(bolha, segundos, posicaoDoJogador, inimigos, podePrenderOJogador);
      else atualizarPrendendo(bolha, posicaoDoJogador);
    }
  }

  function atualizarVoando(bolha, segundos, posicaoDoJogador, inimigos, podePrenderOJogador) {
    if (bolha.tempo >= DURACAO_DA_BOLHA_VOANDO) {
      estourar(bolha);
      return;
    }
    // A do inimigo vira um pouco para o jogador (dá para desviar correndo de lado)
    if (!bolha.doJogador) {
      const paraOJogadorX = posicaoDoJogador.x - bolha.x;
      const paraOJogadorZ = posicaoDoJogador.z - bolha.z;
      const distancia = Math.hypot(paraOJogadorX, paraOJogadorZ) || 1;
      const virar = Math.min(1, MIRA_DA_BOLHA_DO_INIMIGO * segundos);
      bolha.direcaoX += (paraOJogadorX / distancia - bolha.direcaoX) * virar;
      bolha.direcaoZ += (paraOJogadorZ / distancia - bolha.direcaoZ) * virar;
      const tamanho = Math.hypot(bolha.direcaoX, bolha.direcaoZ) || 1;
      bolha.direcaoX /= tamanho;
      bolha.direcaoZ /= tamanho;
    }
    const velocidade = bolha.doJogador ? VELOCIDADE_DA_BOLHA_DO_JOGADOR : VELOCIDADE_DA_BOLHA_DO_INIMIGO;
    bolha.x += bolha.direcaoX * velocidade * segundos;
    bolha.z += bolha.direcaoZ * velocidade * segundos;
    const chao = obterAlturaDoChao(bolha.x, bolha.z);
    bolha.modelo.position.set(bolha.x, chao, bolha.z);
    const enchendo = Math.min(1, 0.3 + bolha.tempo * 4);
    const balanco = Math.sin(bolha.tempo * 9 + bolha.fase) * 0.06;
    bolha.bola.scale.set(RAIO_DA_BOLHA * enchendo * (1 + balanco), RAIO_DA_BOLHA * enchendo * (1 - balanco), RAIO_DA_BOLHA * enchendo * (1 + balanco));
    bolha.bola.position.y = ALTURA_DA_BOLHA + Math.sin(bolha.tempo * 4 + bolha.fase) * ONDULACAO;
    if (bolha.doJogador) {
      // Encostou num inimigo: acerta e prende ele
      for (const inimigo of inimigos) {
        if (!inimigo.podeSerAcertado || inimigo.ehBolha || (inimigo.modelo && !inimigo.modelo.visible)) continue;
        if (Math.hypot(inimigo.x - bolha.x, inimigo.z - bolha.z) > RAIO_DA_BOLHA + (inimigo.raio || 0)) continue;
        if (inimigo.modelo && Math.abs(inimigo.modelo.position.y - chao) > 1.5) continue;
        efeitos.aoAcertarInimigo?.(inimigo, bolha.direcaoX, bolha.direcaoZ, bolha.dano);
        if (!inimigo.estaNaBolha && inimigo.prenderNaBolha?.(DURACAO_PRESO_NA_BOLHA)) {
          prender(bolha, inimigo);
        } else {
          estourar(bolha);
        }
        return;
      }
      return;
    }
    // Encostou no jogador: prende ele
    if (!podePrenderOJogador) return;
    const distanciaDoJogador = Math.hypot(posicaoDoJogador.x - bolha.x, posicaoDoJogador.z - bolha.z);
    if (distanciaDoJogador > RAIO_DA_BOLHA + 0.3 || Math.abs(posicaoDoJogador.y - chao) > 1.2) return;
    // Acabou de sair de outra: esta só estoura (não fica preso uma vez atrás da outra)
    if (tempoDeProtecao > 0) {
      estourar(bolha);
      return;
    }
    prender(bolha, null);
    efeitos.aoPrenderOJogador?.(DURACAO_PRESO_NA_BOLHA);
  }

  // Prendendo: a bolha grande segue quem está dentro e estoura sozinha no fim
  function atualizarPrendendo(bolha, posicaoDoJogador) {
    const mob = bolha.presoNela;
    if (bolha.tempo >= DURACAO_PRESO_NA_BOLHA || (mob && (!mob.modelo.visible || mob.capturado))) {
      estourar(bolha);
      return;
    }
    const posicao = mob ? mob.modelo.position : posicaoDoJogador;
    bolha.x = posicao.x;
    bolha.z = posicao.z;
    bolha.modelo.position.copy(posicao);
    const raio = mob ? (mob.raio || 0.4) + 0.2 : RAIO_DA_BOLHA_EM_VOLTA_DO_JOGADOR;
    const balanco = Math.sin(bolha.tempo * 7) * 0.04;
    bolha.bola.scale.set(raio * (1 + balanco), raio * (1 - balanco), raio * (1 + balanco));
    bolha.bola.position.y = mob ? raio * 0.8 : raio * 0.75;
  }

  // Estoura todas sem efeito (fim da partida, troca de ilha)
  function soltarTodas() {
    for (const bolha of bolhas) if (bolha.estado !== 'livre') soltar(bolha);
    tempoDeProtecao = 0;
  }

  // O jogador está preso numa bolha?
  function jogadorEstaPreso() {
    for (const bolha of bolhas) if (bolha.estado === 'prendendo' && !bolha.presoNela) return true;
    return false;
  }

  return { bolhas, efeitos, soprar, atualizar, soltarTodas, jogadorEstaPreso };
}

export { DURACAO_PRESO_NA_BOLHA, ALTURA_DO_JOGADOR_PRESO };
