// As pérolas saíram do jogo na versão 1.1.5 (pedido do dono). Quem já jogava não perde nada: as melhorias e os
// enfeites continuam dele, e cada pérola que ainda não tinha gasto vira 10 moedas e 10 conchas.
// Só save.js usa, uma vez, ao abrir um save antigo. Os preços daqui são os daquela época: não mudam mais.
const VALOR_DE_UMA_PEROLA = 10;
const CUSTOS_DAS_MELHORIAS = { vida: [1, 2, 3, 4, 5, 6], vidaExtra: [4, 6] };
const PRECOS_DOS_ENFEITES = {
  flores: 2, abacaxis: 2, girassois: 4, guardaSol: 2, casteloDeAreia: 4, barquinho: 4, fogueira: 2, fonte: 6, estatua: 6,
  telhadoDeConchas: 2, telhadoAzul: 4, bandeirinhas: 2, lanternas: 4, camaDeMadeira: 2, rede: 3, camaDeConcha: 6, mesaDeToco: 2, mesaDeFrutas: 4,
  aquario: 6, bola: 1, barquinhoDeBrinquedo: 2, polvoDePelucia: 4, tapeteDeFolha: 1, tapeteDeEstrela: 2, tapeteDeOndas: 3, quadro: 2, mapaDoTesouro: 3,
  leme: 4, lampiao: 2, luzinhas: 4, aguaVivaDeLuz: 6,
};
const MARCOS_DE_DUAS_PEROLAS = ['final', 'capturas-300', 'catalogo', 'chefes', 'rapido'];

const somar = (lista) => lista.reduce((soma, valor) => soma + valor, 0);

// Quantas pérolas ele tinha guardadas, sem gastar
function contarPerolasGuardadas({ perolas, cocos, decoracao }) {
  const ehDeAntesDaUnicaMoeda = perolas.ondas === undefined; // save de antes da 1.0.51: outros preços
  const marcos = somar((cocos?.marcos ?? []).map((id) => (MARCOS_DE_DUAS_PEROLAS.includes(id) ? 2 : 1)));
  const ganhas = perolas.conquistas.length + (perolas.ondas ?? 0) + (perolas.ajuste ?? 0) + marcos;
  const enfeites = somar((decoracao?.comprados ?? []).map((id) => PRECOS_DOS_ENFEITES[id] ?? 0));
  const { niveis } = perolas;
  const melhorias = ehDeAntesDaUnicaMoeda ? (niveis.vida ?? 0) + (niveis.vidaExtra ?? 0) * 2
    : somar(Object.entries(CUSTOS_DAS_MELHORIAS).map(([id, custos]) => somar(custos.slice(0, niveis[id] ?? 0))));
  return Math.max(0, Math.floor(ganhas - melhorias - (ehDeAntesDaUnicaMoeda ? enfeites / 2 : enfeites) - (perolas.gastasNoVendedor ?? 0)));
}

export function trocarPerolas(personagem) {
  const saldo = contarPerolasGuardadas(personagem) * VALOR_DE_UMA_PEROLA;
  const { vida, vidaExtra } = personagem.perolas.niveis;
  personagem.carteira = { moedas: saldo, conchas: saldo, niveis: { vida: vida ?? 0, vidaExtra: vidaExtra ?? 0 } };
  // O catálogo e os moradores contam com os chefes vencidos antes de o catálogo existir
  personagem.chefesDeAntes = personagem.perolas.conquistas.filter((id) => id.startsWith('chefe-')).map((id) => id.slice('chefe-'.length));
  delete personagem.perolas;
}
