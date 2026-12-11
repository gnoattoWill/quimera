// Ciclo de dia e noite nos mapas de missão (versão 0.20.10, decisão do dono): o dia dura 3 minutos
// e a noite também. A missão começa de manhã. A troca é aos poucos (entardecer e amanhecer), com
// um tom alaranjado no meio da troca. A noite é só visual: os inimigos não mudam.
// O ciclo mexe nas cores e na força das luzes (ambiente e sol), na cor da neblina e do fundo, no
// céu (desde a 0.20.11 o desenho do céu se mistura com um céu de entardecer e um de noite, ceu.js) e na água (agua.js, que não usa as luzes da cena).
// Uso: criarCicloDoDia(cena, ceu, agua) → { reiniciar(), atualizar(segundos), fatorDaLuz(luz) }.
// A caverna (mapaDeGrade.js) multiplica a luz por cima do ciclo.
import * as THREE from 'three';
import {
  prepararCeuComHorario, COR_DO_ALTO_DO_POR_DO_SOL, COR_DO_HORIZONTE_DO_POR_DO_SOL, COR_DO_ALTO_DA_NOITE, COR_DO_HORIZONTE_DA_NOITE,
} from './ceu.js';

// ===== Valores para ajustar testando =====
const DURACAO_DO_DIA = 180; // segundos
const DURACAO_DA_NOITE = 180;
const DURACAO_DA_TROCA = 25; // segundos de entardecer (fim do dia) e de amanhecer (fim da noite)
const COR_DA_LUZ_AMBIENTE_DE_NOITE = 0x34407a; // azulada
const FORCA_DA_LUZ_AMBIENTE_DE_NOITE = 0.6; // vezes a de dia
const COR_DA_LUA = 0x9ab0ff;
const FORCA_DA_LUA = 0.35; // vezes o sol
const COR_DO_POR_DO_SOL = 0xff8a4a; // tom no meio do entardecer e do amanhecer
const FORCA_DO_POR_DO_SOL = 0.35;
const LUZ_DA_AGUA_DE_NOITE = 0x4a5a8a; // a água (sem luz própria) escurece com esta cor
// =========================================

const DURACAO_DO_CICLO = DURACAO_DO_DIA + DURACAO_DA_NOITE;

// Quanto é noite agora (0 = dia, 1 = noite), com a troca suave nos fins do dia e da noite
export function medirNoite(tempo) {
  const momento = tempo % DURACAO_DO_CICLO;
  const suavizar = (valor) => valor * valor * (3 - 2 * valor);
  if (momento < DURACAO_DO_DIA) {
    const entardecer = (momento - (DURACAO_DO_DIA - DURACAO_DA_TROCA)) / DURACAO_DA_TROCA;
    return entardecer <= 0 ? 0 : suavizar(Math.min(1, entardecer));
  }
  const amanhecer = (momento - DURACAO_DO_CICLO + DURACAO_DA_TROCA) / DURACAO_DA_TROCA;
  return amanhecer <= 0 ? 1 : 1 - suavizar(Math.min(1, amanhecer));
}

// cena: a do mapa (com AmbientLight e DirectionalLight, cenario.js); ceu: a malha do céu
// (ceu.js) ou null; agua: a água do mapa (agua.js) ou null
export function criarCicloDoDia(cena, ceu, agua) {
  const luzAmbiente = cena.children.find((filho) => filho.isAmbientLight);
  const sol = cena.children.find((filho) => filho.isDirectionalLight);
  // Cores de dia (as que a cena já tem)
  const corAmbienteDeDia = luzAmbiente.color.clone();
  const corDoSolDeDia = sol.color.clone();
  const corDaNeblinaDeDia = cena.fog.color.clone();
  const corDoFundoDeDia = cena.background.clone();
  const corDaNoite = {
    ambiente: new THREE.Color(COR_DA_LUZ_AMBIENTE_DE_NOITE),
    lua: new THREE.Color(COR_DA_LUA),
    neblina: new THREE.Color(COR_DO_HORIZONTE_DA_NOITE),
    fundo: new THREE.Color(COR_DO_ALTO_DA_NOITE),
    agua: new THREE.Color(LUZ_DA_AGUA_DE_NOITE),
  };
  const corDoPorDoSol = new THREE.Color(COR_DO_POR_DO_SOL);
  const neblinaDoPorDoSol = new THREE.Color(COR_DO_HORIZONTE_DO_POR_DO_SOL);
  const fundoDoPorDoSol = new THREE.Color(COR_DO_ALTO_DO_POR_DO_SOL);
  const branco = new THREE.Color(0xffffff);
  const corDaAgua = new THREE.Color();
  // O céu ganha um material próprio que mistura dia, entardecer e noite (ceu.js)
  const ceuComHorario = ceu ? prepararCeuComHorario(ceu) : null;
  const forcaDaLuz = new Map([[luzAmbiente, 1], [sol, 1]]);
  let tempo = 0;

  function aplicar() {
    const noite = medirNoite(tempo);
    const porDoSol = Math.sin(Math.PI * noite) * FORCA_DO_POR_DO_SOL; // só no meio da troca
    luzAmbiente.color.copy(corAmbienteDeDia).lerp(corDaNoite.ambiente, noite).lerp(corDoPorDoSol, porDoSol * 0.5);
    sol.color.copy(corDoSolDeDia).lerp(corDaNoite.lua, noite).lerp(corDoPorDoSol, porDoSol);
    forcaDaLuz.set(luzAmbiente, 1 + (FORCA_DA_LUZ_AMBIENTE_DE_NOITE - 1) * noite);
    forcaDaLuz.set(sol, 1 + (FORCA_DA_LUA - 1) * noite);
    // Peso do céu de entardecer: cheio no meio da troca, zero no dia e na noite
    const pesoDoPorDoSol = Math.sin(Math.PI * noite);
    cena.fog.color.copy(corDaNeblinaDeDia).lerp(corDaNoite.neblina, noite).lerp(neblinaDoPorDoSol, pesoDoPorDoSol * 0.6);
    cena.background.copy(corDoFundoDeDia).lerp(corDaNoite.fundo, noite).lerp(fundoDoPorDoSol, pesoDoPorDoSol * 0.8);
    ceuComHorario?.definirHorario(pesoDoPorDoSol * 0.9, noite);
    agua?.definirLuz(corDaAgua.copy(branco).lerp(corDaNoite.agua, noite));
  }

  return {
    // Começo da missão: de manhã
    reiniciar() {
      tempo = 0;
      aplicar();
    },
    atualizar(segundos) {
      tempo += segundos;
      aplicar();
    },
    // Quanto a luz vale agora (1 = de dia); a caverna multiplica por cima
    fatorDaLuz(luz) {
      return forcaDaLuz.get(luz) ?? 1;
    },
    // Cor da luz na água agora (branco de dia); os respingos usam a mesma
    corDaAgua,
    // Para testes: pular para um momento do ciclo (segundos desde a manhã)
    irPara(segundos) {
      tempo = segundos;
      aplicar();
    },
  };
}
