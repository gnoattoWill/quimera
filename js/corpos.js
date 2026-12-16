// Corpo no chão (versão 0.20.6, decisão do dono): quando um mob ou chefe morre, o corpo fica
// caído até o jogador sair do mapa. Os itens dele (carne crua, garras, penas...) só saem
// BATENDO no corpo: cada golpe solta um item. Sem itens, o corpo continua lá, mas a mira e os
// golpes passam a ignorá-lo.
//
// O corpo é um alvo como os outros (mesma forma dos pontos de coleta): x, z, raio,
// podeSerAcertado, receberGolpe. A tela de missão põe ele na lista da mira e liga
// aoSoltarItens (vai direto para a coleta, com a mostra do item).

const DURACAO_DA_TREMIDA = 0.18;
const FORCA_DA_TREMIDA = 0.06; // metros para os lados

// modelo: o modelo de quem morreu (fica no chão; treme a cada golpe)
// alturaDoNumero: onde fica a seta da mira em cima do corpo
export function criarCorpo(modelo, raio, alturaDoNumero) {
  const corpo = {
    ehCorpo: true,
    modelo,
    x: 0,
    z: 0,
    raio,
    alturaDoNumero,
    podeSerAcertado: false, // só depois de cair e enquanto tiver itens
    estaTrancado: false, // arcade (versão 0.20.60): os corpos da onda só abrem quando ela acaba
    itens: [],
    tempoDaTremida: 0,
    xDoModelo: 0,
    aoSoltarItens: null, // a tela coloca aqui (entregar os itens)

    // Cai no chão com estes itens (lista de tipos de itens.js)
    encher(itensDoCorpo, x, z) {
      corpo.itens = [...itensDoCorpo];
      corpo.x = x;
      corpo.z = z;
      corpo.xDoModelo = modelo.position.x;
      corpo.podeSerAcertado = corpo.itens.length > 0 && !corpo.estaTrancado;
    },

    // Arcade: trancado, o corpo guarda os itens mas não solta nada ao apanhar
    trancar() {
      corpo.estaTrancado = true;
      corpo.podeSerAcertado = false;
    },
    destrancar() {
      corpo.estaTrancado = false;
      corpo.podeSerAcertado = corpo.itens.length > 0;
    },

    // De volta ao começo (o dono levantou de novo)
    esvaziar() {
      corpo.itens.length = 0;
      corpo.estaTrancado = false;
      corpo.podeSerAcertado = false;
      corpo.tempoDaTremida = 0;
    },

    // Cada golpe solta um item (do primeiro da lista em diante)
    receberGolpe() {
      if (!corpo.podeSerAcertado) return;
      const item = corpo.itens.shift();
      corpo.podeSerAcertado = corpo.itens.length > 0;
      corpo.tempoDaTremida = DURACAO_DA_TREMIDA;
      corpo.xDoModelo = modelo.position.x;
      corpo.aoSoltarItens?.([item]);
    },

    // Tremidinha do golpe (chamado a cada quadro por quem é dono do corpo)
    atualizar(segundos) {
      if (corpo.tempoDaTremida <= 0) return;
      corpo.tempoDaTremida = Math.max(0, corpo.tempoDaTremida - segundos);
      const forca = corpo.tempoDaTremida / DURACAO_DA_TREMIDA;
      modelo.position.x = corpo.xDoModelo + Math.sin(corpo.tempoDaTremida * 80) * FORCA_DA_TREMIDA * forca;
    },
  };
  return corpo;
}
