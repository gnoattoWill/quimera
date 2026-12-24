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
    coco: 0x8a5a30,
  },
};

// Recife de coral (versão 1.0.36, etapa R4; ROGUELITE.md 4.2): a ilha 2. Areia branca com manchas
// rosadas, corais (as cores deles ficam em corais.js) e o mar mais claro e verde. O céu quase não
// muda: só fica mais limpo. coresDoMar e ceuAlto como nos outros.
export const BIOMA_RECIFE = {
  id: 'recife',
  nome: 'Recife de coral',
  ceuAlto: 0x5fd0f4,
  corDaNeblina: 0xd2f8fa,
  corDaLuzAmbiente: 0xfffaf2,
  corDoSol: 0xfff6e2,
  coresDoMar: { espuma: 0xffffff, raso: 0xc4fff0, meio: 0x6cecdc, fundo: 0x38c4e2, luz: 0xf2ffff },
  paleta: {
    areia: 0xfff0d2,
    grama: 0xffe6c6, // o chão do meio: areia, em manchas
    gramaClara: 0xffd2c4, // pó de coral
    rocha: 0xe6d6c4,
    troncoDoCoqueiro: 0xc69a62,
    folhaDoCoqueiro: 0x5fd456,
    coco: 0x8a5a30,
  },
};

// Gelo (versão 1.0.37, etapa R5; ROGUELITE.md 4.6): neve clara em volta de um lago congelado, blocos
// e colunas de gelo, mar azul-escuro e céu frio, com neve caindo (neve.js).
export const BIOMA_DE_GELO = {
  id: 'gelo',
  nome: 'Ilha de gelo',
  ceuAlto: 0x7fb0dc,
  corDaNeblina: 0xdfeefa,
  corDaLuzAmbiente: 0xe6f0ff,
  corDoSol: 0xf4f6ff,
  corDasNuvens: 0xdbe6f4,
  coresDoMar: { espuma: 0xffffff, raso: 0xa8dcec, meio: 0x4a94c0, fundo: 0x2a6296, luz: 0xe6f8ff },
  paleta: {
    areia: 0xe4eef8, // a beira: neve batida
    grama: 0xf0f6ff, // neve, em manchas
    gramaClara: 0xd8e6f6,
    lago: 0x8fd0ee, // o gelo que escorrega, em manchas
    lagoClaro: 0xb2e4f8,
    riscoDoLago: 0xe8faff,
    rocha: 0x86c8ea, // blocos de gelo
    basalto: 0x6cb4e0, // colunas de gelo
    neve: 0xf8fcff, // em cima dos blocos
  },
};

// Ilhas vulcânicas (versão 1.0.21, pedido do dono: "depois da terceira ilha faça uma ilha
// vulcânica, mude gradualmente a skybox também"). Desde a 1.0.37 é uma das 4 sorteadas. O céu muda aos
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
    lava: 0xffc23a,
    brilhoDaLava: 0xff7a10,
    bordaDaLava: 0xc8401a,
    brilhoDaBorda: 0x701800,
  },
};

// Cemitério de navios (versão 1.0.40, etapa R6; ROGUELITE.md 4.3): neblina esverdeada, mar escuro e
// madeira velha (navio.js).
export const BIOMA_DO_CEMITERIO = {
  id: 'navio',
  nome: 'Cemitério de navios',
  ceuAlto: 0x2f4a5c,
  corDaNeblina: 0x9db8b0,
  corDaLuzAmbiente: 0xdcebe6,
  corDoSol: 0xe4f0dc,
  corDasNuvens: 0x7d929a,
  coresDoMar: { espuma: 0xe2f0ea, raso: 0x5f9a94, meio: 0x2f6672, fundo: 0x1c4252, luz: 0xc8f0e0 },
  paleta: { madeira: 0xb08654, madeiraMolhada: 0x7d7a5a, madeiraEscura: 0x6b4a34, ferro: 0x59606a, vela: 0xc9c4ae },
};

// Abismo (versão 1.0.47, etapa R12; ROGUELITE.md 4.7): o fundo do mar à noite. As cores do chão são
// as de quando há luz em cima; no escuro, quem as apaga é escuridao.js.
export const BIOMA_DO_ABISMO = {
  id: 'abismo',
  nome: 'Abismo',
  ceuAlto: 0x010208,
  corDaNeblina: 0x03050f, // mais escuro desde a versão 1.0.83 (pedido do dono)
  corDaLuzAmbiente: 0xe4eaff,
  corDoSol: 0xdce6ff,
  corDasNuvens: 0x080b1c,
  coresDoMar: { espuma: 0x156068, raso: 0x05101f, meio: 0x030816, fundo: 0x02040c, luz: 0x0d3a4a },
  paleta: {
    areia: 0x4a4f7c,
    grama: 0x343a68, // lodo do fundo, em manchas
    gramaClara: 0x3f4678,
    rocha: 0x3c4168,
  },
};

// Mangue (versão 1.0.48, etapa R12; ROGUELITE.md 4.8): ar úmido e esverdeado, água barrenta e lama.
export const BIOMA_DO_MANGUE = {
  id: 'mangue',
  nome: 'Mangue',
  ceuAlto: 0x5e9a94,
  corDaNeblina: 0xd6dfae,
  corDaLuzAmbiente: 0xf4f2d8,
  corDoSol: 0xfff0c0,
  corDasNuvens: 0xe6ecc8,
  coresDoMar: { espuma: 0xeaf0cc, raso: 0x9cb478, meio: 0x5a8a6a, fundo: 0x336458, luz: 0xf4f8d0 },
  paleta: {
    areia: 0xcdbb88,
    grama: 0x9aa85c, // terra úmida com musgo, em manchas
    gramaClara: 0xb0ba6c,
    rocha: 0x8a5f42,
    lama: 0x5a4030,
    bordaDaLama: 0x7e6242,
    brilhoDaLama: 0x8a6c52,
  },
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
