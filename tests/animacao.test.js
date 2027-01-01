import test from 'node:test';
import assert from 'node:assert/strict';
import { animarCorpo, atualizarRastro, criarRastro, avancoAte } from '../js/animacao.js';
import { ATOS, pose } from '../js/protagonista.js';
import { atacar, combater, ferir } from '../js/combate.js';
import { iniciarJornada } from '../js/jornada.js';

const perto = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' ≠ '+b);
const partida = () => iniciarJornada({ x:80,z:-14,vida:100,poderes:['corte'],conexoes:[] });

test('guarda visual preserva os limiares de impacto, de encadeamento e de cancelamento andando', () => {
  for (const [ato,impacto,janela] of [[1,0.155,0.25],[2,0.15,0.24]]) {
    const j = partida();
    j.ato = ato;
    combater(j,impacto-0.001);
    assert.equal(j.impactoAplicado,false);
    combater(j,0.001);
    assert.equal(j.impactoAplicado,true);
    j.tempoAto = janela-0.001;
    atacar(j);
    assert.equal(j.ato,ato);
    assert.ok(j.filaCombo);
    combater(j,0.001);
    assert.equal(j.ato,ato+1);

    for (const tempo of [janela,0.45,0.519,0.52,0.759]) {
      const k = partida();
      k.ato = ato;
      combater(k,tempo);
      if (tempo >= 0.52) assert.equal(pose(k,0,0).folha,'guarda');
      else assert.equal(pose(k,0,0).folha,'combo');
      assert.equal(k.ato,ato);
      atacar(k);
      assert.equal(k.ato,ato+1);
    }
    const k = partida();
    k.ato = ato;
    combater(k,0.519,k.frente);
    assert.equal(k.ato,ato);
    combater(k,0.001,k.frente);
    assert.equal(k.ato,0);
    k.ato = ato;
    combater(k,0.76);
    assert.equal(k.ato,0);
  }
});

test('avanço desacelera sem mudar as distâncias em quadros curtos, longos ou encadeados', () => {
  for (const [ato,distancia] of [[1,0.65],[2,0.8],[3,1.05]]) {
    const cfg = ATOS[ato];
    const metade = cfg.instanteImpacto + (cfg.temposMs[2]+cfg.temposMs[3])/2000;
    perto(avancoAte(cfg,metade),distancia*0.75);
    for (const dt of [1/120,1/60,0.05,0.1,0.4]) {
      const j = partida();
      j.ato = ato;
      j.frente = {x:1,z:1};
      while (j.ato) combater(j,dt);
      perto(Math.hypot(j.x-80,j.z+14),distancia);
    }
  }
  const j = partida();
  atacar(j);
  for (let i=0; i<100 && j.ato; i++) {
    if (j.ato<3 && !j.filaCombo) atacar(j);
    combater(j,0.01);
  }
  perto(-14-j.z,0.65+0.8+1.05);
});

test('antecipação, inclinação e dano alteram apenas o corpo visual, sem deslocar o pé lógico', () => {
  const j = partida(), c = {};
  j.ato = 1;
  j.frente = {x:1,z:0};
  j.tempoAto = 0.155;
  animarCorpo(c,j,'combo',0);
  perto(c.x,-0.04);
  perto(c.escalaY,0.97);
  j.tempoAto = 0.285;
  animarCorpo(c,j,'combo',0);
  perto(c.rotacao,-4*Math.PI/180);
  j.frente = {x:0,z:-1};
  animarCorpo(c,j,'combo',0);
  perto(c.rotacao,0);
  perto(c.escalaY,0.97);
  j.ato = 0;
  ferir(j,10);
  animarCorpo(c,j,'dano',0);
  perto(c.z,0.12);
  perto(c.rotacao,3.5*Math.PI/180);
  combater(j,0.18);
  animarCorpo(c,j,'dano',0);
  perto(c.z,0);
  perto(c.rotacao,0);
  assert.deepEqual([j.x,j.z],[80,-14]);
});

test('rastro amostra a cada 35 ms só nos quadros rápidos e conserva o estado de cada cópia', () => {
  const j = partida(), r = criarRastro();
  j.ato = 2;
  j.frente = {x:-1,z:0};
  j.tempoAto = 0.149;
  atualizarRastro(r,j,0.1,3);
  assert.equal(r.cursor,0);
  j.tempoAto = 0.15;
  atualizarRastro(r,j,0.001,3);
  assert.equal(r.cursor,1);
  const f = r.copias[0];
  const inicial = { ...f };
  assert.deepEqual([f.folha,f.quadro,f.linha,f.espelho],['combo',8,2,true]);
  perto(f.x,80.04);
  perto(f.y,3);
  perto(f.escalaY,0.97);
  perto(f.opacidade,0.32);
  j.x -= 0.6;
  j.tempoAto += 0.07;
  atualizarRastro(r,j,0.07,4);
  assert.equal(r.cursor,3);
  assert.equal(r.copias[2].quadro,9);
  perto(f.opacidade,0.16);
  assert.deepEqual({...f,idade:0,opacidade:0.32},inicial);
  atualizarRastro(r,j,0.07,4); // hitstop, sem repetir a pose
  assert.equal(r.cursor,3);
  perto(f.opacidade,0);
  j.tempoAto = 0.34;
  atualizarRastro(r,j,0.12,4);
  assert.equal(r.cursor,4);
  j.tempoAto = 0.7;
  atualizarRastro(r,j,0.36,4);
  assert.ok(r.copias.every(c => c.opacidade===0));
});

test('o pool de 12 entradas é reutilizado nos três atos sem capturar a pose final', () => {
  const r = criarRastro(), originais = r.copias.slice(), j = partida();
  for (const ato of [1,2,3]) {
    j.ato = ato;
    for (let i=0; i<12; i++) {
      j.tempoAto = i*0.05;
      atualizarRastro(r,j,0.05,0);
    }
  }
  assert.equal(r.copias.length,12);
  assert.equal(r.cursor,1);
  assert.ok(r.copias.every((f,i) => f===originais[i] && [2,3].includes(f.quadro%6)));
});

test('fantasma mantém a postura do instante do dano, sem aplicá-lo a amostras anteriores', () => {
  const j = partida(), r = criarRastro(), corpo = {};
  j.ato = 2;
  j.frente = {x:1,z:0};
  j.tempoAto = 0.185;
  ferir(j,10);
  atualizarRastro(r,j,0.05,0);
  animarCorpo(corpo,j,'combo',0);
  perto(r.copias[0].x,j.x-0.04);
  perto(r.copias[0].rotacao,0);
  perto(r.copias[1].x,j.x+corpo.x);
  perto(r.copias[1].rotacao,corpo.rotacao);
});
