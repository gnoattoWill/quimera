// Kraken, o chefe final, no cemitério de navios (versão 1.0.40, etapa R6; ROGUELITE.md 4.3).
// Uma lula-gigante do tamanho de uma casa, vinho-escura, com cicatrizes e
// uma bocarra redonda cheia de dentes na frente. Maligna (seção 4): olhos pequenos e semicerrados,
// sobrancelha pesada; cor forte só nos olhos e na boca. Fica no mar, ao norte do navio (navio.js).
// Modelo pintado, sem contorno (MODELAGEM.md 6.1): chefesIlustrados/chefes.js. Olha para +z.
//
// A luta tem 5 FASES (versão 1.0.58, pedido do dono). Depois de cada ataque de tiros ele dá uma CABEÇADA
// no convés (ficava tonto nela até a versão 1.0.82).
// 1. TENTÁCULOS (tentaculosDoKraken.js): batem no convés e ficam presos; bicho neles, e o tapa arranca.
// 2. CABEÇA: sobe do mar. ESPIRAL, LEQUES e CHUVA de nanquim, e cospe PEIXES, a arma.
// 3. CONVÉS: quebra os dois lados do navio, um por vez, e cruza o que sobrou com CORTINAS.
// 4. ESCURIDÃO: cospe tinta no céu e fica noite. BOMBAS DE TINTA acendem onde vão estourar.
// 5. FÚRIA FINAL: volta o dia, os COTOS dos tentáculos espirram de todos os lados, e tudo se mistura.
import { criarCortinasDeNanquim, criarEstadoDoDesenho } from './desenhosDosChefes.js';
import { pedirEscuridao, pedirLuz } from './escuridao.js';
import * as THREE from 'three';
import { criarKrakenNoJogo, vestirKraken } from './chefesIlustrados/krakenNoJogo.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarMaterialDeMancha } from './curvatura.js';
import { criarChuva, sortearPontoPertoDoJogador } from './chuvaDoChefe.js';
import { ordens, pegarOrdem } from './ordensDaSala.js';
import { mudarDeEstadoDoChefe, criarEstadoRecuperando, obedecerOrdens, passarDeFase, medirAteOJogador, tentarAcertarJogador, terminarDerrotaDoChefe } from './chefes.js';
import {
  criarTentaculos, prepararTentaculo, guardarTentaculo, atualizarTentaculo, comecarBatida, estaVivo, estaNaLuta, alcancaOJogador,
  medirDistanciaAteOJogador, VIDA_DE_CADA_TENTACULO,
} from './tentaculosDoKraken.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE_DE_TENTACULOS = 4;
const VIDA_DOS_TENTACULOS = VIDA_DE_CADA_TENTACULO * QUANTIDADE_DE_TENTACULOS;
const VIDA_POR_FASE = [VIDA_DOS_TENTACULOS, 130, 130, 130, 130]; // 880 desde a versão 1.1.29: chega-se nele sem os prêmios das outras ilhas (era 1080)
const AVISO_DA_CABECADA = 1.2; // segundos: ergue a cabeça, e uma sombra mostra onde vai cair
const MIRA_DA_CABECADA = 0.8; // segundos do aviso em que a sombra ainda segue o jogador
const QUEDA_DA_CABECA = 0.16; // segundos até bater
const LONGE_DA_CABECADA = 3.7; // metros, do meio dele ao meio da sombra
const RAIO_DA_CABECADA = 2.3;
const FORCA_DA_CABECADA = 0.6;
const ACELERACAO_POR_FASE = 1.03; // da 2ª à 5ª: 12% no fim
const DISTANCIA_DO_MEIO = 11.7; // metros ao norte do meio do navio
const VIRADA_MAXIMA = 0.5; // radianos: a cabeça acompanha o jogador até aqui
// Fase 1
const PRIMEIRA_BATIDA = 1.6; // segundos depois que os tentáculos sobem
const TEMPO_ENTRE_BATIDAS = 2.5;
const TEMPO_ENTRE_BATIDAS_COM_POUCOS = 1.9; // com 2 tentáculos ou menos
const DURACAO_DA_SUBIDA = 2.4; // segundos: a cabeça sobe do mar
// Fase 2
const ESPERA_ENTRE_ATAQUES = 0.8;
const AVISO_DO_ATAQUE = 0.9;
const DURACAO_DA_ESPIRAL = 2.8;
const TEMPO_ENTRE_TIROS_DA_ESPIRAL = 0.25;
const ABERTURA_DA_ESPIRAL = 1.15; // radianos para cada lado
const VOLTAS_DA_ESPIRAL = 2.4; // radianos por segundo do vai e vem
const VELOCIDADE_DA_ESPIRAL = 3.3;
const LEQUES = 3;
const TEMPO_ENTRE_LEQUES = 0.7;
const TIROS_POR_LEQUE = 5; // os pares têm um a menos: saem pelos vãos
const VAO_ENTRE_TIROS = 0.36; // radianos
const VELOCIDADE_DOS_LEQUES = 3.9;
const GOTAS_DA_CHUVA = 8;
const TEMPO_ENTRE_GOTAS = 0.26;
const RAIO_DA_GOTA = 0.8;
const PEIXES_POR_CUSPIDA = 2;
const MAXIMO_DE_BICHOS_PARA_CUSPIR = 1; // com mais bichos no convés, ele não cospe
// Fase 3
const DURACAO_DO_URRO = 1.6; // entre as fases
const AVISO_DA_QUEBRA = 2.1; // segundos: o pedaço do convés pisca
const FORCA_DA_QUEBRA = 0.6;
// Fase 4
const BOMBAS = 7;
const TEMPO_ENTRE_BOMBAS = 0.72;
const TIROS_DA_BOMBA = 5;
const VELOCIDADE_DA_BOMBA = 2.4;
const LUZ_DA_BOMBA = 1.5; // metros
// Fase 5
const COTOS = { vezes: 10, intervalo: 0.75, tiros: 4, abertura: 1.2, velocidade: 2.7 };
const DURACAO_DA_DERROTA = 2.8;
// ========================================

const PROFUNDIDADE = 9.5; // metros: escondido no fundo

export const POSE_ZERADA_DO_KRAKEN = { fundo: 0, boca: 0, inchar: 0, recuo: 0, tremor: 0, provocacao: 0, riso: 0, furia: 0, tonta: 0, debrucada: 0 };

// fundo: 1 = escondido no mar; boca: aberta; inchar: enche a cabeça antes de cuspir; recuo: joga a
// cabeça para trás; debrucada: cai para a frente, com a cara no convés; mais as da base (chefes.js)
export function posarKraken(partes, pose, tempo = 0) {
  const { corpo, cabeca, boca, enfeites } = partes;
  const respiro = Math.sin(tempo * 1.6);
  const tremida = Math.sin(tempo * 55) * 0.02 * Math.max(pose.tremor, pose.furia);
  const risada = Math.sin(tempo * 26) * 0.06 * pose.riso;
  corpo.position.set(0, -PROFUNDIDADE * pose.fundo + respiro * 0.1 + risada + pose.debrucada * 0.35, pose.debrucada * 0.5);
  corpo.rotation.x = pose.debrucada * 0.42;
  const cheio = 1 + pose.inchar * 0.13 + respiro * 0.012;
  cabeca.scale.set(cheio, 1 + pose.inchar * 0.05 - respiro * 0.01, cheio);
  cabeca.rotation.set(
    0.06 - pose.recuo * 0.22 - pose.furia * 0.2 + tremida + pose.boca * 0.05,
    Math.sin(tempo * 9) * 0.3 * pose.tonta,
    Math.sin(tempo * 2.6) * 0.07 * pose.provocacao + tremida + Math.sin(tempo * 11) * 0.2 * pose.tonta,
  );
  const abertura = Math.max(pose.boca, pose.furia, pose.tonta, pose.riso * (0.45 + 0.25 * Math.sin(tempo * 26)), pose.provocacao * 0.5, pose.inchar * 0.15);
  boca.scale.set(1 - abertura * 0.06, 0.24 + abertura * 0.76, 1);
  // O bico estala lá dentro
  const estalo = abertura * (0.32 + 0.24 * Math.sin(tempo * 9));
  partes.bicos[0].rotation.x = -estalo;
  partes.bicos[1].rotation.x = estalo;
  enfeites.forEach((enfeite, i) => {
    const agito = 1 + 2 * Math.max(pose.furia, pose.tonta);
    enfeite.rotation.x = Math.sin(tempo * 1.4 * agito + i * 1.8) * 0.12 * agito - pose.recuo * 0.15;
    enfeite.rotation.z = Math.cos(tempo * 1.1 * agito + i * 2.3) * 0.12 * agito;
  });
}

// ---------- Extras: os tentáculos da luta e a chuva ----------

const criarGota = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 0.12, 0.12), luz: 0.85 }, { y: 0.25, pontos: anelRedondo(6, 0.36, 0.36) }, { y: 0.6, pontos: anelRedondo(6, 0.26, 0.26), luz: 1.15 }, { y: 1.2, pontos: [[0, 0]], luz: 1.4 },
]);
function criarExtras(cena, opcoes, partes) {
  const sombraDaCabecada = new THREE.Mesh(new THREE.CircleGeometry(RAIO_DA_CABECADA, 20).rotateX(-Math.PI / 2), criarMaterialDeMancha(0x7a1030, 0.5));
  sombraDaCabecada.renderOrder = 1;
  sombraDaCabecada.visible = false;
  cena.add(sombraDaCabecada);
  const extras = {
    sombraDaCabecada,
    tentaculos: criarTentaculos(cena, opcoes, partes),
    ataquesDaFase: 0,
    gotasEstouram: false, // na fase 4 cada gota estoura numa roda de tiros
    chuva: criarChuva(cena, opcoes, {
      quantidade: GOTAS_DA_CHUVA, nomeDaPeca: 'kraken-gota', criarPeca: criarGota, corDaPeca: 0xd83a9a, brilho: 0x5a0838,
      corDaSombra: 0x4a1040, raio: RAIO_DA_GOTA, tempoCaindo: 1.15, tempoFincada: 0.15,
      aoBater({ projeteis, efeitos }, x, z) {
        if (!extras.gotasEstouram) return;
        projeteis.soltarRoda('nanquim', x, z, TIROS_DA_BOMBA, VELOCIDADE_DA_BOMBA, Math.random() * Math.PI, 0.3);
        efeitos.cuspe();
      },
    }),
  };
  return extras;
}
function esconderExtras(chefe) {
  chefe.extras.tentaculos.forEach(guardarTentaculo);
  chefe.extras.chuva.esconder();
  chefe.extras.sombraDaCabecada.visible = false;
  chefe.contexto.conves?.cancelarAvisos();
}
function atualizarExtras(chefe, segundos) {
  for (const tentaculo of chefe.extras.tentaculos) atualizarTentaculo(tentaculo, segundos);
  chefe.extras.chuva.atualizar(chefe.contexto, segundos);
  // Fase 4: noite. A cabeça e cada bomba que vai cair têm a sua luz
  if (!chefe.estaLutando || chefe.fase !== FASE_DA_ESCURIDAO || chefe.estado.ehDerrota) return;
  pedirEscuridao(1);
  chefe.extras.chuva.paraCadaCaindo(acenderBomba);
  pedirLuz(chefe.x, chefe.z, 4.2);
}
const FASE_DA_ESCURIDAO = 4;
const acenderBomba = (x, z) => pedirLuz(x, z, LUZ_DA_BOMBA);

// A cabeça vira devagar para o jogador, sem dar as costas para o navio
function olharParaOJogador(chefe, segundos) {
  const alvo = THREE.MathUtils.clamp(medirAteOJogador(chefe).angulo, -VIRADA_MAXIMA, VIRADA_MAXIMA);
  chefe.angulo += (alvo - chefe.angulo) * (1 - Math.exp(-3 * segundos));
}
// De onde saem os tiros: a boca, na beira do convés
const lugarDaBoca = [0, 0];
function medirLugarDaBoca(chefe, longe = 2.5) {
  lugarDaBoca[0] = chefe.x + Math.sin(chefe.angulo) * longe;
  lugarDaBoca[1] = chefe.z + Math.cos(chefe.angulo) * longe;
  return lugarDaBoca;
}
const voltarARondar = (chefe) => mudarDeEstadoDoChefe(chefe, ESTADO_RONDANDO);

// ---------- Estados ----------

// Apresentação: a cabeça rompe a água e provoca
const ESTADO_APRESENTANDO_O_KRAKEN = {
  nome: 'apresentando',
  tempoReal: true,
  entrar(chefe) {
    chefe.extras.ataquesDaFase = 0;
    chefe.extras.gotasEstouram = false;
    chefe.pose.fundo = 1;
  },
  atualizar(chefe) {
    chefe.poseAlvo.fundo = chefe.tempoNoEstado < 0.45 ? 1 : 0;
    chefe.poseAlvo.provocacao = chefe.tempoNoEstado > 0.9 ? 1 : 0;
    chefe.poseAlvo.riso = chefe.tempoNoEstado > 1.4 ? 1 : 0;
  },
};

// Fase 1: a cabeça mergulha e os tentáculos lutam, um de cada vez (os que bateram ficam presos)
const ESTADO_DOS_TENTACULOS = {
  nome: 'tentaculos',
  tempoReal: true,
  entrar(chefe) {
    chefe.podeSerAcertado = false;
    chefe.dados.espera = PRIMEIRA_BATIDA;
    chefe.extras.tentaculos.forEach((tentaculo) => prepararTentaculo(tentaculo, chefe));
    chefe.contexto.efeitos.espirro(chefe.x, chefe.z + 1.5, 2.2);
  },
  atualizar(chefe, segundos) {
    chefe.poseAlvo.fundo = 1;
    const naLuta = chefe.extras.tentaculos.filter(estaNaLuta);
    if (naLuta.length === 0) {
      passarDeFase(chefe);
      return;
    }
    const vivos = naLuta.filter(estaVivo);
    chefe.dados.espera -= segundos;
    if (ordens.golpeDoChefe) {
      if (!ordens.repete) chefe.dados.espera = 0; // já; repetindo, no ritmo de sempre
      if (chefe.dados.espera <= 0 && vivos.some((tentaculo) => tentaculo.estado === 'espreitando')) pegarOrdem('golpeDoChefe');
    } else if (ordens.estaParado) return;
    if (chefe.dados.espera > 0) return;
    const livres = vivos.filter((tentaculo) => tentaculo.estado === 'espreitando');
    if (livres.length === 0) return;
    const noAlcance = livres.filter(alcancaOJogador);
    const escolhido = noAlcance.length > 0
      ? noAlcance[Math.floor(Math.random() * noAlcance.length)]
      : livres.reduce((perto, outro) => (medirDistanciaAteOJogador(outro) < medirDistanciaAteOJogador(perto) ? outro : perto));
    comecarBatida(escolhido);
    chefe.contexto.efeitos.ronco();
    chefe.dados.espera = vivos.length > 2 ? TEMPO_ENTRE_BATIDAS : TEMPO_ENTRE_BATIDAS_COM_POUCOS;
  },
};

// Entre as fases. "furia" é o nome do estado das passagens (chefes.js). Na 2ª ele sobe do mar; nas
// outras urra, e na 4ª cospe a tinta que escurece o céu
const ESTADO_ENFURECENDO = {
  nome: 'furia',
  tempoReal: true,
  entrar(chefe) {
    const { extras, contexto: { efeitos } } = chefe;
    extras.ataquesDaFase = 0;
    extras.vezDaCabecada = false;
    extras.gotasEstouram = false;
    extras.chuva.esconder();
    chefe.podeSerAcertado = true;
    if (chefe.fase === 2) {
      efeitos.espirro(chefe.x, chefe.z + 1.5, 2.6);
      efeitos.tremer(0.4);
    }
  },
  atualizar(chefe) {
    const { fase, tempoNoEstado, poseAlvo, dados } = chefe;
    const estaSubindo = fase === 2;
    if (fase === FASE_DA_ESCURIDAO && tempoNoEstado < 0.7) {
      poseAlvo.inchar = 1;
      poseAlvo.recuo = 1;
    } else if (!estaSubindo || tempoNoEstado > 0.8) poseAlvo.furia = 1;
    if (fase === FASE_DA_ESCURIDAO && !dados.cuspiu && tempoNoEstado >= 0.7) {
      dados.cuspiu = true;
      chefe.contexto.efeitos.cuspe();
      chefe.contexto.efeitos.tremer(0.3);
    }
    if (tempoNoEstado >= (estaSubindo ? DURACAO_DA_SUBIDA : DURACAO_DO_URRO)) voltarARondar(chefe);
  },
};

// Da fase 2 em diante: olha o jogador e escolhe um ataque, sem repetir o anterior
const ESTADO_RONDANDO = {
  nome: 'rondando',
  atualizar(chefe, segundos) {
    olharParaOJogador(chefe, segundos);
    if (obedecerOrdens(chefe)) return;
    if (chefe.tempoNoEstado < ESPERA_ENTRE_ATAQUES) return;
    const { extras } = chefe;
    if (extras.vezDaCabecada) {
      extras.vezDaCabecada = false;
      mudarDeEstadoDoChefe(chefe, ESTADO_CABECADA); // não entra na conta dos ataques da fase
      return;
    }
    chefe.ultimoAtaque = escolherAtaque(chefe);
    extras.ataquesDaFase += 1;
    extras.vezDaCabecada = true; // um ataque de tiros, uma cabeçada
    mudarDeEstadoDoChefe(chefe, chefe.ultimoAtaque);
  },
};
// O primeiro ataque de cada fase é sempre o novo dela
function escolherAtaque(chefe) {
  const { fase, extras: { ataquesDaFase } } = chefe;
  const podeQuebrar = escolherPedaco(chefe) >= 0;
  if (fase === 3 && ataquesDaFase % 3 === 0 && podeQuebrar) return ESTADO_QUEBRANDO;
  if (fase === 3 && ataquesDaFase === 1) return ESTADO_CORTINAS;
  if (fase === FASE_DA_ESCURIDAO && ataquesDaFase === 0) return ESTADO_BOMBAS;
  if (fase === 5 && ataquesDaFase === 0) return ESTADO_COTOS;
  if (fase === 5 && ataquesDaFase % 3 === 1 && podeQuebrar) return ESTADO_QUEBRANDO;
  const poucosBichos = chefe.contexto.contarBichos() <= MAXIMO_DE_BICHOS_PARA_CUSPIR;
  const opcoes = [...ATAQUES_DA_FASE[fase], ...(poucosBichos ? [ESTADO_CUSPINDO_PEIXES] : [])].filter((estado) => estado !== chefe.ultimoAtaque);
  return opcoes[Math.floor(Math.random() * opcoes.length)];
}
const ESTADO_RECUPERANDO = criarEstadoRecuperando(() => ESTADO_RONDANDO);
// Depois da cabeçada fica com a cara no convés
const ESTADO_RECUPERANDO_DEBRUCADO = criarEstadoRecuperando(() => ESTADO_RONDANDO, (chefe) => {
  chefe.poseAlvo.debrucada = 1;
});
// Cabeçada (versão 1.0.60): ergue a cabeça, a sombra mira o jogador e trava; ele bate a cara no convés.
// Pega quem estiver na sombra
const ESTADO_CABECADA = {
  nome: 'cabecada',
  ehFisico: true,
  entrar(chefe) {
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe, segundos) {
    const { dados, contexto, extras: { sombraDaCabecada } } = chefe;
    const { efeitos, posicaoDoJogador } = contexto;
    const tempo = chefe.tempoNoEstado;
    if (tempo < MIRA_DA_CABECADA) olharParaOJogador(chefe, segundos);
    const [x, z] = medirLugarDaBoca(chefe, LONGE_DA_CABECADA);
    if (chefe.fase === FASE_DA_ESCURIDAO) pedirLuz(x, z, RAIO_DA_CABECADA);
    if (tempo < AVISO_DA_CABECADA) {
      Object.assign(chefe.poseAlvo, { inchar: 1, recuo: 1, boca: 0.6, tremor: tempo < MIRA_DA_CABECADA ? 0 : 1 });
      const fracao = tempo / AVISO_DA_CABECADA;
      sombraDaCabecada.visible = true;
      sombraDaCabecada.position.set(x, 0.09, z);
      sombraDaCabecada.scale.setScalar(0.6 + 0.4 * fracao);
      sombraDaCabecada.material.opacity = 0.25 + 0.3 * fracao + 0.12 * Math.sin(tempo * 22);
      return;
    }
    Object.assign(chefe.poseAlvo, { debrucada: 1, boca: 1 });
    if (tempo < AVISO_DA_CABECADA + QUEDA_DA_CABECA) return;
    if (!dados.jaBateu) {
      dados.jaBateu = true;
      sombraDaCabecada.visible = false;
      efeitos.terremoto();
      efeitos.tremer(0.5);
      efeitos.ondaNoChao(x, 0, z);
      for (let i = -1; i <= 1; i++) efeitos.poeira(x + i * 1.3, 0.2, z, 1.4);
      if (Math.hypot(posicaoDoJogador.x - x, posicaoDoJogador.z - z) < RAIO_DA_CABECADA) tentarAcertarJogador(chefe, chefe.x, chefe.z, FORCA_DA_CABECADA);
    }
    if (tempo >= AVISO_DA_CABECADA + QUEDA_DA_CABECA + 0.25) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO_DEBRUCADO);
  },
};

// Todo ataque da cabeça começa inchando (o aviso). Devolve os segundos depois dele, ou -1
function avisarInchando(chefe, segundos) {
  if (chefe.tempoNoEstado >= AVISO_DO_ATAQUE) return chefe.tempoNoEstado - AVISO_DO_ATAQUE;
  olharParaOJogador(chefe, segundos);
  chefe.poseAlvo.inchar = 1;
  chefe.poseAlvo.recuo = 0.6;
  return -1;
}

// Dois braços de tiros que vão e vêm, cruzando no meio
const ESTADO_ESPIRAL = {
  nome: 'espiral',
  atualizar(chefe, segundos) {
    const tempo = avisarInchando(chefe, segundos);
    if (tempo < 0) return;
    chefe.poseAlvo.boca = 0.7;
    const { projeteis, efeitos } = chefe.contexto;
    while ((chefe.dados.tiros ?? 0) * TEMPO_ENTRE_TIROS_DA_ESPIRAL <= Math.min(tempo, DURACAO_DA_ESPIRAL)) {
      chefe.dados.tiros = (chefe.dados.tiros ?? 0) + 1;
      const giro = Math.sin(chefe.dados.tiros * TEMPO_ENTRE_TIROS_DA_ESPIRAL * VOLTAS_DA_ESPIRAL) * ABERTURA_DA_ESPIRAL;
      const [x, z] = medirLugarDaBoca(chefe);
      for (const lado of [-1, 1]) projeteis.soltar('nanquim', x, z, chefe.angulo + giro * lado, VELOCIDADE_DA_ESPIRAL);
      if (chefe.dados.tiros % 4 === 1) efeitos.cuspe();
    }
    if (tempo >= DURACAO_DA_ESPIRAL) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

const ESTADO_LEQUES = {
  nome: 'leques',
  atualizar(chefe, segundos) {
    const tempo = avisarInchando(chefe, segundos);
    if (tempo < 0) return;
    olharParaOJogador(chefe, segundos);
    const dados = chefe.dados;
    dados.leques ??= 0;
    chefe.poseAlvo.boca = 0.6;
    if (dados.leques < LEQUES && tempo >= dados.leques * TEMPO_ENTRE_LEQUES) {
      const quantidade = TIROS_POR_LEQUE - (dados.leques % 2);
      dados.leques += 1;
      const [x, z] = medirLugarDaBoca(chefe);
      const jogador = chefe.contexto.posicaoDoJogador;
      chefe.contexto.projeteis.soltarLeque('nanquim', x, z, Math.atan2(jogador.x - x, jogador.z - z), quantidade, (quantidade - 1) * VAO_ENTRE_TIROS, VELOCIDADE_DOS_LEQUES);
      chefe.contexto.efeitos.cuspe();
    }
    if (tempo >= LEQUES * TEMPO_ENTRE_LEQUES) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Cospe para o alto: as gotas caem onde há sombra; metade mira o jogador
const ESTADO_CHUVA = {
  nome: 'chuva',
  atualizar(chefe, segundos) {
    const tempo = avisarInchando(chefe, segundos);
    if (tempo < 0) return;
    const dados = chefe.dados;
    dados.gotas ??= 0;
    chefe.poseAlvo.boca = 1;
    chefe.poseAlvo.recuo = 1;
    const { conves, centroDaIlha, posicaoDoJogador, efeitos } = chefe.contexto;
    if (dados.gotas < GOTAS_DA_CHUVA && tempo >= dados.gotas * TEMPO_ENTRE_GOTAS) {
      const ponto = dados.gotas % 2 === 0 ? posicaoDoJogador : sortearPontoPertoDoJogador(chefe, 3.6);
      if (!conves || conves.temChao(ponto.x - centroDaIlha.x, ponto.z - centroDaIlha.z)) chefe.extras.chuva.soltar(dados.gotas, ponto.x, ponto.z);
      if (dados.gotas % 3 === 0) efeitos.cuspe();
      dados.gotas += 1;
    }
    if (tempo >= GOTAS_DA_CHUVA * TEMPO_ENTRE_GOTAS + 0.4) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Peixes: voam da boca para o convés. São a arma contra ele
const ESTADO_CUSPINDO_PEIXES = {
  nome: 'cuspindoPeixes',
  atualizar(chefe, segundos) {
    const tempo = avisarInchando(chefe, segundos);
    if (tempo < 0) return;
    chefe.poseAlvo.boca = 1;
    if (!chefe.dados.cuspiu) {
      chefe.dados.cuspiu = true;
      chefe.contexto.soltarBichos(PEIXES_POR_CUSPIDA, escolherOrigemDosBichos(chefe));
      chefe.contexto.efeitos.cuspe();
    }
    if (tempo >= 0.6) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};
// De onde vêm os bichos que faltam: do mar ou, da fase 2 em diante, da boca dele
const origemDosPeixes = { x: 0, y: 1.2, z: 0 };
function escolherOrigemDosBichos(chefe) {
  if (chefe.fase === 1) return undefined;
  [origemDosPeixes.x, origemDosPeixes.z] = medirLugarDaBoca(chefe, 2.2);
  return origemDosPeixes;
}

// Que pedaço quebrar: na fase 3, os lados (sorteado); na 5, o que ainda houver, o fundo por último.
// -1: nada
function escolherPedaco(chefe) {
  const { conves } = chefe.contexto;
  const lados = [0, 1].filter(conves.estaInteiro);
  if (lados.length > 0) return lados[Math.floor(Math.random() * lados.length)];
  return chefe.fase === 5 && conves.estaInteiro(2) ? 2 : -1;
}

const ESTADO_QUEBRANDO = {
  nome: 'quebrando',
  tempoReal: true,
  entrar(chefe) {
    chefe.dados.pedaco = escolherPedaco(chefe);
    chefe.contexto.conves.avisar(chefe.dados.pedaco);
    chefe.contexto.efeitos.ronco();
  },
  atualizar(chefe) {
    const { conves, efeitos, posicaoDoJogador, centroDaIlha } = chefe.contexto;
    const dados = chefe.dados;
    chefe.poseAlvo.recuo = chefe.tempoNoEstado < AVISO_DA_QUEBRA ? 1 : 0;
    chefe.poseAlvo.tremor = 1;
    if (!dados.quebrou && chefe.tempoNoEstado >= AVISO_DA_QUEBRA) {
      dados.quebrou = true;
      conves.quebrar(dados.pedaco);
      efeitos.terremoto();
      efeitos.tremer(0.55);
      const { direcaoX, direcaoZ } = conves.cortes[dados.pedaco];
      for (let i = -2; i <= 2; i++) efeitos.espirro(centroDaIlha.x + direcaoX * 7.5 + direcaoZ * i * 2.2, centroDaIlha.z + direcaoZ * 7.5 + direcaoX * i * 2.2, 1.6);
      // Quem ficou em cima é jogado de volta para o miolo
      if (conves.estaNoPedaco(dados.pedaco, posicaoDoJogador.x - centroDaIlha.x, posicaoDoJogador.z - centroDaIlha.z)) {
        chefe.contexto.ferirJogador(posicaoDoJogador.x + direcaoX, posicaoDoJogador.z + direcaoZ, FORCA_DA_QUEBRA);
      }
    }
    if (chefe.tempoNoEstado >= AVISO_DA_QUEBRA + 0.9) mudarDeEstadoDoChefe(chefe, ESTADO_RECUPERANDO);
  },
};

// Derrotado: engasga, se debate e afunda
const ESTADO_AFUNDANDO = {
  nome: 'afundando',
  ehDerrota: true,
  tempoReal: true,
  entrar(chefe) {
    chefe.contexto.projeteis.limpar(true); // ganhou: nada mais o acerta enquanto ele afunda
    chefe.extras.chuva.esconder();
    chefe.multiplicadorDeVelocidade = 1;
  },
  atualizar(chefe) {
    const fracao = chefe.tempoNoEstado / DURACAO_DA_DERROTA;
    chefe.poseAlvo.tonta = 1;
    chefe.poseAlvo.inchar = fracao < 0.35 ? 1 : 0;
    chefe.poseAlvo.fundo = fracao < 0.35 ? 0 : (fracao - 0.35) / 0.65;
    const espirros = Math.floor(chefe.tempoNoEstado / 0.3);
    if (espirros !== chefe.dados.espirros) {
      chefe.dados.espirros = espirros;
      chefe.contexto.efeitos.espirro(chefe.x + (Math.random() - 0.5) * 5, chefe.z + 1 + Math.random() * 1.5, 1.6);
      chefe.contexto.efeitos.tremer(0.12);
    }
    if (fracao >= 1) terminarDerrotaDoChefe(chefe);
  },
};

// Cortinas de nanquim (versão 1.0.50; na fase 3 desde a 1.0.58)
const ESTADO_CORTINAS = criarCortinasDeNanquim({
  posarAviso: { inchar: 1, recuo: 0.6 }, posar: { boca: 0.8 }, lerProximo: () => ESTADO_RECUPERANDO,
});

// Bombas de tinta (fase 4): no escuro, uma luz acende no convés; ali cai uma gota, que estoura numa
// roda de tiros. Uma sim, uma não, mira o jogador
const ESTADO_BOMBAS = criarEstadoDoDesenho({
  nome: 'bombasDeTinta', aviso: 0.9, vezes: BOMBAS, intervalo: TEMPO_ENTRE_BOMBAS, descanso: 1.8,
  preparar(chefe) {
    chefe.extras.gotasEstouram = true;
  },
  soltar(chefe, vez) {
    const { conves, centroDaIlha, posicaoDoJogador } = chefe.contexto;
    const ponto = vez % 2 === 0 ? posicaoDoJogador : sortearPontoPertoDoJogador(chefe, 5);
    if (conves.temChao(ponto.x - centroDaIlha.x, ponto.z - centroDaIlha.z)) chefe.extras.chuva.soltar(vez, ponto.x, ponto.z);
    if (vez % 2 === 0) chefe.contexto.efeitos.cuspe();
  },
}, { posarAviso: { inchar: 1, recuo: 1 }, posar: { boca: 1, recuo: 1 }, lerProximo: () => ESTADO_RECUPERANDO });

// Cotos (fase 5): de onde os tentáculos foram arrancados espirra nanquim para o meio do navio, um
// lugar de cada vez; o mar espirra antes, no lugar do próximo
const ORDEM_DOS_COTOS = [2, 1, 3, 0]; // um lado, depois o outro
const lerCoto = (chefe, vez) => chefe.extras.tentaculos[ORDEM_DOS_COTOS[vez % ORDEM_DOS_COTOS.length]];
function espirrarNoCoto(chefe, vez) {
  const { doMeioX, doMeioZ } = lerCoto(chefe, vez);
  const { efeitos, centroDaIlha } = chefe.contexto;
  efeitos.espirro(centroDaIlha.x + doMeioX, centroDaIlha.z + doMeioZ, 1.7);
}
const ESTADO_COTOS = criarEstadoDoDesenho({
  nome: 'cotosFuriosos', aviso: 1, vezes: COTOS.vezes, intervalo: COTOS.intervalo, descanso: 1,
  preparar: (chefe) => espirrarNoCoto(chefe, 0),
  soltar(chefe, vez) {
    const { doMeioX, doMeioZ } = lerCoto(chefe, vez);
    const { projeteis, efeitos, centroDaIlha } = chefe.contexto;
    const quantidade = COTOS.tiros - (Math.floor(vez / 4) % 2); // a volta seguinte sai pelos vãos
    projeteis.soltarLeque('nanquim', centroDaIlha.x + doMeioX * 0.9, centroDaIlha.z + doMeioZ * 0.9, Math.atan2(-doMeioX, -doMeioZ), quantidade, COTOS.abertura, COTOS.velocidade);
    efeitos.cuspe();
    if (vez + 1 < COTOS.vezes) espirrarNoCoto(chefe, vez + 1);
  },
}, { posarAviso: { furia: 1 }, posar: { furia: 1 }, lerProximo: () => ESTADO_RECUPERANDO });

const ATAQUES_DA_FASE = {
  2: [ESTADO_ESPIRAL, ESTADO_LEQUES, ESTADO_CHUVA],
  3: [ESTADO_ESPIRAL, ESTADO_LEQUES, ESTADO_CHUVA, ESTADO_CORTINAS],
  4: [ESTADO_BOMBAS, ESTADO_ESPIRAL, ESTADO_LEQUES],
  5: [ESTADO_COTOS, ESTADO_CORTINAS, ESTADO_ESPIRAL, ESTADO_LEQUES, ESTADO_CHUVA],
};

// ---------- Sala de testes (versão 1.1.18) ----------

// Direto para uma fase, sem a cena: cada golpe dele depende dela (o escuro, os tentáculos, o convés)
function irParaAFase(chefe, fase) {
  chefe.fase = fase;
  chefe.vida = VIDA_POR_FASE.slice(fase - 1).reduce((soma, vida) => soma + vida, 0);
  chefe.multiplicadorDeVelocidade = ACELERACAO_POR_FASE ** (fase - 1);
  Object.assign(chefe.extras, { ataquesDaFase: 0, vezDaCabecada: false, gotasEstouram: false });
  if (fase < 3) chefe.contexto.conves.consertar(); // o navio só quebra da 3ª em diante
}
// fases: aquelas em que ele dá este golpe; fora delas, vai para a primeira
const criarGolpe = (nome, estado, fases) => ({
  nome,
  comecar(chefe) {
    if (!fases.includes(chefe.fase)) irParaAFase(chefe, fases[0]);
    if (estado === ESTADO_QUEBRANDO && escolherPedaco(chefe) < 0) chefe.contexto.conves.consertar();
    mudarDeEstadoDoChefe(chefe, estado);
  },
});
const GOLPES = [
  criarGolpe('Tentáculos', ESTADO_DOS_TENTACULOS, [1]), criarGolpe('Cabeçada', ESTADO_CABECADA, [2, 3, 4, 5]), criarGolpe('Espiral', ESTADO_ESPIRAL, [2, 3, 4, 5]),
  criarGolpe('Leques', ESTADO_LEQUES, [2, 3, 4, 5]), criarGolpe('Chuva de nanquim', ESTADO_CHUVA, [2, 3, 5]), criarGolpe('Cuspir peixes', ESTADO_CUSPINDO_PEIXES, [2, 3, 4, 5]),
  criarGolpe('Quebrar o convés', ESTADO_QUEBRANDO, [3, 5]), criarGolpe('Cortinas de nanquim', ESTADO_CORTINAS, [3, 5]), criarGolpe('Bombas de tinta', ESTADO_BOMBAS, [4]), criarGolpe('Cotos furiosos', ESTADO_COTOS, [5]),
];

// ---------- Ficha ----------

export const FICHA_DO_KRAKEN = {
  nome: 'KRAKEN',
  ehMasculino: true,
  criarModelo: criarKrakenNoJogo,
  posar: posarKraken,
  vestir: vestirKraken,
  criarExtras,
  atualizarExtras,
  esconderExtras,
  estourarExtras: (chefe, estouro) => chefe.extras.chuva.estourar(estouro),
  raio: 2.3,
  alturaAMaisDoAlvo: 1.5,
  aceleracaoPorFase: ACELERACAO_POR_FASE,
  poseZerada: POSE_ZERADA_DO_KRAKEN,
  estadoInicialDaLuta: ESTADO_DOS_TENTACULOS,
  estadoDaApresentacao: ESTADO_APRESENTANDO_O_KRAKEN,
  estadoLivre: ESTADO_RONDANDO,
  golpes: GOLPES,
  // Os tentáculos já estão na luta: o próximo bate, sem começar a fase de novo
  largarGolpe: (chefe, golpe) => golpe === GOLPES[0] && chefe.estado === ESTADO_DOS_TENTACULOS,
  estadoDaDerrota: ESTADO_AFUNDANDO,
  medirAlturaDoGolpe: () => 1.8,
  // Só dele (chefes.js e telaDeMissao.js)
  vidaMaxima: VIDA_POR_FASE.reduce((soma, vida) => soma + vida, 0),
  vidaPorFase: VIDA_POR_FASE,
  velocidade: 1,
  // Sala de testes: na 1ª fase, somem os tentáculos (sem nenhum, a cabeça sobe sozinha)
  adiantarFase(chefe) {
    if (chefe.fase !== 1) return false;
    for (const tentaculo of chefe.extras.tentaculos) {
      chefe.vida -= tentaculo.vida;
      tentaculo.vida = 0;
      guardarTentaculo(tentaculo);
    }
    return true;
  },
  estadoDaFuria: ESTADO_ENFURECENDO,
  // Fase 1: ele está no fundo; quem apanha é o tentáculo preso
  cara: {
    semContorno: true, junta: (partes) => partes.cabeca, giro: 0.5, boca: [0, 2.27, 1.5], tamanhoDaBaba: 2.2,
    galo: { lugar: [-0.55, 5.3, 0.35], raio: 0.5 },
  },
  distanciaDoMeio: DISTANCIA_DO_MEIO,
  alcanceAMais: 8, // metros: o bicho jogado chega nele do fundo do navio
  alturaNaCena: 2.2,
  tamanhoNaCena: 3.4,
  escolherOrigemDosBichos,
  // Para onde a câmera olha
  lerFoco(chefe) {
    if (chefe.fase !== 1) return chefe;
    return chefe.extras.tentaculos.find((tentaculo) => tentaculo.podeSerAcertado) || null;
  },
};

// Visualizador (index.html?visualizar=kraken)
const poseDoVisualizador = { ...POSE_ZERADA_DO_KRAKEN };
export function posarKrakenNoVisualizador(partes, valores) {
  Object.assign(poseDoVisualizador, POSE_ZERADA_DO_KRAKEN);
  for (const chave in valores) if (chave in poseDoVisualizador) poseDoVisualizador[chave] = valores[chave];
  posarKraken(partes, poseDoVisualizador, valores.tempoVivo || 0);
  vestirKraken(partes, poseDoVisualizador, valores.tempoVivo || 0);
}
export const POSES_DO_KRAKEN_NO_VISUALIZADOR = [
  { nome: 'Parado', valores: {} },
  { nome: 'Provocação (apresentação)', valores: { provocacao: 1, riso: 1 } },
  { nome: 'Aviso: vai cuspir', valores: { inchar: 1, recuo: 0.6 } },
  { nome: 'Boca aberta', valores: { boca: 1 } },
  { nome: 'Fúria', valores: { furia: 1 } },
  { nome: 'Aviso: cabeçada', valores: { inchar: 1, recuo: 1, boca: 0.6, tremor: 1 } },
  { nome: 'Cabeçada', valores: { boca: 1, debrucada: 1 } },
  { nome: 'Derrotado', valores: { tonta: 1 } },
];
