// Junta retângulos com cor numa malha só: o convés do navio (navio.js) e a sala de debug (salaDeDebug.js)
import * as THREE from 'three';

export class Malha {
  constructor() { this.pontos = []; this.cores = []; }

  quadro(a, b, c, d, cor, luz = 1) {
    this.pontos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) this.cores.push(cor.r * luz, cor.g * luz, cor.b * luz);
  }

  // Deitado, de (x0, z0) a (x1, z1)
  chao(x0, z0, x1, z1, y, cor, luz) {
    this.quadro([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], cor, luz);
  }

  // Em pé, olhando para (paraX, paraZ), no meio de um dos lados: metade é meia largura
  parede(x, z, paraX, paraZ, metade, embaixo, emCima, cor, luz) {
    const [aX, aZ, bX, bZ] = [x - paraZ * metade, z + paraX * metade, x + paraZ * metade, z - paraX * metade];
    this.quadro([aX, emCima, aZ], [aX, embaixo, aZ], [bX, embaixo, bZ], [bX, emCima, bZ], cor, luz);
  }

  escrever(geometria) {
    geometria.dispose(); // solta da placa de vídeo o desenho de antes
    geometria.deleteAttribute('normal');
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(this.pontos, 3));
    geometria.setAttribute('color', new THREE.Float32BufferAttribute(this.cores, 3));
    geometria.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.pontos.length / 3) * 2), 2));
    geometria.computeVertexNormals();
  }
}
