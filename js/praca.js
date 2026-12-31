import * as T from 'three';
import { construtor } from './geometria.js';
import { radial } from './materiais.js';
import { estradas, forja, loja, lotes, praca } from './mapa.js';

const azul = 0x12355b, verde = 0x1e6b4f;
const ferro = 0x43404a, bronze = 0xc79049;
const lados = [-1, 1];
const deitado = [Math.PI / 2, 0, 0];

// Os conjuntos móveis usam instâncias próprias. A troca de estado só alterna a visibilidade.
function conjunto(g, montar) {
  const grupo = new T.Group();
  g.cena.add(grupo);
  const partes = construtor(grupo, g.m);
  montar(partes);
  partes.montar();
  return grupo;
}

function luz(g, x, y, z, cor, intensidade, alcance) {
  const fonte = new T.PointLight(cor, intensidade, alcance);
  fonte.position.set(x, y, z);
  g.cena.add(fonte);
  return fonte;
}

function brilho(g, x, y, z, tamanho, opacidade) {
  const halo = new T.Sprite(new T.SpriteMaterial({
    map: g.m.halo, color: 0xff952c, opacity: opacidade, toneMapped: false,
    blending: T.AdditiveBlending, depthWrite: false,
  }));
  halo.position.set(x, y, z);
  halo.scale.setScalar(tamanho);
  g.cena.add(halo);
}

// Tira de tecido ou corda entre os pontos de apoio, com queda e dobra.
function faixa(g, pontos, largura, cor, material = g.m.simples) {
  for (let i = 1; i < pontos.length; i++) {
    const [x, y, z] = pontos[i - 1], [u, v, w] = pontos[i];
    const dx = u - x, dy = v - y, dz = w - z;
    const comprimento = Math.hypot(dx, dy, dz);
    const rot = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0), new T.Vector3(dx, dy, dz).normalize(),
    ));
    g.por('bloco', material, [(u + x) / 2, (v + y) / 2, (w + z) / 2],
      [largura, comprimento + 0.035, Math.min(0.045, largura)], cor, rot.toArray());
  }
}

function bigorna({ por, m }, x, y, z, k) {
  for (const [altura, l, h, p] of [[0.08, 1.06, 0.16, 0.7], [0.27, 0.55, 0.29, 0.45],
    [0.47, 0.85, 0.19, 0.52], [0.62, 1.45, 0.2, 0.58]]) {
    por('bloco', m.simples, [x, y + altura * k, z], [l * k, h * k, p * k], ferro);
  }
  por('tronco', m.simples, [x - 0.88 * k, y + 0.61 * k, z], [0.25*k, 0.47*k, 0.48*k], ferro, [0, 0, Math.PI/2]);
  por('bloco', m.simples, [x, y + 0.74*k, z], [1.48*k, 0.045*k, 0.6*k], 0x8a8f98);
}

function pedestal(g) {
  const { m, por, sorte } = g;
  const { x, z, raio } = praca;
  // Fiadas concêntricas de pedra, com juntas desencontradas.
  for (let i = 0; i < 6; i++) {
    const r = raio - 0.23 - i * 0.44;
    const n = Math.round(2 * Math.PI * r / (i ? 0.68 : 0.52));
    for (let j = 0; j < n; j++) {
      const a = (j + i * 0.43) * 2 * Math.PI / n;
      por('bloco', m.pedra, [x + r * Math.sin(a), sorte(-0.055, -0.036), z + r * Math.cos(a)],
        [2 * Math.PI * r / n - 0.016, 0.13, 0.427], [0xc9ad91, 0xffe8c2, 0xd3c5b2, 0xf9d6a7][j % 4], [0, a, 0]);
    }
  }
  g.escurecer(x, z, 4.2, 3.2, 0.043);
  for (let i = 0; i < 3; i++) {
    const d = 1.75 - 0.25 * i;
    por('bloco', m.pedra, [x, 0.135 + 0.205 * i, z], [d, 0.2, d * 0.86], 0xe9c6a4, [0, 0.19, 0]);
  }
  bigorna(g, x, 0.64, z, 1.17);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * (i + 0.5) / 6;
    const u = x + 1.16 * Math.sin(a), v = z + 1.05 * Math.cos(a);
    const h = 0.17 + (i % 3) * 0.065;
    por('tronco', m.simples, [u, 0.04 + h / 2, v], [0.115, h, 0.115], 0xffe9b5);
    por('rocha', m.luz, [u, h + 0.12, v], [0.075, 0.16, 0.075]);
    brilho(g, u, h + 0.12, v, 0.68, 0.62);
  }
  luz(g, x, 1.38, z + 0.92, 0xffc376, 7, 4.6);
  return conjunto(g, espada => {
    const { por } = espada;
    // Gume e espinha de ferro, guarda simples e cabo escuro enrolado.
    por('bloco', m.simples, [x, 2.25, z], [0.245, 1.55, 0.1], 0x8a8f98);
    for (const s of lados) {
      por('bloco', m.simples, [x + s * 0.128, 2.26, z], [0.07, 1.56, 0.07],
        s < 0 ? 0xf2f2ed : 0xc1c9cd, [0, 0.78, 0]);
      por('bloco', m.simples, [x + s * 0.33, 3, z], [0.68, 0.115, 0.16], bronze, [0, 0, -s * 0.12]);
      por('rocha', m.simples, [x + s * 0.64, 2.96, z], [0.16, 0.18, 0.18], bronze);
    }
    por('bloco', m.simples, [x - 0.025, 2.25, z + 0.052], [0.044, 1.54, 0.01], 0xdce6eb);
    por('tronco', m.madeira, [x, 3.38, z], [0.18, 0.68, 0.18]);
    for (let i = 0; i < 6; i++) por('tronco', m.simples, [x, 3.12 + i * 0.107, z],
      [0.196, 0.032, 0.196], i % 5 ? ferro : bronze);
    por('rocha', m.simples, [x, 3.79, z], [0.26, 0.3, 0.26], bronze);
    for (const s of lados) {
      for (let i = 0; i < 2; i++) {
        const u = x + (0.32 + 0.17 * i) * s;
        faixa(espada, [[u, 3.06, z + 0.09], [u + s * 0.05, 2.67, z + 0.16],
          [u + s * 0.24, 2.29, z + 0.12], [u + s * (0.22 + i * 0.23), 1.85 + i * 0.24, z + 0.25]],
        0.145, s < 0 ? azul : verde);
      }
    }
  });
}

function oficina(g) {
  const { m, por, sorte } = g;
  const { x, z } = forja;
  const boca = x - 0.72;
  g.escurecer(x, z, 6.5, 4.8);
  por('bloco', m.pedra, [x, 0.07, z], [forja.largura, 0.17, forja.fundo]);
  por('bloco', m.pedra, [boca, 1.08, z - 0.69], [2.08, 2, 1.18], 0xa07863);
  for (let i = 0; i < 6; i++) {
    const l = Math.max(0.81, 1.97 - 0.36 * i);
    por('bloco', m.pedra, [boca, 2.14 + 0.27 * i, z - 0.69], [l, 0.264, 1.04], 0xba9982);
  }
  por('bloco', m.ferro, [boca, 3.7, z - 0.69], [1.02, 0.16, 1.24]);
  por('bloco', m.simples, [boca, 0.84, z - 0.09], [1.26, 1.36, 0.1], 0x251312);
  for (let i = 0; i < 11; i++) {
    const a = i * Math.PI / 10;
    por('bloco', m.pedra, [boca + 0.77 * Math.cos(a), 0.99 + 0.76 * Math.sin(a), z - 0.02],
      [0.41, 0.22, 0.38], 0xffcb93, [0, 0, a]);
  }
  for (const s of lados) {
    por('bloco', m.pedra, [boca + s * 0.77, 0.55, z - 0.015], [0.41, 0.81, 0.38]);
    por('bloco', m.madeira, [x + s * 1.92, 1.52, z - 0.63], [0.18, 2.99, 0.19]);
    por('bloco', m.simples, [x + s * 1.88, 1.89, z - 0.49], [0.39, 1.85, 0.06], s < 0 ? azul : verde);
    for (const y of [1.12, 2.7]) por('bloco', m.simples, [x + s * 1.88, y, z - 0.45], [0.4, 0.05, 0.04], bronze);
  }
  por('bloco', m.madeira, [x, 2.87, z - 0.65], [4.4, 0.18, 0.2]);
  por('bloco', m.pedra, [boca, 0.36, z + 0.16], [1.72, 0.42, 0.71]);
  for (let i = 0; i < 29; i++) {
    const brasa = i < 20;
    por('rocha', m.luz, [boca + sorte(-0.51, 0.51), brasa ? 0.61 : 0.86, z + sorte(0.04, 0.38)],
      [0.19, brasa ? 0.17 : sorte(0.46, 1.14), 0.22], i % 3 ? 0xff751f : 0xffdb78, [0, 0, sorte(-0.32, 0.32)]);
  }
  brilho(g, boca, 0.9, z + 0.48, 2.65, 0.82);
  const fogo = luz(g, boca, 1.03, z + 0.62, 0xff6921, 9, 5.4);
  por('tronco', m.casca, [x - 0.12, 0.45, z + 1.02], [0.87, 0.68, 0.87]);
  bigorna(g, x - 0.12, 0.78, z + 1.02, 0.77);
  // Bancada, martelo e suporte com lâminas em descanso.
  for (const s of lados) {
    por('bloco', m.madeira, [x + 1.2 + s * 0.53, 0.55, z + 0.56], [0.14, 0.85, 0.5]);
    por('bloco', m.madeira, [x + 1.1, 1.32 + s * 0.47, z - 0.81], [1.58, 0.14, 0.18]);
  }
  por('bloco', m.madeira, [x + 1.2, 1, z + 0.56], [1.52, 0.18, 0.78]);
  por('bloco', m.madeira, [x + 1.23, 1.17, z + 0.64], [0.76, 0.09, 0.1], 0xffffff, [0, 0.4, 0]);
  por('bloco', m.simples, [x + 0.94, 1.2, z + 0.78], [0.22, 0.23, 0.39], ferro, [0, 0.4, 0]);
  for (let i = 0; i < 4; i++) {
    const u = x + 0.56 + i * 0.33;
    por('bloco', m.simples, [u, 1.22, z - 0.65], [0.14, 1.48, 0.08], 0x8a8f98);
    por('bloco', m.simples, [u, 1.97, z - 0.65], [0.31, 0.08, 0.13], bronze);
    por('tronco', m.madeira, [u, 2.19, z - 0.65], [0.11, 0.43, 0.11]);
  }
  return fogo;
}

function barril({ m, por }, x, z) {
  por('tronco', m.madeira, [x, 0.5, z], [0.78, 0.96, 0.78]);
  for (const y of [0.14, 0.72, 0.95]) {
    const d = 0.86 - y * 0.24;
    por('tronco', m.simples, [x, y, z], [d, 0.085, d], ferro);
  }
}

function porta({ m, por }, x, z, lado, aberta) {
  const u = x + lado * (aberta ? 1.01 : 0.34);
  for (let i = -1; i <= 1; i++) {
    por('bloco', m.madeira, [u + i * 0.22, 1.06, z], [0.208, 1.96, 0.1], 0xedbd87);
  }
  for (const y of [0.35, 1.79]) por('bloco', m.madeira, [u, y, z + 0.07], [0.68, 0.14, 0.1]);
  por('bloco', m.madeira, [u, 1.07, z + 0.07], [0.11, 1.51, 0.1], 0xe0b285, [0, 0, lado * 0.37]);
}

function barraca(g) {
  const { m, por } = g;
  const { x, z, largura } = loja;
  const frente = z + 0.42;
  g.escurecer(x, z, 5.1, 4.5);
  por('bloco', m.madeira, [x, 1.1, z - 0.52], [largura - 0.12, 2.19, 1.77]);
  por('bloco', m.simples, [x, 1.06, frente], [1.41, 2.07, 0.1], 0x201411);
  for (const s of lados) {
    por('bloco', m.madeira, [x + s * 1.3, 1.18, frente], [0.17, 2.36, 0.2]);
    por('bloco', m.madeira, [x, 2.44, z - 0.32 + s * 0.61], [3.13, 0.18, 1.4], 0xd89f6a, [s * 0.43, 0, 0]);
    for (let i = 0; i < 9; i++) {
      por('tronco', m.casca, [x - 1.48 + i * 0.37, 2.56, z - 0.32 + s * 0.61],
        [0.12, 1.4, 0.12], 0xffffff, [Math.PI / 2 + s * 0.43, 0, 0]);
    }
  }
  barril(g, x + 1.14, z + 0.98);
  barril(g, x + 1.16, z + 0.28);
  for (const y of [0.34, 1]) {
    por('bloco', m.madeira, [x - 1.04, y, z + 0.94], [0.65, 0.64, 0.64]);
    for (const a of [-0.78, 0.78]) por('bloco', m.madeira, [x - 1.04, y, z + 1.28], [0.77, 0.08, 0.06], 0xffdbad, [0, 0, a]);
  }
  const fechada = conjunto(g, partes => {
    for (const s of lados) {
      porta(partes, x, frente + 0.11, s, false);
      for (let i = 0; i < 11; i++) {
        const f = i / 10;
        partes.por('elo', m.simples, [x + s * f * 0.88, 1.02 + f * f * 0.41, frente + 0.32],
          [0.175, 0.12, 0.18], 0x939390, [0.83 * (i % 2), 0, s * f * 0.79]);
      }
    }
    partes.por('elo', m.simples, [x, 1.02, frente + 0.37], [0.33, 0.45, 0.28], bronze);
    partes.por('bloco', m.simples, [x, 0.86, frente + 0.38], [0.43, 0.35, 0.13], 0xe4b151);
    partes.por('bloco', m.simples, [x, 0.84, frente + 0.46], [0.065, 0.15, 0.04], 0x261c18);
    for (let i = -5; i <= 5; i++) {
      const u = x + i * 0.272, h = 2.41 + 0.007 * i * i;
      const cor = i % 3 ? 0xbf9160 : 0x846444;
      partes.por('bloco', m.simples, [u, h, z + 0.49], [0.275, 0.085, 1.82], cor, [0.43, 0, 0]);
      partes.por('bloco', m.simples, [u, h - 0.46, z + 1.31], [0.274, 0.25, 0.07], cor);
    }
  });
  const aberta = conjunto(g, partes => {
    for (const s of lados) porta(partes, x, frente + 0.11, s, true);
    partes.por('bloco', m.madeira, [x, 0.87, frente + 0.18], [1.42, 0.15, 0.52]);
    partes.por('bloco', m.luz, [x + 0.44, 1.23, frente + 0.23], [0.24, 0.39, 0.24]);
    for (const y of [1.01, 1.45]) partes.por('bloco', m.ferro, [x + 0.44, y, frente + 0.23], [0.32, 0.07, 0.32]);
    brilho(partes, x + 0.44, 1.24, frente + 0.4, 2, 0.85);
  });
  return { aberta, fechada };
}

function terrenoVazio(g, lote, coberto) {
  const { x, z, largura, fundo } = lote;
  const { m, por, sorte } = g;
  g.escurecer(x, z, largura * 1.5, fundo * 1.45);
  por('bloco', m.pisoLote, [x, 0, z], [largura, 0.035, fundo], 0xffd9a0);
  const a = largura / 2 - 0.09, b = fundo / 2 - 0.09;
  for (const s of lados) {
    for (const [u, v] of [[s*a, b], [s*a, -b], [s*a, 0], [0, s*b]]) {
      por('tronco', m.casca, [x + u, 0.43, z + v], [0.16, 0.93, 0.16]);
      por('tronco', m.simples, [x + u, 0.78, z + v], [0.17, 0.07, 0.17], 0xba925a);
    }
    for (const d of lados) {
      faixa(g, [[x, 0.74, z + s*b], [x + d*a/2, 0.52, z + s*b], [x + d*a, 0.74, z + s*b]], 0.044, 0xbc9256);
      faixa(g, [[x + s*a, 0.74, z], [x + s*a, 0.54, z + d*b/2], [x + s*a, 0.74, z + d*b]], 0.044, 0xbc9256);
    }
  }
  if (coberto) {
    for (const s of lados) {
      por('tronco', m.casca, [x, 0.98, z + s*0.73], [0.14, 1.94, 0.14]);
      for (const d of lados) {
        por('tronco', m.casca, [x + d*1.04, 0.59, z + s*0.73], [0.13, 1.16, 0.13]);
      }
      for (let i = -4; i <= 4; i++) {
        const v = z + i * 0.208;
        const y = 1.42 + i*i*0.009;
        por('bloco', m.simples, [x + s * 0.56, y, v], [1.41, 0.064, 0.216],
          i % 4 ? 0xd6bc8e : 0xb39470, [0, 0, -s * 0.58]);
      }
    }
    por('tronco', m.casca, [x, 1.85, z], [0.14, 2.1, 0.14], deitado);
  } else {
    for (let i = 0; i < 8; i++) {
      por('tronco', m.casca, [x - 0.8 + i%3 * 0.31, 0.2 + Math.floor(i/3) * 0.28, z - 0.6],
        [0.36, 1.45, 0.36], 0xffffff, [0, 0, Math.PI / 2]);
    }
    for (let i = 0; i < 7; i++) {
      por('bloco', m.madeira, [x + 0.52, 0.12 + Math.floor(i/2) * 0.17, z + 0.28 + i%2 * 0.32],
        [1.48, 0.15, 0.3], 0xffdbac, [0, -0.12 + sorte(-0.04, 0.04), 0]);
    }
    for (let i = 0; i < 18; i++) {
      const r = sorte(0.33, 0.57);
      por('rocha', m.pedra, [x - 0.85 + sorte(-0.36, 0.36), 0.2 + i * 0.023, z + sorte(0, 0.74)],
        [r, r, r], 0xf5dfc6, [sorte(), sorte(), sorte()]);
    }
  }
}

function trilhos({ m, por }) {
  const rota = estradas[0];
  for (let i = 1; i < rota.length; i++) {
    const [x, z] = rota[i - 1], [u, v] = rota[i];
    const a = Math.atan2(u - x, v - z);
    const comprimento = Math.hypot(u - x, v - z);
    const margem = i === 1 ? 1.12 : 0;
    const ponto = (d, lado, y) => [x + d * Math.sin(a) + lado * Math.cos(a), y,
      z + d * Math.cos(a) - lado * Math.sin(a)];
    for (let d = margem; d < comprimento; d += 0.64) {
      por('bloco', m.madeira, ponto(d, 0, 0.016), [1.81, 0.066, 0.21], 0xccae90, [0, a, 0]);
    }
    for (const s of lados) {
      const centro = (comprimento + margem) / 2;
      por('bloco', m.ferro, ponto(centro, s*0.57, 0.066), [0.095, 0.08, comprimento - margem], 0xffffff, [0, a, 0]);
      por('bloco', m.simples, ponto(centro, s*0.57, 0.113), [0.072, 0.022, comprimento - margem], 0x998d82, [0, a, 0]);
    }
  }
}

function marco(g, x, z, cor) {
  const { m, por } = g;
  por('tronco', m.casca, [x, 1.12, z], [0.21, 2.34, 0.21]);
  por('bloco', m.madeira, [x + 0.18, 1.88, z], [1.32, 0.38, 0.13]);
  por('bloco', m.madeira, [x + 0.83, 1.88, z], [0.275, 0.275, 0.13], 0xffffff, [0, 0, Math.PI/4]);
  for (const s of lados) {
    faixa(g, [[x, 1.87, z + 0.1], [x + s*0.16, 1.51, z + 0.17],
      [x + s*0.32, 1, z + 0.23], [x + s*0.3, 0.72 + 0.14*s, z + 0.3]], 0.18, cor);
  }
}

export function montarPraca(g) {
  g.m.pisoLote = g.m.terra.clone();
  g.m.pisoLote.vertexColors = false;
  g.m.pisoLote.transparent = false;
  g.m.halo = radial([[0, 1], [0.2, 0.5], [0.58, 0.1], [1, 0]]);
  const espada = pedestal(g);
  const fogo = oficina(g);
  const portas = barraca(g);
  terrenoVazio(g, lotes[0], true);
  terrenoVazio(g, lotes[1], false);
  trilhos(g);
  marco(g, 3.98, -3.18, 0x1f8a8c);
  marco(g, 7.17, 1.48, 0xd99a16);
  return (t, jogo) => {
    const presente = !jogo.poderes.includes('corte');
    const aberta = jogo.conexoes.includes('ogum');
    const mudou = espada.visible !== presente || portas.aberta.visible !== aberta || portas.fechada.visible === aberta;
    espada.visible = presente;
    portas.aberta.visible = aberta;
    portas.fechada.visible = !aberta;
    fogo.intensity = 9 + 0.91 * Math.sin(t * 6) + 0.57 * Math.sin(t * 13);
    return mudou;
  };
}
