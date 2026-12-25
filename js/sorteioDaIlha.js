// O desenho de cada ilha, sorteado (versão 1.1.8, pedido do dono: "faça ilhas com tilesets e obstáculos e armadilhas
// gerados proceduralmente"). Aqui são só contas: que blocos têm chão, onde fica cada pedra e cada armadilha.
// Quem desenha é ilhaDeBlocos.js; quem segura o jogador na beira é terreno.js.
// - A ilha é uma grade de BLOCOS de 2 m. O meio, a entrada (sul, +z) e as saídas (norte, -z) sempre têm chão; os
//   lados crescem ou encolhem conforme o sorteio.
// - A do chefe é sempre inteira (os golpes dele contam com isso), tem menos obstáculos e nenhuma armadilha.
// - Toda ilha é conferida: tem de haver um caminho sem pedra e sem armadilha da entrada até as saídas. Se não há,
//   sorteia de novo.
// Medidas em metros a partir do meio da ilha.

// ===== Valores para ajustar testando =====
export const TAMANHO_DO_BLOCO = 2;
const BLOCOS_ATE_A_BEIRA = 5; // do bloco do meio até o mais longe
const RAIO_DA_ILHA_DO_CHEFE = 10.2; // até o meio do bloco
const RAIO_DO_MIOLO = 5.2; // sempre tem chão
const RAIO_MEDIO = 8.4; // da beira, nas de onda...
const RAIO_VARIA = [1.9, 1.3]; // ...e quanto ela entra e sai (duas ondas)
const LARGURA_DO_CAMINHO = 0.45; // metros livres para cada lado do macaquinho
const TENTATIVAS = 40;
// Pedras: grupos sorteados. Cada um é uma lista de tamanhos (raio), lado a lado
const GRUPOS_DE_PEDRAS = [[1.05], [0.95], [0.9, 0.7], [0.75, 1.0], [0.8, 0.9, 0.7]];
export const MAXIMO_DE_PEDRAS = 8;
export const MAXIMO_DE_ALTOS = 3; // coqueiros, colunas ou costelas
// Por tema: grupos de pedras na ilha de onda, pedras na do chefe, e armadilhas [de, até]
const QUANTIDADES = {
  tropical: { grupos: [3, 4], doChefe: 3, armadilhas: [3, 5] },
  lama: { grupos: [0, 0], doChefe: 4, armadilhas: [0, 0] },
  vulcanica: { grupos: [2, 3], doChefe: 3, armadilhas: [3, 4] },
  gelo: { grupos: [3, 4], doChefe: 4, armadilhas: [4, 6] },
  abismo: { grupos: [1, 1], doChefe: 1, armadilhas: [3, 4], plantas: 6 },
};
export const MAXIMO_DE_PLANTAS = 6;
export const MAXIMO_DE_ARMADILHAS = 6;
const ENTRE_ARMADILHAS = 3.4;
const RAIO_DO_BLOCO_DE_FOGO = 0.85; // o bloco é um obstáculo também
const ALCANCE_DO_FOGO = 4.6;
// ========================================

// Por onde se chega (em frente, ou das passagens em V) e por onde se sai: nada perto deles
const ENTRADAS = [[0, 8.2], [5.2, 6.7], [-5.2, 6.7]];
const SAIDAS = [[0, -8], [2.4, -8.1], [-2.4, -8.1]];
const VIZINHOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---------- A grade ----------
export const acharBloco = (metros) => Math.round(metros / TAMANHO_DO_BLOCO);

// ateColuna e ateLinha: quantos blocos vão do meio até a beira, para cada lado
function criarGrade(ateColuna = BLOCOS_ATE_A_BEIRA, ateLinha = BLOCOS_ATE_A_BEIRA) {
  const largura = ateColuna * 2 + 1;
  const cheios = new Uint8Array(largura * (ateLinha * 2 + 1));
  const lerIndice = (coluna, linha) => (linha + ateLinha) * largura + coluna + ateColuna;
  const todos = [];
  for (let linha = -ateLinha; linha <= ateLinha; linha++) for (let coluna = -ateColuna; coluna <= ateColuna; coluna++) todos.push([coluna, linha]);
  const grade = {
    todos, // os lugares todos, com chão ou não
    tem: (coluna, linha) => Math.abs(coluna) <= ateColuna && Math.abs(linha) <= ateLinha && cheios[lerIndice(coluna, linha)] === 1,
    temEm: (x, z) => grade.tem(acharBloco(x), acharBloco(z)),
    por(coluna, linha, cheio = true) { cheios[lerIndice(coluna, linha)] = cheio ? 1 : 0; },
    // Tem chão no ponto e a "folga" metros dele, para os quatro lados
    cabe: (x, z, folga) => grade.temEm(x, z) && VIZINHOS.every(([deX, deZ]) => grade.temEm(x + deX * folga, z + deZ * folga)),
    contarVizinhos: (coluna, linha) => VIZINHOS.filter(([deX, deZ]) => grade.tem(coluna + deX, linha + deZ)).length,
    estaCercado: (coluna, linha) => [-1, 0, 1].every((deX) => [-1, 0, 1].every((deZ) => grade.tem(coluna + deX, linha + deZ))),
    listar: () => todos.filter(([coluna, linha]) => grade.tem(coluna, linha)),
  };
  return grade;
}

// As ilhas que não são sorteadas (versão 1.1.10): a do vendedor e a da macaquinha, com a forma da do chefe, e a casa,
// comprida: metadeReta é quantos metros ela vai do meio até onde começam as pontas redondas
export const medirAteOMeio = (x, z, metadeReta) => Math.hypot(Math.max(0, Math.abs(x) - metadeReta), z);
export function criarGradeFixa(metadeReta = 0) {
  const grade = criarGrade(BLOCOS_ATE_A_BEIRA + Math.floor(metadeReta / TAMANHO_DO_BLOCO));
  for (const [coluna, linha] of grade.todos) grade.por(coluna, linha, medirAteOMeio(coluna * TAMANHO_DO_BLOCO, linha * TAMANHO_DO_BLOCO, metadeReta) <= RAIO_DA_ILHA_DO_CHEFE);
  grade.blocos = grade.listar();
  return grade;
}

// Sempre tem chão: o miolo, a entrada e as saídas
function ehFixo(coluna, linha) {
  const longeDoLado = Math.abs(coluna);
  if (Math.hypot(coluna, linha) * TAMANHO_DO_BLOCO <= RAIO_DO_MIOLO) return true;
  return (linha === 3 && longeDoLado <= 3) || (linha === 4 && longeDoLado <= 2) || (linha === -3 && longeDoLado <= 2) || (linha === -4 && longeDoLado <= 2);
}

function sortearForma(sorteio, ehDoChefe) {
  const grade = criarGrade();
  const comecos = [sorteio() * Math.PI * 2, sorteio() * Math.PI * 2];
  for (const [coluna, linha] of grade.todos) {
    const longe = Math.hypot(coluna, linha) * TAMANHO_DO_BLOCO;
    const angulo = Math.atan2(coluna, linha);
    const beira = ehDoChefe ? RAIO_DA_ILHA_DO_CHEFE : RAIO_MEDIO + RAIO_VARIA[0] * Math.sin(angulo * 2 + comecos[0]) + RAIO_VARIA[1] * Math.sin(angulo * 3 + comecos[1]) + (sorteio() - 0.5) * 1.6;
    grade.por(coluna, linha, longe <= beira || ehFixo(coluna, linha));
  }
  // Tira as pontas de um bloco só e tapa os buraquinhos
  for (let vez = 0; vez < 3 && !ehDoChefe; vez++) {
    for (const [coluna, linha] of grade.todos) {
      const vizinhos = grade.contarVizinhos(coluna, linha);
      if (vizinhos >= 3) grade.por(coluna, linha);
      else if (vizinhos <= 1 && !ehFixo(coluna, linha)) grade.por(coluna, linha, false);
      // Dois blocos que só se tocam pela quina: um terceiro os liga
      for (const lado of [-1, 1]) {
        if (grade.tem(coluna, linha) && grade.tem(coluna + lado, linha + 1) && !grade.tem(coluna + lado, linha) && !grade.tem(coluna, linha + 1)) grade.por(coluna, linha + 1);
      }
    }
  }
  return grade;
}

// O gelo que escorrega: uma mancha de blocos no meio, longe da beira
function sortearGelo(sorteio, grade, ehDoChefe) {
  const gelo = criarGrade();
  const comeco = sorteio() * Math.PI * 2;
  for (const [coluna, linha] of grade.listar()) {
    const beira = ehDoChefe ? 6.4 : 5.2 + 1.5 * Math.sin(Math.atan2(coluna, linha) * 2 + comeco);
    if (grade.estaCercado(coluna, linha) && Math.hypot(coluna, linha) * TAMANHO_DO_BLOCO <= beira) gelo.por(coluna, linha);
  }
  return gelo;
}

// ---------- O que vai em cima ----------

const sortearInteiro = (sorteio, [de, ate]) => de + Math.floor(sorteio() * (ate - de + 1));
// A placa da escolha fica no norte: na frente dela, nada alto, para dar para ler
const tapaAPlaca = (x, z, raio) => z < -2 && Math.abs(x) < 1 + raio;
const medirAte = ([ax, az], x, z) => Math.hypot(x - ax, z - az);
const estaNoCaminho = (x, z, folga) => ENTRADAS.some((ponto) => medirAte(ponto, x, z) < 2.2 + folga) || SAIDAS.some((ponto) => medirAte(ponto, x, z) < 1.7 + folga);

// evitar: círculos onde nada pode ficar ({ x, z, raio }): as poças e os buracos do chefe
function sortearObjetos(sorteio, tipo, grade, gelo, ehDoChefe, evitar) {
  const quantidades = QUANTIDADES[tipo];
  const solidos = []; // tudo o que bloqueia: { x, z, raio }
  const pedras = [];
  const altos = [];
  const plantas = [];
  const armadilhas = [];
  const longeDoMeio = ehDoChefe ? 3.4 : 1.6;
  const estaLivre = (x, z, raio, folga) => grade.cabe(x, z, raio + 0.3) && !estaNoCaminho(x, z, raio) && !tapaAPlaca(x, z, raio) && Math.hypot(x, z) > longeDoMeio + raio
    && evitar.every((lugar) => Math.hypot(x - lugar.x, z - lugar.z) > lugar.raio + raio + 0.1)
    && solidos.every((solido) => Math.hypot(x - solido.x, z - solido.z) > solido.raio + raio + folga);
  const tentar = (vezes, fazer) => { for (let vez = 0; vez < vezes; vez++) if (fazer()) return true; return false; };
  const sortearPonto = () => [(sorteio() * 2 - 1) * 9, (sorteio() * 2 - 1) * 9];

  for (let i = 0; i < (quantidades.plantas || 0); i++) {
    tentar(40, () => {
      const [x, z] = sortearPonto();
      const raio = 0.68;
      if (!estaLivre(x, z, raio, 2.2)) return false;
      plantas.push({ x, z, tamanho: 0.94 + sorteio() * 0.08, altura: 1.5 + sorteio() * 0.2, giro: sorteio() * 6 });
      solidos.push({ x, z, raio });
      return true;
    });
  }
  const grupos = ehDoChefe ? Array.from({ length: quantidades.doChefe }, () => [tipo === 'lama' ? 0.72 : 0.9 + sorteio() * 0.15])
    : Array.from({ length: sortearInteiro(sorteio, quantidades.grupos) }, () => GRUPOS_DE_PEDRAS[Math.floor(sorteio() * GRUPOS_DE_PEDRAS.length)]);
  for (const tamanhos of grupos) {
    if (pedras.length + tamanhos.length > MAXIMO_DE_PEDRAS) continue;
    tentar(60, () => {
      const [x, z] = sortearPonto();
      const direcao = Math.floor(sorteio() * 4) * (Math.PI / 4); // o muro segue a grade, reto ou em diagonal
      let avanco = 0;
      const doGrupo = tamanhos.map((raio, i) => {
        if (i > 0) avanco += (tamanhos[i - 1] + raio) * 0.92;
        return { x: x + Math.cos(direcao) * avanco, z: z + Math.sin(direcao) * avanco, raio };
      });
      if (!doGrupo.every((pedra) => estaLivre(pedra.x, pedra.z, pedra.raio, ehDoChefe ? 1.9 : 1.4))) return false;
      for (const pedra of doGrupo) {
        pedras.push({ ...pedra, altura: pedra.raio * (1.55 + sorteio() * 0.6), giro: sorteio() * 6 });
        solidos.push(pedra);
      }
      return true;
    });
  }
  // Os altos ficam na beira e fora do sul: a câmera olha dali, e uma copa taparia a luta
  const beiras = grade.listar().filter(([coluna, linha]) => linha <= 1 && !grade.estaCercado(coluna, linha));
  for (let i = 0; i < MAXIMO_DE_ALTOS && beiras.length > 0; i++) {
    tentar(12, () => {
      const [coluna, linha] = beiras[Math.floor(sorteio() * beiras.length)];
      const [x, z] = [coluna * TAMANHO_DO_BLOCO, linha * TAMANHO_DO_BLOCO];
      if (!estaLivre(x, z, 0.55, 1.6)) return false;
      altos.push({ x, z, giro: sorteio() * 6 });
      solidos.push({ x, z, raio: 0.55 });
      return true;
    });
  }
  if (!ehDoChefe) {
    const podem = (tipo === 'gelo' ? gelo : grade).listar().filter(([coluna, linha]) => grade.estaCercado(coluna, linha));
    for (let quantas = sortearInteiro(sorteio, quantidades.armadilhas); quantas > 0 && podem.length > 0; quantas--) {
      tentar(30, () => {
        const [coluna, linha] = podem[Math.floor(sorteio() * podem.length)];
        const [x, z] = [coluna * TAMANHO_DO_BLOCO, linha * TAMANHO_DO_BLOCO];
        if (estaNoCaminho(x, z, 0.8) || solidos.some((solido) => Math.hypot(x - solido.x, z - solido.z) < solido.raio + 1.25)) return false;
        if (Math.hypot(x, z) < 1 || armadilhas.some((outra) => Math.hypot(x - outra.x, z - outra.z) < ENTRE_ARMADILHAS)) return false;
        const armadilha = { x, z, giro: 0, alcance: 0 };
        if (tipo === 'vulcanica') {
          mirarFogo(armadilha, grade, solidos);
          if (armadilha.alcance < 3) return false;
          solidos.push({ x, z, raio: RAIO_DO_BLOCO_DE_FOGO });
        }
        armadilhas.push(armadilha);
        return true;
      });
    }
  }
  grade.blocos = grade.listar(); // a forma está pronta: a lista fica guardada (terreno.js usa a cada passo)
  return { pedras, altos, plantas, armadilhas, solidos };
}

// O bloco de fogo olha para o lado (dos quatro) em que o fogo vai mais longe
function mirarFogo(armadilha, grade, solidos) {
  for (let lado = 0; lado < 4; lado++) {
    const giro = (lado * Math.PI) / 2;
    let alcance = 0;
    while (alcance < ALCANCE_DO_FOGO) {
      const x = armadilha.x + Math.sin(giro) * (alcance + 1.2);
      const z = armadilha.z + Math.cos(giro) * (alcance + 1.2);
      if (!grade.temEm(x, z) || solidos.some((solido) => Math.hypot(x - solido.x, z - solido.z) < solido.raio + 0.2)) break;
      alcance += 0.2;
    }
    if (alcance > armadilha.alcance) Object.assign(armadilha, { giro, alcance });
  }
}

// Dá para ir da entrada a todas as saídas (e às outras entradas) sem pisar numa armadilha? Anda de meio em meio metro
const PASSO = 0.5;
const PASSOS = 23; // para cada lado
const LADO_DO_MAPA = PASSOS * 2 + 1;
export function temCaminhoLivre(grade, solidos, armadilhas, tipo) {
  const lerCasa = (metros) => Math.round(metros / PASSO) + PASSOS;
  const visitados = new Uint8Array(LADO_DO_MAPA * LADO_DO_MAPA);
  const podePisar = (coluna, linha) => {
    const x = (coluna - PASSOS) * PASSO;
    const z = (linha - PASSOS) * PASSO;
    return grade.cabe(x, z, LARGURA_DO_CAMINHO)
      && solidos.every((solido) => Math.hypot(x - solido.x, z - solido.z) >= solido.raio + LARGURA_DO_CAMINHO)
      && (tipo === 'vulcanica' || armadilhas.every((armadilha) => Math.max(Math.abs(x - armadilha.x), Math.abs(z - armadilha.z)) > 1.3));
  };
  const fila = [[lerCasa(0), lerCasa(8)]];
  visitados[fila[0][1] * LADO_DO_MAPA + fila[0][0]] = 1;
  for (let i = 0; i < fila.length; i++) {
    for (const [deX, deZ] of VIZINHOS) {
      const coluna = fila[i][0] + deX;
      const linha = fila[i][1] + deZ;
      if (coluna < 0 || linha < 0 || coluna >= LADO_DO_MAPA || linha >= LADO_DO_MAPA) continue;
      const casa = linha * LADO_DO_MAPA + coluna;
      if (visitados[casa] || !podePisar(coluna, linha)) continue;
      visitados[casa] = 1;
      fila.push([coluna, linha]);
    }
  }
  return [...ENTRADAS.slice(1), ...SAIDAS].every(([x, z]) => visitados[lerCasa(z) * LADO_DO_MAPA + lerCasa(x)] === 1);
}

// Devolve { grade, gelo (ou null), pedras, altos, plantas, armadilhas }
export function sortearIlha(tipo, ehDoChefe, sorteio, evitar = []) {
  let ilha = null;
  for (let vez = 0; vez < TENTATIVAS; vez++) {
    const grade = sortearForma(sorteio, ehDoChefe);
    const gelo = tipo === 'gelo' ? sortearGelo(sorteio, grade, ehDoChefe) : null;
    ilha = { grade, gelo, ...sortearObjetos(sorteio, tipo, grade, gelo, ehDoChefe, evitar) };
    if (temCaminhoLivre(grade, ilha.solidos, ilha.armadilhas, tipo)) return ilha;
  }
  // Nunca deveria chegar aqui: sem nada em cima, o caminho está sempre livre
  return { ...ilha, pedras: [], altos: [], plantas: [], armadilhas: [], solidos: [] };
}
