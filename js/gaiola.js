// Gaiola do prisioneiro (versão 1.0.41, etapa R8; ROGUELITE.md 7). Na primeira vitória contra certos
// chefes ela cai do céu perto do macaquinho; GOLPES_PARA_ABRIR toques a quebram, o prisioneiro
// comemora e sai pulando para casa. A tela (telaDeMissao.js) espera isso para seguir a partida.
// Modelo segundo o MODELAGEM.md: base e cúpula por anéis, barras em tubos.
import * as THREE from 'three';
import { obterMaterial, adicionarPecaComContorno, CONTORNO_DO_CORPO, CONTORNO_DOS_DETALHES } from './personagem.js';
import { anelRedondo, criarPecaPorAneis, criarTuboPorCaminho } from './geometriaFacetada.js';
import { juntarPecasParadas } from './juntarPecas.js';
import { criarModeloDoMorador, posarMorador } from './modelosDosMoradores.js';

// ===== Valores para ajustar testando =====
const GOLPES_PARA_ABRIR = 3;
const ALTURA_DA_QUEDA = 9; // metros
const TEMPO_CAINDO = 0.6; // segundos
const TEMPO_COMEMORANDO = 1.9;
const TEMPO_INDO_EMBORA = 1.1;
const TEMPO_DO_TREMOR = 0.3;
const RAIO = 0.85; // metros
const ALTURA_DAS_BARRAS = 1.55;
const TAMANHO_DO_PRISIONEIRO = 1.15;
const VELOCIDADE_DOS_PEDACOS = 4.5;
const QUANTIDADE_DE_BARRAS = 9;
// ========================================

const COR_DA_MADEIRA = 0x8a5a34;
const COR_DO_FERRO = 0x6a7080;
const criarBase = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(10, RAIO, RAIO), luz: 0.85 }, { y: 0.12, pontos: anelRedondo(10, RAIO, RAIO), luz: 1.05 },
]);
const criarCupula = () => criarPecaPorAneis([
  { y: 0, pontos: anelRedondo(10, RAIO, RAIO), luz: 0.85 }, { y: 0.1, pontos: anelRedondo(10, RAIO, RAIO) },
  { y: 0.32, pontos: anelRedondo(10, 0.5, 0.5), luz: 1.1 }, { y: 0.44, pontos: anelRedondo(10, 0.14, 0.14), luz: 1.15 },
]);
const criarBarra = () => criarTuboPorCaminho([[0, 0.1, 0, 0.045], [0, ALTURA_DAS_BARRAS + 0.03, 0, 0.045]], { lados: 5 });
const criarArgola = () => criarTuboPorCaminho(Array.from({ length: 9 }, (_, i) => [Math.sin((i / 8) * Math.PI * 2) * 0.13, 0.13 - Math.cos((i / 8) * Math.PI * 2) * 0.13, 0, 0.035]), { lados: 5, lado: [0, 0, 1] });

// A jaula vazia: { modelo, arrumarPedacos(), voarPedacos(segundos desde que quebrou) }. Também a dos bichos
// raros (gaiolasDosRaros.js, versão 1.0.73)
export const RAIO_DA_JAULA = RAIO;
export function criarJaula(opcoes) {
  const madeira = obterMaterial(COR_DA_MADEIRA, opcoes);
  const ferro = obterMaterial(COR_DO_FERRO, opcoes);
  const jaula = new THREE.Group();
  adicionarPecaComContorno(jaula, 'gaiola-base', criarBase, madeira, opcoes, CONTORNO_DO_CORPO);
  const pedacos = []; // o que voa quando ela quebra: a cúpula e as barras
  const cupula = new THREE.Group();
  adicionarPecaComContorno(cupula, 'gaiola-cupula', criarCupula, madeira, opcoes, CONTORNO_DO_CORPO, 0, ALTURA_DAS_BARRAS, 0);
  adicionarPecaComContorno(cupula, 'gaiola-argola', criarArgola, ferro, opcoes, CONTORNO_DOS_DETALHES, 0, ALTURA_DAS_BARRAS + 0.42, 0);
  pedacos.push({ modelo: cupula, angulo: 0, alto: 7 });
  for (let i = 0; i < QUANTIDADE_DE_BARRAS; i++) {
    const angulo = (i / QUANTIDADE_DE_BARRAS) * Math.PI * 2 + 0.35;
    const barra = new THREE.Group();
    adicionarPecaComContorno(barra, 'gaiola-barra', criarBarra, ferro, opcoes, CONTORNO_DOS_DETALHES);
    pedacos.push({ modelo: barra, angulo, alto: 3.5 + (i % 3) });
  }
  for (const { modelo } of pedacos) jaula.add(modelo);
  juntarPecasParadas(jaula);
  function arrumarPedacos() {
    jaula.rotation.z = 0;
    pedacos.forEach(({ modelo, angulo }, i) => {
      modelo.visible = true;
      modelo.scale.setScalar(1);
      if (i === 0) modelo.position.set(0, 0, 0);
      else modelo.position.set(Math.sin(angulo) * RAIO * 0.88, 0, Math.cos(angulo) * RAIO * 0.88);
      modelo.rotation.set(0, 0, 0);
    });
  }
  function voarPedacos(segundos) {
    jaula.rotation.z = 0;
    pedacos.forEach(({ modelo, angulo, alto }, i) => {
      const longe = (i === 0 ? 0 : RAIO * 0.88) + segundos * VELOCIDADE_DOS_PEDACOS * (i === 0 ? 0.5 : 1);
      const direcao = i === 0 ? 2.6 : angulo;
      modelo.position.set(Math.sin(direcao) * longe, alto * segundos - 9 * segundos * segundos, Math.cos(direcao) * longe);
      modelo.rotation.set(Math.cos(direcao) * segundos * 6, 0, -Math.sin(direcao) * segundos * 6);
      const tamanho = Math.max(0, 1 - segundos / 1.1);
      modelo.scale.setScalar(tamanho);
      modelo.visible = tamanho > 0.02;
    });
  }
  return { modelo: jaula, arrumarPedacos, voarPedacos };
}

// eventos (a tela preenche): aoCair(x, z), aoBater(x, z), aoAbrir(morador, x, z), aoIrEmbora()
export function criarGaiola(cena, opcoes) {
  const grupo = new THREE.Group();
  grupo.visible = false;
  cena.add(grupo);
  const { modelo: jaula, arrumarPedacos, voarPedacos } = criarJaula(opcoes);
  grupo.add(jaula);

  const presos = new Map(); // id → { modelo, partes }: feitos quando precisa
  let preso = null;
  let morador = null;
  let estado = 'nada'; // 'nada' | 'esperando' | 'caindo' | 'fechada' | 'comemorando' | 'indo'
  let tempo = 0;
  let espera = 0;
  let golpes = 0;
  let tremor = 0;
  let anguloDaSaida = 0;
  let lugarDela = null;

  function mudar(novoEstado) {
    estado = novoEstado;
    tempo = 0;
  }

  const gaiola = {
    modelo: grupo, x: 0, z: 0, raio: RAIO, podeSerAcertado: false, ehObjeto: true,
    eventos: { aoCair: null, aoBater: null, aoAbrir: null, aoIrEmbora: null },
    // A partida espera enquanto há alguém para soltar
    estaPendente: () => estado !== 'nada',
    estaFechada: () => estado === 'fechada',
    jaAbriu: () => estado === 'comemorando' || estado === 'indo',
    lerMorador: () => morador,
    // acharLugar() → { x, z, y }, chamado só quando ela cai (o jogador anda enquanto a ostra abre)
    chamar(novoMorador, segundosDeEspera, acharLugar) {
      gaiola.esconder();
      morador = novoMorador;
      if (!presos.has(morador.id)) presos.set(morador.id, criarModeloDoMorador(morador.id, opcoes));
      preso = presos.get(morador.id);
      preso.modelo.scale.setScalar(TAMANHO_DO_PRISIONEIRO);
      preso.modelo.position.set(0, 0.12, 0);
      preso.modelo.rotation.set(0, 0, 0);
      grupo.add(preso.modelo);
      espera = segundosDeEspera;
      golpes = 0;
      tremor = 0;
      arrumarPedacos();
      mudar('esperando');
      lugarDela = acharLugar;
    },
    receberGolpe() {
      if (estado !== 'fechada') return;
      golpes += 1;
      tremor = TEMPO_DO_TREMOR;
      gaiola.eventos.aoBater?.(gaiola.x, gaiola.z);
      if (golpes < GOLPES_PARA_ABRIR) return;
      gaiola.podeSerAcertado = false;
      mudar('comemorando');
      gaiola.eventos.aoAbrir?.(morador, gaiola.x, gaiola.z);
    },
    esconder() {
      mudar('nada');
      gaiola.podeSerAcertado = false;
      grupo.visible = false;
      if (preso) grupo.remove(preso.modelo);
      preso = null;
    },
    // Só a gaiola fechada (sem o jogador dentro): empurra quem encosta
    atualizar(segundos, posicaoDoJogador) {
      if (estado === 'nada') return;
      tempo += segundos;
      if (estado === 'esperando') {
        if (tempo < espera) return;
        const lugar = lugarDela();
        gaiola.x = lugar.x;
        gaiola.z = lugar.z;
        gaiola.y = lugar.y;
        grupo.position.set(lugar.x, lugar.y + ALTURA_DA_QUEDA, lugar.z);
        grupo.rotation.y = Math.atan2(posicaoDoJogador.x - lugar.x, posicaoDoJogador.z - lugar.z);
        grupo.visible = true;
        mudar('caindo');
      }
      if (estado === 'caindo') {
        const fracao = Math.min(1, tempo / TEMPO_CAINDO);
        grupo.position.y = gaiola.y + ALTURA_DA_QUEDA * (1 - fracao * fracao);
        if (fracao >= 1) {
          mudar('fechada');
          gaiola.podeSerAcertado = true;
          gaiola.eventos.aoCair?.(gaiola.x, gaiola.z);
        }
      }
      if (estado === 'fechada' || estado === 'caindo') {
        tremor = Math.max(0, tremor - segundos);
        jaula.rotation.z = Math.sin(tremor * 70) * 0.12 * (tremor / TEMPO_DO_TREMOR);
        posarMorador(preso.partes, { tempo, fala: 0.6 });
        empurrar(posicaoDoJogador);
        return;
      }
      voarPedacos(estado === 'comemorando' ? tempo : TEMPO_COMEMORANDO + tempo);
      if (estado === 'comemorando') {
        posarMorador(preso.partes, { tempo, alegria: 1 });
        if (tempo < TEMPO_COMEMORANDO) return;
        anguloDaSaida = Math.atan2(gaiola.x - posicaoDoJogador.x, gaiola.z - posicaoDoJogador.z) - grupo.rotation.y;
        preso.modelo.rotation.y = anguloDaSaida;
        mudar('indo');
        return;
      }
      // Um salto enorme, para longe do macaquinho, até sumir no céu
      const fracao = Math.min(1, tempo / TEMPO_INDO_EMBORA);
      const longe = fracao * 9;
      preso.modelo.position.set(Math.sin(anguloDaSaida) * longe, 0.12 + fracao * 13 - fracao * fracao * 3, Math.cos(anguloDaSaida) * longe);
      preso.modelo.scale.setScalar(TAMANHO_DO_PRISIONEIRO * (1 - fracao * fracao));
      posarMorador(preso.partes, { tempo, alegria: 1 });
      if (fracao < 1) return;
      gaiola.esconder();
      gaiola.eventos.aoIrEmbora?.();
    },
  };

  function empurrar(posicao) {
    const deX = posicao.x - gaiola.x;
    const deZ = (posicao.z - gaiola.z) || 0.01; // bem no meio: sai para o sul
    const distancia = Math.hypot(deX, deZ);
    const minimo = RAIO + 0.35;
    if (distancia >= minimo || posicao.y > gaiola.y + 1.4) return;
    posicao.x = gaiola.x + (deX / distancia) * minimo;
    posicao.z = gaiola.z + (deZ / distancia) * minimo;
  }
  return gaiola;
}
