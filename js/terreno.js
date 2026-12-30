import * as T from 'three';
import { agua, distanciaEstrada, eixoDourado, eixoMata, margemMar, pontes, regioes } from './mapa.js';

function altura(x, z) {
  const borda = Math.max(0, -z - 27, Math.abs(x) - 29, z - 24);
  return borda * (0.29 + 0.12 * Math.sin(x * 0.6 + z * 0.3)) - (agua(x, z) ? 0.46 : 0.07);
}

function piso({ cena, m, sorte }, leve) {
  const chao = new T.PlaneGeometry(112, 100, leve ? 168 : 280, leve ? 150 : 250);
  chao.rotateX(-Math.PI / 2);
  const { position, uv } = chao.attributes;
  const trilha = chao.clone();
  const cores = [], terra = [], indices = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const y = altura(x, z);
    position.setY(i, y);
    uv.setXY(i, x / 4.8, -z / 4.8);
    const campo = z > 7 && x > 5;
    const areia = x < -11 && z > 4;
    const tom = sorte(0.76, 1);
    cores.push(tom * (campo ? 1.42 : 0.60), tom * (campo ? 1 : 0.90), tom * (campo ? 0.58 : 0.52));
    const d = distanciaEstrada(x, z);
    const areiaBorda = areia ? (margemMar(z) + 6 - x) : 0;
    const terreiro = Math.min(3.9 - Math.abs(x - 9), 4 - Math.abs(z + 3));
    const clareira = Math.max(...regioes.map(r => r.raio - Math.hypot(r.x - x, r.z - z)));
    const peso = Math.max(2.35 - d, 4.25 - Math.hypot(x, z - 1), terreiro, clareira, areiaBorda);
    const alfa = Math.max(0, Math.min(1, peso + sorte(-0.45, 0.35)));
    const brilho = areia ? 2.25 : 1.34;
    terra.push(brilho * tom, brilho * tom * 0.89, brilho * tom * 0.75, alfa);
    trilha.attributes.position.setY(i, y + 0.067);
    trilha.attributes.uv.setXY(i, x / 5, -z / 5);
  }
  // Recorta a segunda malha aos trechos de terra, com transição nas bordas.
  const faces = chao.index.array;
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2];
    if (terra[a*4+3] || terra[b*4+3] || terra[c*4+3]) indices.push(a, b, c);
  }
  trilha.setIndex(indices);
  chao.setAttribute('color', new T.Float32BufferAttribute(cores, 3));
  trilha.setAttribute('color', new T.Float32BufferAttribute(terra, 4));
  m.terra.transparent = true;
  for (const [geo, mat] of [[chao, m.mata], [trilha, m.terra]]) {
    geo.computeVertexNormals();
    mat.vertexColors = true;
    const malha = new T.Mesh(geo, mat);
    malha.receiveShadow = true;
    malha.renderOrder = -2;
    cena.add(malha);
  }
}

function corrente(g, tipo, inicio, fim, ponto, cor) {
  const { cena, por, sorte, m } = g;
  const pos = [], indices = [], uv = [];
  for (let i = 0; i <= fim - inicio; i++) {
    const t = i + inicio;
    for (const lado of [-1, 1]) {
      const [x, z] = ponto(t, lado);
      pos.push(x, -0.093, z);
      uv.push((lado + 1) * (tipo === 'mar' ? 4 : 0.5), t * 0.27);
      if (tipo === 'mar' && lado === -1) continue;
      if (pontes.some(p => Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3)) continue;
      const r = sorte(0.47, tipo === 'mar' ? 1.12 : 1.65);
      por('rocha', m.pedra, [x, 0.02, z], [r, r * sorte(0.43, 1.2), r], 0xa19986, [sorte(), sorte(), sorte()]);
    }
    const a = i * 2;
    if (i) indices.push(a - 2, a, a - 1, a - 1, a, a + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const normalMap = m.pedra.normalMap.clone();
  normalMap.needsUpdate = true;
  const material = new T.MeshStandardMaterial({
    color: cor, roughness: 0.24, metalness: 0.23, normalMap,
    normalScale: new T.Vector2(0.24, 0.24), side: T.DoubleSide,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.receiveShadow = true;
  cena.add(mesh);
  return t => { normalMap.offset.y = t * (tipo === 'mar' ? 0.045 : 0.14); };
}

export function terreno(g, leve) {
  piso(g, leve);
  const { m, por } = g;
  const correntes = [
    corrente(g, 'mar', 0, 41, (z, l) => [l === 1 ? margemMar(z) + 0.35 : -53, z], 0x167384),
    corrente(g, 'mata', 1, 46, (x, l) => [x, eixoMata(x) + l * 2.35], 0x248f91),
    corrente(g, 'rio', -12, 30, (z, l) => [eixoDourado(z) + l * 2.4, z], 0xd68c22),
  ];
  for (const p of pontes) {
    const atravessa = !!p.angulo;
    const local = (x, y, z) => atravessa ? [p.x + z, y, p.z + x] : [p.x + x, y, p.z + z];
    const rot = [0, p.angulo, 0];
    for (let i = -9; i <= 9; i++) {
      por('bloco', m.madeira, local(0, -0.06, i * 0.36), [p.largura, 0.17, 0.35], 0xffe0b3, rot);
    }
    for (const lado of [-1, 1]) {
      for (const z of [-3, -1, 1, 3]) {
        por('bloco', m.madeira, local(lado * 1.84, 0.46, z), [0.18, 1.26, 0.18]);
      }
      por('bloco', m.madeira, local(lado * 1.84, 0.88, 0), [0.16, 0.14, p.comprimento], 0xe4be89, rot);
    }
  }
  return tempo => correntes.forEach(animar => animar(tempo));
}
