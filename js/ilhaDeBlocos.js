// As ilhas onde se luta, montadas com blocos e sorteadas a cada vez que sobem do mar (versão 1.1.8, pedido do dono).
// Junta as partes: o sorteio (sorteioDaIlha.js), o piso (pisoDeBlocos.js), as pedras, os coqueiros e as plantas
// (peças de ilhas.js) e as armadilhas (armadilhas.js). Quem as sobe, afunda e troca é mapaDaArena.js.
// Cada modelo nasce com o MÁXIMO de pedras e coqueiros, e o sorteio só os muda de lugar: nada é criado no meio da
// partida além do desenho do chão. Os que sobram ficam guardados bem no fundo (estaFora).
// A casa, a do vendedor, a da macaquinha e as que o dono desenhou vêm de um mapa (mapasDoMundo.js e mapasDoDono.js); se
// ele pede mais peças, elas são criadas na hora.
import * as THREE from 'three';
import { obterMaterial } from './personagem.js';
import { criarSorteio } from './texturasDoRelevo.js';
import { criarChaoPartido } from './bichosAbissais/todos.js';
import { criarAltoDaIlha, criarPedraDoTema } from './ilhas.js';
import { criarArmadilhasDaIlha } from './armadilhas.js';
import { criarCenarioDaIlha, temCenario } from './cenarioDaIlha.js';
import { escreverPiso } from './pisoDeBlocos.js';
import { criarChaoDeLama, POCAS } from './pocasDeLama.js';
import { criarPlantaQueBrilha, lerCorDaPlanta } from './plantasDoAbismo.js';
import { acharBloco } from './gradeDeBlocos.js';
import { lerIlhaDoMapa } from './ilhaDoMapa.js';
import { criarMapaDaCosta, medirCosta } from './mapaDaCosta.js';
import { sortearIlha, MAXIMO_DE_ALTOS, MAXIMO_DE_PEDRAS, MAXIMO_DE_PLANTAS } from './sorteioDaIlha.js';

// ===== Valores para ajustar testando =====
const GOLPES_NA_PEDRA_DA_LAMA = 6; // aguenta mais: é nela que o Crocodilo-marinho bate a cabeça
// Buracos da Moreia (versão 1.0.33, moreia.js), só na ilha dela: a 4 m ou mais uns dos outros
export const BURACOS = [[0.6, -0.4], [0, 5.2], [-4.6, 2.6], [-2.2, -5.4], [2.2, -4.6]];
export const RAIO_DO_BURACO = 1.05;
// O chão que ela arrombou, do modelo novo dela (versão 1.2.7). A sala de testes usa também
export function criarBuracosDaMoreia(opcoes) {
  const buracos = new THREE.Group();
  const formaDoFundo = new THREE.CircleGeometry(0.8, 14).rotateX(-Math.PI / 2);
  for (const [x, z] of BURACOS) {
    const buraco = criarChaoPartido(opcoes);
    const fundo = new THREE.Mesh(formaDoFundo, obterMaterial(0x0c0608, opcoes)); // vazio, o meio tem de parecer um buraco
    fundo.position.y = 0.1; // por cima da terra e embaixo do clarão do aviso
    buraco.add(fundo);
    buraco.position.set(x, 0, z);
    buraco.rotation.y = x + z; // cada um de um jeito
    buracos.add(buraco);
  }
  return buracos;
}
// Plantas do Abismo: [forma, cor], uma de cada
const PLANTAS = [['cogumelo', 'verde'], ['dedos', 'azul'], ['cogumelo', 'rosa'], ['cogumelo', 'verde'], ['dedos', 'rosa'], ['dedos', 'azul']];
const FUNDO = -60; // metros: onde ficam as peças que não saíram no sorteio
// ========================================

// paleta: a do bioma. tipo: 'tropical', 'lama' (a do Crocodilo-marinho), 'vulcanica', 'gelo' ou 'abismo'.
// Devolve o modelo: { grupo, solidosLocais, ... } e
// - sortear(semente, ehDoChefe, mapa): monta outra ilha com as mesmas peças; com um mapa, a dele. O chão só é desenhado
//   por desenharPiso;
// - desenharPiso(x, z, temVizinho): x, z: o lugar dela no mundo; temVizinho: ver pisoDeBlocos.js. De novo quando uma
//   ponte chega ou vai embora;
// - grade: onde há chão; temGelo(x, z); armadilhas; mapaDaCosta: a textura para o mar.
// temArmadilhas: falso onde não se luta. temSorteio: falso nas que sempre vêm de um mapa (começam sem peças)
export function criarModeloDeBlocos(paleta, opcoes, tipo, { temArmadilhas = true, temSorteio = true } = {}) {
  const grupo = new THREE.Group();
  const materialDoPiso = obterMaterial(0xffffff, opcoes, { degrade: true });
  const piso = new THREE.Mesh(new THREE.BufferGeometry(), materialDoPiso);
  piso.frustumCulled = false; // a curvatura mexe nos pontos
  grupo.add(piso);
  const temLama = tipo === 'lama';
  if (temLama) grupo.add(criarChaoDeLama(opcoes));

  const buracos = tipo === 'vulcanica' ? criarBuracosDaMoreia(opcoes) : new THREE.Group();
  grupo.add(buracos);

  // Todas as peças que podem sair. Cada sólido é o mesmo a vida toda; o sorteio muda os números dele
  const temChaoEm = (x, z) => modelo.grade.temEm(x, z); // tema e temChaoEm: para a cratera de quando ele quebra (crateras.js)
  const criarSolido = (peca, dados) => {
    grupo.add(peca);
    return { x: 0, z: 0, raio: 1, altura: 1, raioDoTopo: 0, ehCoqueiro: false, estaFora: true, modelo: peca, tema: tipo, temChaoEm, ...dados };
  };
  const criarPedra = () => criarSolido(criarPedraDoTema(paleta, opcoes, tipo), { golpesParaQuebrar: temLama ? GOLPES_NA_PEDRA_DA_LAMA : undefined, coresDosPedacos: [paleta.rocha] });
  const criarAlto = () => {
    const { modelo: peca, ...dados } = criarAltoDaIlha(paleta, opcoes, tipo);
    return criarSolido(peca, dados);
  };
  const pedras = Array.from({ length: temSorteio ? MAXIMO_DE_PEDRAS : 0 }, criarPedra);
  const altos = Array.from({ length: temSorteio ? MAXIMO_DE_ALTOS : 0 }, criarAlto);
  const plantas = tipo === 'abismo' ? PLANTAS.slice(0, MAXIMO_DE_PLANTAS).map(([forma, cor]) => {
    const planta = new THREE.Group();
    planta.add(criarPlantaQueBrilha(forma, cor, opcoes));
    // acende: o golpe não quebra, ilumina em volta (objetosDestrutiveis.js e escuridao.js)
    return criarSolido(planta, { acende: true, coresDosPedacos: [lerCorDaPlanta(cor)] });
  }) : [];
  const armadilhas = temArmadilhas ? criarArmadilhasDaIlha(tipo, opcoes) : null;
  if (armadilhas) grupo.add(armadilhas.grupo);

  const cenario = temSorteio && temCenario(tipo) ? criarCenarioDaIlha(tipo) : null; // as peças da beira e do mar (versão 1.2.9)
  if (cenario) grupo.add(cenario.grupo);

  const mapaDaCosta = criarMapaDaCosta();
  let desenho = null; // o que o sorteio deixou para o chão: { grade, gelo }...
  let estaLivre = null; // ...e onde cabe um enfeite

  // Põe cada peça onde o sorteio ou o mapa mandou; as que sobraram vão para o fundo
  function arrumarPecas(solidos, lugares, criarMais, medir) {
    while (solidos.length < lugares.length) {
      const novo = criarMais();
      solidos.push(novo);
      modelo.solidosLocais.push(novo);
    }
    solidos.forEach((solido, i) => {
      const lugar = lugares[i];
      solido.estaFora = !lugar;
      solido.modelo.visible = Boolean(lugar);
      if (!lugar) {
        solido.modelo.position.set(0, FUNDO, 0);
        return;
      }
      solido.x = lugar.x;
      solido.z = lugar.z;
      solido.modelo.position.set(lugar.x, 0, lugar.z);
      solido.modelo.rotation.set(0, lugar.giro, 0);
      medir?.(solido, lugar);
    });
  }

  const modelo = {
    grupo,
    solidosLocais: [...pedras, ...altos, ...plantas],
    buracosLocais: [],
    pocasLocais: temLama ? POCAS : [],
    armadilhas,
    cenario,
    mapaDaCosta,
    grade: null,
    gelo: null,
    semente: 0,
    temGelo: (x, z) => Boolean(modelo.gelo?.temEm(x, z)) && !armadilhas?.temBuraco(x, z),
    sortear(semente, ehDoChefe, mapa = null) {
      const sorteio = criarSorteio(semente);
      const temBuracos = tipo === 'vulcanica' && ehDoChefe;
      const evitar = temLama ? POCAS.map(([x, z, raio]) => ({ x, z, raio })) : temBuracos ? BURACOS.map(([x, z]) => ({ x, z, raio: RAIO_DO_BURACO })) : [];
      const ilha = mapa ? lerIlhaDoMapa(mapa, tipo) : sortearIlha(tipo, ehDoChefe, sorteio, evitar);
      Object.assign(modelo, { semente, grade: ilha.grade, gelo: ilha.gelo, buracosLocais: temBuracos ? BURACOS : [] });
      buracos.visible = temBuracos;
      arrumarPecas(pedras, ilha.pedras, criarPedra, (solido, { raio, altura }) => {
        solido.modelo.scale.set(raio, altura, raio);
        Object.assign(solido, { raio, altura, raioDoTopo: raio * 0.5 }); // dá para ficar em cima
      });
      arrumarPecas(altos, ilha.altos, criarAlto);
      arrumarPecas(plantas, ilha.plantas.slice(0, plantas.length), null, (solido, { tamanho, altura }) => {
        solido.modelo.children[0].scale.set(tamanho, altura, tamanho);
        Object.assign(solido, { raio: tamanho * 0.7, altura, raioDoTopo: tamanho * 0.35 });
      });
      armadilhas?.arrumar(ehDoChefe ? [] : ilha.armadilhas);
      const ocupados = [...ilha.solidos, ...ilha.armadilhas.map(({ x, z }) => ({ x, z, raio: 1.1 })), ...evitar];
      if (cenario) {
        cenario.arrumar({ grade: ilha.grade, solidos: ilha.solidos, armadilhas: ehDoChefe ? [] : ilha.armadilhas }, criarSorteio(semente + 2), ocupados);
        ocupados.push(...cenario.lerSolidos());
      }
      if (mapa?.meioOcupado) ocupados.push({ x: 0, z: 0, raio: mapa.meioOcupado });
      const podeEnfeitar = (x, z) => !mapa?.enfeitaSoAAreia || ilha.lerLetra(acharBloco(x), acharBloco(z)) === 'a';
      desenho = { grade: ilha.grade, gelo: ilha.gelo, temTapete: ilha.ehPiso };
      estaLivre = (x, z) => podeEnfeitar(x, z) && ocupados.every((lugar) => Math.hypot(x - lugar.x, z - lugar.z) > lugar.raio + 0.15)
        && !modelo.solidosLocais.some((solido) => !solido.estaFora && acharBloco(solido.x) === acharBloco(x) && acharBloco(solido.z) === acharBloco(z)); // ali pode abrir uma cratera (crateras.js)
      medirCosta(ilha.grade, mapaDaCosta);
    },
    // Luta nela quem não vive em buracos (o Caranguejo-chaminé)
    taparBuracos() {
      buracos.visible = false;
      modelo.buracosLocais = [];
    },
    desenharPiso(x, z, temVizinho) {
      escreverPiso(piso.geometry, { ...desenho, x, z, temVizinho }, paleta, tipo, criarSorteio(modelo.semente + 1), estaLivre);
    },
  };
  return modelo;
}
