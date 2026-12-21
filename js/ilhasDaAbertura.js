// Ilhas da cutscene de abertura (versão 1.0.27, pedido do dono: "a câmera passando por todas as
// ilhas até chegar no hub"; decisão do dono: todas em cima só na cena; GDD 3).
// No jogo, as ilhas sobem uma de cada vez. Na abertura, a fila inteira aparece de uma vez, reto
// para o norte: o hub (0), a ilha 1 (essas duas são as do arquipélago, mapaDaArena.js), as ilhas
// 2 e 3 (tropicais), a 4 (vulcânica) e a final, com a macaquinha. Só o desenho: ninguém anda nelas.
// Quando a cena acaba elas afundam e somem; o jogo segue com as 2 ilhas de sempre.
// Os modelos são criados uma vez (a geometria é a mesma das ilhas do jogo, guardada em ilhas.js).
import { criarModeloDaIlha, criarModeloDaPassagem, medirCostaDaIlha, medirCostaDaPassagem } from './ilhas.js';

const SEGUNDOS_PARA_AFUNDAR = 2.5;

// config: { cena, agua, paletaTropical, paletaVulcanica, opcoes, distanciaEntreIlhas, entrada,
// comprimentoDaPassagem, alturaDoFundo, raioDoRaso, larguraDoRasoDaPassagem, alturaEmQueORasoAparece }
// Devolve { centroDaFinal, mostrar(), afundar(), esconder(), atualizar(segundos) }.
export function criarIlhasDaAbertura(config) {
  const { cena, agua, distanciaEntreIlhas, entrada, comprimentoDaPassagem, alturaDoFundo } = config;
  // Ilhas 2, 3, 4 e a final, no norte da ilha 1 (que fica em z = -distanciaEntreIlhas)
  const ilhas = [
    { numero: 2, ehVulcanica: false },
    { numero: 3, ehVulcanica: false },
    { numero: 4, ehVulcanica: true },
    { numero: 5, ehVulcanica: false },
  ].map(({ numero, ehVulcanica }) => {
    const paleta = ehVulcanica ? config.paletaVulcanica : config.paletaTropical;
    const modelo = criarModeloDaIlha(paleta, config.opcoes, numero % 2, ehVulcanica);
    const z = -numero * distanciaEntreIlhas;
    modelo.grupo.position.set(0, alturaDoFundo, z);
    modelo.grupo.visible = false;
    cena.add(modelo.grupo);
    return { grupo: modelo.grupo, x: 0, z };
  });
  // Passagens da ilha 1 para a 2, da 2 para a 3, da 3 para a 4 e da 4 para a final (para -z)
  const passagens = ilhas.map((ilha) => {
    const grupo = criarModeloDaPassagem(config.paletaTropical, config.opcoes, comprimentoDaPassagem);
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
