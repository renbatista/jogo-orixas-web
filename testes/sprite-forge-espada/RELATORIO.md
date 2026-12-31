# Protagonista com a espada de Ogum

**14 de 20 imagens em cerca de 20 minutos**, da leitura à conferência. Usei o modelo da sessão Codex (`image_gen`, `art_source=host_image`), sem chave de API ou conta nova. Foram uma folha de referência armada, oito caminhadas, quatro combos e uma correção de guarda. Os GIFs são conversões locais.

Todas as células medem **40 × 69 px**, com âncora **(20, 64)** a partir do canto superior esquerdo. Leia cada linha da esquerda para a direita.

| Folha | Linhas em ordem | Quadros por linha |
|---|---|---|
| [Andando](protagonista-espada-andando-8dir.png) | S, SE, L, NE, N, NO, O, SO | 8 × 100 ms |
| [Parado](protagonista-espada-parado-8dir.png) | S, SE, L, NE, N, NO, O, SO | 4 de respiração, com retorno pela segunda pose |
| [Combo](protagonista-espada-combo-4dir.png) | S, L, N, O | 1–4 horizontal, 5–8 diagonal de volta, 9–12 vertical com duas mãos e retorno à guarda |

| GIFs em 4× | Sul | Leste | Norte | Oeste |
|---|---|---|---|---|
| Caminhada | [Sul](andando-sul.gif) | [Leste](andando-leste.gif) | [Norte](andando-norte.gif) | [Oeste](andando-oeste.gif) |
| Combo | [Sul](combo-sul.gif) | [Leste](combo-leste.gif) | [Norte](combo-norte.gif) | [Oeste](combo-oeste.gif) |

**Automação.** O Agent Sprite Forge (`generate2dsprite/eight_ways.py`) projetou o corpo articulado, gerou guias e instruções, recortou as pinturas, registrou os quadros, uniformizou a paleta e calculou a respiração.

**Intervenções.** Usei a [caminhada aprovada](../sprite-forge/protagonista-andando-8dir.png) como referência de escala e identidade. Modelei a guarda, os cotovelos, a pegada direita e os passos de ataque no corpo inteiro. A espada faz parte de cada pintura. Ajustei a inclinação da lâmina em NE, NO e SO, o contorno de um cotovelo em N e o contraste das contas. Dei mais tempo à preparação e ao impacto do terceiro golpe nos GIFs do ImageMagick.

**Identidade e limites.** O perfil tem barba mais marcada e olhos pequenos. A cabeça ainda arredonda nas diagonais. As contas se confundem com a roupa em parte dos perfis. O corpo encobre parte da espada a oeste e as mãos escondem o rosto no golpe pesado ao sul. A primeira leitura sinalizou sobreposição da cabeça abaixo de 75% em três poses. Mantive nesses quadros a pintura com os braços levantados, sem substituir a cabeça pela da guarda.

```
combo_s_8: the head of this pose lies 68% on the standing one; look at the neck
combo_s_9: the head of this pose lies 37% on the standing one; look at the neck
combo_e_9: the head of this pose lies 65% on the standing one; look at the neck
```

**Conferência.** Os 144 quadros têm alfa binário, margem transparente e silhueta conectada. Os pés permanecem fixos na respiração. Os 80 quadros decodificados dos oito GIFs coincidem em pixels visíveis e alfa com os PNGs em 4×. Não testei a leitura na câmera do jogo, o celular ou a sincronização dos golpes com o combate. Avaliação visual com Renan e QA com Jorge.
