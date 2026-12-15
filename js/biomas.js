// Biomas (GDD 13.1): a "ficha" de cada bioma, com tudo o que muda de um mapa para o outro.
// O mapa de grade (mapaDeGrade.js) é o mesmo para todos; a ficha diz qual céu, quais cores no
// chão, qual mob, qual "árvore" e quais pontos de coleta e de decoração o bioma tem.
// O editor de mapa usa a lista de pontos para mostrar só os pontos daquele bioma.
//
// Campos:
// - pontos: tipos de ponto aceitos no mapa (gradeDoMapa.js, PONTOS_DE_JOGO);
// - ceu: qual céu de ceu.js; corDaNeblina: a cor do horizonte (o chão longe some nela);
// - corDaLuzAmbiente / corDoSol: as luzes da cena;
// - paletaDoRelevo: cores do chão, da rocha (relevoNatural.js) e da água (agua.js); o que faltar fica
//   com as cores do Cerrado;
// - texturaDoChao: 'manchas' (Cerrado) ou 'rachado' (chão seco e rachado da Caatinga);
// - detalhesDoBioma: multiplica os detalhes automáticos do relevo (1 = normal), por cima das
//   porcentagens que o dono escolhe no editor (detalhesDoRelevo.js).
import { PONTOS_DO_CERRADO } from './gradeDoMapa.js';

export const BIOMAS = {
  cerrado: {
    id: 'cerrado',
    nome: 'Cerrado',
    pontos: PONTOS_DO_CERRADO,
    ceu: 'cerrado',
    // Meio-dia menos laranja (versão 0.20.37, decisão do dono): fumaça parda no lugar do laranja
    corDaNeblina: 0x7c6454,
    corDaLuzAmbiente: 0x84766a,
    corDoSol: 0xffdcb8,
    paletaDoRelevo: {},
    texturaDoChao: 'manchas',
    detalhesDoBioma: {},
  },
  // Caatinga — "Sertão de Latão" (etapa 20): chão rachado e seco, mandacarus com espinhos de
  // metal, açudes quase secos, moinhos de vento enferrujados e casinhas de pedra em ruína.
  // Céu claro e quente, com o horizonte tremendo de calor.
  caatinga: {
    id: 'caatinga',
    nome: 'Caatinga',
    // sucata: também na Caatinga desde a versão 0.20.37 (missão de coletar sucata em cada mapa)
    pontos: ['inicio', 'mula', 'cachorroDoMato', 'teiu', 'carcara', 'sucata', 'engrenagem', 'pimentaDeCheiro', 'espinhoDeMandacaru', 'mandacaru', 'moinho', 'ruina'],
    ceu: 'caatinga',
    corDaNeblina: 0xe0b888,
    corDaLuzAmbiente: 0xa08a70,
    corDoSol: 0xfff0c8,
    paletaDoRelevo: {
      grama: 0xb8a060, // capim seco, quase palha
      capimSeco: 0xd8c08a,
      terra: 0xb8743e, // terra vermelha do sertão
      areia: 0xead2a0,
      trilha: 0xc89a68,
      rocha: 0xc0a488, // pedra clara, queimada de sol
      rochaEscura: 0x86684e,
      aguaRasa: 0x9a8a5e, // açude barrento (quase lama)
      aguaFunda: 0x3e6a5e,
      margem: 0xc8a070, // barro rachado na beira do açude
      fundoDaAgua: 0x8a6a48,
      chaoDaCaverna: 0x5a4234,
      teto: 0x8a6a52,
    },
    texturaDoChao: 'rachado',
    detalhesDoBioma: { capim: 0.35, cipos: 0, terra: 1.6, areia: 1.3 },
  },
};

export function obterBioma(idDoBioma) {
  return BIOMAS[idDoBioma] || BIOMAS.cerrado;
}
