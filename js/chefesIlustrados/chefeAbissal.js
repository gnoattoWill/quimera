// O que os chefes abissais têm em comum (versão 1.2.7, pedido do dono): Tamarutaca, Moreia, Foca-leopardo, Tamboril e Kraken.
// Os modelos são os de ../bichosAbissais/ (grandes.js e krakenGigante.js), sem mudar a forma. Os arquivos *Abissal.js ao lado traduzem a pose da luta
// (os valores que cada chefe já usava) para os valores do modelo novo e ajeitam as juntas onde o golpe pede.
import * as THREE from 'three';
import { criarAbissal } from '../bichosAbissais/todos.js';
import { soltarDaPlacaDeVideo } from '../bichoPintado.js';

export const LADOS = [-1, 1]; // o índice 0 é o lado de x negativo
export const maior = (...valores) => Math.min(1, Math.max(0, ...valores));

// opcoes.receita: só algumas peças do bicho (registrarPedaco)
export function criarChefeAbissal(id, tamanho, opcoes) {
  const { modelo: bicho, partes, posar } = criarAbissal(id, opcoes);
  bicho.scale.setScalar(tamanho);
  const modelo = new THREE.Group(); // o de fora a luta estica quando ele apanha
  modelo.add(bicho);
  const valores = { tempoVivo: 0, corrida: 0, aviso: 0, soprando: 0, bafo: 0, perto: 0, furia: 0, tempoAtordoado: 0, racha: 0 };
  Object.assign(partes, {
    bicho,
    olhosVivos: partes.trocarOlhosPlanos.pares.filter(([, , daFuria]) => !daFuria).map(([vivo]) => vivo),
    // Zera os valores, liga os pedidos e põe o modelo na pose
    posarBicho(pedidos) {
      for (const chave in valores) valores[chave] = pedidos[chave] ?? 0;
      posar(valores);
    },
  });
  return { modelo, partes, tirarDaPlaca: () => soltarDaPlacaDeVideo(modelo) };
}

// O corpo treme de força (avisos) ou de raiva (rugido)
export const tremer = (tempo, pose, quanto = 0.03) => Math.sin(tempo * 55) * quanto * Math.max(pose.tremor, pose.furia);
