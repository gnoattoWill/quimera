// Põe os enfeites soltos no lugar e deixa arrastar (versão 1.0.56, pedido do dono; GDD 9.0.56). Um para a
// ilha de casa e outro para o quarto. As contas da grade são gradeDosEnfeites.js; os botões e o dedo
// chegam de telaDeDecoracao.js.
// Enquanto se arruma, os quadradinhos claros são os livres; embaixo do enfeite escolhido fica verde
// (cabe) ou vermelho (não cabe: ao soltar, ele volta para onde estava).
import * as THREE from 'three';
import { aplicarCurvaturaDoMundo, medirQuedaDaCurvatura } from './curvatura.js';
import { foiComprado, salvarArrumado } from './decoracao.js';
import { SUPERFICIES, acharLugarLivre, acharSolto, cabeAqui, encaixar, lerArrumacao, lerIdDaCopia, listarCopias, marcarLivres, medirCentro } from './gradeDosEnfeites.js';

const ALTURA_DA_GRADE = 0.05; // metros acima da superfície
const TAMANHO_NA_PAREDE = 0.9;
// Onde ficam a parede de trás e o teto do quarto (quartoDeCasa.js)
const Z_DA_PAREDE = -3.92;
const ALTURA_DO_TETO = 3.45;
const VERDE = 0x5cff5c;
const VERMELHO = 0xff3b30;
const MENOR_ALVO = 48; // px: um enfeite pequeno também se pega fácil
const BEIRA_DA_TELA = 46; // px: arrastando até aqui, a vista anda junto
const VELOCIDADE_DA_VISTA = 6; // metros por segundo
const ERGUIDO = 0.18; // metros: enquanto está no dedo

const criarMaterialDaGrade = (cor, opacidade) => aplicarCurvaturaDoMundo(new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthWrite: false, side: THREE.DoubleSide }));

// lugaresDaLoja: LUGARES_DA_DECORACAO ou LUGARES_DO_QUARTO; criarModelo(id): { grupo, animar }
export function criarArrumadorDeEnfeites(lugaresDaLoja, criarModelo) {
  const grupo = new THREE.Group();
  grupo.name = 'enfeitesSoltos';
  const ids = lugaresDaLoja.filter(({ superficie }) => superficie).flatMap(({ opcoes }) => opcoes.map(({ id }) => id));
  const pecas = new Map(); // copia -> { ponto, grupo, animar, caixa }
  const raio = new THREE.Raycaster();
  const dedo = new THREE.Vector2();
  const canto = new THREE.Vector3();
  const naSuperficie = { x: 0, y: 0 };

  let arrumados = {}; // { copia: { coluna, linha, giro } }, com o que ainda está só à mostra
  let provisorio = null; // a cópia à mostra que ainda não foi comprada
  let escolhida = null; // a cópia escolhida
  let livres = null; // para a escolhida
  let arrasto = null; // { x, y (do dedo), puxaoX, puxaoY, lugar, cabe }
  let superficieAVista = null;
  let camera = null;
  let vistaX = 0;
  let [menorVista, maiorVista] = [0, 0];
  let tempo = 0;

  // Os quadradinhos: uma malha só, refeita quando muda o que está livre
  const materialDosLivres = criarMaterialDaGrade(0xffffff, 0.34);
  const quadradinhos = new THREE.Mesh(new THREE.BufferGeometry(), materialDosLivres);
  const destaque = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), criarMaterialDaGrade(VERDE, 0.62));
  for (const malha of [quadradinhos, destaque]) {
    malha.visible = false;
    malha.frustumCulled = false;
    malha.renderOrder = 2;
    grupo.add(malha);
  }

  // De (x, y) na superfície para o mundo
  function porNoMundo(superficie, x, y, saida, altura = 0) {
    if (superficie === 'parede') return saida.set(x, y, Z_DA_PAREDE + altura);
    return saida.set(x, (superficie === 'teto' ? ALTURA_DO_TETO : 0) + altura, y);
  }
  function mostrarPeca(copia) {
    const id = lerIdDaCopia(copia);
    const { superficie, centro: [centroX, centroZ] } = acharSolto(id);
    if (!pecas.has(copia)) {
      const modelo = criarModelo(id);
      const ponto = new THREE.Group();
      modelo.grupo.position.set(-centroX, 0, -centroZ); // o meio do modelo no meio do lugar
      if (superficie === 'parede') ponto.scale.setScalar(TAMANHO_NA_PAREDE);
      ponto.add(modelo.grupo);
      ponto.updateMatrixWorld(true);
      grupo.add(ponto);
      pecas.set(copia, { ponto, animar: modelo.animar, caixa: new THREE.Box3().setFromObject(ponto) });
    }
    const { ponto } = pecas.get(copia);
    const lugar = arrasto && copia === escolhida ? arrasto.lugar : arrumados[copia];
    const meio = medirCentro(id, lugar);
    // Tapete um pouco acima do chão, para não piscar com as tábuas
    porNoMundo(superficie, meio.x, meio.y, ponto.position, arrasto && copia === escolhida ? ERGUIDO : acharSolto(id).camada === 'tapete' ? 0.03 : 0);
    ponto.rotation.y = (lugar.giro * Math.PI) / 2;
    ponto.visible = true;
  }
  function mostrarTudo() {
    for (const [copia, { ponto }] of pecas) ponto.visible = copia in arrumados;
    for (const copia of Object.keys(arrumados)) if (ids.includes(lerIdDaCopia(copia))) mostrarPeca(copia);
  }

  function mostrarGrade() {
    const estaVisivel = Boolean(camera && superficieAVista);
    quadradinhos.visible = estaVisivel;
    destaque.visible = estaVisivel && escolhida !== null;
    if (!estaVisivel) return;
    const { superficie, camada } = escolhida ? acharSolto(lerIdDaCopia(escolhida)) : superficieAVista;
    const { celula, x, y, colunas } = SUPERFICIES[superficie];
    livres = marcarLivres(superficie, camada, arrumados, escolhida);
    const vertices = [];
    const folga = celula * 0.06;
    livres.forEach((estaLivre, i) => {
      if (!estaLivre) return;
      const [x0, y0] = [x + (i % colunas) * celula + folga, y + Math.floor(i / colunas) * celula + folga];
      const [x1, y1] = [x0 + celula - folga * 2, y0 + celula - folga * 2];
      for (const [px, py] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) vertices.push(...porNoMundo(superficie, px, py, canto, ALTURA_DA_GRADE).toArray());
    });
    quadradinhos.geometry.dispose();
    quadradinhos.geometry = new THREE.BufferGeometry();
    quadradinhos.geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    // Na parede e no teto o fundo é claro: quadradinhos mais fortes
    materialDosLivres.opacity = superficie === 'ilha' || superficie === 'quarto' ? 0.34 : 0.5;
    moverDestaque();
  }
  function moverDestaque() {
    if (!escolhida) return;
    const id = lerIdDaCopia(escolhida);
    const { superficie } = acharSolto(id);
    const meio = medirCentro(id, arrasto ? arrasto.lugar : arrumados[escolhida]);
    porNoMundo(superficie, meio.x, meio.y, destaque.position, ALTURA_DA_GRADE + 0.02);
    destaque.rotation.x = superficie === 'parede' ? 0 : -Math.PI / 2;
    destaque.scale.set(meio.largura, meio.fundo, 1);
    destaque.material.color.setHex(!arrasto || arrasto.cabe ? VERDE : VERMELHO);
  }
  function escolher(copia) {
    escolhida = copia;
    mostrarGrade();
  }
  function porEm(copia, lugar) {
    arrumados[copia] = lugar;
    if (copia !== provisorio) salvarArrumado(copia, lugar);
    mostrarPeca(copia);
    mostrarGrade();
  }
  function tirarProvisorio() {
    if (!provisorio) return;
    delete arrumados[provisorio];
    pecas.get(provisorio).ponto.visible = false;
    if (escolhida === provisorio) escolhida = null;
    provisorio = null;
  }

  // Onde o dedo (px) toca a superfície, em metros
  function lerPontoNaSuperficie(superficie, pixelX, pixelY) {
    dedo.set((pixelX / window.innerWidth) * 2 - 1, 1 - (pixelY / window.innerHeight) * 2);
    raio.setFromCamera(dedo, camera);
    const { origin, direction } = raio.ray;
    if (superficie === 'parede') {
      const distancia = (Z_DA_PAREDE - origin.z) / direction.z;
      naSuperficie.x = origin.x + direction.x * distancia;
      naSuperficie.y = origin.y + direction.y * distancia + medirQuedaDaCurvatura(naSuperficie.x, Z_DA_PAREDE);
      return naSuperficie;
    }
    // O chão é curvo: chega perto em poucas voltas
    let queda = 0;
    for (let i = 0; i < 5; i++) {
      const distancia = ((superficie === 'teto' ? ALTURA_DO_TETO : 0) - queda - origin.y) / Math.min(-0.05, direction.y);
      naSuperficie.x = origin.x + direction.x * distancia;
      naSuperficie.y = origin.z + direction.z * distancia;
      queda = medirQuedaDaCurvatura(naSuperficie.x, naSuperficie.y);
    }
    return naSuperficie;
  }
  // O enfeite embaixo do dedo (o retângulo dele na tela). O que já está escolhido ganha; depois, os
  // móveis antes dos tapetes e o mais perto do dedo
  function acharCopiaNaTela(pixelX, pixelY) {
    let achada = null;
    let menorNota = Infinity;
    for (const [copia, { ponto, caixa }] of pecas) {
      if (!ponto.visible) continue;
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        canto.set(i & 1 ? caixa.max.x : caixa.min.x, i & 2 ? caixa.max.y : caixa.min.y, i & 4 ? caixa.max.z : caixa.min.z);
        canto.applyAxisAngle(THREE.Object3D.DEFAULT_UP, ponto.rotation.y).add(ponto.position);
        canto.y -= medirQuedaDaCurvatura(canto.x, canto.z);
        canto.project(camera);
        const [x, y] = [((canto.x + 1) / 2) * window.innerWidth, ((1 - canto.y) / 2) * window.innerHeight];
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      const [meioX, meioY] = [(x0 + x1) / 2, (y0 + y1) / 2];
      const [longeX, longeY] = [Math.abs(pixelX - meioX), Math.abs(pixelY - meioY)];
      if (longeX > Math.max(MENOR_ALVO, x1 - x0) / 2 || longeY > Math.max(MENOR_ALVO, y1 - y0) / 2) continue;
      if (copia === escolhida) return copia;
      const nota = Math.hypot(longeX, longeY) + (acharSolto(lerIdDaCopia(copia)).camada === 'tapete' ? 1000 : 0);
      if (nota < menorNota) [menorNota, achada] = [nota, copia];
    }
    return achada;
  }
  function seguirDedo() {
    const id = lerIdDaCopia(escolhida);
    const ponto = lerPontoNaSuperficie(acharSolto(id).superficie, arrasto.x, arrasto.y);
    const lugar = encaixar(id, ponto.x + arrasto.puxaoX, ponto.y + arrasto.puxaoY, arrasto.lugar.giro);
    if (lugar.coluna === arrasto.lugar.coluna && lugar.linha === arrasto.lugar.linha) return;
    arrasto.lugar = lugar;
    arrasto.cabe = cabeAqui(id, lugar, livres);
    mostrarPeca(escolhida);
    moverDestaque();
  }

  return {
    grupo,
    // O que está no save, à vista
    arrumar() {
      tirarProvisorio();
      arrumados = lerArrumacao();
      mostrarTudo();
    },
    // Começa a arrumar. vista: { x, menor, maior }, para onde a câmera olha e até onde ela pode ir
    abrir(cameraDoJogo, vista) {
      camera = cameraDoJogo;
      [vistaX, menorVista, maiorVista] = [vista.x, vista.menor, vista.maior];
      this.arrumar();
    },
    fechar() {
      arrasto = null;
      this.arrumar();
      escolhida = null;
      camera = null;
      mostrarGrade();
    },
    lerVista: () => vistaX,
    // A grade de um lugar da loja (null: um lugar fixo, sem grade)
    mostrarLugar(lugarDaLoja) {
      tirarProvisorio();
      escolhida = null;
      superficieAVista = lugarDaLoja ? { superficie: lugarDaLoja.superficie, camada: lugarDaLoja.camada ?? 'movel' } : null;
      mostrarGrade();
    },
    contarArrumados: (id) => listarCopias(id).filter((copia) => copia in arrumados && copia !== provisorio).length,
    lerEscolhida: () => escolhida && { copia: escolhida, id: lerIdDaCopia(escolhida), podeGirar: SUPERFICIES[acharSolto(lerIdDaCopia(escolhida)).superficie].podeGirar },
    // Toque no cartão: põe uma cópia guardada (ou uma à mostra, se não for dele); se todas já estão no
    // lugar, escolhe a próxima. Devolve se deu (false: não há espaço)
    porOuEscolher(id) {
      const copias = listarCopias(id);
      const { superficie, camada, inicio } = acharSolto(id);
      if (copias[0] !== provisorio) tirarProvisorio();
      const guardada = copias.find((copia) => !(copia in arrumados));
      if (!guardada || !foiComprado(id)) {
        if (copias[0] in arrumados) {
          escolher(copias[(copias.indexOf(escolhida) + 1) % copias.length]);
          vistaX = limitarVista(medirCentro(id, arrumados[escolhida]).x);
          return true;
        }
      }
      const perto = superficie === 'ilha' ? [vistaX, -2.6] : inicio;
      const lugar = acharLugarLivre(id, ...perto, 0, marcarLivres(superficie, camada, arrumados));
      if (!lugar) {
        escolher(null);
        return false;
      }
      if (!foiComprado(id)) provisorio = guardada;
      escolhida = guardada;
      porEm(guardada, lugar);
      vistaX = limitarVista(medirCentro(id, lugar).x);
      return true;
    },
    // Acabou de comprar o que estava à mostra: as outras cópias (canteiros) ficam guardadas
    ficarComProvisorio() {
      if (!provisorio) return;
      const copia = provisorio;
      provisorio = null;
      porEm(copia, arrumados[copia]);
    },
    girar() {
      if (!escolhida) return false;
      const id = lerIdDaCopia(escolhida);
      const { celula } = SUPERFICIES[acharSolto(id).superficie];
      const meio = medirCentro(id, arrumados[escolhida]);
      // Se virado não cabe ali perto, tenta a volta seguinte
      for (let volta = 1; volta < 4; volta++) {
        const lugar = acharLugarLivre(id, meio.x, meio.y, (arrumados[escolhida].giro + volta) % 4, livres, celula * 2.2);
        if (!lugar) continue;
        porEm(escolhida, lugar);
        return true;
      }
      return false;
    },
    guardar() {
      if (!escolhida) return;
      if (escolhida === provisorio) tirarProvisorio();
      else {
        delete arrumados[escolhida];
        salvarArrumado(escolhida, null);
        pecas.get(escolhida).ponto.visible = false;
        escolhida = null;
      }
      mostrarGrade();
    },
    // O dedo: em cima de um enfeite, pega ele (devolve o id); senão, null
    pegar(pixelX, pixelY) {
      const copia = acharCopiaNaTela(pixelX, pixelY);
      if (!copia) return null;
      if (copia !== provisorio) tirarProvisorio();
      const id = lerIdDaCopia(copia);
      escolher(copia);
      const ponto = lerPontoNaSuperficie(acharSolto(id).superficie, pixelX, pixelY);
      const meio = medirCentro(id, arrumados[copia]);
      arrasto = { x: pixelX, y: pixelY, puxaoX: meio.x - ponto.x, puxaoY: meio.y - ponto.y, lugar: arrumados[copia], cabe: true };
      mostrarPeca(copia);
      return id;
    },
    mover(pixelX, pixelY) {
      if (!arrasto) return;
      arrasto.x = pixelX;
      arrasto.y = pixelY;
      seguirDedo();
    },
    // Devolve se mudou de lugar
    soltar() {
      if (!arrasto) return false;
      const { lugar, cabe } = arrasto;
      const mudou = cabe && lugar !== arrumados[escolhida];
      arrasto = null;
      porEm(escolhida, cabe ? lugar : arrumados[escolhida]);
      // Não coube: ele volta, e a vista vai atrás
      if (!cabe) vistaX = limitarVista(medirCentro(lerIdDaCopia(escolhida), arrumados[escolhida]).x);
      return mudou;
    },
    andarComAVista(metros) {
      vistaX = limitarVista(vistaX + metros);
    },
    // Os móveis no chão do quarto, { x, y, largura, fundo }: o macaquinho não passa por eles (versão 1.0.62)
    lerMoveisDoQuarto: () => Object.entries(arrumados).filter(([copia]) => {
      const { superficie, camada } = acharSolto(lerIdDaCopia(copia));
      return superficie === 'quarto' && camada === 'movel';
    }).map(([copia, lugar]) => medirCentro(lerIdDaCopia(copia), lugar)),
    // Sólidos dos enfeites da ilha, para o macaquinho dar a volta (terreno.js)
    lerSolidos: () => Object.entries(arrumados).flatMap(([copia, lugar]) => {
      const id = lerIdDaCopia(copia);
      const { solidos = [], centro: [centroX, centroZ], superficie } = acharSolto(id);
      if (superficie !== 'ilha') return [];
      const meio = medirCentro(id, lugar);
      const angulo = (lugar.giro * Math.PI) / 2;
      const [seno, cosseno] = [Math.sin(angulo), Math.cos(angulo)];
      return solidos.map(([x, z, raioDoSolido]) => ({
        x: meio.x + (x - centroX) * cosseno + (z - centroZ) * seno, z: meio.y - (x - centroX) * seno + (z - centroZ) * cosseno,
        raio: raioDoSolido, altura: 0.35, soBloqueia: true, ehCoqueiro: false,
      }));
    }),
    // Fogo, água, luzes e peixes; e a vista que anda quando o dedo chega na beira da tela
    atualizar(segundos) {
      tempo += segundos;
      for (const { ponto, animar } of pecas.values()) if (animar && ponto.visible) animar(tempo);
      if (!arrasto || menorVista === maiorVista) return;
      const sentido = arrasto.x < BEIRA_DA_TELA ? -1 : arrasto.x > window.innerWidth - BEIRA_DA_TELA ? 1 : 0;
      if (sentido) vistaX = limitarVista(vistaX + sentido * VELOCIDADE_DA_VISTA * segundos);
      seguirDedo(); // a câmera pode ter andado embaixo do dedo
    },
  };
  function limitarVista(x) {
    return Math.min(maiorVista, Math.max(menorVista, x));
  }
}
