// A macaquinha (versão 1.0.26, pedido do dono: "faça uma macaquinha numa ilha no final, quando ele
// chega eles se beijam"; GDD 9.0.24). Espera o macaquinho na ilha final, depois da Moreia.
// O mesmo corpo do macaquinho (personagem.js), com o pelo mais claro e avermelhado, a cara rosada
// e um laço rosa na cabeça. Fica parada respirando (a animação de parado do personagem); a cena do
// beijo (telaDeMissao.js) inclina o corpo e troca as expressões.
import * as THREE from 'three';
import { montarPersonagem } from './personagem.js';
import { criarEstadoDaAnimacao, animarPersonagem } from './animacaoDoPersonagem.js';
import { ALTURA_DA_SOMBRA, criarMaterialCurvado } from './curvatura.js';

const COR_DO_PELO_DA_MACAQUINHA = 0xc8704a;
const COR_DA_CARA_DA_MACAQUINHA = 0xffd0c0;
const ESCALA_DA_MACAQUINHA = 0.94; // um pouquinho menor que ele

// Devolve { modelo, juntas, atualizar(segundos) }. modelo: os pés em y = 0, olhando para +z.
export function criarMacaquinha(opcoes) {
  const modelo = new THREE.Group();
  modelo.rotation.order = 'YXZ'; // a inclinação do beijo (x) fica no eixo dos ombros
  const corpo = new THREE.Group();
  corpo.scale.setScalar(ESCALA_DA_MACAQUINHA);
  modelo.add(corpo);
  const juntas = montarPersonagem(corpo, {
    ...opcoes, corDoPelo: COR_DO_PELO_DA_MACAQUINHA, corDaCara: COR_DA_CARA_DA_MACAQUINHA, comLaco: true,
  });
  // Sombra redonda, como a do jogador
  const sombra = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 8),
    criarMaterialCurvado({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false })
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = ALTURA_DA_SOMBRA;
  modelo.add(sombra);
  const estadoDaAnimacao = criarEstadoDaAnimacao();
  // andando: 0 a 1 (voltando para o canto dela, em casa)
  const macaquinha = {
    modelo,
    juntas,
    sombra,
    andando: 0,
    atualizar(segundos) {
      animarPersonagem(juntas, estadoDaAnimacao, segundos, macaquinha.andando, 0);
    },
  };
  return macaquinha;
}
