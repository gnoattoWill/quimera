// Números do dano na tela (versão 1.0.29, pedido do dono: "mostre o dano na tela"). Cada golpe
// que acerta um mob, o chefe ou o jogador faz um número subir de onde acertou e sumir.
// São textos da página (div) num estoque fixo, reaproveitados (nada é criado a cada quadro);
// a cada quadro a posição no mundo vira um ponto na tela (descontando a curvatura do mundo).
import * as THREE from 'three';
import { medirQuedaDaCurvatura } from './curvatura.js';

// ===== Valores para ajustar testando =====
const QUANTIDADE_NO_ESTOQUE = 14;
const DURACAO_DO_NUMERO = 0.85; // segundos na tela
const SUBIDA_DO_NUMERO = 1.1; // metros que ele sobe até sumir
const ESPALHADO_DE_LADO = 0.35; // metros: números seguidos não ficam um em cima do outro
// Versão 1.0.30 (pedido do dono): os números na tela são 10 vezes o dano de verdade (o tapa
// continua tirando 1 de vida, mas mostra "10"; com a Pimenta, "15")
const ESCALA_DOS_NUMEROS = 10;
// ========================================

const pontoNaTela = new THREE.Vector3(); // reaproveitado

// "10", "15", "40"
function escreverValor(valor) {
  return String(Math.round(valor * ESCALA_DOS_NUMEROS));
}

export function criarNumerosDeDano() {
  const camada = document.getElementById('numerosDeDano');
  const numeros = [];
  for (let i = 0; i < QUANTIDADE_NO_ESTOQUE; i++) {
    const elemento = document.createElement('div');
    elemento.className = 'numeroDeDano';
    elemento.hidden = true;
    camada.appendChild(elemento);
    numeros.push({ elemento, x: 0, y: 0, z: 0, tempo: -1 });
  }
  let proximo = 0;

  // tipo: 'mob' (branco), 'forte' (amarelo e maior: abertura ou bicho arremessado),
  // 'chefe' (o número normal no chefe) ou 'jogador' (vermelho, "-1")
  function mostrar(x, y, z, valor, tipo = 'mob') {
    const numero = numeros[proximo];
    proximo = (proximo + 1) % numeros.length;
    numero.x = x + (Math.random() - 0.5) * 2 * ESPALHADO_DE_LADO;
    numero.y = y;
    numero.z = z + (Math.random() - 0.5) * 2 * ESPALHADO_DE_LADO;
    numero.tempo = 0;
    numero.elemento.textContent = (tipo === 'jogador' ? '-' : '') + escreverValor(valor);
    numero.elemento.className = 'numeroDeDano ' + tipo;
    numero.elemento.hidden = false;
  }

  function atualizar(segundos, camera) {
    for (const numero of numeros) {
      if (numero.tempo < 0) continue;
      numero.tempo += segundos;
      const fracao = numero.tempo / DURACAO_DO_NUMERO;
      if (fracao >= 1) {
        numero.tempo = -1;
        numero.elemento.hidden = true;
        continue;
      }
      // Sobe rápido no começo e desacelera
      const subida = SUBIDA_DO_NUMERO * (1 - (1 - fracao) * (1 - fracao));
      pontoNaTela.set(numero.x, numero.y + subida - medirQuedaDaCurvatura(numero.x, numero.z), numero.z).project(camera);
      if (pontoNaTela.z > 1) {
        numero.elemento.style.opacity = '0';
        continue;
      }
      const telaX = ((pontoNaTela.x + 1) / 2) * window.innerWidth;
      const telaY = ((1 - pontoNaTela.y) / 2) * window.innerHeight;
      // Cresce num pulo no começo e some esmaecendo no fim
      const tamanho = fracao < 0.15 ? 0.6 + (fracao / 0.15) * 0.6 : 1.2 - Math.min(0.2, (fracao - 0.15) * 0.5);
      numero.elemento.style.transform = 'translate(-50%, -50%) translate(' + telaX + 'px, ' + telaY + 'px) scale(' + tamanho + ')';
      numero.elemento.style.opacity = String(fracao > 0.6 ? 1 - (fracao - 0.6) / 0.4 : 1);
    }
  }

  function esconderTudo() {
    for (const numero of numeros) {
      numero.tempo = -1;
      numero.elemento.hidden = true;
    }
  }

  return { mostrar, atualizar, esconderTudo };
}
