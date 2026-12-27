// Moradores do hub (versão 1.0.41, etapa R8; ROGUELITE.md 7, GDD 9.0.40): quem são, onde moram, o que
// dizem e quem já foi solto. A gaiola na ilha do chefe é gaiola.js; a conversa, telaDeConversa.js; os
// modelos, modelosDosMoradores.js.
// No save: personagem.moradores = { soltos: [ids], conhecidos: [ids com quem já conversou] }
import * as THREE from 'three';
import { obterSaveAtual, salvarAgora } from './save.js';
import { obterMaterial, adicionarFolhaComContorno } from './personagem.js';
import { contarBilhetesNovos, lerEntregador } from './historia.js';
import { criarModeloDoMorador, posarMorador } from './modelosDosMoradores.js';

// ===== Valores para ajustar testando =====
const DISTANCIA_PARA_OLHAR = 4; // metros: daqui ele vira para o macaquinho
const TAMANHO_DOS_MORADORES = 1.15;
// ========================================

// chefe: quem o prendeu (nome da ficha de chefes.js); chefesAntigos: quem o prendia até a versão 1.1.6 e até a 1.1.28.
// lugar: em volta do meio da ilha, na parte Praça (ilhaDeCasa.js). Sem lugar (versão 1.0.59, pedido do dono):
// não mora em casa, só se encontra nas ilhas, depois de solto (ilhaDoVendedor.js)
export const MORADORES = [
  { id: 'pelicano', nome: 'Pelicano', artigo: 'O', chefe: 'TAMARUTACA', lugar: { x: 6.9, z: -4.3 }, angulo: 0.4 },
  { id: 'eremita', nome: 'Caranguejo-eremita', artigo: 'O', chefe: 'MOREIA', chefesAntigos: ['PEIXE-LEÃO', 'CROCODILO-MARINHO'], destino: 'vai abrir uma loja numa ilha!' },
  { id: 'lontra', nome: 'Lontra', artigo: 'A', chefe: 'FOCA-LEOPARDO', lugar: { x: 11, z: -0.4 }, angulo: -0.5 },
];

// Save de antes da R8: quem estava preso com um chefe já vencido começa solto
function lerMoradores() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.moradores ??= {
    soltos: MORADORES.filter(({ chefe, chefesAntigos = [] }) => [chefe, ...chefesAntigos].some((nome) => nome && save.chefesDeAntes?.includes(nome))).map(({ id }) => id),
    conhecidos: [],
  };
  return save.moradores;
}
export const prepararMoradores = () => Boolean(lerMoradores());
export const foiSolto = (morador) => Boolean(lerMoradores()?.soltos.includes(morador.id));
export const acharMorador = (id) => MORADORES.find((morador) => morador.id === id);
// Quem este chefe ainda prende (null: ninguém, ou já solto)
export const acharPrisioneiro = (nomeDoChefe) => MORADORES.find((morador) => morador.chefe === nomeDoChefe && !foiSolto(morador)) || null;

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

const FALAS = {
  // Mora em casa depois do final verdadeiro (versão 1.0.43, correio.js)
  macaquinha: {
    primeira: ['Então esta é a nossa casa! Adorei. Só falta varrer as cascas de banana.', 'Se você for passear pelas ilhas, eu chego na última antes de você e monto um piquenique.'],
    curiosidades: ['Boa sorte lá fora! Traga conchas. Das que não andam.', 'A Lontra disse que dançamos bem. Ela viu a gente dançar?', 'O Kraken deve estar bem longe. Eu dei um belo puxão, viu?', 'Hoje o mar está bonito. Quer sentar um pouco?', 'Vai de novo? Então vou preparar as bananas.'],
  },
  pelicano: {
    primeira: ['Ufa, obrigado! Aquela Tamarutaca queria usar meu bico de saco de pancada.', 'Eu era o carteiro destas ilhas. Agora os bilhetes da macaquinha chegam pelo meu bico, sem garrafa nenhuma!'],
    curiosidades: ['Vi a macaquinha lá do alto uma vez. Ela estava olhando para cá.', 'Cabe muita carta neste bico. Peixe também, mas não conte a ninguém.', 'Guardei todos os bilhetes que você já leu. É só pedir para reler.'],
  },
  // Na ilha dele (versão 1.0.59, telaDoVendedor.js)
  eremita: {
    primeira: ['Você abriu a minha gaiola! Agora tenho uma loja. Pode olhar!'],
    curiosidades: ['Freguês! Que bom ver você. O que vai querer?', 'Já tive onze casas. Esta tem a melhor vista!', 'Curas e bolhas! Tudo fresquinho!', 'O próximo chefe é bravo. Leve alguma coisa!'],
  },
  lontra: {
    primeira: ['Brrr! Que frio fazia naquela gaiola! Adorei a sua grama.', 'Sou decoradora! Troco conchas por enfeites para a sua casa.', 'Toque em Decorar para ver. Depois é só arrastar cada um para onde quiser!'],
    curiosidades: ['Esta casa ficaria linda com umas flores. E umas bandeirinhas!', 'No gelo, pare de andar antes da beira. Eu aprendi escorregando.', 'Sabia que as lontras dormem de mãos dadas?'],
  },
};
// O sinal amarelo: ainda não conversou, ou (o Pelicano) tem bilhete novo
const temNovidade = (id) => !jaConversou(id) || (id === 'pelicano' && lerEntregador() === 'pelicano' && contarBilhetesNovos() > 0);
// Primeira conversa: as falas de chegada; nas outras, uma curiosidade
export function montarConversa(id) {
  const { primeira, curiosidades } = FALAS[id];
  return jaConversou(id) ? [sortear(curiosidades)] : primeira;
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

// { grupo, arrumar(), lerSolidos(), listar(), atualizar(segundos, x, z), conversar(id) }
// x e z são em volta do meio da ilha. hub.js põe o grupo na ilha.
export function criarMoradoresDoHub(opcoes) {
  const grupo = new THREE.Group();
  grupo.name = 'moradoresDoHub';
  const lista = MORADORES.filter(({ lugar }) => lugar).map((morador) => {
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
    casa.lugar.add(casa.giro, casa.sinal);
  }

  return {
    grupo,
    // Partida nova: aparece quem já foi solto
    arrumar() {
      quemConversa = null;
      for (const casa of lista) {
        casa.lugar.visible = foiSolto(casa.morador);
        if (!casa.lugar.visible) continue;
        if (!casa.partes) montar(casa);
        casa.sinal.visible = temNovidade(casa.morador.id);
      }
    },
    // Baixos: bloqueiam, mas o macaquinho não sobe neles
    lerSolidos: () => lista.filter((casa) => casa.lugar.visible)
      .map(({ morador }) => ({ x: morador.lugar.x, z: morador.lugar.z, raio: 0.6, altura: 0.35, soBloqueia: true, ehCoqueiro: false })),
    listar: () => lista.filter((casa) => casa.lugar.visible).map(({ morador }) => ({ ...morador, temNovidade: temNovidade(morador.id) })),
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
