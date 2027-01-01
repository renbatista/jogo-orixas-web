import * as T from 'three';
import { margemOgum, alturaOgum } from './ogum.js';
import { construtor } from './geometria.js';
import { terreno, ponte } from './terreno.js';
import { folhagem } from './mata.js';

function altura(x, z, d) {
  const barranco = Math.max(0, d-0.6) * (0.26 + Math.sin(0.8*x + 0.4*z)*0.09);
  return alturaOgum(z) + barranco;
}

function vegetacao(g, centro, leve) {
  const { m, sorte, por, ramo } = g;
  for (let i = 0; i < (leve ? 1300 : 2600); i++) {
    const x = sorte(51,109), z = centro + sorte(-20,20);
    const d = margemOgum(x,z);
    if (d < -0.2 || (z > -8 && z < -4)) continue;
    const y = altura(x, z, d);
    if (i%12 === 0 && d > 3.7 && margemOgum(x,z-6)>3 && margemOgum(x,z-11)>3) {
      const h = sorte(4.4, 9);
      ramo([x,y-1,z], [x+0.6,y+h,z], sorte(0.55,1.25));
      for (const s of [-1,1]) {
        const ponta = [x+s*1.3, y+h-1, z+s];
        ramo([x,y+h*0.45,z], ponta, 0.41);
        folhagem(g, ...ponta, 3.8, leve ? 5 : 10);
      }
    } else if (d < 8 || i%4 === 0) {
      const r = sorte(0.45,1.3) * (d > 1.1 ? 1.8 : 1);
      if (i%5 === 0) {
        por('rocha', m.pedra, [x,y,z], [1.4*r,r,r], 0x929570, [sorte(),sorte(),sorte()]);
      } else {
        folhagem(g,x,y+r*0.21,z,r,leve ? 2 : 4);
      }
    }
  }
}

// Lotes independentes evitam enviar quase meio quilômetro de mata à GPU.
export function paisagemOgum(cena, m, leve) {
  const trechos = new Map();
  function montar(z) {
    const grupo = new T.Group();
    cena.add(grupo);
    const g = construtor(grupo, m);
    terreno(g, leve, true, { z, margem: margemOgum, altura });
    if (z === 0) ponte(g, 80);
    vegetacao(g, z, leve);
    g.montar();
    trechos.set(z, grupo);
  }
  let atual;
  return z => {
    const centro = Math.round(z/40)*40;
    if (centro === atual) return false;
    atual = centro;
    for (let i = centro-80; i <= centro+40; i += 40) {
      if (i >= -480 && i <= 0 && !trechos.has(i)) montar(i);
    }
    for (const [pos, grupo] of trechos) grupo.visible = pos >= centro-80 && pos <= centro+40;
    return true;
  };
}
