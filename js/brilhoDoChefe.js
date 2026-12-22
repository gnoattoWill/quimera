// Brilho dourado do chefe invencível (versão 1.0.57, pedido do dono: "os chefes ficam invencíveis
// nos momentos de bullet hell" e "faça ele brilhar"). No lugar da bolha dourada da versão 1.0.39.
// O contorno preto e a pele do chefe ficam dourados e pulsam, com um anel no chão e faíscas subindo.
// Tonto, tudo se apaga: sem brilho = hora de bater.
// Os materiais são divididos com os bichos (personagem.js), então cada chefe ganha cópias só dele;
// a cor muda, mas nada é criado durante a luta.
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo, criarMaterialDeMancha } from './curvatura.js';

// ===== Valores para ajustar testando =====
const COR_DO_BRILHO = new THREE.Color(0xffb400);
const COR_DO_CONTORNO_BRILHANDO = new THREE.Color(0xffdc50);
const FORCA_NA_PELE = 0.38; // 0 = nada, 1 = todo dourado
const PULSOS = 5; // radianos por segundo
const RAPIDEZ_PARA_ACENDER = 7; // por segundo
const FAISCAS = 7;
const TEMPO_DO_CLARAO = 0.25; // segundos: um golpe quicou
// ========================================

export function criarBrilhoDoChefe(modelo, cena, ficha) {
  const copias = new Map(); // material dividido → a cópia deste chefe
  const peles = [];
  const contornos = [];
  modelo.traverse((peca) => {
    if (!peca.isMesh || Array.isArray(peca.material)) return;
    const original = peca.material;
    if (!copias.has(original)) {
      const copia = original.clone();
      copia.onBeforeCompile = original.onBeforeCompile; // clone() não leva a curvatura do mundo
      copia.customProgramCacheKey = original.customProgramCacheKey;
      copias.set(original, copia);
      if (copia.emissive) peles.push({ cor: copia.emissive, normal: copia.emissive.clone() });
      else if (!copia.transparent) contornos.push({ cor: copia.color, normal: copia.color.clone() });
    }
    peca.material = copias.get(original);
  });

  const anel = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 28).rotateX(-Math.PI / 2), criarMaterialDeMancha(0xffc83a, 0.7));
  const geometriaDaFaisca = new THREE.OctahedronGeometry(0.09).scale(0.55, 1.5, 0.55);
  const materialDaFaisca = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: 0xffe884 }));
  const faiscas = Array.from({ length: FAISCAS }, () => new THREE.Mesh(geometriaDaFaisca, materialDaFaisca));
  anel.renderOrder = 1;
  for (const peca of [anel, ...faiscas]) {
    peca.visible = false;
    cena.add(peca);
  }
  let forca = 0;
  let clarao = 0;

  function pintar(quanto) {
    for (const { cor, normal } of peles) cor.lerpColors(normal, COR_DO_BRILHO, Math.min(1, quanto * FORCA_NA_PELE));
    for (const { cor, normal } of contornos) cor.lerpColors(normal, COR_DO_CONTORNO_BRILHANDO, Math.min(1, quanto));
  }
  return {
    // Um golpe quicou nele: clarão
    piscar() {
      clarao = 1;
    },
    apagar() {
      forca = 0;
      clarao = 0;
      pintar(0);
      anel.visible = false;
      for (const faisca of faiscas) faisca.visible = false;
    },
    // estaBrilhando: invencível e à mostra
    atualizar(chefe, segundos, estaBrilhando) {
      const antes = forca + clarao;
      forca += ((estaBrilhando ? 1 : 0) - forca) * (1 - Math.exp(-RAPIDEZ_PARA_ACENDER * segundos));
      if (!estaBrilhando && forca < 0.02) forca = 0;
      clarao = Math.max(0, clarao - segundos / TEMPO_DO_CLARAO);
      const tempo = chefe.tempoVivo;
      const pulso = 0.8 + 0.2 * Math.sin(tempo * PULSOS);
      if (antes > 0 || forca > 0) pintar(forca * pulso + clarao);
      const apareceEmVolta = forca > 0.05 && chefe.modelo.visible && !chefe.estaEscondido;
      anel.visible = apareceEmVolta;
      if (apareceEmVolta) {
        anel.position.set(chefe.x, chefe.y + 0.08, chefe.z);
        anel.scale.setScalar(ficha.raio * (1.35 + 0.12 * Math.sin(tempo * PULSOS) + clarao * 0.5));
        anel.material.opacity = 0.7 * forca * pulso;
      }
      faiscas.forEach((faisca, i) => {
        faisca.visible = apareceEmVolta;
        if (!apareceEmVolta) return;
        const subida = (tempo * 0.55 + i / FAISCAS) % 1;
        const angulo = i * 2.4 + tempo * 0.7;
        const longe = ficha.raio * (1.25 - subida * 0.25);
        faisca.position.set(chefe.x + Math.sin(angulo) * longe, chefe.y + 0.1 + subida * ficha.alturaDasEstrelas, chefe.z + Math.cos(angulo) * longe);
        faisca.scale.setScalar(Math.max(0.01, Math.sin(subida * Math.PI) * 1.3 * forca));
        faisca.rotation.y = tempo * 4 + i;
      });
    },
  };
}
