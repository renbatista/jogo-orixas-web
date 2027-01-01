import * as T from 'three';
import { construtor } from './geometria.js';
import { blindado, golpes, travasArena } from './ferreiro.js';
import { alturaOgum, arenaOgum } from './ogum.js';

const piso = alturaOgum(arenaOgum.z);
function montar(cena,m,desenhar) {
  const grupo = new T.Group();
  cena.add(grupo);
  const g = construtor(grupo,m);
  desenhar(g);
  g.montar();
  return grupo;
}

function fornalha(cena,m) {
  const base = montar(cena,m,({por}) => {
    for (let i=0; i<14; i++) {
      const a = i*Math.PI/7;
      for (const y of [0.35,0.99]) {
        por('bloco',m.pedra,[1.47*Math.sin(a),y,1.33*Math.cos(a)],[0.65,0.62,0.59],0x664033,[0,a,0]);
      }
    }
    for (const y of [0.19,0.67,1.36]) por('elo',m.ferro,[0,y,0],[3.71,3.36,1.32],0xc78059,[Math.PI/2,0,0]);
    for (const s of [-1,1]) {
      por('bloco',m.ferro,[s*1.26,1.62,-0.98],[0.38,3.25,0.4]);
      for (let i=0; i<8; i++) por('elo',m.ferro,[s*0.9,3.1-i*0.21,-0.84],
        [0.29,0.36,0.28],0xffb181,[0,i%2,0]);
    }
    por('bloco',m.ferro,[0,3.25,-0.98],[3.3,0.38,0.54]);
  });
  base.position.set(arenaOgum.x,piso,arenaOgum.z);
  const fogo = montar(base,m,({por,sorte}) => {
    for (let i=0; i<52; i++) {
      const a = sorte(0,6.28), r = sorte(0,1.18);
      por('rocha',m.luz,[r*Math.cos(a),sorte(0.1,0.45),r*Math.sin(a)],
        [0.57,sorte(0.5,1.96),0.52],i%3 ? 0xff4107 : 0xff9e32,[sorte(-0.4,0.4),0,sorte(-0.4,0.4)]);
    }
  });
  fogo.position.y = 1.12;
  const luz = new T.PointLight(0xff5f17,36,9);
  luz.position.set(0,1.36,0.68);
  fogo.add(luz);
  return fogo;
}

function martelo(cena,m) {
  return montar(cena,m,({por}) => {
    por('tronco',m.madeira,[0,0.82,0],[0.24,3.28,0.24],0xdf9051);
    for (const y of [-0.74,0.56,1.64]) por('tronco',m.ferro,[0,y,0],[0.38,0.21,0.38]);
    por('bloco',m.ferro,[0,2.22,0],[1.87,0.88,0.86],0xbb6846);
    for (const s of [-1,1]) {
      por('bloco',m.ferro,[s*0.89,2.22,0],[0.29,1.1,1.05],0xffbe80);
      por('bloco',m.luz,[s*0.64,2.22,0.45],[0.085,0.79,0.06],0xff650d);
    }
    for (let i=0; i<9; i++) por('elo',m.ferro,[0.24*i,0.25-Math.sin(i*Math.PI/8)*0.82,0.2],
      [0.39,0.31,0.3],0xffbd87,[i%2,0,0]);
  });
}

function circulo(cena,interno,cor,opacidade) {
  const malha = new T.Mesh(new T.RingGeometry(interno,1,80),new T.MeshBasicMaterial({
    color:cor, transparent:true, opacity:opacidade, depthWrite:false, toneMapped:false,
  }));
  malha.rotation.x = -Math.PI/2;
  cena.add(malha);
  return malha;
}

function avisos(cena) {
  const borda = circulo(cena,0.94,0xff6e35,0.96);
  const area = circulo(cena,0,0xed4218,0.23);
  const tempo = circulo(cena,0.94,0xffed99,1);
  const limite = circulo(cena,0.98,0xffbd52,0.79);
  const onda = circulo(cena,0.88,0xffd56b,0.94);
  const aco = new T.Group();
  cena.add(aco);
  return (e,m) => {
    const a = e?.ataque;
    const prepara = e?.preparo>0;
    borda.visible = area.visible = tempo.visible = prepara;
    limite.visible = prepara && a.tipo === 'martelo';
    onda.visible = !!e?.onda;
    if (prepara) {
      for (const p of [borda,area,tempo,limite]) p.position.set(a.x,piso+0.18,a.z);
      area.scale.setScalar(a.raio);
      borda.scale.setScalar(a.raio);
      tempo.scale.setScalar(a.raio*(1-e.preparo/a.preparo));
      limite.scale.setScalar(golpes.onda.raio);
    }
    if (e?.onda) {
      onda.position.set(e.onda.x,piso+0.21,e.onda.z);
      onda.scale.setScalar(e.onda.raio);
    }
    aco.visible = a?.tipo === 'corrente' && (prepara || e.golpeVisual>0);
    if (aco.visible) {
      if (!aco.children.length) montar(aco,m,({por}) => {
        for (let i=0; i<25; i++) por('elo',m.ferro,[0.26*i,0,0],[0.43,0.32,0.34],0xffb274,[i%2,0,0]);
      });
      aco.position.set(e.x,piso+0.54,e.z);
      aco.scale.x = prepara ? 0.37 : a.raio/6.24;
      aco.rotation.y = prepara ? -e.preparo : (0.36-e.golpeVisual)*17.45;
    }
  };
}

function mecanismos(cena,m) {
  const correntes = travasArena.map(c => {
    const corrente = montar(cena,m,({por}) => {
      // O elo brilhante marca a trava do mesmo modo que na oficina.
      for (let i=0; i<26; i++) {
        const a = 2*Math.PI*i/26;
        const alvo = i === 0 || i === 13;
        por('elo',alvo ? m.luz : m.ferro,[1.63*Math.sin(a),1.14,1.92*Math.cos(a)],
          alvo ? [0.8,0.6,0.44] : [0.68,0.41,0.38],0xffffff,[0,a,0]);
      }
      por('tronco',m.luz,[0,2.37,0],[1.35,0.16,1.35],0xff670e);
    });
    corrente.position.set(c.x,piso,c.z);
    return corrente;
  });
  const placas = [-1,1].map(lado => montar(cena,m,({por}) => {
    for (let i=0; i<4; i++) {
      por('bloco',m.ferro,[lado*0.66,1.64+i*0.41,0.69],[1.23,0.38,0.21],0xff852a,[0,lado*0.27,lado*0.11]);
      por('bloco',m.luz,[lado*0.64,1.54+i*0.41,0.88],[1.1,0.08,0.09],0xff7514,[0,0,lado*0.11]);
    }
  }));
  const nucleo = montar(cena,m,({por}) => {
    por('elo',m.ferro,[0,0,0],[1.32,1.32,0.85]);
    por('rocha',m.luz,[0,0,0.12],[0.93,0.93,0.95],0xffad48);
  });
  return (jogo,t) => {
    const e = jogo.ferreiro;
    nucleo.visible = !!e && e.fase >= 2 && !blindado(e);
    if (nucleo.visible) {
      nucleo.position.set(e.x,piso+2.75,e.z+0.72);
      nucleo.scale.setScalar(1+0.09*Math.sin(8*t));
    }
    for (const [i,c] of correntes.entries()) {
      c.visible = !!e && travasArena[i].disponivel(jogo);
      placas[i].visible = c.visible;
      if (c.visible) placas[i].position.set(e.x,piso,e.z);
    }
  };
}

// As ferramentas não são coletáveis. Destinos fixos mantêm a cena após recarga.
function ferramentas(cena,m) {
  const pecas = [];
  for (let i=0; i<14; i++) {
    const a = 2*Math.PI*i/14, raio = 4+i%4;
    const p = montar(cena,m,({por}) => {
      por('tronco',m.madeira,[0,0,0],[0.16,1.55,0.16],0xedb677);
      if (i%3 === 0) {
        for (const s of [-1,1]) por('bloco',m.ferro,[s*0.34,0.6,0],[0.78,0.16,0.2],0xbdc7ca,[0,0,-s*0.27]);
      } else if (i%3 === 1) {
        por('bloco',m.ferro,[0,0.65,0],[0.81,0.34,0.38]);
      } else {
        por('rocha',m.ferro,[0,0.77,0],[0.72,0.95,0.16]);
      }
    });
    pecas.push({p,a,x:arenaOgum.x+Math.cos(a)*raio,z:arenaOgum.z+Math.sin(a)*raio});
  }
  return jogo => {
    const fim = jogo.conexoes.includes('ogum');
    const d = jogo.desmonte;
    const mudou = pecas[0].p.visible !== fim || !!d;
    for (const {p,a,x,z} of pecas) {
      p.visible = fim;
      if (!fim) continue;
      const f = d ? Math.min(1,d.tempo/(0.94+0.31*Math.sin(a))) : 1;
      const h = (1-f)*(2.5+5*f);
      p.position.set(x+(1-f)*((d?.x ?? x)-x),piso+0.27+h,z+(1-f)*((d?.z ?? z)-z));
      p.rotation.set(Math.PI/2+(1-f)*Math.PI*2,a*3,0);
    }
    return mudou;
  };
}

export function visualFerreiro(cena,m) {
  const espalhar = ferramentas(cena,m);
  const fogo = fornalha(cena,m);
  const arma = martelo(cena,m);
  const sinal = avisos(cena);
  const blindagem = mecanismos(cena,m);
  return (jogo,t) => {
    const e = jogo.ferreiro;
    sinal(e,m);
    blindagem(jogo,t);
    const mudou = espalhar(jogo);
    fogo.visible = !jogo.conexoes.includes('ogum') && (!e || e.foles.length < 2);
    fogo.scale.y = (e?.foles.length === 1 ? 0.5 : 1)+Math.sin(t*10)*0.095;
    arma.visible = !!e?.vida;
    if (!arma.visible) return mudou;
    const lado = e.olharX>0 ? -1 : 1;
    const golpe = e.ataque?.tipo === 'martelo';
    arma.position.set(e.x+lado*1.49,piso+2.1,e.z+0.57);
    arma.scale.x = -lado;
    arma.rotation.z = -lado*(golpe && e.golpeVisual ? 2.1 : e.preparo ? 0.15 : 0.46);
    return mudou;
  };
}
