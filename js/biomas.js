// Bioma (GDD 13.1): a "ficha" com o visual do mapa (céu, cores do chão, luzes).
// Versão 0.20.65 (decisão do dono): o Cerrado e a Caatinga saíram e sobrou um visual neutro, de
// pedra e terra. Versão 1.0.7 (pedido do dono: "a ilha com um visual mais alegre, tons mais
// claros"): o neutro virou o TROPICAL: céu azul-claro, grama verde-clara, areia clarinha,
// pedras cor de areia e coqueiros. Sempre de dia (o ciclo de dia e noite saiu).
//
// Campos:
// - ceu: qual céu de ceu.js (e das nuvens, nuvens.js); corDaNeblina: a cor do horizonte (o
//   longe some nela);
// - corDaLuzAmbiente / corDoSol: as luzes da cena;
// - paleta: cores das peças das ilhas (mapaDaArena.js e ilhas.js).
export const BIOMA_TROPICAL = {
  id: 'tropical',
  nome: 'Ilhas tropicais',
  ceu: 'tropical',
  corDaNeblina: 0xc6ecff,
  corDaLuzAmbiente: 0xfff4ea,
  corDoSol: 0xfff2d6,
  paleta: {
    grama: 0x7fd65a,
    gramaClara: 0xa6e86e,
    areia: 0xf6deaa,
    areiaMolhada: 0xe2bf85,
    rocha: 0xd8cbb4, // pedra clara, cor de areia
    troncoDoCoqueiro: 0xc69a62,
    folhaDoCoqueiro: 0x5fd456,
    coco: 0x8a5a30,
  },
};

export function obterBioma() {
  return BIOMA_TROPICAL;
}
