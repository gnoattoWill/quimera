// Ilhas da cutscene de abertura (versão 1.0.27, pedido do dono: "a câmera passando por todas as
// ilhas até chegar no hub"; decisão do dono: todas em cima só na cena; GDD 3).
// No jogo, as ilhas sobem uma de cada vez. Na abertura, a fila inteira aparece de uma vez, reto
// para o norte: a casa (0), a ilha tropical (essas duas são as do arquipélago, mapaDaArena.js), a
// vulcânica e a da macaquinha (versão 1.3.0; eram mais três). Só o desenho: ninguém anda nelas.
// Quando a cena acaba elas afundam e somem.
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

// config: { cena, agua, paletas: { tropical, vulcanica }, opcoes, alturaDoFundo, raioDoRaso, alturaEmQueORasoAparece }
// Devolve { centroDaFinal, grupoDaFinal, primeiraPonte, mostrar(gradeDaIlha1), afundar(), esconder(), atualizar(segundos) }.
export function criarIlhasDaAbertura(config) {
  const { cena, agua, alturaDoFundo } = config;
  const metrosAteAProxima = LINHAS_ATE_A_PROXIMA * TAMANHO_DO_BLOCO;
  const guardar = (grupo) => {
    grupo.visible = false;
    cena.add(grupo);
    return grupo;
  };
  // numero: quantas pontes depois da casa
  const criarIlha = (tipo, numero, opcoesDoModelo) => {
    const modelo = criarModeloDeBlocos(config.paletas[tipo], config.opcoes, tipo, { temArmadilhas: false, ...opcoesDoModelo });
    const ilha = { tipo, modelo, grupo: guardar(modelo.grupo), x: 0, z: numero * metrosAteAProxima };
    ilha.grupo.position.set(0, alturaDoFundo, ilha.z);
    return ilha;
  };
  const vulcanica = criarIlha('vulcanica', 2);
  vulcanica.modelo.sortear(SEMENTE, true);
  const final = criarIlha('tropical', 3, { temSorteio: false });
  final.grupo.add(criarCantinhoDaMacaquinha(config.opcoes).grupo); // a mesma da partida (versão 1.0.77)
  const ilhas = [vulcanica, final];

  // Pontes da tropical para a vulcânica e dela para a final (para -z)
  const pontes = ilhas.map((ilha) => {
    const ponte = criarPonte(config.opcoes);
    ponte.escolher(obterMapa('ponteReta'), () => false); // as ilhas entram em desenharTudo
    guardar(ponte.grupo).position.set(0, alturaDoFundo, ilha.z - metrosAteAProxima);
    return ponte;
  });
  const pecas = [...ilhas, ...pontes]; // tudo o que sobe e desce junto

  // O chão da fila: cada peça olha as vizinhas, a de trás e a da frente
  function desenharTudo(gradeDaIlha1) {
    final.modelo.sortear(SEMENTE, false, obterMapa('macaquinha')); // o dono pode ter mudado o desenho (editorDeMapas.js)
    const grades = [gradeDaIlha1, ...ilhas.map((ilha) => ilha.modelo.grade)];
    const temIlha = (indice, coluna, linha) => Boolean(grades[indice]?.tem(coluna, linha));
    const temPonte = (indice, coluna, linha) => Boolean(pontes[indice]?.grade.tem(coluna, linha));
    pontes.forEach((ponte, i) => ponte.escolher(obterMapa('ponteReta'), (coluna, linha) => temIlha(i, coluna, linha) || temIlha(i + 1, coluna, linha - LINHAS_ATE_A_PROXIMA)));
    agua.definirLugaresDaAbertura(ilhas, pontes.map((ponte) => ({ x: ponte.meio.x, z: ponte.grupo.position.z + ponte.meio.z })), vulcanica.modelo.mapaDaCosta, final.modelo.mapaDaCosta, pontes[0].mapaDaCosta);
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
    centroDaFinal: final,
    grupoDaFinal: final.grupo,
    primeiraPonte: pontes[0], // sai da ilha 1, que é do arquipélago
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
