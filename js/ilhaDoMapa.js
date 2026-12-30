// Entre o desenho com letras (mapasDoMundo.js, editorDeMapas.js) e a ilha montada (ilhaDeBlocos.js). A ilha montada é o
// que o sorteio devolve (sorteioDaIlha.js): { grade, pedras, altos, armadilhas, solidos } (versão 1.1.13).
import { lerMapa } from './gradeDeBlocos.js';
import { mirarFogo, RAIO_DO_BLOCO_DE_FOGO } from './sorteioDaIlha.js';

const RAIO_DO_ALTO = 0.55; // do coqueiro, no chão

// tipo: o tema dela
export function lerIlhaDoMapa(mapa, tipo) {
  const { grade, ehPiso, lerLetra } = lerMapa(mapa);
  const pedras = (mapa.pedras ?? []).map(([x, z, raio, altura, giro]) => ({ x, z, raio, altura, giro }));
  const altos = (mapa.coqueiros ?? []).map(([x, z, giro]) => ({ x, z, giro }));
  const armadilhas = (mapa.armadilhas ?? []).map(([x, z]) => ({ x, z, giro: 0, alcance: 0 }));
  const solidos = [
    ...pedras.map(({ x, z, raio }) => ({ x, z, raio })), ...altos.map(({ x, z }) => ({ x, z, raio: RAIO_DO_ALTO })),
  ];
  if (tipo === 'vulcanica') {
    for (const armadilha of armadilhas) {
      mirarFogo(armadilha, grade, solidos);
      solidos.push({ x: armadilha.x, z: armadilha.z, raio: RAIO_DO_BLOCO_DE_FOGO });
    }
  }
  return { grade, ehPiso, lerLetra, pedras, altos, armadilhas, solidos };
}

// O contrário: uma ilha sorteada vira desenho, para começar a mexer nela
const arredondar = (numero) => Math.round(numero * 100) / 100;
export function escreverMapaDaIlha({ grade, pedras, altos, armadilhas }) {
  const ate = Math.max(...grade.todos.map(([coluna]) => coluna));
  const lados = Array.from({ length: ate * 2 + 1 }, (_, i) => i - ate);
  const lerLetra = (coluna, linha) => (!grade.tem(coluna, linha) ? '.' : grade.estaCercado(coluna, linha) ? 'g' : 'a');
  const escrever = (lista, ...nomes) => lista.map((peca) => nomes.map((nome) => arredondar(peca[nome])));
  return {
    canto: [-ate, -ate],
    blocos: lados.map((linha) => lados.map((coluna) => lerLetra(coluna, linha)).join('')),
    pedras: escrever(pedras, 'x', 'z', 'raio', 'altura', 'giro'),
    coqueiros: escrever(altos, 'x', 'z', 'giro'),
    armadilhas: escrever(armadilhas, 'x', 'z'),
  };
}
