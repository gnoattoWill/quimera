// A história (versão 1.0.43, etapa R9; ROGUELITE.md 8): os encontros com a macaquinha e os bilhetes dela. Desde a versão
// 1.1.34 (pedido do dono; GDD 9.1.34) ele a encontra depois do chefe de cada ilha do hub, e o Kraken a leva para a próxima;
// no navio, a última, é o final verdadeiro. Só textos e save; as
// cenas são cenasDeChegada.js, a garrafa e ela em casa são correio.js e o papel é telaDeBilhetes.js.
// No save: personagem.historia = { chegadas, cenas: [1 a 5, as já vistas], finalVisto, novos: [ids], lidos: [ids] }
import { obterSaveAtual, salvarAgora } from './save.js';

export const CENA_DO_FINAL = 5; // uma cena por ilha do hub (progressoDasIlhas.js); a do navio é o final
const CENA_DO_PIQUENIQUE = 6; // o navio, depois do final

function lerHistoria() {
  const save = obterSaveAtual();
  if (!save) return null;
  save.historia ??= { chegadas: 0, finalVisto: false, novos: [], lidos: [] };
  // Save de antes da versão 1.1.34: as cenas passavam em ordem, uma por chegada
  save.historia.cenas ??= Array.from({ length: Math.min(save.historia.chegadas, CENA_DO_FINAL) }, (_, i) => i + 1);
  return save.historia;
}
export const contarChegadas = () => lerHistoria()?.chegadas ?? 0;
export const viuOFinal = () => Boolean(lerHistoria()?.finalVisto);

// numero: o lugar da ilha na fila do hub, a partir do 1
export const jaViuACena = (numero) => viuOFinal() || Boolean(lerHistoria()?.cenas.includes(numero));
// A cena da ilha: null se não há encontro nela (já passou). No navio há sempre
export function lerCenaDaIlha(numero) {
  if (!jaViuACena(numero)) return numero;
  return numero === CENA_DO_FINAL ? CENA_DO_PIQUENIQUE : null;
}

export function registrarChegada(cena) {
  const historia = lerHistoria();
  if (!historia) return;
  historia.chegadas += 1;
  if (cena <= CENA_DO_FINAL && !historia.cenas.includes(cena)) historia.cenas.push(cena);
  if (cena === CENA_DO_FINAL) historia.finalVisto = true;
  salvarAgora();
}

// ---------- Bilhetes ----------
// quando: 'chegada' (numero), 'derrota' (chefe; null: na onda), 'sempre' (em ordem) ou 'casa' (depois do final)
const BILHETES = [
  { id: 'chegada1', quando: 'chegada', numero: 1, texto: 'Você veio! E aquele tentáculo mal-educado nem deixou a gente conversar. Ele me deixou numa ilha que solta fumaça. Vem logo, o chão queima!' },
  { id: 'chegada2', quando: 'chegada', numero: 2, texto: 'Aprendi a surfar! Não era bem o plano: o tentáculo me esperava no fim da onda. Agora estou no gelo. Traga um casaco!' },
  { id: 'chegada3', quando: 'chegada', numero: 3, texto: 'Ele levou a banana ANTES de me levar. Fiquei um pouco ofendida. Aqui está tudo escuro, mas os cogumelos brilham.' },
  { id: 'chegada4', quando: 'chegada', numero: 4, texto: 'Viu o meu tapa? VIU? Estou num navio quebrado, e o Kraken mora nele. Se mais alguém ajudasse, o Kraken não teria chance.' },
  { id: 'chegada5', quando: 'chegada', numero: 5, texto: 'Bom dia! Agora os bilhetes vêm da porta ao lado. Deixei uma banana para você. Tá, meia banana.' },

  { id: 'derrotaTamarutaca', quando: 'derrota', chefe: 'TAMARUTACA', texto: 'Ouvi o soco daqui! Depois que ela corre, fica vendo estrelinhas e nem se defende. Capricha!' },
  { id: 'derrotaMoreia', quando: 'derrota', chefe: 'MOREIA', texto: 'A Moreia parece brava, mas é só fome. Olhe a fumacinha dos buracos. E não seja o almoço.' },
  { id: 'derrotaFoca', quando: 'derrota', chefe: 'FOCA-LEOPARDO', texto: 'Leve um casaco da próxima vez! Você não tem casaco. Então leve um caranguejo.' },
  { id: 'derrotaTamboril', quando: 'derrota', chefe: 'TAMBORIL', texto: 'Eu também tenho medo do escuro. Dica: cogumelo que tem dente não é cogumelo.' },
  { id: 'derrotaCrocodilo', quando: 'derrota', chefe: 'CROCODILO-MARINHO', texto: 'Dois olhinhos na lama? Não é sapo! Eu já dei bom dia para um desses. Ande pelas raízes.' },
  { id: 'derrotaBaiacu', quando: 'derrota', chefe: 'BAIACU-ANCIÃO', texto: 'Quem abraça baiacu vira peneira! Quando ele prender o ar, dê dois passos para trás.' },
  { id: 'derrotaFornalha', quando: 'derrota', chefe: 'CARANGUEJO-CHAMINÉ', texto: 'O chão ficou cor-de-rosa e você achou bonito, não foi? Rosa quer dizer: saia daí!' },
  { id: 'derrotaMorsa', quando: 'derrota', chefe: 'MORSA-CEGA', texto: 'Ela tem dois olhos fechados e um na testa. Quando o da testa abrir, corra!' },
  { id: 'derrotaSombrinha', quando: 'derrota', chefe: 'LULA-SOMBRINHA', texto: 'Guarda-chuva que fecha sozinho dentro de casa dá azar. Longe dele, quando fechar!' },
  { id: 'derrotaMartelo', quando: 'derrota', chefe: 'MARTELO-ÂNCORA', texto: 'Um martelo com uma âncora! Quem inventou isso não gosta de ninguém. Olhe o tracejado no chão.' },
  { id: 'derrotaKraken', quando: 'derrota', chefe: 'KRAKEN', texto: 'Vi você de longe, lá no navio! Tão perto! Ele estava com cara de cansado. Volte logo.' },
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
  { id: 'casa5', quando: 'casa', texto: 'Já reparou como o mar ficou quieto? Ou é o Kraken com vergonha, ou é hora da soneca.' },
  { id: 'casa6', quando: 'casa', texto: 'Obrigada por ter vindo. Por todas as vezes.' },
];
const acharBilhete = (id) => BILHETES.find((bilhete) => bilhete.id === id);
export const lerTextoDoBilhete = (id) => acharBilhete(id)?.texto ?? '';

export const contarBilhetesNovos = () => lerHistoria()?.novos.length ?? 0;
export const listarBilhetesNovos = () => lerHistoria()?.novos.slice() ?? [];
export const listarBilhetesLidos = () => lerHistoria()?.lidos.slice() ?? [];

// Fim de uma partida. acontecimento: { quando: 'chegada', numero } ou { quando: 'derrota', chefe }.
// Primeiro o que fala do que acabou de acontecer; senão, o próximo da fila; acabaram todos: repete um
export function receberBilhete(acontecimento) {
  const historia = lerHistoria();
  if (!historia) return;
  const jaTem = (bilhete) => historia.novos.includes(bilhete.id) || historia.lidos.includes(bilhete.id);
  const combina = (bilhete) => bilhete.quando === acontecimento.quando
    && bilhete.numero === acontecimento.numero && bilhete.chefe === acontecimento.chefe;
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
