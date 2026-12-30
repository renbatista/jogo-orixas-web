"""Importa as fontes 1k de CREDITOS.md. Requer Pillow com suporte a WebP."""
from argparse import ArgumentParser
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


HDRI = 'sunset_forest_1k.hdr'
MANIFESTO = {'texturas': FONTES, 'hdri': HDRI}
CANAIS = [('Diffuse', ''), ('nor_gl', '-n'), ('Rough', '-r')]


def provisorios():
    for chave in FONTES:
        for sufixo in ('', '-n'):
            yield ASSETS / 'texturas' / (chave + sufixo + '.webp')


def verificar_hdr(dados):
    if b'-Y 512 +X 1024' not in dados[:4096].splitlines():
        raise ValueError('HDRI fora da resolução 1k esperada')


def verificar():
    manifesto = json.loads((ASSETS / 'hdri' / 'ambiente.json').read_text())
    if manifesto != MANIFESTO:
        raise ValueError('O conjunto Poly Haven ainda não está ativo')
    verificar_hdr((ASSETS / 'hdri' / HDRI).read_bytes())
    for nome in FONTES.values():
        for _, sufixo in CANAIS:
            caminho = ASSETS / 'texturas' / (nome + sufixo + '.webp')
            with Image.open(caminho) as imagem:
                imagem.load()
                if imagem.format != 'WEBP' or max(imagem.size) != 1024:
                    raise ValueError(f'Textura fora do padrão WebP 1k: {caminho}')
    for caminho in provisorios():
        if caminho.exists():
            raise ValueError(f'Textura provisória encontrada: {caminho}')
    print('Conjunto local conferido: 18 mapas WebP 1k e HDRI sunset_forest 1k.')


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
    for nome in FONTES.values():
        info = catalogo(nome)
        for canal, sufixo in CANAIS:
            opcoes = info[canal]['1k']
            dados = baixar(opcoes.get('jpg') or opcoes['png'])
            with Image.open(BytesIO(dados)) as imagem:
                if max(imagem.size) != 1024:
                    raise ValueError(f'Resolução inesperada para {nome} ({canal})')
                buf = BytesIO()
                imagem.convert('RGB').save(buf, 'WEBP', quality=87, method=6)
                arquivos[ASSETS / 'texturas' / (nome + sufixo + '.webp')] = buf.getvalue()
    hdr = catalogo('sunset_forest')['hdri']['1k']['hdr']
    dados_hdr = baixar(hdr)
    verificar_hdr(dados_hdr)
    arquivos[ASSETS / 'hdri' / HDRI] = dados_hdr

    # Só desativa os mapas antigos depois de obter e validar todos os canais.
    for destino, dados in arquivos.items():
        destino.write_bytes(dados)
    (ASSETS / 'hdri' / 'ambiente.json').write_text(json.dumps(MANIFESTO, indent=2) + '\n')
    for caminho in provisorios():
        caminho.unlink(missing_ok=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--verificar', action='store_true', help='confere os arquivos locais sem baixar')
    if not parser.parse_args().verificar:
        importar()
    verificar()
