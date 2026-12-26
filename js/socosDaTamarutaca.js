// O ataque de tiros da Tamarutaca: a RAJADA DE SOCOS (versão 1.1.21, pedido do dono; o outro, o estouro, saiu na 1.1.22).
// Soca o ar varrendo de um lado para o outro, e cada soco solta uma onda de choque (ondaDeChoque.js). Escapa quem passa
// entre as ondas ou pula. Nas outras fases, tem mais socos.
// Os dois golpes físicos (investida e um-dois) estão em tamarutaca.js.
import { mudarDeEstadoDoChefe, medirAteOJogador, virarChefePara, andarComChefe } from './chefes.js';
import { virarRostoNoGolpe } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_DA_LUVA = 1.5; // metros do centro dela
const LUVA_PARA_O_LADO = 0.32;
const VELOCIDADE_DE_VIRAR = 4; // radianos por segundo, no aviso
const VELOCIDADE_DE_GIRAR_SOCANDO = 16;
// varridas: uma para cada fase. A velocidade (m/s) ainda é multiplicada pelo ritmo dos chefes (projeteis.js)
const RAJADA = {
  aviso: 0.75, varridas: [2, 3, 4], socosPorVarrida: 7, abertura: 1.15, intervalo: 0.21,
  velocidade: 5.8, // (3,8 na 1.1.21; pedido do dono: mais rápidas)
  bracoEsticado: 0.65, // parte do intervalo entre dois socos
  andar: 0.9, distanciaParaAndar: 3, descanso: 0.15,
};
// ========================================

const lerLado = (indiceDoSoco) => (indiceDoSoco % 2 ? 1 : -1); // -1 = a luva grande, que começa

function soltarSoco(chefe, lado) {
  const { projeteis, efeitos } = chefe.contexto;
  const frenteX = Math.sin(chefe.angulo);
  const frenteZ = Math.cos(chefe.angulo);
  const x = chefe.x + frenteX * DISTANCIA_DA_LUVA + frenteZ * lado * LUVA_PARA_O_LADO;
  const z = chefe.z + frenteZ * DISTANCIA_DA_LUVA - frenteX * lado * LUVA_PARA_O_LADO;
  projeteis.soltar('ondaDeChoque', x, z, chefe.angulo, RAJADA.velocidade);
  virarRostoNoGolpe(chefe, -lado); // a cara acompanha o ombro que vai para a frente
  efeitos.projeteis();
  efeitos.tremer(0.06);
}

// Cada varrida começa em volta de onde o jogador está naquela hora
function comecarVarrida(chefe, varrida) {
  const { dados } = chefe;
  dados.varrida = varrida;
  dados.meio = medirAteOJogador(chefe).angulo;
  dados.lado = -dados.lado;
}

export const criarRajadaDeSocos = ({ lerProximo }) => ({
  nome: 'rajadaDeSocos',
  entrar(chefe) {
    Object.assign(chefe.dados, { socos: 0, total: RAJADA.varridas[chefe.fase - 1] * RAJADA.socosPorVarrida, varrida: -1, meio: 0, lado: Math.random() < 0.5 ? -1 : 1 });
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe, segundos) {
    const { dados } = chefe;
    const tempo = chefe.tempoNoEstado - RAJADA.aviso;
    const ateOJogador = medirAteOJogador(chefe);
    if (tempo < 0) {
      virarChefePara(chefe, ateOJogador.angulo, VELOCIDADE_DE_VIRAR, segundos);
      chefe.poseAlvo.avisoRajada = 1;
      chefe.poseAlvo.tremor = 1;
      return;
    }
    if (ateOJogador.distancia > RAJADA.distanciaParaAndar) andarComChefe(chefe, ateOJogador.direcaoX, ateOJogador.direcaoZ, RAJADA.andar * segundos);
    if (dados.socos < dados.total) {
      const varrida = Math.floor(dados.socos / RAJADA.socosPorVarrida);
      if (varrida !== dados.varrida) comecarVarrida(chefe, varrida);
      const fracao = (dados.socos % RAJADA.socosPorVarrida) / (RAJADA.socosPorVarrida - 1);
      const angulo = dados.meio + dados.lado * (fracao * 2 - 1) * RAJADA.abertura;
      virarChefePara(chefe, angulo, VELOCIDADE_DE_GIRAR_SOCANDO, segundos);
      if (tempo >= (dados.socos + 0.5) * RAJADA.intervalo) {
        chefe.angulo = angulo;
        soltarSoco(chefe, lerLado(dados.socos));
        dados.socos += 1;
      }
    }
    // O braço da vez estica; antes do próximo soco, recolhe
    const desdeOSoco = tempo - (dados.socos - 0.5) * RAJADA.intervalo;
    if (dados.socos > 0 && desdeOSoco < RAJADA.intervalo * RAJADA.bracoEsticado) chefe.poseAlvo[lerLado(dados.socos - 1) < 0 ? 'socoA' : 'socoB'] = 1;
    if (tempo >= dados.total * RAJADA.intervalo + RAJADA.descanso) mudarDeEstadoDoChefe(chefe, lerProximo());
  },
});
