// Partes do corpo do chefe (GDD 12.1): cada golpe acerta uma parte, escolhida pelo lado de onde
// o golpe veio (frente = cabeça, lados = pata daquele lado, trás = rabo).
// - Cada parte junta o dano que levou. (O tropeço a cada tanto de dano saiu na versão 0.20.1,
//   decisão do dono: o chefe não cambaleia mais com os golpes.)
// - Com dano suficiente (e, se a parte pedir, do tipo certo), a parte QUEBRA, uma vez só:
//   muda a aparência do chefe e rende uma parte a mais no fim da luta.
//
// Os números ficam nas regras de cada chefe (topo do chefes.js); aqui só a lógica.

// nomesDasPartes: lista de nomes ('cabeca', 'pataDireita', ...)
export function criarPartesDoCorpo(nomesDasPartes) {
  const partes = {};
  for (const nome of nomesDasPartes) partes[nome] = { danoParaQuebrar: 0, estaQuebrada: false };
  return partes;
}

export function reiniciarPartesDoCorpo(partes) {
  for (const parte of Object.values(partes)) {
    parte.danoParaQuebrar = 0;
    parte.estaQuebrada = false;
  }
}

export function contarPartesQuebradas(partes) {
  return Object.values(partes).filter((parte) => parte.estaQuebrada).length;
}

// Qual parte o golpe acertou. frenteX/frenteZ: para onde o golpe vai (do atacante para o chefe).
// anguloDoChefe: para onde ele olha (0 = +z). cossenoDaFrente / cossenoDeTras: limites das zonas.
export function acharParteAtingida(anguloDoChefe, frenteX, frenteZ, cossenoDaFrente, cossenoDeTras) {
  // Direção do chefe até o atacante: o contrário da direção do golpe
  const tamanho = Math.hypot(frenteX, frenteZ) || 1;
  const ateOAtacanteX = -frenteX / tamanho;
  const ateOAtacanteZ = -frenteZ / tamanho;
  const naFrente = ateOAtacanteX * Math.sin(anguloDoChefe) + ateOAtacanteZ * Math.cos(anguloDoChefe);
  if (naFrente >= cossenoDaFrente) return 'cabeca';
  if (naFrente <= cossenoDeTras) return 'rabo';
  // Lado direito do chefe, no mundo: (-cos, sen) do ângulo
  const paraADireita = -ateOAtacanteX * Math.cos(anguloDoChefe) + ateOAtacanteZ * Math.sin(anguloDoChefe);
  return paraADireita > 0 ? 'pataDireita' : 'pataEsquerda';
}

// Soma o dano na parte. Devolve true se ela quebrou agora.
// regrasDaParte: { danoParaQuebrar, tipoQueQuebra (opcional: só esse tipo de dano conta para quebrar) }
export function registrarDanoNaParte(parte, dano, tipoDeDano, regrasDaParte) {
  const contaParaQuebrar = !regrasDaParte.tipoQueQuebra || regrasDaParte.tipoQueQuebra === tipoDeDano;
  if (!parte.estaQuebrada && contaParaQuebrar) {
    parte.danoParaQuebrar += dano;
    if (parte.danoParaQuebrar >= regrasDaParte.danoParaQuebrar) {
      parte.estaQuebrada = true;
      return true;
    }
  }
  return false;
}
