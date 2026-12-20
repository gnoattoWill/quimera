// Barrinha de vida em cima da cabeça dos mobs (versão 1.0.22, pedido do dono: "mude o sistema de
// vida para uma barra de vida em vez de estrelas"). Decisão do dono: barra no jogador (na tela,
// telaDeMissao.js) e nos mobs (aqui).
// - Fundo escuro e o vermelho por cima, que ENCOLHE DOS DOIS LADOS PARA O MEIO até sumir.
// - Sempre virada para a câmera (a conta é feita na hora de desenhar, como as nuvens).
// - Só aparece com o mob ferido; cheia (ou nocauteado, que mostra as estrelinhas) fica escondida.
// Uma geometria e 2 materiais para todas; cada mob ganha só o grupo dele (criado uma vez).
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo } from './curvatura.js';

// ===== Valores para ajustar testando =====
const LARGURA = 0.9; // metros
const ALTURA = 0.13;
const BORDA = 0.035; // metros de fundo escuro em volta do vermelho
const VELOCIDADE_DA_BARRA = 4; // quanto da barra anda por segundo (encolhe e cresce suave)
const COR_DO_FUNDO = 0x2a160c;
const COR_DA_VIDA = 0xe8402a;
// =========================================

let geometria = null;
let materialDoFundo = null;
let materialDaVida = null;

const quaternionDoPai = new THREE.Quaternion();

// alturaNoModelo e escalaDoModelo: como nas estrelinhas (o tamanho fica igual em todo mob)
export function criarBarrinhaDeVida(modelo, alturaNoModelo, escalaDoModelo = 1) {
  geometria ??= new THREE.PlaneGeometry(1, 1);
  const configuracao = { transparent: true, depthTest: false, depthWrite: false };
  materialDoFundo ??= aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ ...configuracao, color: COR_DO_FUNDO }));
  materialDaVida ??= aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ ...configuracao, color: COR_DA_VIDA }));
  const grupo = new THREE.Group();
  grupo.position.y = alturaNoModelo;
  grupo.scale.setScalar(1 / escalaDoModelo);
  grupo.visible = false;
  const fundo = new THREE.Mesh(geometria, materialDoFundo);
  fundo.scale.set(LARGURA + BORDA * 2, ALTURA + BORDA * 2, 1);
  fundo.renderOrder = 6;
  const vida = new THREE.Mesh(geometria, materialDaVida);
  vida.scale.set(LARGURA, ALTURA, 1);
  vida.renderOrder = 7;
  grupo.add(fundo, vida);
  modelo.add(grupo);
  // Na hora de desenhar (o fundo vem antes): vira o grupo para a câmera, descontando o giro do mob
  fundo.onBeforeRender = (renderizador, cena, camera) => {
    grupo.parent.getWorldQuaternion(quaternionDoPai).invert();
    grupo.quaternion.copy(quaternionDoPai).multiply(camera.quaternion);
    grupo.updateMatrixWorld(true);
  };
  let fracaoMostrada = 1;
  return {
    grupo,
    zerar() {
      fracaoMostrada = 1;
      grupo.visible = false;
    },
    // A cada quadro: fracao de 0 a 1 da vida; mostrar: false esconde
    atualizar(segundos, fracao, mostrar) {
      const passo = segundos * VELOCIDADE_DA_BARRA;
      fracaoMostrada = fracao < fracaoMostrada ? Math.max(fracao, fracaoMostrada - passo) : Math.min(fracao, fracaoMostrada + passo);
      grupo.visible = mostrar && fracaoMostrada < 0.999 && fracaoMostrada > 0.001;
      vida.scale.x = LARGURA * fracaoMostrada; // a geometria é centrada: encolhe para o meio
    },
  };
}
