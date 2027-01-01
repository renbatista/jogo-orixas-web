# Fase 1 de Ogum — Estrada e Forja

Renan aprovou o plano em 31/12/2026. A meta para a primeira travessia completa é de **15 a 20 minutos até o chefe**, incluindo encontros, exploração e puzzles. A caminhada sem esses conteúdos serve de referência para o balanceamento.

## Percurso

| Área | Marcos e passagem |
| --- | --- |
| 1. Cancela de ferrugem | A entrada também dá acesso ao hub. A cancela exige o corte da espada obtida na praça. |
| 2. Estrada dos trilhos | Trilhos enterrados, vagão tombado e bordas de mata. |
| 3. Roça sem ferramentas | Canteiros, cercas, reserva para o NPC e primeiro checkpoint. |
| 4. Pátio das ferramentas possuídas | Portão principal aberto, corrente e contrapeso. O portão lateral fecha o atalho de volta à roça até existir o desbloqueio `atalho-ogum`. |
| 5. Forja apagada | Antiga forja, carvão, fole e segundo checkpoint. |
| 6. Ramal das correntes | Trilhos estreitos, correntes suspensas e recinto do mini-chefe. |
| 7. Estrada alta | Subida, suporte de carga e terceiro checkpoint diante do portão selado. |

Depois do portão fica a arena circular com trilhos e dois foles. O **Ferreiro de Ferrugem** é uma manifestação da corrupção. O combate tem três fases. A vitória restaura a conexão com Ogum. Atravessar a cancela inicial não concede a conexão.

## Recompensas e retorno

A conexão restaurada libera a loja no hub e a saída para Oxóssi. A espada e o corte já pertencem ao protagonista desde a praça. Recompensas adicionais ficam para a fatia 5, sem itens, quantidades ou custos definidos neste resumo. O retorno ao hub é pela entrada da estrada. Dentro da fase, a morte devolve o protagonista com vida cheia ao último checkpoint ativo ou à entrada.

## Fatias em ordem

1. **Entregue** — Mapa, colisões, atalho, checkpoints e retorno.
2. **Entregue** — Encontros.
3. **Entregue** — Puzzles de corte.
4. **Entregue** — Ferreiro de Ferrugem em três fases, profundidade e colisões.
5. NPC e recompensas.
6. Balanceamento com cronômetro.

## Medição da fatia 1

O teste percorre o eixo da estrada em XZ, da entrada até o limite de colisão do portão, com o poder de corte e o atalho fechado. São aproximadamente **465 m**, ou **1 min 26 s** a 5,4 m/s sem paradas. A volta segue a mesma estrada. O mirante na Estrada alta permite olhar o caminho de volta sem mudar a orientação dos controles.

A arena está construída atrás do portão selado. Na medição da primeira fatia não havia encontros nem forma de liberar o atalho. As posições reservadas para as fatias seguintes estão em [js/ogum.js](../js/ogum.js).

## Fatia 2 — Encontros

As três manifestações representam a corrupção. Os valores abaixo são os parâmetros iniciais de combate, sujeitos ao balanceamento da fatia 6.

| Tipo | Vida | Dano | Velocidade | Alcance | Preparo | Recuperação |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Constructo menor | 42 | 10 | 3,6 m/s | 1,8 m | 0,48 s | 0,95 s |
| Autômato de forja | 150 | 32 | 1,55 m/s | 3 m | 1,5 s | 1,9 s |
| Constructo Maior | 320 | 25 | 2,65 m/s | 2,7 m | 0,95 s | 1,35 s |

**Visual provisório.** O menor usa as folhas do Constructo Maior com 2,2 m de corpo e ferrugem clara. O autômato usa as mesmas folhas com 3,8 m e tom escuro de fuligem. Os arquivos, alturas e tons estão em `aparencias` em [js/sprites.js](../js/sprites.js). O mini-chefe mantém os 3,35 m do Constructo Maior e tem barra própria no HUD.

- **Trilhos.** O segundo menor desperta quando o primeiro cai ou o jogador passa 6 m além da origem do primeiro. Se os dois sobreviverem, só o do lado atual persegue.
- **Pátio.** A primeira onda tem dois menores, a segunda tem três e a última reúne dois menores e um autômato. Os portões principais reabrem ao fim das três ondas. Depois da luta, a corrente tensa libera o atalho ao ser cortada.
- **Ramal.** Os portões da arena fecham até a derrota do Constructo Maior.
- **Estrada alta.** Dois menores e um autômato guardam a carga. Um suporte rachado permite derrubar a carga sobre o grupo.

Os inimigos perseguem até 14 m dentro da própria área. O círculo externo marca o alcance do golpe. Quando o círculo interno o alcança, o ataque se resolve. Cancela, roça e forja ficam livres de inimigos.

### Retorno e save

Durante a visita, derrotados permanecem abatidos. A morte reinicia os encontros comuns a partir da área do checkpoint, inclusive. Sem checkpoint, o retorno é à entrada. As áreas anteriores conservam o progresso daquela visita.

Antes da vitória final, sair para o hub e reentrar ou recarregar a página reinicia os encontros comuns. A derrota do mini-chefe é permanente na partida e fica em `miniChefeOgumDerrotado` no save v3. Somente o booleano verdadeiro registra a vitória. Um save anterior sem esse campo continua válido. Inimigos não dão itens ou moeda e não restauram a conexão com Ogum.

## Fatia 3 — Puzzles de corte

A espada verifica distância e direção no instante do impacto, depois do avanço do corpo. Cada ato pode atingir os inimigos no arco e um único objeto cortável, o mais próximo. O botão de ação, Espaço e J continuam equivalentes.

- **Pátio.** Após a terceira onda, a corrente esticada fica imóvel na polia ligada ao contrapeso e ao portão lateral. As outras têm folga e balançam. Um erro libera um menor sem fechar a arena. A corrente se refaz depois da luta. O acerto grava `atalho-ogum` em `desbloqueios`.
- **Forja.** Carregar carvão reduz a velocidade para 58% e impede ataques. O carvão cai ao sofrer dano e volta à pilha se o jogador sair da área com ele. A entrega é automática. Depois do corte da trava, cada bombeada acrescenta 22 pontos e o fole perde 10 por segundo. Manter de 35 a 85 por três segundos junto ao fole reacende a forja. Sair da faixa zera apenas o tempo contínuo. Com a forja acesa, o checkpoint mantém a vida cheia durante toda a permanência nele. O ferro temperado fica para a fatia 5.
- **Ramal.** As três correntes param brevemente nos extremos. O contato empurra e tira até 6 pontos de vida, preservando o último ponto. Só o Ato 3 alcança o elo alto. Também é possível atravessar nos intervalos, em ambos os sentidos.
- **Estrada alta.** A carga esmaga os inimigos sob ela ao tocar o chão. Vira cobertura sólida com passagem pelos dois lados, inclusive após morrer. Volta ao alto quando os encontros comuns são recriados numa nova visita ou recarga.

O save v3 guarda em `puzzlesOgum` a etapa da forja (0 fria, 1 carvão entregue, 2 fole livre, 3 reacendida) e os identificadores das armadilhas cortadas. As etapas concluídas, os cortes permanentes e o atalho sobrevivem à morte, à saída e à recarga. O transporte em andamento e a pressão do fole são temporários. Partidas antigas sem esses campos começam com a forja fria e as armadilhas ativas. O caminho principal continua acessível sem resolver os puzzles. O portão do chefe permanece selado até a derrota do Constructo Maior.

## Fatia 4 — Ferreiro de Ferrugem

Depois de derrotar o Constructo Maior, atravesse o portão da Estrada alta. Ele se fecha atrás do protagonista. O Ferreiro é uma manifestação da corrupção com 900 de vida. O visual provisório usa o sprite do Constructo Maior a 4,6 m, com martelo, correntes e fornalha em 3D.

| Fase | Como enfrentar |
| --- | --- |
| Martelo e corrente, até 585 de vida | Saia da marca fixa e do alcance da onda. Para evitar a corrente, afaste-se ou use a lateral de um fole como abrigo. Ataque durante a recuperação. |
| Blindagem quente, até 270 | Cada corte causa 1 de dano com os dois foles ativos e 2 com um ativo. O primeiro elo cortado solta um menor. Só o segundo apaga a forja e libera o dano normal. A blindagem impede cair abaixo de 271 de vida. |
| Núcleo exposto, de 270 até a vitória | Entram dois menores uma vez. O Ferreiro acelera de 2,6 para 3,75 m/s. Cada martelada da dupla marca seu próprio alvo. A corrente alcança 6,7 m. |

| Ataque | Dano | Preparo e alcance |
| --- | ---: | --- |
| Martelo | 30 | 1,8 s e raio de 2,3 m. Na dupla, 1,55 s e 1,3 s. |
| Onda | 12 | Anel externo anunciado junto com o martelo. Expande até 4,7 m em 0,72 s. |
| Varredura | 18 | 1,9 s e raio de 5,6 m nas duas primeiras fases. |

Fora da blindagem, o Ferreiro recebe 9% do dano do corte enquanto se move ou prepara o ataque e 29% na janela de recuperação, com arredondamento. A meta de cerca de três minutos na primeira tentativa ainda precisa de cronometragem com jogadores.

Morrer devolve o protagonista ao checkpoint do portão. Os foles e o chefe reiniciam na tentativa seguinte. O save v3 usa a própria entrada `ogum` em `conexoes` como marca única de vitória. A estrada fica livre de constructos, o metal perde o tom da ferrugem e a arena continua acessível, com ferramentas sem coleta. A loja e a saída de Oxóssi abrem na encruzilhada.

### Profundidade e passagem

Os sprites e os arcos usam como referência o plano vertical dos pés. As construções escrevem profundidade, e o recorte alfa preserva os vazios das folhas. Uma trama fixa suaviza apenas a parte do obstáculo que cobre o protagonista. As colisões usam as bases dos objetos e permitem deslizar ao longo das paredes. A câmera se afasta gradualmente na entrada da arena para enquadrar os avisos de ataque.
