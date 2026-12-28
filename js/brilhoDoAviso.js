// O brilho de quem vai atacar (versão 1.1.43, pedido do dono: "faça mobs brilharem antes de atacar"). Do começo ao fim do aviso
// (mobs.js), o contorno preto do bicho fica amarelo e o corpo pisca em luz, cada vez mais rápido, até o ataque sair.
// O bicho divide as cores com todos os iguais a ele: por isso o brilho é uma segunda pele, só dele, por cima da pintura. Ela é a
// mesma forma, presa às mesmas juntas, e só é desenhada durante o aviso.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

// ===== Valores para ajustar testando =====
const COR_DO_CORPO = 0xfff0a0;
const COR_DO_CONTORNO = 0xffe23a;
const FORCA_MINIMA = 0.12; // entre uma piscada e outra (0 a 1)
const FORCA_MAXIMA = 0.8;
const PISCADAS = 4; // no aviso inteiro
const ACELERAR = 1.7; // 1 = piscadas iguais; mais que isso, vão ficando rápidas
// ========================================

let contornoAceso = null; // um só para todos os bichos

// modelo: o do bicho (os contornos marcados com userData.ehContorno).
// Devolve mostrar(aviso): 0 = apagado; de 0 a 1, quanto do aviso já passou
export function criarBrilhoDoAviso(modelo) {
  contornoAceso ??= aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_DO_CONTORNO, side: THREE.BackSide }));
  const material = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({
    color: COR_DO_CORPO, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }));
  const contornos = [];
  const corpos = [];
  modelo.traverse((peca) => {
    if (!peca.isSkinnedMesh) return;
    if (peca.userData.ehContorno) contornos.push({ peca, apagado: peca.material });
    else if (!peca.material.alphaTest) corpos.push(peca); // folhas recortadas (nadadeiras) ficam de fora: acenderia o quadrado inteiro
  });
  const peles = corpos.map((corpo) => {
    const pele = new THREE.SkinnedMesh(corpo.geometry, material);
    pele.frustumCulled = false;
    pele.visible = false;
    pele.renderOrder = 1;
    corpo.parent.add(pele);
    pele.bind(corpo.skeleton, corpo.bindMatrix);
    return pele;
  });
  let estaAceso = false;
  return function mostrar(aviso) {
    if (aviso > 0) material.opacity = FORCA_MINIMA + (FORCA_MAXIMA - FORCA_MINIMA) * (0.5 - 0.5 * Math.cos(aviso ** ACELERAR * PISCADAS * Math.PI * 2));
    if (estaAceso === aviso > 0) return;
    estaAceso = aviso > 0;
    for (const pele of peles) pele.visible = estaAceso;
    for (const { peca, apagado } of contornos) peca.material = estaAceso ? contornoAceso : apagado;
  };
}
