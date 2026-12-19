// Arena (GDD 8.2 e 13): a única fase do jogo, a do Capelobo.
// Versão 1.0.6 (decisão do dono: "Remova sistema de construção e arena antiga, faça uma nova
// circular"; "Redonda com 4 pedras"): a arena não vem mais de uma grade de blocos. É montada aqui
// direto, com poucas peças:
// - chão REDONDO e plano de RAIO_DA_ARENA metros, com a textura de terra rachada;
// - a borda: um paredão de rocha que desce para dentro do mar (aguaDaIlha.js, só cenário);
// - 4 ROCHAS altas nas diagonais (o tatu quica nelas; ninguém atravessa);
// - céu de cores, nuvens e o ciclo de dia e noite, como antes.
// Quem decide onde se pode andar é terreno.js (definirTerreno recebe o raio e as rochas).
// Modelos segundo o MODELAGEM.md: toon de 2 tons, contorno preto, faces bem marcadas.
import * as THREE from 'three';
import { criarCenaDoMapa, OPCOES_DOS_MAPAS } from './cenario.js';
import { obterMaterial, adicionarPecaComContorno, MAPA_DE_SOMBRA_DE_2_TONS, CONTORNO_DO_CORPO } from './personagem.js';
import { anelRedondo, criarPecaPorAneis } from './geometriaFacetada.js';
import { criarMobsDoMapa } from './mobs.js';
import { criarCapelobo } from './chefes.js';
import { obterBioma } from './biomas.js';
import { obterTexturaDoChao, obterTexturasDoRelevo } from './texturasDoRelevo.js';
import { aplicarCurvaturaDoMundo } from './curvatura.js';
import { adicionarCeuDeCores } from './ceu.js';
import { criarNuvens } from './nuvens.js';
import { criarCicloDoDia } from './cicloDoDia.js';
import { criarAguaDaIlha } from './aguaDaIlha.js';

// ===== Valores para ajustar testando =====
export const RAIO_DA_ARENA = 14; // metros: o chão onde se luta
const VOLTAS_DO_CHAO = 14; // anéis do chão (a curvatura do mundo dobra o chão por eles)
const PEDACOS_DA_VOLTA = 56;
const METROS_POR_REPETICAO_DA_TEXTURA = 4;
const FUNDO_DO_PAREDAO = -4; // metros: o paredão some dentro do mar (que fica em -0,7)
// Rochas: nas diagonais, a DISTANCIA_DAS_ROCHAS do meio
const DISTANCIA_DAS_ROCHAS = 5.6;
const RAIO_DAS_ROCHAS = 1.15; // metros (é o que bloqueia, terreno.js)
const ALTURA_DAS_ROCHAS = 2.4;
// Pontos de jogo
const INICIO = { x: 0.5, z: 3.5 };
const LUGAR_DO_CHEFE = { x: 0.5, z: -7.5 };
const RAIO_DOS_MOBS = 9; // metros: onde os mobs ficam guardados (as ondas os chamam)
const QUANTIDADE_DE_MOBS_NA_ARENA = 10;
const QUANTIDADE_DE_MOBS_PARA_INVOCAR = 2; // os que o chefe chama
// Tipos de mob da arena, alternados na roda (o gavião saiu na 0.20.72 e o peixe de bolhas na 1.0.5)
const TIPOS_DOS_MOBS_DA_ARENA = ['seriema', 'sapoSaltador', 'tatu'];
// Céu e neblina
const INICIO_DA_NEBLINA = 16;
const FIM_DA_NEBLINA = 40;
// ========================================

// Chão redondo: anéis do meio até a beira, com a textura repetindo a cada poucos metros
function criarGeometriaDoChao() {
  const geometria = new THREE.RingGeometry(0, RAIO_DA_ARENA, PEDACOS_DA_VOLTA, VOLTAS_DO_CHAO);
  geometria.rotateX(-Math.PI / 2);
  const posicoes = geometria.attributes.position;
  const coordenadas = geometria.attributes.uv;
  for (let i = 0; i < posicoes.count; i++) {
    coordenadas.setXY(i, posicoes.getX(i) / METROS_POR_REPETICAO_DA_TEXTURA, posicoes.getZ(i) / METROS_POR_REPETICAO_DA_TEXTURA);
  }
  return geometria;
}

// Paredão da beira: um anel de rocha facetado, levemente mais largo embaixo
function criarGeometriaDoParedao() {
  const geometria = new THREE.CylinderGeometry(RAIO_DA_ARENA, RAIO_DA_ARENA + 0.9, -FUNDO_DO_PAREDAO, PEDACOS_DA_VOLTA, 2, true);
  geometria.translate(0, FUNDO_DO_PAREDAO / 2, 0);
  // Pedras tortas: cada ponto do meio sai um pouco para fora ou para dentro
  const posicoes = geometria.attributes.position;
  for (let i = 0; i < posicoes.count; i++) {
    const y = posicoes.getY(i);
    if (y > -0.01 || y < FUNDO_DO_PAREDAO + 0.01) continue;
    const angulo = Math.atan2(posicoes.getZ(i), posicoes.getX(i));
    const empurrao = 1 + 0.03 * Math.sin(angulo * 9) + 0.02 * Math.sin(angulo * 23);
    posicoes.setX(i, posicoes.getX(i) * empurrao);
    posicoes.setZ(i, posicoes.getZ(i) * empurrao);
  }
  return geometria.toNonIndexed();
}

// Rocha alta e torta (vértices à mão, 6 lados), de 1 m de raio e 1 m de altura (a escala ajusta)
const criarRocha = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(6, 1, 0.95).map(([x, z], i) => [x * (i % 2 ? 1.08 : 0.92), z]) },
  { y: 0.45, pontos: anelRedondo(6, 0.92, 0.9).map(([x, z], i) => [x * (i % 3 ? 1 : 1.1), z * (i % 2 ? 0.92 : 1.06)]) },
  { y: 0.85, pontos: anelRedondo(6, 0.62, 0.6).map(([x, z]) => [x + 0.05, z - 0.04]) },
  { y: 1, pontos: [[0.08, -0.05]] },
], { fecharEmbaixo: false });

// Material toon com textura (chão e paredão), curvado com o mundo
function criarMaterialComTextura(textura, cor) {
  const material = new THREE.MeshToonMaterial({ map: textura, color: cor, gradientMap: MAPA_DE_SOMBRA_DE_2_TONS, side: THREE.DoubleSide });
  material.flatShading = true;
  return aplicarCurvaturaDoMundo(material);
}

// Pontos dos mobs: numa roda em volta do meio, tipos alternados
function criarGruposDeMobs() {
  const grupos = TIPOS_DOS_MOBS_DA_ARENA.map((tipoDoMob) => ({ tipoDoMob, posicoes: [] }));
  for (let i = 0; i < QUANTIDADE_DE_MOBS_NA_ARENA; i++) {
    const angulo = (i / QUANTIDADE_DE_MOBS_NA_ARENA) * Math.PI * 2;
    grupos[i % grupos.length].posicoes.push([Math.sin(angulo) * RAIO_DOS_MOBS, Math.cos(angulo) * RAIO_DOS_MOBS, 0]);
  }
  return grupos;
}

// Devolve o mapa no formato que a tela de missão usa (telaDeMissao.js)
export function criarArena() {
  const bioma = obterBioma();
  const cena = criarCenaDoMapa({
    corDoCeu: bioma.corDaNeblina, inicioDaNeblina: INICIO_DA_NEBLINA, fimDaNeblina: FIM_DA_NEBLINA,
    corDaLuzAmbiente: bioma.corDaLuzAmbiente, corDoSol: bioma.corDoSol,
  });
  const luzes = cena.children.filter((filho) => filho.isLight);
  const intensidadesNormais = luzes.map((luz) => luz.intensity);
  adicionarCeuDeCores(cena, bioma.ceu);
  const nuvens = criarNuvens(bioma.ceu);
  cena.add(...nuvens.malhas);

  // Chão, paredão e mar
  const paleta = bioma.paletaDoRelevo;
  cena.add(new THREE.Mesh(criarGeometriaDoChao(), criarMaterialComTextura(obterTexturaDoChao(bioma.texturaDoChao), paleta.terra)));
  cena.add(new THREE.Mesh(criarGeometriaDoParedao(), criarMaterialComTextura(obterTexturasDoRelevo().rocha, paleta.rochaEscura)));
  const agua = criarAguaDaIlha();
  cena.add(agua.malha);

  // Rochas nas diagonais
  const rochas = [];
  const malhasQueEscondem = [];
  const materialDaRocha = obterMaterial(paleta.rocha, OPCOES_DOS_MAPAS);
  for (const [sinalX, sinalZ] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x = (sinalX * DISTANCIA_DAS_ROCHAS) / Math.SQRT2;
    const z = (sinalZ * DISTANCIA_DAS_ROCHAS) / Math.SQRT2;
    const grupo = new THREE.Group();
    adicionarPecaComContorno(grupo, 'rochaDaArena', criarRocha, materialDaRocha, OPCOES_DOS_MAPAS, CONTORNO_DO_CORPO);
    grupo.position.set(x, 0, z);
    grupo.scale.set(RAIO_DAS_ROCHAS, ALTURA_DAS_ROCHAS, RAIO_DAS_ROCHAS);
    grupo.rotation.y = sinalX * 0.9 + sinalZ * 0.4;
    cena.add(grupo);
    malhasQueEscondem.push(grupo.children[0]);
    rochas.push({ x, z, raio: RAIO_DAS_ROCHAS });
  }
  const arena = { raio: RAIO_DA_ARENA, rochas };

  const cicloDoDia = criarCicloDoDia(cena, nuvens);
  const mobsDoMapa = criarMobsDoMapa(cena, criarGruposDeMobs(), OPCOES_DOS_MAPAS, QUANTIDADE_DE_MOBS_PARA_INVOCAR);
  const chefes = { capelobo: criarCapelobo(cena, LUGAR_DO_CHEFE.x, LUGAR_DO_CHEFE.z, OPCOES_DOS_MAPAS) };

  function aplicarLuzDoDia() {
    luzes.forEach((luz, i) => { luz.intensity = intensidadesNormais[i] * cicloDoDia.fatorDaLuz(luz); });
  }

  return {
    cena,
    arena, // o chão e as rochas para terreno.js (definirTerreno)
    obstaculos: [], // as rochas ficam em terreno.js
    malhasQueEscondem,
    limite: RAIO_DA_ARENA,
    posicaoInicial: { x: INICIO.x, z: INICIO.z, y: 0 },
    anguloInicial: Math.PI, // olhando para o norte (para cima na tela)
    inicioDaNeblina: INICIO_DA_NEBLINA,
    fimDaNeblina: FIM_DA_NEBLINA,
    bonecos: [],
    armadilhas: [],
    mobsDoMapa,
    chefe: chefes.capelobo,
    chefes,
    cicloDoDia,
    // Toda vez que o jogador entra: chefe de pé, mobs de volta, de manhã
    reiniciar() {
      mobsDoMapa.reiniciar();
      for (const chefe of Object.values(chefes)) chefe.reiniciar();
      nuvens.reiniciar();
      cicloDoDia.reiniciar();
      aplicarLuzDoDia();
    },
    // A cada quadro: céu, nuvens, luz do dia e o mar
    atualizarCenario(posicaoDoJogador, segundosDoQuadro) {
      cicloDoDia.atualizar(segundosDoQuadro);
      nuvens.atualizar(segundosDoQuadro);
      aplicarLuzDoDia();
      agua.atualizar(segundosDoQuadro, cicloDoDia.lerNoite());
    },
  };
}
