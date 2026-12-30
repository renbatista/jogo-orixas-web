import * as T from 'three';
import { carregarPolyHaven } from './polyhaven.js';

const loader = new T.TextureLoader();
const chaves = ['mata', 'terra', 'madeira', 'ferro', 'casca', 'pedra'];

async function mapa(url, cor = false, casca = false) {
  const imagem = await loader.loadAsync(url);
  imagem.wrapS = imagem.wrapT = T.RepeatWrapping;
  imagem.anisotropy = 4;
  if (cor) imagem.colorSpace = T.SRGBColorSpace;
  if (casca) imagem.repeat.set(1.3, 1.8);
  return imagem;
}

async function carregarOriginais() {
  const conjuntos = await Promise.all(chaves.map(async chave => {
    const base = './assets/texturas/' + chave;
    const [map, normalMap] = await Promise.all([
      mapa(base + '.webp', true, chave === 'casca'),
      mapa(base + '-n.webp', false, chave === 'casca'),
    ]);
    return [chave, { map, normalMap, roughnessMap: null }];
  }));
  return Object.fromEntries(conjuntos);
}

export async function materiais(cena, comparar) {
  const m = {};
  const [polyHaven, originais, folhas] = await Promise.all([
    carregarPolyHaven(mapa),
    comparar ? carregarOriginais() : null,
    mapa('./assets/texturas/folhas.webp', true),
  ]);
  for (const chave of chaves) {
    m[chave] = new T.MeshStandardMaterial({
      color: chave === 'casca' ? 0x918e89 : chave === 'ferro' ? 0xb2d4d3 : 0xffffff,
      normalScale: new T.Vector2(0.65, 0.65),
      metalness: chave === 'ferro' ? 0.26 : 0,
    });
  }
  m.copa = new T.MeshLambertMaterial({
    map: folhas, alphaTest: 0.42, side: T.DoubleSide,
  });
  m.simples = new T.MeshStandardMaterial({ roughness: 0.87 });
  m.luz = new T.MeshBasicMaterial({ color: 0xffdf82, toneMapped: false });
  m.luz.color.multiplyScalar(2);
  // As malhas existentes compartilham estes materiais. Trocar só os mapas
  // preserva a câmera, a vegetação, as cores dos vértices e o personagem.
  function aplicar(usarPolyHaven, usarHDRI) {
    const mapas = usarPolyHaven ? polyHaven.mapas : originais;
    for (const chave of chaves) {
      Object.assign(m[chave], mapas[chave]);
      m[chave].roughness = usarPolyHaven ? 1 : 0.89;
      m[chave].needsUpdate = true;
    }
    cena.environment = usarPolyHaven && usarHDRI ? polyHaven.ambiente : null;
    cena.environmentIntensity = cena.environment ? 0.55 : 1;
  }
  aplicar(true, true);
  return { m, aplicar };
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
