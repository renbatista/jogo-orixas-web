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

export async function materiais(cena) {
  const m = {};
  const [polyHaven, folhas] = await Promise.all([
    carregarPolyHaven(mapa),
    mapa('./assets/texturas/folhas.webp', true),
  ]);
  for (const chave of chaves) {
    m[chave] = new T.MeshStandardMaterial({
      ...polyHaven.mapas[chave],
      color: chave === 'casca' ? 0x918e89 : chave === 'ferro' ? 0xb2d4d3 : 0xffffff,
      normalScale: new T.Vector2(0.65, 0.65),
      roughness: 1,
      metalness: chave === 'ferro' ? 0.26 : 0,
    });
  }
  m.copa = new T.MeshLambertMaterial({
    map: folhas, alphaTest: 0.42, side: T.DoubleSide,
  });
  m.simples = new T.MeshStandardMaterial({ roughness: 0.87 });
  m.luz = new T.MeshBasicMaterial({ color: 0xffdf82, toneMapped: false });
  m.luz.color.multiplyScalar(2);
  cena.environment = polyHaven.ambiente;
  cena.environmentIntensity = 0.55;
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
