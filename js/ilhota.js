// Ilhota de bananeiras (versão 1.0.25, pedido do dono: "faça ilhas menores com bananeiras pro
// jogador recuperar a vida, elas não contam pra prosseguir o mapa"; GDD 9.0.23).
// Quando o jogador vence uma ilha, sobem do mar a próxima ilha E esta ilhota, cada uma com a sua
// passagem (mapaDaArena.js). Ele escolhe: segue para a próxima ou desvia para comer bananas e
// volta. A ilhota afunda junto com a ilha vencida quando ele chega na próxima.
// Só existe uma ilhota, reaproveitada a cada ilha vencida (sempre tropical: um oásis verde,
// mesmo entre as vulcânicas). A entrada dela fica no +z do grupo (o arquipélago gira o grupo
// para a entrada olhar para a ilha de onde sai a passagem).
import * as THREE from 'three';
import { criarModeloDaIlhota } from './ilhas.js';
import { criarBananeira } from './bananeira.js';

// ===== Valores para ajustar testando =====
// Bananeiras: [x, z, giro] em volta do meio (a entrada, +z, fica livre)
const LUGARES_DAS_BANANEIRAS = [[-1.5, -1.0, 0.8], [1.6, -0.4, 3.9]];
// ========================================

// Devolve { grupo, solidosLocais, cachos }: os sólidos sem o giro (o arquipélago gira e soma a
// posição da ilhota); cachos: as bananas, que voltam cheias toda vez que a ilhota sobe.
export function criarIlhota(paleta, opcoes) {
  const grupo = new THREE.Group();
  grupo.add(criarModeloDaIlhota(paleta, opcoes));
  const solidosLocais = [];
  for (const [x, z, giro] of LUGARES_DAS_BANANEIRAS) {
    const bananeira = criarBananeira(opcoes, x, z, giro);
    grupo.add(bananeira.grupo);
    solidosLocais.push(bananeira.solidoLocal);
  }
  return { grupo, solidosLocais, cachos: solidosLocais.map((solido) => solido.cacho) };
}
