// Quem fala com o macaquinho (versão 1.0.41, etapa R8; ROGUELITE.md 7, GDD 9.0.40): o que cada um diz e quem já foi solto da
// gaiola (gaiola.js). O Pelicano e a Lontra, que moravam no hub, saíram na versão 1.1.30 (pedido do dono). A conversa é
// telaDoVendedor.js; os modelos, modelosDosMoradores.js.
// No save: personagem.moradores = { soltos: [ids], conhecidos: [ids com quem já conversou] }
import { obterSaveAtual, salvarAgora } from './save.js';

// chefe: quem o prendeu (nome da ficha de chefes.js); chefesAntigos: quem o prendia até a versão 1.1.6 e até a 1.1.28.
export const MORADORES = [
  { id: 'eremita', nome: 'Caranguejo-eremita', artigo: 'O', chefe: 'MOREIA', chefesAntigos: ['PEIXE-LEÃO', 'CROCODILO-MARINHO'], destino: 'vai abrir uma loja numa ilha!' },
];

// Save de antes da R8: quem estava preso com um chefe já vencido começa solto
function lerMoradores() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.moradores ??= {
    soltos: MORADORES.filter(({ chefe, chefesAntigos = [] }) => [chefe, ...chefesAntigos].some((nome) => nome && save.chefesDeAntes?.includes(nome))).map(({ id }) => id),
    conhecidos: [],
  };
  return save.moradores;
}
export const prepararMoradores = () => Boolean(lerMoradores());
export const foiSolto = (morador) => Boolean(lerMoradores()?.soltos.includes(morador.id));
export const acharMorador = (id) => MORADORES.find((morador) => morador.id === id);
// Quem este chefe ainda prende (null: ninguém, ou já solto)
export const acharPrisioneiro = (nomeDoChefe) => MORADORES.find((morador) => morador.chefe === nomeDoChefe && !foiSolto(morador)) || null;

export function registrarSolto(id) {
  const moradores = lerMoradores();
  if (!moradores || moradores.soltos.includes(id)) return;
  moradores.soltos.push(id);
  salvarAgora();
}
const jaConversou = (id) => Boolean(lerMoradores()?.conhecidos.includes(id));
export function registrarConversa(id) {
  const moradores = lerMoradores();
  if (!moradores || moradores.conhecidos.includes(id)) return;
  moradores.conhecidos.push(id);
  salvarAgora();
}

// ---------- Falas ----------

const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

const FALAS = {
  // Na ilha dele (versão 1.0.59, telaDoVendedor.js)
  eremita: {
    primeira: ['Você abriu a minha gaiola! Agora tenho uma loja. Pode olhar!'],
    curiosidades: ['Freguês! Que bom ver você. O que vai querer?', 'Já tive onze casas. Esta tem a melhor vista!', 'Curas e bolhas! Tudo fresquinho!', 'O próximo chefe é bravo. Leve alguma coisa!'],
  },
};
// Primeira conversa: as falas de chegada; nas outras, uma curiosidade
export function montarConversa(id) {
  const { primeira, curiosidades } = FALAS[id];
  return jaConversou(id) ? [sortear(curiosidades)] : primeira;
}
