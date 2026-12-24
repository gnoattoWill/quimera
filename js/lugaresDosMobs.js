// Onde os bichos ficam (versão 1.0.84, pedido do dono: "os mobs não chegarem perto uns dos outros
// nem dos chefes e se espalharem melhor pelo mapa").
// A ilha tem uma lista fixa de lugares: o meio e três voltas em redor. Quem precisa de um lugar
// (nascer, ou esperar a vez de atacar: mobs.js) ganha o que está mais longe dos outros bichos, do
// jogador e do chefe. Lugares na água ou dentro de uma pedra não valem (terreno.js).
import { ehLivre } from './terreno.js';

// ===== Valores para ajustar testando =====
const VOLTAS = [{ raio: 3, lugares: 5 }, { raio: 5.6, lugares: 9 }, { raio: 8.2, lugares: 13 }]; // metros do meio da ilha
const DISTANCIA_DO_JOGADOR = 3.2; // metros: ninguém escolhe um lugar mais perto dele que isto
export const FOLGA_ATE_O_CHEFE = 1.4; // metros entre o corpo do bicho e o do chefe
const SORTE_NA_ESCOLHA = 1.2; // metros: a nota varia, para não repetir sempre os mesmos lugares
const LONGE_DEMAIS = 6; // metros: daqui para cima dá na mesma
// ========================================

const LUGARES = [{ x: 0, z: 0 }];
for (const { raio, lugares } of VOLTAS) {
  for (let i = 0; i < lugares; i++) {
    const angulo = (i / lugares) * Math.PI * 2 + raio; // cada volta começa num ângulo
    LUGARES.push({ x: Math.sin(angulo) * raio, z: Math.cos(angulo) * raio });
  }
}

// O chefe conta como obstáculo? (não: escondido no buraco ou na lama, derrotado, fora da luta)
export const chefeOcupaLugar = (chefe) => Boolean(chefe?.estaLutando && !chefe.estaEscondido && !chefe.foiDerrotado);

// Escreve o melhor lugar em "saida" ({ x, z }) e o devolve. ocupados: lista de { x, z }.
// Sem nenhum lugar bom, fica o mais longe do jogador.
export function escolherLugarNaIlha(centro, jogador, chefe, ocupados, saida) {
  let melhorNota = -Infinity;
  for (const lugar of LUGARES) {
    const x = centro.x + lugar.x;
    const z = centro.z + lugar.z;
    if (!ehLivre(x, z)) continue;
    const ateOJogador = Math.hypot(x - jogador.x, z - jogador.z);
    let folga = Math.min(LONGE_DEMAIS, ateOJogador);
    for (const outro of ocupados) folga = Math.min(folga, Math.hypot(x - outro.x, z - outro.z));
    let nota = folga + Math.random() * SORTE_NA_ESCOLHA;
    if (ateOJogador < DISTANCIA_DO_JOGADOR) nota -= 20 - ateOJogador;
    if (chefeOcupaLugar(chefe)) {
      const ateOChefe = Math.hypot(x - chefe.x, z - chefe.z) - chefe.raio;
      if (ateOChefe < FOLGA_ATE_O_CHEFE + 1) nota -= 20 - ateOChefe;
    }
    if (nota <= melhorNota) continue;
    melhorNota = nota;
    saida.x = x;
    saida.z = z;
  }
  return saida;
}
