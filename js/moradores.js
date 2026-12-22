// Moradores do hub (versão 1.0.41, etapa R8; ROGUELITE.md 7, GDD 9.0.40): quem são, onde moram, o que
// dizem e quem já foi solto. A gaiola na ilha do chefe é gaiola.js; a conversa, telaDeConversa.js; os
// modelos, modelosDosMoradores.js.
// No save: personagem.moradores = { soltos: [ids], conhecidos: [ids com quem já conversou] }
import * as THREE from 'three';
import { obterSaveAtual, salvarAgora } from './save.js';
import { contarPerolasLivres, daParaMelhorar } from './melhorias.js';
import { CHEFES_DO_CATALOGO, TOTAL_DO_CATALOGO, chefeEstaAberto, contarDescobertos, lerFeitosContraOChefe } from './catalogo.js';
import { obterMaterial, adicionarFolhaComContorno } from './personagem.js';
import { contarBilhetesNovos, contarChegadas, lerEntregador } from './historia.js';
import { criarModeloDoMorador, posarMorador, criarPoleiro, ALTURA_DO_POLEIRO } from './modelosDosMoradores.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_PARA_CONVERSAR = 1.9; // metros
const DISTANCIA_PARA_OLHAR = 4; // metros: daqui ele vira para o macaquinho
const TAMANHO_DOS_MORADORES = 1.15;
// ========================================

// chefe: quem o prendeu (nome da ficha de chefes.js; null: mora lá desde o começo).
// lugar: em volta do meio da ilha, longe da ostra e do livro (os botões não se misturam)
export const MORADORES = [
  { id: 'tartaruga', nome: 'Tartaruga', chefe: null, lugar: { x: 0.8, z: -1.3 }, angulo: -0.5 },
  // Versão 1.0.45 (pedido do dono): depois de uma derrota ele anima o macaquinho
  { id: 'vovo', nome: 'Vovô Macaco', chefe: null, lugar: { x: -0.9, z: 1.9 }, angulo: 0.6 },
  { id: 'pelicano', nome: 'Pelicano', artigo: 'O', chefe: 'TAMARUTACA', lugar: { x: -5.7, z: 1.7 }, angulo: 1.1 },
  { id: 'eremita', nome: 'Caranguejo-eremita', artigo: 'O', chefe: 'PEIXE-LEÃO', lugar: { x: 7, z: -0.9 }, angulo: -1 },
  { id: 'lontra', nome: 'Lontra', artigo: 'A', chefe: 'FOCA-LEOPARDO', lugar: { x: -3.4, z: 5.6 }, angulo: 1.7 },
  { id: 'papagaio', nome: 'Papagaio pirata', artigo: 'O', chefe: 'KRAKEN', lugar: { x: -1.7, z: -6.6 }, angulo: 0.3 },
];

// Save de antes da R8: quem estava preso com um chefe já vencido começa solto
function lerMoradores() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.moradores ??= {
    soltos: MORADORES.filter(({ chefe }) => chefe && save.perolas?.conquistas.includes('chefe-' + chefe)).map(({ id }) => id),
    conhecidos: [],
  };
  return save.moradores;
}
export const prepararMoradores = () => Boolean(lerMoradores());
export const moraEmCasa = (morador) => morador.chefe === null || Boolean(lerMoradores()?.soltos.includes(morador.id));
export const acharMorador = (id) => MORADORES.find((morador) => morador.id === id);
// Quem este chefe ainda prende (null: ninguém, ou já solto)
export const acharPrisioneiro = (nomeDoChefe) => MORADORES.find((morador) => morador.chefe === nomeDoChefe && !moraEmCasa(morador)) || null;

export function registrarSolto(id) {
  const moradores = lerMoradores();
  if (!moradores || moradores.soltos.includes(id)) return;
  moradores.soltos.push(id);
  salvarAgora();
}
export const jaConversou = (id) => Boolean(lerMoradores()?.conhecidos.includes(id));
export function registrarConversa(id) {
  const moradores = lerMoradores();
  if (!moradores || moradores.conhecidos.includes(id)) return;
  moradores.conhecidos.push(id);
  salvarAgora();
}

// ---------- Falas ----------

const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

// O que fazer agora, do mais importante para o menos
function dizerOQueFazer() {
  const conhecidos = listarChefesQueJaAparecem();
  const chefesQueFaltam = conhecidos.filter((chefe) => !chefeEstaAberto(chefe.chave));
  if (daParaMelhorar()) return 'Você tem ' + (contarPerolasLivres() === 1 ? 'uma pérola guardada' : contarPerolasLivres() + ' pérolas guardadas') + '! Vá até a ostra e fique mais forte.';
  if (chefesQueFaltam.length === conhecidos.length) return 'Siga a placa e atravesse a areia. Dê um tapa num bicho, depois outro, e ele é seu!';
  const preso = MORADORES.find((morador) => !moraEmCasa(morador));
  if (preso) return 'Ainda há amigos presos pelos chefes por aí. Vença cada um deles e abra a gaiola.';
  if (chefesQueFaltam.length > 0) return 'Falta vencer ' + chefesQueFaltam[0].nome + '. Olhe o céu: cada ilha tem o seu dono.';
  if (contarDescobertos() < TOTAL_DO_CATALOGO) return 'O livro do toco ainda tem páginas em branco. Capture um bicho de cada tipo.';
  return 'Você já venceu todo mundo! Agora é só visitar a macaquinha sempre que der saudade.';
}

// Chefe de ilha que ainda não entra no sorteio fica em segredo (versão 1.0.47)
function listarChefesQueJaAparecem() {
  return CHEFES_DO_CATALOGO.filter((chefe) => !chefe.soDepoisDaChegada || contarChegadas() > 0);
}

// Papagaio: dica do chefe que falta vencer; senão, do que mais derrota o jogador
function dizerDicaDeChefe() {
  const conhecidos = listarChefesQueJaAparecem();
  const falta = conhecidos.find((chefe) => !chefeEstaAberto(chefe.chave));
  if (falta) return 'Croac! ' + falta.nome + ' ainda está de pé. ' + falta.dica;
  const lerDerrotas = (chefe) => lerFeitosContraOChefe(chefe.chave).derrotas ?? 0;
  const pior = conhecidos.reduce((maior, chefe) => (lerDerrotas(chefe) > lerDerrotas(maior) ? chefe : maior));
  if (lerDerrotas(pior) === 0) {
    const qualquer = sortear(conhecidos);
    return 'Croac! Nenhum chefe anda derrotando você! Mas lembre, ' + qualquer.nome + ': ' + qualquer.dica;
  }
  return 'Croac! Quem mais derruba você é ' + pior.nome + ' (' + lerDerrotas(pior) + (lerDerrotas(pior) === 1 ? ' vez' : ' vezes') + '). ' + pior.dica;
}

// Vovô Macaco, depois de uma derrota: primeiro sobre o que aconteceu, depois o recado dele
const CONSOLOS = [
  'Ô, meu netinho, vem cá. Cair no mar faz parte. Até eu já caí, e olha que eu sabia nadar!',
  'Molhou o topete de novo, meu neto? Seca ele no sol e levanta essa cabeça.',
  'Eu vi tudo daqui, meu neto. Você foi mais longe do que imagina!',
];
const RECADOS_DO_VOVO = [
  'Nunca desista! Siga o seu sonho até o fim. A macaquinha está esperando por você.',
  'Quem segue os seus sonhos cai sete vezes e levanta oito. Nunca desista, meu neto!',
  'Sonho bom é sonho teimoso. Não desista nunca, e o mar vai abrir caminho para você.',
  'Eu atravessei este mar inteiro atrás da sua avó. Nunca desisti do meu sonho. Não desista do seu!',
  'Todo grande macaco já foi um macaquinho que não desistiu. Vai lá e segue o seu sonho!',
  'Perder é só o sonho pedindo mais uma tentativa. Nunca desista!',
];
export function montarAnimoDoVovo(nomeDoChefe) {
  const chefe = nomeDoChefe && CHEFES_DO_CATALOGO.find(({ chave }) => chave === nomeDoChefe);
  const consolo = chefe && Math.random() < 0.6 ? chefe.nome + ' ganhou só desta vez, meu neto. Ninguém ganha de um macaco teimoso para sempre!' : sortear(CONSOLOS);
  return [consolo, sortear(RECADOS_DO_VOVO)];
}

const FALAS = {
  vovo: {
    primeira: ['Meu netinho! Vim ficar aqui na sua casa, para torcer de perto.', 'Lembre do que o vovô diz: nunca desista e siga os seus sonhos.'],
    curiosidades: [...RECADOS_DO_VOVO, 'No meu tempo a gente dava tapa em bicho muito maior. E descalço!', 'Quer uma banana? Ih, comi. Desculpe, meu neto.'],
  },
  // Mora em casa depois do final verdadeiro (versão 1.0.43, correio.js)
  macaquinha: {
    primeira: ['Então esta é a nossa casa! Adorei. Só falta varrer as cascas de banana.', 'Se você for passear pelas ilhas, eu chego na última antes de você e monto um piquenique.'],
    curiosidades: ['Boa sorte lá fora! Traga conchas. Das que não andam.', 'A Tartaruga disse que dançamos bem. Ela viu a gente dançar?', 'O Kraken deve estar bem longe. Eu dei um belo puxão, viu?', 'Hoje o mar está bonito. Quer sentar um pouco?', 'Vai de novo? Então vou preparar as bananas.'],
  },
  tartaruga: {
    primeira: ['Olá, pequeno! Moro aqui há duzentos anos e nunca vi o mar tão bravo.', 'O Kraken separou você da macaquinha. Ela está depois do cemitério de navios.'],
    curiosidades: ['Devagar também se chega. Mas correr ajuda quando a sombra aparece no chão.', 'Perder não apaga nada: suas pérolas e seus amigos ficam.', 'Dizem que as ilhas trocam de lugar toda vez que você sai de casa.', 'O livro no toco? Fui eu que escrevi. Quer dizer, comecei.'],
    dizer: dizerOQueFazer,
  },
  pelicano: {
    primeira: ['Ufa, obrigado! Aquela Tamarutaca queria usar meu bico de saco de pancada.', 'Eu era o carteiro destas ilhas. Agora os bilhetes da macaquinha chegam pelo meu bico, sem garrafa nenhuma!'],
    curiosidades: ['Vi a macaquinha lá do alto uma vez. Ela estava olhando para cá.', 'Cabe muita carta neste bico. Peixe também, mas não conte a ninguém.', 'Guardei todos os bilhetes que você já leu. É só pedir para reler.'],
  },
  eremita: {
    primeira: ['Você abriu a gaiola! E a minha concha nem arranhou!', 'O Peixe-leão espetava quem chegasse perto. Aqui é bem mais calmo.'],
    curiosidades: ['Já tive onze casas. Esta tem a melhor vista.', 'Estou juntando conchas bonitas. Um dia abro uma lojinha.', 'Coral quebra com um golpe só. Às vezes tem bicho dentro!'],
  },
  lontra: {
    primeira: ['Brrr! Que frio fazia naquela gaiola! Adorei a sua grama.', 'Sou decoradora! Troco cocos dourados por enfeites para a sua casa.', 'Toque em Decorar para ver. Trocar o que já é seu é de graça!'],
    curiosidades: ['Esta casa ficaria linda com umas flores. E umas bandeirinhas!', 'No gelo, pare de andar antes da beira. Eu aprendi escorregando.', 'Sabia que as lontras dormem de mãos dadas?'],
  },
  papagaio: {
    primeira: ['Croac! Livre! O Kraken afundou meu navio e ainda ficou com o meu biscoito!', 'Conheço todos os chefes deste mar. Fale comigo e eu conto os segredos deles.'],
    curiosidades: ['Croac! Bicho jogado machuca mais do que bicho na mão.', 'Bolha dourada em volta do chefe? Nada passa. Guarde o bicho!'],
    dizer: dizerDicaDeChefe,
  },
};
// O sinal amarelo: ainda não conversou, ou (o Pelicano) tem bilhete novo
const temNovidade = (id) => !jaConversou(id) || (id === 'pelicano' && lerEntregador() === 'pelicano' && contarBilhetesNovos() > 0);
// Primeira conversa: as falas de chegada; nas outras, o que ele tem para dizer e uma curiosidade
export function montarConversa(id) {
  const { primeira, curiosidades, dizer } = FALAS[id];
  const comeco = jaConversou(id) ? [] : primeira;
  return [...comeco, ...(dizer ? [dizer()] : []), ...(comeco.length === 0 ? [sortear(curiosidades)] : [])];
}

// ---------- Em casa ----------

// O sinal de "novidade" em cima de quem ainda não conversou
export function criarSinal(opcoes) {
  const sinal = new THREE.Group();
  const amarelo = obterMaterial(0xffd23a, opcoes, { brilho: 0x5a4000 });
  adicionarFolhaComContorno(sinal, 'sinal-traco', [[-0.07, 0.42, 0], [0.07, 0.42, 0], [0.04, 0.14, 0], [-0.04, 0.14, 0]], amarelo, opcoes, 1.35);
  adicionarFolhaComContorno(sinal, 'sinal-ponto', [[-0.05, 0.08, 0], [0.05, 0.08, 0], [0.05, -0.02, 0], [-0.05, -0.02, 0]], amarelo, opcoes, 1.6);
  return sinal;
}

// { grupo, arrumar(), lerSolidos(), acharMaisPerto(x, z), atualizar(segundos, x, z), conversar(id) }
// x e z são em volta do meio da ilha. hub.js põe o grupo na ilha.
export function criarMoradoresDoHub(opcoes) {
  const grupo = new THREE.Group();
  grupo.name = 'moradoresDoHub';
  const lista = MORADORES.map((morador) => {
    const lugar = new THREE.Group();
    lugar.position.set(morador.lugar.x, 0, morador.lugar.z);
    lugar.scale.setScalar(TAMANHO_DOS_MORADORES);
    lugar.visible = false;
    grupo.add(lugar);
    return { morador, lugar, giro: null, partes: null, sinal: null, fala: 0, tempo: Math.random() * 6 };
  });
  let quemConversa = null;

  // O modelo só é feito quando ele vai morar em casa
  function montar(casa) {
    const { modelo, partes } = criarModeloDoMorador(casa.morador.id, opcoes);
    casa.partes = partes;
    casa.giro = new THREE.Group();
    casa.giro.rotation.y = casa.morador.angulo;
    casa.giro.add(modelo);
    casa.sinal = criarSinal(opcoes);
    casa.sinal.position.y = 1.4;
    if (casa.morador.id === 'papagaio') {
      casa.lugar.add(criarPoleiro(opcoes));
      casa.giro.position.y = ALTURA_DO_POLEIRO;
      casa.sinal.position.y += ALTURA_DO_POLEIRO - 0.1;
    }
    casa.lugar.add(casa.giro, casa.sinal);
  }

  return {
    grupo,
    // Partida nova: aparece quem já foi solto
    arrumar() {
      quemConversa = null;
      for (const casa of lista) {
        casa.lugar.visible = moraEmCasa(casa.morador);
        if (!casa.lugar.visible) continue;
        if (!casa.partes) montar(casa);
        casa.sinal.visible = temNovidade(casa.morador.id);
      }
    },
    // Baixos: bloqueiam, mas o macaquinho não sobe neles
    lerSolidos: () => lista.filter((casa) => casa.lugar.visible)
      .map(({ morador }) => ({ x: morador.lugar.x, z: morador.lugar.z, raio: morador.id === 'papagaio' ? 0.35 : 0.6, altura: 0.35, soBloqueia: true, ehCoqueiro: false })),
    acharMaisPerto(x, z) {
      const casa = lista.find(({ morador, lugar }) => lugar.visible && Math.hypot(x - morador.lugar.x, z - morador.lugar.z) < DISTANCIA_PARA_CONVERSAR);
      return casa ? casa.morador : null;
    },
    // id: quem está falando (null: ninguém)
    conversar(id) {
      quemConversa = id;
      const casa = lista.find(({ morador }) => morador.id === id);
      if (casa) casa.sinal.visible = false;
    },
    atualizar(segundos, x, z) {
      for (const casa of lista) {
        if (!casa.lugar.visible) continue;
        const { morador } = casa;
        casa.tempo += segundos;
        const distancia = Math.hypot(x - morador.lugar.x, z - morador.lugar.z);
        const alvo = distancia < DISTANCIA_PARA_OLHAR ? Math.atan2(x - morador.lugar.x, z - morador.lugar.z) : morador.angulo;
        const falta = Math.atan2(Math.sin(alvo - casa.giro.rotation.y), Math.cos(alvo - casa.giro.rotation.y));
        casa.giro.rotation.y += falta * (1 - Math.exp(-4 * segundos));
        casa.fala += ((quemConversa === morador.id ? 1 : 0) - casa.fala) * (1 - Math.exp(-8 * segundos));
        casa.sinal.position.x = 0;
        casa.sinal.scale.y = 1 + Math.sin(casa.tempo * 5) * 0.12;
        casa.sinal.rotation.y = Math.sin(casa.tempo * 2) * 0.5;
        posarMorador(casa.partes, { tempo: casa.tempo, fala: casa.fala });
      }
    },
  };
}
