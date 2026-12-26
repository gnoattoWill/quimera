// Os dois ataques de tiros da Tamarutaca (versão 1.1.21, pedido do dono: "ter apenas 4 ataques", dois deles bullet
// hell). Os tiros são ondas de choque (ondaDeChoque.js) que saem das luvas:
//
// Golpe           | Como é                                                              | Como se escapa
// RAJADA DE SOCOS | soca o ar varrendo de um lado para o outro; um soco, uma onda        | entre as ondas, ou pulando
// ESTOURO         | bate as duas luvas no chão; sai uma roda de ondas para todo lado    | pelos vãos, que trocam a cada batida
//
// Valem desde a 1ª fase; nas outras, têm mais socos e mais batidas.
// Os dois golpes físicos (investida e um-dois) estão em tamarutaca.js.
import { mudarDeEstadoDoChefe, medirAteOJogador, virarChefePara, andarComChefe } from './chefes.js';
import { virarRostoNoGolpe } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_DA_LUVA = 1.5; // metros do centro dela
const LUVA_PARA_O_LADO = 0.32;
const VELOCIDADE_DE_VIRAR = 4; // radianos por segundo, no aviso
const VELOCIDADE_DE_GIRAR_SOCANDO = 16;
// Listas: uma para cada fase. As velocidades (m/s) ainda são multiplicadas pelo ritmo dos chefes (projeteis.js)
const RAJADA = {
  aviso: 0.75, varridas: [2, 3, 4], socosPorVarrida: 7, abertura: 1.15, intervalo: 0.21, velocidade: 3.8,
  bracoEsticado: 0.65, // parte do intervalo entre dois socos
  andar: 0.9, distanciaParaAndar: 3, descanso: 0.15,
};
const ESTOURO = {
  aviso: 0.8, batidas: [1, 2, 3], ondas: 10, velocidade: 3.4, distancia: 1.2,
  erguer: 0.5, bater: 0.12, noChao: 0.35, // segundos: entre uma batida e outra ela ergue as luvas de novo
};
// ========================================

const lerDaFase = (lista, chefe) => lista[Math.min(chefe.fase, lista.length) - 1];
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
    Object.assign(chefe.dados, { socos: 0, total: lerDaFase(RAJADA.varridas, chefe) * RAJADA.socosPorVarrida, varrida: -1, meio: 0, lado: Math.random() < 0.5 ? -1 : 1 });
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

function baterNoChao(chefe) {
  const { dados, contexto: { projeteis, efeitos } } = chefe;
  // A 1ª roda tem uma onda bem na direção do jogador; a seguinte sai pelos vãos dela
  const angulo = dados.meio + (dados.batidas % 2) * (Math.PI / ESTOURO.ondas);
  projeteis.soltarRoda('ondaDeChoque', chefe.x, chefe.z, ESTOURO.ondas, ESTOURO.velocidade, angulo, ESTOURO.distancia);
  dados.batidas += 1;
  efeitos.terremoto();
  efeitos.tremer(0.4);
  efeitos.ondaNoChao(chefe.x, 0, chefe.z);
}

export const criarEstouro = ({ lerProximo }) => ({
  nome: 'estouro',
  entrar(chefe) {
    Object.assign(chefe.dados, { batidas: 0, total: lerDaFase(ESTOURO.batidas, chefe), meio: 0, desdeQue: 0 });
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe, segundos) {
    const { dados } = chefe;
    const tempo = chefe.tempoNoEstado - dados.desdeQue; // desta batida
    const erguer = dados.jaErgueu ? ESTOURO.erguer : ESTOURO.aviso;
    if (tempo < erguer) {
      virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
      chefe.poseAlvo.avisoEstouro = 1;
      chefe.poseAlvo.tremor = tempo > erguer * 0.5 ? 1 : 0;
      return;
    }
    chefe.poseAlvo.estouro = 1;
    if (tempo >= erguer + ESTOURO.bater && !dados.bateu) {
      dados.bateu = true;
      if (dados.batidas === 0) dados.meio = medirAteOJogador(chefe).angulo;
      baterNoChao(chefe);
    }
    if (tempo < erguer + ESTOURO.bater + ESTOURO.noChao) return;
    if (dados.batidas >= dados.total) {
      mudarDeEstadoDoChefe(chefe, lerProximo());
      return;
    }
    dados.desdeQue = chefe.tempoNoEstado;
    dados.jaErgueu = true;
    dados.bateu = false;
  },
});
