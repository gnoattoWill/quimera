// Os desenhos dos prêmios (versão 1.1.5): moeda, concha, coração, estouro, cura, bolha e estrela. São desenhados em código, uma vez
// só, e servem à placa das ilhas (placaDaEscolha.js) e às telas: "publicarIcones" os entrega ao CSS como
// variáveis (--icone-moedas...), que a classe .iconeDePremio usa (css/estilo.css).
const CONTORNO = '#4a2612';

const tracarEstrela = (lapis, pontas, fora, dentro) => () => {
  for (let i = 0; i < pontas * 2; i++) {
    const raio = i % 2 ? dentro : fora;
    const angulo = (i / pontas) * Math.PI - Math.PI / 2;
    lapis[i ? 'lineTo' : 'moveTo'](Math.cos(angulo) * raio, Math.sin(angulo) * raio);
  }
};

// Cada um pinta em volta do (0, 0), com raio 1
const DESENHOS = {
  moedas(lapis) {
    pintarForma(lapis, '#f5b52a', () => lapis.arc(0, 0, 0.86, 0, Math.PI * 2));
    pintarForma(lapis, '#ffdc62', () => lapis.arc(0, 0, 0.56, 0, Math.PI * 2), 0.09);
    pintarForma(lapis, '#ffffff', () => lapis.ellipse(-0.3, -0.36, 0.17, 0.09, -0.8, 0, Math.PI * 2), 0);
  },
  // Leque com as canaletas
  conchas(lapis) {
    pintarForma(lapis, '#e79ab4', () => lapis.rect(-0.3, 0.52, 0.6, 0.32));
    pintarForma(lapis, '#ffc9d8', () => {
      lapis.moveTo(-0.24, 0.74);
      lapis.lineTo(-0.9, 0.02);
      for (let i = 0; i < 5; i++) {
        const de = Math.PI + (i / 5) * Math.PI;
        const ate = de + Math.PI / 5;
        lapis.quadraticCurveTo(Math.cos(de + Math.PI / 10) * 1.06, Math.sin(de + Math.PI / 10) * 1.0, Math.cos(ate) * 0.9, Math.sin(ate) * 0.8 + 0.02);
      }
      lapis.lineTo(0.24, 0.74);
    });
    lapis.lineWidth = 0.08;
    for (const lado of [-0.5, 0, 0.5]) {
      lapis.beginPath();
      lapis.moveTo(lado * 0.3, 0.6);
      lapis.lineTo(lado, -0.45 + Math.abs(lado) * 0.25);
      lapis.stroke();
    }
  },
  vida(lapis) {
    pintarForma(lapis, '#ff5b6e', () => {
      lapis.moveTo(0, 0.86);
      lapis.bezierCurveTo(-1.35, -0.08, -0.72, -1.12, 0, -0.42);
      lapis.bezierCurveTo(0.72, -1.12, 1.35, -0.08, 0, 0.86);
    });
    pintarForma(lapis, '#ffffff', () => lapis.ellipse(-0.42, -0.36, 0.16, 0.1, -0.7, 0, Math.PI * 2), 0);
  },
  // Estouro de golpe
  forca(lapis) {
    pintarForma(lapis, '#ff7a2e', tracarEstrela(lapis, 8, 0.95, 0.56));
    pintarForma(lapis, '#ffe58a', tracarEstrela(lapis, 8, 0.5, 0.28), 0);
  },
  cura(lapis) {
    pintarForma(lapis, '#4fc46a', () => {
      const cantos = [[-0.28, -0.84], [0.28, -0.84], [0.28, -0.28], [0.84, -0.28], [0.84, 0.28], [0.28, 0.28], [0.28, 0.84], [-0.28, 0.84], [-0.28, 0.28], [-0.84, 0.28], [-0.84, -0.28], [-0.28, -0.28]];
      cantos.forEach(([x, y], i) => lapis[i ? 'lineTo' : 'moveTo'](x, y));
    });
  },
  // Só do aviso das conquistas (marcos.js)
  conquista(lapis) {
    pintarForma(lapis, '#ffdc62', tracarEstrela(lapis, 5, 0.95, 0.44));
  },
  bolha(lapis) {
    pintarForma(lapis, '#9fe3ff', () => lapis.arc(0, 0, 0.84, 0, Math.PI * 2));
    pintarForma(lapis, '#ffffff', () => lapis.ellipse(-0.32, -0.38, 0.24, 0.13, -0.8, 0, Math.PI * 2), 0);
  },
};
DESENHOS.tesouro = DESENHOS.moedas;

function pintarForma(lapis, cor, tracar, contorno = 0.15) {
  lapis.beginPath();
  tracar();
  lapis.closePath();
  lapis.fillStyle = cor;
  lapis.fill();
  if (contorno === 0) return;
  lapis.lineWidth = contorno;
  lapis.stroke();
}

// x, y: o meio, em pixels da tela de desenho
export function desenharIcone(lapis, id, x, y, tamanho) {
  lapis.save();
  lapis.translate(x, y);
  lapis.scale(tamanho / 2, tamanho / 2);
  lapis.strokeStyle = CONTORNO;
  lapis.lineJoin = 'round';
  lapis.lineCap = 'round';
  DESENHOS[id](lapis);
  lapis.restore();
}

const TAMANHO_NA_PAGINA = 96; // pixels: nítido até 48 px na tela
export function publicarIcones() {
  for (const id of Object.keys(DESENHOS)) {
    const tela = document.createElement('canvas');
    tela.width = tela.height = TAMANHO_NA_PAGINA;
    desenharIcone(tela.getContext('2d'), id, TAMANHO_NA_PAGINA / 2, TAMANHO_NA_PAGINA / 2, TAMANHO_NA_PAGINA * 0.94);
    document.documentElement.style.setProperty('--icone-' + id, 'url(' + tela.toDataURL() + ')');
  }
}
// <i> com o desenho, para pôr na página
export function criarIcone(id) {
  const icone = document.createElement('i');
  trocarIcone(icone, id);
  return icone;
}
export function trocarIcone(icone, id) {
  icone.className = 'iconeDePremio';
  icone.style.backgroundImage = 'var(--icone-' + id + ')';
}
