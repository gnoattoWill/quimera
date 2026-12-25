// A barrinha de progresso da partida (versão 1.1.6, pedido do dono: "faça uma barrinha de progresso mostrando as
// ilhas"): uma bolinha por ilha, separadas por tema; a do chefe é maior, e a última é o navio do Kraken. As vencidas
// ficam cheias e a de agora pisca. O CSS a esconde em casa e enquanto a barra de vida do chefe aparece.

// temas: quantos antes do Kraken; ilhasPorTema: as ondas e o chefe.
// Devolve { atualizar(tema, passo, jaVenceu), esconder() }; tema temas + 1 é o Kraken
export function criarBarraDeProgresso(temas, ilhasPorTema) {
  const barra = document.getElementById('barraDeProgresso');
  const bolinhas = [];
  for (let tema = 0; tema <= temas; tema++) {
    const grupo = document.createElement('div');
    const quantas = tema < temas ? ilhasPorTema : 1;
    for (let i = 0; i < quantas; i++) {
      const bolinha = document.createElement('i');
      if (tema === temas) bolinha.className = 'doKraken';
      else if (i === quantas - 1) bolinha.className = 'doChefe';
      grupo.append(bolinha);
      bolinhas.push(bolinha);
    }
    barra.append(grupo);
  }

  return {
    atualizar(tema, passo, jaVenceu) {
      const daVez = tema > temas ? temas * ilhasPorTema : (tema - 1) * ilhasPorTema + passo - 1;
      bolinhas.forEach((bolinha, i) => {
        bolinha.classList.toggle('vencida', i < daVez || (i === daVez && jaVenceu));
        bolinha.classList.toggle('daVez', i === daVez && !jaVenceu);
      });
      barra.hidden = false;
    },
    esconder() {
      barra.hidden = true;
    },
  };
}
