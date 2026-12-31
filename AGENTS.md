# Alinhamento da equipe — Jogo de Orixás (nome provisório)

Data: 30/12/2026. Decisões fechadas por Renan.

## O jogo

- RPG de ação no navegador (Three.js), fases lineares por domínio de orixá.
- Protagonista: filho de santo escolhido, que sente uma corrupção afastando os orixás do mundo. A corrupção fecha caminhos; o objetivo é restaurar a ligação, não derrotar orixás.
- Entidades (Exu, povo de rua) são ajudantes e provadores, nunca vilões demonizados. Nada começa sem Exu: prólogo na encruzilhada.
- Fase 1 aprovada: Ogum, a estrada fechada por ferrugem viva, forja apagada, poder de corte que abre caminhos.
- Fundamento religioso e itan: quem valida é Renan. Ninguém inventa fundamento, paramenta ou ponto.

## Estilo fechado: rota C misturada

- Mundo 3D com texturas PBR Poly Haven (CC0) e luz cinematográfica (HDRI).
- Personagens e entidades em sprite pixel art detalhado (billboard).
- Câmera inclinada fixa estilo Octopath. Sem toon, sem câmera livre atrás do personagem.
- Protótipo de referência: espaço "Protótipo Pixel Art x 3D — Fase de Ogum", rota C.
- Assets Poly Haven já baixados: chão de mata, estrada de terra, pedra rústica, metal enferrujado, madeira escura, casca, HDRI sunset_forest. Crédito desde o primeiro uso.

## Repositórios

- Novo: renbatista/jogo-orixas-web (público). Branch padrão nasceu "master", renomear para "main" na fase 1.
- Antigo: renbatista/in-the-game-web congelado na tag in-the-game-congelado-2026-12-30. Somente leitura, fonte de migração. Nada se altera nele.
- Migração por sistema, extraindo e provando cada parte. Nunca copiar o index.html monolítico (6.937 linhas).
- Descartado na migração: loja, ouro, itens tech, classes, monstros genéricos (slime, goblin, demônio, troll), Vila da Padaria, Mestre Bento, premissa isekai.

## Papéis

### Jorge (planejador e QA)
- Planejamento, decisões registradas, protótipos de cena em Three.js para aprovação antes do asset final.
- Conceitos visuais e sprites de referência para Renan julgar vendo.
- QA: confere repo, commits e o publicado rodando antes de aprovar qualquer entrega. Relatório de agente não se aprova sem conferir.
- Escreve os prompts únicos para os executores, sempre dizendo o destino de cada um.
- Reporta gasto de cota a cada tarefa.

### Antigravity (visual e cena)
- Cena, iluminação, materiais PBR, composição do mundo 3D.
- Polimento visual de sprites e animação (o visual da animação; o sistema é do Codex).
- Trabalha sobre o conjunto aprovado no protótipo, sem inventar o aprovado.

### Codex (código e sistemas)
- Migração de sistemas (combate, câmera inclinada, controles, save, diálogo, testes).
- Integração no repo, testes de regressão, estrutura de pastas e Pages.
- Código modular em js/, nada de monolito novo.

### Renan (direção)
- Aprova rumo, estilo, fundamento religioso e cada conjunto antes de ir ao executor.
- Cola os prompts nos ambientes quando estiver pelo telefone.

## Regras de trabalho

1. Uma frente ativa por vez, um executor por tarefa. Nada de tarefa pingada: conjunto aprovado no teste, depois uma tarefa única.
2. Todo prompt diz explicitamente o destino (Antigravity ou Codex) e a ordem na fila.
3. Quem mexeu corrige o que quebrou; não empurra para outro executor.
4. Asset de terceiro só CC0/CC BY, licença conferida e crédito registrado desde o primeiro download. Nada NC/ND/SA.
5. Prova antes de chamar para testar: abrir o publicado, conferir render e interação, mostrar screenshot.
6. Performance alvo: computador; celular é teste rápido em modo leve.
7. Decisão fechada fica registrada nos docs do repo (docs/decisoes.md). Mudança de decisão passa por Renan.
   - [Ordem das 9 fases](docs/ordem-das-fases.md)
   - [Paletas dos 9 orixás](docs/paletas.md)
8. Gastar cota, crédito ou dinheiro só com aval de Renan, reportando o gasto.

## Ambientes (pendência de alinhamento)

- Antigravity remoto e Codex na nuvem hoje só enxergam o in-the-game-web.
- Criar projeto/ambiente novo para o jogo-orixas-web nos dois, liberando acesso só a esse repo.
- Fluxo pelo telefone: Renan cola o prompt, agente trabalha na nuvem com PC desligado e dá push; ao voltar ao PC, git pull antes de seguir.

## Fila inicial

1. Alinhamento (este documento vira AGENTS.md + docs/decisoes.md do repo novo).
2. Ambientes novos no Antigravity e no Codex apontando para jogo-orixas-web.
3. Fase 1 da migração (Codex): branch main, casca do repo, Pages, estrutura, cena mínima da rota C.
4. Sprite real do protagonista (Jorge gera referência, Renan aprova, Antigravity refina animação).
5. Fase de Ogum jogável sobre a base migrada.
