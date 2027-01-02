import test from 'node:test';
import assert from 'node:assert/strict';
import { combater, ferir } from '../js/combate.js';
import { criarGrupo } from '../js/encontros.js';
import { tiposOgum } from '../js/inimigos.js';
import { atualizarJogo, iniciarJornada, interacao, orientacao } from '../js/jornada.js';
import { distancia, inicio, regioes } from '../js/mapa.js';
import { deslocar, livre, mover } from '../js/movimento.js';
import { areaOgum, areasOgum, arenasOgum, checkpoints } from '../js/ogum.js';
import { carregar, salvar } from '../js/save.js';

const parado = { x: 0, z: 0 };
const vivos = j => j.inimigos.filter(e => e.vida > 0);
const tick = (j, dt = 0.05) => atualizarJogo(j, parado, false, dt);
function partida(x,z) {
  return iniciarJornada({ x,z, vida:100, poderes:['corte'], conexoes:[] });
}
function ir(j,x,z) {
  Object.assign(j,{x,z});
  tick(j);
}
function limpar(j,area) {
  for (const e of vivos(j)) if (e.area === area) e.vida = 0;
  tick(j);
}
function morrer(j) {
  assert.ok(ferir(j,200));
  for (let i = 0; i < 60 && j.retorno; i++) tick(j);
  assert.equal(j.vida,100);
  assert.equal(j.arena,null);
}

test('reservas em piso livre, IDs únicos e áreas de descanso sem encontros', () => {
  const ids = new Set();
  for (const [i,n] of [[1,2],[3,3],[5,1],[6,1]]) {
    const area = areasOgum[i];
    for (let onda=1; onda<=n; onda++) {
      for (const e of criarGrupo(area,onda)) {
        assert.ok(livre(e,['corte']));
        assert.equal(areaOgum(e),area);
        assert.equal(e.vida,e.parametros.vida);
        assert.ok(!ids.has(e.id));
        ids.add(e.id);
      }
    }
  }
  assert.equal(ids.size,14);
  for (const [x,z] of [[80,-10],[70,-108],[80,-238],[90,-275],[80,-416]]) {
    const j = partida(x,z);
    assert.ok(vivos(j).every(e => e.area === areaOgum(j).id));
    if (z !== -416) assert.deepEqual(j.inimigos,[]);
  }
  assert.deepEqual(vivos(partida(73,-370)).map(e=>e.tipo), ['menor','menor','automato']);
});

test('trilhos ensinam um por vez, tanto após a queda quanto ao passar correndo', () => {
  const j = partida(80,-30);
  assert.equal(j.inimigos.length,1);
  assert.match(orientacao(j,false), /Combine os cortes/);
  const [primeiro] = j.inimigos;
  tick(j);
  assert.ok(primeiro.andando);
  primeiro.vida = 0;
  tick(j);
  assert.equal(j.inimigos.length,2);
  assert.equal(vivos(j).length,1);
  assert.equal(j.inimigos[1].emPausa,false);
  const corrida = partida(80,-38);
  ir(corrida,81,-46);
  tick(corrida);
  assert.equal(vivos(corrida).length,2);
  assert.deepEqual(corrida.inimigos.map(e=>e.emPausa),[true,false]);
  assert.equal(corrida.inimigos[0].preparo,0);
  ir(corrida,80,-42);
  assert.deepEqual(corrida.inimigos.map(e=>e.emPausa),[false,true]);
  limpar(corrida,'trilhos');
  ir(corrida,70,-108);
  ir(corrida,80,-38);
  assert.equal(vivos(corrida).length,0);
});

test('ao sair da área cancela o golpe e o perseguidor retorna sem atravessar a divisa', () => {
  const j = partida(80,-29);
  const [e] = j.inimigos;
  for (let i=0; i<70; i++) tick(j);
  assert.ok(distancia(e,e.origem)>6);
  const p = deslocar(e,0,20,j.poderes);
  assert.equal(areaOgum(p).id,'trilhos');
  assert.ok(p.z<=-28);
  Object.assign(e,p,{preparo:0.01});
  j.vida=100;
  j.invulneravel=0;
  ir(j,80,-27.9);
  assert.equal(e.preparo,0);
  for (let i=0; i<100; i++) tick(j);
  assert.equal(j.vida,100);
  assert.equal(distancia(e,e.origem),0);
  assert.equal(areaOgum(e).id,'trilhos');
});

test('raio de perseguição, preparo, dano e recuperação seguem os parâmetros de cada tipo', () => {
  const fora = partida(80,-32);
  const [primeiro] = fora.inimigos;
  Object.assign(fora,{x:84,z:-53});
  combater(fora,0.1);
  assert.equal(primeiro.andando,false);
  for (const [x,z,tipo] of [[80,-38,'menor'],[73,-376,'automato'],[84,-319,'maior']]) {
    const j = partida(x,z);
    const e = j.inimigos.find(e=>e.tipo === tipo);
    j.inimigos = [e];
    const cfg = tiposOgum[tipo];
    combater(j,0.02);
    assert.equal(e.preparo,cfg.preparo);
    combater(j,cfg.preparo-0.02);
    assert.equal(j.vida,100);
    combater(j,0.03);
    assert.equal(j.vida,100-cfg.dano);
    assert.equal(e.espera,cfg.recuperacao);
    assert.ok(e.golpeVisual>0);
  }
});

test('pátio trava os dois sentidos, só muda de onda ao limpar e não abre o atalho', () => {
  const j = partida(76,-164);
  assert.equal(j.arena,null);
  ir(j,76,-166.5);
  for (const [i,n] of [2,3,3].entries()) {
    assert.equal(j.arena,'patio');
    assert.equal(j.ondas.patio,i+1);
    assert.equal(vivos(j).length,n);
    assert.equal(vivos(j).filter(e=>e.tipo==='automato').length,i===2 ? 1 : 0);
    assert.ok(mover(j,{x:0,z:1},5,j.poderes).z < -165);
    const saida = {...j,x:70,z:-185};
    assert.ok(deslocar(saida,0,-8,j.poderes).z > -187);
    vivos(j)[0].vida=0;
    tick(j);
    assert.equal(j.ondas.patio,i+1);
    assert.equal(vivos(j).length,n-1);
    limpar(j,'patio');
  }
  assert.equal(j.arena,null);
  assert.ok(deslocar({...j,x:70,z:-185},0,-8,j.poderes).z < -187);
  assert.ok(deslocar({...j,x:69,z:-171},0,15,j.poderes).z < -164);
  assert.deepEqual(j.desbloqueios,[]);
  assert.deepEqual(j.conexoes,[]);
  ir(j,80,-238);
  ir(j,70,-170);
  assert.equal(j.arena,null);
  assert.equal(vivos(j).length,0);
});

test('combate com comandos reais vence as ondas e o mini-chefe sem conceder a conexão', () => {
  for (const [x,z,id] of [[76,-166.2,'patio'],[84,-315,'ramal']]) {
    const j = partida(x,z);
    assert.equal(j.arena,id);
    const limites = arenasOgum[id];
    for (let i=0; i<1200 && j.arena; i++) {
      const alvo = vivos(j).sort((a,b)=>distancia(j,a)-distancia(j,b))[0];
      const d = distancia(j,alvo);
      const dir = {x:(alvo.x-j.x)/(d||1), z:(alvo.z-j.z)/(d||1)};
      atualizarJogo(j,dir,d<3.1 && i%4===0,0.05);
      assert.ok(j.z < limites.sul && j.z > limites.norte);
      assert.ok(!j.retorno);
    }
    assert.equal(j.arena,null);
    assert.equal(vivos(j).length,0);
    assert.equal(j.miniChefeOgumDerrotado,id==='ramal');
    assert.deepEqual(j.conexoes,[]);
    assert.deepEqual(j.desbloqueios,[]);
    assert.equal(j.nivelEspada,1);
  }
});

test('morte reinicia apenas a partir do checkpoint e preserva os encontros anteriores', () => {
  const j = partida(80,-37);
  limpar(j,'trilhos');
  limpar(j,'trilhos');
  ir(j,70,-108);
  ir(j,70,-175);
  limpar(j,'patio');
  assert.equal(j.ondas.patio,2);
  morrer(j);
  assert.equal(distancia(j,checkpoints[0]),0);
  ir(j,80,-35);
  assert.equal(vivos(j).length,0);
  ir(j,70,-175);
  assert.equal(j.ondas.patio,1);
  for (let i=0;i<3;i++) limpar(j,'patio');
  ir(j,80,-238);
  ir(j,84,-315);
  vivos(j)[0].vida=1;
  morrer(j);
  assert.equal(distancia(j,checkpoints[1]),0);
  ir(j,70,-175);
  assert.equal(vivos(j).length,0);
  assert.equal(j.arena,null);
  ir(j,84,-315);
  assert.equal(vivos(j)[0].vida,tiposOgum.maior.vida);
  limpar(j,'ramal');
  ir(j,73,-371);
  limpar(j,'alta');
  morrer(j);
  ir(j,84,-315);
  assert.equal(j.arena,null);
  ir(j,73,-371);
  assert.equal(vivos(j).length,3);
});

test('ramal fecha, abre após a vitória, não repete após reentrada ou recarga e o hub permanece seguro', t => {
  const anterior = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  let dados;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>JSON.stringify(dados),setItem:(_,valor)=>{dados=JSON.parse(valor);},
  }});
  t.after(()=>{
    if (anterior) Object.defineProperty(globalThis,'localStorage',anterior);
    else delete globalThis.localStorage;
  });
  const j = partida(80,-38);
  limpar(j,'trilhos');
  limpar(j,'trilhos');
  ir(j,84,-315);
  assert.equal(j.arena,'ramal');
  for (const dz of [-20,20]) {
    const p=deslocar(j,0,dz,j.poderes);
    assert.ok(p.z > -327 && p.z < -313);
  }
  limpar(j,'ramal');
  assert.equal(j.arena,null);
  assert.ok(deslocar(j,0,-20,j.poderes).z < -327);
  ir(j,80,0);
  assert.equal(interacao(j),'Voltar');
  atualizarJogo(j,parado,true,0.05);
  assert.equal(distancia(j,inicio),0);
  assert.deepEqual(j.inimigos,[]);
  assert.equal(ferir(j,1000),false);
  assert.equal(j.miniChefeOgumDerrotado,true);
  salvar(j);
  assert.equal(dados.versao,3);
  assert.equal(dados.miniChefeOgumDerrotado,true);
  for (const jogo of [j,iniciarJornada(carregar())]) {
    ir(jogo,regioes[0].saida.x+1,regioes[0].saida.z+1);
    atualizarJogo(jogo,parado,true,0.05);
    ir(jogo,80,-38);
    assert.equal(vivos(jogo).length,1);
    ir(jogo,84,-315);
    assert.equal(jogo.arena,null);
    assert.ok(!jogo.inimigos.some(e=>e.tipo==='maior'));
  }
  Object.assign(dados,{fase:'ogum',x:84,z:-315});
  assert.equal(iniciarJornada(carregar()).arena,null);
  for (const valor of [false,undefined,null,1,'true',{},[]]) {
    dados.miniChefeOgumDerrotado = valor;
    assert.equal(iniciarJornada(carregar()).arena,'ramal');
  }
  Object.assign(dados,{versao:2,miniChefeOgumDerrotado:true});
  assert.equal(iniciarJornada(carregar()).arena,'ramal');
});

test('sem checkpoint reinicia nos trilhos e o checkpoint final reinicia apenas a Estrada alta', () => {
  const j = partida(80,-38);
  limpar(j,'trilhos');
  morrer(j);
  assert.equal(distancia(j,regioes[0].entrada),0);
  ir(j,80,-37);
  assert.equal(j.ondas.trilhos,1);
  assert.equal(vivos(j)[0].vida,tiposOgum.menor.vida);
  limpar(j,'trilhos');
  limpar(j,'trilhos');
  ir(j,84,-315);
  limpar(j,'ramal');
  ir(j,73,-370);
  limpar(j,'alta');
  ir(j,80,-416);
  assert.equal(j.checkpointOgum,'portao');
  morrer(j);
  assert.equal(distancia(j,checkpoints[2]),0);
  ir(j,73,-370);
  assert.equal(vivos(j).length,3);
  assert.ok(vivos(j).every(e=>e.area==='alta' && e.vida===e.vidaMax));
  assert.equal(j.miniChefeOgumDerrotado,true);
  assert.equal(j.ondas.trilhos,2);
});

test('Trilhos preservam a primeira aproximação e ensinam a sair da marca no segundo combate', () => {
  const j = partida(81,-50);
  const [primeiro,segundo] = j.inimigos;
  assert.equal(primeiro.parametros.firme,undefined);
  assert.equal(segundo.parametros.firme,true);
  assert.equal(segundo.vida,105);

  let acertouDurantePreparo = false;
  let antes = segundo.vida;
  for (let i=0; i<240 && segundo.vida; i++) {
    const d = distancia(j,segundo);
    const ataque = i%5===0 && d<3.15 && j.ato<3 && !j.filaCombo;
    atualizarJogo(j,{ x:segundo.x-j.x, z:segundo.z-j.z },ataque,1/60);
    if (antes > segundo.vida && segundo.preparo > 0) acertouDurantePreparo = true;
    antes = segundo.vida;
  }
  assert.equal(acertouDurantePreparo,true);
  assert.equal(segundo.vida,0);
  assert.equal(j.vida,88);
});
