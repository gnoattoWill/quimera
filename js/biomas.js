// Bioma (GDD 13.1): a "ficha" com o visual do mapa (céu, cores do chão, luzes).
// Versão 0.20.65 (decisão do dono): o Cerrado e a Caatinga saíram. Sobrou um visual neutro, de
// pedra e terra, sem árvores nem decoração, usado pela arena e pelo Labirinto.
//
// Campos:
// - ceu: qual céu de ceu.js; corDaNeblina: a cor do horizonte (o chão longe some nela);
// - corDaLuzAmbiente / corDoSol: as luzes da cena;
// - paletaDoRelevo: cores do chão, da rocha (relevoNatural.js) e da água (agua.js); o que faltar
//   fica com as cores padrão;
// - texturaDoChao: 'rachado' (terra seca partida em placas, texturasDoRelevo.js);
// - detalhesDoBioma: multiplica os detalhes automáticos do relevo (1 = normal).
export const BIOMA_NEUTRO = {
  id: 'neutro',
  nome: 'Pedra e terra',
  ceu: 'neutro',
  corDaNeblina: 0x7c6454,
  corDaLuzAmbiente: 0x84766a,
  corDoSol: 0xffdcb8,
  paletaDoRelevo: {
    grama: 0x8a7656, // terra batida no lugar da grama
    capimSeco: 0xa08a64,
    terra: 0x76563c,
    areia: 0xa8946e,
    trilha: 0x947858,
    rocha: 0x8c8478, // pedra cinza
    rochaEscura: 0x5a544c,
  },
  texturaDoChao: 'rachado',
  detalhesDoBioma: { capim: 0.25, cipos: 0 },
};

export function obterBioma() {
  return BIOMA_NEUTRO;
}
