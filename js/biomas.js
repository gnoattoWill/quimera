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
    rocha: 0xd8cbb4, // pedra clara, cor de areia
    troncoDoCoqueiro: 0xc69a62,
    folhaDoCoqueiro: 0x5fd456,
  },
};

// Ilhas vulcânicas (versão 1.0.21, pedido do dono: "depois da terceira ilha faça uma ilha
// vulcânica, mude gradualmente a skybox também"). O céu muda aos
// poucos na passagem para ela (mapaDaArena.js) e fica assim:
// - ceuAlto / corDaNeblina: o degradê do céu (vermelho-escuro em cima, laranja de fumaça no
//   horizonte; a neblina é a cor do horizonte);
// - corDasNuvens: as nuvens viram nuvens de cinza;
// - coresDoMar: o mar escurece e os brilhos ficam alaranjados (aguaDaIlha.js).
export const BIOMA_VULCANICO = {
  id: 'vulcanico',
  nome: 'Ilhas vulcânicas',
  ceuAlto: 0x4a1a1c,
  corDaNeblina: 0xe0794a,
  corDaLuzAmbiente: 0xffc6a6,
  corDoSol: 0xffa26a,
  corDasNuvens: 0x6e5a5a,
  coresDoMar: { espuma: 0xf2dccc, raso: 0x6fb4a4, meio: 0x2c7486, fundo: 0x1c4660, luz: 0xffc28a },
  paleta: {
    areia: 0x5a4c50, // praia de cascalho escuro
    grama: 0x3a3236, // o chão de rocha do meio, em manchas
    gramaClara: 0x4a4044,
    rocha: 0x4e4448, // as pedras ficam escuras
    basalto: 0x26222a, // as colunas no lugar dos coqueiros: pedra preta
  },
};

// A noite que a tinta do polvo faz (cegueira.js e escuridao.js)
export const CEU_DA_TINTA = {
  ceuAlto: 0x010208,
  corDaNeblina: 0x03050f,
  corDaLuzAmbiente: 0xe4eaff,
  corDoSol: 0xdce6ff,
  corDasNuvens: 0x080b1c,
  coresDoMar: { espuma: 0x156068, raso: 0x05101f, meio: 0x030816, fundo: 0x02040c, luz: 0x0d3a4a },
};

// Pôr do sol cor-de-rosa (versão 1.0.34, pedido do dono): o céu vulcânico clareia nele assim que a
// ilha final começa a subir, e fica assim até voltar para casa (mapaDaArena.js e porDoSol.js).
export const CEU_DO_POR_DO_SOL = {
  ceuAlto: 0xf48fbe,
  corDaNeblina: 0xffdccb,
  corDaLuzAmbiente: 0xffe4e8,
  corDoSol: 0xffc6ae,
  corDasNuvens: 0xffc6da,
  coresDoMar: { espuma: 0xfff6f6, raso: 0xb4e2e2, meio: 0x9db0e4, fundo: 0x9284d0, luz: 0xffdce8 },
};

export function obterBioma() {
  return BIOMA_TROPICAL;
}
