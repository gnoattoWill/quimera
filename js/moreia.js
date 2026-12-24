// Moreia, chefe da ilha Vulcânica (versão 1.0.33, etapa R3; ROGUELITE.md 4.3).
// Enguia comprida que vive nos 5 BURACOS da rocha (ilhas.js). Aqui fica a LUTA; o modelo e as poses
// (visual Ilustrado, versão 1.0.67) ficam em chefesIlustrados/moreiaNoJogo.js. Olha para +z.
//
// Onde ela está: chefe.x e chefe.z acompanham a CABEÇA (é nela que o tapa bate). No bote a cabeça
// vai longe e o corpo fica esticado até o buraco, "alcance" metros atrás dela.
//
// A luta: ela se esconde, um buraco AVISA (pedrinhas tremendo, fumaça e um clarão), ela sai e:
// - BOTE: recua a cabeça e se lança em linha reta; fica ESTICADA e tonta (é a hora de bater).
//   Uma pedra no caminho segura o bote.
// - RABADA: a cabeça sai longe, rindo, e o RABO sai do buraco perto do jogador, balança e varre em
//   círculo; é preciso PULAR.
// - CAÇADA (só na fase 2): 3 buracos avisam em sequência e ela dá 3 botes, nessa ordem.
// - VULCÕES DO COVIL (fase 3): os buracos cospem brasas (golpesDaFaseFinal.js).
// Dentro do buraco nada a acerta.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarMoreiaIlustrada, criarRaboIlustrado, curvarRabo, posarMoreia, vestirMoreia, POSE_ZERADA_DA_MOREIA } from './chefesIlustrados/moreiaNoJogo.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { RAIO_DA_ILHA } from './ilhas.js';
import { obterSolidos } from './terreno.js';
import { criarFlorDeBrasas, ehHoraDoDesenho } from './desenhosDosChefes.js';
import { ehHoraDoGolpeFinal, criarVulcoesDoCovil } from './golpesDaFaseFinal.js';
import { mudarDeEstadoDoChefe, criarEstadoTonto, medirAteOJogador, virarChefePara, tentarAcertarJogador, sortearEntre, DURACAO_DA_FURIA, TEMPO_TONTO_DA_BATIDA } from './chefes.js';
import { virarRostoPara } from './rostoDoChefe.js';

// ===== Valores para ajustar testando =====
const ACELERACAO_NA_FASE_2 = 1.35;
const RAIO_DO_CORPO = 0.75; // metros (para golpes e empurrão)
const VELOCIDADE_DE_VIRAR = 5; // radianos por segundo
// Buracos
const TEMPO_ESCONDIDA_MINIMO = 0.2; // segundos entre um ataque e o aviso do próximo
const TEMPO_ESCONDIDA_MAXIMO = 0.45;
const AVISO_DO_BURACO = 0.75; // (0,9 na 1.0.33)
const BURACOS_PERTO_PARA_SORTEAR = 2; // sai de um dos 2 mais perto do jogador
const DISTANCIA_MINIMA_DO_BURACO = 1.3; // metros: não nasce embaixo do jogador
const TEMPO_SAINDO = 0.3;
const TEMPO_ENTRANDO = 0.35;
// Bote
const AVISO_DO_BOTE = 0.6; // (era 0,8)
const FRACAO_DO_AVISO_MIRANDO = 0.75; // depois disso a direção trava: dá para sair da linha
const TEMPO_DO_BOTE = 0.2;
const ALCANCE_MAXIMO_DO_BOTE = 6; // metros do buraco
const PASSA_DO_JOGADOR = 0.7; // metros: o bote vai um pouco além dele
const RAIO_DA_MORDIDA = 0.95; // metros em volta da cabeça
const FORCA_DO_BOTE = 0.8; // de 0 a 1: o quanto o jogador voa
const CAMBALEIO = 0.07; // radianos para cada lado, tonta depois do bote
// Rabada
const CHANCE_DA_RABADA = 0.35;
const AVISO_DO_RABO = 0.9;
const TEMPO_DA_VARRIDA = 0.8; // segundos para a volta inteira
const ALCANCE_DO_RABO = 3.5; // metros do buraco
const MEIO_ANGULO_DO_RABO = 0.24; // radianos: a grossura do golpe
const FORCA_DO_RABO = 0.6;
const DESCANSO_DEPOIS_DA_RABADA = 0.9; // a cabeça ainda fica para fora
// Caçada (fase 2)
const CHANCE_DA_CACADA = 0.6;
const BOTES_DA_CACADA = 3;
const TEMPO_ENTRE_OS_AVISOS_DA_CACADA = 0.45;
const AVISO_DE_CADA_BOTE_DA_CACADA = 0.45;
const TEMPO_ESTICADA_NA_CACADA = 0.3;
const INTERVALO_DA_FUMACA = 0.28;
// Brasas (versão 1.0.36, pedido do dono: tiros em roda e em espiral, projeteis.js)
const BRASAS_AO_SAIR = 6; // em roda, quando ela rompe o buraco do bote
const BRASAS_AO_SAIR_NA_FASE_2 = 8;
const BRASAS_NA_CACADA = 4;
const VELOCIDADE_DAS_BRASAS = 3.1; // m/s
const TEMPO_ENTRE_BRASAS_DA_RABADA = 0.36; // fase 2: a cabeça cospe um caracol enquanto o rabo varre
const VELOCIDADE_DAS_BRASAS_DA_RABADA = 2.7;
// ========================================

const COR_DO_CLARAO = 0xff8a20;

// ---------- Rabo, avisos dos buracos e a marca da rabada ----------

function criarExtrasDaMoreia(cena, opcoes, partes) {
  const rabo = criarRaboIlustrado(partes); // com a mesma pele do corpo
  rabo.grupo.visible = false;
  cena.add(rabo.grupo);
  // Marca no chão: até onde o rabo alcança
  const materialDaMarca = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_DO_CLARAO, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const marca = new THREE.Mesh(new THREE.RingGeometry(ALCANCE_DO_RABO - 0.14, ALCANCE_DO_RABO, 48).rotateX(-Math.PI / 2), materialDaMarca);
  marca.visible = false;
  cena.add(marca);
  // Avisos: um clarão no fundo do buraco e pedrinhas pulando em volta. Um por bote da caçada.
  const avisos = [];
  const materialDoClarao = aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: COR_DO_CLARAO, side: THREE.DoubleSide }));
  const criarPedrinha = () => criarPecaPorAneis([
    { y: 0, pontos: anelRedondo(5, 0.1, 0.09) }, { y: 0.09, pontos: anelRedondo(5, 0.11, 0.1) }, { y: 0.15, pontos: anelRedondo(5, 0.05, 0.05) },
  ]);
  for (let i = 0; i < BOTES_DA_CACADA; i++) {
    const grupo = new THREE.Group();
    const clarao = new THREE.Mesh(new THREE.CircleGeometry(0.62, 12).rotateX(-Math.PI / 2), materialDoClarao);
    clarao.position.y = 0.12;
    grupo.add(clarao);
    const pedrinhas = [];
    for (let k = 0; k < 7; k++) {
      const pedrinha = new THREE.Group();
      adicionarPecaComContorno(pedrinha, 'moreia-pedrinha', criarPedrinha, obterMaterial(0x7a6a68, opcoes), opcoes, CONTORNO_DOS_DETALHES);
      const angulo = (k / 7) * Math.PI * 2;
      pedrinha.position.set(Math.sin(angulo) * 0.92, 0.12, Math.cos(angulo) * 0.92);
      grupo.add(pedrinha);
      pedrinhas.push(pedrinha);
    }
    grupo.visible = false;
    cena.add(grupo);
    avisos.push({ grupo, clarao, pedrinhas, tempo: 0, tempoAteAFumaca: 0 });
  }
  return { rabo, marca, avisos, golpeDoRabo: { ativo: false, x: 0, z: 0, tempo: 0, angulo: 0, sentido: 1, jaAcertou: false, varrendo: false } };
}

function esconderExtrasDaMoreia(chefe) {
  const extras = chefe.extras;
  for (const aviso of extras.avisos) aviso.grupo.visible = false;
  esconderRabo(extras);
}
function esconderRabo(extras) {
  extras.golpeDoRabo.ativo = false;
  extras.rabo.grupo.visible = false;
  extras.marca.visible = false;
}

// O buraco começa a avisar (numero: qual dos 3 avisos usar)
function avisarNoBuraco(chefe, buraco, numero = 0) {
  const aviso = chefe.extras.avisos[numero];
  aviso.grupo.position.set(buraco.x, 0, buraco.z);
  aviso.grupo.visible = true;
  aviso.tempo = 0;
  aviso.tempoAteAFumaca = 0;
  chefe.contexto.efeitos.ronco();
}
function pararAviso(chefe, numero = 0) {
  chefe.extras.avisos[numero].grupo.visible = false;
}

function atualizarExtrasDaMoreia(chefe, segundos) {
  const extras = chefe.extras;
  if (chefe.foiDerrotado) {
    esconderExtrasDaMoreia(chefe); // o rabo não continua varrendo
    return;
  }
  for (const aviso of extras.avisos) {
    if (!aviso.grupo.visible) continue;
    aviso.tempo += segundos;
    aviso.clarao.scale.setScalar(0.75 + 0.25 * Math.sin(aviso.tempo * 18));
    aviso.pedrinhas.forEach((pedrinha, k) => {
      pedrinha.position.y = 0.12 + Math.abs(Math.sin(aviso.tempo * 19 + k * 1.7)) * 0.2;
      pedrinha.rotation.y = aviso.tempo * 6 + k;
    });
    aviso.tempoAteAFumaca -= segundos;
    if (aviso.tempoAteAFumaca <= 0) {
      aviso.tempoAteAFumaca = INTERVALO_DA_FUMACA;
      chefe.contexto.efeitos.poeira(aviso.grupo.position.x, 0.3, aviso.grupo.position.z, 0.7);
    }
  }
  if (extras.golpeDoRabo.ativo) atualizarRabo(chefe, segundos);
}

// Rabo: sobe e balança (aviso), deita e varre uma volta inteira (começa do lado oposto ao jogador),
// e volta para o buraco. Anda no tempo do chefe (mais rápido na fase 2)
function atualizarRabo(chefe, segundos) {
  const extras = chefe.extras;
  const golpe = extras.golpeDoRabo;
  golpe.tempo += segundos * chefe.multiplicadorDeVelocidade;
  const depoisDoAviso = golpe.tempo - AVISO_DO_RABO;
  const jogador = chefe.contexto.posicaoDoJogador;
  const anguloDoJogador = Math.atan2(jogador.x - golpe.x, jogador.z - golpe.z);
  let deitado = 0;
  let subida = Math.min(1, golpe.tempo / 0.3);
  if (depoisDoAviso < 0) {
    golpe.angulo = anguloDoJogador + Math.PI;
    deitado = Math.max(0, 1 + depoisDoAviso / 0.2);
    extras.marca.material.opacity = 0.35 + 0.35 * Math.sin(golpe.tempo * 14);
  } else if (depoisDoAviso < TEMPO_DA_VARRIDA) {
    if (!golpe.varrendo) {
      golpe.varrendo = true;
      virarRostoPara(chefe, golpe.x, golpe.z); // a cara vira para o rabo que varre
      chefe.contexto.efeitos.soco();
    }
    deitado = 1;
    golpe.angulo += (golpe.sentido * Math.PI * 2 * segundos * chefe.multiplicadorDeVelocidade) / TEMPO_DA_VARRIDA;
    golpe.tempoAteAPoeira = (golpe.tempoAteAPoeira ?? 0) - segundos;
    if (golpe.tempoAteAPoeira <= 0) {
      golpe.tempoAteAPoeira = 0.16;
      chefe.contexto.efeitos.poeira(golpe.x + Math.sin(golpe.angulo) * 2.8, 0.1, golpe.z + Math.cos(golpe.angulo) * 2.8, 0.6);
    }
    const diferenca = Math.atan2(Math.sin(anguloDoJogador - golpe.angulo), Math.cos(anguloDoJogador - golpe.angulo));
    const distancia = Math.hypot(jogador.x - golpe.x, jogador.z - golpe.z);
    if (!golpe.jaAcertou && distancia < ALCANCE_DO_RABO && Math.abs(diferenca) < MEIO_ANGULO_DO_RABO && !chefe.contexto.jogadorEstaNoAr()) {
      golpe.jaAcertou = tentarAcertarJogador(chefe, golpe.x, golpe.z, FORCA_DO_RABO);
    }
  } else {
    const saida = (depoisDoAviso - TEMPO_DA_VARRIDA) / 0.35;
    if (saida >= 1) {
      esconderRabo(extras);
      return;
    }
    deitado = 1 - Math.min(1, saida * 1.6);
    subida = 1 - saida;
    extras.marca.visible = false;
  }
  const { rabo } = extras;
  rabo.grupo.position.set(golpe.x, 0, golpe.z);
  rabo.grupo.rotation.y = golpe.angulo;
  curvarRabo(rabo, golpe, deitado, subida, ALCANCE_DO_RABO);
}

// ---------- Buracos ----------

const medirDistancia = (buraco, ponto) => Math.hypot(buraco.x - ponto.x, buraco.z - ponto.z);

// Um dos buracos mais perto do jogador (nem embaixo dele, nem o de agora)
function sortearBuracoPerto(chefe) {
  const jogador = chefe.contexto.posicaoDoJogador;
  const candidatos = chefe.contexto.buracos
    .filter((buraco) => buraco !== chefe.buraco && medirDistancia(buraco, jogador) >= DISTANCIA_MINIMA_DO_BURACO)
    .sort((a, b) => medirDistancia(a, jogador) - medirDistancia(b, jogador));
  return candidatos[Math.floor(Math.random() * Math.min(BURACOS_PERTO_PARA_SORTEAR, candidatos.length))];
}
export function acharBuracoMaisLonge(buracos, ponto) {
  return buracos.reduce((melhor, buraco) => (medirDistancia(buraco, ponto) > medirDistancia(melhor, ponto) ? buraco : melhor));
}

function irParaOBuraco(chefe, buraco) {
  chefe.buraco = buraco;
  colocarCabeca(chefe, 0);
}
// A cabeça a "alcance" metros do buraco, na direção para onde ela olha (a pose anda junto, na hora)
function colocarCabeca(chefe, alcance) {
  chefe.x = chefe.buraco.x + Math.sin(chefe.angulo) * alcance;
  chefe.z = chefe.buraco.z + Math.cos(chefe.angulo) * alcance;
  chefe.pose.alcance = alcance;
  chefe.poseAlvo.alcance = alcance;
}
function definirEscondida(chefe, estaEscondida) {
  chefe.estaEscondido = estaEscondida;
  chefe.podeSerAcertado = !estaEscondida;
}

// Até onde o bote vai: um pouco além do jogador, sem sair da ilha nem atravessar pedra
function medirAlcanceDoBote(chefe) {
  const { buraco, contexto } = chefe;
  const direcaoX = Math.sin(chefe.angulo);
  const direcaoZ = Math.cos(chefe.angulo);
  let alcance = THREE.MathUtils.clamp(medirDistancia(buraco, contexto.posicaoDoJogador) + PASSA_DO_JOGADOR, 2, ALCANCE_MAXIMO_DO_BOTE);
  const centro = contexto.centroDaIlha;
  while (alcance > 1 && Math.hypot(buraco.x + direcaoX * alcance - centro.x, buraco.z + direcaoZ * alcance - centro.z) > RAIO_DA_ILHA - 0.6) alcance -= 0.2;
  let bateEmPedra = false;
  for (const solido of obterSolidos()) {
    const relativoX = solido.x - buraco.x;
    const relativoZ = solido.z - buraco.z;
    const aoLongo = relativoX * direcaoX + relativoZ * direcaoZ;
    const deLado = Math.abs(relativoX * direcaoZ - relativoZ * direcaoX);
    const raio = (solido.raio || 0) + 0.35;
    if (aoLongo <= 0 || deLado >= raio) continue;
    const entrada = aoLongo - Math.sqrt(raio * raio - deLado * deLado);
    if (entrada >= alcance) continue;
    alcance = Math.max(0.6, entrada);
    bateEmPedra = true;
  }
  return { alcance, bateEmPedra };
}

// ---------- Estados de luta (máquina de estados) ----------
// chefe.botesDaCacada: os buracos que faltam na caçada (vazio = ataque comum)

// Dentro da rocha, indo para outro buraco: escolhe o próximo ataque
const ESTADO_ESCONDIDA = {
  nome: 'escondida',
  entrar(chefe) {
    definirEscondida(chefe, true);
    chefe.botesDaCacada = [];
    chefe.dados.espera = sortearEntre(TEMPO_ESCONDIDA_MINIMO, TEMPO_ESCONDIDA_MAXIMO);
  },
  atualizar(chefe) {
    if (chefe.tempoNoEstado < chefe.dados.espera) return;
    const jogador = chefe.contexto.posicaoDoJogador;
    // O golpe que a deixa tonta é com o corpo (versão 1.0.60): o bote
    const { precisaDeGolpeFisico } = chefe;
    if (!precisaDeGolpeFisico && ehHoraDoGolpeFinal(chefe)) {
      chefe.ultimoAtaque = 'vulcoes';
      irParaOBuraco(chefe, sortearBuracoPerto(chefe));
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
      return;
    }
    if (!precisaDeGolpeFisico && chefe.fase >= 2 && ehHoraDoDesenho(chefe)) {
      chefe.ultimoAtaque = 'flor';
      irParaOBuraco(chefe, sortearBuracoPerto(chefe));
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
      return;
    }
    if (!precisaDeGolpeFisico && chefe.fase >= 2 && chefe.ultimoAtaque !== 'cacada' && Math.random() < CHANCE_DA_CACADA) {
      chefe.ultimoAtaque = 'cacada';
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DA_CACADA);
      return;
    }
    const buracoDoRabo = sortearBuracoPerto(chefe);
    const podeRabada = !precisaDeGolpeFisico && chefe.ultimoAtaque !== 'rabada' && medirDistancia(buracoDoRabo, jogador) < ALCANCE_DO_RABO;
    if (podeRabada && Math.random() < CHANCE_DA_RABADA) {
      chefe.ultimoAtaque = 'rabada';
      chefe.buracoDoRabo = buracoDoRabo;
      irParaOBuraco(chefe, acharBuracoMaisLonge(chefe.contexto.buracos, buracoDoRabo));
      mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
      return;
    }
    chefe.ultimoAtaque = 'bote';
    irParaOBuraco(chefe, buracoDoRabo);
    mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BURACO);
  },
};

// O buraco avisa: pedrinhas, fumaça e clarão
const ESTADO_AVISO_DO_BURACO = {
  nome: 'avisoDoBuraco',
  entrar(chefe) {
    avisarNoBuraco(chefe, chefe.buraco);
  },
  atualizar(chefe) {
    chefe.angulo = medirAteOJogador(chefe).angulo;
    if (chefe.tempoNoEstado < AVISO_DO_BURACO) return;
    pararAviso(chefe);
    if (chefe.ultimoAtaque === 'flor' || chefe.ultimoAtaque === 'vulcoes') sairDoBuraco(chefe);
    mudarDeEstadoDoChefe(chefe, { rabada: ESTADO_RABADA, flor: ESTADO_FLOR, vulcoes: ESTADO_VULCOES }[chefe.ultimoAtaque] || ESTADO_AVISO_DO_BOTE);
  },
};

function sairDoBuraco(chefe) {
  definirEscondida(chefe, false);
  const efeitos = chefe.contexto.efeitos;
  efeitos.poeira(chefe.x, 0.3, chefe.z, 1.2);
  efeitos.ondaNoChao(chefe.x, 0, chefe.z);
}

// Bote: sai, recua a cabeça de boca aberta e treme...
const ESTADO_AVISO_DO_BOTE = {
  nome: 'avisoDoBote',
  entrar(chefe) {
    sairDoBuraco(chefe);
    const quantidade = chefe.estaNaCacada ? BRASAS_NA_CACADA : chefe.fase >= 2 ? BRASAS_AO_SAIR_NA_FASE_2 : BRASAS_AO_SAIR;
    // Um vão fica bem na direção do jogador: quem não anda de lado passa entre duas brasas
    chefe.contexto.projeteis.soltarRoda('brasa', chefe.x, chefe.z, quantidade, VELOCIDADE_DAS_BRASAS, chefe.angulo + Math.PI / quantidade, 0.6);
    chefe.contexto.efeitos.projeteis();
  },
  atualizar(chefe, segundos) {
    const duracao = chefe.botesDaCacada.length > 0 || chefe.estaNaCacada ? AVISO_DE_CADA_BOTE_DA_CACADA : AVISO_DO_BOTE;
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.recuo = 1;
    chefe.poseAlvo.boca = 0.6;
    if (chefe.tempoNoEstado < duracao * FRACAO_DO_AVISO_MIRANDO) virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    else chefe.poseAlvo.tremor = 1;
    if (chefe.tempoNoEstado >= duracao) mudarDeEstadoDoChefe(chefe, ESTADO_BOTE);
  },
};
// ...e se lança em linha reta
const ESTADO_BOTE = {
  nome: 'bote',
  ehFisico: true,
  entrar(chefe) {
    Object.assign(chefe.dados, medirAlcanceDoBote(chefe));
    chefe.contexto.efeitos.mordida();
  },
  atualizar(chefe) {
    const { dados, contexto } = chefe;
    const fracao = Math.min(1, chefe.tempoNoEstado / TEMPO_DO_BOTE);
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.boca = fracao < 1 ? 1 : 0;
    colocarCabeca(chefe, dados.alcance * fracao);
    const jogador = contexto.posicaoDoJogador;
    if (!dados.jaAcertou && Math.hypot(jogador.x - chefe.x, jogador.z - chefe.z) < RAIO_DA_MORDIDA) {
      dados.jaAcertou = true;
      tentarAcertarJogador(chefe, chefe.buraco.x, chefe.buraco.z, FORCA_DO_BOTE);
    }
    if (fracao < 1) return;
    contexto.efeitos.poeira(chefe.x, 0.2, chefe.z, 0.9);
    contexto.efeitos.tremer(dados.bateEmPedra ? 0.3 : 0.12);
    if (dados.bateEmPedra) contexto.efeitos.soco();
    if (chefe.botesDaCacada.length > 0) mudarDeEstadoDoChefe(chefe, ESTADO_ESTICADA);
    else mudarDeEstadoDoChefe(chefe, dados.bateEmPedra ? ESTADO_TONTA_DA_BATIDA : ESTADO_TONTA);
  },
};
// Depois do bote (na caçada, só do último) ela fica tonta, esticada para fora e cambaleando (versão 1.0.55)
const criarEsticadaTonta = (duracao) => criarEstadoTonto({
  duracao,
  posar(chefe) {
    chefe.dados.anguloDoCorpo ??= chefe.angulo;
    chefe.angulo = chefe.dados.anguloDoCorpo + Math.sin(chefe.tempoNoEstado * 5) * CAMBALEIO;
    Object.assign(chefe.poseAlvo, { subida: 1, boca: 0.45, atordoada: 1 });
    colocarCabeca(chefe, chefe.pose.alcance);
  },
  lerProximo: () => ESTADO_ENTRANDO,
});
const ESTADO_TONTA = criarEsticadaTonta();
const ESTADO_TONTA_DA_BATIDA = criarEsticadaTonta(TEMPO_TONTO_DA_BATIDA);
// No meio da caçada: esticada só um instante
const ESTADO_ESTICADA = {
  nome: 'esticada',
  tempoReal: true,
  atualizar(chefe) {
    chefe.poseAlvo.subida = 1;
    colocarCabeca(chefe, chefe.pose.alcance);
    if (chefe.tempoNoEstado >= TEMPO_ESTICADA_NA_CACADA) mudarDeEstadoDoChefe(chefe, ESTADO_ENTRANDO);
  },
};
// Puxa o corpo de volta e some no buraco
const ESTADO_ENTRANDO = {
  nome: 'entrando',
  entrar(chefe) {
    chefe.dados.alcance = chefe.pose.alcance;
  },
  atualizar(chefe) {
    const fracao = Math.min(1, chefe.tempoNoEstado / TEMPO_ENTRANDO);
    colocarCabeca(chefe, chefe.dados.alcance * (1 - fracao));
    chefe.poseAlvo.subida = fracao < 0.6 ? 1 : 0;
    if (chefe.tempoNoEstado < TEMPO_ENTRANDO + 0.2) return;
    if (chefe.botesDaCacada.length > 0) {
      proximoBoteDaCacada(chefe);
      return;
    }
    chefe.estaNaCacada = false;
    mudarDeEstadoDoChefe(chefe, ESTADO_ESCONDIDA);
  },
};

// Rabada: a cabeça sai longe, rindo, enquanto o rabo varre do outro buraco
const ESTADO_RABADA = {
  nome: 'rabada',
  entrar(chefe) {
    sairDoBuraco(chefe);
    const golpe = chefe.extras.golpeDoRabo;
    Object.assign(golpe, {
      ativo: true, x: chefe.buracoDoRabo.x, z: chefe.buracoDoRabo.z, tempo: 0, tempoAteAPoeira: 0,
      sentido: Math.random() < 0.5 ? 1 : -1, jaAcertou: false, varrendo: false,
    });
    chefe.extras.rabo.grupo.visible = true;
    chefe.extras.marca.position.set(golpe.x, 0.09, golpe.z);
    chefe.extras.marca.visible = true;
    avisarNoBuraco(chefe, chefe.buracoDoRabo);
  },
  atualizar(chefe, segundos) {
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 4) > 0 ? 1 : 0;
    virarChefePara(chefe, medirAteOJogador(chefe).angulo, VELOCIDADE_DE_VIRAR, segundos);
    if (chefe.extras.golpeDoRabo.varrendo) pararAviso(chefe);
    if (chefe.fase >= 2) {
      chefe.dados.brasas = chefe.dados.brasas || 0;
      if (chefe.tempoNoEstado >= 0.4 + chefe.dados.brasas * TEMPO_ENTRE_BRASAS_DA_RABADA) {
        chefe.contexto.projeteis.soltarRoda('brasa', chefe.x, chefe.z, 2, VELOCIDADE_DAS_BRASAS_DA_RABADA, chefe.dados.brasas * 0.55, 0.6);
        chefe.dados.brasas += 1;
      }
    }
    if (chefe.tempoNoEstado >= AVISO_DO_RABO + TEMPO_DA_VARRIDA + DESCANSO_DEPOIS_DA_RABADA) mudarDeEstadoDoChefe(chefe, ESTADO_ENTRANDO);
  },
};

// Caçada: os 3 buracos avisam um depois do outro (é a ordem dos botes)
const ESTADO_AVISO_DA_CACADA = {
  nome: 'avisoDaCacada',
  entrar(chefe) {
    // 3 buracos sorteados (embaralha uma cópia da lista)
    const lista = [...chefe.contexto.buracos];
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    chefe.botesDaCacada = lista.slice(0, BOTES_DA_CACADA);
    chefe.estaNaCacada = true;
    chefe.dados.avisados = 0;
    irParaOBuraco(chefe, chefe.botesDaCacada[0]);
  },
  atualizar(chefe) {
    const { dados } = chefe;
    if (dados.avisados < BOTES_DA_CACADA) {
      if (chefe.tempoNoEstado >= dados.avisados * TEMPO_ENTRE_OS_AVISOS_DA_CACADA) {
        avisarNoBuraco(chefe, chefe.botesDaCacada[dados.avisados], dados.avisados);
        dados.avisados += 1;
      }
      return;
    }
    if (chefe.tempoNoEstado >= (BOTES_DA_CACADA + 0.6) * TEMPO_ENTRE_OS_AVISOS_DA_CACADA) proximoBoteDaCacada(chefe);
  },
};
function proximoBoteDaCacada(chefe) {
  pararAviso(chefe, BOTES_DA_CACADA - chefe.botesDaCacada.length);
  irParaOBuraco(chefe, chefe.botesDaCacada.shift());
  chefe.angulo = medirAteOJogador(chefe).angulo;
  mudarDeEstadoDoChefe(chefe, ESTADO_AVISO_DO_BOTE);
}

// Volta a cabeça para o buraco de onde o corpo sai (de onde estiver), em "duracao" segundos
function recolherCabeca(chefe, duracao) {
  const { dados } = chefe;
  dados.alcance = dados.alcance ?? chefe.pose.alcance;
  colocarCabeca(chefe, dados.alcance * (1 - Math.min(1, chefe.tempoNoEstado / duracao)));
}
function cancelarAtaque(chefe) {
  esconderExtrasDaMoreia(chefe);
  chefe.botesDaCacada = [];
  chefe.estaNaCacada = false;
}

// Metade da vida: ergue o corpo e ruge
const ESTADO_FURIA_DA_MOREIA = {
  nome: 'furia',
  tempoReal: true,
  entrar(chefe) {
    cancelarAtaque(chefe);
    definirEscondida(chefe, false);
  },
  atualizar(chefe) {
    recolherCabeca(chefe, 0.3);
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.furia = 1;
    if (chefe.tempoNoEstado >= DURACAO_DA_FURIA) mudarDeEstadoDoChefe(chefe, ESTADO_ENTRANDO);
  },
};

// Apresentação: rompe o buraco no pulo da cena (apresentacaoDoMob.js) e fica provocando
const ESTADO_APRESENTANDO_A_MOREIA = {
  nome: 'apresentando',
  tempoReal: true,
  entrar(chefe) {
    cancelarAtaque(chefe);
    irParaOBuraco(chefe, chefe.buraco);
    chefe.ultimoAtaque = null;
  },
  atualizar(chefe) {
    if (chefe.tempoNoEstado < TEMPO_SAINDO + 0.2) return; // ainda dentro
    if (!chefe.dados.saiu) {
      chefe.dados.saiu = true;
      chefe.contexto.efeitos.poeira(chefe.buraco.x, 0.3, chefe.buraco.z, 1.5);
    }
    chefe.poseAlvo.subida = 1;
    chefe.poseAlvo.provocacao = 1;
    chefe.poseAlvo.riso = Math.sin(chefe.tempoNoEstado * 2.2) > 0.3 ? 1 : 0;
  },
};

// Flor de brasas (fase 2, versão 1.0.50): sai do buraco e fica nele, cuspindo pétalas
const ESTADO_FLOR = criarFlorDeBrasas({
  posarAviso: { subida: 1, recuo: 1, boca: 0.6 }, posar: { subida: 1, boca: 1 }, lerProximo: () => ESTADO_ENTRANDO,
});

// Vulcões do covil (fase 3, versão 1.0.57): os buracos cospem brasas, um depois do outro
const ESTADO_VULCOES = criarVulcoesDoCovil({
  posarAviso: { subida: 1, provocacao: 1 }, posar: { subida: 1, furia: 0.6, boca: 1 }, lerProximo: () => ESTADO_ENTRANDO,
});

// ---------- Ficha para a base (chefes.js) ----------
export const FICHA_DA_MOREIA = {
  nome: 'MOREIA',
  viveEmBuracos: true,
  criarModelo: criarMoreiaIlustrada,
  posar: posarMoreia,
  vestir: vestirMoreia,
  criarExtras: criarExtrasDaMoreia,
  atualizarExtras: atualizarExtrasDaMoreia,
  esconderExtras: esconderExtrasDaMoreia,
  raio: RAIO_DO_CORPO,
  alturaDasEstrelas: 2.6,
  alturaAMaisDoAlvo: 1.0,
  // Em pé a cabeça é alta; esticada, está no chão
  medirAlturaDoGolpe: (chefe) => (chefe.pose.alcance > 1 ? 0.6 : 1.6),
  aceleracaoNaFase2: ACELERACAO_NA_FASE_2,
  estadoDaApresentacao: ESTADO_APRESENTANDO_A_MOREIA,
  estadoDaFuria: ESTADO_FURIA_DA_MOREIA,
  estadoTonto: ESTADO_TONTA,
  // O golpe acaba quando ela puxa o corpo de volta (na caçada, só no último bote)
  acabouOGolpe: (chefe, estado) => estado === ESTADO_ENTRANDO && chefe.botesDaCacada.length === 0,
  cara: {
    semContorno: true, junta: (partes) => partes.cabeca, giro: 0.7, boca: [0, -0.15, 1.15], galo: { lugar: [0.04, 0.5, 0.3], raio: 0.16 },
    olhos: [{ lugar: [-0.36, 0.26, 0.56], raio: 0.16 }, { lugar: [0.36, 0.26, 0.56], raio: 0.18 }],
  },
  // Fica esticada para fora do buraco, onde estava tonta
  posarBravo(chefe) {
    chefe.poseAlvo.subida = 1;
    colocarCabeca(chefe, chefe.pose.alcance);
  },
  // A luta começa com ela entrando de volta no buraco
  estadoInicialDaLuta: ESTADO_ENTRANDO,
  poseZerada: POSE_ZERADA_DA_MOREIA,
};
