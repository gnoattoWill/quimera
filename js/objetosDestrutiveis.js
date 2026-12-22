// Pedras e coqueiros destrutíveis (versão 1.0.18, pedido do dono: "faça os objetos serem
// destrutíveis; objetos no momento são as rochas e as palmeiras"). Decisões do dono: quebram com
// 3 golpes de QUALQUER ataque (tapa ou ataque do bicho), se partem em pedaços e só voltam na
// próxima ilha.
// - Cada pedra e cada coqueiro das ilhas (ilhas.js) vira um "objeto": um alvo dos golpes como os
//   mobs ({ x, z, raio, modelo, podeSerAcertado, receberGolpe }), com ehObjeto = true.
// - Cada golpe faz o objeto tremer; no 3º ele some e solta pedaços que voam e caem.
// - Quem tira o sólido do chão (terreno.js) é o arquipélago (mapaDaArena.js), pelo aoQuebrarNoMapa.
// Corais do recife (versão 1.0.36, etapa R4): quebram com 1 golpe (golpesParaQuebrar do sólido), e
// o chefe também os quebra (quebrarSolido).
// Plantas do Abismo (versão 1.0.47, etapa R12): não quebram; cada golpe as acende por alguns segundos.
// Os pedaços são poucos e reaproveitados (nada de objetos novos durante o jogo).
import * as THREE from 'three';
import { obterMaterial } from './personagem.js';

// ===== Valores para ajustar testando =====
const GOLPES_PARA_QUEBRAR = 3;
const ESPINHOS_PARA_QUEBRAR = 3; // espinhos do Peixe-leão que um coral aguenta
const TEMPO_DO_TREMOR = 0.35; // segundos tremendo depois de cada golpe
const QUANTIDADE_DE_PEDACOS = 16; // no total (dá para 2 objetos quebrando juntos)
const PEDACOS_POR_OBJETO = 8;
const TEMPO_DOS_PEDACOS = 1.2; // segundos voando até sumir
const GRAVIDADE_DOS_PEDACOS = 14; // m/s²
const VELOCIDADE_DOS_PEDACOS = 4; // m/s para os lados
const TEMPO_ACESA = 7; // segundos: a planta do Abismo que levou um golpe
const TAMANHO_DO_PEDACO_DE_PEDRA = 0.28; // metros
const TAMANHO_DO_PEDACO_DE_COQUEIRO = 0.2; // metros
// ========================================

// paleta: as cores do bioma (rocha, troncoDoCoqueiro, folhaDoCoqueiro). opcoes: as dos mapas.
export function criarObjetosDestrutiveis(cena, paleta, opcoes) {
  const geometriaDoPedaco = new THREE.IcosahedronGeometry(1, 0); // facetado, como o resto
  const materiais = {
    pedra: [obterMaterial(paleta.rocha, opcoes)],
    coqueiro: [obterMaterial(paleta.troncoDoCoqueiro, opcoes), obterMaterial(paleta.folhaDoCoqueiro, opcoes)],
  };
  const pedacos = [];
  for (let i = 0; i < QUANTIDADE_DE_PEDACOS; i++) {
    const malha = new THREE.Mesh(geometriaDoPedaco, materiais.pedra[0]);
    malha.visible = false;
    cena.add(malha);
    pedacos.push({ malha, tempo: 0, velocidadeX: 0, velocidadeY: 0, velocidadeZ: 0, giro: 0, tamanho: 1, chao: 0 });
  }
  let proximoPedaco = 0;
  const objetos = [];

  const controle = {
    objetos,
    // Quebra de uma vez, sem ser golpe do jogador (o chefe passou por cima, um espinho bateu).
    // solido: o de terreno.js ("origem" diz qual objeto é). Devolve se quebrou.
    quebrarSolido(solido, frenteX = 0, frenteZ = 0) {
      const objeto = objetos.find((outro) => outro.solidoLocal === solido.origem);
      if (!objeto || objeto.estaQuebrado || !objeto.podeSerAcertado) return false;
      quebrarObjeto(objeto, frenteX, frenteZ);
      return true;
    },
    aoBater: null, // (objeto) => efeitos de cada golpe (a tela de missão coloca)
    aoQuebrar: null, // (objeto) => os efeitos da quebra (a tela de missão coloca)
    aoAcender: null, // (objeto) => o som e o brilho (a tela de missão coloca)
    // O chefe bateu numa planta: ela acende. Devolve se era uma
    acenderSolido(solido) {
      const objeto = solido.acende && objetos.find((outro) => outro.solidoLocal === solido.origem);
      if (objeto) acenderObjeto(objeto);
      return Boolean(objeto);
    },
    aoQuebrarNoMapa: null, // (objeto) => o arquipélago tira o sólido do chão

    // Um espinho do chefe bateu no coral: ele treme, e no 3º quebra (some rápido demais com menos)
    acertarSolidoComEspinho(solido, frenteX = 0, frenteZ = 0) {
      const objeto = objetos.find((outro) => outro.solidoLocal === solido.origem);
      if (!objeto || objeto.estaQuebrado || !objeto.podeSerAcertado) return;
      objeto.espinhosLevados += 1;
      objeto.tremor = TEMPO_DO_TREMOR;
      if (objeto.espinhosLevados >= ESPINHOS_PARA_QUEBRAR) quebrarObjeto(objeto, frenteX, frenteZ);
    },

    // Um objeto para um sólido de ilhas.js ({ x, z, raio, altura, ehCoqueiro, modelo }, local)
    criarObjeto(solidoLocal) {
      const objeto = {
        ehObjeto: true,
        solidoLocal,
        modelo: solidoLocal.modelo,
        x: 0,
        z: 0,
        raio: solidoLocal.raio,
        altura: solidoLocal.altura,
        ehCoqueiro: solidoLocal.ehCoqueiro,
        ehCoral: Boolean(solidoLocal.ehCoral),
        podeSerAcertado: false,
        estaQuebrado: false,
        golpesLevados: 0,
        espinhosLevados: 0,
        tremor: 0,
        acende: Boolean(solidoLocal.acende),
        tempoAcesa: 0,
        anguloOriginal: solidoLocal.modelo.rotation.y,
        // Cor dos pedaços (versão 1.0.21: a pedra escura da ilha vulcânica solta pedaços escuros)
        materiaisDosPedacos: solidoLocal.coresDosPedacos ? solidoLocal.coresDosPedacos.map((cor) => obterMaterial(cor, opcoes)) : null,
        receberGolpe(dano, frenteX = 0, frenteZ = 0) {
          golpearObjeto(objeto, frenteX, frenteZ);
        },
      };
      objetos.push(objeto);
      return objeto;
    },

    // Põe o objeto de volta, inteiro (a ilha vai ser usada de novo)
    restaurar(objeto) {
      objeto.estaQuebrado = false;
      objeto.golpesLevados = 0;
      objeto.espinhosLevados = 0;
      objeto.tremor = 0;
      objeto.tempoAcesa = 0;
      objeto.modelo.visible = true;
      objeto.modelo.rotation.set(0, objeto.anguloOriginal, 0);
    },

    // A cada quadro: o tremor de quem levou golpe e os pedaços voando
    atualizar(segundos) {
      for (const objeto of objetos) {
        if (objeto.tempoAcesa > 0) objeto.tempoAcesa = Math.max(0, objeto.tempoAcesa - segundos);
        if (objeto.tremor <= 0) continue;
        objeto.tremor = Math.max(0, objeto.tremor - segundos);
        const forca = objeto.tremor / TEMPO_DO_TREMOR;
        objeto.modelo.rotation.x = Math.sin(objeto.tremor * 70) * 0.06 * forca;
        objeto.modelo.rotation.z = Math.cos(objeto.tremor * 55) * 0.06 * forca;
      }
      for (const pedaco of pedacos) {
        if (!pedaco.malha.visible) continue;
        pedaco.tempo += segundos;
        if (pedaco.tempo >= TEMPO_DOS_PEDACOS) {
          pedaco.malha.visible = false;
          continue;
        }
        const posicao = pedaco.malha.position;
        pedaco.velocidadeY -= GRAVIDADE_DOS_PEDACOS * segundos;
        posicao.x += pedaco.velocidadeX * segundos;
        posicao.y += pedaco.velocidadeY * segundos;
        posicao.z += pedaco.velocidadeZ * segundos;
        // Quica no chão perdendo força
        if (posicao.y < pedaco.chao + pedaco.tamanho * 0.5 && pedaco.velocidadeY < 0) {
          posicao.y = pedaco.chao + pedaco.tamanho * 0.5;
          pedaco.velocidadeY *= -0.35;
          pedaco.velocidadeX *= 0.6;
          pedaco.velocidadeZ *= 0.6;
        }
        pedaco.malha.rotation.x += pedaco.giro * segundos;
        pedaco.malha.rotation.z += pedaco.giro * 0.7 * segundos;
        // Encolhe no fim
        const fim = Math.max(0, (pedaco.tempo - TEMPO_DOS_PEDACOS * 0.6) / (TEMPO_DOS_PEDACOS * 0.4));
        pedaco.malha.scale.setScalar(pedaco.tamanho * (1 - fim));
      }
    },
  };

  function acenderObjeto(objeto) {
    objeto.tempoAcesa = TEMPO_ACESA;
    objeto.tremor = TEMPO_DO_TREMOR;
    controle.aoAcender?.(objeto);
  }

  function golpearObjeto(objeto, frenteX, frenteZ) {
    if (objeto.estaQuebrado || !objeto.podeSerAcertado) return;
    if (objeto.acende) {
      acenderObjeto(objeto);
      return;
    }
    objeto.golpesLevados++;
    objeto.tremor = TEMPO_DO_TREMOR;
    controle.aoBater?.(objeto);
    if (objeto.golpesLevados < (objeto.solidoLocal.golpesParaQuebrar || GOLPES_PARA_QUEBRAR)) return;
    quebrarObjeto(objeto, frenteX, frenteZ);
  }

  function quebrarObjeto(objeto, frenteX, frenteZ) {
    objeto.estaQuebrado = true;
    objeto.podeSerAcertado = false;
    objeto.modelo.visible = false;
    soltarPedacos(objeto, frenteX, frenteZ);
    controle.aoQuebrarNoMapa?.(objeto);
    controle.aoQuebrar?.(objeto);
  }

  // Os pedaços saem do corpo do objeto, mais para o lado do golpe
  function soltarPedacos(objeto, frenteX, frenteZ) {
    const chao = objeto.modelo.parent ? objeto.modelo.parent.position.y : 0;
    const listaDeMateriais = objeto.materiaisDosPedacos || (objeto.ehCoqueiro ? materiais.coqueiro : materiais.pedra);
    const tamanhoBase = objeto.ehCoqueiro ? TAMANHO_DO_PEDACO_DE_COQUEIRO : TAMANHO_DO_PEDACO_DE_PEDRA * Math.min(1.4, objeto.raio);
    for (let i = 0; i < PEDACOS_POR_OBJETO; i++) {
      const pedaco = pedacos[proximoPedaco];
      proximoPedaco = (proximoPedaco + 1) % pedacos.length;
      const angulo = (i / PEDACOS_POR_OBJETO) * Math.PI * 2 + Math.random() * 0.6;
      const lado = 0.5 + Math.random() * 0.5;
      pedaco.velocidadeX = Math.sin(angulo) * VELOCIDADE_DOS_PEDACOS * lado + frenteX * 2;
      pedaco.velocidadeZ = Math.cos(angulo) * VELOCIDADE_DOS_PEDACOS * lado + frenteZ * 2;
      pedaco.velocidadeY = 3 + Math.random() * 3;
      pedaco.giro = (Math.random() * 2 - 1) * 10;
      pedaco.tempo = 0;
      pedaco.chao = chao;
      pedaco.tamanho = tamanhoBase * (0.7 + Math.random() * 0.6);
      const alturaDeSaida = chao + Math.random() * Math.min(objeto.altura, objeto.ehCoqueiro ? 3.5 : 2);
      pedaco.malha.material = listaDeMateriais[i % listaDeMateriais.length];
      pedaco.malha.position.set(objeto.x + Math.sin(angulo) * objeto.raio * 0.5, alturaDeSaida, objeto.z + Math.cos(angulo) * objeto.raio * 0.5);
      pedaco.malha.scale.setScalar(pedaco.tamanho);
      pedaco.malha.visible = true;
    }
  }

  return controle;
}
