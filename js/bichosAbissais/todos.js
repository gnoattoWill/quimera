import { criarModeloPintado, registrarBichoPintado } from '../bichoPintado.js';
import { texturizar } from './textura.js';
import * as comuns from './bichos.js';
import * as outros from './grandes.js';
import { kraken, tentaculo } from './krakenGigante.js';
const grandes = { ...outros, kraken };
const TODOS = { ...comuns, ...grandes, tentaculo };
export const COMUNS = Object.keys(comuns), GRANDES = Object.keys(grandes);
const PRETO = [0, 0, 0], SEM_CARA = { cores: { escuro: PRETO, claro: PRETO, labio: PRETO, olho: PRETO }, montar() {} }; // os olhos daqui já são do corpo
// A pele de cada um: [padrão do corpo, repetições por metro, brilho molhado, { peça: padrão }]
const OSSOS = { chifre: 'osso', presa: 'osso', espinho: 'osso', gancho: 'osso', ponta: 'osso', dente: 'pele' };
const PELES = {
  peixe: ['liso', 5, 0, {}], pepino: ['liso', 5, 0, {}], semCara: ['liso', 5, 0, {}], esponja: ['liso', 5, 0, { poco: 'pedra' }], lagosta: ['liso', 5, 0, {}], balao: ['liso', 4, 0, {}],
  ostra: ['liso', 5, 0, {}], lesma: ['aneis', 3.4, 0, {}], pelicano: ['liso', 5, 0, {}], enguia: ['placas', 4.4, 0, { barba: 'liso', crista: 'liso', beico: 'liso' }], tripe: ['pedra', 4, 0, { perna: 'liso' }], orelhudo: ['pintas', 3.6, 0, { asa: 'liso', membro: 'liso', beico: 'liso', barba: 'liso' }],
  bota: ['liso', 5, 0, {}], siri: ['madeira', 4, 0, { braco: 'liso', pe: 'liso' }], lula: ['liso', 4, 0, {}],
  baiacu: ['pintas', 1.9, 0.8, { perna: 'escamas', braco: 'escamas', pe: 'rugas', crista: 'rugas', cauda: 'rugas', beico: 'pele' }], tamarutaca: ['casca', 2.0, 0.9, { peito: 'placas', cabeca: 'pele', clava: 'pele', pena: 'rugas', boca: 'pele', perna: 'pele', antena: 'pele', haste: 'pele' }],
  fornalha: ['casca', 1.8, 0.6, { casco: 'placas', torre: 'pedra', chama: 'pele', lingua: 'pele', beico: 'pele' }], moreia: ['placas', 1.7, 0.9, { terra: 'seco', lasca: 'seco', barbatana: 'rugas', cabeca: 'placas' }],
  morsa: ['pele', 1.8, 0.4, { focinho: 'pele', nariz: 'pele', presa: 'osso', queixo: 'pele', bigode: 'pele' }], foca: ['pintas', 1.9, 0.8, { braco: 'rugas', ponta: 'rugas', gelo: 'pedra', nariz: 'pele', presa: 'osso' }],
  sombrinha: ['aneis', 1.7, 0.9, { saia: 'rugas', braco: 'pele', aba: 'rugas' }], tamboril: ['pintas', 1.5, 0.9, { boca: 'pele', isca: 'pele', vara: 'pele', perna: 'pele', nadadeira: 'rugas', cauda: 'rugas' }],
  martelo: ['pele', 1.8, 0.9, { rabo: 'pintas', haste: 'pedra', travessa: 'madeira', unha: 'pedra' }], kraken: ['aneis', 0.42, 0.9, { sobrancelha: 'pele' }], tentaculo: ['pele', 0.8, 0.9, {}],
};
const grande = (id) => id in grandes || id === 'tentaculo';
const LISAS = new Set(['saia', 'massa', 'cranio', 'poco', 'goela', 'boca', 'asa', 'miolo', 'fundo', 'lasca', 'vao']); // precisam dos lados que têm
const comPele = (b, id) => { const [padrao, f, , pecas] = PELES[id], pele = Object.create(b), grande = id in grandes || id === 'tentaculo'; pele.peca = (nome, celula, oPedido) => { const o = { ...oPedido, colunas: LISAS.has(nome) || nome.startsWith('olho') ? oPedido.colunas : Math.max(5, Math.round(oPedido.colunas * (grande ? 0.72 : 0.66))) }; if (grande) o.traco = (o.traco ?? 1) * 0.5; const base = nome.replace(/[0-9-]+$/, ''), tipo = pecas[base] ?? OSSOS[base] ?? padrao; b.peca(nome, celula, nome.startsWith('olho') || !o.pintar ? o : { ...o, pintar(t) { o.pintar(t); if (t.alfa > 0) texturizar(t, { tipo, f, forca: grande ? 1 : 0.45, semente: nome.length * 3 }); } }); }; return pele; };
for (const [id, bicho] of Object.entries(TODOS)) registrarBichoPintado('abissal-' + id, (kit) => { const partes = bicho.montar(comPele(kit, id)); partes.trocarOlhosPlanos = partes.trocarOlhos; return { escala: bicho.escala, partes, acabamento: { papel: id === 'kraken' ? 1024 : grande(id) ? 512 : 256, brilho: PELES[id][2] }, cara: { receita: SEM_CARA, juntas: { corpo: partes.corpo } } }; });
// Devolve { modelo, partes, posar(valores) }. valores: tempoVivo (s) e, de 0 a 1, corrida, aviso, soprando, bafo, perto, furia; estaPego e tempoAtordoado
export function criarAbissal(id, opcoes = {}) {
  const { modelo, partes } = criarModeloPintado('abissal-' + id, opcoes);
  return { modelo, partes, posar(valores) { partes.trocarOlhosPlanos(Boolean(valores.estaPego), valores.furia ?? 0); TODOS[id].posar(partes, valores); } };
}
// Para TIPOS_DE_MOB (mobs.js): { regras, ...mobAbissal('peixe') }. Mesmo contrato do Polvo: criarModelo(opcoes) e posar(partes, valores)
export const mobAbissal = (id) => ({ criarModelo: (opcoes = {}) => criarModeloPintado('abissal-' + id, opcoes), posar(partes, valores) { partes.trocarOlhosPlanos(Boolean(valores.estaPego), valores.furia ?? 0); TODOS[id].posar(partes, valores); } });
