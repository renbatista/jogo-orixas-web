import * as T from 'three';
import { construtor } from './geometria.js';
import { anguloCorrente, comprimento, duracaoQueda, pendulos, suporte } from './perigos-ogum.js';
import { alturaOgum, atalhoOgum, carga } from './ogum.js';
import { boca, correntesPatio, fole, patioLivre } from './puzzles-ogum.js';

function grupo(cena, m, criar) {
  const objeto = new T.Group();
  const g = construtor(objeto,m);
  criar(g);
  g.montar();
  cena.add(objeto);
  return objeto;
}

// O mesmo elo dourado marca a altura de corte em cada mecanismo.
function pendente(cena, m, elos, destaque, folga = 0) {
  return grupo(cena,m,({ por }) => {
    for (let i = 0; i < elos; i++) {
      const f = i/(elos-1), alvo = i === destaque;
      por('elo',alvo ? m.luz : m.ferro,[folga*Math.sin(f*Math.PI),-i*0.23,0],
        alvo ? [0.48,0.57,0.44] : [0.3,0.4,0.32],0xffffff,[0,alvo ? 0 : i%2,0]);
    }
  });
}

function montarPatio(cena,m) {
  const [esq,centro,dir] = correntesPatio;
  const y = 4.5;
  const trilho = grupo(cena,m,({ por }) => {
    por('bloco',m.madeira,[centro.x,y,centro.z],[19.6,0.23,0.24]);
    for (const x of [60.25,79.75]) por('tronco',m.casca,[x,y/2,centro.z],[0.42,y,0.42]);
    // Dois cabos retos unem a polia central ao contrapeso e à grade lateral.
    for (const [x,h,z] of [[74,4.85,-184.75],[atalhoOgum.x,3.1,atalhoOgum.portao]]) {
      const n = Math.ceil(Math.hypot(x-centro.x,z-centro.z)/0.25);
      for (let i=0; i<n; i++) {
        const f = i/n;
        por('elo',m.ferro,[centro.x+(x-centro.x)*f, y+(h-y)*f, centro.z+(z-centro.z)*f],
          [0.3,0.42,0.3],0xffcf92,[Math.PI/2,i%2,-Math.atan2(x-centro.x,z-centro.z)]);
      }
    }
    por('tronco',m.ferro,[centro.x,y,centro.z],[0.96,0.51,0.96],0xd8bd8b,[Math.PI/2,0,0]);
    por('bloco',m.ferro,[centro.x,0.1,centro.z],[0.92,0.2,0.92]);
    for (const c of [esq,dir]) {
      por('elo',m.ferro,[c.x,y,c.z],[0.54,0.61,0.5]);
    }
  });
  const cordas = correntesPatio.map(c => {
    const p = pendente(trilho,m,c.tensa ? 19 : 15,11,c.tensa ? 0 : 0.36);
    p.position.set(c.x,y-0.17,c.z);
    return p;
  });
  return (jogo,t) => {
    const visivel = patioLivre(jogo);
    const mudou = trilho.visible !== visivel;
    trilho.visible = visivel;
    if (visivel) cordas.forEach((p,i) => {
      const c = correntesPatio[i];
      p.visible = jogo.correnteSolta !== c.id;
      p.rotation.z = c.tensa ? 0 : Math.sin(t*2.4+i)*0.23;
    });
    return mudou;
  };
}

function montarOficina(cena,m) {
  const bomba = grupo(cena,m,({ por }) => {
    for (let i = 0; i <= 8; i++) {
      por('tronco', i%2 ? m.ferro : m.madeira,[0,0.16+i*0.19,0],
        [i%2 ? 1.85 : 2,0.24,1.8],i%2 ? 0x875236 : 0xffcf84);
    }
    por('bloco',m.madeira,[0.6,1.87,0],[2.7,0.2,0.27]);
    por('tronco',m.ferro,[-1.1,0.8,0],[0.57,1.5,0.57],0xaab4bf,[0,0,Math.PI/2]);
  });
  bomba.position.set(fole.x+0.35,0,fole.z);
  const trava = pendente(cena,m,10,5);
  trava.position.set(fole.x+0.35,2.22,fole.z+0.85);
  const elo = trava.children.find(malha => malha.material === m.luz);
  const cesta = grupo(cena,m,({ por,sorte }) => {
    por('tronco',m.ferro,[0,0.31,0],[0.92,0.62,0.92],0xbc8060,[0,0,Math.PI]);
    for (let i=0; i<14; i++) por('rocha',m.pedra,[sorte(-0.28,0.28),sorte(0.6,0.76),sorte(-0.25,0.25)],
      [0.44,0.4,0.38],0x29232e,[sorte(),sorte(),0]);
  });
  const brasas = grupo(cena,m,({ por,sorte }) => {
    for (let i=0; i<60; i++) {
      const x = sorte(-0.8,0.8), h = sorte(0.19,1.75-Math.abs(x));
      por('rocha',m.luz,[x,h/2,sorte(0,0.48)],[0.38,h,0.37],
        i%4 ? 0xff540e : 0xffdd57,[0,sorte(),sorte(-0.26,0.26)]);
    }
  });
  brasas.position.set(boca.x,0.42,-240.13);
  const halo = new T.Sprite(new T.SpriteMaterial({
    map: m.halo, color: 0xff8322, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  halo.position.set(0,0.72,0.75);
  halo.scale.setScalar(4);
  brasas.add(halo);
  const fogo = new T.PointLight(0xff711d,21,8);
  fogo.position.set(0,1,1.1);
  brasas.add(fogo);
  return (jogo,t) => {
    const etapa = jogo.puzzlesOgum.etapaForja;
    const mudou = brasas.visible !== (etapa === 3) || trava.visible !== (etapa < 2);
    trava.visible = etapa < 2;
    elo.material = etapa === 1 ? m.luz : m.ferro;
    bomba.scale.y = 1-jogo.folego*0.004;
    cesta.visible = !!jogo.carvaoCaido || jogo.carregandoCarvao || etapa === 1 || etapa === 2;
    if (jogo.carregandoCarvao) cesta.position.set(jogo.x+0.92,0.77,jogo.z+0.35);
    else if (jogo.carvaoCaido) cesta.position.set(jogo.carvaoCaido.x,0,jogo.carvaoCaido.z);
    else cesta.position.set(boca.x,0.4,-239.67);
    brasas.visible = etapa === 3;
    const pulso = 0.09*Math.sin(11*t)+0.07*Math.sin(17*t);
    brasas.scale.y = 1+pulso;
    fogo.intensity = 21*(1+pulso);
    return mudou;
  };
}

function montarRamal(cena,m) {
  const correntes = pendulos.map(a => {
    const fio = pendente(cena,m,16,3);
    fio.position.set(a.x,4.12,a.z);
    grupo(fio,m,({ por }) => {
      por('rocha',m.ferro,[0,-comprimento,0],[1.17,1.15,1.17],0xce7556);
      por('elo',m.ferro,[0,-comprimento,0],[1.22,1.22,1.15],0xffb373,[Math.PI/2,0,0]);
    });
    return fio;
  });
  return jogo => {
    let mudou = false;
    const angulo = anguloCorrente(jogo.tempoOgum);
    correntes.forEach((fio,i) => {
      const ativa = pendulos[i].disponivel(jogo);
      if (ativa !== fio.visible) mudou = true;
      fio.visible = ativa;
      fio.rotation.z = angulo;
    });
    return mudou;
  };
}

function montarCarga(cena,m) {
  const { x,z,largura,fundo } = carga;
  const y = alturaOgum(z);
  const trava = grupo(cena,m,({ por }) => {
    por('bloco',m.ferro,[suporte.x,y+1.52,z],[0.78,2.25,0.78],0xb15632);
    // A fratura atravessa a face da braçadeira, junto ao elo do tirante.
    for (let i=0; i<4; i++) {
      por('bloco',m.luz,[suporte.x+(i%2-0.5)*0.08,y+0.66+i*0.38,z+0.41],
        [0.085,0.52,0.065],0xffba60,[0,0,i%2 ? 0.68 : -0.68]);
    }
    por('elo',m.luz,[suporte.x,y+2.31,z+0.42],[0.48,0.57,0.44]);
    for (const s of [-1,1]) {
      for (let i=0; i<9; i++) por('elo',m.ferro,[x+s*2.21,y+5.75-i*0.2,z],
        [0.32,0.37,0.32],0xffffff,[0,i%2,0]);
    }
  });
  const palete = grupo(cena,m,({ por,escurecer }) => {
    por('bloco',m.madeira,[0,0.16,0],[largura,0.32,fundo]);
    for (const i of [-1,0,1]) {
      const u = i*1.47;
      por('bloco',m.madeira,[u,1,0],[1.41,1.4,2.84],0xd28e59);
      for (const s of [-1,1]) {
        por('bloco',m.ferro,[u+s*0.49,1,0],[0.12,1.46,2.89]);
        por('bloco',m.madeira,[u,1,s*1.45],[0.16,1.83,0.08],0xffc180,[0,0,s*0.77]);
      }
    }
    escurecer(0,0,7.4,4.6);
  });
  palete.position.set(x,y+4,z);
  return jogo => {
    const suspensa = suporte.disponivel(jogo);
    const mudou = trava.visible !== suspensa || (jogo.cargaCaida && palete.position.y !== y);
    trava.visible = suspensa;
    const t = suspensa ? 0 : 1-jogo.quedaCarga/duracaoQueda;
    palete.position.y = y+4*(1-t*t);
    palete.rotation.x = Math.atan(1/7)*t;
    return mudou;
  };
}

export function visuaisPuzzles(cena,m) {
  const patio = montarPatio(cena,m);
  const oficina = montarOficina(cena,m);
  const ramal = montarRamal(cena,m);
  const alta = montarCarga(cena,m);
  return (jogo,t) => {
    const a = patio(jogo,t), b = oficina(jogo,t);
    const c = ramal(jogo), d = alta(jogo);
    return a || b || c || d;
  };
}
