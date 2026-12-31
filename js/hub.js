import * as T from 'three';
import { aberta, regioes } from './mapa.js';
import { construtor } from './geometria.js';
import { montarPraca } from './praca.js';
import { arvoreDoFundo, mata } from './mata.js';
import { terreno } from './terreno.js';
import { radial } from './materiais.js';

function iluminarCaminhos(g) {
  const { por, m, cena } = g;
  const material = new T.SpriteMaterial({
    map: m.halo, blending: T.AdditiveBlending, opacity: 0.86, depthWrite: false,
    color: 0xff982a, toneMapped: false,
  });
  function lanterna(x, y, z) {
    por('bloco', m.luz, [x,y,z], [0.24,0.42,0.24]);
    for (const s of [-1,1]) {
      por('bloco', m.ferro, [x,y+s*0.235,z], [0.38,0.069,0.38], 0x442b1a);
      for (const d of [-1,1]) por('bloco', m.madeira, [x+s*0.13,y,z+d*0.13], [0.032,0.42,0.032]);
    }
    por('tronco', m.ferro, [x,y+0.32,z], [0.34,0.13,0.34], 0x483323);
    const halo = new T.Sprite(material);
    halo.position.set(x,y+0.07,z+0.22);
    halo.scale.setScalar(2.38);
    cena.add(halo);
  }
  arvoreDoFundo(g, lanterna);
  for (const s of [-1,1]) {
    for (const [x,z] of [[4.65,-2.1],[3.38,4.35],[9.45,6.4],[2.1,12.6],[8.9,-6.25]]) {
      por('tronco', m.casca, [s*x,0.93,z], [0.18,1.92,0.18]);
      por('tronco', m.pedra, [s*x,0.26,z], [0.44,0.57,0.44]);
      lanterna(s*x,2.14,z);
    }
    const luz = new T.PointLight(0xff882a, 8, 5.6);
    luz.position.set(2.2*s, 2.25, -5.8);
    cena.add(luz);
  }
}

function portais(g) {
  const bruma = new T.SpriteMaterial({
    map: radial([[0,0.96],[0.3,0.78],[0.63,0.35],[1,0]]),
    color: 0xc2bbaf, depthWrite: false, opacity: 0.68,
  });
  const portoes = regioes.map(fase => {
    const { x,z,angulo } = fase.saida;
    const placa = new T.Group();
    placa.position.set(x,0,z);
    placa.rotation.y = angulo;
    g.cena.add(placa);
    const { por, montar, m } = construtor(placa, g.m);
    for (const s of [-1,1]) {
      por('tronco',m.casca,[s*1.86,1.49,0],[0.36,3.1,0.36]);
      por('bloco',m.simples,[s*1.86,2.26,0],[0.38,0.32,0.38],fase.cor);
      por('bloco',m.simples,[s*2.1,1.83,0],[0.23,1.25,0.12],fase.cor,[0,0,s*0.36]);
    }
    montar();
    const tranca = new T.Group();
    placa.add(tranca);
    const grade = construtor(tranca,m);
    for (const s of [-1,1]) {
      for (const y of [0.38,1.62]) grade.por('bloco',m.madeira,[0,y,s*0.1],[3.81,0.2,0.14]);
      grade.por('bloco',m.madeira,[0,1,s*0.03],[3.7,0.17,0.14],0xffd798,[0,0,s*0.37]);
    }
    for (let i = -4; i <= 4; i++) grade.por('tronco',m.casca,[i*0.37,1,0],[0.12,1.96,0.12]);
    grade.montar();
    const nevoa = [];
    for (let i = 0; i < 6; i++) {
      const nuvem = new T.Sprite(bruma);
      nuvem.scale.set(5, 3+i%3, 1);
      nuvem.position.set(i%3-1, 0.53+0.41*(i%3), i<3 ? 1.4 : 2.9);
      tranca.add(nuvem);
      nevoa.push(nuvem);
    }
    return { fase, tranca, nevoa };
  });
  return (t, conexoes) => {
    let mudou = false;
    for (const { fase, tranca, nevoa } of portoes) {
      const fechada = !aberta(fase, conexoes);
      if (tranca.visible !== fechada) mudou = true;
      tranca.visible = fechada;
      if (fechada) nevoa.forEach((n,i) => { n.position.x = i%3-1+Math.sin(t*0.38+i)*0.55; });
    }
    return mudou;
  };
}

export function hub(g, leve) {
  terreno(g, leve);
  const praca = montarPraca(g);
  iluminarCaminhos(g);
  const atualizarPortais = portais(g);
  mata(g, leve);
  g.montar();
  return (t,jogo) => {
    const alterou = atualizarPortais(t,jogo.conexoes);
    return praca(t,jogo) || alterou;
  };
}
