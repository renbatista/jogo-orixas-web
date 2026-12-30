import * as T from 'three';
import { radial } from './materiais.js';
import { construtor } from './geometria.js';
import { cancela, forja as bigorna } from './mapa.js';

const escuro = 0x523930;
const oxido = 0xfed4a3;

export function estruturas(mundo, materiais) {
  const cena = new T.Group();
  cena.position.set(cancela.x, 0, cancela.z);
  mundo.add(cena);
  const g = construtor(cena, materiais);
  const folhas = new T.Group();
  cena.add(folhas);
  const grade = construtor(folhas, materiais);
  const { m, por, escurecer, sorte } = g;
  const halo = radial([[0, 1], [0.13, 0.66], [0.35, 0.24], [0.72, 0.05], [1, 0]]);
  function lampiao(x, y, z) {
    por('bloco', m.luz, [x, y, z], [0.22, 0.38, 0.22]);
    for (const i of [-1, 1]) {
      por('bloco', m.ferro, [x, y + i * 0.214, z], [0.32, 0.06, 0.32], escuro);
      por('bloco', m.ferro, [x + i * 0.104, y, z + 0.11], [0.028, 0.39, 0.03], escuro);
    }
    por('tronco', m.ferro, [x, y + 0.29, z], [0.41, 0.13, 0.41], escuro);
    por('elo', m.ferro, [x, y + 0.4, z], [0.17, 0.17, 0.15]);
    const brilho = new T.Sprite(new T.SpriteMaterial({
      map: halo, color: 0xff851c, blending: T.AdditiveBlending, opacity: 0.92,
      depthWrite: false, toneMapped: false,
    }));
    brilho.position.set(x, y, z + 0.18);
    brilho.scale.setScalar(2.15);
    cena.add(brilho);
    const luz = new T.PointLight(0xff771f, 4, 3.6);
    luz.position.set(x, y, z + 0.25);
    cena.add(luz);
  }

  // Duas folhas travadas por uma corrente frouxa e um cadeado central.
  for (const lado of [-1, 1]) {
    const x = lado * 3.35;
    escurecer(x, 0, 2, 1.8);
    for (let i = 0; i < 6; i++) {
      por('bloco', m.pedra, [x, 0.193 + i * 0.39, 0], [0.81, 0.376, 0.86],
        i % 2 ? 0xada590 : 0xccb599, [0, sorte(-0.04, 0.04), 0]);
    }
    por('bloco', m.pedra, [x, 2.41, 0], [1.02, 0.16, 1.05]);
    por('bloco', m.ferro, [x, 2.54, 0], [0.83, 0.09, 0.85], escuro);
    lampiao(x, 2.83, 0);
    for (const y of [0.52, 1.54]) {
      grade.por('bloco', m.ferro, [1.5 * lado, y, 0], [2.94, 0.26, 0.24], oxido);
      por('bloco', m.ferro, [x, y, 0], [0.88, 0.15, 0.9]);
      for (let j = 0; j < 6; j++) {
        grade.por('rocha', m.simples, [(0.19 + j * 0.52) * lado, y, 0.148], [0.1, 0.1, 0.062], 0x654132);
      }
    }
    for (const dir of [-1, 1]) {
      grade.por('bloco', m.ferro, [1.52 * lado, 1.03, dir * 0.055], [2.99, 0.16, 0.12],
        oxido, [0, 0, dir * lado * 0.365]);
    }
    for (let j = 0; j < 7; j++) {
      const cx = (0.14 + j * 0.45) * lado;
      const topo = 2 - 0.22 * Math.sin(j * 0.52);
      const largura = j === 0 || j === 6 ? 0.2 : 0.072;
      grade.por('bloco', m.ferro, [cx, topo * 0.5 + 0.085, -0.09], [largura, topo - 0.17, 0.18]);
      grade.por('bloco', m.ferro, [cx, topo + 0.05, -0.09], [0.148, 0.148, 0.08], oxido, [0, 0, Math.PI / 4]);
    }
    for (let j = 0; j <= 20; j++) {
      const p = j / 20;
      grade.por('elo', m.simples, [lado * (1.93 * p + 0.043), 1.01 + 0.66 * p * p, 0.21],
        [0.175, 0.108, 0.144], j % 2 ? 0x462d26 : 0xa05c34, [j % 2, 0, lado * p * 0.6]);
    }
    for (let j = 0; j < 2; j++) {
      const cx = x + lado * (j + 1) * 1.6;
      por('bloco', m.madeira, [cx, 0.94, 0], [0.27, 1.95, 0.31], 0xbcb296, [0, 0, sorte(-0.12, 0.12)]);
      for (const y of [0.61, 1.26]) {
        por('bloco', m.madeira, [cx - lado * 0.8, y, 0.09], [0.22, 1.72, 0.18], 0xcfb395,
          [0, 0, Math.PI / 2 + sorte(-0.1, 0.1)]);
      }
    }
  }
  grade.por('elo', m.simples, [0, 1.11, 0.3], [0.31, 0.42, 0.4], 0x402b21);
  grade.por('bloco', m.simples, [0, 0.94, 0.32], [0.41, 0.34, 0.15], 0xbf7637);
  grade.por('bloco', m.simples, [0, 0.93, 0.4], [0.053, 0.13, 0.02], 0x261519);
  escurecer(0, 0, 8, 1.2);
  forja(g, lampiao);
  grade.montar();
  g.montar();
  return folhas;
}

function forja({ m, por, escurecer, sorte }, lampiao) {
  const x = bigorna.x - cancela.x, z = bigorna.z - cancela.z - 3.6;
  const bloco = (mat, dx, y, dz, tam, cor, rot) => por('bloco', mat, [x + dx, y, z + dz], tam, cor, rot);
  escurecer(x, z, 12, 9);
  bloco(m.pedra, 0, 1.55, -1.4, [7, 3.1, 4.6], 0x817561);
  bloco(m.pedra, 0, 0.18, 1, [8, 0.36, 4]);
  bloco(m.pedra, 1.94, 2.85, -0.8, [1.28, 5.7, 1.5]);
  for (const y of [5.76, 5.50]) bloco(m.ferro, 1.94, y, -0.8, [1.52, 0.17, 1.68], escuro);
  for (let i = 0; i < 11; i++) {
    bloco(m.madeira, 0, 3.12 + 0.15 * i, 0.95, [7.64 - 0.66 * i, 0.155, 0.18], 0x916e55);
  }
  for (const sinal of [-1, 1]) {
    const rot = [0, 0, -sinal * 0.427];
    bloco(m.madeira, 2.1 * sinal, 4.03, -0.7, [4.67, 0.32, 7.8], escuro, rot);
    for (let i = 0; i < 14; i++) {
      bloco(m.ferro, sinal * (0.13 + i * 0.31), 5.2 - i * 0.14, -0.7,
        [0.444, 0.104, 7.86], sorte() > 0.5 ? 0xa87c60 : 0x795742, rot);
    }
    bloco(m.madeira, 2.1 * sinal, 4.03, 3.26, [4.75, 0.34, 0.27], 0xd29961, rot);
    for (const dx of [1.6, 3.44]) {
      bloco(m.madeira, sinal * dx, 1.78, 2.61, [0.26, 3.12, 0.26]);
      bloco(m.pedra, sinal * dx, 0.5, 2.61, [0.54, 0.94, 0.54]);
      bloco(m.madeira, sinal * (dx - 0.39), 2.72, 2.61, [0.18, 1.32, 0.18], 0xedcd95,
        [0, 0, sinal * 0.77]);
    }
    bloco(m.simples, sinal * 2.5, 1.64, 0.99, [1.28, 1.48, 0.1], 0x170f0c);
  }
  bloco(m.madeira, 0, 3.12, 2.64, [7.84, 0.34, 0.32]);
  bloco(m.pedra, 0, 1.55, 1.26, [2.8, 2.9, 0.85]);
  // Boca da forja apagada sob o arco de pedra.
  bloco(m.simples, 0, 0.93, 1.72, [1.75, 1.24, 0.1], 0x090a0a);
  por('tronco', m.simples, [x, 1.52, z + 1.71], [1.88, 0.21, 1.88], 0x090a0a, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * i / 10;
    bloco(m.pedra, 1.04 * Math.cos(a), 1.52 + 1.04 * Math.sin(a), 1.79,
      [0.45, 0.31, 0.3], 0xe7c49a, [0, 0, a]);
  }
  // Bigorna sobre um cepo na varanda.
  por('tronco', m.casca, [x - 2.25, 0.74, z + 2.45], [0.82, 0.88, 0.82]);
  bloco(m.simples, -2.25, 1.22, 2.45, [0.69, 0.14, 0.47], 0x312622);
  bloco(m.simples, -2.25, 1.41, 2.45, [0.38, 0.32, 0.34], 0x221c19);
  bloco(m.simples, -2.25, 1.64, 2.45, [0.97, 0.23, 0.4], 0x241f1d);
  por('tronco', m.simples, [x - 2.88, 1.61, z + 2.45], [0.21, 0.34, 0.21],
    0x261c19, [0, 0, Math.PI / 2]);
  lampiao(x - 3.44, 2.24, z + 2.94);
}
