// Mostrar o item (decisão do dono): ao ganhar um item (coleta, carne dos mobs, partes do chefe)
// ou uma arma (escolhida no Baú ou forjada no Ferreiro), o personagem vira para a câmera,
// levanta o braço direito com o item em cima da mão, a câmera chega perto dele e depois volta.
// Nada cai mais no chão: o item vai direto para a coleta.
//
// Uso: const mostra = criarMostraDeItem(); mostra.comecar(jogador, cena, modelo, texto);
// a cada quadro, mostra.atualizar(segundos, jogador) (depois da animação normal do corpo) e,
// depois de posicionar a câmera, mostra.aproximarCamera(camera, jogador).
import * as THREE from 'three';
import { aplicarPoseMostrandoItem } from './animacaoDoPersonagem.js';
import { criarModeloDaArma, TIPOS_DE_ARMA } from './armas.js';
import { criarModeloDoItem } from './modelosDosItens.js';

export const DURACAO_DE_MOSTRAR_ITEM = 1.6; // segundos
const TEMPO_PARA_APROXIMAR = 0.35;
const TEMPO_PARA_AFASTAR = 0.4;
const DISTANCIA_DA_CAMERA_PERTO = 2.6; // metros na frente do personagem
const ALTURA_DA_CAMERA_PERTO = 1.7;
const ALTURA_PARA_OLHAR = 1.35;
const ALTURA_DO_ITEM_SOBRE_A_MAO = 0.28;
const TAMANHO_DO_ITEM = 1.6; // os itens têm ~30 cm: aumenta para aparecer bem
const TAMANHO_DA_ARMA = 1;
const VELOCIDADE_DE_GIRO_DO_ITEM = 2.5; // radianos por segundo

// Texto embaixo do personagem ("+2 Sucata")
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

// Arma deitada na diagonal (como nas miniaturas), centralizada
export function criarModeloDaArmaParaMostrar(tipo, opcoes) {
  const modelo = new THREE.Group();
  const deitada = new THREE.Group();
  deitada.rotation.z = 0.9;
  const arma = criarModeloDaArma(tipo, opcoes);
  if (TIPOS_DE_ARMA[tipo].giro === 0) arma.rotation.y = -Math.PI / 2; // pistola e canhão de perfil
  else arma.position.y = 0.27; // facões: o meio da lâmina no centro
  deitada.add(arma);
  modelo.add(deitada);
  modelo.userData.ehArma = true;
  return modelo;
}

// Modelo de um item do inventário para mostrar (com a curvatura do mundo, como o cenário)
export function criarModeloDoItemParaMostrar(tipo, opcoes) {
  return criarModeloDoItem(tipo, opcoes);
}

export function criarMostraDeItem() {
  const fila = []; // { modelo, texto } esperando a vez
  let atual = null; // { modelo, texto, tempo, cena }

  function comecarProximo(jogador) {
    atual = fila.shift() || null;
    if (!atual) {
      textoDoItem.hidden = true;
      return;
    }
    atual.tempo = 0;
    atual.modelo.scale.setScalar(0);
    atual.cena.add(atual.modelo);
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

  return {
    estaMostrando: () => atual !== null,

    // Põe um item na fila (mostra na hora se não houver outro)
    comecar(jogador, cena, modelo, texto) {
      fila.push({ modelo, texto, cena });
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
      aplicarPoseMostrandoItem(jogador.juntas, proximidade);
      // O item flutua em cima da mão direita, crescendo e girando
      jogador.modelo.updateMatrixWorld(true);
      jogador.juntas.encaixeDaMaoDireita.getWorldPosition(posicaoDaMao);
      atual.modelo.position.copy(posicaoDaMao);
      atual.modelo.position.y += ALTURA_DO_ITEM_SOBRE_A_MAO;
      const tamanho = atual.modelo.userData.ehArma ? TAMANHO_DA_ARMA : TAMANHO_DO_ITEM;
      atual.modelo.scale.setScalar(tamanho * Math.min(1, atual.tempo / 0.25) * (0.3 + 0.7 * proximidade));
      atual.modelo.rotation.y = atual.tempo * VELOCIDADE_DE_GIRO_DO_ITEM;
      if (atual.tempo >= DURACAO_DE_MOSTRAR_ITEM) {
        atual.cena.remove(atual.modelo);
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
      posicaoPerto.set(
        posicao.x + Math.sin(anguloDaCamera) * DISTANCIA_DA_CAMERA_PERTO,
        posicao.y + ALTURA_DA_CAMERA_PERTO,
        posicao.z + Math.cos(anguloDaCamera) * DISTANCIA_DA_CAMERA_PERTO
      );
      alvoPerto.set(posicao.x, posicao.y + ALTURA_PARA_OLHAR, posicao.z);
      camera.getWorldDirection(direcaoDaCamera);
      alvoNormal.copy(camera.position).addScaledVector(direcaoDaCamera, camera.position.distanceTo(alvoPerto));
      camera.position.lerp(posicaoPerto, proximidade);
      camera.lookAt(alvoNormal.lerp(alvoPerto, proximidade));
    },

    // Para tudo (ao sair da tela)
    parar(jogador) {
      if (atual) {
        atual.cena.remove(atual.modelo);
        if (jogador) jogador.anguloDoCorpo = jogador.anguloDoCorpoAntesDeMostrar;
      }
      for (const item of fila) item.cena.remove(item.modelo);
      fila.length = 0;
      atual = null;
      textoDoItem.hidden = true;
    },
  };
}
