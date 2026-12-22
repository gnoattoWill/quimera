// Detalhes grotescos dos chefes (versão 1.0.46, pedido do dono: "chefes ainda mais grotescos").
// As peças que todos usam: verrugas, cracas grudadas na pele, gengiva, dentes tortos, baba, costelas
// e carne à mostra. Cada chefe só diz ONDE. Tudo é peça parada: juntarPecas.js junta por material,
// então o que pesa é a cor nova, não a quantidade.
// Limites (ROGUELITE.md 4): nojento, mas sem sangue escorrendo e nunca sobrenatural.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarPecaPorAneis3D, criarTuboPorCaminho, montarSemMaisLados } from './geometriaFacetada.js';

export const COR_DA_GENGIVA = 0x8e3a4c;
export const COR_DA_CARNE = 0xa8464a;
const COR_DA_BABA = 0xa9c98a;
const COR_DA_CRACA = 0xb9b098;
const COR_DO_FURO_DA_CRACA = 0x241c1c;

const PARA_CIMA = new THREE.Vector3(0, 1, 0);
const direcaoDaPeca = new THREE.Vector3();
const giroDaPeca = new THREE.Quaternion();
const deslocamento = new THREE.Vector3();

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

// Aumenta (ou diminui) as peças postas em "pai" a partir da de número "primeira", em volta de um
// ponto: é o olho maior que o outro, com pupila e sobrancelha juntas
export function mudarTamanhoEmVolta(pai, primeira, centro, fator) {
  for (const peca of pai.children.slice(primeira)) {
    deslocamento.set(...centro);
    peca.position.sub(deslocamento).multiplyScalar(fator).add(deslocamento);
    peca.scale.multiplyScalar(fator);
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

// Craca: um vulcãozinho de casca com o furo escuro
const criarCraca = () => criarPecaPorAneis([
  { y: -0.3, pontos: anelRedondo(6, 1, 1, true, false) }, { y: 0.45, pontos: anelRedondo(6, 0.75, 0.7, true, false) }, { y: 0.95, pontos: anelRedondo(6, 0.5, 0.46, true, false) },
]);
const criarFuroDaCraca = () => criarPecaPorAneis([
  { y: 0.9, pontos: anelRedondo(6, 0.34, 0.3, true, false) }, { y: 0.99, pontos: anelRedondo(6, 0.32, 0.28, true, false) },
]);
export function adicionarCracas(pai, opcoes, lista) {
  const casca = obterMaterial(COR_DA_CRACA, opcoes);
  const furo = obterMaterial(COR_DO_FURO_DA_CRACA, opcoes);
  for (const [lugar, direcao, tamanho] of lista) {
    colocarNaPele(pai, 'grotesco-craca', criarCraca, casca, opcoes, 0.13, lugar, direcao, tamanho);
    colocarNaPele(pai, 'grotesco-furoDaCraca', criarFuroDaCraca, furo, opcoes, 0, lugar, direcao, tamanho);
  }
}

// Um tubo meio afundado na pele: gengiva, dobra de pele, costela, carne saindo de uma rachadura
export function adicionarTubo(pai, nome, cor, opcoes, caminho, { lados = 5, lado = [0, 1, 0], contorno = CONTORNO_DOS_DETALHES, brilho = 0 } = {}) {
  // Sem o dobro de lados dos personagens: são pedaços finos
  adicionarPecaComContorno(pai, nome, () => montarSemMaisLados(() => criarTuboPorCaminho(caminho, { lados, lado })), obterMaterial(cor, opcoes, { brilho }), opcoes, contorno);
}

// Baba: fio grosso que escorre reto para baixo e termina numa gota
export function adicionarBaba(pai, nome, opcoes, lista) {
  lista.forEach(([x, y, z, comprimento, grossura], i) => adicionarTubo(pai, 'grotesco-baba-' + nome + '-' + i, COR_DA_BABA, opcoes, [
    [x, y, z, grossura * 1.5], [x, y - comprimento * 0.25, z, grossura * 0.55], [x, y - comprimento * 0.72, z + grossura * 0.4, grossura * 0.4],
    [x, y - comprimento * 0.88, z + grossura * 0.4, grossura], [x, y - comprimento, z + grossura * 0.4, grossura * 0.35],
  ], { lados: 5, lado: [1, 0, 0] }));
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

// Remendo: a pele que falta. Uma casca fina por cima do corpo, de um ângulo ao outro.
// lista: [onde, angulo de um lado, angulo do outro]
export function adicionarRemendo(pai, nome, cor, opcoes, medir, lista, folga = 1.02, contorno = 0) {
  const COLUNAS = 5;
  adicionarPecaComContorno(pai, nome, () => criarPecaPorAneis3D(lista.map(([onde, deUmLado, doOutro]) => ({
    pontos: Array.from({ length: COLUNAS }, (_, i) => medir(THREE.MathUtils.lerp(deUmLado, doOutro, i / (COLUNAS - 1)), onde, folga).lugar),
  })), { fecharEmbaixo: false, fecharEmCima: false }), obterMaterial(cor, opcoes), opcoes, contorno);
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
// Medidor para corpo em pé: aneis [y, meia largura, meio fundo, para a frente]; ângulo a partir da frente
export function criarMedidorEmPe(aneis) {
  return (angulo, y, folga = 1) => {
    const [largura, fundo, frente] = misturarAneis(aneis, y);
    return {
      lugar: [Math.sin(angulo) * largura * folga, y, Math.cos(angulo) * fundo * folga + frente],
      direcao: [Math.sin(angulo) / largura, 0, Math.cos(angulo) / fundo],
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
