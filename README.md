# Jogo de Orixás · Estrada de Ogum

Fase 1 da rota C. Cena em Three.js com câmera fixa inclinada, protagonista provisório em pixel art e estrada interrompida pela cancela. A forja está apagada. A cancela permanece fechada nesta etapa.

## Rodar

Na raiz do repositório, com Python 3, execute `python3 -m http.server 3000 --bind 127.0.0.1` ou `npm start`. Abra http://127.0.0.1:3000/ em um navegador com WebGL 2. Os módulos precisam de HTTP. O Three.js está em `js/vendor/` e não há instalação de pacotes para jogar.

- Mova o personagem com WASD, setas ou o joystick em tela sensível ao toque. Para ver a estrada inteira, prefira a orientação horizontal.
- O jogo grava a posição ao parar ou sair da página em `jogo-orixas-save`. Se o navegador bloquear o armazenamento, ainda é possível jogar.
- Para testar a colisão, caminhe em direção à cancela. Ao aparecer “Cancela fechada”, tente avançar na diagonal e depois recue. Recarregue a página para conferir a posição salva.

## Testes

Com Node.js 22 ou superior, rode `npm test` ou `node --test tests/*.test.js`. A suíte cobre colisão, deslizamento lateral, velocidade e persistência.

## Comparar materiais

Use os botões no canto inferior direito ou as teclas **1** e **2**. A troca mantém o enquadramento e a posição do personagem.

- **A · Original** usa as texturas da primeira cena.
- **B · Poly Haven** carrega os materiais 1k e a luz de ambiente `sunset_forest`. Desmarque **Luz HDRI** para comparar as texturas sob a mesma iluminação de A.

O navegador busca o conjunto B no Poly Haven na primeira seleção quando `local` é `false` em `assets/hdri/ambiente.json`. Se falhar, A continua jogável e B permite tentar de novo. Depois da importação local, os arquivos das duas versões vêm do próprio projeto.

## Importar para uso local

As fontes CC0 estão listadas em [CREDITOS.md](CREDITOS.md). Para importar o conjunto 1k em uma máquina com acesso ao Poly Haven, execute na raiz:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install Pillow
.venv/bin/python scripts/polyhaven.py
```

O importador confere cada download com o catálogo, converte as texturas de cor, normal OpenGL e rugosidade para WebP e mantém a iluminação em HDR. Após receber o conjunto completo, ativa o modo local no manifesto. Execute `.venv/bin/python scripts/polyhaven.py --verificar` para conferir os 12 mapas originais, os 18 mapas Poly Haven e a resolução do HDRI.

## GitHub Pages

O conteúdo é estático e usa caminhos relativos. A origem prevista em **Settings → Pages → Deploy from a branch** é `main`, pasta `/ (root)`. Não há etapa de build.
