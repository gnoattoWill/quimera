// Tiros dos bichos (versão 1.0.42, pedido do dono: "incorpore elementos de bullet hell nos mobs
// também"). Cada bicho tem o seu desenho de tiros, junto do ataque de sempre: o aviso é o mesmo, e
// os tiros (projeteis.js) seguem as regras dos chefes: lentos, com vãos, e as pedras seguram.
// mobs.js diz a hora (contexto.soltarProjeteisDoMob); aqui se decide quantos e para onde.
//
// Bicho          | Quando                  | Desenho
// peixe-espada   | cada passada da espada  | leque de cortes na frente
// sapo           | o último pouso          | roda grande
// caranguejo     | cada beliscão           | par de conchas que abre de um beliscão para o outro
// polvo          | enquanto gira           | espiral de tinta de 2 braços
// estrela-do-mar | cada quique             | estrela de 5 pontas
// água-viva      | cada choque             | rodas que se encaixam nos vãos da anterior
// arraia         | cada ferroada           | 3 ferrões, os mais rápidos
// cavalo-marinho | cada sopro              | gotas que fazem curva dos dois lados da bolha
//
// Da ilha 3 em diante (versão 1.0.50, pedido do dono: mais bullet hell), um ataque usa o desenho de
// cima e o seguinte usa o segundo:
// peixe-espada   | corredor: duas filas de cortes, uma de cada lado
// sapo           | flor: metade da roda curva para um lado e metade para o outro
// caranguejo     | pinça: as conchas saem abertas e se fecham na frente
// polvo          | duas espirais que se cruzam
// estrela-do-mar | uma estrela de verdade: 5 pontas rápidas e 5 lentas
// água-viva      | catavento: a roda gira para um lado e a seguinte para o outro
// arraia         | flecha: o ferrão do meio na frente e os outros atrás
// cavalo-marinho | caracol em volta dele

// ===== Valores para ajustar testando =====
const MAXIMO_DE_TIROS_NA_TELA = 48; // contando os do chefe: acima disto o bicho só faz o ataque de sempre
const ILHA_DO_AUMENTO_MAXIMO = 4;
const REDUCAO_COM_CHEFE = 0.6; // na luta do chefe, os bichos soltam menos
const VELOCIDADE = 2.8; // m/s
const ILHA_DO_SEGUNDO_DESENHO = 3;
export const VOLTAS_DE_TINTA_POR_GIRO = 7; // vezes que o polvo solta tinta em cada giro
// ========================================

const UMA_VOLTA = Math.PI * 2;

// quantos(base, porIlha): a conta da ilha; vez: qual golpe da sequência (0, 1, 2...)
const DESENHOS = {
  peixeEspada({ projeteis, x, z, frente, quantos }) {
    const quantidade = quantos(3, 0.7);
    projeteis.soltarLeque('corte', x, z, frente, quantidade, (quantidade - 1) * 0.42, VELOCIDADE);
  },
  sapoSaltador({ projeteis, mob, quantos }) {
    projeteis.soltarRoda('lodo', mob.x, mob.z, quantos(7, 1), VELOCIDADE * 0.9, mob.angulo, 0.6);
  },
  caranguejo({ projeteis, x, z, frente, vez, quantos }) {
    const abertura = 0.22 + vez * 0.32;
    for (const lado of [-1, 1]) {
      projeteis.soltar('concha', x, z, frente + lado * abertura, VELOCIDADE);
      // Da ilha 3 em diante, o último beliscão solta mais um par, bem para os lados
      if (vez === 2 && quantos(1, 0.34) > 1) projeteis.soltar('concha', x, z, frente + lado * (abertura + 1), VELOCIDADE * 0.85);
    }
  },
  polvo({ projeteis, mob, vez }) {
    projeteis.soltarRoda('tinta', mob.x, mob.z, 2, VELOCIDADE * 0.95, mob.angulo + vez * 0.48, 0.4);
  },
  estrelaDoMar({ projeteis, mob, quantos }) {
    projeteis.soltarRoda('estrela', mob.x, mob.z, quantos(4, 0.5), VELOCIDADE * 0.85, mob.angulo + 0.5, 0.4);
  },
  aguaViva({ projeteis, mob, vez, quantos }) {
    const quantidade = quantos(5, 0.5);
    projeteis.soltarRoda('faisca', mob.x, mob.z, quantidade, VELOCIDADE * 0.9, mob.angulo + (vez % 2) * (Math.PI / quantidade), 0.4);
  },
  arraia({ projeteis, x, z, frente, quantos }) {
    const quantidade = quantos(2, 0.4);
    projeteis.soltarLeque('ferrao', x, z, frente, quantidade, (quantidade - 1) * 0.3, VELOCIDADE * 1.45);
  },
  cavaloMarinho({ projeteis, x, z, frente, quantos }) {
    const pares = quantos(1, 0.34);
    for (let i = 0; i < pares; i++) {
      for (const lado of [-1, 1]) projeteis.soltar('gota', x, z, frente + lado * (1 + i * 0.5), VELOCIDADE, -lado * 0.38);
    }
  },
};

const SEGUNDOS_DESENHOS = {
  peixeEspada({ projeteis, x, z, frente }) {
    for (const lado of [-1, 1]) {
      for (const parte of [1, 0.7]) projeteis.soltar('corte', x + Math.cos(frente) * lado * 0.95, z - Math.sin(frente) * lado * 0.95, frente, VELOCIDADE * parte);
    }
  },
  sapoSaltador({ projeteis, mob, quantos }) {
    const petalas = quantos(4, 0.34);
    for (const lado of [-1, 1]) projeteis.soltarRoda('lodo', mob.x, mob.z, petalas, VELOCIDADE * 0.85, mob.angulo + Math.PI / petalas, 0.6, lado * 0.4);
  },
  caranguejo({ projeteis, x, z, frente, vez }) {
    for (const lado of [-1, 1]) projeteis.soltar('concha', x, z, frente + lado * (0.7 + vez * 0.25), VELOCIDADE, -lado * 0.55);
  },
  polvo({ projeteis, mob, vez }) {
    for (const lado of [-1, 1]) projeteis.soltar('tinta', mob.x, mob.z, mob.angulo + 0.4 + lado * vez * 0.48, VELOCIDADE * 0.95);
  },
  estrelaDoMar({ projeteis, mob, vez }) {
    if (vez % 2 === 1) return; // são 10 tiros: um quique sim, um não
    projeteis.soltarRoda('estrela', mob.x, mob.z, 5, VELOCIDADE * 0.95, mob.angulo + 0.3, 0.4);
    projeteis.soltarRoda('estrela', mob.x, mob.z, 5, VELOCIDADE * 0.6, mob.angulo + 0.3 + Math.PI / 5, 0.4);
  },
  aguaViva({ projeteis, mob, vez, quantos }) {
    projeteis.soltarRoda('faisca', mob.x, mob.z, quantos(5, 0.5), VELOCIDADE * 0.85, mob.angulo + 0.3, 0.4, vez % 2 ? 0.5 : -0.5);
  },
  arraia({ projeteis, x, z, frente }) {
    projeteis.soltar('ferrao', x, z, frente, VELOCIDADE * 1.4);
    for (const lado of [-1, 1]) projeteis.soltar('ferrao', x, z, frente + lado * 0.22, VELOCIDADE * 1.1);
  },
  cavaloMarinho({ projeteis, mob, quantos }) {
    projeteis.soltarRoda('gota', mob.x, mob.z, quantos(4, 0.34), VELOCIDADE * 0.85, mob.angulo + 0.6, 0.5, 0.6);
  },
};

// O desenho muda de um ataque para o outro (e não no meio da sequência de golpes)
function escolherDesenho(mob, vez, numeroDaIlha) {
  if (vez <= (mob.vezDoUltimoTiro ?? 0)) mob.usaOSegundoDesenho = !mob.usaOSegundoDesenho;
  mob.vezDoUltimoTiro = vez;
  return (numeroDaIlha >= ILHA_DO_SEGUNDO_DESENHO && mob.usaOSegundoDesenho ? SEGUNDOS_DESENHOS : DESENHOS)[mob.idDoTipo];
}

export function soltarTirosDoMob(projeteis, mob, vez, numeroDaIlha, chefeEstaLutando) {
  const desenhar = escolherDesenho(mob, vez, numeroDaIlha);
  if (!desenhar || projeteis.contar() >= MAXIMO_DE_TIROS_NA_TELA) return false;
  const ilhasAMais = Math.min(numeroDaIlha, ILHA_DO_AUMENTO_MAXIMO) - 1;
  const quantos = (base, porIlha) => Math.max(1, Math.round((base + porIlha * ilhasAMais) * (chefeEstaLutando ? REDUCAO_COM_CHEFE : 1)));
  const frente = mob.angulo;
  // Leques saem da ponta do corpo
  desenhar({ projeteis, mob, vez, quantos, frente, x: mob.x + Math.sin(frente) * (mob.raio + 0.2), z: mob.z + Math.cos(frente) * (mob.raio + 0.2) });
  return true;
}
