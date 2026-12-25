// Apresentação das ilhas novas (versão 1.1.6, pedido do dono: "faça uma apresentação dramática das ilhas de novo, mas
// tente ser rápido; o bônus mostra na apresentação"). Usa a cena de cinema dos inimigos (apresentacaoDoMob.js): a
// câmera voa até a ilha da esquerda, que rompe o mar, e desliza até a da direita. Cada uma bate um cartão na tela,
// com o que tem lá e o prêmio; os dois ficam até o fim, para comparar. Um toque pula.
// Quem mexe na câmera e nos espirros é telaDeMissao.js; aqui ficam os tempos e os cartões.
import { criarIcone } from './iconesDosPremios.js';
import { escreverPremio } from './premios.js';
import { NOMES_DAS_ILHAS } from './mapaDaArena.js';

// ===== Valores para ajustar testando (segundos) =====
const IMPACTO = 0.6; // a ilha rompe a água e o cartão bate na tela
const ATE_A_SEGUNDA = 0.75; // depois do impacto, a câmera vai para a outra; o cartão dela bate...
const ATE_O_SEGUNDO_CARTAO = 0.2; // ...logo em seguida
const PARA_LER = 0.85; // depois do último cartão
const VOLTA_DA_CAMERA = 0.35;
const TEMPO_SEM_PULAR = 0.5; // quem ainda está batendo não pula a cena sem querer
// ====================================================

export const COMECO_DA_SEGUNDA_ILHA = IMPACTO + ATE_A_SEGUNDA;
const IMPACTO_DA_SEGUNDA_ILHA = COMECO_DA_SEGUNDA_ILHA + ATE_O_SEGUNDO_CARTAO;
export const lerImpactoDaIlha = (i) => (i === 0 ? IMPACTO : IMPACTO_DA_SEGUNDA_ILHA);

// Os tempos da cena para uma ou duas ilhas (comecarApresentacao)
export function medirTemposDaCena(quantasIlhas) {
  const comecoDaSaida = lerImpactoDaIlha(quantasIlhas - 1) + PARA_LER;
  return { momentoDoImpacto: IMPACTO, comecoDaSaida, duracao: comecoDaSaida + VOLTA_DA_CAMERA };
}

// Um toque: a câmera já começa a voltar
export function pularParaASaida(apresentacao) {
  if (apresentacao.tempo > TEMPO_SEM_PULAR) apresentacao.tempo = Math.max(apresentacao.tempo, apresentacao.comecoDaSaida);
}

function escreverOQueTem({ tipo, onda, ehDoChefe }) {
  if (tipo === 'final') return 'Terra à vista!';
  if (tipo === 'vendedor') return 'Sem luta';
  if (tipo === 'navio') return 'Última luta';
  return ehDoChefe ? 'Chefe' : 'Onda ' + onda;
}

// { mostrar(convites), revelar(i), esconder() }; convites: mapa.lerConviteDasProximas()
export function criarCartoesDasIlhas() {
  const lugar = document.getElementById('cartoesDasIlhas');
  const escrever = (etiqueta, texto) => {
    const linha = document.createElement(etiqueta);
    linha.textContent = texto;
    return linha;
  };
  return {
    mostrar(convites) {
      lugar.replaceChildren(...convites.map((convite) => {
        const cartao = document.createElement('div');
        cartao.className = 'cartaoDaIlha' + (convite.ehDoChefe || convite.tipo === 'navio' ? ' doChefe' : '');
        cartao.append(escrever('small', escreverOQueTem(convite)), escrever('strong', NOMES_DAS_ILHAS[convite.tipo] ?? 'MACAQUINHA'));
        if (convite.tipo !== 'final') {
          const premio = escrever('span', convite.premio ? escreverPremio(convite.premio, convite.ehDoChefe) : 'Loja');
          premio.prepend(criarIcone(convite.premio ?? 'moedas'));
          cartao.append(premio);
        }
        return cartao;
      }));
      lugar.hidden = false;
    },
    revelar(i) {
      lugar.children[i]?.classList.add('bateu');
    },
    esconder() {
      lugar.hidden = true;
    },
  };
}
