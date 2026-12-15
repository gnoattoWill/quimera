// Ampliar um mapa de grade (versão 0.20.9, decisão do dono: mapas 2 vezes maiores).
// Cada quadradinho vira um quadrado de 2 x 2 do mesmo bloco, em todos os andares: o lugar das
// coisas não muda, tudo só fica mais largo. As alturas (plataformas, paredões, base dos andares)
// continuam iguais, então a escalada fica igual. Uma fila de rampas fica com o dobro do
// comprimento e sobe a mesma altura (rampa mais suave).
// Os pontos de jogo vão para o quadradinho correspondente, e cada mob, ponto de coleta e árvore
// ganha uma cópia num lugar parecido ali perto (mesmo bloco e mesma altura), para o mapa maior
// não ficar vazio.
// Usado para gerar os desenhos originais (gradePadraoDoCerrado.js e gradePadraoDaCaatinga.js) e
// para ampliar as cópias que o dono fez no editor de mapa (mapasEditados.js).
import { montarGrade, PONTOS_DE_JOGO, TIPOS_DE_BLOCO } from './gradeDoMapa.js';

export const FATOR_DE_AMPLIACAO = 2;
const DISTANCIA_MINIMA_DA_COPIA = 5; // quadradinhos (do ponto original ampliado)
const DISTANCIA_MAXIMA_DA_COPIA = 14;
const ESPACO_ENTRE_PONTOS = 3; // a cópia não fica colada em outro ponto

// Repete cada letra e cada linha (texto do desenho)
function ampliarLinhas(linhas) {
  const ampliadas = [];
  for (const linha of linhas) {
    let larga = '';
    for (const simbolo of linha) larga += simbolo.repeat(FATOR_DE_AMPLIACAO);
    for (let vez = 0; vez < FATOR_DE_AMPLIACAO; vez++) ampliadas.push(larga);
  }
  return ampliadas;
}

// Este tipo de ponto ganha uma cópia no mapa ampliado?
const ganhaCopia = (tipo) => {
  const regra = PONTOS_DE_JOGO[tipo];
  return Boolean(regra && (regra.ehMob || regra.ehOutroMob || regra.coleta || tipo === 'arvore' || tipo === 'mandacaru'));
};

// Sorteio com semente (a cópia sai sempre no mesmo lugar)
function criarSorteio(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado * 1664525 + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}

// Procura, perto de (coluna, linha), um quadradinho do mesmo tipo e da mesma altura, com os
// vizinhos iguais (longe de beiradas e rampas) e sem outro ponto perto
function acharLugarDaCopia(grade, coluna, linha, ocupados, sortear) {
  const indiceDe = (outraColuna, outraLinha) => outraLinha * grade.colunas + outraColuna;
  const estaDentro = (outraColuna, outraLinha) => outraColuna >= 1 && outraLinha >= 1 && outraColuna < grade.colunas - 1 && outraLinha < grade.linhas - 1;
  if (!estaDentro(coluna, linha)) return null;
  const tipoOriginal = grade.tipos[indiceDe(coluna, linha)];
  const alturaOriginal = grade.alturaAlta[indiceDe(coluna, linha)];
  if (tipoOriginal === TIPOS_DE_BLOCO.rampa || tipoOriginal === TIPOS_DE_BLOCO.aguaFunda) return null;
  const servePara = (outraColuna, outraLinha) => {
    for (let passoLinha = -1; passoLinha <= 1; passoLinha++) {
      for (let passoColuna = -1; passoColuna <= 1; passoColuna++) {
        const vizinhoColuna = outraColuna + passoColuna;
        const vizinhoLinha = outraLinha + passoLinha;
        if (!estaDentro(vizinhoColuna, vizinhoLinha)) return false;
        const indice = indiceDe(vizinhoColuna, vizinhoLinha);
        if (grade.tipos[indice] !== tipoOriginal || grade.alturaAlta[indice] !== alturaOriginal) return false;
      }
    }
    return !ocupados.some(([ocupadoColuna, ocupadoLinha]) => Math.abs(ocupadoColuna - outraColuna) < ESPACO_ENTRE_PONTOS && Math.abs(ocupadoLinha - outraLinha) < ESPACO_ENTRE_PONTOS);
  };
  const anguloInicial = sortear() * Math.PI * 2;
  for (let raio = DISTANCIA_MINIMA_DA_COPIA; raio <= DISTANCIA_MAXIMA_DA_COPIA; raio += 2) {
    for (let tentativa = 0; tentativa < 12; tentativa++) {
      const angulo = anguloInicial + (tentativa * Math.PI * 2) / 12;
      const outraColuna = Math.round(coluna + Math.cos(angulo) * raio);
      const outraLinha = Math.round(linha + Math.sin(angulo) * raio);
      if (servePara(outraColuna, outraLinha)) return [outraColuna, outraLinha];
    }
  }
  return null;
}

// andares: [{ base, linhas }]; pontos: [tipo, coluna, linha, andar?]
// Devolve { andares, pontos } ampliados
export function ampliarMapa(andares, pontos) {
  const andaresAmpliados = andares.map((andar) => ({ base: andar.base, linhas: ampliarLinhas(andar.linhas) }));
  const pontosAmpliados = pontos.map(([tipo, coluna, linha, andar]) => (andar === undefined
    ? [tipo, coluna * FATOR_DE_AMPLIACAO, linha * FATOR_DE_AMPLIACAO]
    : [tipo, coluna * FATOR_DE_AMPLIACAO, linha * FATOR_DE_AMPLIACAO, andar]));
  const grade = montarGrade(andaresAmpliados[0].linhas);
  const ocupados = pontosAmpliados.map(([, coluna, linha]) => [coluna, linha]);
  const sortear = criarSorteio(97);
  const copias = [];
  for (const [tipo, coluna, linha, andar = 0] of pontosAmpliados) {
    if (andar !== 0 || !ganhaCopia(tipo)) continue;
    const lugar = acharLugarDaCopia(grade, coluna, linha, ocupados, sortear);
    if (!lugar) continue;
    ocupados.push(lugar);
    copias.push([tipo, lugar[0], lugar[1]]);
  }
  return { andares: andaresAmpliados, pontos: [...pontosAmpliados, ...copias] };
}
