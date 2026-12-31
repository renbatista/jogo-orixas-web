# Teste de caminhada em oito direções

**9 de 10 imagens geradas em cerca de 11 minutos**, da instalação à conferência. Uma geração para as oito vistas em pé e uma para cada direção andando. Usei o `image_gen` da sessão Codex conectada, sem chave de API, conta nova ou outro provedor. A conversão dos quadros em GIF não exigiu novas gerações.

**Folha** — [PNG transparente](protagonista-andando-8dir.png) de 320 × 552 px. Cada linha tem oito passos de 40 × 69 px, da esquerda para a direita, com âncora (20, 64) a partir do canto superior esquerdo da célula. Os GIFs mostram os pixels em 4×, a 100 ms por quadro.

| Linha | Prévia |
|---|---|
| 1 | [Sul · frente](sul.gif) |
| 2 | [Sudeste](sudeste.gif) |
| 3 | [Leste](leste.gif) |
| 4 | [Nordeste](nordeste.gif) |
| 5 | [Norte · costas](norte.gif) |
| 6 | [Noroeste](noroeste.gif) |
| 7 | [Oeste](oeste.gif) |
| 8 | [Sudoeste](sudoeste.gif) |

**Automação.** Instalei [Agent Sprite Forge](https://github.com/0x0funky/agent-sprite-forge/tree/b04eff2879d7197150dc0cc62ced638d3f0ddeb8) em ambiente local isolado. O instalador confirmou 242 arquivos sincronizados. A partir do corpo articulado que defini, `generate2dsprite/eight_ways.py` calculou poses, produziu guias e prompts, recortou as pinturas, uniformizou a paleta, reutilizou cabeça e tronco por direção e montou a grade.

**Intervenções.** Usei `iniciado.png` para a identidade e `protagonista.png`, de roupa diferente, como referência de movimento. Modelei a roupa assimétrica sem espelhar as vistas. Ajustei a junção das canelas no guia e usei os reparos de pixels da skill nos olhos, no fio de contas e no contorno das pernas em nordeste. Converti os quadros em GIF com o ImageMagick já instalado.

**Identidade e limites.** A cabeça ficou mais arredondada e os olhos maiores que em `iniciado.png`. A barba curta perde definição no perfil e o fio de contas parece uma linha clara em alguns ângulos. A largura das dobras e o apoio das sandálias variam. A perna distante ainda aparece parcialmente encoberta em nordeste. A leitura da pintura registrou os avisos abaixo antes dos reparos, nos quadros 3 e 4 da quarta linha (cobertura de 79,8% e 79,7%, limite de 80%).

```
walk_ne_2: only 80% of the painted outline lies on the plan; look whether the painter changed the pose
walk_ne_3: only 80% of the painted outline lies on the plan; look whether the painter changed the pose
walk_ne_3: left leg shin is missing in the painting
```

**Conferência.** Os 64 quadros têm alfa binário e margem transparente. Cada ciclo tem oito quadros distintos. Decodifiquei os oito GIFs e comparei os pixels visíveis e o alfa com a folha ampliada em 4×. Sem diferenças. O movimento na câmera do jogo e a leitura no celular não foram testados. A avaliação visual fica com Renan e o QA com Jorge.
