import * as T from 'three';
import { arvoreCentral, casas } from './mapa.js';
import { montarPraca } from './praca.js';
import { radial } from './materiais.js';

function telhado({ m, por }, x, z, base, largura, fundo) {
  for (const s of [-1, 1]) {
    const angulo = [0, 0, -s * 0.44];
    const centro = x + s * largura / 4;
    const y = base + largura * 0.11;
    por('bloco', m.madeira, [centro, y, z], [largura * 0.56, 0.15, fundo], 0x8e6144, angulo);
    const telhas = Math.ceil(fundo / 0.22);
    for (let i = 0; i < telhas; i++) {
      const p = z + fundo / 2 - i * fundo / telhas;
      por('tronco', m.simples, [centro, y + 0.105, p], [0.31, largura * 0.57, 0.31],
        [0xb14d29, 0x924028, 0xa74c31, 0xbd6238, 0x7a3725][i % 5], [0, 0, Math.PI / 2 + angulo[2]]);
    }
    por('bloco', m.madeira, [centro, y, z + fundo * 0.51], [largura * 0.58, 0.24, 0.16], 0xffc48b, angulo);
  }
  por('bloco', m.simples, [x, base + largura * 0.23, z], [0.31, 0.24, fundo + 0.32], 0x9b4829);
}

function casa(g, { x, z, cor }) {
  const { por, m, escurecer } = g;
  escurecer(x, z, 7, 6);
  por('bloco', m.pedra, [x, 0.22, z], [4.25, 0.49, 3.39]);
  por('bloco', m.simples, [x, 1.59, z], [4.1, 2.44, 3.2], cor);
  for (const lado of [-1, 1]) {
    por('bloco', m.madeira, [x + lado * 1.99, 1.54, z + 1.63], [0.16, 2.86, 0.19]);
    por('bloco', m.madeira, [x + lado * 1.27, 1.68, z + 1.65], [1, 1.21, 0.16]);
    por('bloco', m.luz, [x + lado * 1.27, 1.68, z + 1.75], [0.76, 0.91, 0.06]);
    for (const i of [-1, 1]) {
      por('bloco', m.madeira, [x + lado * 1.27 + i * 0.16, 1.68, z + 1.8], [0.08, 1, 0.09]);
    }
    por('bloco', m.madeira, [x + lado * 1.27, 1.68, z + 1.81], [0.82, 0.08, 0.08]);
    por('bloco', m.madeira, [x + lado * 2.06, 1.62, z], [0.15, 1.25, 1]);
  }
  por('bloco', m.madeira, [x, 1.24, z + 1.72], [0.94, 2.23, 0.17]);
  por('bloco', m.pedra, [x, 0.12, z + 1.94], [1.37, 0.22, 0.42]);
  for (let i = 0; i < 6; i++) {
    por('bloco', m.simples, [x, 2.88 + 0.15 * i, z], [4.1 - i * 0.65, 0.16, 3.2], cor);
  }
  telhado(g, x, z, 2.73, 4.64, 4.25);
}

function terreiro(g) {
  const { m, por, escurecer } = g;
  escurecer(9, -6.7, 10, 6);
  por('bloco', m.pedra, [9, 0.16, -7.2], [6.75, 0.38, 3.7]);
  por('bloco', m.simples, [9, 1.52, -8.8], [6.5, 2.87, 0.22], 0xd7c9ac);
  for (const x of [5.95, 7.8, 10.2, 12.05]) {
    por('bloco', m.madeira, [x, 1.68, -5.73], [0.23, 3.25, 0.24]);
    por('bloco', m.pedra, [x, 0.53, -5.73], [0.39, 1.02, 0.4]);
  }
  por('bloco', m.madeira, [9, 3, -5.73], [6.8, 0.28, 0.28]);
  telhado(g, 9, -7.17, 2.92, 7.4, 4.65);
  for (const x of [5.8, 12.5]) {
    por('bloco', m.simples, [x, 0.5, -2.9], [0.22, 1.02, 6.4], 0xe7d7b8);
    for (const z of [0.2, -3, -6]) {
      por('bloco', m.pedra, [x, 0.72, z], [0.41, 1.45, 0.39]);
    }
  }
  for (const x of [6.62, 11.53]) {
    por('bloco', m.madeira, [x, 0.58, 0.2], [1.96, 0.15, 0.18]);
    for (let i = -4; i <= 4; i++) {
      por('bloco', m.madeira, [x + i * 0.21, 0.57, 0.2], [0.17, 1.2, 0.13]);
    }
  }
  // Círculo do pátio e bandeirinhas do conceito do hub.
  por('elo', m.simples, [9, 0.004, -2.72], [3.85, 3.85, 0.14], 0xf8e7c9, [Math.PI / 2, 0, 0]);
  for (const z of [-5.1, -1]) {
    const y = z === -1 ? 3.45 : 3.2;
    for (const x of [5.85, 12.3]) por('bloco', m.madeira, [x, y / 2, z], [0.1, y, 0.1]);
    for (let j = 0; j < 16; j++) {
      const t = (j + 0.5) / 16;
      const topo = y - 0.47 * Math.sin(t * Math.PI);
      por('bloco', m.madeira, [5.85 + 6.45 * t, topo, z], [0.44, 0.028, 0.03], 0x775445,
        [0, 0, -0.23 * Math.cos(t * Math.PI)]);
      por('bloco', m.simples, [5.85 + 6.45 * t, topo - 0.22, z], [0.25, 0.43, 0.046],
        [0xf4e1cd, 0xb95339, 0xe7b954, 0x658fae, 0xffefd5][j % 5], [0.26, 0.18, t - 0.5]);
    }
  }
}

function arvore(g) {
  const { ramo, por, m, escurecer, sorte } = g;
  const { x, z } = arvoreCentral;
  escurecer(x, z, 9, 8);
  ramo([x, 0, z], [x + 0.3, 6.1, z], 2.57);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, dx = Math.sin(a), dz = Math.cos(a);
    const h = sorte(4.8, 7.9);
    ramo([x, 2.85, z], [x + 2.25 * dx, h - 1, z + dz * 2.3], 0.93);
    ramo([x + 2.25 * dx, h - 1, z + dz * 2.3], [x + dx * 4, h, z + dz * 4], 0.54);
    ramo([x, 2.15, z], [x + 2.7 * dx, -0.18, z + 2.7 * dz], 0.72);
    for (let j = 0; j < 5; j++) {
      const r = sorte(0.4, 4.3);
      const oeste = dx < -0.15;
      const corCopa = j === 0
        ? 0x2f5334
        : j === 1 || j === 2
          ? 0x4e753b
          : oeste ? 0xc6a046 : 0xa8b44c;
      por('plano', m.copa, [x + r * dx, h + 1 - r * 0.19, z + r * dz], [5.9, 5.1, 1],
        corCopa, [sorte(-1.72, -0.2), sorte(-1, 1), a]);
    }
  }
  for (let i = 0; i < 50; i++) {
    const a = i * 2.4, r = sorte(1.3, 2.8);
    por('rocha', m.pedra, [x + r * Math.sin(a), 0.11, z + r * Math.cos(a)], [0.55, 0.61, 0.51],
      0xa49a86, [0, a, 0]);
  }
}

export function hub(g) {
  const { cena, m, por, escurecer } = g;
  casas.forEach(c => casa(g, c));
  terreiro(g);
  arvore(g);
  const halo = radial([[0, 1], [0.18, 0.63], [0.5, 0.15], [1, 0]]);
  for (const [x, z] of [[-4.65, -4.12], [1.46, -4.1], [-6.95, 2.52], [6.05, 4.15], [7.58, 0.18], [10.5, 0.18], [-14, 2.5], [11, -5.3], [-15.1, -4.5]]) {
    const h = 2.25;
    escurecer(x, z, 1.22, 1.2);
    por('bloco', m.madeira, [x, h / 2, z], [0.13, h, 0.14]);
    por('bloco', m.luz, [x, h, z], [0.24, 0.38, 0.24]);
    for (const y of [h - 0.21, h + 0.21]) por('bloco', m.ferro, [x, y, z], [0.37, 0.08, 0.37]);
    const brilho = new T.Sprite(new T.SpriteMaterial({
      map: halo, color: 0xff9434, opacity: 0.84, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    brilho.position.set(x, h, z + 0.22);
    brilho.scale.setScalar(2.4);
    cena.add(brilho);
  }
  return montarPraca(g);
}
