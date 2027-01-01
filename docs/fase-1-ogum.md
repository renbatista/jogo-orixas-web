# Fase 1 de Ogum — Estrada e Forja

Renan aprovou o plano em 31/12/2026. A meta para a primeira travessia completa é de **15 a 20 minutos até o chefe**, incluindo encontros, exploração e puzzles. A caminhada sem esses conteúdos serve de referência para o balanceamento.

## Percurso

| Área | Marcos e passagem |
| --- | --- |
| 1. Cancela de ferrugem | A entrada também dá acesso ao hub. A cancela exige o corte da espada obtida na praça. |
| 2. Estrada dos trilhos | Trilhos enterrados, vagão tombado e bordas de mata. |
| 3. Roça sem ferramentas | Canteiros, cercas, reserva para o NPC e primeiro checkpoint. |
| 4. Pátio das ferramentas possuídas | Portão principal aberto, corrente e contrapeso. O portão lateral fecha o atalho de volta à roça até existir o desbloqueio `atalho-ogum`. |
| 5. Forja apagada | Antiga forja, carvão, espaço para o fole e segundo checkpoint. |
| 6. Ramal das correntes | Trilhos estreitos, correntes suspensas e recinto do mini-chefe. |
| 7. Estrada alta | Subida, suporte de carga e terceiro checkpoint diante do portão selado. |

Depois do portão fica a arena circular com trilhos e dois foles. O **Ferreiro de Ferrugem** é uma manifestação da corrupção. O combate terá três fases. A vitória restaurará a conexão com Ogum. Atravessar a cancela inicial não concede a conexão.

## Recompensas e retorno

A conexão restaurada libera a loja no hub e a saída para Oxóssi. A espada e o corte já pertencem ao protagonista desde a praça. Recompensas adicionais ficam para a fatia 5, sem itens, quantidades ou custos definidos neste resumo. O retorno ao hub é pela entrada da estrada. Dentro da fase, a morte devolve o protagonista com vida cheia ao último checkpoint ativo ou à entrada.

## Fatias em ordem

1. **Entregue** — Mapa, colisões, atalho, checkpoints e retorno.
2. **Entregue** — Encontros.
3. Puzzles de corte.
4. Chefe em três fases.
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
- **Pátio.** A primeira onda tem dois menores, a segunda tem três e a última reúne dois menores e um autômato. Os portões principais reabrem ao fim das três ondas. A corrente lateral segue fechada.
- **Ramal.** Os portões da arena fecham até a derrota do Constructo Maior.
- **Estrada alta.** Dois menores e um autômato guardam a carga. Os suportes continuam sólidos. A carga e as correntes ainda não têm mecânica de corte.

Os inimigos perseguem até 14 m dentro da própria área. O círculo externo marca o alcance do golpe. Quando o círculo interno o alcança, o ataque se resolve. Cancela, roça e forja ficam livres de inimigos.

### Retorno e save

Durante a visita, derrotados permanecem abatidos. A morte reinicia os encontros comuns a partir da área do checkpoint, inclusive. Sem checkpoint, o retorno é à entrada. As áreas anteriores conservam o progresso daquela visita.

Ao sair para o hub e reentrar, ou recarregar a página, os encontros comuns reiniciam. A derrota do mini-chefe é permanente na partida e fica em `miniChefeOgumDerrotado` no save v3. Somente o booleano verdadeiro registra a vitória. Um save anterior sem esse campo continua válido. Inimigos não dão itens ou moeda e não restauram a conexão com Ogum.
