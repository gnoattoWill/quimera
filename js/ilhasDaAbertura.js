// Ilhas da cutscene de abertura (versão 1.0.27, pedido do dono: "a câmera passando por todas as
// ilhas até chegar no hub"; decisão do dono: todas em cima só na cena; GDD 3).
// No jogo, as ilhas sobem uma de cada vez. Na abertura, a fila inteira aparece de uma vez, reto
// para o norte: o hub (0), a ilha 1 (essas duas são as do arquipélago, mapaDaArena.js), as ilhas
// 2, 3 e 4 (na ordem sorteada da partida, versão 1.0.37) e a final, com a macaquinha. Só o desenho:
// ninguém anda nelas. Há um modelo de cada tipo; o da ilha 1 fica escondido.
// Quando a cena acaba elas afundam e somem; o jogo segue com as 2 ilhas de sempre.
// Os modelos são criados uma vez; o chão, em blocos e sem emenda com as pontes, é desenhado quando a cena começa.
import { criarCantinhoDaMacaquinha } from './ilhaDaMacaquinha.js';
import { criarModeloDeBlocos } from './ilhaDeBlocos.js';
import { TAMANHO_DO_BLOCO } from './gradeDeBlocos.js';
import { medirCostaDaIlha } from './ilhas.js';
import { obterMapa } from './mapasDoDono.js';
import { MAPAS } from './mapasDoMundo.js';
import { criarPonte } from './ponteDeBlocos.js';

const SEGUNDOS_PARA_AFUNDAR = 2.5;
const SEMENTE = 11; // do sorteio das pedras: na abertura elas são sempre iguais

const [, LINHAS_ATE_A_PROXIMA] = MAPAS.ponteReta.leva; // para o norte: menos que zero

// config: { cena, agua, paletas: { tropical, vulcanica, gelo }, opcoes, alturaDoFundo, raioDoRaso, alturaEmQueORasoAparece }
// Devolve { centroDaFinal, primeiraPonte, arrumar(ordem), mostrar(gradeDaIlha1), afundar(), esconder(), atualizar(segundos) }.
export function criarIlhasDaAbertura(config) {
  const { cena, agua, alturaDoFundo } = config;
  const metrosAteAProxima = LINHAS_ATE_A_PROXIMA * TAMANHO_DO_BLOCO;
  // Ilhas 2, 3, 4 e a final, no norte da ilha 1 (uma ponte depois da casa)
  const guardar = (grupo) => {
    grupo.visible = false;
    cena.add(grupo);
    return grupo;
  };
  const modelos = {};
  let mapaDaCosta = null; // as de chefe têm todas a mesma forma (sorteioDaIlha.js), um mapa serve às três
  for (const tipo of Object.keys(config.paletas)) {
    const modelo = criarModeloDeBlocos(config.paletas[tipo], config.opcoes, tipo, { temArmadilhas: false });
    modelo.sortear(SEMENTE, true);
    mapaDaCosta = modelo.mapaDaCosta;
    modelos[tipo] = modelo;
    guardar(modelo.grupo);
  }
  const ilhas = [2, 3, 4, 5].map((numero) => ({ modelo: null, grupo: null, tipo: 'tropical', x: 0, z: numero * metrosAteAProxima }));
  ilhas[3].modelo = criarModeloDeBlocos(config.paletas.tropical, config.opcoes, 'tropical', { temArmadilhas: false, temSorteio: false });
  ilhas[3].grupo = guardar(ilhas[3].modelo.grupo);
  ilhas[3].grupo.add(criarCantinhoDaMacaquinha(config.opcoes).grupo); // a mesma da partida (versão 1.0.77)
  ilhas[3].grupo.position.set(0, alturaDoFundo, ilhas[3].z);

  // Pontes da ilha 1 para a 2, da 2 para a 3, da 3 para a 4 e da 4 para a final (para -z)
  const pontes = ilhas.map((ilha) => {
    const ponte = criarPonte(config.opcoes);
    ponte.escolher(obterMapa('ponteReta'), () => false); // as ilhas entram em desenharTudo
    guardar(ponte.grupo).position.set(0, alturaDoFundo, ilha.z - metrosAteAProxima);
    return ponte;
  });
  const pecas = [...ilhas, ...pontes]; // tudo o que sobe e desce junto

  // O chão da fila: cada peça olha as vizinhas, a de trás e a da frente
  function desenharTudo(gradeDaIlha1) {
    ilhas[3].modelo.sortear(SEMENTE, false, obterMapa('macaquinha')); // o dono pode ter mudado o desenho (editorDeMapas.js)
    const grades = [gradeDaIlha1, ...ilhas.map((ilha) => ilha.modelo.grade)];
    const temIlha = (indice, coluna, linha) => Boolean(grades[indice]?.tem(coluna, linha));
    const temPonte = (indice, coluna, linha) => Boolean(pontes[indice]?.grade.tem(coluna, linha));
    pontes.forEach((ponte, i) => ponte.escolher(obterMapa('ponteReta'), (coluna, linha) => temIlha(i, coluna, linha) || temIlha(i + 1, coluna, linha - LINHAS_ATE_A_PROXIMA)));
    agua.definirLugaresDaAbertura(ilhas, pontes.map((ponte) => ({ x: ponte.meio.x, z: ponte.grupo.position.z + ponte.meio.z })), mapaDaCosta, ilhas[3].modelo.mapaDaCosta, pontes[0].mapaDaCosta);
    pontes.forEach((ponte, i) => {
      const tipo = i === 0 ? 'tropical' : ilhas[i - 1].tipo; // da cor da ilha de onde sai
      ponte.desenhar(config.paletas[tipo], tipo, 0, ponte.grupo.position.z, (coluna, linha) => temPonte(i, coluna, linha) || temIlha(i, coluna, linha) || temIlha(i + 1, coluna, linha - LINHAS_ATE_A_PROXIMA));
    });
    ilhas.forEach((ilha, i) => {
      ilha.modelo.desenharPiso(0, ilha.z, (coluna, linha) => temIlha(i + 1, coluna, linha) || temPonte(i + 1, coluna, linha) || temPonte(i, coluna, linha + LINHAS_ATE_A_PROXIMA));
    });
  }

  let altura = alturaDoFundo;
  let tempoAfundando = -1; // >= 0: afundando

  function mudarAltura(novaAltura) {
    altura = novaAltura;
    const aparece = altura > alturaDoFundo + 0.5;
    for (const peca of pecas) {
      peca.grupo.position.y = altura;
      peca.grupo.visible = aparece;
    }
    const temRaso = altura > config.alturaEmQueORasoAparece;
    agua.definirCostaDaAbertura(medirCostaDaIlha(altura), temRaso ? config.raioDoRaso : 0);
  }

  return {
    centroDaFinal: ilhas[3],
    grupoDaFinal: ilhas[3].grupo,
    primeiraPonte: pontes[0], // sai da ilha 1, que é do arquipélago
    // Partida nova: põe o modelo do tipo sorteado em cada lugar (ordem: os tipos das ilhas 1 a 3)
    arrumar(ordem) {
      for (const modelo of Object.values(modelos)) modelo.grupo.visible = false;
      // Falta uma na ordem, e o Abismo (etapa R12) não tem modelo aqui: no lugar vai um tipo que não saiu
      const sobraram = Object.keys(modelos).filter((tipo) => !ordem.slice(1).includes(tipo));
      for (let i = 0; i < 3; i++) {
        const tipo = modelos[ordem[i + 1]] ? ordem[i + 1] : sobraram.pop();
        Object.assign(ilhas[i], { tipo, modelo: modelos[tipo], grupo: modelos[tipo].grupo });
        ilhas[i].grupo.position.set(0, altura, ilhas[i].z);
      }
      mudarAltura(altura);
    },
    // Todas em cima, já (começo da cena)
    mostrar(gradeDaIlha1) {
      desenharTudo(gradeDaIlha1);
      tempoAfundando = -1;
      mudarAltura(0);
    },
    // A cena acabou: afundam devagar
    afundar() {
      if (altura > alturaDoFundo) tempoAfundando = 0;
    },
    // Pulou a cena: somem na hora
    esconder() {
      tempoAfundando = -1;
      mudarAltura(alturaDoFundo);
    },
    atualizar(segundos) {
      if (tempoAfundando < 0) return;
      tempoAfundando += segundos;
      const fracao = Math.min(1, tempoAfundando / SEGUNDOS_PARA_AFUNDAR);
      mudarAltura(alturaDoFundo * fracao * fracao * (3 - 2 * fracao));
      if (fracao >= 1) tempoAfundando = -1;
    },
  };
}
