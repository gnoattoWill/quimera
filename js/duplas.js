// Duplas (versão 1.0.73, pedido do dono; ROGUELITE 5.2): o bicho da mão + o bicho vestido, em qualquer ordem.
//   Peixe + Água-viva: todo golpe dá choque | Arraia + Água-viva: correr ou deslizar deixa um rastro elétrico
//   Caranguejo + Polvo: o golpe segura o inimigo e belisca
// Somam com o poder da roupa (poderesDasRoupas.js). O dano daqui não gasta o bicho da mão.
import { lerPoder } from './poderesDasRoupas.js';
import { criarRastroEletrico } from './rastroEletrico.js';

// ===== Valores para ajustar testando =====
export const DUPLAS = [
  { id: 'choque', nome: 'PEIXE ELÉTRICO', bichos: ['peixe', 'aguaViva'] },
  { id: 'rastro', nome: 'RASTRO DE TROVÃO', bichos: ['arraia', 'aguaViva'] },
  { id: 'abraco', nome: 'ABRAÇO BELISCÃO', bichos: ['caranguejo', 'polvo'] },
];
const DANO_NO_BICHO = 1; // do choque, do rastro (por segundo) e do beliscão
const DANO_NO_CHEFE = 0.5; // idem, no chefe e nos tentáculos (um golpe com o bicho tira 2)
const RAIO_DO_CHOQUE = 2; // metros em volta de quem levou o golpe
const TEMPO_SEGURANDO = 1; // segundos
const CORES_DO_ABRACO = [0xf2609e, 0xff4a2e];
// ========================================

export const acharDupla = (umBicho, outroBicho) => DUPLAS.find(({ bichos }) => umBicho !== outroBicho && bichos.includes(umBicho) && bichos.includes(outroBicho)) || null;

// mundo: { bater(alvo, dano), listarAlvos(), podeApanhar(alvo), respingar(x, y, z, cor, quantos), tocarChoque(),
//   soltarRaio(de x, y, z, até x, y, z), estaNoChao(), aoFormar(dupla) }
export function criarDuplas(mundo) {
  const rastro = criarRastroEletrico({ ...mundo, medirDano });
  let dupla = null;
  const golpeados = []; // os acertos deste quadro: o efeito sai depois de os golpes acabarem
  let alvoDoChoque = null;

  function medirDano(alvo) {
    return alvo.ehChefe || alvo.ehTentaculo ? DANO_NO_CHEFE : DANO_NO_BICHO;
  }
  const lerAltura = (alvo) => (alvo.modelo?.position.y ?? 0) + (alvo.ehChefe || alvo.ehTentaculo ? 1.2 : 0.5);

  function darChoque(alvo) {
    const { x, z } = alvo;
    const y = lerAltura(alvo);
    for (let i = 0; i < 3; i++) {
      const volta = Math.random() * Math.PI * 2;
      mundo.soltarRaio(x, y, z, x + Math.sin(volta) * 0.9, y + Math.random() - 0.4, z + Math.cos(volta) * 0.9);
    }
    mundo.tocarChoque();
    if (mundo.podeApanhar(alvo)) mundo.bater(alvo, medirDano(alvo));
    for (const outro of mundo.listarAlvos()) {
      if (outro === alvo || !mundo.podeApanhar(outro) || Math.hypot(outro.x - x, outro.z - z) - (outro.raio || 0) > RAIO_DO_CHOQUE) continue;
      mundo.soltarRaio(x, y, z, outro.x, lerAltura(outro), outro.z);
      mundo.bater(outro, medirDano(outro));
    }
  }
  function abracar(alvo) {
    if (!mundo.podeApanhar(alvo)) return;
    for (const cor of CORES_DO_ABRACO) mundo.respingar(alvo.x, lerAltura(alvo) + 0.2, alvo.z, cor, 5);
    mundo.bater(alvo, medirDano(alvo));
    alvo.prenderNaBolha?.(TEMPO_SEGURANDO); // o bicho comum para onde está; o chefe só leva o beliscão
  }

  return {
    rastro,
    lerDupla: () => dupla,
    // Um golpe do bicho da mão acertou. ehPrimeiro: o primeiro alvo deste ataque
    anotarGolpe(alvo, ehPrimeiro) {
      if (dupla?.id === 'choque' && ehPrimeiro) alvoDoChoque = alvo;
      if (dupla?.id === 'abraco' && (ehPrimeiro || !(alvo.ehChefe || alvo.ehTentaculo)) && !golpeados.includes(alvo)) golpeados.push(alvo);
    },
    // A cada quadro, depois dos golpes
    atualizar(combate, segundos, posicaoDoJogador) {
      const pego = combate.mobPego;
      const nova = pego && pego.mob.estaPego ? acharDupla(pego.mob.idDoTipo, lerPoder(combate)) : null;
      if (nova !== dupla) {
        dupla = nova;
        if (dupla) mundo.aoFormar(dupla);
      }
      if (alvoDoChoque) darChoque(alvoDoChoque);
      alvoDoChoque = null;
      for (const alvo of golpeados) abracar(alvo);
      golpeados.length = 0;
      rastro.atualizar(segundos, posicaoDoJogador, dupla?.id === 'rastro' && mundo.estaNoChao());
    },
    zerar() {
      dupla = alvoDoChoque = null;
      golpeados.length = 0;
      rastro.apagar();
    },
  };
}
