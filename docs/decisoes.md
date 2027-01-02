# Decisões fechadas

- 30/12/2026: In the Game encerrado e congelado (tag in-the-game-congelado-2026-12-30 em renbatista/in-the-game-web). Este repo é o jogo novo.
- 30/12/2026: premissa aprovada — filho de santo escolhido, corrupção que fecha caminhos e afasta os orixás, entidades como ajudantes/provadores, prólogo na encruzilhada com Exu, fase 1 de Ogum (estrada fechada por ferrugem viva, forja apagada, poder de corte).
- 30/12/2026: sem estilo toon. Rota C misturada escolhida: mundo 3D PBR Poly Haven, personagens/entidades em sprite pixel art detalhado, câmera inclinada fixa estilo Octopath.
- 30/12/2026: alinhamento Jorge (planejador/QA) / Antigravity (visual e cena) / Codex (código e sistemas) aprovado por Renan. Detalhe no AGENTS.md.
- Fundamento religioso e itan: validação de Renan, ninguém inventa.

## Hub jogável · decisões de Renan após a fase 1

- O mundo passa a ser semiaberto e interligado. A encruzilhada liga os domínios em um mapa contínuo. O combate acontece em tempo real no próprio mapa.
- A câmera inclinada fixa mostra uma área maior para leitura da batalha. Mantêm-se a ambientação aprovada da rota C, os materiais Poly Haven e os personagens em pixel art 16 bits. O conceito do hub orienta a distribuição dos marcos. O acabamento da cena fica com Antigravity.
- Durante a raspagem de iniciação, a conexão não acontece. Uma ruptura leva a consciência do protagonista ao hub. A introdução é simbólica, sem detalhar nem transformar o rito em minijogo. A fala do guardião fica sujeita à validação de Renan.
- O protagonista adulto usa roupa branca e fio de contas. Começa desarmado. O corte permite passar pela cancela de ferrugem.
- A corrupção fecha os caminhos. Os constructos de ferrugem são adversários. As entidades ajudam e provam o protagonista. Um chefe representa a manifestação da corrupção.
- 30/12/2026: Poly Haven (CC0 — `forest_ground_04`, `stony_dirt_path`, `rustic_stone_wall_02`, `rusty_metal_02`, `dark_wooden_planks`, `bark_brown_01` em WebP 1k e HDRI `sunset_forest`) é o conjunto definitivo de materiais do mundo 3D. A alternância A/B e as 12 texturas geradas substituídas (`mata`, `terra`, `pedra`, `ferro`, `madeira`, `casca` e seus mapas `-n`) foram removidas. `assets/texturas/folhas.webp` permanece enquanto não há textura Poly Haven de folhagem no repositório.

## Protagonista com a espada de Ogum

Renan aprovou os dois conjuntos de sprites do Agent Sprite Forge. O protagonista caminha em oito direções. Ao obter o corte, o corpo inteiro muda para a postura com espada. A guarda baixa tem respiração e o combo em quatro direções encadeia um corte horizontal, um diagonal de volta e um vertical com as duas mãos. A espada faz parte de cada pose.

## 31/12/2026 — Decisões de Renan sobre a ordem das fases, poderes, limites da espada e paletas

- [Ordem das 9 fases](ordem-das-fases.md) — Após o prólogo com Exu na encruzilhada, a conexão principal segue três atos, de Ogum a Oxalá. A ordem permite explorar e revisitar áreas anteriores com novos poderes.
- Em 31/12/2026, Renan aprovou os [poderes por fase](ordem-das-fases.md#poderes-por-fase) e o princípio dos [limites progressivos da espada de Ogum](ordem-das-fases.md#limites-da-espada-de-ogum).
- [Paletas dos 9 orixás](paletas.md) — As cores aprovadas orientam cenário, roupa, contas, efeitos e interface de cada fase. As tabelas registram os códigos hexadecimais e as restrições de uso na leitura escolhida para o jogo.

## 31/12/2026 — Espada de Ogum e serviços da encruzilhada

Renan substituiu a aquisição da espada no fim do ramal da Estrada de Ogum. Ao chegar ao hub, o protagonista pega a espada no pedestal central e recebe o corte. A cancela ainda exige esse poder. A antiga forja permanece apagada como marco da estrada.

A forja acesa no hub serve para aprimorar equipamentos adquiridos. Da encruzilhada saem os caminhos das fases. Há dois lotes para futuros desbloqueios e uma loja que abre após restaurar a conexão com Ogum. O aprimoramento efetivo e o estoque ficam para depois.

## Encruzilhada como zona segura

A praça, os serviços e os acessos às fases ficam em um mapa próprio. Não há combate nem dano na encruzilhada. Constructos só aparecem dentro das fases e nunca acompanham o protagonista no retorno. A saída noroeste começa aberta. A cancela que exige corte fica dentro da Estrada de Ogum. As demais saídas têm cancela e névoa até a restauração das conexões correspondentes.

## 31/12/2026 — Fase 1 de Ogum, Estrada e Forja

Renan aprovou o [plano em seis fatias](fase-1-ogum.md). São sete áreas em laço, um atalho, três checkpoints e uma arena para o Ferreiro de Ferrugem. A primeira travessia até o chefe deve levar de 15 a 20 minutos com o conteúdo completo. A conexão com Ogum passa a depender da vitória sobre o chefe. A cancela inicial exige apenas o corte.

## Fluidez do protagonista — etapa 1

As folhas atuais continuam em uso, sem interpolação de imagens. A guarda volta antes do fim de cada ato, mantendo as janelas de combate. A respiração, o peso do golpe e o recuo de dano são visuais. O corte desacelera dentro do avanço previsto e deixa um rastro breve nos dois quadros rápidos. A caminhada acelera em 100 ms e freia em 120 ms. A fase do passo acompanha a distância percorrida e fica suspensa em repouso. A velocidade fica fora do save v3.

## Fluidez do protagonista — etapa 2

O combo da espada de Ogum passa a 6 quadros por ato nas 5 direções desenhadas (`protagonista-espada-combo-5dir.png`, 18 colunas × 5 linhas, impactos nos quadros locais 2 — globais 2, 8 e 14 — mantendo durações, encadeamento, avanço e dano), com rastro fantasma e avanço nos quadros locais 2 e 3 e quadro local 5 de retorno à guarda antes da `janelaExtra`. A caminhada armada passa a 8 quadros nas 5 direções (`protagonista-espada-andando-5dir.png`, 8 × 5, `2,47` quadros/m e `4` quadros/apoio), preservando a cadência anterior e convertendo a fase para os 6 quadros do andando desarmado. O dano passa a 3 quadros por direção nas 4 direções (`protagonista-dano-4dir.png`, 3 × 4: impacto, recuo e volta dentro dos `0,26 s`, mantendo o recuo procedural).

## Balanceamento da fase de Ogum no PC

A curva ensina aproximação nos Trilhos, introduz um golpe que precisa ser evitado ainda no segundo duelo e combina as duas lições no Pátio. O Ramal cobra repetição da esquiva e do contra-ataque. A Estrada alta mistura dois sentinelas com um autômato. A recuperação do Ferreiro é a principal oportunidade de dano. Os foles e a martelada dupla mudam o que o jogador precisa fazer em cada fase.

| Inimigo de Ogum | Vida | Dano | Velocidade (m/s) | Alcance / perseguição (m) | Preparo / recuperação (s) |
| --- | ---: | ---: | ---: | --- | --- |
| Constructo menor | 42 → 70 | 10 → 12 | 3,60 → 3,80 | 1,80 / 14 → 2,00 / 14 | 0,48 / 0,95 → 0,64 / 1,15 |
| Sentinela, variante do menor | 42 → 105 | 10 → 12 | 3,60 → 3,80 | 1,80 / 14 → 3,05 / 14 | 0,48 / 0,95 → 1,05 / 1,85 |
| Autômato de forja | 150 → 205 | 32 → 21 | 1,55 → 1,95 | 3,00 / 14 → 3,50 / 16 | 1,50 / 1,90 → 1,40 / 2,15 |
| Constructo Maior | 320 → 370 | 25 → 19 | 2,65 → 3,00 | 2,70 / 14 → 3,65 / 16 | 0,95 / 1,35 → 1,25 / 2,05 |
| Menor de reforço na arena | 42 → 42 | 10 → 9 | 3,60 → 3,60 | 1,80 m / arena → 1,80 m / arena | 0,48 / 0,95 → 0,65 / 1,40 |

O sentinela, o autômato e o Maior sustentam o preparo mesmo se receberem um corte, desde que sobrevivam. Ficam no lugar durante a recuperação. As ondas mantêm suas quantidades e posições. No Pátio, a primeira reúne dois menores. A segunda junta um menor e dois sentinelas. A terceira junta um menor, um sentinela e um autômato. O Ramal continua sendo um duelo com o Maior. O menor solto pela corrente frouxa segue os valores do menor comum.

| Ferreiro | Antes | Depois |
| --- | --- | --- |
| Vida e limiares | 900, transições em 585 e 270 | 800, transições em 520 e 240 |
| Velocidade e distância de início do ataque | 2,60 m/s, 3,75 na fase 3, alcance de 4,50 m | 2,45 m/s, 3,10 na fase 3, alcance de 4,25 m |
| Martelo, fases 1 e 2 | 30 de dano, 1,80 s de preparo, 2,45 s de recuperação, raio de 2,30 m | 19 de dano, 1,95 s de preparo, 3,00 s de recuperação, raio de 2,30 m |
| Onda do martelo | 12 de dano, 0,72 s, raio final de 4,70 m | 8 de dano, 0,85 s, raio final de 4,40 m |
| Corrente | 18 de dano, 1,90 s de preparo, 2,25 s de recuperação, raios de 5,60 e 6,70 m | 13 de dano, 2,05 s de preparo, 2,85 s de recuperação, raios de 4,80 e 5,40 m |
| Fase 2, blindagem | Cada golpe tirava 1–2 de vida até apagar os dois foles | Mesmo limite. Apagar o segundo fole interrompe o ataque e abre 3,00 s para atacar o núcleo |
| Fase 3, martelada dupla | Preparos de 1,55 e 1,30 s, intervalo de 0,80 s | Preparos de 1,85 e 1,60 s, intervalo de 0,90 s. A abertura completa vem após a segunda martelada |
| Dano do combo recebido fora da blindagem | 9% na guarda, 29% nas pausas | 20% na guarda, 75% na recuperação completa |

### Verificação da curva

O [simulador](../scripts/simular-ogum.mjs) usa o combate, os controles por quadro e as colisões reais a 60 Hz. Cada perfil rodou três vezes por encontro, com pequenas variações de posição e reação de 200–300 ms no perfil com esquiva. Cada encontro começa com 100 de vida. Ambos os perfis encadeiam o combo e resolvem os foles. O perfil que só ataca se aproxima dos alvos e ignora as marcas. Os ensaios do Pátio e da Estrada alta medem os inimigos antes dos mecanismos opcionais. A referência anterior é o commit 69bb620.

| Encontro | Dano recebido antes, só ataque / com esquiva | Dano recebido depois, só ataque / com esquiva |
| --- | --- | --- |
| Trilhos 1 | 0 / 0 | 0 / 0 |
| Trilhos 2 | 0 / 0 | 12 / 0–12 |
| Pátio, três ondas | 0 / 0 | 57 / 36 |
| Ramal | 0 / 0 | 38 / 0 |
| Estrada alta | 0 / 0 | 33 / 0–12 |
| Ferreiro | 100, três mortes na fase 1 / 30–98 | 80 / 18–27, ambos com três vitórias |

Nos duelos a 2,8 m, o tempo do primeiro comando até a morte do alvo foi de 0,45 → 0,80 s para o menor, 0,45 → 1,48 s para o sentinela, 2,13 → 2,82 s para o autômato e 4,45 → 5,48 s para o Maior. O perfil com esquiva levou 49,4–49,7 s do checkpoint à vitória no Ferreiro, contra 115,7–130,7 s antes. As três fases duraram cerca de 11, 23 e 14 s. O perfil sem esquiva venceu em 38,1–38,4 s com 20 de vida sobrando.

Com 100 de vida, o jogador sobrevive a cinco impactos de martelo, sete varreduras ou doze ondas isoladas. Em impactos de 19, 13 e 8, por exemplo, perder um ataque de cada tipo custa 40 de vida. Esse orçamento permite repetir erros, mas perder o padrão duplo inteiro custa até 38. Os números descrevem a simulação. O julgamento da sensação e das tentativas de aprendizado fica para o teste humano no PC.
