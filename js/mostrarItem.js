// Mostrar o item (decisão do dono): ao ganhar um item (coleta, carne dos mobs, partes do chefe)
// ou uma arma (escolhida no Baú ou forjada no Ferreiro), o personagem vira para a câmera,
// levanta o braço direito com o item em cima da mão, a câmera chega perto dele e depois volta.
// Nada cai mais no chão: o item vai direto para a coleta.
//
// As armas que o personagem carrega somem durante a mostra (decisão do dono). Se o item for uma
// arma, ela vai para a mão direita, segurada como sempre, e é mostrada para a câmera.
//
// Uso: const mostra = criarMostraDeItem(); mostra.comecar(jogador, cena, modelo, texto)
// (ou mostra.comecarComArma(jogador, cena, tipoDaArma, opcoes, texto));
// a cada quadro, mostra.atualizar(segundos, jogador) (depois da animação normal do corpo) e,
// depois de posicionar a câmera, mostra.aproximarCamera(camera, jogador).
import * as THREE from 'three';
import { aplicarPoseMostrandoItem } from './animacaoDoPersonagem.js';
import { criarModeloDaArma } from './armas.js';
import { criarModeloDoItem } from './modelosDosItens.js';

export const DURACAO_DE_MOSTRAR_ITEM = 1.6; // segundos
const TEMPO_PARA_APROXIMAR = 0.35;
const TEMPO_PARA_AFASTAR = 0.4;
const DISTANCIA_DA_CAMERA_PERTO = 2.6; // metros na frente do personagem
const ALTURA_DA_CAMERA_PERTO = 1.7;
const DISTANCIA_DA_CAMERA_PARA_ARMA = 3.6; // arma é comprida: a câmera fica um pouco mais longe
const ALTURA_PARA_OLHAR = 1.35;
const ALTURA_DO_ITEM_SOBRE_A_MAO = 0.28;
const TAMANHO_DO_ITEM = 1.6; // os itens têm ~30 cm: aumenta para aparecer bem
const VELOCIDADE_DE_GIRO_DO_ITEM = 2.5; // radianos por segundo

// Texto embaixo do personagem ("+2 Carne crua")
const textoDoItem = document.createElement('div');
textoDoItem.id = 'textoDoItemMostrado';
textoDoItem.hidden = true;
document.body.append(textoDoItem);

// Vetores reaproveitados (sem criar objetos no loop)
const posicaoDaMao = new THREE.Vector3();
const posicaoPerto = new THREE.Vector3();
const alvoPerto = new THREE.Vector3();
const alvoNormal = new THREE.Vector3();
const direcaoDaCamera = new THREE.Vector3();
const PONTA_DA_ARMA = new THREE.Vector3(0, -1, 0); // a ponta (lâmina, cano) de toda arma, na montagem
const direcaoDaPonta = new THREE.Vector3();
const direcaoDesejada = new THREE.Vector3();
const giroDoPulso = new THREE.Quaternion();
const giroDoPai = new THREE.Quaternion();
const SEM_GIRO = new THREE.Quaternion();
const giroNoBraco = new THREE.Quaternion();

// Esconde as armas das mãos; devolve a lista para mostrar de novo no fim
function esconderArmasDasMaos(juntas) {
  const escondidas = [];
  for (const encaixe of [juntas.encaixeDaMaoDireita, juntas.encaixeDaMaoEsquerda]) {
    for (const filho of encaixe.children) {
      if (filho.userData.ehArma && filho.visible) {
        filho.visible = false;
        escondidas.push(filho);
      }
    }
  }
  return escondidas;
}

// Modelo de um item do inventário para mostrar (com a curvatura do mundo, como o cenário)
export function criarModeloDoItemParaMostrar(tipo, opcoes) {
  return criarModeloDoItem(tipo, opcoes);
}

export function criarMostraDeItem() {
  const fila = []; // { modelo, tipoDaArma, opcoesDaArma, texto, cena } esperando a vez
  let atual = null; // o da fila que está sendo mostrado, com tempo, juntas e o que foi trocado

  function comecarProximo(jogador) {
    atual = fila.shift() || null;
    if (!atual) {
      textoDoItem.hidden = true;
      return;
    }
    atual.tempo = 0;
    atual.juntas = jogador.juntas;
    atual.armasEscondidas = esconderArmasDasMaos(jogador.juntas);
    if (atual.tipoDaArma) {
      // A arma mostrada vai para a mão direita, como quando está equipada. A arma de 2 mãos
      // não puxa a mão esquerda para o cabo (o braço esquerdo fica livre na pose).
      atual.armaNaMao = criarModeloDaArma(atual.tipoDaArma, atual.opcoesDaArma, 'direita');
      jogador.juntas.encaixeDaMaoDireita.add(atual.armaNaMao);
      atual.armaDeDuasMaosAntes = jogador.juntas.armaDeDuasMaos;
      jogador.juntas.armaDeDuasMaos = null;
      atual.giroDoPulsoAntes = jogador.juntas.encaixeDaMaoDireita.quaternion.clone();
    } else {
      atual.modelo.scale.setScalar(0);
      atual.cena.add(atual.modelo);
    }
    textoDoItem.textContent = atual.texto;
    textoDoItem.hidden = false;
    textoDoItem.classList.remove('aparecendo');
    void textoDoItem.offsetWidth; // reinicia a animação do CSS
    textoDoItem.classList.add('aparecendo');
    jogador.anguloDoCorpoAntesDeMostrar = jogador.anguloDoCorpo;
  }

  // Quanto a câmera está perto (0 a 1): chega devagar, fica e volta
  function medirProximidade() {
    if (!atual) return 0;
    const chegando = THREE.MathUtils.smoothstep(atual.tempo, 0, TEMPO_PARA_APROXIMAR);
    const voltando = 1 - THREE.MathUtils.smoothstep(atual.tempo, DURACAO_DE_MOSTRAR_ITEM - TEMPO_PARA_AFASTAR, DURACAO_DE_MOSTRAR_ITEM);
    return chegando * voltando;
  }

  // Gira o pulso (a arma continua presa na mão como sempre) até a ponta apontar para cima,
  // um pouco para a câmera. Vale para qualquer arma: todas têm a ponta no mesmo eixo.
  function virarPontaDaArmaParaCima(jogador, peso, anguloParaACamera) {
    const pulso = jogador.juntas.encaixeDaMaoDireita;
    pulso.quaternion.copy(atual.giroDoPulsoAntes);
    jogador.modelo.updateMatrixWorld(true);
    direcaoDaPonta.copy(PONTA_DA_ARMA).transformDirection(atual.armaNaMao.userData.pecas.matrixWorld);
    direcaoDesejada.set(Math.sin(anguloParaACamera) * 0.35, 1, Math.cos(anguloParaACamera) * 0.35).normalize();
    // Giro no mundo que leva a ponta à direção desejada, passado para o espaço do braço
    giroDoPulso.setFromUnitVectors(direcaoDaPonta, direcaoDesejada);
    giroDoPulso.slerp(SEM_GIRO, 1 - peso);
    pulso.parent.getWorldQuaternion(giroDoPai);
    giroNoBraco.copy(giroDoPai).invert().multiply(giroDoPulso).multiply(giroDoPai);
    pulso.quaternion.premultiply(giroNoBraco);
  }

  // Desfaz o que a mostra trocou (armas escondidas, arma na mão, item na cena)
  function terminarAtual(jogador) {
    if (atual.modelo) atual.cena.remove(atual.modelo);
    for (const arma of atual.armasEscondidas) arma.visible = true;
    if (atual.armaNaMao) {
      atual.armaNaMao.removeFromParent();
      atual.juntas.encaixeDaMaoDireita.quaternion.copy(atual.giroDoPulsoAntes);
      if (atual.juntas === jogador?.juntas) atual.juntas.armaDeDuasMaos = atual.armaDeDuasMaosAntes;
    }
  }

  return {
    estaMostrando: () => atual !== null,

    // Põe um item na fila (mostra na hora se não houver outro)
    comecar(jogador, cena, modelo, texto) {
      fila.push({ modelo, tipoDaArma: null, texto, cena });
      if (!atual) comecarProximo(jogador);
    },

    // Mostra uma arma na mão direita (Baú e Ferreiro)
    comecarComArma(jogador, cena, tipoDaArma, opcoesDaArma, texto) {
      fila.push({ modelo: null, tipoDaArma, opcoesDaArma, texto, cena });
      if (!atual) comecarProximo(jogador);
    },

    // Pose do corpo e posição do item. Chamar depois da animação normal do corpo.
    // anguloParaACamera: para onde o personagem vira (de frente para a câmera)
    atualizar(segundos, jogador, anguloParaACamera) {
      if (!atual) return;
      atual.tempo += segundos;
      const proximidade = medirProximidade();
      // Vira para a câmera (e volta para onde estava no fim)
      const virada = Math.min(1, atual.tempo / 0.2) * (1 - THREE.MathUtils.smoothstep(atual.tempo, DURACAO_DE_MOSTRAR_ITEM - 0.3, DURACAO_DE_MOSTRAR_ITEM));
      const diferenca = Math.atan2(Math.sin(anguloParaACamera - jogador.anguloDoCorpoAntesDeMostrar), Math.cos(anguloParaACamera - jogador.anguloDoCorpoAntesDeMostrar));
      jogador.anguloDoCorpo = jogador.anguloDoCorpoAntesDeMostrar + diferenca * virada;
      jogador.modelo.rotation.y = jogador.anguloDoCorpo;
      aplicarPoseMostrandoItem(jogador.juntas, proximidade, Boolean(atual.tipoDaArma));
      if (atual.armaNaMao) virarPontaDaArmaParaCima(jogador, proximidade, anguloParaACamera);
      if (atual.modelo) {
        // O item flutua em cima da mão direita, crescendo e girando
        jogador.modelo.updateMatrixWorld(true);
        jogador.juntas.encaixeDaMaoDireita.getWorldPosition(posicaoDaMao);
        atual.modelo.position.copy(posicaoDaMao);
        atual.modelo.position.y += ALTURA_DO_ITEM_SOBRE_A_MAO;
        atual.modelo.scale.setScalar(TAMANHO_DO_ITEM * Math.min(1, atual.tempo / 0.25) * (0.3 + 0.7 * proximidade));
        atual.modelo.rotation.y = atual.tempo * VELOCIDADE_DE_GIRO_DO_ITEM;
      }
      if (atual.tempo >= DURACAO_DE_MOSTRAR_ITEM) {
        terminarAtual(jogador);
        jogador.anguloDoCorpo = jogador.anguloDoCorpoAntesDeMostrar;
        jogador.modelo.rotation.y = jogador.anguloDoCorpo;
        comecarProximo(jogador);
      }
    },

    // Leva a câmera para perto do personagem (por cima do enquadramento normal, que continua
    // valendo por baixo: quando a mostra acaba, a câmera já está no lugar de sempre)
    aproximarCamera(camera, jogador) {
      const proximidade = medirProximidade();
      if (proximidade <= 0) return;
      const posicao = jogador.modelo.position;
      // Na frente do personagem, na direção da câmera de sempre
      const anguloDaCamera = Math.atan2(camera.position.x - posicao.x, camera.position.z - posicao.z);
      const distancia = atual.tipoDaArma ? DISTANCIA_DA_CAMERA_PARA_ARMA : DISTANCIA_DA_CAMERA_PERTO;
      posicaoPerto.set(
        posicao.x + Math.sin(anguloDaCamera) * distancia,
        posicao.y + ALTURA_DA_CAMERA_PERTO,
        posicao.z + Math.cos(anguloDaCamera) * distancia
      );
      alvoPerto.set(posicao.x, posicao.y + ALTURA_PARA_OLHAR, posicao.z);
      camera.getWorldDirection(direcaoDaCamera);
      alvoNormal.copy(camera.position).addScaledVector(direcaoDaCamera, camera.position.distanceTo(alvoPerto));
      camera.position.lerp(posicaoPerto, proximidade);
      camera.lookAt(alvoNormal.lerp(alvoPerto, proximidade));
      // No menu de um NPC a imagem fica deslocada para o lado (camera.js): perto, o
      // deslocamento some, para o personagem ficar no meio da tela
      if (camera.view && camera.view.enabled && camera.view.offsetX !== 0) {
        camera.view.offsetX *= 1 - proximidade;
        camera.updateProjectionMatrix();
      }
    },

    // Para tudo (ao sair da tela)
    parar(jogador) {
      if (atual) {
        terminarAtual(jogador);
        if (jogador) jogador.anguloDoCorpo = jogador.anguloDoCorpoAntesDeMostrar;
      }
      fila.length = 0;
      atual = null;
      textoDoItem.hidden = true;
    },
  };
}
