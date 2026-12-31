import * as T from 'three';
import { construcoes, distanciaBorda, distanciaEstrada, praca } from './mapa.js';

// Distância à borda de terra batida. Também recorta a vegetação rasteira.
export function borda(x, z) {
  return Math.min(Math.hypot(x, z) - praca.raio - 0.4, distanciaEstrada(x, z) - 1.42,
    ...construcoes.map(c => distanciaBorda({ x, z }, c) - 0.68));
}

export function terreno({ cena, m, sorte }, leve, fase = false, trecho = null) {
  const n = leve ? 120 : 208;
  const base = trecho ? new T.PlaneGeometry(60, 40, n*0.75, n/2) : new T.PlaneGeometry(80, 80, n, n);
  base.rotateX(-Math.PI / 2);
  if (trecho) base.translate(80, 0, trecho.z);
  else if (fase) base.translate(0, 0, -15);
  const terra = base.clone();
  const { position, uv } = base.attributes;
  const musgo = [], barro = [], indices = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const d = trecho ? trecho.margem(x, z) : fase ? Math.abs(x) - (z < -9 && z > -21 ? 5.2 : 2.9) : borda(x, z);
    const relevo = Math.sin(1.6*x + z) * Math.cos(z*1.3);
    const margem = fase ? Math.abs(x) - 6 : Math.hypot(x, z) - 12;
    const subida = trecho ? trecho.altura(x, z, d) : Math.max(0, Math.min(d-0.6, margem)) * (0.24 + 0.11*relevo);
    const vale = fase && z > -8 && z < -4 ? 0.7 : 0;
    const altura = subida - vale - 0.046 + relevo * 0.004;
    position.setY(i, altura);
    terra.attributes.position.setY(i, altura + 0.04);
    uv.setXY(i, x/4.6, -z/4.6);
    terra.attributes.uv.setXY(i, x/4.2, -z/4.2);
    const v = sorte(0.75, 1.1) + 0.15 * relevo;
    musgo.push(0.55*v, 0.94*v, 0.38*v);
    const alpha = T.MathUtils.clamp(0.5 - d + sorte(-0.32, 0.32) + 0.17*relevo, 0, 1);
    barro.push(2.25*v, 1.98*v, 1.46*v, alpha);
  }
  const caras = base.index.array;
  for (let i = 0; i < caras.length; i += 3) {
    const a = caras[i], b = caras[i+1], c = caras[i+2];
    if (barro[a*4+3] || barro[b*4+3] || barro[c*4+3]) indices.push(a, b, c);
  }
  terra.setIndex(indices);
  base.setAttribute('color', new T.Float32BufferAttribute(musgo, 3));
  terra.setAttribute('color', new T.Float32BufferAttribute(barro, 4));
  for (const [geo, material] of [[base, m.mata], [terra, m.terra]]) {
    geo.computeVertexNormals();
    const mat = material.clone();
    mat.transparent = geo === terra;
    mat.vertexColors = true;
    const piso = new T.Mesh(geo, mat);
    piso.receiveShadow = true;
    piso.renderOrder = -2;
    cena.add(piso);
  }
}

export function ponte({ por, m }, x = 0) {
  por('bloco', m.simples, [x, -0.38, -6], [60, 0.08, 4.1], 0x236068);
  for (let i = 0; i < 14; i++) {
    por('bloco', m.madeira, [x, 0.04, -4 - 0.3*i], [4.5, 0.18, 0.286], 0xffe2bb);
  }
  for (const s of [-1, 1]) {
    for (const z of [-4, -6, -8]) por('tronco', m.casca, [x+s*2.2, 0.4, z], [0.21, 1.65, 0.21]);
    por('bloco', m.madeira, [x+s*2.2, 1.08, -6], [0.14, 0.14, 4.35]);
  }
}
