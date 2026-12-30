// A comemoração no fim da ilha (versão 1.3.0, pedido do dono): o chefe caiu no mar, e o macaquinho se vira para a
// câmera e dança, com o mar espirrando em volta e corações subindo. Depois a tela escurece, e ele volta ao hub. Um toque pula.
// Aqui ficam o tempo e o que acontece em cada hora; quem dança é dancas.js, a câmera é enquadrarComemoracao (camera.js), e quem chama é a tela de missão.
// ===== Valores para ajustar testando =====
const DURACAO = 4.2; // segundos
const CAMERA_CHEGA = 0.7; // segundos até ficar na frente dele
const ESPIRROS = [0.6, 1.1, 1.6, 2.1, 2.6, 3.1, 3.6]; // um de cada lado, no mar
const CORACOES = [0.9, 1.9, 2.9];
const TEMPO_PARA_PODER_PULAR = 0.4; // segundos: um toque de antes da cena não a pula
// ========================================

// acoes: { aoComecar(), espirrar(lado, vez), soltarCoracoes(), aoAcabar() }
export function criarComemoracaoDaIlha(acoes) {
  let tempo = -1; // >= 0: passando
  function acabar() {
    tempo = -1;
    acoes.aoAcabar();
  }
  return {
    estaAcontecendo: () => tempo >= 0,
    comecar() {
      tempo = 0;
      acoes.aoComecar();
    },
    esquecer() {
      tempo = -1;
    },
    pular() {
      if (tempo >= TEMPO_PARA_PODER_PULAR) acabar();
    },
    // 0 a 1: quanto a câmera já chegou perto
    medirAproximacao: () => (tempo < 0 ? 1 : Math.min(1, tempo / CAMERA_CHEGA)),
    atualizar(segundos) {
      const antes = tempo;
      tempo += segundos;
      const naHora = (instante) => antes < instante && tempo >= instante;
      ESPIRROS.forEach((instante, i) => {
        if (naHora(instante)) acoes.espirrar(i % 2 ? 1 : -1, i);
      });
      if (CORACOES.some(naHora)) acoes.soltarCoracoes();
      if (tempo >= DURACAO) acabar();
    },
  };
}
