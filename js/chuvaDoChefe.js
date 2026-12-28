// Chuva que cai do céu (versão 1.0.37: Foca-leopardo, Crocodilo-marinho, Kraken e, desde a 1.1.24, Tamarutaca): cada sombra no chão mostra onde uma peça vai cair. As peças são criadas uma
// vez e reaproveitadas.
import * as THREE from 'three';
import { criarMaterialDeMancha } from './curvatura.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { criarGota, criarMaterialDoTiro } from './pinturaDosTiros.js';

const ALTURA_DA_QUEDA = 24; // metros
const PARTE_SO_COM_A_SOMBRA = 0.6; // do tempo de queda: a peça só aparece depois disto
const FOLGA_DA_BEIRA = 0.6; // metros
const ALTURA_MAXIMA_DO_ESTOURO = 3; // metros: mais alto, sairia da tela

// Um ponto a até "distancia" metros do jogador, sem sair da ilha (objeto reaproveitado: use na hora)
const pontoSorteado = { x: 0, z: 0 };
export function sortearPontoPertoDoJogador(chefe, distancia) {
  const { posicaoDoJogador, centroDaIlha } = chefe.contexto;
  const angulo = Math.random() * Math.PI * 2;
  const longe = Math.sqrt(Math.random()) * distancia;
  return prenderNaIlha(centroDaIlha, posicaoDoJogador.x + Math.sin(angulo) * longe, posicaoDoJogador.z + Math.cos(angulo) * longe);
}
export function prenderNaIlha(centroDaIlha, x, z) {
  pontoSorteado.x = x;
  pontoSorteado.z = z;
  const deX = pontoSorteado.x - centroDaIlha.x;
  const deZ = pontoSorteado.z - centroDaIlha.z;
  const doCentro = Math.hypot(deX, deZ);
  const maximo = RAIO_DA_ILHA - FOLGA_DA_BEIRA;
  if (doCentro > maximo) {
    pontoSorteado.x = centroDaIlha.x + (deX / doCentro) * maximo;
    pontoSorteado.z = centroDaIlha.z + (deZ / doCentro) * maximo;
  }
  return pontoSorteado;
}

// Uma peça realista (versão 1.1.39): para o criarMalha da config, uma malha nova a cada chamada, com a mesma forma e pintura
export function prepararPecaQueCai(geometria, jeito, cores) {
  const material = criarMaterialDoTiro(jeito, cores);
  return () => {
    const peca = new THREE.Mesh(geometria, material);
    peca.frustumCulled = false; // a curvatura mexe nos pontos
    peca.renderOrder = 2; // depois das sombras no chão
    return peca;
  };
}
// Gota grossa que cai: a parte redonda embaixo, no y = 0
export const criarGotaQueCai = () => criarGota(0.34, 0.85, 0.32).rotateX(Math.PI / 2).translate(0, 0.32, 0);

// config: { quantidade, criarMalha, corDaPeca (a do estouro), corDaSombra, raio, tempoCaindo,
//   tempoFincada, aoBater?(contexto, x, z), altura? (de onde cai), parteSoComASombra? (0 a 1),
//   moverFincada?(peca, fracao) (o que ela faz depois de bater) }. A peça tem a ponta no y = 0.
export function criarChuva(cena, config) {
  const { raio, tempoCaindo, tempoFincada, altura = ALTURA_DA_QUEDA, parteSoComASombra = PARTE_SO_COM_A_SOMBRA } = config;
  const circulo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  const gotas = [];
  for (let i = 0; i < config.quantidade; i++) {
    const sombra = new THREE.Mesh(circulo, criarMaterialDeMancha(config.corDaSombra, 0.5));
    sombra.renderOrder = 1;
    sombra.visible = false;
    const peca = new THREE.Group();
    peca.add(config.criarMalha());
    peca.visible = false;
    cena.add(sombra, peca);
    gotas.push({ sombra, peca, ativa: false, tempo: 0, x: 0, z: 0, bateu: false, esperaDoEstouro: -1, estouro: null });
  }
  function esconderGota(gota) {
    gota.ativa = false;
    gota.esperaDoEstouro = -1;
    gota.sombra.visible = false;
    gota.peca.visible = false;
  }
  return {
    soltar(indice, x, z) {
      const gota = gotas[indice];
      Object.assign(gota, { ativa: true, tempo: 0, x, z, bateu: false, esperaDoEstouro: -1 });
      gota.sombra.position.set(x, 0.08, z);
      gota.peca.position.set(x, altura, z);
      gota.peca.scale.setScalar(1);
    },
    esconder: () => gotas.forEach(esconderGota),
    // Um bicho acertou o chefe: as que ainda caem param e estouram quando o anel chega (estouroDosTiros.js)
    estourar(estouro) {
      for (const gota of gotas) {
        if (!gota.ativa || gota.bateu) continue;
        gota.estouro = estouro;
        gota.esperaDoEstouro = estouro.medirEspera(gota.x, gota.z);
      }
    },
    // As que ainda não bateram (o Kraken acende uma luz em cada uma)
    paraCadaCaindo(fazer) {
      for (const gota of gotas) if (gota.ativa && !gota.bateu) fazer(gota.x, gota.z);
    },
    atualizar(contexto, segundos) {
      const jogador = contexto.posicaoDoJogador;
      for (const gota of gotas) {
        if (!gota.ativa) continue;
        if (gota.esperaDoEstouro >= 0) {
          gota.esperaDoEstouro -= segundos;
          if (gota.esperaDoEstouro > 0) continue;
          gota.estouro.estourar(gota.x, gota.peca.visible ? Math.min(ALTURA_MAXIMA_DO_ESTOURO, gota.peca.position.y) : 0.3, gota.z, config.corDaPeca);
          esconderGota(gota);
          continue;
        }
        gota.tempo += segundos;
        const fracao = gota.tempo / tempoCaindo;
        gota.sombra.visible = true;
        gota.sombra.scale.setScalar(raio * Math.min(1, 0.3 + fracao * 0.8));
        gota.sombra.material.opacity = 0.25 + 0.4 * Math.min(1, fracao);
        gota.peca.visible = fracao > parteSoComASombra;
        if (fracao < 1) {
          gota.peca.position.y = (1 - fracao) * altura;
          continue;
        }
        gota.peca.position.y = -0.12; // fincada
        if (!gota.bateu) {
          gota.bateu = true;
          contexto.efeitos.poeira(gota.x, 0.1, gota.z, 0.5);
          if (Math.hypot(jogador.x - gota.x, jogador.z - gota.z) < raio) contexto.ferirDeLeve(gota.x, gota.z);
          config.aoBater?.(contexto, gota.x, gota.z);
        }
        config.moverFincada?.(gota.peca, Math.min(1, (gota.tempo - tempoCaindo) / tempoFincada));
        if (gota.tempo > tempoCaindo + tempoFincada) esconderGota(gota);
      }
    },
  };
}
