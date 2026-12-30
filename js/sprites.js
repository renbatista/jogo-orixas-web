import * as T from 'three';

export async function protagonista(cena) {
  const mapa = await new T.TextureLoader().loadAsync('./assets/sprites/protagonista.png');
  mapa.colorSpace = T.SRGBColorSpace;
  mapa.magFilter = mapa.minFilter = T.NearestFilter;
  mapa.generateMipmaps = false;
  mapa.repeat.set(1 / 4, 1 / 3);
  const sprite = new T.Sprite(new T.SpriteMaterial({
    map: mapa, toneMapped: false, fog: false, alphaTest: 0.5,
  }));
  sprite.center.set(0.5, 0);
  sprite.scale.set(1.25, 1.75, 1);
  cena.add(sprite);

  let linha = 0, passo = 0, esquerda = false;
  return (posicao, dx, dz) => {
    const distancia = Math.hypot(dx, dz);
    if (distancia > 0) {
      linha = Math.abs(dx) > Math.abs(dz) ? 2 : dz > 0 ? 1 : 0;
      esquerda = linha === 2 && dx < 0;
      passo += distancia * 3.6;
    } else {
      passo = 0;
    }
    mapa.repeat.x = esquerda ? -0.25 : 0.25;
    mapa.offset.set((Math.floor(passo) % 4 + Number(esquerda)) / 4, (2 - linha) / 3);
    sprite.position.set(posicao.x, 0.025, posicao.z);
  };
}
