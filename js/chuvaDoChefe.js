// Chuva que cai do céu (versão 1.0.36 no Peixe-leão; separada aqui na 1.0.37 para a Foca-leopardo e
// os próximos chefes): cada sombra no chão mostra onde uma peça vai cair. As peças são criadas uma
// vez e reaproveitadas.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO } from './personagem.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { RAIO_DA_ILHA } from './ilhas.js';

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
  pontoSorteado.x = posicaoDoJogador.x + Math.sin(angulo) * longe;
  pontoSorteado.z = posicaoDoJogador.z + Math.cos(angulo) * longe;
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

// config: { quantidade, nomeDaPeca, criarPeca, corDaPeca, brilho, corDaSombra, raio, tempoCaindo,
//   tempoFincada, aoBater?(contexto, x, z) }. A peça tem a ponta no y = 0.
export function criarChuva(cena, opcoes, config) {
  const { raio, tempoCaindo, tempoFincada } = config;
  const circulo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  const gotas = [];
  for (let i = 0; i < config.quantidade; i++) {
    const sombra = new THREE.Mesh(circulo, criarMaterialDeMancha(config.corDaSombra, 0.5));
    sombra.renderOrder = 1;
    sombra.visible = false;
    const peca = new THREE.Group();
    adicionarPecaComContorno(peca, config.nomeDaPeca, config.criarPeca, obterMaterial(config.corDaPeca, opcoes, { brilho: config.brilho }), opcoes, CONTORNO_DO_CORPO);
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
      gota.peca.position.set(x, ALTURA_DA_QUEDA, z);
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
        gota.peca.visible = fracao > PARTE_SO_COM_A_SOMBRA;
        if (fracao < 1) {
          gota.peca.position.y = (1 - fracao) * ALTURA_DA_QUEDA;
          continue;
        }
        gota.peca.position.y = -0.12; // fincada
        if (!gota.bateu) {
          gota.bateu = true;
          contexto.efeitos.poeira(gota.x, 0.1, gota.z, 0.5);
          if (Math.hypot(jogador.x - gota.x, jogador.z - gota.z) < raio) contexto.ferirDeLeve(gota.x, gota.z);
          config.aoBater?.(contexto, gota.x, gota.z);
        }
        if (gota.tempo > tempoCaindo + tempoFincada) esconderGota(gota);
      }
    },
  };
}
