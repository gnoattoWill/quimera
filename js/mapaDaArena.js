// Arena do Arcade (versão 0.20.60, decisão do dono; GDD 8.2): um mapa próprio, plano e redondo,
// com 20 m de raio, cercado por um paredão de rocha alto demais para escalar. Chão, céu e mobs do
// bioma do chefe (uma arena para o Cerrado e outra para a Caatinga). Sem árvores nem coleta no
// meio. O desenho é gerado aqui (não vem do editor de mapa) e montado por mapaDeGrade.js.
import { criarMapaDeGrade } from './mapaDeGrade.js';

const TAMANHO_DA_ARENA = 56; // quadradinhos de 1 m (a ilha inteira)
const RAIO_DA_ARENA = 20; // metros: o chão onde se luta
const RAIO_DO_PAREDAO = 24; // metros: do fim do chão até aqui, rocha; depois, água funda
const ALTURA_DO_PAREDAO = '7'; // plataforma de 7 m (o fôlego da escalada só dá ~5 m)
const RAIO_DOS_MOBS = 13; // metros: onde os mobs ficam guardados (as ondas os chamam)

// Um símbolo por quadradinho (gradeDoMapa.js): '0' chão, '7' rocha, '~' água funda
function desenharArena() {
  const meio = TAMANHO_DA_ARENA / 2;
  const linhas = [];
  for (let linha = 0; linha < TAMANHO_DA_ARENA; linha++) {
    let texto = '';
    for (let coluna = 0; coluna < TAMANHO_DA_ARENA; coluna++) {
      const distancia = Math.hypot(coluna + 0.5 - meio, linha + 0.5 - meio);
      texto += distancia <= RAIO_DA_ARENA ? '0' : distancia <= RAIO_DO_PAREDAO ? ALTURA_DO_PAREDAO : '~';
    }
    linhas.push(texto);
  }
  return linhas;
}

// Pontos: o jogador no meio (um pouco ao sul, olhando para o norte), o chefe do bioma ao norte e
// os mobs numa roda em volta, alternando os tipos (todos ficam guardados até as ondas)
function marcarPontos(idDoChefe, tiposDosMobs) {
  const meio = TAMANHO_DA_ARENA / 2;
  const pontos = [['inicio', meio, meio + 3], [idDoChefe, meio, meio - 12]];
  const quantidade = tiposDosMobs.length * 4;
  for (let i = 0; i < quantidade; i++) {
    const angulo = (i / quantidade) * Math.PI * 2;
    pontos.push([tiposDosMobs[i % tiposDosMobs.length], Math.round(meio + Math.sin(angulo) * RAIO_DOS_MOBS), Math.round(meio + Math.cos(angulo) * RAIO_DOS_MOBS)]);
  }
  return pontos;
}

const LINHAS_DA_ARENA = desenharArena();

function criarArena(id, bioma, idDoChefe, tiposDosMobs) {
  return criarMapaDeGrade({
    id,
    original: {
      andares: [{ base: 0, linhas: LINHAS_DA_ARENA }],
      pontos: marcarPontos(idDoChefe, tiposDosMobs),
      temChefe: true,
      bioma,
      versaoDoDesenho: 1,
    },
    relevoNatural: true,
  });
}

export const criarArenaDoCerrado = () => criarArena('arenaDoCerrado', 'cerrado', 'capelobo', ['seriema', 'ema', 'gaviao']);
export const criarArenaDaCaatinga = () => criarArena('arenaDaCaatinga', 'caatinga', 'mula', ['cachorroDoMato', 'teiu', 'urubu']);
