// As mãos do macaquinho e da macaquinha. Para mudar a mão, mexa só em MAO_DO_MACAQUINHO: o resto se ajusta
// sozinho. Quem chama é o peleDoMacaquinho.js, que junta a mão à pele do corpo.
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
export const MAO_DO_MACAQUINHO = {
  forma: 'bolinha', // bolinha, luva, dedinhos, comprida, punho ou pata
  tamanho: 1.05, // aumenta tudo junto
  largura: 1, comprimento: 1, grossura: 1, // esticam só para um lado
  polegar: 1, // tamanho do polegar; 0 tira (a bolinha e a pata não têm)
};
// =========================================

// Cada forma é uma pilha de anéis, do pulso para a ponta: [distância do pulso, meia largura, meia grossura] em metros.
// dedos: { base, ponta (o x de cada um), comeco, fim, raio }. polegar: { base, ponta ([x, distância do pulso]), z, raio }
const FORMAS_DE_MAO = {
  bolinha: { aneis: [[-0.012, 0.036, 0.034], [0.018, 0.068, 0.064], [0.062, 0.084, 0.079], [0.106, 0.068, 0.064]], ponta: 0.142 },
  luva: {
    aneis: [[-0.012, 0.036, 0.034], [0.026, 0.062, 0.05], [0.066, 0.077, 0.057], [0.108, 0.062, 0.047]], ponta: 0.134,
    polegar: { base: [-0.045, 0.045], ponta: [-0.103, 0.076], z: 0.024, raio: 0.029 },
  },
  dedinhos: {
    aneis: [[-0.012, 0.035, 0.033], [0.024, 0.06, 0.046], [0.068, 0.072, 0.044]], ponta: 0.085,
    dedos: [{ base: -0.046, ponta: -0.06, comeco: 0.05, fim: 0.125, raio: 0.026 }, { base: 0, ponta: 0, comeco: 0.055, fim: 0.142, raio: 0.027 }, { base: 0.046, ponta: 0.06, comeco: 0.05, fim: 0.125, raio: 0.026 }],
    polegar: { base: [-0.04, 0.032], ponta: [-0.105, 0.062], z: 0.02, raio: 0.026 },
  },
  comprida: {
    aneis: [[-0.012, 0.033, 0.031], [0.028, 0.048, 0.037], [0.085, 0.054, 0.035]], ponta: 0.1,
    dedos: [{ base: -0.036, ponta: -0.05, comeco: 0.07, fim: 0.178, raio: 0.0195 }, { base: 0, ponta: 0, comeco: 0.075, fim: 0.2, raio: 0.02 }, { base: 0.036, ponta: 0.05, comeco: 0.07, fim: 0.178, raio: 0.0195 }],
    polegar: { base: [-0.03, 0.03], ponta: [-0.088, 0.085], z: 0.016, raio: 0.02 },
  },
  punho: {
    aneis: [[-0.012, 0.036, 0.034], [0.014, 0.068, 0.058], [0.06, 0.08, 0.07], [0.094, 0.07, 0.062]], ponta: 0.106,
    polegar: { base: [-0.052, 0.036], ponta: [0.03, 0.062], z: 0.066, raio: 0.026 },
  },
  pata: {
    aneis: [[-0.012, 0.036, 0.032], [0.03, 0.068, 0.042], [0.076, 0.086, 0.044]], ponta: 0.092,
    dedos: [{ base: -0.055, ponta: -0.062, comeco: 0.07, fim: 0.106, raio: 0.031 }, { base: 0, ponta: 0, comeco: 0.075, fim: 0.115, raio: 0.033 }, { base: 0.055, ponta: 0.062, comeco: 0.07, fim: 0.106, raio: 0.031 }],
  },
};
const DO_ENCAIXE_ATE_O_PULSO = 0.075; // metros (METADE_DO_ANTEBRACO, em personagem.js)
const LADOS_DA_PALMA = 8;
const LADOS_DO_DEDO = 5;
// O segundo número de PARTES_DA_PELE (corpoDoMacaquinho.js) nos pontos da mão
const PELE_DA_MAO = -1;
const BEIRA_DO_PULSO = -2; // aqui o contorno preto não cresce, senão risca o pulso

const PARA_A_FRENTE = new THREE.Vector3(0, 0, 1);
const paraVetor = (ponto) => new THREE.Vector3(...ponto);

// Põe uma mão na lista de pontos e triângulos.
// adicionarPonto(lugar, normal, parte) devolve o número do ponto; adicionarTriangulo(a, b, c)
// matrizDoEncaixe: a junta da mão na pose de modelagem. lado: -1 (mão direita) ou 1
export function criarMao({ adicionarPonto, adicionarTriangulo }, matrizDoEncaixe, lado) {
  const { forma, tamanho, largura, comprimento, grossura, polegar: tamanhoDoPolegar } = MAO_DO_MACAQUINHO;
  const { aneis, ponta, dedos = [], polegar } = FORMAS_DE_MAO[forma] ?? FORMAS_DE_MAO.bolinha;
  const escala = new THREE.Vector3(tamanho * largura, tamanho * comprimento, tamanho * grossura);
  const giroDoEncaixe = new THREE.Matrix3().setFromMatrix4(matrizDoEncaixe);

  // lugar: [x, distância do pulso, z]. O outro lado do corpo é um espelho (x trocado)
  const criarPonto = (lugar, normal, parte = PELE_DA_MAO) => adicionarPonto(
    new THREE.Vector3(lado * lugar.x * escala.x, -DO_ENCAIXE_ATE_O_PULSO - lugar.y * escala.y, lugar.z * escala.z).applyMatrix4(matrizDoEncaixe),
    new THREE.Vector3(lado * normal.x / escala.x, -normal.y / escala.y, normal.z / escala.z).applyMatrix3(giroDoEncaixe).normalize(),
    parte
  );

  // Um tubo fechado que passa por "centros"; raios: [largura, grossura] de cada anel
  function criarTubo(centros, raios, quantidadeDeLados, lugarDaPonta, parteDoPrimeiroAnel = PELE_DA_MAO) {
    const pontosDosAneis = centros.map((centro, indice) => {
      const anterior = Math.max(0, indice - 1);
      const seguinte = Math.min(centros.length - 1, indice + 1);
      const direcao = centros[seguinte].clone().sub(centros[anterior]);
      const afinamento = (raios[anterior][0] - raios[seguinte][0]) / direcao.length();
      direcao.normalize();
      const paraOLado = direcao.clone().cross(PARA_A_FRENTE).normalize();
      const paraFrente = paraOLado.clone().cross(direcao).normalize();
      const [raioDoLado, raioDaFrente] = raios[indice];
      const pontos = [];
      for (let i = 0; i < quantidadeDeLados; i++) {
        const angulo = ((i + 0.5) / quantidadeDeLados) * Math.PI * 2;
        const [cosseno, seno] = [Math.cos(angulo), Math.sin(angulo)];
        const lugar = centro.clone().addScaledVector(paraOLado, cosseno * raioDoLado).addScaledVector(paraFrente, seno * raioDaFrente);
        const normal = paraOLado.clone().multiplyScalar(cosseno / raioDoLado).addScaledVector(paraFrente, seno / raioDaFrente)
          .normalize().addScaledVector(direcao, afinamento).normalize();
        pontos.push(criarPonto(lugar, normal, indice === 0 ? parteDoPrimeiroAnel : PELE_DA_MAO));
      }
      return lado < 0 ? pontos : pontos.reverse(); // espelhado, o triângulo viraria do avesso
    });
    const ultimoAnel = pontosDosAneis.at(-1);
    const pontoDaPonta = criarPonto(lugarDaPonta, lugarDaPonta.clone().sub(centros.at(-1)).normalize());
    for (let i = 0; i < quantidadeDeLados; i++) {
      const proximo = (i + 1) % quantidadeDeLados;
      for (let anel = 0; anel < pontosDosAneis.length - 1; anel++) {
        const [deCima, deBaixo] = [pontosDosAneis[anel], pontosDosAneis[anel + 1]];
        adicionarTriangulo(deBaixo[i], deBaixo[proximo], deCima[i]);
        adicionarTriangulo(deBaixo[proximo], deCima[proximo], deCima[i]);
      }
      adicionarTriangulo(ultimoAnel[proximo], ultimoAnel[i], pontoDaPonta);
    }
    // A tampa do começo
    for (let i = 1; i < quantidadeDeLados - 1; i++) adicionarTriangulo(pontosDosAneis[0][0], pontosDosAneis[0][i], pontosDosAneis[0][i + 1]);
  }

  criarTubo(
    aneis.map(([distancia]) => new THREE.Vector3(0, distancia, 0)), aneis.map(([, meiaLargura, meiaGrossura]) => [meiaLargura, meiaGrossura]),
    LADOS_DA_PALMA, new THREE.Vector3(0, ponta, 0), BEIRA_DO_PULSO
  );
  // Dedo: da base até quase a ponta, e um bico
  const criarDedo = (base, fim, raio) => {
    const noCaminho = (fracao) => base.clone().lerp(fim, fracao);
    criarTubo([noCaminho(0), noCaminho(0.78)], [[raio, raio], [raio, raio]], LADOS_DO_DEDO, noCaminho(1.12));
  };
  for (const dedo of dedos) criarDedo(paraVetor([dedo.base, dedo.comeco, 0]), paraVetor([dedo.ponta, dedo.fim, 0.004]), dedo.raio);
  if (polegar && tamanhoDoPolegar > 0) {
    const base = paraVetor([...polegar.base, polegar.z]);
    const fim = base.clone().lerp(paraVetor([...polegar.ponta, polegar.z]), tamanhoDoPolegar);
    criarDedo(base, fim, polegar.raio * tamanhoDoPolegar);
  }
}
