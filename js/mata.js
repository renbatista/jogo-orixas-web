import { borda } from './terreno.js';
import { arvore, distanciaEstrada } from './mapa.js';

export function folhagem({ m, por, sorte }, x, y, z, raio, quantidade) {
  const cores = [0xc4eb8a, 0x789e65, 0xa1c975, 0xffdf83, 0x86b868];
  for (let i = 0; i < quantidade; i++) {
    const angulo = i * 2.4;
    const d = raio * sorte(0.05, 0.66);
    const escala = raio * sorte(0.74, 1.35);
    por('plano', m.copa, [x + d*Math.sin(angulo), y + sorte(-0.31, 0.35)*raio, z + d*Math.cos(angulo)],
      [escala, escala, 1], cores[i % cores.length], [sorte(-1.5, 0.25), angulo, sorte(-2, 2)]);
  }
}

// Raízes expostas, tronco torcido e galhos baixos que sustentam as lanternas.
export function arvoreDoFundo(g, lanterna) {
  const { x, z } = arvore;
  const { ramo, por, m, sorte } = g;
  g.escurecer(x, z, 9, 6);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4;
    const p = (r, y, t = a) => [x + r*Math.sin(t), y, z + r*Math.cos(t)];
    const base = p(1.36, 0.34);
    const cotovelo = p(sorte(1.8, 2.45), 0.18, a+0.23);
    ramo(base, p(0.76, sorte(2.4, 4.3), a-0.53), sorte(0.65, 1.15));
    ramo(base, cotovelo, 0.58);
    ramo(cotovelo, p(sorte(2.65, 3.75), -0.12), 0.33);
    por('rocha', m.pedra, p(sorte(1.65, 2.4), 0.13, a-0.3), [0.79, 0.64, 0.81], 0x9b9c6a, [a,a,0]);
    folhagem(g, ...p(2.05, 0.33), 0.81, 5);
  }
  ramo([x, 0, z], [x-0.36, 5.9, z], 2.85);
  for (let i = 0; i < 11; i++) {
    const a = 2.4*i, dx = Math.sin(a), dz = Math.cos(a);
    const junta = [x+dx*2.3, sorte(3.6,5.2), z+dz*1.6];
    const ponta = [x+dx*4.8, sorte(5.1,6.9), z+dz*3.2];
    ramo([x, 2.5, z], junta, 1.03);
    ramo(junta, ponta, 0.67);
    ramo(junta, [ponta[0]+0.6, ponta[1]+1, ponta[2]-0.8], 0.34);
    folhagem(g, ...ponta, 2.95, 22);
  }
  folhagem(g, x, 6.7, z, 4.3, 30);
  for (const s of [-1,1]) {
    const galho = [x+s*3.9, 4.14, z+1.35];
    ramo([x, 3.7, z], galho, 0.35);
    for (const d of [1.66, 2.92, 3.78]) {
      const h = sorte(1.8, 3.1);
      const u = x+s*d, v = z+d*0.35;
      por('bloco', m.madeira, [u,(4+h)/2,v], [0.034,4-h,0.034]);
      lanterna(u, h, v);
    }
  }
}

function bosque(g, leve, fase) {
  const { sorte, ramo, escurecer } = g;
  for (let i = 0; i < (leve ? 145 : 235); i++) {
    const x = sorte(-29, 29), z = fase ? sorte(-48, 5) : sorte(-30, 8);
    if (fase ? Math.abs(x) < 10 && z > -35
      : (Math.hypot(x, z) < 12 || distanciaEstrada(x,z) < 2.9 || (z > -3 && Math.abs(x) < 17))) continue;
    const altura = sorte(5.1, 10.2), d = sorte(-1, 1);
    const espessura = sorte(0.52, 1.39);
    escurecer(x,z,5,4);
    ramo([x,-0.24,z], [x+d,altura,z], espessura);
    for (const s of [-1,1]) {
      const ponta = [x+d+s*1.8, altura-1.3, z+s];
      ramo([x+d*0.5, altura*0.4,z], ponta, espessura*0.42);
      folhagem(g, ...ponta, 3.2, leve ? 4 : 8);
    }
    folhagem(g, x, altura, z, 4.6, 8);
  }
}

export function mata(g, leve, fase = false) {
  const { por, m, sorte, escurecer } = g;
  bosque(g, leve, fase);
  // Sementes fixas, com tufos mais densos na borda da mata.
  for (let i = 0; i < (leve ? 2000 : 4700); i++) {
    const x = sorte(-21,21), z = fase ? sorte(-37,4) : sorte(-19,20);
    const margem = fase ? Math.abs(x)-6 : borda(x,z);
    if (margem < -0.38) continue;
    const bordaAlta = fase ? Math.abs(x)>7 : Math.hypot(x,z)>10.8;
    const y = bordaAlta ? Math.min(0.23*margem, 1.1) : 0;
    if (i % 9 === 0) {
      const r = sorte(0.15,0.65) * (bordaAlta ? 1.9 : 1);
      por('rocha', m.pedra, [x,y,z], [r*1.2,r,r], i%2 ? 0xb8ae8e : 0x979c61, [sorte(),sorte(),sorte()]);
      escurecer(x,z,r*2,r*2);
    } else {
      const r = sorte(0.3,0.86) * (bordaAlta && margem>0.32 ? 1.8 : 1);
      folhagem(g, x,y+r*0.23,z,r, leve ? 2 : 4);
      if (i%7 === 0) por('rocha', m.simples, [x,y+r*0.62,z], [0.095,0.12,0.095], i%2 ? 0xe7aa31 : 0xffefd0);
    }
  }
}
