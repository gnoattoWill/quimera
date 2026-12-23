// Os modelos 3D do catálogo (versão 1.0.40): o retrato parado de cada cartão e o modelo girando na
// ficha. Usa o MESMO renderizador do jogo (outro gastaria memória do celular): desenha o modelo num
// canto da tela do jogo e copia para o canvas da página. Isso acontece antes de o jogo desenhar o
// quadro, que cobre tudo, então nunca aparece.
import * as THREE from 'three';
import { MONSTROS } from './telaDoVisualizador.js';
import { montarComMaisLados } from './geometriaFacetada.js';

// ===== Valores para ajustar testando =====
const ANGULO_DA_CAMERA = 32; // graus
const ALTURA_DA_CAMERA = 0.22; // em relação à distância: olha um pouco de cima
const GIRO_DO_RETRATO = 0.45; // radianos: três quartos
const VELOCIDADE_DO_GIRO = 0.8; // radianos por segundo
const ALTURA_PARA_OS_CHATOS = 1.1; // estrela-do-mar e arraia: vistas mais de cima
const CHATOS = ['estrelaDoMar', 'arraia'];
const CHAO_DO_RETRATO = -0.3; // metros: o corpo da Moreia que desce pelo buraco fica fora do quadro
const FOLGA = 1.03; // 1 = o modelo encosta na borda
const COR_DO_FUNDO = 0xf2dcae; // papel
const COR_DA_SILHUETA = 0x2b1a10;
// ========================================

export function criarRetratos(renderizador) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR_DO_FUNDO);
  cena.add(new THREE.HemisphereLight(0xffffff, 0xa88a60, 2));
  const sol = new THREE.DirectionalLight(0xfff4e0, 2.2);
  sol.position.set(2, 4, 3);
  cena.add(sol);
  const camera = new THREE.PerspectiveCamera(ANGULO_DA_CAMERA, 1, 0.1, 100);
  const silhueta = new THREE.MeshBasicMaterial({ color: COR_DA_SILHUETA, side: THREE.DoubleSide });
  const modelos = new Map(); // id → { grupo, partes, monstro, raio, meio }, feitos só quando precisa
  const tamanhoDaTela = new THREE.Vector2();
  const caixa = new THREE.Box3();
  const meio = new THREE.Vector3();
  const ponto = new THREE.Vector3();
  const pose = {}; // reaproveitada

  // Preenche "meio" e devolve a distância dele até o ponto mais longe (só do que aparece)
  function medirModelo(modelo) {
    modelo.updateMatrixWorld(true);
    const passarPelosPontos = (fazer) => modelo.traverseVisible((objeto) => {
      const posicoes = objeto.isMesh && objeto.geometry.attributes.position;
      if (!posicoes) return;
      for (let i = 0; i < posicoes.count; i++) {
        objeto.getVertexPosition(i, ponto).applyMatrix4(objeto.matrixWorld); // conta também as peças com esqueleto (chefes)
        if (ponto.y > CHAO_DO_RETRATO) fazer(ponto);
      }
    });
    caixa.makeEmpty();
    passarPelosPontos((lugar) => caixa.expandByPoint(lugar));
    caixa.getCenter(meio);
    let maior = 0;
    passarPelosPontos((lugar) => { maior = Math.max(maior, lugar.distanceTo(meio)); });
    return maior;
  }

  function obterModelo(id) {
    if (modelos.has(id)) return modelos.get(id);
    const monstro = MONSTROS[id];
    const { modelo, partes } = montarComMaisLados(() => monstro.criar({}));
    monstro.posar(partes, { fasePasso: 0, corrida: 0, faseDasAsas: 0, tempoVivo: 0 });
    const grupo = new THREE.Group(); // gira em volta do meio do modelo
    grupo.add(modelo);
    const raio = medirModelo(modelo);
    modelo.position.sub(meio);
    grupo.visible = false;
    cena.add(grupo);
    const feito = { grupo, partes, monstro, raio, altura: CHATOS.includes(id) ? ALTURA_PARA_OS_CHATOS : ALTURA_DA_CAMERA };
    modelos.set(id, feito);
    return feito;
  }

  // Desenha no canvas da página (quadrado)
  function desenhar(id, canvas, giro, tempo, ehSilhueta) {
    const { grupo, partes, monstro, raio, altura } = obterModelo(id);
    for (const chave in pose) delete pose[chave];
    Object.assign(pose, { fasePasso: 0, corrida: 0, faseDasAsas: tempo * 11, tempoVivo: tempo });
    monstro.posar(partes, pose);
    grupo.visible = true;
    grupo.rotation.y = giro;
    const distancia = (raio * FOLGA) / Math.sin(THREE.MathUtils.degToRad(ANGULO_DA_CAMERA / 2));
    camera.position.set(0, altura, 1).setLength(distancia);
    camera.lookAt(0, 0, 0);
    cena.overrideMaterial = ehSilhueta ? silhueta : null;

    const densidade = renderizador.getPixelRatio();
    renderizador.getSize(tamanhoDaTela);
    const lado = Math.min(canvas.width, tamanhoDaTela.x * densidade, tamanhoDaTela.y * densidade);
    renderizador.setViewport(0, 0, lado / densidade, lado / densidade);
    renderizador.setScissor(0, 0, lado / densidade, lado / densidade);
    renderizador.setScissorTest(true);
    renderizador.render(cena, camera);
    renderizador.setScissorTest(false);
    renderizador.setViewport(0, 0, tamanhoDaTela.x, tamanhoDaTela.y);
    grupo.visible = false;
    // O canto de baixo da esquerda do WebGL é o fim da imagem
    const tela = renderizador.domElement;
    canvas.getContext('2d').drawImage(tela, 0, tela.height - lado, lado, lado, 0, 0, canvas.width, canvas.height);
  }

  return {
    desenharRetrato: (id, canvas, ehSilhueta) => desenhar(id, canvas, GIRO_DO_RETRATO, 0, ehSilhueta),
    desenharGirando: (id, canvas, tempo) => desenhar(id, canvas, GIRO_DO_RETRATO + tempo * VELOCIDADE_DO_GIRO, tempo, false),
  };
}
