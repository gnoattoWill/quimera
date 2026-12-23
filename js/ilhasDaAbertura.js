// Ilhas da cutscene de abertura (versão 1.0.27, pedido do dono: "a câmera passando por todas as
// ilhas até chegar no hub"; decisão do dono: todas em cima só na cena; GDD 3).
// No jogo, as ilhas sobem uma de cada vez. Na abertura, a fila inteira aparece de uma vez, reto
// para o norte: o hub (0), a ilha 1 (essas duas são as do arquipélago, mapaDaArena.js), as ilhas
// 2, 3 e 4 (na ordem sorteada da partida, versão 1.0.37) e a final, com a macaquinha. Só o desenho:
// ninguém anda nelas. Há um modelo de cada tipo; o da ilha 1 fica escondido.
// Quando a cena acaba elas afundam e somem; o jogo segue com as 2 ilhas de sempre.
// Os modelos são criados uma vez (a geometria é a mesma das ilhas do jogo, guardada em ilhas.js).
import { criarCantinhoDaMacaquinha } from './ilhaDaMacaquinha.js';
import { DISPOSICAO_DA_FINAL, criarModeloDaIlha, criarModeloDaPassagem, medirCostaDaIlha, medirCostaDaPassagem } from './ilhas.js';

const SEGUNDOS_PARA_AFUNDAR = 2.5;

// config: { cena, agua, paletas: { tropical, recife, vulcanica, gelo }, opcoes, distanciaEntreIlhas, entrada,
// comprimentoDaPassagem, alturaDoFundo, raioDoRaso, larguraDoRasoDaPassagem, alturaEmQueORasoAparece }
// Devolve { centroDaFinal, arrumar(ordem), mostrar(), afundar(), esconder(), atualizar(segundos) }.
export function criarIlhasDaAbertura(config) {
  const { cena, agua, distanciaEntreIlhas, entrada, comprimentoDaPassagem, alturaDoFundo } = config;
  // Ilhas 2, 3, 4 e a final, no norte da ilha 1 (que fica em z = -distanciaEntreIlhas)
  const criarModelo = (tipo, disposicao) => {
    const { grupo } = criarModeloDaIlha(config.paletas[tipo], config.opcoes, disposicao, tipo);
    grupo.visible = false;
    cena.add(grupo);
    return grupo;
  };
  const modelos = {};
  Object.keys(config.paletas).forEach((tipo, i) => {
    modelos[tipo] = criarModelo(tipo, i % 2);
  });
  const ilhas = [2, 3, 4, 5].map((numero) => ({ grupo: null, x: 0, z: -numero * distanciaEntreIlhas }));
  ilhas[3].grupo = criarModelo('tropical', DISPOSICAO_DA_FINAL);
  ilhas[3].grupo.add(criarCantinhoDaMacaquinha(config.opcoes).grupo); // a mesma da partida (versão 1.0.77)
  ilhas[3].grupo.position.set(0, alturaDoFundo, ilhas[3].z);

  // Passagens da ilha 1 para a 2, da 2 para a 3, da 3 para a 4 e da 4 para a final (para -z)
  const passagens = ilhas.map((ilha) => {
    const grupo = criarModeloDaPassagem(config.paletas.tropical, config.opcoes, comprimentoDaPassagem);
    const az = ilha.z + distanciaEntreIlhas - entrada;
    grupo.position.set(0, alturaDoFundo, az);
    grupo.visible = false;
    cena.add(grupo);
    return { grupo, ax: 0, az, bx: 0, bz: az - comprimentoDaPassagem };
  });
  agua.definirLugaresDaAbertura(ilhas, passagens);
  const pecas = [...ilhas, ...passagens]; // tudo o que sobe e desce junto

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
    agua.definirCostaDaAbertura(
      medirCostaDaIlha(altura), temRaso ? config.raioDoRaso : 0,
      medirCostaDaPassagem(altura), temRaso ? config.larguraDoRasoDaPassagem : 0
    );
  }

  return {
    centroDaFinal: ilhas[3],
    grupoDaFinal: ilhas[3].grupo,
    // Partida nova: põe o modelo do tipo sorteado em cada lugar (ordem: os tipos das ilhas 1 a 4)
    arrumar(ordem) {
      for (const modelo of Object.values(modelos)) modelo.visible = false;
      // Abismo e Mangue (etapa R12) não têm modelo aqui: no lugar deles vai um tipo que não saiu
      const sobraram = Object.keys(modelos).filter((tipo) => !ordem.slice(1).includes(tipo));
      for (let i = 0; i < 3; i++) {
        ilhas[i].grupo = modelos[ordem[i + 1]] || modelos[sobraram.pop()];
        ilhas[i].grupo.position.set(0, altura, ilhas[i].z);
      }
      mudarAltura(altura);
    },
    // Todas em cima, já (começo da cena)
    mostrar() {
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
