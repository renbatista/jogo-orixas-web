import * as T from 'three';

function terreno({ cena, m, sorte }, estrada) {
  const malha = new T.PlaneGeometry(estrada ? 7 : 70, 62, estrada ? 24 : 100, 230);
  malha.rotateX(-Math.PI / 2);
  const { position, uv } = malha.attributes;
  const cores = [];
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i);
    const z = position.getZ(i) - 9;
    let y = -0.07;
    if (estrada) {
      const borda = Math.abs(x) / 3.5;
      x += Math.sin(z * 0.76) * 0.18 + borda ** 4 * sorte(-0.28, 0.28);
      x -= Math.min(7, Math.max(0, -z - 2) ** 1.4 * 0.13);
      y = sorte(-0.012, 0.004);
      const valor = (1 - borda ** 3 * 0.72) * sorte(0.81, 1.1);
      cores.push(valor, valor, valor);
    } else {
      y += Math.max(0, Math.abs(x) - 4.2) * (0.22 + 0.11 * Math.sin(z) + sorte(-0.085, 0.085));
      cores.push(0.62, 0.77, 0.68);
    }
    position.setXYZ(i, x, y, z);
    uv.setXY(i, x / 4, z / 4);
  }
  malha.setAttribute('color', new T.Float32BufferAttribute(cores, 3));
  malha.computeVertexNormals();
  const mat = estrada ? m.terra : m.mata;
  mat.vertexColors = true;
  const piso = new T.Mesh(malha, mat);
  piso.receiveShadow = true;
  cena.add(piso);
}

function arvore({ por, m, ramo, escurecer, sorte }, x, z, r) {
  const h = sorte(7.4, 13.5);
  const meio = [x + sorte(-0.46, 0.46), h * 0.43, z + sorte(-0.45, 0.45)];
  const topo = [x + sorte(-1.9, 1.9), h, z];
  ramo([x, -0.2, z], meio, r);
  ramo(meio, topo, r * 0.71);
  escurecer(x, z, r * 2.8, r * 2.8);
  if (Math.abs(x) < 10 && z >= -6) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      ramo([x, 1.42, z], [x + r * 1.15 * Math.cos(a), -0.16, z + r * Math.sin(a)], r * 0.41);
    }
  }
  for (let i = 0; i < 5; i++) {
    const lado = i % 2 ? 1 : -1;
    const cotovelo = [meio[0] + sorte(0.6, 2.1) * lado, meio[1] + i * 0.62 + sorte(-0.3, 1), z + sorte(-1, 1)];
    const ponta = [cotovelo[0] + sorte(0.7, 2.4) * lado, cotovelo[1] + sorte(0.2, 2.2), z + sorte(-1, 1)];
    // Mantém as copas acima da linha entre a câmera e a forja.
    if (ponta[2] > -8 && ponta[0] > -3 && ponta[0] < 6) ponta[1] = Math.max(7.6, ponta[1]);
    ramo(meio, cotovelo, r * 0.39);
    ramo(cotovelo, ponta, r * 0.245);
    if (z > 0 && Math.abs(x) < 8) {
      por('plano', m.copa, cotovelo, [2.2, 1.65, 1], 0x75923c, [0.4, 0, i]);
    }
    for (let j = 0; j < 3; j++) {
      const p = [ponta[0] + sorte(-1, 1), ponta[1] + sorte(-0.65, 0.65), ponta[2] + sorte(-1, 1)];
      const escala = [sorte(3, 6), sorte(2.6, 4.6), 1];
      const rot = [sorte(-1.7, 0.25), sorte(-1, 1), sorte(-1, 1)];
      if (j === 0) p.splice(0, 3, ...ponta);
      if (j > 0 && (Math.abs(x) > 10 || z < -13)) continue;
      por('plano', m.copa, p, escala, j === 0 ? 0x467558 : 0x9fa849, rot);
    }
  }
}

function vegetacao({ cena, sorte, por, m }, leve) {
  const vertices = [], cores = [], indices = [];
  // Folhas curvadas com nervura central e base na sombra.
  function folha(x, y, z, a, comprimento, h, l, cor) {
    const i = vertices.length / 3;
    const dx = Math.sin(a), dz = Math.cos(a);
    const c = new T.Color(cor).multiplyScalar(sorte(0.56, 1.3));
    function ponto(t, altura, w, tom) {
      vertices.push(x + dx * comprimento * t + dz * w, y + altura * h, z + dz * comprimento * t - dx * w);
      cores.push(c.r * tom, c.g * tom, c.b * tom);
    }
    ponto(0, 0, 0, 0.08);
    ponto(0.48, 0.74, -l, 0.68);
    ponto(0.43, 0.85, 0, 1);
    ponto(0.48, 0.74, l, 0.42);
    ponto(1, 1, 0, 1.27);
    indices.push(i, i+1, i+2, i, i+2, i+3, i+2, i+1, i+4, i+3, i+2, i+4);
  }
  for (let j = 0; j < (leve ? 1300 : 2550); j++) {
    const lado = sorte() > 0.5 ? 1 : -1;
    const x = lado * (2.82 + sorte() ** 1.4 * 6.5);
    const z = sorte(-6, 19);
    const grande = Math.abs(x) > 3.55 && sorte() < 0.33;
    const y = Math.max(0, Math.abs(x) - 4.5) * 0.18 - 0.045;
    const altura = grande ? sorte(0.46, 1.37) : sorte(0.13, 0.55);
    const cor = grande ? (j % 2 ? 0x55733a : 0x225447) : (j % 2 ? 0x97a446 : 0x52742c);
    for (let k = 0; k < 10; k++) {
      const comp = altura * sorte(0.3, 1.03);
      folha(x, y, z, k * 2.4, comp, altura * sorte(0.43, 1.25), comp * (grande ? 0.22 : 0.09), cor);
    }
    if (j % 11 === 0) {
      for (let k = 0; k < 5; k++) {
        const h = y + altura * 0.88 + 0.06 * k;
        por('rocha', m.simples, [x + 0.043 * (k % 2), h, z],
          [0.098, 0.15, 0.08], j % 3 ? 0xdf4713 : 0xffbd26, [0, 0, k % 2 ? -0.5 : 0.5]);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  const plantas = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  plantas.receiveShadow = true;
  cena.add(plantas);
}

export function mata(g, leve) {
  const { por, m, sorte, escurecer } = g;
  terreno(g, false);
  terreno(g, true);
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const z = 18 - i * 2.78;
      let x = sorte(4.75, 6.86);
      if (lado > 0 && z < -4 && z > -14) x += 5;
      arvore(g, x * lado, z, sorte(0.68, 1.63));
      arvore(g, sorte(9, 15) * lado, z - 1, sorte(0.47, 1.14));
    }
    for (let i = 0; i < 110; i++) {
      const x = sorte(3.6, 9.24) * lado, z = sorte(-6, 20);
      const r = sorte(0.51, 2.1);
      por('rocha', m.pedra, [x, 0.08, z], [r, r * sorte(0.6, 1.6), r], 0x898679,
        [sorte(), sorte(), sorte()]);
      escurecer(x, z, r * 1.85, r * 1.85);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = sorte(-10, 10);
    arvore(g, x < 0 && x > -8 ? x - 8 : x, sorte(-31, -15), sorte(0.42, 1.3));
  }
  for (let i = 0; i < 1000; i++) {
    const x = (1 - sorte() ** 2.8) * 3.68 * (i % 2 ? 1 : -1);
    const z = sorte(-4, 18);
    const r = sorte(0.045, 0.16);
    if (i % 3 === 0) {
      por('rocha', m.pedra, [x, 0, z], [r, r * 0.62, r * 0.82], 0xbeb69f, [0, sorte(0, 6), 0]);
    } else {
      por('rocha', m.simples, [x, 0.011, z], [r, 0.015, r * 0.46],
        [0xb47a21, 0xd88d21, 0x905521, 0x925727][i % 4], [0.09, sorte(0, 6), 0]);
    }
  }
  vegetacao(g, leve);
}
