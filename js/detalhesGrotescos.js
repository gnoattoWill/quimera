// Detalhes grotescos dos chefes (versão 1.0.46, pedido do dono: "chefes ainda mais grotescos").
// As peças que todos usam: verrugas, cracas grudadas na pele, gengiva, dentes tortos, baba
// e carne à mostra. Cada chefe só diz ONDE. Tudo é peça parada: juntarPecas.js junta por material,
// então o que pesa é a cor nova, não a quantidade.
// Limites (ROGUELITE.md 4): nojento, mas sem sangue escorrendo e nunca sobrenatural.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho, montarSemMaisLados } from './geometriaFacetada.js';

export const COR_DA_GENGIVA = 0x8e3a4c;
export const COR_DA_CARNE = 0xa8464a;

const PARA_CIMA = new THREE.Vector3(0, 1, 0);
const direcaoDaPeca = new THREE.Vector3();
const giroDaPeca = new THREE.Quaternion();

// Uma forma só (feita em volta de 0, com o "para cima" em +y) posta em qualquer lugar da pele:
// lugar [x, y, z], direcao = para onde a pele aponta ali, tamanho = número ou [largura, altura, fundo]
export function colocarNaPele(pai, nome, criarGeometria, material, opcoes, contorno, lugar, direcao, tamanho) {
  const primeira = pai.children.length;
  adicionarPecaComContorno(pai, nome, criarGeometria, material, opcoes, contorno, ...lugar);
  giroDaPeca.setFromUnitVectors(PARA_CIMA, direcaoDaPeca.set(...direcao).normalize());
  for (const peca of pai.children.slice(primeira)) {
    peca.quaternion.copy(giroDaPeca);
    if (Array.isArray(tamanho)) peca.scale.set(...tamanho);
    else peca.scale.setScalar(tamanho);
  }
}

// ---------- Peças ----------

// Verruga: um calombo baixo com o miolo torto
const criarVerruga = () => criarPecaPorAneis([
  { y: -0.3, pontos: anelRedondo(6, 1, 1, true, false) }, { y: 0.25, pontos: anelRedondo(6, 0.85, 0.85, true, false) },
  { y: 0.62, pontos: anelRedondo(6, 0.45, 0.45, true, false).map(([x, z]) => [x + 0.12, z]) }, { y: 0.72, pontos: [[0.14, 0]] },
]);
export function adicionarVerrugas(pai, cor, opcoes, lista) {
  const material = obterMaterial(cor, opcoes);
  for (const [lugar, direcao, tamanho] of lista) colocarNaPele(pai, 'grotesco-verruga', criarVerruga, material, opcoes, 0.14, lugar, direcao, tamanho);
}

// Um tubo meio afundado na pele: gengiva, dobra de pele, carne saindo de uma rachadura
export function adicionarTubo(pai, nome, cor, opcoes, caminho, { lados = 5, lado = [0, 1, 0], contorno = CONTORNO_DOS_DETALHES, brilho = 0 } = {}) {
  // Sem o dobro de lados dos personagens: são pedaços finos
  adicionarPecaComContorno(pai, nome, () => montarSemMaisLados(() => criarTuboPorCaminho(caminho, { lados, lado })), obterMaterial(cor, opcoes, { brilho }), opcoes, contorno);
}

// Dente torto com volume (uma presa curva): sai de "base" e vai até "ponta", passando por um meio torto
export function adicionarPresas(pai, nome, cor, opcoes, lista, brilho = 0) {
  lista.forEach(([base, ponta, grossura, torto = 0], i) => adicionarTubo(pai, 'grotesco-presa-' + nome + '-' + i, cor, opcoes, [
    [...base, grossura],
    [...base.map((valor, eixo) => valor + (ponta[eixo] - valor) * 0.55 + (eixo === 1 ? 0 : torto)), grossura * 0.72],
    [...ponta, grossura * 0.12],
  ], { lados: 4, lado: [0.6, 0, 0.8], brilho }));
}

// Pelanca: um saco de pele que estufa ou pende (papo, bolsa de veneno, caroço da luva)
const criarPelanca = () => criarPecaPorAneis([
  { y: -0.4, pontos: anelRedondo(7, 0.75, 0.75, true, false) }, { y: 0.1, pontos: anelRedondo(7, 1, 1, true, false) }, { y: 0.6, pontos: anelRedondo(7, 0.82, 0.8, true, false) }, { y: 1, pontos: anelRedondo(7, 0.35, 0.35, true, false) },
]);
export function adicionarPelancas(pai, nome, cor, opcoes, lista, contorno = 0.12, brilho = 0) {
  const material = obterMaterial(cor, opcoes, { brilho });
  for (const [lugar, direcao, tamanho] of lista) colocarNaPele(pai, 'grotesco-pelanca', criarPelanca, material, opcoes, contorno, lugar, direcao, tamanho);
}

// ---------- Onde fica a pele ----------

// Medidor para corpo deitado: aneis [z, meia largura, meia altura, altura do meio]; ângulo a partir
// do alto (positivo = lado +x). Devolve o ponto e para onde a pele aponta
export function criarMedidorDeitado(aneis) {
  return (angulo, z, folga = 1) => {
    const [largura, altura, meio] = misturarAneis(aneis, z);
    return {
      lugar: [Math.sin(angulo) * largura * folga, meio + Math.cos(angulo) * altura * folga, z],
      direcao: [Math.sin(angulo) / largura, Math.cos(angulo) / altura, 0],
    };
  };
}
function misturarAneis(aneis, onde) {
  const achado = aneis.findIndex((anel) => anel[0] >= onde);
  const proximo = achado < 0 ? aneis.length - 1 : Math.max(1, achado);
  const [inicio, ...medidasA] = aneis[proximo - 1];
  const [fim, ...medidasB] = aneis[proximo];
  const fracao = THREE.MathUtils.clamp((onde - inicio) / (fim - inicio), 0, 1);
  return medidasA.map((valor, i) => THREE.MathUtils.lerp(valor, medidasB[i], fracao));
}
// Lista [angulo, onde, tamanho] virando [lugar, direcao, tamanho] (verrugas e cracas)
export const colocarPelaPele = (medir, lista) => lista.map(([angulo, onde, tamanho]) => {
  const { lugar, direcao } = medir(angulo, onde);
  return [lugar, direcao, tamanho];
});
// Caminho de um tubo em cima da pele: lista [angulo, onde, grossura]
export const seguirPele = (medir, lista, folga = 1) => lista.map(([angulo, onde, grossura]) => [...medir(angulo, onde, folga).lugar, grossura]);
