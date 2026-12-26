// Os socos da Tamarutaca (versão 1.0.66, pedido do dono: tiros "da mesma aparência que o soco-canhão",
// "como se cada bullet fosse a tamarutaca que socou"). A regra: UM SOCO, UMA ONDA. Cada tiro dela é uma
// onda de choque que corre rente ao chão (ondaDeChoque.js; de areia até a versão 1.1.18), saindo da luva que bateu,
// na direção em que ela olha. Nada sai em leque ou em roda de uma vez.
//
// Golpe                      | Socos                                                        | Como se escapa
// PAREDÃO (fase 2)           | monta um muro em volta dela, onda por onda, e o empurra      | pelo buraco do muro
// TEMPORAL DE SOCOS (fase 3) | varre a ilha de um lado para o outro e volta, sem parar      | entre as ondas, ou pulando
// (os do um-dois, do soco-canhão, da investida e do terremoto estão em tamarutaca.js)
import { mudarDeEstadoDoChefe, medirAteOJogador, virarChefePara, andarComChefe } from './chefes.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { virarRostoNoGolpe } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
export const VELOCIDADE_DA_ONDINHA = 4; // m/s (projeteis.js ainda multiplica pelo ritmo dos chefes)
const DISTANCIA_DA_LUVA = 1.3; // metros do centro dela
const LUVA_PARA_O_LADO = 0.32;
const VELOCIDADE_DE_GIRAR_SOCANDO = 16; // radianos por segundo
const TEMPO_DO_BRACO_ESTICADO = 0.65; // parte do intervalo entre dois socos
const PAREDAO = {
  aviso: 0.8, muros: 3, lugares: 11, entreOndas: 0.27, larguraDoBuraco: 2, // em radianos e em ondas
  distancia: 1.9, intervalo: 0.13, esperaDoEmpurrao: 0.4, entreMuros: 0.75, velocidade: 3.2,
};
const TEMPORAL = {
  aviso: 0.9, varridas: 3, socosPorVarrida: 8, abertura: 1.15, intervalo: 0.21, velocidade: 3.6, andar: 0.9, descanso: 0.5,
};
// ========================================

// O soco sai: a onda nasce na luva. lado: -1 = a luva grande, 1 = a outra
export function soltarOndaDoSoco(chefe, lado, velocidade = VELOCIDADE_DA_ONDINHA) {
  const { projeteis, efeitos } = chefe.contexto;
  const frenteX = Math.sin(chefe.angulo);
  const frenteZ = Math.cos(chefe.angulo);
  const x = chefe.x + frenteX * DISTANCIA_DA_LUVA + frenteZ * lado * LUVA_PARA_O_LADO;
  const z = chefe.z + frenteZ * DISTANCIA_DA_LUVA - frenteX * lado * LUVA_PARA_O_LADO;
  projeteis.soltar('ondaDeChoque', x, z, chefe.angulo, velocidade);
  virarRostoNoGolpe(chefe, -lado); // a cara acompanha o ombro que vai para a frente
  efeitos.projeteis();
  efeitos.poeira(x, 0.2, z, 0.45);
  efeitos.tremer(0.06);
}
// O braço da vez estica para o chão; antes do próximo soco, recolhe
function posarSoco(chefe, socosDados, tempoDesdeOSoco, intervalo) {
  if (socosDados === 0 || tempoDesdeOSoco > intervalo * TEMPO_DO_BRACO_ESTICADO) return;
  chefe.poseAlvo[lerLado(socosDados - 1) < 0 ? 'socoNoChaoA' : 'socoNoChaoB'] = 1;
}
const lerLado = (indiceDoSoco) => (indiceDoSoco % 2 ? 1 : -1); // começa com a luva grande

// Um estado com vários socos seguidos, um a cada "intervalo".
// medirAngulo(chefe, indice): para onde vai cada soco; sem ele, no jogador (gira devagar: dá para sair)
// posarAviso, aviso: a postura antes do primeiro
export function criarSerieDeSocos({ nome, lerTotal, intervalo, velocidade, aviso = 0, posarAviso, preparar, medirAngulo, aCadaQuadro, descanso = 0.1, lerProximo }) {
  return {
    nome,
    entrar(chefe) {
      chefe.dados.batidas = 0;
      chefe.dados.total = lerTotal(chefe);
      if (aviso > 0) chefe.contexto.efeitos.ronco();
      preparar?.(chefe);
    },
    atualizar(chefe, segundos) {
      const { dados } = chefe;
      const tempo = chefe.tempoNoEstado - aviso;
      if (tempo < 0) {
        Object.assign(chefe.poseAlvo, posarAviso);
        virarChefePara(chefe, medirAteOJogador(chefe).angulo, 4, segundos);
        return;
      }
      aCadaQuadro?.(chefe, segundos);
      const faltaSocar = dados.batidas < dados.total;
      if (faltaSocar) {
        const angulo = medirAngulo ? medirAngulo(chefe, dados.batidas) : medirAteOJogador(chefe).angulo;
        virarChefePara(chefe, angulo, medirAngulo ? VELOCIDADE_DE_GIRAR_SOCANDO : 5, segundos);
        if (tempo >= (dados.batidas + 0.5) * intervalo) {
          if (medirAngulo) chefe.angulo = angulo;
          soltarOndaDoSoco(chefe, lerLado(dados.batidas), velocidade);
          dados.batidas += 1;
        }
      }
      posarSoco(chefe, dados.batidas, tempo - (dados.batidas - 0.5) * intervalo, intervalo);
      if (tempo >= dados.total * intervalo + descanso) mudarDeEstadoDoChefe(chefe, lerProximo(chefe));
    },
  };
}

// Paredão: cada soco ergue um pedaço do muro, que espera parado; o último golpe empurra todos juntos
export const criarParedao = ({ lerProximo }) => {
  const DURACAO_DE_CADA_MURO = (PAREDAO.lugares - PAREDAO.larguraDoBuraco) * PAREDAO.intervalo + PAREDAO.esperaDoEmpurrao + PAREDAO.entreMuros;
  function comecarMuro(chefe) {
    const { dados } = chefe;
    dados.batidas = 0;
    dados.empurrou = false;
    dados.meio = medirAteOJogador(chefe).angulo;
    // O buraco fica perto do jogador, um muro para cada lado dele: sempre dá tempo de chegar
    dados.lado = -dados.lado;
    dados.buraco = Math.floor(PAREDAO.lugares / 2) + (dados.lado > 0 ? 1 : -PAREDAO.larguraDoBuraco);
  }
  return {
    nome: 'paredao',
    entrar(chefe) {
      Object.assign(chefe.dados, { muro: -1, batidas: 0, lado: Math.random() < 0.5 ? -1 : 1 });
      chefe.contexto.efeitos.ronco();
    },
    atualizar(chefe, segundos) {
      const { dados, contexto: { projeteis, efeitos, centroDaIlha } } = chefe;
      const tempo = chefe.tempoNoEstado - PAREDAO.aviso;
      if (tempo < 0) {
        virarChefePara(chefe, medirAteOJogador(chefe).angulo, 4, segundos);
        chefe.poseAlvo.avisoParedao = 1;
        chefe.poseAlvo.tremor = 1;
        return;
      }
      const muro = Math.floor(tempo / DURACAO_DE_CADA_MURO);
      if (muro >= PAREDAO.muros) {
        mudarDeEstadoDoChefe(chefe, lerProximo(chefe));
        return;
      }
      if (muro !== dados.muro) {
        dados.muro = muro;
        comecarMuro(chefe);
      }
      const tempoDoMuro = tempo - muro * DURACAO_DE_CADA_MURO;
      const total = PAREDAO.lugares - PAREDAO.larguraDoBuraco;
      if (dados.batidas < total) {
        const lugar = dados.batidas < dados.buraco ? dados.batidas : dados.batidas + PAREDAO.larguraDoBuraco; // pula o buraco
        const angulo = dados.meio + (lugar - (PAREDAO.lugares - 1) / 2) * PAREDAO.entreOndas;
        virarChefePara(chefe, angulo, VELOCIDADE_DE_GIRAR_SOCANDO, segundos);
        if (tempoDoMuro >= (dados.batidas + 0.5) * PAREDAO.intervalo) {
          chefe.angulo = angulo;
          const x = chefe.x + Math.sin(angulo) * PAREDAO.distancia;
          const z = chefe.z + Math.cos(angulo) * PAREDAO.distancia;
          if (Math.hypot(x - centroDaIlha.x, z - centroDaIlha.z) < RAIO_DA_ILHA) projeteis.soltarParado('ondaDeChoque', x, z, angulo, PAREDAO.velocidade);
          efeitos.projeteis();
          efeitos.tremer(0.05);
          dados.batidas += 1;
        }
        posarSoco(chefe, dados.batidas, tempoDoMuro - (dados.batidas - 0.5) * PAREDAO.intervalo, PAREDAO.intervalo);
        return;
      }
      // Muro pronto: vira para o meio, ergue as luvas e empurra
      virarChefePara(chefe, dados.meio, VELOCIDADE_DE_GIRAR_SOCANDO, segundos);
      if (tempoDoMuro < total * PAREDAO.intervalo + PAREDAO.esperaDoEmpurrao) {
        chefe.poseAlvo.avisoParedao = 1;
        return;
      }
      chefe.poseAlvo.terremoto = 1;
      if (dados.empurrou) return;
      dados.empurrou = true;
      projeteis.empurrarParados('ondaDeChoque');
      efeitos.soco();
      efeitos.tremer(0.28);
    },
  };
};

// Temporal de socos: varre de um lado para o outro; cada varrida começa em volta de onde o jogador está
export const criarTemporalDeSocos = ({ lerProximo }) => criarSerieDeSocos({
  nome: 'temporalDeSocos', aviso: TEMPORAL.aviso, posarAviso: { avisoTemporal: 1, tremor: 1 },
  lerTotal: () => TEMPORAL.varridas * TEMPORAL.socosPorVarrida, intervalo: TEMPORAL.intervalo, velocidade: TEMPORAL.velocidade, descanso: TEMPORAL.descanso,
  preparar(chefe) {
    Object.assign(chefe.dados, { varrida: -1, meio: 0, lado: Math.random() < 0.5 ? -1 : 1 });
  },
  medirAngulo(chefe, indice) {
    const { dados } = chefe;
    const varrida = Math.floor(indice / TEMPORAL.socosPorVarrida);
    if (varrida !== dados.varrida) {
      dados.varrida = varrida;
      dados.meio = medirAteOJogador(chefe).angulo;
      dados.lado = -dados.lado;
    }
    const fracao = (indice % TEMPORAL.socosPorVarrida) / (TEMPORAL.socosPorVarrida - 1);
    return dados.meio + dados.lado * (fracao * 2 - 1) * TEMPORAL.abertura;
  },
  aCadaQuadro(chefe, segundos) {
    const ateOJogador = medirAteOJogador(chefe);
    if (ateOJogador.distancia > 3) andarComChefe(chefe, ateOJogador.direcaoX, ateOJogador.direcaoZ, TEMPORAL.andar * segundos);
  },
  lerProximo,
});
