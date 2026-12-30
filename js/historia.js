// A história (versão 1.0.43, etapa R9; ROGUELITE.md 8): o encontro com a macaquinha e os bilhetes dela. Desde a versão
// 1.3.0 (pedido do dono) ninguém mais a leva embora: ele a encontra depois do chefe da última ilha do hub, na ilha dela, e
// é o final verdadeiro; daí em diante, ali há um piquenique. Só textos e save; as
// cenas são cenasDeChegada.js, a garrafa e ela em casa são correio.js e o papel é telaDeBilhetes.js.
// No save: personagem.historia = { chegadas, finalVisto, novos: [ids], lidos: [ids] }
import { obterSaveAtual, salvarAgora } from './save.js';

export const CENA_DO_FINAL = 'final';
export const CENA_DO_PIQUENIQUE = 'piquenique'; // depois do final

function lerHistoria() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.historia ??= { chegadas: 0, finalVisto: false, novos: [], lidos: [] };
  return save.historia;
}
export const contarChegadas = () => lerHistoria()?.chegadas ?? 0;
export const viuOFinal = () => Boolean(lerHistoria()?.finalVisto);

export const lerCenaDoEncontro = () => (viuOFinal() ? CENA_DO_PIQUENIQUE : CENA_DO_FINAL);

export function registrarChegada(cena) {
  const historia = lerHistoria();
  if (!historia) return;
  historia.chegadas += 1;
  if (cena === CENA_DO_FINAL) historia.finalVisto = true;
  salvarAgora();
}

// ---------- Bilhetes ----------
// quando: 'chegada' (cena), 'derrota' (chefe; null: na onda), 'sempre' (em ordem) ou 'casa' (depois do final)
const BILHETES = [
  { id: 'chegada5', quando: 'chegada', cena: CENA_DO_FINAL, texto: 'Bom dia! Agora os bilhetes vêm da porta ao lado. Deixei uma banana para você. Tá, meia banana.' },

  { id: 'derrotaTamarutaca', quando: 'derrota', chefe: 'TAMARUTACA', texto: 'Ouvi o soco daqui! Depois que ela corre, fica vendo estrelinhas e nem se defende. Capricha!' },
  { id: 'derrotaMoreia', quando: 'derrota', chefe: 'MOREIA', texto: 'A Moreia parece brava, mas é só fome. Olhe a fumacinha dos buracos. E não seja o almoço.' },
  { id: 'derrotaOnda', quando: 'derrota', chefe: null, texto: 'Caiu no mar de novo? Aposto que foi de propósito, para nadar um pouco. Finja que foi.' },

  { id: 'sempre1', quando: 'sempre', texto: 'Oi! Se você está lendo isto, a garrafa funciona. Se não está, eu falo sozinha há dias.' },
  { id: 'sempre2', quando: 'sempre', texto: 'Hoje contei as ondas até perder a conta. Foram sete. Eu me distraio fácil.' },
  { id: 'sempre3', quando: 'sempre', texto: 'Fiz um colar de conchas para você. Uma delas saiu andando. Era um caranguejo.' },
  { id: 'sempre4', quando: 'sempre', texto: 'Sonhei que a gente morava numa bananeira. Acordei com uma folha na boca.' },
  { id: 'sempre5', quando: 'sempre', texto: 'O pôr do sol daqui é cor-de-rosa. Fica mais bonito com alguém do lado. Só avisando.' },
  { id: 'sempre6', quando: 'sempre', texto: 'Você ainda bate no peito quando está sozinho? Às vezes acho que escuto daqui.' },
  { id: 'sempre7', quando: 'sempre', texto: 'Perdi meu laço. Procurei a ilha inteira. Estava na minha cabeça.' },
  { id: 'sempre8', quando: 'sempre', texto: 'Um peixe passou se debatendo e fez cara feia. Fiz uma cara mais feia ainda. Ganhei.' },
  { id: 'sempre9', quando: 'sempre', texto: 'Treinei meu tapa num coqueiro. Caiu um coco na minha cabeça. Empate.' },
  { id: 'sempre10', quando: 'sempre', texto: 'Não precisa correr. Eu espero. Mas, se quiser correr, eu não reclamo.' },
  { id: 'sempre11', quando: 'sempre', texto: 'Dei nome às nuvens. A maior se chama Beterraba. Diga oi para ela por mim.' },
  { id: 'sempre12', quando: 'sempre', texto: 'Quando a gente se encontrar, quero ouvir tudo. Até a parte em que você caiu no mar.' },
  { id: 'sempre13', quando: 'sempre', texto: 'Guardei a última banana para você. Depois comi. Mas guardei por um bom tempo!' },
  { id: 'sempre14', quando: 'sempre', texto: 'Uma água-viva veio me dar um abraço. Não recomendo.' },
  { id: 'sempre15', quando: 'sempre', texto: 'Se tiver medo, pense numa coisa boa. Eu penso em você montado num caranguejo.' },
  { id: 'sempre16', quando: 'sempre', texto: 'Este bilhete não tem nada importante. Só queria escrever para você.' },

  { id: 'casa1', quando: 'casa', texto: 'Fui arrumar a cabana. Achei três cascas de banana embaixo da cama. TRÊS.' },
  { id: 'casa2', quando: 'casa', texto: 'A ostra me contou a história da ilha. Cochilei no ano quarenta. Ela também.' },
  { id: 'casa3', quando: 'casa', texto: 'Vou montar o piquenique na última ilha. Quem chegar por último lava a toalha!' },
  { id: 'casa4', quando: 'casa', texto: 'O eco da cabana aprendeu a imitar o seu ronco. Está idêntico. Socorro.' },
  { id: 'casa5', quando: 'casa', texto: 'Já reparou como o mar ficou quieto? Ou é a Moreia com vergonha, ou é hora da soneca.' },
  { id: 'casa6', quando: 'casa', texto: 'Obrigada por ter vindo. Por todas as vezes.' },
];
const acharBilhete = (id) => BILHETES.find((bilhete) => bilhete.id === id);
export const lerTextoDoBilhete = (id) => acharBilhete(id)?.texto ?? '';

// (o save pode ter bilhetes que não existem mais: os das ilhas que saíram na versão 1.3.0)
export const listarBilhetesNovos = () => lerHistoria()?.novos.filter(acharBilhete) ?? [];
export const listarBilhetesLidos = () => lerHistoria()?.lidos.filter(acharBilhete) ?? [];
export const contarBilhetesNovos = () => listarBilhetesNovos().length;

// Fim de uma partida. acontecimento: { quando: 'chegada', cena } ou { quando: 'derrota', chefe }.
// Primeiro o que fala do que acabou de acontecer; senão, o próximo da fila; acabaram todos: repete um
export function receberBilhete(acontecimento) {
  const historia = lerHistoria();
  if (!historia) return;
  const jaTem = (bilhete) => historia.novos.includes(bilhete.id) || historia.lidos.includes(bilhete.id);
  const combina = (bilhete) => bilhete.quando === acontecimento.quando
    && bilhete.cena === acontecimento.cena && bilhete.chefe === acontecimento.chefe;
  const daFila = historia.finalVisto ? 'casa' : 'sempre';
  const podeRepetir = BILHETES.filter((bilhete) => bilhete.quando === daFila && !historia.novos.includes(bilhete.id));
  const escolhido = BILHETES.find((bilhete) => combina(bilhete) && !jaTem(bilhete))
    || BILHETES.find((bilhete) => bilhete.quando === daFila && !jaTem(bilhete))
    || podeRepetir[Math.floor(Math.random() * podeRepetir.length)];
  if (!escolhido) return;
  historia.novos.push(escolhido.id);
  salvarAgora();
}
export function marcarBilheteLido(id) {
  const historia = lerHistoria();
  if (!historia || !historia.novos.includes(id)) return;
  historia.novos = historia.novos.filter((novo) => novo !== id);
  if (!historia.lidos.includes(id)) historia.lidos.push(id);
  salvarAgora();
}
// Quem entrega: a garrafa da praia, e ela mesma depois do final
export const lerEntregador = () => (viuOFinal() ? 'macaquinha' : 'garrafa');
