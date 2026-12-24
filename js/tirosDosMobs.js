// Tiros dos bichos (versão 1.0.42, pedido do dono: "incorpore elementos de bullet hell nos mobs
// também"). Cada bicho tem o seu desenho de tiros, junto do ataque de sempre: o aviso é o mesmo, e
// os tiros (projeteis.js) seguem as regras dos chefes: lentos, com vãos, e as pedras seguram.
// mobs.js diz a hora (contexto.soltarProjeteisDoMob); aqui se decide quantos e para onde.
//
// Bicho          | Quando                  | Desenho
// peixe          | cada vez que se debate  | leque de escamas na frente
//
// Da ilha 3 em diante (versão 1.0.50, pedido do dono: mais bullet hell), um ataque usa o desenho de
// cima e o seguinte usa o segundo:
// peixe          | corredor: duas filas de escamas, uma de cada lado

// ===== Valores para ajustar testando =====
const MAXIMO_DE_TIROS_NA_TELA = 48; // contando os do chefe: acima disto o bicho só faz o ataque de sempre
const ILHA_DO_AUMENTO_MAXIMO = 4;
const REDUCAO_COM_CHEFE = 0.6; // na luta do chefe, os bichos soltam menos
const VELOCIDADE = 2.8; // m/s
const ILHA_DO_SEGUNDO_DESENHO = 3;
// ========================================

// quantos(base, porIlha): a conta da ilha
const DESENHOS = {
  peixe({ projeteis, x, z, frente, quantos }) {
    const quantidade = quantos(3, 0.7);
    projeteis.soltarLeque('escama', x, z, frente, quantidade, (quantidade - 1) * 0.55, VELOCIDADE);
  },
};

const SEGUNDOS_DESENHOS = {
  peixe({ projeteis, x, z, frente }) {
    for (const lado of [-1, 1]) {
      for (const parte of [1, 0.7]) projeteis.soltar('escama', x + Math.cos(frente) * lado * 1.15, z - Math.sin(frente) * lado * 1.15, frente, VELOCIDADE * parte);
    }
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
  desenhar({ projeteis, quantos, frente, x: mob.x + Math.sin(frente) * (mob.raio + 0.2), z: mob.z + Math.cos(frente) * (mob.raio + 0.2) });
  return true;
}
