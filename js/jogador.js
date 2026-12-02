// O personagem do jogador: corpo provisório de formas simples, movimento e colisão.
import * as THREE from 'three';
import { criarMaterialCurvado } from './curvatura.js';

const VELOCIDADE_DO_JOGADOR = 4.5; // metros por segundo com o joystick no máximo
const VELOCIDADE_DE_VIRAR = 12; // quão rápido o corpo gira para a direção do movimento
const RAIO_DO_JOGADOR = 0.4;
const ALTURA_DO_BALANCO = 0.08; // pulinho do corpo ao andar
const RITMO_DO_BALANCO = 14;

export function criarJogador() {
  const modelo = new THREE.Group();

  // Corpo e cabeça
  const corpo = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.5, 2, 6),
    criarMaterialCurvado({ color: 0xe8a0b8 })
  );
  corpo.position.y = 0.6;

  const cabeca = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.38, 0),
    criarMaterialCurvado({ color: 0xf2c6a0 })
  );
  cabeca.position.y = 1.3;

  // "Nariz" para mostrar para onde o personagem está virado
  const nariz = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 0.25),
    criarMaterialCurvado({ color: 0xff3d8a, emissive: 0x4a0020 })
  );
  nariz.position.set(0, 1.3, 0.38);

  const partesDoCorpo = new THREE.Group();
  partesDoCorpo.add(corpo, cabeca, nariz);
  modelo.add(partesDoCorpo);

  // Sombra redonda simples no chão (bem mais leve que sombra de verdade)
  const sombra = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 8),
    criarMaterialCurvado({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false })
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.02;
  modelo.add(sombra);

  return {
    modelo,
    partesDoCorpo,
    anguloDoCorpo: 0,
    tempoAndando: 0,
  };
}

// Move o jogador conforme o joystick. A câmera não gira, então
// "para cima na tela" é sempre "para frente no mundo" (z negativo).
export function moverJogador(jogador, joystick, segundosDesdeUltimoQuadro, limiteDoMapa, obstaculos) {
  const posicao = jogador.modelo.position;
  const intensidade = Math.min(Math.hypot(joystick.direcaoX, joystick.direcaoY), 1);
  const estaAndando = intensidade > 0;

  if (estaAndando) {
    const passo = VELOCIDADE_DO_JOGADOR * segundosDesdeUltimoQuadro;
    posicao.x += joystick.direcaoX * passo;
    posicao.z += joystick.direcaoY * passo;

    virarCorpoPara(jogador, Math.atan2(joystick.direcaoX, joystick.direcaoY), segundosDesdeUltimoQuadro);
    jogador.tempoAndando += segundosDesdeUltimoQuadro * intensidade;
  } else {
    jogador.tempoAndando = 0;
  }

  empurrarParaForaDosObstaculos(posicao, obstaculos);
  posicao.x = THREE.MathUtils.clamp(posicao.x, -limiteDoMapa, limiteDoMapa);
  posicao.z = THREE.MathUtils.clamp(posicao.z, -limiteDoMapa, limiteDoMapa);

  // Pulinho ao andar
  jogador.partesDoCorpo.position.y =
    Math.abs(Math.sin(jogador.tempoAndando * RITMO_DO_BALANCO)) * ALTURA_DO_BALANCO;
}

// Gira suavemente pelo caminho mais curto até o ângulo desejado
function virarCorpoPara(jogador, anguloDesejado, segundosDesdeUltimoQuadro) {
  let diferenca = anguloDesejado - jogador.anguloDoCorpo;
  diferenca = Math.atan2(Math.sin(diferenca), Math.cos(diferenca));
  const fracaoDoGiro = Math.min(VELOCIDADE_DE_VIRAR * segundosDesdeUltimoQuadro, 1);
  jogador.anguloDoCorpo += diferenca * fracaoDoGiro;
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
}

// Se o jogador entrou num obstáculo, empurra ele até a borda
function empurrarParaForaDosObstaculos(posicao, obstaculos) {
  for (const obstaculo of obstaculos) {
    const distanciaX = posicao.x - obstaculo.x;
    const distanciaZ = posicao.z - obstaculo.z;
    const distancia = Math.hypot(distanciaX, distanciaZ);
    const distanciaMinima = obstaculo.raio + RAIO_DO_JOGADOR;
    if (distancia < distanciaMinima && distancia > 0.0001) {
      const empurrao = (distanciaMinima - distancia) / distancia;
      posicao.x += distanciaX * empurrao;
      posicao.z += distanciaZ * empurrao;
    }
  }
}
