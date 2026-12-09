// Humores do chefe (GDD 12.1): Fúria e Cansaço.
// Um humor muda o jeito de lutar por um tempo, e o jogador vê no corpo do chefe.
// - Fúria: entra com um rugido quando o chefe perde uma parte da vida (os limiares ficam nas
//   regras). Mais rápido, mais dano, menos pausa entre ataques. Olhos e crina ficam vermelhos.
// - Cansaço: depois de um tempo lutando sem fúria, fica cansado. Mais lento, baba (bafo saindo
//   da boca), cabeça caída; alguns ataques podem falhar.
// Os dois não acontecem juntos: a fúria apaga o cansaço, e o relógio do cansaço volta a zero
// quando a fúria acaba.
//
// Os números ficam nas regras de cada chefe (topo do chefes.js); aqui só a lógica.

export function criarHumores() {
  return {
    tempoDeFuria: 0, // segundos que faltam de fúria (0 = sem fúria)
    tempoDeCansaco: 0, // segundos que faltam de cansaço (0 = descansado)
    tempoLutando: 0, // segundos lutando desde a última fúria ou cansaço
    limiaresDeFuriaUsados: 0, // quantos limiares de vida perdida já deram fúria
    querRugir: false, // passou de um limiar: ruge (e entra em fúria) assim que puder
  };
}

export function reiniciarHumores(humores) {
  Object.assign(humores, criarHumores());
}

export const estaFurioso = (humores) => humores.tempoDeFuria > 0;
export const estaCansado = (humores) => humores.tempoDeCansaco > 0;

// Passou do próximo limiar de vida perdida? Marca que ele quer rugir (fúria).
// proporcaoDeVidaPerdida: 0 (vida cheia) a 1 (sem vida).
export function verificarGatilhoDaFuria(humores, proporcaoDeVidaPerdida, regrasDosHumores) {
  const limiares = regrasDosHumores.vidaPerdidaParaFuria;
  while (humores.limiaresDeFuriaUsados < limiares.length && proporcaoDeVidaPerdida >= limiares[humores.limiaresDeFuriaUsados]) {
    humores.limiaresDeFuriaUsados++;
    humores.querRugir = true;
  }
}

export function comecarFuria(humores, regrasDosHumores) {
  humores.querRugir = false;
  humores.tempoDeFuria = regrasDosHumores.duracaoDaFuria;
  humores.tempoDeCansaco = 0;
  humores.tempoLutando = 0;
}

// Passa o tempo dos humores. estaLutando: o chefe está na luta (não patrulhando, fugindo ou dormindo).
export function atualizarHumores(humores, segundos, estaLutando, regrasDosHumores) {
  if (humores.tempoDeFuria > 0) {
    humores.tempoDeFuria = Math.max(0, humores.tempoDeFuria - segundos);
    if (humores.tempoDeFuria === 0) humores.tempoLutando = 0;
    return;
  }
  if (humores.tempoDeCansaco > 0) {
    humores.tempoDeCansaco = Math.max(0, humores.tempoDeCansaco - segundos);
    if (humores.tempoDeCansaco === 0) humores.tempoLutando = 0;
    return;
  }
  if (!estaLutando) return;
  humores.tempoLutando += segundos;
  if (humores.tempoLutando >= regrasDosHumores.tempoLutandoAteCansar) humores.tempoDeCansaco = regrasDosHumores.duracaoDoCansaco;
}

// Quão rápido o tempo do chefe passa (anda, vira e ataca nesse ritmo)
export function medirRitmoDoHumor(humores, regrasDosHumores) {
  if (estaFurioso(humores)) return regrasDosHumores.ritmoNaFuria;
  if (estaCansado(humores)) return regrasDosHumores.ritmoCansado;
  return 1;
}

export function medirMultiplicadorDeDano(humores, regrasDosHumores) {
  return estaFurioso(humores) ? regrasDosHumores.multiplicadorDeDanoNaFuria : 1;
}

export function medirPausaEntreAtaques(humores, regrasDosHumores, pausaNormal) {
  return estaFurioso(humores) ? pausaNormal * regrasDosHumores.proporcaoDaPausaNaFuria : pausaNormal;
}
