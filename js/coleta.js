// Itens no chão para pegar (GDD 10): carne dos mobs, partes dos chefes e materiais de coleta.
// Cada item gira e flutua um pouco, para chamar a atenção, e é pego quando o jogador passa perto.
// Os modelos já criados são reaproveitados (os itens pegos ficam escondidos esperando a próxima vez).
import { criarModeloDaCarne } from './carne.js';
import { obterAlturaDoChao } from './terreno.js';
import { criarModeloDaParteDoCapelobo } from './capelobo.js';
import { criarModeloDaSucataDeLatao, criarModeloDaErvaMedicinal, criarModeloDoFungoDeArvore } from './materiais.js';

const DISTANCIA_PARA_PEGAR = 0.9;
const TEMPO_ANTES_DE_PODER_PEGAR = 0.3; // segundos: dá para ver o item caindo antes de pegar
const AFASTAMENTO_ENTRE_ITENS = 0.6; // itens que caem juntos se espalham um pouco

// Como criar o modelo de cada tipo de item. Cada um devolve { modelo, peca }:
// "peca" é a parte que gira e flutua.
const CRIADORES_DOS_MODELOS = {
  carne: criarModeloDaCarne,
  garraDoCapelobo: (opcoes) => criarModeloDaParteDoCapelobo('garra', opcoes),
  peloDoCapelobo: (opcoes) => criarModeloDaParteDoCapelobo('pelo', opcoes),
  sucataDeLatao: criarModeloDaSucataDeLatao,
  ervaMedicinal: criarModeloDaErvaMedicinal,
  fungoDeArvore: criarModeloDoFungoDeArvore,
};

export const NOMES_DOS_ITENS = {
  carne: 'Carne',
  garraDoCapelobo: 'Garra do Capelobo',
  peloDoCapelobo: 'Pelo do Capelobo',
  sucataDeLatao: 'Sucata de latão',
  ervaMedicinal: 'Erva medicinal',
  fungoDeArvore: 'Fungo de árvore',
};

export function criarItensNoChao(cena, opcoes) {
  const itens = [];

  // tipos: lista de tipos que caem juntos no mesmo lugar (ex.: ['peloDoCapelobo', 'garraDoCapelobo'])
  // y: altura de quem soltou (andares): o item cai no chão embaixo dela
  function soltarItens(tipos, x, z, y = 0) {
    tipos.forEach((tipo, indice) => {
      const angulo = indice * 2.4; // espalha em volta, sem repetir o lugar
      const afastamento = tipos.length > 1 ? AFASTAMENTO_ENTRE_ITENS : 0;
      soltarItem(tipo, x + Math.sin(angulo) * afastamento, z + Math.cos(angulo) * afastamento, y);
    });
  }

  function soltarItem(tipo, x, z, y) {
    let item = itens.find((itemGuardado) => itemGuardado.tipo === tipo && !itemGuardado.estaNoChao);
    if (!item) {
      item = { tipo, ...CRIADORES_DOS_MODELOS[tipo](opcoes) };
      item.alturaDaPeca = item.peca.position.y;
      cena.add(item.modelo);
      itens.push(item);
    }
    item.estaNoChao = true;
    item.tempo = 0;
    item.modelo.position.set(x, obterAlturaDoChao(x, z, y), z);
    item.modelo.visible = true;
  }

  // aoPegar(tipo, x, z): chamado quando o jogador pega um item
  function atualizar(segundosDesdeUltimoQuadro, posicaoDoJogador, aoPegar) {
    for (const item of itens) {
      if (!item.estaNoChao) continue;
      item.tempo += segundosDesdeUltimoQuadro;
      animarItemNoChao(item);
      const distancia = Math.hypot(posicaoDoJogador.x - item.modelo.position.x, posicaoDoJogador.z - item.modelo.position.z);
      const estaNaMesmaAltura = Math.abs(posicaoDoJogador.y - item.modelo.position.y) < 1.5; // andares
      if (estaNaMesmaAltura && distancia < DISTANCIA_PARA_PEGAR && item.tempo > TEMPO_ANTES_DE_PODER_PEGAR) {
        item.estaNoChao = false;
        item.modelo.visible = false;
        aoPegar(item.tipo, item.modelo.position.x, item.modelo.position.z);
      }
    }
  }

  // Tira tudo do chão (ao entrar de novo no mapa)
  function esvaziar() {
    for (const item of itens) {
      item.estaNoChao = false;
      item.modelo.visible = false;
    }
  }

  return { itens, soltarItens, atualizar, esvaziar };
}

// Gira, flutua e, ao cair, "estoura" do pequeno até o tamanho normal
function animarItemNoChao(item) {
  item.peca.rotation.y = item.tempo * 2.2;
  item.peca.position.y = item.alturaDaPeca + Math.sin(item.tempo * 3.5) * 0.06;
  const crescimento = Math.min(item.tempo / 0.25, 1);
  item.peca.scale.setScalar(0.3 + 0.7 * crescimento + Math.sin(crescimento * Math.PI) * 0.3);
}
