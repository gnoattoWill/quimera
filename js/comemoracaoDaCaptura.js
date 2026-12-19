// Comemoração da captura (versão 1.0.10, pedido do dono: "quando o personagem pega um bicho, faz
// uma animação dele pegando e apontando para a câmera, e dá zoom in e zoom out").
// Logo depois que o TAPA captura um bicho (tapa.js), o jogo CONGELA (decisão do dono) por
// DURACAO_DA_COMEMORACAO segundos: o macaquinho vira de frente para a câmera, levanta o bicho
// com a mão esquerda e aponta para a câmera com a direita, dando um pulinho; a câmera chega
// perto (zoom in) e depois volta para o lugar de jogo (zoom out). Os inimigos ficam parados.
// Trocar de bicho ao derrotar um inimigo com ele NÃO comemora (aconteceria a toda hora).
// Quem chama (telaDeMissao.js) para de atualizar o resto do jogo enquanto estaComemorando().
import * as THREE from 'three';

// ===== Valores para ajustar testando =====
const DURACAO_DA_COMEMORACAO = 1.4; // segundos
const FIM_DA_ENTRADA = 0.25; // segundos até a pose e o zoom chegarem
const COMECO_DA_SAIDA = 1.05; // segundos: a pose e o zoom começam a voltar
const ALTURA_DO_BICHO_ACIMA_DA_MAO = 0.12; // metros (os pés do bicho)
const ALTURA_DO_PULINHO = 0.12; // metros
const AUMENTO_DO_BICHO = 0.25; // o bicho "pula" de tamanho ao ser mostrado
// ========================================

// Reaproveitado (nada é criado a cada quadro)
const posicaoDaMao = new THREE.Vector3();

export function criarComemoracao() {
  return { tempo: -1 };
}

export function comecarComemoracao(comemoracao) {
  comemoracao.tempo = 0;
}

export function estaComemorando(comemoracao) {
  return comemoracao.tempo >= 0;
}

// Interrompe (fim da partida, desmaio)
export function pararComemoracao(comemoracao, jogador, mob) {
  if (comemoracao.tempo < 0) return;
  comemoracao.tempo = -1;
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
  if (mob) mob.modelo.scale.setScalar(mob.escala);
}

// Quanto a câmera está perto (0 = lugar de jogo, 1 = bem perto), com subida e descida suaves
export function medirAproximacao(comemoracao) {
  return medirPeso(comemoracao.tempo);
}

function suavizar(valor) {
  const limitado = THREE.MathUtils.clamp(valor, 0, 1);
  return limitado * limitado * (3 - 2 * limitado);
}

function medirPeso(tempo) {
  const entrada = suavizar(tempo / FIM_DA_ENTRADA);
  const saida = suavizar((tempo - COMECO_DA_SAIDA) / (DURACAO_DA_COMEMORACAO - COMECO_DA_SAIDA));
  return entrada * (1 - saida);
}

// A cada quadro da comemoração, DEPOIS da animação normal (parado): faz a pose, vira para a
// câmera e põe o bicho na mão esquerda, lá no alto. mob: o bicho capturado (ou null).
export function atualizarComemoracao(comemoracao, jogador, mob, segundos) {
  comemoracao.tempo += segundos;
  if (comemoracao.tempo >= DURACAO_DA_COMEMORACAO) {
    pararComemoracao(comemoracao, jogador, mob);
    return;
  }
  const peso = medirPeso(comemoracao.tempo);
  const partes = jogador.juntas;
  // Vira de frente para a câmera (ela fica atrás, em +z) e volta no fim
  const diferenca = Math.atan2(Math.sin(-jogador.anguloDoCorpo), Math.cos(-jogador.anguloDoCorpo));
  jogador.modelo.rotation.y = jogador.anguloDoCorpo + diferenca * peso;
  // Pulinho de alegria no meio
  const pulinho = Math.sin(THREE.MathUtils.clamp((comemoracao.tempo - FIM_DA_ENTRADA * 0.5) / 0.45, 0, 1) * Math.PI);
  partes.quadril.position.y += ALTURA_DO_PULINHO * pulinho * peso;
  // Mão esquerda lá em cima segurando o bicho; a direita aponta para a câmera (para a frente e
  // um pouco para cima); a cabeça inclina, olhando para a câmera
  misturar(partes.ombroEsquerdo.rotation, 'x', -2.9, peso);
  misturar(partes.ombroEsquerdo.rotation, 'z', 0.75, peso); // para o lado: o bicho não tampa o rosto
  misturar(partes.cotoveloEsquerdo.rotation, 'x', -0.35, peso);
  misturar(partes.ombroDireito.rotation, 'x', -1.85, peso);
  misturar(partes.ombroDireito.rotation, 'z', 0.15, peso);
  misturar(partes.cotoveloDireito.rotation, 'x', 0, peso);
  misturar(partes.cabeca.rotation, 'x', -0.25, peso);
  misturar(partes.cabeca.rotation, 'z', 0.18, peso);
  if (!mob) return;
  // O bicho vai para cima da mão esquerda, de frente para a câmera, e cresce um pouco
  jogador.modelo.updateMatrixWorld(true);
  partes.encaixeDaMaoEsquerda.getWorldPosition(posicaoDaMao);
  mob.posicionarPego(posicaoDaMao.x, posicaoDaMao.y + ALTURA_DO_BICHO_ACIMA_DA_MAO, posicaoDaMao.z, 0);
  mob.modelo.scale.setScalar(mob.escala * (1 + AUMENTO_DO_BICHO * pulinho));
}

function misturar(objeto, eixo, alvo, peso) {
  objeto[eixo] += (alvo - objeto[eixo]) * peso;
}
