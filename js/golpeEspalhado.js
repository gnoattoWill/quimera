// O GOLPE ESPALHADO (versão 1.1.37, pedido do dono: "um giro rápido que espalha o golpe que o mob capturado atacava" e "o golpe
// de mergulho também tem que refletir o golpe do mob"). O golpe do bicho da mão, para todos os lados:
//                     giro (o 5º golpe do combo)            mergulho
// Desde os bichos abissais, vale o golpe (regras.golpe): jato, bolhas ou tinta, os destes três, e desde a versão 1.2.15:
// - leque             duas rodas, uma nos vãos da outra     bolhas que saltam do chão
// - lâminas           seis se abrem em redemoinho           oito, também
// - cata-vento        três braços de lascas, girando          lascas que saltam do chão
// - olhos             uma roda                               olhos que saltam do chão
// - bola de gelo      quatro, que estouram em lascas          lascas, também
// - bolha grande      quatro, que estouram em bolhas          bolhas que saltam do chão
// - bala de canhão    doze, que rolam e quicam               doze, também
// - os de golpesDosMobs.js (morteiro, rachadura, raio, choque, muro e chuva): em volta toda
// - peixe             o jato dá voltas com ele              um splash em volta (versão 1.1.44)
// - cavalo-marinho    uma roda de bolhas                    bolhas que saltam do chão
// - polvo             espiral de gotas de tinta             uma poça de tinta que espirra em volta
// combate.js diz a hora e acerta quem está perto; aqui, quem está mais longe. Cada inimigo leva o dano uma vez só por golpe
// (golpe.acertados). A tinta cega os bichos (mobs.js); os chefes só levam o dano.
import * as THREE from 'three';
import { acertarUmaVez, estaNaAlturaDoGolpe, medirAlturaDoAlvo } from './combate.js';
import { medirAteOSolido, ALTURA_DO_JATO } from './jatoDeAgua.js';
import { ALTURA_DO_VOO } from './projeteis.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { ehGolpeDesenhado } from './golpesDosMobs.js';

// ===== Valores para ajustar testando =====
const JATO_DO_GIRO = 4.2; // metros, da boca
const DO_QUEIXO_AO_FOCINHO = 0.3; // metros: a água sai da ponta da boca do peixe
const SPLASH_DO_MERGULHO = { tamanho: 2, alcance: 4.1, abrindo: 0.25 }; // 1 = o de um mob; metros; segundos até o alcance todo
const MEIA_LARGURA_DO_JATO = 0.45; // metros, somados ao raio do inimigo
const TEMPO_CRESCENDO = 0.07; // segundos
const TEMPO_ACABANDO = 0.1;
// tiro: em projeteis.js. No giro do polvo, as gotas saem uma a uma; no do cavalo-marinho, todas de uma vez
const TIROS = {
  bolhas: { tiro: 'bolhaDoJogador', noGiro: 14, noMergulho: 10 },
  leque: { tiro: 'bolhaDoJogador', noGiro: 16, noMergulho: 10, rodas: 2 },
  laminas: { tiro: 'laminaDoJogador', noGiro: 6, noMergulho: 8, curva: 2.6, semSalto: true },
  catavento: { tiro: 'lascaDoJogador', noGiro: 9, noMergulho: 14, ehEspiral: true, bracos: 3 },
  olhos: { tiro: 'olhoDoJogador', noGiro: 12, noMergulho: 10 },
  bolaDeGelo: { tiro: 'bolaDeGeloDoJogador', noGiro: 4, tiroDoMergulho: 'lascaDoJogador', noMergulho: 14 },
  bolhaGrande: { tiro: 'bolhaGrandeDoJogador', noGiro: 4, tiroDoMergulho: 'bolhaDoJogador', noMergulho: 12 },
  balaDeCanhao: { tiro: 'balaDoJogador', noGiro: 12, noMergulho: 12, semSalto: true },
  tinta: { tiro: 'tintaDoJogador', noGiro: 18, noMergulho: 12, ehEspiral: true, fazPoca: true },
};
const VELOCIDADE = 6.2; // m/s
const DO_MEIO = 0.8; // metros do macaquinho até onde o tiro nasce
const SALTO = { subida: 5, altura: 0.2, velocidade: 4.6 }; // os do mergulho: m/s para cima, metros do chão ao nascer, m/s
const RAIO_DO_ACERTO = 0.45; // metros, somados ao raio do inimigo
const DIFERENCA_DE_ALTURA = 1.3; // metros, do tiro à altura do voo dele em cima do inimigo
const POCA = { raio: 2.5, duracao: 1.1, abrindo: 0.12, sumindo: 0.4 }; // metros e segundos
// ========================================

const lugarDaBoca = new THREE.Vector3(); // reaproveitado
const UMA_VOLTA = Math.PI * 2;

// Mancha de beira torta, de 1 metro de raio, deitada
function criarGeometriaDaPoca() {
  const forma = new THREE.Shape();
  for (let i = 0; i <= 40; i++) {
    const angulo = (i / 40) * UMA_VOLTA;
    const raio = 0.82 + Math.sin(angulo * 7) * 0.1 + Math.sin(angulo * 3 + 1) * 0.08;
    forma[i ? 'lineTo' : 'moveTo'](Math.cos(angulo) * raio, Math.sin(angulo) * raio);
  }
  return new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2);
}

// acoes: { lerCombate() e lerMapa() (mudam a cada partida), listarAlvos(), tocarJato(), tocarBolha(), espirrar(x, y, z, tamanho) }
export function criarGolpeEspalhado(jogador, acoes) {
  let golpeDeAgora = null; // o que já começou a espalhar
  let gotasQueSairam = 0;
  let anguloAnterior = 0;
  const mergulhoDoPeixe = { tempo: -1, golpe: null, x: 0, y: 0, z: 0 };
  const poca = new THREE.Mesh(criarGeometriaDaPoca(), criarMaterialDeMancha(0x35189a, 0.8));
  poca.frustumCulled = false;
  poca.renderOrder = 1;
  let tempoDaPoca = -1;

  // O tonto, não: longe, ele fica lá para ser pego
  const podeAcertar = (alvo) => alvo.podeSerAcertado && !alvo.estaNocauteado && !alvo.capturado;

  // Quem está na linha da água. folga: quanto ela girou desde o último quadro (radianos)
  function molhar(golpe, x, z, angulo, comprimento, altura, folga = 0) {
    const direcaoX = Math.sin(angulo);
    const direcaoZ = Math.cos(angulo);
    for (const alvo of acoes.listarAlvos()) {
      if (!podeAcertar(alvo) || !estaNaAlturaDoGolpe(alvo, altura)) continue;
      const raio = alvo.raio || 0;
      const aoLongo = (alvo.x - x) * direcaoX + (alvo.z - z) * direcaoZ;
      const deLado = Math.abs((alvo.x - x) * direcaoZ - (alvo.z - z) * direcaoX);
      if (aoLongo < -raio || aoLongo - raio > comprimento || deLado > MEIA_LARGURA_DO_JATO + raio + folga * Math.max(0, aoLongo)) continue;
      acertarUmaVez(acoes.lerCombate(), golpe, alvo, direcaoX, direcaoZ);
    }
  }

  function soltarTiro(golpe, nome, angulo, salto = null, curva = 0, ritmo = 1) {
    const { x, y, z } = jogador.modelo.position;
    const tiro = acoes.lerMapa().projeteis?.soltar(nome, x + Math.sin(angulo) * DO_MEIO, z + Math.cos(angulo) * DO_MEIO, angulo, (salto ? salto.velocidade : VELOCIDADE) * ritmo, curva);
    if (!tiro) return;
    tiro.altura = y + (salto ? salto.altura : ALTURA_DO_VOO);
    tiro.subida = salto ? salto.subida : 0;
    tiro.golpe = golpe;
  }

  function comecar(golpe, mob) {
    golpeDeAgora = golpe;
    gotasQueSairam = 0;
    anguloAnterior = jogador.modelo.rotation.y;
    mob.aviso = 0;
    mob.bafo = 1;
    const { ehGiro } = golpe.passo;
    if (ehGolpeDesenhado(mob.regras.golpe)) {
      acoes.lerMapa().golpesDosMobs?.espalhar(mob.regras.golpe, golpe, jogador.modelo);
      return;
    }
    const tiros = TIROS[mob.regras.golpe];
    if (!tiros) {
      if (ehGiro) acoes.tocarJato();
      else {
        const { x, y, z } = jogador.modelo.position;
        Object.assign(mergulhoDoPeixe, { tempo: 0, golpe, x, y, z });
        acoes.espirrar(x, y, z, SPLASH_DO_MERGULHO.tamanho); // o som é o da batida no chão (telaDeMissao.js)
      }
      return;
    }
    acoes.tocarBolha();
    if (ehGiro && tiros.ehEspiral) return; // saem no caminho
    const quantidade = ehGiro ? tiros.noGiro : tiros.noMergulho;
    for (let i = 0; i < quantidade; i++) {
      const ritmo = ehGiro && tiros.rodas && i % tiros.rodas ? 0.62 : 1; // a segunda roda vai atrás
      soltarTiro(golpe, (!ehGiro && tiros.tiroDoMergulho) || tiros.tiro, golpe.angulo + (i / quantidade) * UMA_VOLTA, ehGiro || tiros.semSalto ? null : SALTO, tiros.curva, ritmo);
    }
    if (ehGiro || !tiros.fazPoca) return;
    acoes.lerMapa().cena.add(poca);
    poca.position.copy(jogador.modelo.position).y += 0.05;
    tempoDaPoca = 0;
  }

  // O jato sai da boca do peixe, que gira com o macaquinho
  function girarJato(golpe, mob) {
    const { jatos } = acoes.lerMapa();
    if (!jatos) return;
    const { position: posicao } = jogador.modelo;
    mob.partes[mob.regras.boca].getWorldPosition(lugarDaBoca);
    const angulo = Math.atan2(lugarDaBoca.x - posicao.x, lugarDaBoca.z - posicao.z);
    const x = lugarDaBoca.x + Math.sin(angulo) * DO_QUEIXO_AO_FOCINHO;
    const z = lugarDaBoca.z + Math.cos(angulo) * DO_QUEIXO_AO_FOCINHO;
    const { passo } = golpe;
    const saiuHa = golpe.tempo - passo.golpe;
    const comprimento = medirAteOSolido(x, z, Math.sin(angulo), Math.cos(angulo), JATO_DO_GIRO, posicao.y) * Math.min(1, 0.25 + saiuHa / TEMPO_CRESCENDO);
    const grossura = Math.max(0.01, Math.min(1, (passo.soltaEm - golpe.tempo) / TEMPO_ACABANDO));
    jatos.mostrar(mob, x, lugarDaBoca.y - ALTURA_DO_JATO, z, angulo, comprimento, grossura, saiuHa);
    const girou = Math.min(UMA_VOLTA / 4, Math.abs(jogador.modelo.rotation.y - anguloAnterior));
    // Desde o macaquinho: quem está colado nele também se molha
    molhar(golpe, posicao.x, posicao.z, angulo, comprimento + Math.hypot(x - posicao.x, z - posicao.z), posicao.y, girou);
    mob.aviso = 0.8;
    mob.bafo = 1;
  }

  // A água se abre do lugar onde ele caiu e molha quem ela alcança; atrás de uma pedra, ninguém se molha
  function atualizarMergulhoDoPeixe(segundos) {
    const { golpe, x, y, z } = mergulhoDoPeixe;
    if (mergulhoDoPeixe.tempo < 0) return;
    mergulhoDoPeixe.tempo += segundos;
    const quanto = Math.min(1, mergulhoDoPeixe.tempo / SPLASH_DO_MERGULHO.abrindo);
    for (const alvo of acoes.listarAlvos()) {
      if (!podeAcertar(alvo) || !estaNaAlturaDoGolpe(alvo, y)) continue;
      const distancia = Math.hypot(alvo.x - x, alvo.z - z);
      const ateOCorpo = distancia - (alvo.raio || 0);
      if (ateOCorpo > SPLASH_DO_MERGULHO.alcance * quanto) continue;
      const direcaoX = distancia ? (alvo.x - x) / distancia : Math.sin(golpe.angulo);
      const direcaoZ = distancia ? (alvo.z - z) / distancia : Math.cos(golpe.angulo);
      if (ateOCorpo > 0 && medirAteOSolido(x, z, direcaoX, direcaoZ, ateOCorpo, y) < ateOCorpo) continue;
      acertarUmaVez(acoes.lerCombate(), golpe, alvo, direcaoX, direcaoZ);
    }
    if (quanto >= 1) mergulhoDoPeixe.tempo = -1;
  }

  function atualizarPoca(segundos) {
    if (tempoDaPoca < 0) return;
    tempoDaPoca += segundos;
    const tamanho = Math.min(1, tempoDaPoca / POCA.abrindo, (POCA.duracao - tempoDaPoca) / POCA.sumindo);
    poca.scale.setScalar(Math.max(0.001, tamanho * POCA.raio));
    if (tempoDaPoca < POCA.duracao) return;
    tempoDaPoca = -1;
    poca.removeFromParent();
  }

  return {
    podeAcertar: (alvo, altura) => podeAcertar(alvo) && estaNaAlturaDoGolpe(alvo, altura), // golpesDosMobs.js
    // A cada quadro, depois do combate e antes dos bichos. segundosDeVerdade: sem a câmera lenta, como o desenho do splash
    atualizar(segundos, segundosDeVerdade) {
      const { golpe, mobPego } = acoes.lerCombate();
      atualizarMergulhoDoPeixe(segundosDeVerdade);
      atualizarPoca(segundos);
      if (!golpe?.acertados || !mobPego) return;
      const { mob } = mobPego;
      const { passo } = golpe;
      if (!golpe.jaAcertou) {
        mob.aviso = Math.min(1, golpe.tempo / passo.preparo); // ele enche
        return;
      }
      if (golpeDeAgora !== golpe) comecar(golpe, mob);
      if (!passo.ehGiro || golpe.tempo >= passo.soltaEm || ehGolpeDesenhado(mob.regras.golpe)) return;
      const tiros = TIROS[mob.regras.golpe];
      if (!tiros) girarJato(golpe, mob);
      else if (tiros.ehEspiral) {
        const devemTerSaido = Math.ceil(tiros.noGiro * Math.min(1, (golpe.tempo - passo.golpe) / (passo.soltaEm - passo.golpe - 0.08)));
        const girou = jogador.modelo.rotation.y - anguloAnterior;
        const primeira = gotasQueSairam;
        for (; gotasQueSairam < devemTerSaido; gotasQueSairam++) {
          const angulo = anguloAnterior + girou * ((gotasQueSairam - primeira + 1) / (devemTerSaido - primeira));
          const bracos = tiros.bracos ?? 1;
          for (let braco = 0; braco < bracos; braco++) soltarTiro(golpe, tiros.tiro, angulo + (braco / bracos) * UMA_VOLTA);
        }
        mob.bafo = 1;
      }
      anguloAnterior = jogador.modelo.rotation.y;
    },
    // De projeteis.js: um tiro do jogador encostou em alguém? Quem este golpe já acertou, ele atravessa
    acertarComTiro(tiro) {
      for (const alvo of acoes.listarAlvos()) {
        if (Math.hypot(alvo.x - tiro.x, alvo.z - tiro.z) > RAIO_DO_ACERTO + (alvo.raio || 0) || !podeAcertar(alvo)) continue;
        const acima = tiro.altura - ALTURA_DO_VOO - medirAlturaDoAlvo(alvo);
        if (acima < -DIFERENCA_DE_ALTURA || acima > DIFERENCA_DE_ALTURA + (alvo.alturaAMaisDoAlvo || 0)) continue;
        if (acertarUmaVez(acoes.lerCombate(), tiro.golpe, alvo, Math.sin(tiro.angulo), Math.cos(tiro.angulo))) return true;
      }
      return false;
    },
  };
}
