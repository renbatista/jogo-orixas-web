import * as T from 'three';

export async function materiais(cena) {
  const { texturas, hdri } = await fetch('./assets/hdri/ambiente.json').then(r => r.json());
  const loader = new T.TextureLoader();
  async function mapa(nome, cor = false) {
    const imagem = await loader.loadAsync('./assets/texturas/' + nome + '.webp');
    imagem.wrapS = imagem.wrapT = T.RepeatWrapping;
    imagem.anisotropy = 4;
    if (cor) imagem.colorSpace = T.SRGBColorSpace;
    return imagem;
  }
  const m = {};
  const nomes = ['mata', 'terra', 'madeira', 'ferro', 'casca', 'pedra'];
  await Promise.all(nomes.map(async chave => {
    const nome = texturas?.[chave] ?? chave;
    const [map, normalMap, roughnessMap] = await Promise.all([
      mapa(nome, true), mapa(nome + '-n'), texturas ? mapa(nome + '-r') : null,
    ]);
    if (chave === 'casca') {
      map.repeat.set(1.3, 1.8);
      normalMap.repeat.copy(map.repeat);
      roughnessMap?.repeat.copy(map.repeat);
    }
    m[chave] = new T.MeshStandardMaterial({
      color: chave === 'casca' ? 0x918e89 : chave === 'ferro' ? 0xb2d4d3 : 0xffffff,
      normalScale: new T.Vector2(0.65, 0.65),
      map, normalMap, roughnessMap, roughness: roughnessMap ? 1 : 0.89,
      metalness: chave === 'ferro' ? 0.26 : 0,
    });
  }));
  if (hdri) {
    const { HDRLoader } = await import('./vendor/HDRLoader.js');
    cena.environment = await new HDRLoader().loadAsync('./assets/hdri/' + hdri);
    cena.environment.mapping = T.EquirectangularReflectionMapping;
    cena.environmentIntensity = 0.55;
  }
  m.copa = new T.MeshLambertMaterial({
    map: await mapa('folhas', true), alphaTest: 0.42, side: T.DoubleSide,
  });
  m.simples = new T.MeshStandardMaterial({ roughness: 0.87 });
  m.luz = new T.MeshBasicMaterial({ color: 0xffdf82, toneMapped: false });
  m.luz.color.multiplyScalar(2);
  return m;
}

// Gradiente com borda transparente para sombra de contato, luz e poeira.
export function radial(paradas) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [raio, alpha] of paradas) g.addColorStop(raio, 'rgba(255,255,255,' + alpha + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
