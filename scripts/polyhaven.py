"""Importa as fontes 1k de CREDITOS.md. Requer Pillow com suporte a WebP."""
from hashlib import md5
from io import BytesIO
import json
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
FONTES = {
    'mata': 'forest_ground_04', 'terra': 'stony_dirt_path',
    'pedra': 'rustic_stone_wall_02', 'ferro': 'rusty_metal_02',
    'madeira': 'dark_wooden_planks', 'casca': 'bark_brown_01',
}


def obter(url):
    req = Request(url, headers={'User-Agent': 'JogoOrixasWeb/1.0 (github.com/renbatista/jogo-orixas-web)'})
    with urlopen(req, timeout=45) as resposta:
        return resposta.read()


def catalogo(nome):
    return json.loads(obter('https://api.polyhaven.com/files/' + nome))


def baixar(item):
    print(item['url'], flush=True)
    dados = obter(item['url'])
    if md5(dados, usedforsecurity=False).hexdigest() != item['md5']:
        raise ValueError('Arquivo diferente do catálogo do Poly Haven')
    return dados


def importar():
    arquivos = {}
    for chave, nome in FONTES.items():
        info = catalogo(nome)
        for canal, sufixo in [('Diffuse', ''), ('nor_gl', '-n'), ('Rough', '-r')]:
            opcoes = info[canal]['1k']
            dados = baixar(opcoes.get('jpg') or opcoes['png'])
            with Image.open(BytesIO(dados)) as imagem:
                buf = BytesIO()
                imagem.convert('RGB').save(buf, 'WEBP', quality=87, method=6)
                arquivos[ASSETS / 'texturas' / (nome + sufixo + '.webp')] = buf.getvalue()
    hdr = catalogo('sunset_forest')['hdri']['1k']['hdr']
    arquivos[ASSETS / 'hdri' / 'sunset_forest_1k.hdr'] = baixar(hdr)
    for destino, dados in arquivos.items():
        destino.write_bytes(dados)
    manifesto = {'texturas': FONTES, 'hdri': 'sunset_forest_1k.hdr'}
    (ASSETS / 'hdri' / 'ambiente.json').write_text(json.dumps(manifesto, indent=2) + '\n')


if __name__ == '__main__':
    importar()
