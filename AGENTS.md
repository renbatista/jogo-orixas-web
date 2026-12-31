# Alinhamento da equipe — Jogo de Orixás (nome provisório)

Atualizado em 31/12/2026. Decisões fechadas por Renan.

## O jogo

- RPG de ação no navegador (Three.js) em um mundo semiaberto e interligado. A encruzilhada é o hub central que liga os domínios. As batalhas acontecem em tempo real no próprio mapa.
- A [ordem das 9 fases](docs/ordem-das-fases.md) orienta a conexão principal sem travar a exploração.
- **Ordem aprovada** — Prólogo com Exu, depois Ogum, Oxóssi, Oxum, Xangô, Iansã, Obaluaê, Iemanjá, Nanã e Oxalá.
- Protagonista: filho de santo escolhido, que sente uma corrupção afastando os orixás do mundo. A corrupção fecha caminhos; o objetivo é restaurar a ligação, não derrotar orixás.
- Durante a raspagem de iniciação, a conexão com o orixá não acontece. Uma ruptura empurra a consciência do protagonista para a encruzilhada. A introdução é simbólica, sem detalhar o rito nem transformá-lo em minijogo.
- O protagonista é adulto, tem barba curta, usa roupa branca e fio de contas e começa sem arma. Ao chegar, ele pega a espada de Ogum no centro da encruzilhada e recebe o corte.
- Entidades (Exu, povo de rua) são ajudantes e provadores, nunca vilões demonizados. Nada começa sem Exu: prólogo na encruzilhada.
- Em 31/12/2026, Renan definiu o hub como ponto de partida dos caminhos das fases, com a espada no pedestal central, uma forja para aprimorar equipamentos adquiridos e lugares desbloqueáveis como a loja. O corte abre a cancela de ferrugem viva. A antiga forja apagada é um marco da Estrada de Ogum.
- Fundamento religioso e itan: quem valida é Renan. Ninguém inventa fundamento, paramenta ou ponto.

## Estilo fechado: rota C misturada

- Mundo 3D com texturas PBR Poly Haven (CC0) e luz cinematográfica (HDRI).
- Personagens e entidades em sprite pixel art detalhado (billboard).
- Câmera inclinada fixa estilo Octopath, mais afastada para facilitar a leitura da batalha. Sem toon, sem câmera livre atrás do personagem.
- Protótipo de referência: espaço "Protótipo Pixel Art x 3D — Fase de Ogum", rota C.
- O conjunto definitivo do Poly Haven inclui chão de mata, estrada de terra, pedra rústica, metal enferrujado, madeira escura, casca e o HDRI `sunset_forest`. A alternância A/B com texturas geradas foi removida. Crédito desde o primeiro uso.

## Sprites

- Em 31/12/2026, Renan aprovou a rota `agent-sprite-forge` para gerar sprites em substituição ao PixelLab. Cada conjunto exige um teto de imagens definido antes da geração. É proibido usar chave de API paga ou gerar sprites pelo Antigravity.
- Com a espada, o sprite inteiro muda de postura, posição do braço, pegada e movimento. A arma faz parte de cada pose. Nunca sobrepor a arma em camada separada.

## Repositórios

- O repositório público `renbatista/jogo-orixas-web` tem `main` como branch padrão. O [GitHub Pages](https://renbatista.github.io/jogo-orixas-web/) está ativo a partir da raiz dessa branch.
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

## Ambientes

- O Codex na nuvem usa o ambiente `jogo-orixas-web`. O Antigravity remoto usa o projeto “Jogo de Orixás - Remoto”. Ambos apontam exclusivamente para `renbatista/jogo-orixas-web`.
- **Fluxo pelo telefone** — Renan cola o prompt, o agente trabalha na nuvem com o PC desligado e dá push. Ao voltar ao PC, rodar `git pull` antes de seguir.

## Estado em 31/12/2026

- **Documentação e ambientes** — O alinhamento e os documentos estão no repositório, incluindo a [ordem das 9 fases](docs/ordem-das-fases.md) e as [paletas dos 9 orixás](docs/paletas.md). Os dois ambientes foram criados.
- **Jogo publicado** — A fase de Ogum e o hub estão jogáveis na `main` e publicados no GitHub Pages, com prólogo, forja, combate base, save e botão **Novo jogo** com confirmação. Já estão integrados os sprites de caminhada em oito direções, com e sem espada, a guarda e o combo de três golpes da espada de Ogum.
- **Decisões aprovadas** — Renan aprovou em 31/12/2026 os poderes por fase e o princípio dos limites progressivos da espada de Ogum.
- **Validações pendentes de Renan** — Entrada nomeada de Jeje, Angola e Umbanda, saudações em diálogo, desenho das ferramentas, referências a festas públicas e a eguns e grafias do códice.
- **QA pendente** — Jorge ainda precisa conferir o visual do hub publicado.
