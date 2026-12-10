# CLAUDE.md

## Sobre o projeto
- Nome: **Quimera**.
- Gênero: action RPG 3D, com modelos low poly.
- Orientação: sempre retrato (vertical). Interface e controles pensados para uso com uma mão quando possível.
- Jogo em JavaScript (HTML + CSS + JS), feito e testado só pelo celular.
- Objetivo final: publicar na Google Play como PWA empacotado pelo PWABuilder (.aab para a loja, .apk para teste).
- O dono testa o jogo pelo celular. Desde a versão 0.20.4 ele também tem um computador para modelar no **Blender** (modelos .glb, ver MODELAGEM.md seção 10): pode sugerir passos no Blender e no site do GitHub. Nada de Android Studio nem terminal local.

## Comunicação
- Responda sempre em português.
- Depois de escrever ou alterar código, explique:
  - o que o código faz;
  - por que escolheu essa abordagem;
  - como ele se liga ao resto do jogo.
- Use linguagem simples. Explique termos técnicos na primeira vez que aparecerem.
- Antes de mudanças grandes, diga o plano em poucas linhas e espere confirmação.

## Nomes no código
- Variáveis descritivas, que digam o que o valor representa: `vidaDoJogador`, `velocidadeDoInimigo`. Nunca `v`, `x`, `tmp`.
- Funções começam com verbo: `moverJogador`, `verificarColisao`, `desenharCenario`.
- Booleanos parecem perguntas: `estaPulando`, `jogoPausado`, `temMunicao`.
- Constantes em MAIÚSCULAS: `GRAVIDADE`, `LARGURA_DA_TELA`.
- Sem abreviações obscuras. Exceção: `i`, `j` em loops curtos.
- Comentários curtos em português nas partes que não forem óbvias.

## Celular primeiro
- Controles por toque (touch events ou pointer events). Nada que dependa de teclado ou mouse.
- Botões e áreas de toque com pelo menos 48px.
- O jogo deve se ajustar ao tamanho da tela e funcionar em telas pequenas.
- Orientação travada em retrato (`"orientation": "portrait"` no manifest).
- Evite zoom e rolagem acidentais durante o jogo.
- Desempenho: use `requestAnimationFrame`, evite criar objetos dentro do loop principal, mantenha imagens e sons leves.

## 3D
- **Siga o MODELAGEM.md em todo modelo 3D** (personagens, monstros, chefes e objetos). Ele manda sobre forma, cabelo, proporções, cor, estrutura para animação e orçamento de polígonos.
- Modelos low poly com poucos polígonos e texturas pequenas (ou só cores, sem textura).
- Reaproveite geometrias e materiais entre objetos iguais.
- Poucas luzes e sombras simples; limite a resolução de renderização em celulares fracos.
- Mire 30–60 FPS em celular intermediário.

## Testes
- O jogo é publicado no GitHub Pages para teste no navegador do celular.
- Mantenha tudo funcionando com caminhos relativos (ex.: `./img/jogador.png`), para rodar no GitHub Pages.
- Depois de cada mudança, diga exatamente o que testar no celular.

## Versão do jogo
- O canto da tela mostra a versão no formato **0.ETAPA.MERGES** (constante `VERSAO_DO_JOGO` em `js/principal.js`):
  - **ETAPA** = número da etapa atual do ROADMAP (a última marcada com [x]).
  - **MERGES** = quantos pull requests já foram juntados à `main` nessa etapa, **sem contar** o da própria etapa.
- Exemplos: o PR que faz a etapa 18 → `0.18.0`; o próximo PR (ajustes) → `0.18.1`, depois `0.18.2`... O PR que faz a etapa 19 volta para `0.19.0`.
- **Em todo pull request, atualize a versão** para o número que ela terá quando esse PR for juntado (conte os merges da etapa no `git log` da `main`).

## Entrega de cada tarefa
- Ao terminar qualquer tarefa: faça commit, push e abra um pull request para a `main`.
- Mande o link do pull request ao dono.
- Se já existir um pull request aberto para o mesmo ramo, o push já atualiza esse PR. Nesse caso, mande o link dele.

## PWA e publicação
- Manter `manifest.json` completo: nome, nome curto (até 12 caracteres), ícones 192px e 512px, cor de tema, `display: "fullscreen"` ou `"standalone"`, orientação.
- Manter um service worker que deixe o jogo funcionar offline.
- O ID do pacote (ex.: `io.github.usuario.quimera`) é permanente. Não mude depois de publicado.
- Lembrar o dono de guardar a chave de assinatura que vem no zip do PWABuilder. Sem ela não dá para publicar atualizações.
- A Google Play exige mirar uma versão recente do Android. Conferir se o pacote gerado atende antes de enviar.
- Conta pessoal nova na Google Play: teste fechado com 12 testadores por 14 dias seguidos antes do lançamento.

## Plano de trabalho
- As etapas do desenvolvimento estão no **ROADMAP.md**. Quando o dono pedir "a próxima etapa", faça só a primeira etapa não marcada, marque com [x] ao terminar e pare.

## Design do jogo
- Tudo sobre como o jogo funciona (telas, combate, missões, chefes, mapas) está no **GDD.md**. Leia a parte relevante antes de criar ou mudar uma mecânica.
- Se algo estiver marcado como [A DEFINIR], pergunte em vez de inventar.
- Quando uma decisão nova for tomada, atualize o GDD.md.

## Organização
- Separe o código em arquivos por assunto (ex.: `jogador.js`, `chefes.js`, `entrada.js`, `audio.js`).
- Use os nomes do jogo no código: `Tanque`, `Hub`, `Npc`, `Missao`, `Chefe`, `Mob`, `Arma`, `Bioma`.
- IA dos chefes como máquina de estados, um estado por função/objeto (ex.: `estadoPerseguindo`).
- Save no `localStorage` (ou IndexedDB se ficar grande), com número de versão para migrar saves antigos.
- **Three.js liberado** para o 3D. Outras bibliotecas: pergunte antes.
