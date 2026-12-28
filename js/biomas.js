// Bioma (GDD 13.1): a "ficha" com o visual do mapa (céu, cores do chão, luzes).
// Versão 0.20.65 (decisão do dono): o Cerrado e a Caatinga saíram e sobrou um visual neutro, de
// pedra e terra. Versão 1.0.7 (pedido do dono: "a ilha com um visual mais alegre, tons mais
// claros"): o neutro virou o TROPICAL: céu azul-claro, grama verde-clara, areia clarinha,
// pedras cor de areia e coqueiros. Sempre de dia (o ciclo de dia e noite saiu).
//
// Versão 1.2.9 (etapa 4 dos bichos abissais, pedido do dono): as cores de todas são as do pacote dele, num tom de fotografia
// velha. A casa e as outras ilhas tropicais usam as mesmas.
//
// Campos:
// - ceu: qual céu de ceu.js (e das nuvens, nuvens.js); corDaNeblina: a cor do horizonte (o
//   longe some nela);
// - corDaLuzAmbiente / corDoSol: as luzes da cena;
// - paleta: cores das peças das ilhas (mapaDaArena.js e ilhas.js). lado: o que desce da beira até o mar.
export const BIOMA_TROPICAL = {
  id: 'tropical',
  nome: 'Ilhas tropicais',
  ceu: 'tropical',
  ceuAlto: 0x6c9490,
  corDaNeblina: 0xe0d4a8,
  corDaLuzAmbiente: 0xf0ead4,
  corDoSol: 0xffe8c0,
  corDasNuvens: 0xf4e8c8,
  coresDoMar: { espuma: 0xf0ecd0, raso: 0x8cc0a4, meio: 0x4c948c, fundo: 0x2c6c74, luz: 0xe4ecc8 },
  paleta: {
    grama: 0x7c9850,
    gramaClara: 0x8aa65a,
    areia: 0xd8bc80,
    rocha: 0xb8a888,
    lado: 0xb89460, // a areia que desce para o mar
    troncoDoCoqueiro: 0xb08c58,
    folhaDoCoqueiro: 0x6ca050,
  },
};

// Gelo (versão 1.0.37, etapa R5; ROGUELITE.md 4.6): neve clara em volta de um lago congelado, blocos
// e colunas de gelo, mar azul-escuro e céu frio, com neve caindo (neve.js).
export const BIOMA_DE_GELO = {
  id: 'gelo',
  nome: 'Ilha de gelo',
  ceuAlto: 0x7c98a4,
  corDaNeblina: 0xe4e0d0,
  corDaLuzAmbiente: 0xf0f0ec,
  corDoSol: 0xffecd4,
  corDasNuvens: 0xf8f0dc,
  coresDoMar: { espuma: 0xf4f4ec, raso: 0xa4ccd0, meio: 0x5c94a8, fundo: 0x346c88, luz: 0xf0f4e8 },
  paleta: {
    areia: 0xe2ddd0, // a beira: neve batida
    grama: 0xe8ece6, // neve, em manchas
    gramaClara: 0xd6dedc,
    lago: 0xa4c8d0, // o gelo que escorrega, em manchas
    lagoClaro: 0xb0d2d8,
    riscoDoLago: 0xf4f8f4,
    rocha: 0x90b8c4, // blocos de gelo
    lado: 0xa4b8bc,
    basalto: 0x7ca8b8, // colunas de gelo
    neve: 0xf8f6ea, // em cima dos blocos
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
  ceuAlto: 0x5c3850,
  corDaNeblina: 0xd08c78,
  corDaLuzAmbiente: 0xf8e0d4,
  corDoSol: 0xffd0b0,
  corDasNuvens: 0xc08078,
  coresDoMar: { espuma: 0xf8d0b8, raso: 0xd0607c, meio: 0x8c3464, fundo: 0x542450, luz: 0xf0a898 },
  paleta: {
    areia: 0x8c6c6c, // praia de cascalho escuro
    grama: 0x5c4854, // o chão de rocha do meio, em manchas
    gramaClara: 0x66505c,
    rocha: 0x5a4a6c,
    lado: 0x6c5058,
    basalto: 0x3a2f4a, // as colunas no lugar dos coqueiros: pedra preta
  },
};

// Cemitério de navios (versão 1.0.40, etapa R6; ROGUELITE.md 4.3): neblina esverdeada, mar escuro e
// madeira velha (navio.js).
export const BIOMA_DO_CEMITERIO = {
  id: 'navio',
  nome: 'Cemitério de navios',
  ceuAlto: 0x3c4454,
  corDaNeblina: 0xb8a888,
  corDaLuzAmbiente: 0xe8e0d0,
  corDoSol: 0xffe0b0,
  corDasNuvens: 0xa8947c,
  coresDoMar: { espuma: 0xd0d0b4, raso: 0x5c8c84, meio: 0x346068, fundo: 0x204454, luz: 0xc8d0b0 },
  paleta: { madeira: 0xa07850, madeiraMolhada: 0x7c6c50, madeiraEscura: 0x6c4834, ferro: 0x59606a, vela: 0xb0a888 },
};

// Abismo (versão 1.0.47, etapa R12; ROGUELITE.md 4.7): o fundo do mar à noite. As cores do chão são
// as de quando há luz em cima; no escuro, quem as apaga é escuridao.js.
export const BIOMA_DO_ABISMO = {
  id: 'abismo',
  nome: 'Abismo',
  ceuAlto: 0x1c2c40,
  corDaNeblina: 0x5c8c80,
  corDaLuzAmbiente: 0xd8e4d8,
  corDoSol: 0xf0ecc8,
  corDasNuvens: 0x5c7c78,
  coresDoMar: { espuma: 0xa0d0ac, raso: 0x3c7c7c, meio: 0x24545c, fundo: 0x183848, luz: 0x8cc4ac },
  paleta: {
    areia: 0x788484,
    grama: 0x4c7068, // lodo do fundo, em manchas
    gramaClara: 0x547a70,
    rocha: 0x5a7090,
    lado: 0x505c68,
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

// A noite que o Tamboril pede (escuridao.js): até a versão 1.2.8 era o céu do Abismo o tempo todo
export const CEU_DA_NOITE = {
  ceuAlto: 0x010208,
  corDaNeblina: 0x03050f,
  corDaLuzAmbiente: 0xe4eaff,
  corDoSol: 0xdce6ff,
  corDasNuvens: 0x080b1c,
  coresDoMar: { espuma: 0x156068, raso: 0x05101f, meio: 0x030816, fundo: 0x02040c, luz: 0x0d3a4a },
};

export function obterBioma() {
  return BIOMA_TROPICAL;
}
