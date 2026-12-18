// Arena do Arcade (versão 0.20.60, decisão do dono; GDD 8.2): um mapa próprio, plano e redondo,
// com 14 m de raio (versão 0.20.64, decisão do dono; antes 20 m). Desde a 0.20.61 (pedido do dono) não tem mais paredão: o chão acaba direto na
// água funda que cerca a ilha (sem nada tapando a vista). Desde a 0.20.65 (sem Cerrado e
// Caatinga) é uma arena só, de pedra e terra, com os dois chefes (a tela de missão mostra só o da
// fase) e mobs de todos os tipos. O desenho é gerado aqui (não vem do editor de mapa) e montado por mapaDeGrade.js.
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

// Tipos de mob da arena, alternados na roda (2 de cada)
const TIPOS_DOS_MOBS_DA_ARENA = ['seriema', 'sapoSaltador', 'gaviao', 'tatu', 'sapoDeBolhas'];

// Pontos: o jogador no meio (um pouco ao sul, olhando para o norte), os chefes ao norte (no mesmo
// lugar: só um aparece por fase) e os mobs numa roda em volta (todos ficam guardados até as ondas)
function marcarPontos(tiposDosMobs) {
  const meio = TAMANHO_DA_ARENA / 2;
  const pontos = [['inicio', meio, meio + 3], ['capelobo', meio, meio - 8], ['mula', meio, meio - 8]];
  const quantidade = QUANTIDADE_DE_MOBS_NA_ARENA;
  for (let i = 0; i < quantidade; i++) {
    const angulo = (i / quantidade) * Math.PI * 2;
    pontos.push([tiposDosMobs[i % tiposDosMobs.length], Math.round(meio + Math.sin(angulo) * RAIO_DOS_MOBS), Math.round(meio + Math.cos(angulo) * RAIO_DOS_MOBS)]);
  }
  return pontos;
}

const LINHAS_DA_ARENA = desenharArena();

export function criarArena() {
  return criarMapaDeGrade({
    id: 'arena',
    original: {
      andares: [{ base: 0, linhas: LINHAS_DA_ARENA }],
      pontos: marcarPontos(TIPOS_DOS_MOBS_DA_ARENA),
      temChefe: true,
    },
    relevoNatural: true,
  });
}
