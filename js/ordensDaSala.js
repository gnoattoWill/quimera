// O que a sala de testes manda fazer (versão 1.1.18, pedido do dono: "faça com que eu consiga escolher os golpes pra
// testar"). A sala (salaDeTestes.js) escreve aqui; os chefes (chefes.js e a ficha de cada um) e os bichos (mobs.js) leem
// na hora de escolher o ataque. No jogo normal tudo fica vazio, e ninguém muda o que faz.
export const ordens = {
  golpeDoChefe: null, // um de ficha.golpes
  golpeDoBicho: null, // um de GOLPES_DOS_BICHOS (tirosDosMobs.js)
  repete: false, // a ordem continua valendo depois do golpe
  estaParado: false, // só atacam quando a sala manda
};

// De quem: 'golpeDoChefe' ou 'golpeDoBicho'. Devolve o golpe pedido, ou null
export function pegarOrdem(deQuem) {
  const golpe = ordens[deQuem];
  if (!ordens.repete) ordens[deQuem] = null;
  return golpe;
}
export function esquecerGolpesPedidos() {
  ordens.golpeDoChefe = ordens.golpeDoBicho = null;
}
export function esquecerOrdens() {
  esquecerGolpesPedidos();
  ordens.repete = ordens.estaParado = false;
}
