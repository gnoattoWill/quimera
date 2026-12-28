// Os modelos dos moradores (versão 1.0.41, etapa R8; ROGUELITE.md 7 e 9): fofos e redondos, o oposto dos chefes. Olhos grandes
// e baixos com brilho branco, bochechas rosadas, cores claras. Hoje, só o Caranguejo-eremita (concha em caracol).
// Segundo o MODELAGEM.md: anéis facetados, tubos e folhas, contorno preto e toon. Olham para +z.
// criarModeloDoMorador(id, opcoes) → { modelo, partes }; posarMorador(partes, { tempo, alegria, fala })
import * as THREE from 'three';
import { juntarPecasParadas } from './juntarPecas.js';
import { achatarLugares, criarMontador, BRANCO } from './montadorFofo.js';
import { criarJunta } from './personagem.js';

// ---------- Um por um ----------

function montarEremita(m, corpo) {
  const [pele, clara, concha] = [0xff8a5c, 0xffb58c, 0xf6d3a8];
  // Concha: gomos que diminuem em caracol para trás e para cima
  for (const [cor, lugar, tamanho] of [
    [concha, [0, 0.45, -0.12], [0.42, 0.38, 0.4]], [0xf2a0a8, [0.1, 0.76, -0.26], [0.29, 0.21, 0.28]],
    [concha, [0.2, 0.95, -0.36], [0.19, 0.14, 0.19]], [0xf2a0a8, [0.27, 1.08, -0.43], [0.1, 0.1, 0.1]],
  ]) m.ovo(corpo, cor, lugar, tamanho, { giro: [-0.4, 0, -0.35] });
  m.ovo(corpo, 0x8a4a4a, [0, 0.3, 0.2], [0.3, 0.25, 0.1], { contorno: 0 }); // a boca da concha
  for (const lado of [-1, 1]) {
    for (const [z, abre] of [[0.24, 0.42], [0.06, 0.52]]) {
      m.tubo(corpo, pele, [[lado * 0.16, 0.2, z, 0.05], [lado * abre, 0.24, z + 0.06, 0.045], [lado * (abre + 0.06), 0.02, z + 0.1, 0.025]], { lado: [0, 0, 1] });
    }
  }
  const asas = [-1, 1].map((lado) => { // as pinças acenam como asas
    const junta = criarJunta(lado * 0.2, 0.26, 0.32);
    const tamanho = lado > 0 ? 1.25 : 1; // uma maior que a outra
    m.tubo(junta, pele, [[0, 0, 0, 0.05], [lado * 0.14, -0.04, 0.12, 0.05]], { lado: [0, 1, 0] });
    m.ovo(junta, pele, [lado * 0.18, -0.02, 0.2], [0.1 * tamanho, 0.1 * tamanho, 0.12 * tamanho]);
    m.ovo(junta, clara, [lado * 0.18 - 0.05, 0.05, 0.31], [0.035 * tamanho, 0.035, 0.09 * tamanho], { lados: 6 });
    m.ovo(junta, clara, [lado * 0.18 + 0.05, 0.05, 0.31], [0.035 * tamanho, 0.035, 0.09 * tamanho], { lados: 6 });
    corpo.add(junta);
    return junta;
  });
  const cabeca = criarJunta(0, 0.3, 0.24);
  m.ovo(cabeca, pele, [0, 0.04, 0.06], [0.24, 0.2, 0.17]);
  for (const lado of [-1, 1]) {
    m.tubo(cabeca, pele, [[lado * 0.09, 0.18, 0.08, 0.035], [lado * 0.12, 0.34, 0.1, 0.03]]);
    m.ovo(cabeca, BRANCO, [lado * 0.12, 0.42, 0.1], [0.095, 0.105, 0.085]);
    m.olho(cabeca, lado * 0.115, 0.42, 0.175, 0.055);
    m.bochecha(cabeca, lado * 0.15, 0.02, 0.19);
  }
  m.tubo(cabeca, 0x8a2f24, [[-0.05, 0.05, 0.225, 0.01], [0, 0.025, 0.235, 0.013], [0.05, 0.05, 0.225, 0.01]], { lados: 4, lado: [0, 1, 0], contorno: 0 });
  return { cabeca, asas };
}

const MONTAGENS = { eremita: montarEremita };

export function criarModeloDoMorador(id, opcoes = {}) {
  const modelo = new THREE.Group();
  const corpo = criarJunta(0, 0, 0);
  modelo.add(corpo);
  const montador = criarMontador('morador-' + id, opcoes);
  const { cabeca, asas = [] } = MONTAGENS[id](montador, corpo, opcoes);
  corpo.add(cabeca);
  // As peças de cada junta viram uma só por cor (os "lugares" dos ovos são achatados antes)
  for (const junta of [corpo, cabeca, ...asas]) achatarLugares(junta, [cabeca, ...asas]);
  juntarPecasParadas(modelo);
  return { modelo, partes: { corpo, cabeca, asas } };
}

// tempo: segundos; alegria: 0 a 1 (pula e bate as asas ou acena); fala: 0 a 1 (balança a cabeça)
export function posarMorador({ corpo, cabeca, asas }, { tempo = 0, alegria = 0, fala = 0 }) {
  const respiro = Math.sin(tempo * 2.2);
  const pulo = Math.abs(Math.sin(tempo * 7)) * alegria;
  corpo.position.y = pulo * 0.32;
  corpo.scale.set(1 + respiro * 0.012 - pulo * 0.05, 1 + respiro * 0.018 + pulo * 0.08, 1 + respiro * 0.012 - pulo * 0.05);
  cabeca.rotation.set(
    Math.sin(tempo * 9) * 0.09 * fala - alegria * 0.15,
    Math.sin(tempo * 0.8) * 0.16 * (1 - fala),
    Math.sin(tempo * 1.3) * 0.05 + Math.sin(tempo * 5) * 0.08 * fala,
  );
  asas.forEach((asa, i) => {
    const lado = i === 0 ? -1 : 1;
    asa.rotation.z = lado * (0.04 + respiro * 0.03 + alegria * (0.75 + Math.sin(tempo * 22) * 0.45) + fala * Math.max(0, Math.sin(tempo * 4 + i * 2)) * 0.25);
  });
}
