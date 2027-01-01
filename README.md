# Jogo de Orixás · Encruzilhada

[**Jogar no navegador**](https://renbatista.github.io/jogo-orixas-web/)

A Encruzilhada é uma **zona segura**. A praça e os caminhos até as saídas ficam em um mapa próprio, sem combate, perseguição ou dano. Os combates acontecem dentro das fases, com câmera inclinada fixa. A cena usa os materiais Poly Haven e o HDRI da fase 1. A fala do guardião é provisória e aguarda validação de Renan.

## Rodar

Na raiz do repositório, com Python 3, execute `python3 -m http.server 3000 --bind 127.0.0.1` ou `npm start`. Abra http://127.0.0.1:3000/ em um navegador com WebGL 2. Os módulos precisam de HTTP. Three.js e os materiais estão no próprio site.

## Jogar

- Avance na introdução com Enter, clique ou toque. Caminhe com WASD, setas ou o joystick virtual. No celular, a orientação horizontal mostra mais do mapa. O modo leve reduz vegetação, resolução e sombras.
- Dentro de uma fase, use Espaço, J ou **Atacar** perto de um constructo. O golpe mira o mais próximo, salvo quando você já está de frente para um objeto que pode cortar. O círculo alaranjado antecipa o ataque inimigo. Saia da área ou interrompa o golpe com um empurrão.
- Aproxime-se do pedestal no centro da praça. Use Espaço, J ou **Pegar espada** para receber a espada de Ogum e o corte. Siga pelos trilhos a noroeste. Use **Entrar**, Espaço ou J na saída aberta. Na [Estrada de Ogum](docs/fase-1-ogum.md), o corte libera a cancela. A seta guia pelas sete áreas até o portão selado do chefe. No mirante da Estrada alta, use **Olhar** para ver a subida e mova-se para voltar.
- Nos trilhos, enfrente os menores um por vez. No pátio, vença três ondas para abrir os portões. O Constructo Maior bloqueia a arena do ramal. Saia do círculo de ataque antes que o anel interno alcance a borda. Para abrir o atalho lateral, siga a corrente que sustenta o contrapeso. Derrote o Constructo Maior para abrir o portão do Ferreiro de Ferrugem.
- Na forja da estrada, use **Pegar carvão** perto da pilha e caminhe até a boca da forja. Corte a corrente do fole e use **Bombear** para manter o indicador no verde por três segundos. Espaço e J também executam essas ações.
- No ramal, passe entre os balanços ou use o terceiro golpe para cortar os elos altos. Na Estrada alta, atraia os inimigos para baixo da carga e corte o suporte rachado. Contorne as caixas caídas pelos lados.
- Na arena do Ferreiro, saia do círculo do martelo e da onda. Afaste-se da corrente ou proteja-se atrás de um fole. Quando o chefe se blindar, corte os elos dos dois foles. Na última fase, espere a segunda martelada antes de contra-atacar.
- A vitória restaura a conexão com Ogum, abre a loja e libera o caminho de Oxóssi. As ferramentas na arena são cenário.
- Para retornar à praça, use **Voltar**, Espaço ou J no início da fase, ao sul da ponte. As outras saídas do hub perdem a cancela e a névoa conforme as conexões são restauradas.
- Com a espada em combate, use **Atacar**, Espaço ou J em sequência para encadear os três golpes.
- A forja acesa fica a oeste da praça. Consulte nela o nível da espada. A loja a leste abre quando você restaura a conexão com Ogum. Aprimoramentos e estoque ainda não estão disponíveis. Os dois terrenos ao sul estão reservados para novos lugares.
- As demais fases compartilham um trecho de teste. Derrotar o constructo da fase restaura a conexão local. Nessas fases, cair em combate leva de volta à encruzilhada com vida cheia e o progresso conquistado.

## Save local

A chave `jogo-orixas-save` guarda a posição, a vida, os poderes, as conexões, o nível da espada e a lista de desbloqueios. Ao carregar uma partida da versão 2, o jogo preserva o progresso e os locais válidos, inicia a espada no nível 1 e grava a versão 3 com a lista de desbloqueios vazia. Os checkpoints da roça, da forja apagada e do portão curam ao se aproximar. O save v3 guarda o último checkpoint de Ogum, a derrota do mini-chefe, a abertura do atalho, as etapas concluídas da forja e as armadilhas cortadas. A carga caída permanece até a próxima visita ou recarga. Morrer na luta final devolve o protagonista ao checkpoint do portão. Recarregar durante a luta reinicia o Ferreiro com os dois foles ativos. A conexão salva com Ogum impede que ele renasça. Antes da vitória, os inimigos comuns voltam ao reentrar na fase ou recarregar a página. Em caso de morte ou posição inválida na estrada, a partida retorna ao checkpoint ou à entrada da fase. Fora de Ogum, a recuperação de posições inválidas continua ao sul da praça. O jogo grava durante o deslocamento, ao parar, ao mudar de mapa ou de progresso e ao sair da página. O save da cena antiga só continha coordenadas de outro mapa. Na primeira visita ao hub, a introdução abre e o novo formato passa a valer ao iniciar a jornada. Se o armazenamento estiver bloqueado, a partida dura até sair da página.

**Novo jogo** fica abaixo do botão de tela cheia. A confirmação pausa a partida. Use **Cancelar** ou Esc para voltar sem apagar o save. **Apagar e recomeçar** remove o progresso local e recarrega o prólogo sem poderes nem conexões.

Para conferir o prólogo sem perder uma partida salva, abra o jogo em janela privada.

## Testes

Com Node.js 22 ou superior, rode `npm test` ou `node --test tests/*.test.js`. A suíte cobre movimento, isolamento da zona segura, acessibilidade das rotas, bloqueio por poder, forja, animações em oito direções, impactos do combo, perseguição, dano, morte, restauração de conexões e leitura e gravação do save.

## Atualizar materiais do Poly Haven

As fontes CC0 estão listadas em [CREDITOS.md](CREDITOS.md). Para importar o conjunto 1k em uma máquina com acesso ao Poly Haven, use os comandos abaixo na raiz do repositório.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install Pillow
.venv/bin/python scripts/polyhaven.py
```

O importador confere cada download com o catálogo, converte as texturas de cor, normal OpenGL e rugosidade para WebP e mantém a iluminação em HDR. Após receber o conjunto completo, ativa o modo local no manifesto. Execute `.venv/bin/python scripts/polyhaven.py --verificar` para conferir os 18 mapas Poly Haven e a resolução do HDRI.

## GitHub Pages

O [jogo publicado](https://renbatista.github.io/jogo-orixas-web/) usa a raiz da branch `main` como origem no GitHub Pages. Os caminhos são relativos.
