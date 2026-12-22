// Os grandes desenhos de tiros da fase final de cada chefe (versão 1.0.50, pedido do dono: "faça
// mais elementos de bullet hell no jogo"). Um por chefe, com o tiro dele (projeteis.js):
//
// Chefe      | Desenho                                                             | Como se escapa
// Tamarutaca | PAREDÃO: muros de poeira que varrem a ilha                          | pelo buraco do muro
// Moreia     | FLOR DE BRASAS: pétalas que se abrem para os dois lados             | entre as pétalas
// Peixe-leão | ANEL QUE FECHA: um círculo de espinhos em volta do jogador          | pela saída do círculo
// Foca       | FLOCO DE NEVE: 6 braços com pontas, cada floco nos vãos do anterior | entre os braços
// Tamboril   | ESPIRAIS CRUZADAS: vaga-lumes girando para os dois lados            | nos losangos
// Crocodilo  | GÊISERES DE LAMA: cada poça estoura uma roda, uma depois da outra   | longe das poças
// Kraken     | CORTINAS: filas de nanquim que cruzam o convés dos dois lados       | andando entre as filas
//
// O primeiro ataque depois da fúria é sempre o desenho; depois ele volta de vez em quando. Todos
// têm aviso, vãos e tiros lentos (ROGUELITE.md, 4.0), e um bicho jogado estoura os que estão na tela.
import { mudarDeEstadoDoChefe, medirAteOJogador, virarChefePara } from './chefes.js';
import { RAIO_DA_ILHA } from './ilhas.js';

// ===== Valores para ajustar testando =====
const CHANCE_DO_DESENHO = 0.35; // a cada ataque da fase final (nunca duas vezes seguidas)
const VELOCIDADE_DE_VIRAR = 3; // radianos por segundo, no aviso
const BEIRA = RAIO_DA_ILHA + 0.6; // metros: até onde um tiro pode nascer
const PAREDAO = { velocidade: 2.8, entreTiros: 1, meioDoVao: 1.35, desvioDoVao: 2 };
const FLOR = { petalas: 6, velocidade: 2.5, curva: 0.42 };
const ANEL = { tiros: 18, raio: 4.6, velocidade: 1.55, meiaSaida: 0.62 };
const FLOCO = { bracos: 6, velocidade: 2.9 };
const CRUZADAS = { bracos: 2, velocidade: 2.3, giro: 0.3 };
const GEISER = { tiros: 7, velocidade: 2.3, longeDoJogador: 2 };
const CORTINAS = { velocidade: 2.5, faixasDaEsquerda: [-4.8, -1.6, 1.6, 4.8], faixasDaDireita: [-3.2, 0, 3.2], balanco: 0.8 };
// ========================================

const sortearLado = () => (Math.random() < 0.5 ? -1 : 1);
const medirDistancia = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Hora do desenho? (perguntar uma vez a cada escolha de ataque da fase final)
export function ehHoraDoDesenho(chefe) {
  const vaiDesenhar = !chefe.jaDesenhou || (!chefe.acabouDeDesenhar && Math.random() < CHANCE_DO_DESENHO);
  chefe.jaDesenhou = true;
  chefe.acabouDeDesenhar = vaiDesenhar;
  return vaiDesenhar;
}

// Um estado só: o aviso e, depois, "vezes" batidas a cada "intervalo" segundos.
// opcoes: { nome, aviso, vezes, intervalo, descanso, preparar?(chefe), soltar(chefe, vez),
//   avisar?(chefe, fracao), aCadaQuadro?(chefe, segundos) (depois do aviso), posarAviso,
//   posar (a pose, ou uma função que a escreve em chefe.poseAlvo), lerProximo() }
export function criarEstadoDoDesenho({ nome, aviso, vezes, intervalo, descanso = 0.6, preparar, avisar, aCadaQuadro, soltar }, { posarAviso, posar, lerProximo }) {
  return {
    nome,
    entrar(chefe) {
      chefe.dados.batidas = 0;
      chefe.contexto.efeitos.ronco();
      preparar?.(chefe);
    },
    atualizar(chefe, segundos) {
      const { dados } = chefe;
      const tempo = chefe.tempoNoEstado - aviso;
      if (tempo < 0) {
        virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
        Object.assign(chefe.poseAlvo, posarAviso);
        chefe.poseAlvo.tremor = chefe.tempoNoEstado > aviso * 0.5 ? 1 : 0;
        avisar?.(chefe, chefe.tempoNoEstado / aviso);
        return;
      }
      if (typeof posar === 'function') posar(chefe);
      else Object.assign(chefe.poseAlvo, posar);
      aCadaQuadro?.(chefe, segundos);
      if (dados.batidas < vezes && tempo >= dados.batidas * intervalo) {
        soltar(chefe, dados.batidas);
        dados.batidas += 1;
      }
      if (tempo >= (vezes - 1) * intervalo + descanso) mudarDeEstadoDoChefe(chefe, lerProximo());
    },
  };
}
// O barulho e o tranco de cada batida
function baterNoChao(chefe, tremor = 0.12) {
  const { efeitos } = chefe.contexto;
  efeitos.projeteis();
  efeitos.tremer(tremor);
}

// ----- Tamarutaca: muros de poeira com um buraco -----
export const criarParedao = (poses) => criarEstadoDoDesenho({
  nome: 'paredao', aviso: 0.9, vezes: 4, intervalo: 1.3,
  preparar(chefe) {
    chefe.dados.lado = sortearLado();
  },
  soltar(chefe, vez) {
    const { projeteis, efeitos, posicaoDoJogador, centroDaIlha } = chefe.contexto;
    const { dados } = chefe;
    if (vez === 0) dados.angulo = chefe.angulo; // todos os muros vão para o mesmo lado
    const frenteX = Math.sin(dados.angulo);
    const frenteZ = Math.cos(dados.angulo);
    // O buraco fica perto do jogador, um muro para cada lado: sempre dá tempo de chegar nele
    dados.lado = -dados.lado;
    const medirDeLado = (ponto) => (ponto.x - chefe.x) * frenteZ - (ponto.z - chefe.z) * frenteX;
    const meio = medirDeLado(centroDaIlha);
    const maximo = RAIO_DA_ILHA * 0.6;
    const vao = Math.min(meio + maximo, Math.max(meio - maximo, medirDeLado(posicaoDoJogador) + dados.lado * PAREDAO.desvioDoVao));
    for (let deLado = vao - 20 * PAREDAO.entreTiros; deLado <= vao + 20 * PAREDAO.entreTiros; deLado += PAREDAO.entreTiros) {
      if (Math.abs(deLado - vao) < PAREDAO.meioDoVao) continue;
      const x = chefe.x + frenteZ * deLado;
      const z = chefe.z - frenteX * deLado;
      if (Math.hypot(x - centroDaIlha.x, z - centroDaIlha.z) < BEIRA) projeteis.soltar('poeira', x, z, dados.angulo, PAREDAO.velocidade);
    }
    efeitos.soco();
    efeitos.poeira(chefe.x + frenteX, 0.2, chefe.z + frenteZ, 1.2);
    baterNoChao(chefe, 0.25);
  },
}, poses);

// ----- Moreia: pétalas que se abrem para os dois lados -----
export const criarFlorDeBrasas = (poses) => criarEstadoDoDesenho({
  nome: 'florDeBrasas', aviso: 0.7, vezes: 5, intervalo: 0.65, descanso: 0.9,
  soltar(chefe, vez) {
    const giro = chefe.angulo + (vez % 2 ? 0 : Math.PI / FLOR.petalas);
    for (const lado of [-1, 1]) chefe.contexto.projeteis.soltarRoda('brasa', chefe.x, chefe.z, FLOR.petalas, FLOR.velocidade, giro, 0.6, lado * FLOR.curva);
    baterNoChao(chefe, 0.08);
  },
}, poses);

// ----- Peixe-leão: o círculo em volta do jogador, com uma saída -----
export const criarAnelQueFecha = (poses) => criarEstadoDoDesenho({
  nome: 'anelQueFecha', aviso: 0.8, vezes: 3, intervalo: 1.7, descanso: 1,
  preparar(chefe) {
    // A primeira saída fica virada para o meio da ilha (nunca para o mar)
    const { posicaoDoJogador, centroDaIlha } = chefe.contexto;
    chefe.dados.saida = Math.atan2(centroDaIlha.x - posicaoDoJogador.x, centroDaIlha.z - posicaoDoJogador.z);
    chefe.dados.lado = sortearLado();
  },
  soltar(chefe, vez) {
    const { projeteis, efeitos, posicaoDoJogador, centroDaIlha } = chefe.contexto;
    const { dados } = chefe;
    if (vez > 0) dados.saida += dados.lado * (1.1 + Math.random() * 0.7);
    for (let i = 0; i < ANEL.tiros; i++) {
      const doMeioDaSaida = ((i + 0.5) / ANEL.tiros) * Math.PI * 2;
      if (Math.min(doMeioDaSaida, Math.PI * 2 - doMeioDaSaida) < ANEL.meiaSaida) continue;
      const angulo = dados.saida + doMeioDaSaida;
      const x = posicaoDoJogador.x + Math.sin(angulo) * ANEL.raio;
      const z = posicaoDoJogador.z + Math.cos(angulo) * ANEL.raio;
      if (Math.hypot(x - centroDaIlha.x, z - centroDaIlha.z) < BEIRA) projeteis.soltar('espinho', x, z, angulo + Math.PI, ANEL.velocidade);
    }
    efeitos.espinhos();
    efeitos.tremer(0.1);
  },
}, poses);

// ----- Foca-leopardo: flocos de neve -----
export const criarFlocoDeNeve = (poses) => criarEstadoDoDesenho({
  nome: 'flocoDeNeve', aviso: 0.8, vezes: 3, intervalo: 1.25, descanso: 0.8,
  soltar(chefe, vez) {
    const { projeteis, efeitos } = chefe.contexto;
    const meioVao = Math.PI / FLOCO.bracos;
    const giro = chefe.angulo + (vez % 2 ? 0 : meioVao);
    const soltarPontas = (desvio, parteDaVelocidade) => projeteis.soltarRoda('caco', chefe.x, chefe.z, FLOCO.bracos, FLOCO.velocidade * parteDaVelocidade, giro + desvio, 0.8);
    soltarPontas(0, 1); // cada braço: a ponta, dois galhos e o miolo
    soltarPontas(-0.2, 0.85);
    soltarPontas(0.2, 0.85);
    soltarPontas(0, 0.65);
    efeitos.espinhos();
    efeitos.tremer(0.12);
  },
}, poses);

// ----- Tamboril: duas espirais que se cruzam -----
export const criarEspiraisCruzadas = (poses) => criarEstadoDoDesenho({
  nome: 'espiraisCruzadas', aviso: 0.85, vezes: 14, intervalo: 0.22,
  preparar(chefe) {
    chefe.dados.giro = Math.random() * Math.PI;
  },
  soltar(chefe, vez) {
    for (const lado of [-1, 1]) {
      chefe.contexto.projeteis.soltarRoda('luzinha', chefe.x, chefe.z, CRUZADAS.bracos, CRUZADAS.velocidade, chefe.dados.giro + lado * (vez + 0.5) * CRUZADAS.giro, 0.8);
    }
    if (vez % 3 === 0) baterNoChao(chefe, 0.05);
  },
}, poses);

// ----- Crocodilo-marinho: as poças estouram -----
export const criarGeiseresDeLama = (poses) => criarEstadoDoDesenho({
  nome: 'geiseresDeLama', aviso: 1.1, vezes: 6, intervalo: 0.6, descanso: 0.8,
  preparar(chefe) {
    chefe.dados.primeira = Math.floor(Math.random() * chefe.contexto.pocas.length);
    chefe.dados.avisadas = 0;
  },
  // As poças fumegam, uma por uma
  avisar(chefe, fracao) {
    const { pocas, efeitos } = chefe.contexto;
    if (chefe.dados.avisadas >= pocas.length || fracao < chefe.dados.avisadas / pocas.length) return;
    const poca = pocas[(chefe.dados.primeira + chefe.dados.avisadas) % pocas.length];
    chefe.dados.avisadas += 1;
    efeitos.poeira(poca.x, 0.2, poca.z, 0.9);
    efeitos.respingo();
  },
  soltar(chefe, vez) {
    const { pocas, efeitos, projeteis, posicaoDoJogador } = chefe.contexto;
    // Com o jogador em cima, esta poça não estoura: vai a seguinte
    let poca = chefe;
    for (let i = 0; i < pocas.length; i++) {
      const candidata = pocas[(chefe.dados.primeira + vez + i) % pocas.length];
      if (medirDistancia(candidata, posicaoDoJogador) < GEISER.longeDoJogador) continue;
      poca = candidata;
      break;
    }
    projeteis.soltarRoda('lama', poca.x, poca.z, GEISER.tiros, GEISER.velocidade, vez * 0.45, 0.4);
    efeitos.poeira(poca.x, 0.4, poca.z, 1.3);
    efeitos.respingo(true);
    efeitos.tremer(0.1);
  },
}, poses);

// ----- Kraken: filas que cruzam o convés dos dois lados -----
// A beira do convés na altura "deZ" do meio, para o lado dado
const medirBeira = (deZ) => Math.sqrt(Math.max(0, BEIRA * BEIRA - deZ * deZ)) - 0.2;
export const criarCortinasDeNanquim = (poses) => criarEstadoDoDesenho({
  nome: 'cortinasDeNanquim', aviso: 1, vezes: 8, intervalo: 0.72, descanso: 0.8,
  preparar(chefe) {
    // O mar espirra nos dois lados
    const { efeitos, centroDaIlha } = chefe.contexto;
    for (const deZ of [-3, 3]) for (const lado of [-1, 1]) efeitos.espirro(centroDaIlha.x + lado * (medirBeira(deZ) + 1.5), centroDaIlha.z + deZ, 1.4);
  },
  soltar(chefe, vez) {
    const { projeteis, efeitos, centroDaIlha } = chefe.contexto;
    const balanco = Math.sin(vez * 0.85) * CORTINAS.balanco; // as filas sobem e descem: não dá para ficar parado
    for (const lado of [-1, 1]) {
      for (const faixa of lado < 0 ? CORTINAS.faixasDaEsquerda : CORTINAS.faixasDaDireita) {
        const deZ = faixa + balanco;
        projeteis.soltar('nanquim', centroDaIlha.x + lado * medirBeira(deZ), centroDaIlha.z + deZ, -lado * (Math.PI / 2), CORTINAS.velocidade);
      }
    }
    efeitos.cuspe();
  },
}, poses);
