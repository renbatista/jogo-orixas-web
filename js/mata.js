import * as T from 'three';

import { agua, construcoes, distanciaBorda, distanciaEstrada, praca, regioes } from './mapa.js';

function areaConstruida(x, z) {
  return Math.hypot(x - praca.x, z - praca.z) < praca.raio + 0.08
    || construcoes.some(local => distanciaBorda({ x, z }, local) < 0.14);
}

function reservado(x, z) {
  return (Math.abs(x) < 6.1 && z >= 4 && z < 9.5)
    || (x > -23 && x < -15 && z > -14 && z < -3)
    || (x > -16 && x < 13 && z > -10.8 && z < 4)
    || agua(x, z) || distanciaEstrada(x, z) < 2.75
    || regioes.some(r => Math.hypot(x - r.x, z - r.z) < r.raio + 0.22);
}

function arvore({ por, m, ramo, escurecer, sorte }, x, z, r) {
  const h = sorte(5.2, 9.7);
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
  for (let j = 0; j < (leve ? 3400 : 6500); j++) {
    const x = sorte(-27, 30), z = sorte(-28, 23);
    if (areaConstruida(x, z) || agua(x, z) || distanciaEstrada(x, z) < 1.95) continue;
    if (x > 5.6 && x < 12.7 && z > -9 && z < 0.5) continue;
    const grande = !reservado(x, z) && sorte() < 0.54;
    const y = -0.058;
    const campo = x > 4 && z > 6;
    const altura = grande ? sorte(0.56, 1.36) : sorte(0.13, campo ? 0.87 : 0.45);
    const cor = campo ? (j % 2 ? 0xedb646 : 0xc9ab35)
      : grande ? (j % 2 ? 0x55733a : 0x225447) : (j % 2 ? 0x97a446 : 0x52742c);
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
  for (let i = 0; i < (leve ? 260 : 415); i++) {
    const x = sorte(-34, 35), z = sorte(-35, 25);
    if (reservado(x, z) || distanciaEstrada(x, z) < 4.9) continue;
    if (z > 2 && z < 22 && x > -17 && x < 25) continue;
    // Deixa livre a linha de visão da câmera inclinada até a varanda.
    if (x < -14 && x > -26 && z > -4 && z < 7) continue;
    arvore(g, x, z, sorte(0.6, 1.33));
  }
  for (let i = 0; i < 610; i++) {
    const x = sorte(-31, 31), z = sorte(-31, 25);
    if (reservado(x, z)) continue;
    const r = sorte(0.42, 2.18);
    por('rocha', m.pedra, [x, 0, z], [r, r * sorte(0.6, 1.48), r], 0x898679, [sorte(), sorte(), sorte()]);
  }
  for (let i = 0; i < 135; i++) {
    const a = sorte(0, Math.PI * 2);
    if (Math.cos(a) < -0.85) continue;
    const r = sorte(5.8, 8.6);
    const x = Math.sin(a) * r, z = 15 + Math.cos(a) * r;
    if (Math.abs(x) < 6 && z < 9.6) continue;
    const h = Math.cos(a) > 0.28 ? 1.9 : sorte(2.2, 5.4);
    por('rocha', m.pedra, [x, 0.2, z], [2.6, h, 2.6], 0x877a6c, [sorte(), a, sorte()]);
    escurecer(x, z, 3.2, 3);
  }
  for (let i = 0; i < 2300; i++) {
    const x = sorte(-23, 25), z = sorte(-23, 20);
    if (areaConstruida(x, z) || agua(x, z) || distanciaEstrada(x, z) > 2.9) continue;
    const r = sorte(0.06, 0.24);
    por('rocha', m.pedra, [x, 0.005, z], [r, r * 0.58, r * 0.8], 0xc5b494, [0, sorte(0, 6), 0]);
  }
  vegetacao(g, leve);
}
