// O personagem do jogador: aparência, movimento e colisão.
import * as THREE from 'three';
import { criarMaterialCurvado } from './curvatura.js';
import { criarBordaDoJogadorEscondido } from './contorno.js';
import { montarPersonagem } from './personagem.js';
import { equiparArmasNoModelo } from './armas.js';
import { seguirOChao } from './terreno.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { criarEstadoDaEscalada } from './escalada.js';

const VELOCIDADE_DO_JOGADOR = 5.5; // metros por segundo com o joystick no máximo
const VELOCIDADE_DE_VIRAR = 12; // quão rápido o corpo gira para a direção do movimento
const RAIO_DO_JOGADOR = 0.4;
const ALTURA_DE_OUTRO_ANDAR = 1.5; // metros: obstáculo mais alto ou mais baixo que isso não empurra
const direcaoDoPasso = { frente: 1, lado: 0 };
// Quando algo fica entre a câmera e o jogador, aparece só a borda dele, na cor de cada parte
// (decisão do dono, no lugar da silhueta azul): ver contorno.js.

export function criarJogador() {
  const modelo = new THREE.Group();

  // O corpo é montado com a aparência do save (ver vestirJogador)
  const partesDoCorpo = new THREE.Group();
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
    sombra,
    juntas: null, // preenchidas por vestirJogador
    estadoDaAnimacao: criarEstadoDaAnimacao(),
    anguloDoCorpo: 0,
    velocidadeDeGiro: 0, // radianos por segundo, para inclinar o corpo nas curvas
    escalada: criarEstadoDaEscalada(), // escalada, pulo da parede e pose no ar (escalada.js)
  };
}

// Monta o corpo do jogador com a aparência escolhida na criação de personagem
// armasEquipadas (opcional): { direita, esquerda } do save; um facão em cada mão
export function vestirJogador(jogador, aparencia, armasEquipadas = null) {
  jogador.juntas = montarPersonagem(jogador.partesDoCorpo, aparencia, { usarCurvatura: true });
  equiparArmasNoModelo(jogador.juntas, armasEquipadas, { usarCurvatura: true });
  if (jogador.mostraBordaEscondido) criarBordaDoJogadorEscondido(jogador.partesDoCorpo);
}

// Move o jogador conforme o joystick. A câmera não gira, então
// "para cima na tela" é sempre "para frente no mundo" (z negativo).
// multiplicadorDeVelocidade: menor que 1 deixa o jogador mais lento (ex.: golpeando)
// alvoTravado (opcional, mira travada): o corpo fica sempre de frente para ele, como em
// Zelda e Dark Souls; o joystick só move (de lado, de costas ou em volta do alvo).
export function moverJogador(jogador, joystick, segundosDesdeUltimoQuadro, limiteDoMapa, obstaculos, multiplicadorDeVelocidade = 1, alvoTravado = null) {
  const posicao = jogador.modelo.position;
  const intensidade = Math.min(Math.hypot(joystick.direcaoX, joystick.direcaoY), 1);
  const estaAndando = intensidade > 0;

  if (estaAndando) {
    const passo = VELOCIDADE_DO_JOGADOR * multiplicadorDeVelocidade * segundosDesdeUltimoQuadro;
    posicao.x += joystick.direcaoX * passo;
    posicao.z += joystick.direcaoY * passo;
  }

  const estaTravado = alvoTravado && Math.hypot(alvoTravado.x - posicao.x, alvoTravado.z - posicao.z) > 0.01;
  if (estaTravado) {
    virarCorpoPara(jogador, Math.atan2(alvoTravado.x - posicao.x, alvoTravado.z - posicao.z), segundosDesdeUltimoQuadro);
  } else if (estaAndando) {
    virarCorpoPara(jogador, Math.atan2(joystick.direcaoX, joystick.direcaoY), segundosDesdeUltimoQuadro);
  } else {
    jogador.velocidadeDeGiro = 0;
  }

  // Para onde o corpo anda em relação a onde ele olha (só muda algo com a mira travada):
  // frente 1 = para a frente, -1 = de costas; lado ±1 = de lado
  direcaoDoPasso.frente = 1;
  direcaoDoPasso.lado = 0;
  if (estaTravado && estaAndando) {
    const comprimento = Math.hypot(joystick.direcaoX, joystick.direcaoY);
    const senoDoCorpo = Math.sin(jogador.anguloDoCorpo);
    const cossenoDoCorpo = Math.cos(jogador.anguloDoCorpo);
    direcaoDoPasso.frente = (joystick.direcaoX * senoDoCorpo + joystick.direcaoY * cossenoDoCorpo) / comprimento;
    direcaoDoPasso.lado = (joystick.direcaoX * cossenoDoCorpo - joystick.direcaoY * senoDoCorpo) / comprimento;
  }

  // Pulo da parede: o corpo continua indo para longe dela até pousar (escalada.js)
  const escalada = jogador.escalada;
  if (escalada.impulsoX !== 0 || escalada.impulsoZ !== 0) {
    posicao.x += escalada.impulsoX * segundosDesdeUltimoQuadro;
    posicao.z += escalada.impulsoZ * segundosDesdeUltimoQuadro;
  }

  manterDentroDoMapa(posicao, limiteDoMapa, obstaculos);

  animarPersonagem(
    // Mais devagar, a animação também anda (em vez de correr)
    jogador.juntas, jogador.estadoDaAnimacao, segundosDesdeUltimoQuadro, intensidade * multiplicadorDeVelocidade, jogador.velocidadeDeGiro,
    direcaoDoPasso
  );
}

// Gira suavemente pelo caminho mais curto até o ângulo desejado
function virarCorpoPara(jogador, anguloDesejado, segundosDesdeUltimoQuadro) {
  let diferenca = anguloDesejado - jogador.anguloDoCorpo;
  diferenca = Math.atan2(Math.sin(diferenca), Math.cos(diferenca));
  const fracaoDoGiro = Math.min(VELOCIDADE_DE_VIRAR * segundosDesdeUltimoQuadro, 1);
  const giroNesteQuadro = diferenca * fracaoDoGiro;
  jogador.anguloDoCorpo += giroNesteQuadro;
  jogador.velocidadeDeGiro = segundosDesdeUltimoQuadro > 0 ? giroNesteQuadro / segundosDesdeUltimoQuadro : 0;
  jogador.modelo.rotation.y = jogador.anguloDoCorpo;
}

// Mantém uma posição fora dos obstáculos e dentro dos limites do mapa
// (usado também pela esquiva, que move o jogador sem o joystick)
// Com chão de altura (terreno.js): segue o chão e não passa pelas paredes dos planaltos.
export function manterDentroDoMapa(posicao, limiteDoMapa, obstaculos) {
  empurrarParaForaDosObstaculos(posicao, obstaculos);
  posicao.x = THREE.MathUtils.clamp(posicao.x, -limiteDoMapa, limiteDoMapa);
  posicao.z = THREE.MathUtils.clamp(posicao.z, -limiteDoMapa, limiteDoMapa);
  seguirOChao(posicao);
}

// Se o jogador entrou num obstáculo, empurra ele até a borda
function empurrarParaForaDosObstaculos(posicao, obstaculos) {
  for (const obstaculo of obstaculos) {
    // Obstáculo em outro andar (y diferente): passa por cima ou por baixo
    if (obstaculo.y !== undefined && Math.abs(posicao.y - obstaculo.y) > ALTURA_DE_OUTRO_ANDAR) continue;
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
