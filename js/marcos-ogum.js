import * as T from 'three';
import { construtor } from './geometria.js';
import { marcoApagado } from './estruturas.js';
import { folhagem } from './mata.js';
import {
  acessoArena, alturaOgum, armadilhasOgum, arenaOgum, arenasOgum, areasOgum, atalhoOgum, checkpoints, estruturasOgum, portaoChefe,
} from './ogum.js';

const azul = 0x12355b, verde = 0x1e6b4f, ferro = 0x8a8f98, ferrugem = 0x8a3b1e;
const lados = [-1, 1];

function corrente({ por, m }, x, y, z, n, passo = 0.15, queda = 0) {
  for (let i = 0; i < n; i++) {
    const f = i/(n-1);
    const horizontal = queda > 0;
    por('elo', m.ferro, [x+(horizontal ? i*passo : 0), y-(horizontal ? queda*4*f*(1-f) : i*passo), z],
      horizontal ? [0.27,0.19,0.25] : [0.19,0.27,0.25], 0xaaa9ac,
      horizontal ? [i%2,0,(f-0.5)*1.1] : [0,i%2,0]);
  }
}

function trilhos({ por, m, sorte }, linha, enterrados = false) {
  for (let i = 1; i < linha.length; i++) {
    const [x,z] = linha[i-1], [u,v] = linha[i];
    const a = Math.atan2(u-x,v-z), d = Math.hypot(u-x,v-z);
    const ponto = (t, l, h) => [x+t*Math.sin(a)+l*Math.cos(a), alturaOgum(z)+h, z+t*Math.cos(a)-l*Math.sin(a)];
    for (let t = 0.36; t < d; t += 0.81) {
      const afundado = enterrados && sorte() < 0.4;
      por('bloco', m.madeira, ponto(t,0,afundado ? -0.06 : 0), [2.38,0.105,0.25],
        0xbda388,[0,a+sorte(-0.03,0.03),0]);
      if (afundado) folhagem({ por,m,sorte }, ...ponto(t,sorte(-1.1,1.1),0.07), 0.49, 3);
    }
    for (const s of lados) {
      por('bloco', m.ferro, ponto(d/2,s*0.76,0.052), [0.14,0.105,d+0.25], 0xc78058,[0,a,0]);
      por('bloco', m.simples, ponto(d/2,s*0.76,0.11), [0.09,0.018,d+0.25], ferro,[0,a,0]);
    }
  }
}

function vagao(g, { x,z }) {
  const grupo = new T.Group();
  grupo.position.set(x,1.34,z);
  grupo.rotation.z = -1.18;
  g.cena.add(grupo);
  const { m,por,montar } = construtor(grupo,g.m);
  por('bloco',m.madeira,[0,0,0],[2.45,0.28,6.4]);
  for (const s of lados) {
    for (let i = 0; i < 5; i++) por('bloco',m.madeira,[s*1.16,0.31+0.29*i,0],[0.14,0.276,6.4],0xdcb68f);
    for (const v of [-3,-1.1,1.1,3]) por('bloco',m.ferro,[s*1.26,0.8,v],[0.12,1.8,0.18]);
    for (const d of lados) {
      por('tronco',m.ferro,[s*1.12,-0.51,d*2.14],[1.17,0.27,1.17],0x654b39,[0,0,Math.PI/2]);
      por('tronco',m.simples,[s*1.3,-0.51,d*2.14],[0.36,0.21,0.36],ferro,[0,0,Math.PI/2]);
    }
  }
  montar();
  g.escurecer(x,z,6,9);
}

function cerca({ m,por }, x,z,u,v, h = 1.3) {
  const n = Math.ceil(Math.hypot(x-u,z-v)/2.1), a = Math.atan2(u-x,v-z);
  for (let i = 0; i <= n; i++) {
    por('tronco',m.casca,[x+(u-x)*i/n,h/2,z+(v-z)*i/n],[0.21,h+0.21,0.21]);
  }
  for (const y of [0.32,0.82]) por('bloco',m.madeira,[(x+u)/2,h*y,(z+v)/2],
    [0.14,0.18,Math.hypot(x-u,z-v)],0xf1d69f,[0,a,0]);
}

function estandarte({ por,m }, x,y,z,cor) {
  por('bloco',m.simples,[x,y,z],[0.82,2.22,0.06],cor);
  for (const dy of [-0.92,0.94]) por('bloco',m.simples,[x,y+dy,z+0.04],[0.84,0.06,0.02],0xe8e3d5);
  por('bloco',m.madeira,[x,y+1.14,z],[1.12,0.14,0.15]);
}

function portico(g, x, z, raio, h, trancado) {
  const { m, por } = g;
  const y = alturaOgum(z);
  for (const s of lados) {
    const u = x+s*raio;
    por('tronco',m.casca,[u,y+h/2,z],[0.68,h,0.68]);
    for (const dy of [0.45,h-0.66,h]) por('bloco',m.ferro,[u,y+dy,z],[0.79,0.26,0.81]);
    estandarte(g,u,y+h-1.5,z+0.46,s<0 ? azul : verde);
  }
  por('bloco',m.madeira,[x,y+h,z],[2*raio+1.7,0.46,0.59]);
  if (trancado) {
    for (let i = -raio; i <= raio; i += 0.29) {
      por('bloco',m.ferro,[x+i,y+h/2,z],[0.23,h,0.22],ferrugem);
    }
    for (const dy of [0.41,h-0.5]) por('bloco',m.ferro,[x,y+dy,z],[2*raio,0.28,0.36]);
    corrente(g,x-raio,y+h*0.73,z+0.27,41,raio/20,1.3);
  }
}

// As folhas móveis usam os mesmos vãos das colisões das arenas.
function gradesDasArenas(cena, m) {
  const grades = {};
  for (const [id, arena] of Object.entries(arenasOgum)) {
    const grupo = new T.Group();
    const g = construtor(grupo, m);
    for (const [x,z,raio] of arena.portoes) {
      for (let dx = -raio; dx <= raio; dx += 0.4) {
        g.por('bloco',m.ferro,[x+dx,1.06,z],[0.14,2.12,0.17],ferrugem);
        g.por('bloco',m.ferro,[x+dx,2.18,z],[0.19,0.19,0.2],ferro,[0,0,Math.PI/4]);
      }
      for (const h of [0.28,1.8]) g.por('bloco',m.ferro,[x,h,z],[2*raio,0.22,0.23]);
      corrente(g,x-raio,1.65,z+0.19,21,raio/10,0.68);
    }
    g.montar();
    grupo.visible = false;
    cena.add(grupo);
    grades[id] = grupo;
  }
  return id => {
    let mudou = false;
    for (const [nome, grade] of Object.entries(grades)) {
      if (grade.visible !== (id === nome)) mudou = true;
      grade.visible = id === nome;
    }
    return mudou;
  };
}

function patio(g) {
  const { m, por } = g;
  for (const x of [60,80]) cerca(g,x,-167,x,-185,1.75);
  for (const [a,b] of [[60,67],[71,74],[78,80]]) cerca(g,a,-165,b,-165);
  for (const [a,b] of [[60,68],[72,80]]) cerca(g,a,-187,b,-187,1.75);
  portico(g,70,-187,2.55,4.65,false);
  por('bloco',m.madeira,[74,4.65,-186],[0.44,0.44,3.1]);
  por('bloco',m.madeira,[75,2.35,-186],[0.4,4.7,0.4]);
  por('bloco',m.madeira,[73,4.65,-187],[4.7,0.42,0.46]);
  por('elo',m.ferro,[74,4.85,-184.75],[1,1,1]);
  corrente(g,74,4.64,-184.72,17);
  for (let i = 0; i < 4; i++) por('bloco',m.ferro,[74.77,1+i*0.29,-185],[1.8,0.27,1.39],0x764739);
  const a = atalhoOgum;
  const grupo = new T.Group();
  g.cena.add(grupo);
  const grade = construtor(grupo,m);
  portico(grade,a.x,a.portao,a.largura/2,3.1,true);
  grade.montar();
  return grupo;
}

function ramal(g) {
  const { por, m } = g;
  trilhos(g, areasOgum[5].secoes.slice(0,5));
  for (const x of [75,93]) cerca(g,x,-313,x,-327,2.1);
  for (const z of [-313,-327]) {
    for (const s of lados) cerca(g,84+9*s,z,84+4*s,z,1.75);
    portico(g,84,z,4.45,4.2,false);
  }
  for (const p of estruturasOgum.filter(o => o.tipo === 'pilar')) {
    const { x,z } = p;
    const h = z === -373 ? 6 : 4.35;
    const y = alturaOgum(z);
    por('bloco',m.madeira,[x,y+h/2,z],[0.6,h,0.6]);
    for (const dy of [0.42,h-0.41]) por('bloco',m.ferro,[x,y+dy,z],[0.68,0.24,0.67]);
    const par = estruturasOgum.find(o => o.tipo === 'pilar' && o.z === z && o.x > x);
    if (!par) continue;
    const meio = (x+par.x)/2;
    por('bloco',m.madeira,[meio,y+h,z],[par.x-x+1.2,0.51,0.6]);
    if (armadilhasOgum.some(a => a.z === z)) continue;
    for (const s of lados) {
      if (h === 6) estandarte(g,meio+s*5.5,y+h-1.66,z+0.38,s<0 ? azul : verde);
      else corrente(g,meio+s*1.76,y+h-0.28,z+0.22,18);
    }
  }
}

function arena(g) {
  const { x,z,raio } = arenaOgum, { m, por } = g;
  portico(g,portaoChefe.x,portaoChefe.z,3.55,5.25,false);
  trilhos(g,[[x,z+12],[x,z-12]]);
  for (let i = 0; i < 66; i++) {
    const a = i*Math.PI/33;
    if (Math.cos(a)>0.95) continue;
    const u = x + raio*Math.sin(a), v = z + raio*Math.cos(a);
    por('bloco',m.pedra,[u,11.1,v],[1.34,2.32,1.31],0x856859,[0,a,0]);
    por('bloco',m.ferro,[u,12.32,v],[1.36,0.24,1.34],ferrugem,[0,a,0]);
  }
  for (const [u,v] of arenaOgum.reservas.foles) {
    for (let i=0; i<9; i++) por('tronco',i%2 ? m.ferro : m.madeira,
      [u,10.32+i*0.24,v],[i%2 ? 3.4 : 3,0.3,3.8],0x865035);
    por('tronco',m.ferro,[u+Math.sign(x-u)*2,11.1,v],[0.69,2.3,0.69],0x52362e,[0,0,Math.PI/2]);
  }
}

function marcoDeDescanso(g, { x,z }) {
  const { m,por } = g, y = alturaOgum(z);
  for (let i = 0; i < 20; i++) {
    const a = i*Math.PI/10;
    por('bloco',m.pedra,[x+1.68*Math.sin(a),y+0.02,z+1.68*Math.cos(a)],
      [0.51,0.09,0.42],0xe8e3d5,[0,a,0]);
  }
  for (const s of lados) {
    const u = x+s*2.5;
    por('tronco',m.pedra,[u,y+0.36,z],[0.67,0.78,0.67]);
    por('tronco',m.casca,[u,y+1.25,z],[0.22,2.53,0.22]);
    por('bloco',m.simples,[u,y+1.57,z+0.13],[0.34,1.28,0.06],s<0 ? azul : verde);
    por('bloco',m.luz,[u,y+2.55,z],[0.28,0.52,0.28]);
    for (const h of [2.25,2.86]) por('bloco',m.ferro,[u,y+h,z],[0.53,0.11,0.56]);
  }
}

function oficina(g, o) {
  const { por,m } = g;
  marcoApagado(g,o);
  for (const s of lados) estandarte(g,o.x+s*3.48,2.04,o.z+2.94,s<0 ? azul : verde);
  trilhos(g,[[80,-224],[80,-232],[74,-238]]);
  // Baldes e lingotes ao lado da boca fria, deixando o vão do fole livre.
  for (let i=0; i<6; i++) {
    por('bloco',m.ferro,[o.x+2.37,0.46+0.19*Math.floor(i/3),o.z+2.3+(i%3)*0.37],
      [1.25,0.18,0.33],0x747b84);
  }
}

export function marcosOgum(cena, m) {
  const g = construtor(cena,m);
  const { por, sorte } = g;
  trilhos(g,areasOgum[1].secoes,true);
  for (const o of estruturasOgum) {
    const { x,z } = o;
    switch (o.tipo) {
      case 'mirante': {
        const y = alturaOgum(z);
        por('tronco',m.casca,[x,y+1.14,z],[0.3,2.32,0.3]);
        por('bloco',m.madeira,[x,y+1.84,z],[1.66,0.7,0.14]);
        por('elo',m.simples,[x,y+1.84,z+0.1],[1.02,0.54,0.16],0xe8e3d5);
        por('rocha',m.simples,[x,y+1.84,z+0.12],[0.28,0.28,0.09],0xe8e3d5);
        break;
      }
      case 'vagao': vagao(g,o); break;
      case 'cerca': cerca(g,x,z-o.fundo/2,x,z+o.fundo/2,0.87); break;
      case 'canteiros':
        for (let i = -4; i <= 4; i++) {
          por('bloco',m.terra,[x,0.13,z+i*1.18],[4.6,0.3,0.96],0x9e7547);
          for (const s of lados) por('bloco',m.madeira,[x,0.17,z+i*1.18+s*0.5],[4.8,0.37,0.09]);
          for (let j = -2; j <= 2; j++) por('tronco',m.casca,[x+j,0.42,z+i*1.18],
            [0.08,0.4,0.08],0xbd9a58,[0,0,sorte(-0.5,0.5)]);
        }
        break;
      case 'forja': oficina(g,o); break;
      case 'carvao':
        for (const s of lados) {
          cerca(g,x+s*2.3,z-2.4,x+s*2.3,z+2.4);
          for (let i=0; i<5; i++) por('bloco',m.madeira,[x,0.15+0.3*i,z+s*2.27],[4.72,0.27,0.16]);
        }
        for (let i=0; i<190; i++) {
          const u=sorte(-1.94,1.94), v=sorte(-1.92,1.92);
          por('rocha',m.pedra,[x+u,2.48-Math.hypot(u,v)*0.5+sorte(-0.16,0.14),z+v],
            [0.86,0.78,0.87],i%3 ? 0x302e35 : 0x48454a,[sorte(),sorte(),sorte()]);
        }
        break;
    }
  }
  const selo = new T.Group();
  cena.add(selo);
  const ferroGrade = construtor(selo,m);
  for (let i=-11; i<=11; i++) ferroGrade.por('bloco',m.ferro,[80+i*0.29,12.6,-420],[0.23,5.2,0.24],ferrugem);
  for (const h of [10.42,14.8]) ferroGrade.por('bloco',m.ferro,[80,h,-420],[7,0.28,0.36]);
  corrente(ferroGrade,76.5,13.8,-419.74,41,0.175,1.3);
  ferroGrade.montar();
  const grade = patio(g);
  const grades = gradesDasArenas(cena,m);
  ramal(g);
  arena(g);
  for (const p of checkpoints) marcoDeDescanso(g,p);
  g.montar();
  const luz = new T.PointLight(0xffbd66,12,6);
  cena.add(luz);
  return jogo => {
    const fechada = jogo.arena === 'patio' || !jogo.desbloqueios.includes(atalhoOgum.flag);
    const selado = !acessoArena(jogo) || jogo.arena === 'arena';
    const mudou = grades(jogo.arena) || grade.visible !== fechada || selo.visible !== selado;
    selo.visible = selado;
    grade.visible = fechada;
    const ponto = checkpoints.find(p => Math.abs(jogo.z-p.z)<18);
    luz.visible = !!ponto;
    if (ponto) luz.position.set(ponto.x,alturaOgum(ponto.z)+2.3,ponto.z);
    return mudou;
  };
}
