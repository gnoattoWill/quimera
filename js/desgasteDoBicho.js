// Desgaste do bicho na mão (versão 1.0.14, pedido do dono: "cada mob dura 9 golpes; quanto mais
// perto do limite, mais vermelho e tremendo o mob fica, e ele explode se usar até o final").
// Só o visual fica aqui; quem conta os golpes e faz explodir é o mobPego.js.
// - Vermelho: os materiais dos mobs são divididos entre todos os mobs iguais (economia). Para
//   pintar só o bicho da mão, ele ganha uma cópia própria dos materiais na PRIMEIRA vez que é
//   pego (guardada nele, nunca recriada) e a usa só enquanto está na mão. A cor do material vai
//   do normal até vermelho, e o brilho próprio (emissive) acende vermelho por cima.
// - Pele pintada (peixeDesenho.js e bichoPintado.js): a cor vem de uma pintura, e azul vezes vermelho dá preto. A
//   cópia brilha com a mesma pintura em cinza claro (map.userData.pinturaDoDesgaste): o vermelho aparece
//   por igual e as escamas continuam visíveis. Só quem tem essa pintura entra; os rostos ficam de fora.
// - Tremida: o modelo treme em volta do lugar dele, mais forte perto do fim.
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const COR_DO_DESGASTE = new THREE.Color(0xe01400);
const COR_DO_BRILHO_DO_DESGASTE = new THREE.Color(0x801000);
const COR_DO_BRILHO_DA_PELE_PINTADA = new THREE.Color(0xff1800);
const FORCA_DO_BRILHO_DA_PELE_PINTADA = 0.8; // no último golpe
const FORCA_DO_BRILHO_DA_PELE_AZUL = 2; // a arraia: a pele tem tão pouco vermelho que o brilho faz tudo sozinho
const TREMIDA_MAXIMA = 0.07; // metros, no último golpe
const VELOCIDADE_DA_TREMIDA = 48; // radianos por segundo
const PISCADAS_NO_FIM = 9; // por segundo, no último golpe (o vermelho pulsa)
// ========================================

// Quanto a pele precisa brilhar no fim: a que tem pouco vermelho (média da pintura) precisa de mais. A conta é feita
// uma vez para cada pintura
function medirForcaDoBrilho(pintura) {
  if (pintura.userData.forcaDoDesgaste === undefined) {
    const { data } = pintura.image;
    let vermelho = 0;
    let azul = 0;
    for (let i = 0; i < data.length; i += 64) { // um pixel a cada 16 basta
      vermelho += data[i];
      azul += data[i + 2];
    }
    const ehAzul = THREE.MathUtils.smoothstep(azul / Math.max(1, vermelho), 1.4, 1.65);
    pintura.userData.forcaDoDesgaste = THREE.MathUtils.lerp(FORCA_DO_BRILHO_DA_PELE_PINTADA, FORCA_DO_BRILHO_DA_PELE_AZUL, ehAzul);
  }
  return pintura.userData.forcaDoDesgaste;
}

// Troca os materiais do bicho pelas cópias dele (cria as cópias só na primeira vez)
function ligarMateriaisProprios(mob) {
  if (!mob.materiaisDoDesgaste) {
    mob.materiaisDoDesgaste = [];
    mob.modelo.traverse((objeto) => {
      const material = objeto.material;
      // Só o que tem brilho próprio e não é desenho (rosto): o contorno e as estrelas ficam iguais
      if (!objeto.isMesh || !material || Array.isArray(material) || !material.emissive) return;
      const pinturaDoDesgaste = material.map?.userData.pinturaDoDesgaste ?? null;
      if (material.emissiveMap && !pinturaDoDesgaste) return;
      const copia = material.clone();
      // O clone não leva a mudança do shader (curvatura do mundo): copia ela também
      copia.onBeforeCompile = material.onBeforeCompile;
      copia.customProgramCacheKey = material.customProgramCacheKey;
      copia.defines = { ...material.defines }; // o mesmo programa já compilado: não trava ao pegar
      if (pinturaDoDesgaste) copia.emissiveMap = pinturaDoDesgaste;
      mob.materiaisDoDesgaste.push({
        malha: objeto, original: material, copia, brilhoOriginal: material.emissive.clone(), corOriginal: material.color.clone(),
        ehPelePintada: Boolean(pinturaDoDesgaste), forcaOriginal: material.emissiveIntensity,
        forcaFinal: pinturaDoDesgaste ? medirForcaDoBrilho(material.map) : 0,
      });
    });
  }
  for (const troca of mob.materiaisDoDesgaste) troca.malha.material = troca.copia;
  mob.estaComMateriaisProprios = true;
}

// Volta aos materiais divididos (saiu da mão ou explodiu)
export function limparDesgaste(mob) {
  if (!mob.estaComMateriaisProprios) return;
  for (const troca of mob.materiaisDoDesgaste) troca.malha.material = troca.original;
  mob.estaComMateriaisProprios = false;
}

// O bicho vai mudar de pintura (virar raro ou deixar de ser): na próxima vez as cópias são feitas de novo
export function esquecerDesgaste(mob) {
  limparDesgaste(mob);
  for (const { copia } of mob.materiaisDoDesgaste ?? []) copia.dispose();
  mob.materiaisDoDesgaste = null;
}

// A cada quadro, com o bicho na mão: desgaste de 0 (novo) a 1 (último golpe).
// tempo: segundos correndo (para a tremida e a piscada).
export function mostrarDesgaste(mob, desgaste, tempo) {
  if (desgaste <= 0) {
    limparDesgaste(mob);
    return;
  }
  if (!mob.estaComMateriaisProprios) ligarMateriaisProprios(mob);
  // Mais forte perto do fim; no último golpe, o vermelho pulsa
  let intensidade = Math.pow(desgaste, 1.3);
  if (desgaste >= 1) intensidade = 0.75 + 0.25 * Math.sin(tempo * PISCADAS_NO_FIM * Math.PI * 2);
  for (const troca of mob.materiaisDoDesgaste) {
    troca.copia.color.copy(troca.corOriginal).lerp(COR_DO_DESGASTE, intensidade * 0.9);
    if (troca.ehPelePintada) {
      troca.copia.emissive.copy(troca.brilhoOriginal).lerp(COR_DO_BRILHO_DA_PELE_PINTADA, Math.min(1, intensidade * 4)); // o branco sai logo: senão fica rosado
      troca.copia.color.copy(troca.corOriginal).lerp(COR_DO_DESGASTE, Math.min(1, intensidade * 1.3)); // a barriga clara também avermelha
      troca.copia.emissiveIntensity = THREE.MathUtils.lerp(troca.forcaOriginal, troca.forcaFinal, intensidade);
      continue;
    }
    troca.copia.emissive.copy(troca.brilhoOriginal).lerp(COR_DO_BRILHO_DO_DESGASTE, intensidade * 0.6);
  }
  // Tremida (só o desenho: mob.x e mob.z continuam no lugar certo)
  const tremida = TREMIDA_MAXIMA * desgaste * desgaste;
  mob.modelo.position.x += Math.sin(tempo * VELOCIDADE_DA_TREMIDA) * tremida;
  mob.modelo.position.y += Math.sin(tempo * VELOCIDADE_DA_TREMIDA * 1.3 + 1) * tremida * 0.5;
  mob.modelo.position.z += Math.cos(tempo * VELOCIDADE_DA_TREMIDA * 0.9) * tremida;
}
