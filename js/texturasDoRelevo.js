// O sorteio com semente (as nuvens, as ilhas e o navio usam). Os desenhos em SVG saíram: o do chão na versão 1.0.76 e o das
// nuvens na 1.1.40.

// O mesmo desenho sempre (sem Math.random)
export function criarSorteio(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado * 1664525 + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}
