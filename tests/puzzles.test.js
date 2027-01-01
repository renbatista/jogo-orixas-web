import test from 'node:test';
import assert from 'node:assert/strict';
import { atacar, ferir } from '../js/combate.js';
import { atualizarJogo, iniciarJornada, interacao } from '../js/jornada.js';
import { inicio, regioes } from '../js/mapa.js';
import { livre, mover } from '../js/movimento.js';
import { atalhoOgum, carga, sobCarga } from '../js/ogum.js';
import { pendulos, suporte } from '../js/perigos-ogum.js';
import { correntesPatio, objetivoPuzzle, patioLivre } from '../js/puzzles-ogum.js';
import { carregar, salvar } from '../js/save.js';

const norte = { x:0, z:-1 }, sul = { x:0, z:1 }, parado = { x:0, z:0 };
const passo = (j, acao = false, dir = parado) => atualizarJogo(j,dir,acao,0.05);
function esperar(j,n) {
  for (let i=0; i<n; i++) passo(j);
}
function partida(x,z,extra = {}) {
  return iniciarJornada({ x,z, vida:100, poderes:['corte'], conexoes:[], ...extra });
}
function combo(j,atos) {
  passo(j,true);
  for (let i=0; i<50 && j.ato; i++) passo(j,j.ato < atos && !j.filaCombo);
  assert.equal(j.ato,0);
  assert.equal(j.ultimoArco.ato,atos);
}
function morrer(j) {
  assert.ok(ferir(j,100));
  esperar(j,36);
  assert.equal(j.retorno,0);
  assert.equal(j.vida,100);
}
function armazenamento(t) {
  const anterior = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const disco = {
    getItem() { return JSON.stringify(this.dados); },
    setItem(_,valor) { this.dados = JSON.parse(valor); },
  };
  Object.defineProperty(globalThis,'localStorage',{ configurable:true, value:disco });
  t.after(() => {
    if (anterior) Object.defineProperty(globalThis,'localStorage',anterior);
    else delete globalThis.localStorage;
  });
  return disco;
}
function limparPatio(j) {
  for (let onda=1; onda<=3; onda++) {
    assert.equal(j.ondas.patio,onda);
    assert.ok(!patioLivre(j));
    for (const e of j.inimigos) e.vida = 0;
    passo(j);
  }
  assert.equal(j.arena,null);
}

test('após as ondas, cada corrente frouxa solta só um menor e se refaz ao fim da luta', () => {
  const j = partida(70,-176);
  limparPatio(j);
  for (const c of correntesPatio.filter(c => !c.tensa)) {
    Object.assign(j,{ x:c.x, z:c.z+2.7, frente:norte });
    combo(j,1);
    const vivos = j.inimigos.filter(e => e.vida);
    assert.equal(vivos.length,1);
    assert.equal(vivos[0].tipo,'menor');
    assert.equal(j.correnteSolta,c.id);
    assert.equal(j.arena,null);
    assert.ok(correntesPatio.every(a => !a.disponivel(j)));
    combo(j,2);
    assert.equal(vivos[0].vida,0);
    assert.ok(c.disponivel(j));
    assert.deepEqual(j.desbloqueios,[]);
  }
});

test('a corrente tensa exige frente e alcance, abre o atalho e resiste à morte e à recarga', t => {
  armazenamento(t);
  const j = partida(70,-173,{ checkpointOgum:'roca' });
  limparPatio(j);
  combo(j,1); // fora do alcance
  Object.assign(j,{ z:-176, frente:sul });
  combo(j,1); // de costas
  assert.deepEqual(j.desbloqueios,[]);
  Object.assign(j,{ z:-176, frente:norte });
  combo(j,1);
  assert.deepEqual(j.desbloqueios,[atalhoOgum.flag]);
  assert.ok(!patioLivre(j));
  morrer(j);
  salvar(j);
  const salvo = iniciarJornada(carregar());
  assert.deepEqual(salvo.desbloqueios,[atalhoOgum.flag]);
  assert.ok(livre({x:atalhoOgum.x,z:atalhoOgum.portao},salvo.poderes,salvo.desbloqueios));
  assert.deepEqual(salvo.conexoes,[]);
});

test('carvão reduz o passo, impede ataques, cai com dano e pode ser recuperado', () => {
  const j = partida(88,-237.5);
  assert.equal(interacao(j),'Pegar carvão');
  passo(j,true);
  assert.ok(j.carregandoCarvao);
  assert.equal(atacar(j),false);
  passo(j,true,sul);
  assert.equal(j.ato,0);
  assert.ok(j.z > -237.5 && j.z < -237.5+5.4*0.05);
  assert.ok(ferir(j,3));
  assert.deepEqual(j.carvaoCaido,{ x:j.x, z:j.z });
  assert.ok(!j.carregandoCarvao);
  passo(j,true);
  assert.ok(j.carregandoCarvao);
  assert.equal(j.carvaoCaido,null);
  Object.assign(j,{ x:70,z:-193 });
  passo(j);
  assert.ok(!j.carregandoCarvao);
  assert.equal(j.puzzlesOgum.etapaForja,0);
});

test('a forja exige entrega, corte e ritmo na ordem, aceita nova tentativa e cura sempre depois', t => {
  armazenamento(t);
  const j = partida(77,-239);
  assert.equal(objetivoPuzzle(j)[1],'Busque carvão');
  combo(j,1);
  assert.equal(j.puzzlesOgum.etapaForja,0);
  Object.assign(j,{ x:88,z:-237 });
  passo(j,true);
  assert.equal(objetivoPuzzle(j)[1],'Leve o carvão à boca da forja');
  for (let i=0; i<110 && j.carregandoCarvao; i++) passo(j,false,{x:-1,z:0});
  assert.equal(j.puzzlesOgum.etapaForja,1);
  assert.equal(objetivoPuzzle(j)[1],'Corte a corrente do fole');
  Object.assign(j,{ x:77,z:-239,frente:norte });
  assert.equal(interacao(j),null);
  combo(j,1);
  assert.equal(objetivoPuzzle(j)[1],'Bombeie o fole na faixa verde');
  assert.equal(interacao(j),'Bombear');
  passo(j,true);
  passo(j,true);
  esperar(j,100);
  assert.equal(j.folego,0);
  assert.equal(j.tempoFole,0);
  assert.equal(j.puzzlesOgum.etapaForja,2);
  salvar(j);
  const k = iniciarJornada(carregar());
  for (let i=0; i<70; i++) passo(k,k.folego<50 && k.puzzlesOgum.etapaForja===2);
  assert.equal(k.puzzlesOgum.etapaForja,3);
  assert.deepEqual(k.conexoes,[]);
  assert.equal(k.nivelEspada,1);
  Object.assign(k,{ x:80,z:-238 });
  passo(k);
  ferir(k,20);
  passo(k);
  assert.equal(k.vida,100);
  salvar(k);
  assert.equal(carregar().puzzlesOgum.etapaForja,3);
});

test('a corrente empurra nos dois sentidos, tira até seis de vida e nunca mata', () => {
  for (const lado of [-1,1]) {
    for (const vida of [1,4,100]) {
      const j = partida(90,-270+lado*0.43,{ vida });
      passo(j);
      assert.ok((j.z+270)*lado > 2);
      assert.equal(j.vida,Math.max(1,vida-6));
      assert.equal(j.retorno,0);
      assert.ok(livre(j,j.poderes));
    }
  }
});

test('cada armadilha só cede ao Ato 3 e continua inativa depois de morrer e recarregar', t => {
  armazenamento(t);
  const j = partida(90,-266,{ checkpointOgum:'forja' });
  for (const a of pendulos) {
    for (const atos of [1,2,3]) {
      Object.assign(j,{ x:a.x,z:a.z+3.2,frente:norte });
      combo(j,atos);
      assert.equal(a.disponivel(j),atos!==3);
    }
    Object.assign(j,{ x:a.x,z:a.z,tempoOgum:0 });
    passo(j);
    assert.equal(j.z,a.z);
  }
  morrer(j);
  salvar(j);
  assert.deepEqual(carregar().puzzlesOgum.armadilhasCortadas,pendulos.map(a => a.id));
});

test('a carga atinge só quem está embaixo, bloqueia perseguição e movimento, com passagem pelos lados', () => {
  const j = partida(suporte.x,suporte.z+2.6);
  const [preso,longe,tanque] = j.inimigos;
  Object.assign(preso,{ x:carga.x,z:carga.z,impacto:1 });
  Object.assign(tanque,{ x:carga.x-1,z:carga.z,impacto:1 });
  Object.assign(longe,{ x:carga.x,z:carga.z-5 });
  combo(j,1);
  assert.ok(j.cargaCaida);
  assert.equal(preso.vida+tanque.vida,0);
  assert.equal(longe.vida,longe.vidaMax);
  assert.equal(suporte.disponivel(j),false);
  Object.assign(j,{x:carga.x,z:carga.z+4});
  esperar(j,45);
  assert.ok(longe.z < carga.z-1.8);
  assert.equal(j.vida,100);
  assert.ok(mover(j,norte,2,j.poderes).z > carga.z+1.8);
  for (const lado of [-1,1]) {
    const p = { ...j, x:carga.x+lado*4 };
    assert.ok(mover(p,norte,1.6,j.poderes).z < carga.z-3);
  }
});

test('sem inimigos a carga ainda cai, não prende o jogador, fica após a morte e volta na reentrada', () => {
  const j = partida(suporte.x-3,suporte.z,{ checkpointOgum:'forja' });
  j.inimigos.forEach(e => { e.vida = 0; });
  j.frente = {x:1,z:0};
  passo(j,true);
  esperar(j,5);
  assert.ok(j.quedaCarga>0);
  Object.assign(j,{ x:carga.x,z:carga.z });
  esperar(j,18);
  assert.ok(j.cargaCaida && !sobCarga(j));
  assert.ok(livre(j,j.poderes));
  morrer(j);
  assert.ok(j.cargaCaida);
  Object.assign(j,regioes[0].entrada);
  passo(j,true);
  assert.equal(j.x,inicio.x);
  assert.equal(j.inimigos.length,0);
  assert.deepEqual(j.cortaveis,[]);
  assert.equal(ferir(j,50),false);
  Object.assign(j,{ x:-12,z:-12 });
  assert.equal(interacao(j),'Entrar');
  passo(j,true);
  assert.ok(suporte.disponivel(j));
});

test('save v3 antigo, campos corrompidos e progresso válido dos puzzles', t => {
  const disco = armazenamento(t);
  salvar(partida(80,0));
  assert.equal(disco.dados.versao,3);
  assert.deepEqual(iniciarJornada(carregar()).puzzlesOgum,{ etapaForja:0,armadilhasCortadas:[] });
  for (const valor of [null,-1,1.5,4,'3',true]) {
    disco.dados.puzzlesOgum = { etapaForja:valor,armadilhasCortadas:'ramal-sul' };
    assert.equal(carregar().puzzlesOgum,undefined);
  }
  disco.dados.puzzlesOgum = { etapaForja:1,armadilhasCortadas:['ramal-sul','ramal-sul',false,'outra'] };
  const j = iniciarJornada(carregar());
  assert.deepEqual(j.puzzlesOgum,{ etapaForja:1,armadilhasCortadas:['ramal-sul'] });
  passo(j,true);
  salvar(j);
  assert.deepEqual(carregar().puzzlesOgum,j.puzzlesOgum);
});

test('morte adiante preserva o menor solto no pátio sem duplicar a penalidade', () => {
  const j = partida(65.4,-176);
  limparPatio(j);
  combo(j,1);
  const corrente = j.correnteSolta;
  assert.ok(corrente);
  Object.assign(j,{ x:80,z:-238,invulneravel:0 });
  passo(j);
  morrer(j);
  assert.equal(j.inimigos.filter(e => e.vida && e.corrente).length,1);
  assert.equal(j.correnteSolta,corrente);
  assert.ok(correntesPatio.every(c => !c.disponivel(j)));
});

test('saída, recarga no hub e reentrada mantêm os três mecanismos permanentes e o selo', t => {
  armazenamento(t);
  const puzzlesOgum = { etapaForja:3, armadilhasCortadas:pendulos.map(a => a.id) };
  const j = partida(80,0,{ puzzlesOgum,desbloqueios:[atalhoOgum.flag] });
  passo(j,true);
  salvar(j);
  const k = iniciarJornada(carregar());
  assert.equal(k.x,inicio.x);
  assert.equal(k.cortaveis.length,0);
  assert.equal(ferir(k,100),false);
  Object.assign(k,{ x:-12,z:-12 });
  passo(k,true);
  assert.equal(k.x,80);
  assert.deepEqual(k.puzzlesOgum,puzzlesOgum);
  assert.deepEqual(k.desbloqueios,[atalhoOgum.flag]);
  Object.assign(k,{ x:80,z:-419 });
  passo(k,true);
  assert.equal(k.mensagem,'Ferrugem selou o portão');
  assert.deepEqual(k.conexoes,[]);
});
