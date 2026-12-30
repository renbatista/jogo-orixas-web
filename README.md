# Jogo de Orixás · Estrada de Ogum

Fase 1 da rota C. Cena em Three.js com câmera fixa inclinada, protagonista provisório em pixel art e estrada interrompida pela cancela. A forja está apagada. A cancela permanece fechada nesta etapa.

## Rodar

Na raiz do repositório, com Python 3, execute `python3 -m http.server 3000 --bind 127.0.0.1` ou `npm start`. Abra http://127.0.0.1:3000/ em um navegador com WebGL 2. Os módulos precisam de HTTP. O Three.js está em `js/vendor/` e não há instalação de pacotes para jogar.

- Mova o personagem com WASD, setas ou o joystick em tela sensível ao toque. Para ver a estrada inteira, prefira a orientação horizontal.
- O jogo grava a posição ao parar ou sair da página em `jogo-orixas-save`. Se o navegador bloquear o armazenamento, ainda é possível jogar.
- Para testar a colisão, caminhe em direção à cancela. Ao aparecer “Cancela fechada”, tente avançar na diagonal e depois recue. Recarregue a página para conferir a posição salva.

## Testes

Com Node.js 22 ou superior, rode `npm test` ou `node --test tests/*.test.js`. A suíte cobre colisão, deslizamento lateral, velocidade e persistência.

## Materiais

As fontes CC0 estão listadas em [CREDITOS.md](CREDITOS.md). Para importar o conjunto 1k em uma máquina com acesso ao Poly Haven, execute na raiz:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install Pillow
.venv/bin/python scripts/polyhaven.py
```

O importador confere cada download com o catálogo, converte as texturas de cor, normal OpenGL e rugosidade para WebP e mantém a iluminação em HDR. Após receber o conjunto completo, ativa o manifesto `assets/hdri/ambiente.json` e remove os 12 mapas provisórios. Antes de publicar, execute `.venv/bin/python scripts/polyhaven.py --verificar` para conferir o manifesto, os 18 mapas WebP, a resolução do HDRI e a ausência dos arquivos antigos. Inclua as remoções no commit junto com os arquivos importados.

## GitHub Pages

O conteúdo é estático e usa caminhos relativos. A origem prevista em **Settings → Pages → Deploy from a branch** é `main`, pasta `/ (root)`. Não há etapa de build.
