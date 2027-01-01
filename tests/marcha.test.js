import test from 'node:test';
import assert from 'node:assert/strict';
import { animarCorpo, atualizarPasso } from '../js/animacao.js';
import { atacar, ferir } from '../js/combate.js';
import { iniciarJornada, atualizarJogo, interacao } from '../js/jornada.js';
import { forja, distancia } from '../js/mapa.js';
import { livre } from '../js/movimento.js';
import { salvar, carregar } from '../js/save.js';

const parado = { x:0, z:0 }, leste = { x:1, z:0 }, norte = { x:0, z:-1 };
const perto = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' ≠ '+b);
const partida = (x=80,z=-14) => iniciarJornada({ x,z,vida:100,poderes:['corte'],conexoes:[] });
const velocidade = j => Math.hypot(j.marcha.velocidade.x,j.marcha.velocidade.z);

test('acelera em 100 ms e freia em 120 ms, com a mesma distância a 30, 60 e 120 Hz', () => {
  for (const hz of [30,60,120]) {
    const j = partida();
    for (let i=0; i<hz/10; i++) {
      atualizarJogo(j,leste,false,1/hz);
      perto(velocidade(j),5.4*(i+1)*10/hz);
    }
    perto(j.x,80+0.27);
    atualizarJogo(j,leste,false,0.1);
    perto(j.x,80+0.27+0.54);
    atualizarJogo(j,parado,false,0.06);
    perto(velocidade(j),2.7);
    atualizarJogo(j,parado,false,0.06);
    assert.equal(velocidade(j),0);
    perto(j.x,80+0.27+0.54+0.324);
    atualizarJogo(j,parado,false,0.1);
    assert.equal(j.marcha.distancia,0);
  }
});

test('diagonal respeita o teto, analógico é proporcional e a troca de direção curva a velocidade', () => {
  const j = partida();
  atualizarJogo(j,{x:1,z:1},false,0.1);
  perto(velocidade(j),5.4);
  atualizarJogo(j,{x:0.3,z:0.4},false,0.1);
  perto(velocidade(j),2.7);
  atualizarJogo(j,leste,false,0.1);
  atualizarJogo(j,norte,false,0.05);
  perto(j.marcha.velocidade.x,2.7);
  perto(j.marcha.velocidade.z,-2.7);
  atualizarJogo(j,norte,false,0.05);
  perto(j.marcha.velocidade.z,-5.4);
});

test('carvão limita a 58% inclusive ao pegar em movimento e usar meio analógico', () => {
  const j = partida(80,-223);
  atualizarJogo(j,norte,false,0.1);
  j.carregandoCarvao = true;
  atualizarJogo(j,norte,false,0.1);
  assert.ok(j.carregandoCarvao);
  perto(velocidade(j),5.4*0.58);
  perto(j.marcha.distancia,5.4*0.58*0.1);
  atualizarJogo(j,{x:0,z:-0.5},false,0.1);
  perto(velocidade(j),5.4*0.58/2);
});

test('ataque, hitstop e retorno da morte não deixam impulso', () => {
  const j = partida();
  atualizarJogo(j,leste,false,0.1);
  const x = j.x;
  atacar(j);
  assert.equal(velocidade(j),0);
  for (let i=0;i<9;i++) atualizarJogo(j,parado,false,0.1);
  perto(j.x,x+0.65);
  atualizarJogo(j,leste,false,0.1);
  j.hitstop = 0.04;
  atualizarJogo(j,norte,false,0.05);
  assert.equal(velocidade(j),0);
  atualizarJogo(j,norte,false,0.1);
  ferir(j,100);
  assert.equal(velocidade(j),0);
  for (let i=0;i<18;i++) atualizarJogo(j,parado,false,0.1);
  assert.equal(j.z,0);
  assert.equal(velocidade(j),0);
});

test('forja, vista fixa, checkpoint e troca de mapa zeram a velocidade', () => {
  const hub = partida(forja.x,forja.z+3.1);
  atualizarJogo(hub,norte,false,0.1);
  assert.equal(atualizarJogo(hub,parado,true,0.1),'forja');
  assert.equal(velocidade(hub),0);
  const j = partida(84,-394);
  atualizarJogo(j,norte,false,0.1);
  atualizarJogo(j,parado,true,0.1);
  assert.ok(j.vista);
  atualizarJogo(j,norte,false,0.1);
  assert.equal(velocidade(j),0);
  const k = partida(70,-105.3);
  atualizarJogo(k,norte,false,0.1);
  assert.equal(k.checkpointOgum,'roca');
  assert.equal(velocidade(k),0);
  const volta = partida(80,-1);
  atualizarJogo(volta,norte,false,0.1);
  assert.equal(interacao(volta),'Voltar');
  atualizarJogo(volta,norte,true,0.1);
  assert.equal(velocidade(volta),0);
});

test('desliza na lateral sem atravessar e congela o passo ao empurrar uma parede', () => {
  const j = partida(85.5,-14);
  const c = { passo:1, inclinacao:0 };
  const diagonal = {x:1,z:-1};
  for (let i=0;i<10;i++) {
    const anterior = {x:j.x,z:j.z};
    atualizarJogo(j,diagonal,false,0.05);
    assert.ok(livre(j,j.poderes));
    perto(j.x,85.5);
    assert.ok(j.z<anterior.z);
    perto(j.marcha.distancia,distancia(j,anterior));
    atualizarPasso(c,j,j.marcha.distancia,0.05);
  }
  // A componente tangencial termina a curva nos primeiros 100 ms.
  atualizarJogo(j,leste,false,0.1);
  assert.ok(j.marcha.distancia>0);
  atualizarPasso(c,j,j.marcha.distancia,0.1);
  const fase = c.passo;
  for (let i=0;i<10;i++) {
    atualizarJogo(j,leste,false,0.1);
    assert.equal(atualizarPasso(c,j,j.marcha.distancia,0.1),0);
    assert.equal(c.passo,fase);
  }
  atualizarJogo(j,norte,false,0.1);
  perto(atualizarPasso(c,j,j.marcha.distancia,0.1),fase+0.27*1.85);
});

test('apoio, elevação e inclinação acompanham a fase e a velocidade, sem afundar os pés', () => {
  const j = partida(), c = { passo:0, inclinacao:0 };
  j.frente = leste;
  for (const fracao of [1,0.5]) {
    const d = 1.5/1.85;
    atualizarPasso(c,j,d,d/(5.4*fracao));
    animarCorpo(c,j,'andando',0);
    perto(c.y,0.035*fracao);
    assert.ok(c.rotacao<0 && c.rotacao>=-4*Math.PI/180);
    atualizarPasso(c,j,d,d/(5.4*fracao));
    animarCorpo(c,j,'desarmadoAndando',0);
    perto(c.escalaX,1+0.01*fracao);
    perto(c.escalaY,1-0.015*fracao);
    perto(c.y,0);
  }
  const fase = c.passo;
  atualizarPasso(c,j,0,1);
  animarCorpo(c,j,'guarda',1);
  perto(c.rotacao,0);
  assert.equal(c.passo,fase);
});

test('salvar em movimento preserva a posição e deixa o vetor fora do save v3', () => {
  const j = partida();
  atualizarJogo(j,norte,false,0.1);
  let dados;
  globalThis.localStorage = {setItem:(_,s)=>dados=JSON.parse(s),getItem:()=>JSON.stringify(dados)};
  try {
    salvar(j);
    assert.equal(dados.versao,3);
    assert.ok(!('marcha' in dados));
    const k = iniciarJornada(carregar());
    assert.equal(distancia(k,j),0);
    assert.equal(velocidade(k),0);
  } finally {
    delete globalThis.localStorage;
  }
});
