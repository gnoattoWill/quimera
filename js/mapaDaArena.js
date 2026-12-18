// Arena do Arcade (versão 0.20.60, decisão do dono; GDD 8.2): um mapa próprio, plano e redondo,
// com 14 m de raio (versão 0.20.64, decisão do dono; antes 20 m). Desde a 0.20.61 (pedido do dono) não tem mais paredão: o chão acaba direto na
// água funda que cerca a ilha (sem nada tapando a vista). Chão, céu e mobs do
// bioma do chefe (uma arena para o Cerrado e outra para a Caatinga). Sem árvores nem coleta no
// meio. O desenho é gerado aqui (não vem do editor de mapa) e montado por mapaDeGrade.js.
import { criarMapaDeGrade } from './mapaDeGrade.js';

const TAMANHO_DA_ARENA = 40; // quadradinhos de 1 m (a ilha inteira)
const RAIO_DA_ARENA = 14; // metros: o chão onde se luta (era 20)
const RAIO_DOS_MOBS = 9;
const QUANTIDADE_DE_MOBS_NA_ARENA = 10; // guardados; a maior onda chama 5 // metros: onde os mobs ficam guardados (as ondas os chamam)

// Um símbolo por quadradinho (gradeDoMapa.js): '0' chão, '~' água funda
function desenharArena() {
  const meio = TAMANHO_DA_ARENA / 2;
  const linhas = [];
  for (let linha = 0; linha < TAMANHO_DA_ARENA; linha++) {
    let texto = '';
    for (let coluna = 0; coluna < TAMANHO_DA_ARENA; coluna++) {
      const distancia = Math.hypot(coluna + 0.5 - meio, linha + 0.5 - meio);
      texto += distancia <= RAIO_DA_ARENA ? '0' : '~';
    }
    linhas.push(texto);
  }
  return linhas;
}

// Pontos: o jogador no meio (um pouco ao sul, olhando para o norte), o chefe do bioma ao norte e
// os mobs numa roda em volta, alternando os tipos (todos ficam guardados até as ondas)
function marcarPontos(idDoChefe, tiposDosMobs) {
  const meio = TAMANHO_DA_ARENA / 2;
  const pontos = [['inicio', meio, meio + 3], [idDoChefe, meio, meio - 8]];
  const quantidade = QUANTIDADE_DE_MOBS_NA_ARENA;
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
      versaoDoDesenho: 2,
    },
    relevoNatural: true,
  });
}

export const criarArenaDoCerrado = () => criarArena('arenaDoCerrado', 'cerrado', 'capelobo', ['seriema', 'gaviao']);
export const criarArenaDaCaatinga = () => criarArena('arenaDaCaatinga', 'caatinga', 'mula', ['cachorroDoMato']);
