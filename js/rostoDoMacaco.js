// A cabeça dos macaquinhos (versão 1.0.44, etapa R11: "faça o personagem fofinho que nem os npcs"):
// redonda como um ovo, máscara clara de bolinhas, focinho pequeno, olhos grandes e baixos com brilho
// branco e bochechas rosadas. Tudo em volume (até a 1.0.43 o rosto era desenhado em texturas).
// EXPRESSÕES: cada olho, sobrancelha e boca tem todas as versões prontas; trocar é só mostrar uma e
// esconder as outras, sem criar nada.
import * as THREE from 'three';
import { criarJunta, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { criarMontador, BRANCO, PRETO } from './montadorFofo.js';

// ===== Medidas (metros; o meio da cabeça é 0) =====
const [LARGURA, ALTURA, FUNDO, FINO] = [0.39, 0.36, 0.345, 0.1]; // meias medidas
const OLHO = { x: 0.15, y: -0.055, tamanho: 0.084 };
const FOCINHO = { y: -0.165, largura: 0.135, altura: 0.092, fundo: 0.085 };
const ALTURA_DA_SOBRANCELHA = 0.108;
// ==================================================
const COR_DA_BOCA = 0x8a2a3a;
const COR_DA_LINGUA = 0xff8a96;
const COR_DO_NARIZ = 0x6a3a2a;
const COR_DO_LACO = 0xff5fa2;

const DESENHOS_DAS_EXPRESSOES = {
  normal: { olhos: 'abertos', sobrancelha: 'normal', boca: 'sorriso' },
  bocaAberta: { olhos: 'abertos', sobrancelha: 'arqueadas', boca: 'grande' },
  olhosFechados: { olhos: 'fechados', sobrancelha: 'normal', boca: 'sorriso' },
  feliz: { olhos: 'felizes', sobrancelha: 'arqueadas', boca: 'grande' },
  bravo: { olhos: 'abertos', sobrancelha: 'bravas', boca: 'reta' },
  dor: { olhos: 'apertados', sobrancelha: 'tristes', boca: 'grande' },
  tonto: { olhos: 'espiral', sobrancelha: 'tristes', boca: 'torta' },
};
export const EXPRESSOES = Object.keys(DESENHOS_DAS_EXPRESSOES);

export function definirExpressao(rosto, expressao) {
  if (!rosto || rosto.expressao === expressao) return;
  rosto.expressao = expressao;
  const desenhos = DESENHOS_DAS_EXPRESSOES[expressao] || DESENHOS_DAS_EXPRESSOES.normal;
  for (const parte in desenhos) for (const nome in rosto[parte]) rosto[parte][nome].visible = nome === desenhos[parte];
}

// Profundidade (z) da pele da cabeça em (x, y)
function medirFrente(x, y) {
  const altura = y / ALTURA;
  const raio = Math.sqrt(1 - altura * altura) * (1 - FINO * (altura + 1) * 0.5);
  return FUNDO * raio * Math.sqrt(Math.max(0, 1 - (x / (LARGURA * raio)) ** 2)) * 0.98;
}
const zDoFocinho = medirFrente(0, FOCINHO.y) - 0.005;
// Um ponto na frente do focinho
const noFocinho = (x, y, raio) => [x, y, zDoFocinho + 0.004 + FOCINHO.fundo * Math.sqrt(Math.max(0, 1 - (x / FOCINHO.largura) ** 2 - ((y - FOCINHO.y) / FOCINHO.altura) ** 2)), raio];
const zDoOlho = medirFrente(OLHO.x, OLHO.y) + 0.028;

const seguirArco = (quantidade, fazer) => Array.from({ length: quantidade }, (_, i) => fazer(i / (quantidade - 1)));

// Os traços de um olho, em volta do meio dele ([x, y], x > 0 para fora)
const TRACOS_DOS_OLHOS = {
  felizes: [seguirArco(7, (f) => [Math.cos(f * Math.PI) * -0.062, Math.sin(f * Math.PI) * 0.062 - 0.02])],
  fechados: [seguirArco(7, (f) => [Math.cos(f * Math.PI) * -0.062, Math.sin(f * Math.PI) * -0.045 + 0.005])],
  apertados: [[[0.055, 0.05], [-0.045, 0], [0.055, -0.05]]],
  espiral: [seguirArco(17, (f) => [Math.cos(f * 13) * (0.012 + f * 0.052), Math.sin(f * 13) * (0.012 + f * 0.052)])],
};
// De dentro para fora, em volta de [OLHO.x, ALTURA_DA_SOBRANCELHA]
const TRACOS_DAS_SOBRANCELHAS = {
  normal: [[-0.035, 0.002], [0, 0.012], [0.035, 0]],
  arqueadas: [[-0.045, 0.012], [0, 0.04], [0.045, 0.014]],
  bravas: [[-0.065, -0.045], [0, -0.012], [0.055, 0.022]],
  tristes: [[-0.05, 0.035], [0, 0.015], [0.05, -0.02]],
};

// cores: { pelo, cara }; ehFemea: cílios e laço; semTopete: de chapéu. Monta em volta da junta "cabeca"; o rosto (para
// definirExpressao) fica em cabeca.userData.rosto. Devolve os grupos que não podem ser achatados.
export function montarCabeca(cabeca, { pelo, cara, ehFemea, semTopete }, opcoes) {
  const m = criarMontador('macaco-cabeca', opcoes, true);
  m.ovo(cabeca, pelo, [0, 0, 0], [LARGURA, ALTURA, FUNDO], { fino: FINO, lados: 16 });
  // Máscara: uma bolinha em volta de cada olho, a testa entre elas e as bochechas claras
  for (const lado of [-1, 1]) {
    m.ovo(cabeca, cara, [lado * 0.135, -0.035, medirFrente(0.135, -0.035) - 0.05], [0.152, 0.16, 0.075], { contorno: 0, lados: 12, giro: [0, lado * 0.32, 0] });
    m.ovo(cabeca, cara, [lado * 0.14, -0.165, medirFrente(0.14, -0.165) - 0.055], [0.15, 0.105, 0.07], { contorno: 0, giro: [0.25, lado * 0.35, 0] });
    m.bochecha(cabeca, lado * 0.235, -0.155, medirFrente(0.235, -0.155) + 0.012, 0.05);
    // Orelhas redondas, abertas para a frente
    const orelha = [lado * 0.405, 0, -0.02];
    m.ovo(cabeca, pelo, orelha, [0.145, 0.15, 0.05], { giro: [0, -lado * 0.3, 0] });
    m.ovo(cabeca, cara, [orelha[0] + lado * 0.022, orelha[1] - 0.005, orelha[2] + 0.034], [0.096, 0.103, 0.028], { contorno: 0, giro: [0, -lado * 0.3, 0] });
  }
  m.ovo(cabeca, cara, [0, FOCINHO.y, zDoFocinho], [FOCINHO.largura, FOCINHO.altura, FOCINHO.fundo], { contorno: 0, lados: 12 });
  m.ovo(cabeca, COR_DO_NARIZ, noFocinho(0, FOCINHO.y + 0.045).slice(0, 3), [0.032, 0.02, 0.016], { contorno: 0, lados: 7 });
  // Topete: três mechas gordinhas (embaixo do chapéu, some)
  if (!semTopete) for (const [x, giro, tamanho] of [[-0.05, 0.5, 0.75], [0.05, -0.5, 0.75], [0, 0, 1]]) {
    m.tubo(cabeca, pelo, [[x, ALTURA - 0.04, 0.03, 0.045 * tamanho], [x - giro * 0.09, ALTURA + 0.05 * tamanho, 0.05, 0.036 * tamanho], [x - giro * 0.2, ALTURA + 0.11 * tamanho, 0.1, 0.012]], { lados: 6, contorno: CONTORNO_DO_CORPO * 0.8 });
  }
  if (ehFemea) montarLaco(cabeca, opcoes);
  cabeca.userData.rosto = null;
  if (opcoes.materialUnico) return []; // silhueta: sem rosto

  const rosto = { expressao: null, olhos: {}, sobrancelha: {}, boca: {} };
  const grupos = [];
  const criarVersao = (parte, nome, montar) => {
    const grupo = criarJunta(0, 0, 0);
    grupo.userData.ehDoRosto = true; // contornoEscondido.js pula
    montar(grupo, criarMontador('macaco-' + parte + '-' + nome, opcoes));
    grupo.visible = false;
    cabeca.add(grupo);
    grupos.push(grupo);
    rosto[parte][nome] = grupo;
  };
  const tracar = (kit, grupo, pontos, raio) => kit.tubo(grupo, PRETO, pontos.map(([x, y, z]) => [x, y, z, raio]), { lados: 5, lado: [0, 0, 1], contorno: 0 });
  const cadaLado = (fazer) => [-1, 1].forEach(fazer);

  criarVersao('olhos', 'abertos', (grupo, kit) => cadaLado((lado) => {
    kit.olho(grupo, lado * OLHO.x, OLHO.y, zDoOlho, OLHO.tamanho, lado * 0.32);
    if (ehFemea) for (const altura of [0.045, 0.012]) tracar(criarMontador('macaco-cilio' + altura + lado, opcoes), grupo, [[lado * (OLHO.x + 0.045), OLHO.y + altura, zDoOlho], [lado * (OLHO.x + 0.092), OLHO.y + altura + 0.028, zDoOlho - 0.02]], 0.009);
  }));
  for (const nome in TRACOS_DOS_OLHOS) {
    criarVersao('olhos', nome, (grupo, kit) => cadaLado((lado) => {
      if (nome === 'espiral') kit.ovo(grupo, BRANCO, [lado * OLHO.x, OLHO.y, zDoOlho - 0.012], [0.078, 0.084, 0.02], { contorno: 0.008, giro: [0, lado * 0.32, 0] });
      for (const traco of TRACOS_DOS_OLHOS[nome]) {
        tracar(kit, grupo, traco.map(([x, y]) => [lado * (OLHO.x + x), OLHO.y + y, zDoOlho + 0.014 - x * 0.34]), nome === 'espiral' ? 0.008 : 0.013);
      }
    }));
  }
  for (const nome in TRACOS_DAS_SOBRANCELHAS) {
    criarVersao('sobrancelha', nome, (grupo, kit) => cadaLado((lado) => {
      tracar(kit, grupo, TRACOS_DAS_SOBRANCELHAS[nome].map(([x, y]) => {
        const [onde, altura] = [OLHO.x + x, ALTURA_DA_SOBRANCELHA + y];
        return [lado * onde, altura, medirFrente(onde, altura) + 0.022];
      }), nome === 'bravas' ? 0.016 : 0.012);
    }));
  }
  const bocaY = FOCINHO.y - 0.022;
  const criarTraco = (altura) => seguirArco(7, (f) => noFocinho((f - 0.5) * 0.1, bocaY + altura(f)));
  criarVersao('boca', 'sorriso', (grupo, kit) => tracar(kit, grupo, criarTraco((f) => -Math.sin(f * Math.PI) * 0.026 + 0.012), 0.008));
  criarVersao('boca', 'reta', (grupo, kit) => tracar(kit, grupo, criarTraco((f) => Math.sin(f * Math.PI) * 0.012 - 0.008), 0.009));
  criarVersao('boca', 'torta', (grupo, kit) => tracar(kit, grupo, criarTraco((f) => Math.sin(f * Math.PI * 3) * 0.014), 0.009));
  criarVersao('boca', 'grande', (grupo, kit) => {
    const [, y, z] = noFocinho(0, bocaY - 0.012);
    kit.ovo(grupo, COR_DA_BOCA, [0, y - 0.004, z - 0.012], [0.058, 0.05, 0.024], { contorno: 0.007, giro: [0.45, 0, 0] });
    kit.ovo(grupo, COR_DA_LINGUA, [0, y - 0.024, z + 0.002], [0.034, 0.02, 0.014], { contorno: 0, lados: 8, giro: [0.45, 0, 0] });
  });
  cabeca.userData.rosto = rosto;
  definirExpressao(rosto, opcoes.expressao || 'normal');
  return grupos;
}

// Laço rosa da macaquinha: duas abas e o nó, no alto da cabeça, de lado
function montarLaco(cabeca, opcoes) {
  const m = criarMontador('macaquinha-laco', opcoes);
  const [x, y, z, giro] = [0.19, ALTURA - 0.015, 0.1, -0.5];
  const contorno = CONTORNO_DOS_DETALHES * 1.3;
  for (const lado of [-1, 1]) {
    m.ovo(cabeca, COR_DO_LACO, [x + lado * 0.09 * Math.cos(giro), y + lado * 0.09 * Math.sin(giro), z], [0.085, 0.068, 0.04], { lados: 9, contorno, giro: [0, 0, giro + lado * 0.15] });
  }
  m.ovo(cabeca, COR_DO_LACO, [x, y, z + 0.015], [0.035, 0.035, 0.035], { lados: 7, contorno });
}
