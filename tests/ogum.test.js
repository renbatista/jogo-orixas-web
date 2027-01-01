import { anguloCorrente, pendulos } from '../js/perigos-ogum.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarConstructos, ferir, vidaMaxima } from '../js/combate.js';
import { atualizarJogo, iniciarJornada, interacao, orientacao } from '../js/jornada.js';
import { aberta, distancia, inicio, regiaoEm, regioes } from '../js/mapa.js';
import { livre, mover } from '../js/movimento.js';
import { carregar, salvar } from '../js/save.js';
import {
  areaOgum, areasOgum, arenaOgum, atalhoOgum, checkpoints, estruturasOgum,
  mirante, objetivoOgum, portaoChefe, rotaOgum,
} from '../js/ogum.js';

const entrada = regioes[0].entrada;
const parado = { x: 0, z: 0 };
const corte = ['corte'];
const norte = { x: 0, z: -1 };
const sul = { x: 0, z: 1 };

function partida(pos = entrada) {
  return iniciarJornada({ x: pos.x, z: pos.z, vida: 60, poderes: [...corte], conexoes: [] });
}

// Exercita a jornada em passos de no máximo 50 ms, incluindo colisão e HUD.
function caminhar(j, alvo) {
  const d = distancia(j, alvo);
  const v = { x: (alvo.x-j.x)/d, z: (alvo.z-j.z)/d };
  function passo(direcao, dt) {
    atualizarJogo(j, direcao, false, dt);
    // Isola a medição de caminhada. A suíte de encontros testa os golpes reais.
    for (const e of j.inimigos) e.vida = 0;
  }
  // Sai do repouso em cada trecho. A rampa inicial acrescenta 50 ms ao percurso.
  for (const a of pendulos) {
    const falta = (a.z-j.z)*v.z;
    if (falta <= 0 || falta >= d) continue;
    let espera = 0;
    while (Math.abs(anguloCorrente(j.tempoOgum + 0.05 + falta/5.4)) < 0.78 && espera++ < 32)
      passo(parado, 0.05);
  }
  const freio = 5.4 * 0.12/2;
  for (let i=0; i<200 && distancia(j,alvo)>freio+1e-8; i++) {
    passo(v, Math.min(0.05,(distancia(j,alvo)-freio)/5.4));
  }
  for (let i=0; i<3; i++) passo(parado, 0.04);
  assert.ok(distancia(j, alvo)<0.001, 'trecho até ' + JSON.stringify(alvo));
  assert.ok(j.inimigos.every(e => !e.vida));
  assert.deepEqual(j.conexoes, []);
  return d;
}

test('sete áreas com encontros limpos, do início ao portão e de volta ao hub com a mesma jornada', () => {
  const j = partida();
  assert.ok(!criarConstructos([]).some(e => e.id === 'ogum'));
  const visitadas = new Set();
  const ativos = new Set();
  let metros = 0;
  const rota = [...rotaOgum.slice(0,-1), { x: portaoChefe.x, z: portaoChefe.z+0.7 }];
  for (const p of rota) {
    metros += caminhar(j,p);
    visitadas.add(areaOgum(j).nome);
    if (j.checkpointOgum) ativos.add(j.checkpointOgum);
  }
  assert.deepEqual([...visitadas], areasOgum.map(a => a.nome));
  assert.equal(visitadas.size, 7);
  assert.equal(j.miniChefeOgumDerrotado,true);
  assert.equal(j.inimigos.length,14);
  assert.deepEqual([...ativos], ['roca','forja','portao']);
  assert.equal(Math.round(metros), 465);
  assert.equal(Math.round(metros/5.4), 86);
  assert.equal(interacao(j),null);
  assert.ok(mover(j,norte,0.6,corte).z < portaoChefe.z);
  const selado = partida(j);
  assert.equal(interacao(selado),'Examinar');
  assert.equal(orientacao(selado,false),'Ferrugem selou o portão');
  atualizarJogo(selado, parado, true, 0.1);
  assert.equal(orientacao(selado,true),'Ferrugem selou o portão');
  assert.equal(selado.ato,0);
  assert.ok(mover(selado,norte,5,corte).z > portaoChefe.z);
  assert.ok(!aberta(regioes[1],j.conexoes));
  for (const p of rota.slice(0,-1).reverse()) caminhar(j,p);
  caminhar(j,entrada);
  assert.equal(interacao(j),'Voltar');
  atualizarJogo(j,parado,true,0.1);
  assert.equal(distancia(j,inicio),0);
  assert.equal(ferir(j,100),false);
  assert.deepEqual(j.inimigos,[]);
  assert.equal(j.ato,0);
});

test('atalho com corrente bloqueia nos dois sentidos e abre somente com a flag', () => {
  const { x,inicio,fim,portao,flag } = atalhoOgum;
  for (const [z, alvo, dir] of [[inicio,fim,norte],[fim,inicio,sul]]) {
    const j = partida({x,z});
    // Mesmo com o pátio limpo, o portão lateral precisa da flag.
    for (let onda=0; j.arena && onda<3; onda++) {
      for (const e of j.inimigos) e.vida = 0;
      atualizarJogo(j,parado,false,0.05);
    }
    assert.equal(j.arena,null);
    const tempo = Math.abs(alvo-z)/5.4;
    const travado = mover(j,dir,tempo,corte);
    assert.ok(Math.abs(travado.z-portao)<1);
    assert.equal(Math.sign(travado.z-portao),Math.sign(z-portao));
    atualizarJogo(j,parado,true,0.1);
    assert.deepEqual(j.desbloqueios,[]);
    j.desbloqueios.push(flag);
    const aberto = mover(j,dir,tempo,corte);
    assert.ok(Math.abs(aberto.z-alvo)<0.001);
  }
  for (let u=x-2; u<=x+2; u+=0.1) assert.ok(!livre({x:u,z:portao},corte));
});

test('larguras, reservas, cercas, pilares, vagão e portões respeitam as colisões e o intervalo de Ogum', () => {
  for (const a of areasOgum) {
    for (const [x,z,meia] of a.secoes) {
      for (const s of [-1,1]) assert.equal(regiaoEm({x:x+s*meia,z}),regioes[0]);
    }
    for (const [x,z] of Object.values(a.reservas)) assert.equal(regiaoEm({x,z}),regioes[0]);
  }
  for (const o of estruturasOgum) assert.equal(livre(o,corte),false,o.tipo);
  for (const x of [arenaOgum.x-arenaOgum.raio,arenaOgum.x+arenaOgum.raio]) {
    assert.equal(regiaoEm({x}),regioes[0]);
  }
  assert.equal(areaOgum(arenaOgum).nome,'Arena do Ferreiro de Ferrugem');
  assert.equal(livre(arenaOgum,corte),false);
  assert.equal(livre({x:80,z:-22}),false);
  assert.equal(livre({x:80,z:-22},corte),true);
  assert.equal(livre({x:70,z:-187},corte),true);
  assert.equal(livre({x:95,z:-270},corte),false);
  assert.equal(livre({x:84,z:-320},corte),true);
});

test('checkpoints curam ao entrar, sem repetir parados, e a morte usa o último ativo', () => {
  for (const ponto of checkpoints) {
    const j = partida({ x: ponto.x, z: ponto.z+2.8 });
    atualizarJogo(j,norte,false,0.1);
    assert.equal(j.checkpointOgum,ponto.id);
    assert.equal(j.vida,vidaMaxima);
    assert.match(orientacao(j,true),/Checkpoint ativado/);
    j.vida = 30;
    atualizarJogo(j,parado,false,0.1);
    assert.equal(j.vida,30);
    j.z += 1;
    assert.ok(ferir(j,100));
    assert.match(orientacao(j,false),/checkpoint/);
    atualizarJogo(j,parado,false,3);
    assert.equal(distancia(j,ponto),0);
    assert.equal(j.vida,vidaMaxima);
    assert.deepEqual(j.inimigos,[]);
    assert.deepEqual(j.poderes,corte);
  }
});

test('sem checkpoint a morte devolve à entrada, sem empurrar o jogador ao hub', () => {
  const j = partida({x:80,z:-15});
  ferir(j,100);
  assert.match(orientacao(j,false),/entrada/);
  atualizarJogo(j,norte,false,3);
  assert.equal(distancia(j,entrada),0);
  assert.equal(j.vida,vidaMaxima);
  assert.deepEqual(j.inimigos,[]);
});

test('save v3 preserva posição e checkpoint, corrige coordenadas, morte, atalho e identificadores inválidos', t => {
  const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let gravado;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem: () => JSON.stringify(gravado), setItem: (_, valor) => { gravado = JSON.parse(valor); },
  }});
  t.after(() => {
    if (anterior) Object.defineProperty(globalThis,'localStorage',anterior);
    else delete globalThis.localStorage;
  });
  const j = partida({ x:84, z:-320 });
  j.checkpointOgum = 'forja';
  j.nivelEspada = 3;
  j.desbloqueios.push(atalhoOgum.flag);
  salvar(j);
  assert.equal(gravado.versao,3);
  assert.equal(distancia(carregar(),j),0);
  assert.equal(carregar().checkpointOgum,'forja');
  assert.deepEqual(carregar().desbloqueios,[atalhoOgum.flag]);
  for (const pos of [{x:99},{z:-999},{x:null},{x:72,z:-242},{x:80,z:-433},{vida:0}]) {
    salvar(j);
    Object.assign(gravado,pos);
    const carga = carregar();
    assert.equal(distancia(carga,checkpoints[1]),0);
    assert.equal(carga.nivelEspada,3);
    if (pos.vida === 0) assert.equal(carga.vida,vidaMaxima);
  }
  salvar(j);
  Object.assign(gravado,{x:atalhoOgum.x,z:atalhoOgum.portao});
  assert.equal(carregar().z,atalhoOgum.portao);
  gravado.desbloqueios = [];
  assert.equal(distancia(carregar(),checkpoints[1]),0);
  for (const id of ['inventado', 3, {}, null]) {
    gravado.checkpointOgum = id;
    assert.equal(carregar().checkpointOgum,undefined);
    assert.equal(distancia(carregar(),entrada),0);
  }
  gravado.checkpointOgum = 'forja';
  gravado.poderes = [];
  assert.equal(carregar().checkpointOgum,undefined);
  assert.equal(distancia(carregar(),entrada),0);
  gravado = {versao:3,x:80,z:-14,vida:80,poderes:[],conexoes:[]};
  assert.equal(distancia(carregar(),gravado),0);
});

test('o objetivo acompanha o laço e orienta o retorno de partidas já concluídas', () => {
  const j = partida();
  for (const [i,a] of areasOgum.entries()) {
    const [x,z] = a.secoes[1];
    Object.assign(j,{x,z});
    const [alvo,texto] = objetivoOgum(j,entrada);
    assert.ok(alvo.z < z);
    assert.equal(texto,areasOgum[i+1]?.nome ?? 'Portão do Ferreiro');
  }
  j.conexoes.push('ogum');
  const [alvo,texto] = objetivoOgum(j,entrada);
  assert.equal(texto,'Volte à encruzilhada');
  assert.ok(alvo.z>j.z);
  const p = partida({x:mirante.x-2,z:mirante.z});
  assert.equal(interacao(p),'Olhar');
  atualizarJogo(p,parado,true,0.1);
  assert.equal(p.vista,true);
  atualizarJogo(p,norte,false,0.1);
  assert.equal(p.vista,false);
  assert.equal(p.z,mirante.z);
});

test('a orientação no atalho trancado leva de volta ao lado acessível do laço', () => {
  for (const lado of [-1,1]) {
    const p = partida({ x: atalhoOgum.x, z: atalhoOgum.portao+lado });
    assert.equal(areaOgum(p).id,lado > 0 ? 'roca' : 'patio');
    const [alvo] = objetivoOgum(p,entrada);
    assert.equal(Math.sign(alvo.z-p.z),lado);
    p.conexoes.push('ogum');
    const [retorno] = objetivoOgum(p,entrada);
    assert.equal(Math.sign(retorno.z-p.z),lado);
  }
});

test('a grade caminhável não tem bolsões isolados com o atalho fechado nem aberto', () => {
  // Índices inteiros em passos de 25 cm. Cada coluna tem espaço para todo o eixo Z.
  const coluna = 2048;
  for (const flags of [[],[atalhoOgum.flag]]) {
    const livres = new Set();
    for (let x = 51*4; x <= 109*4; x++) {
      for (let z = portaoChefe.z*4; z <= 4; z++) {
        if (livre({x:x/4,z:z/4},corte,flags)) livres.add(x*coluna+z);
      }
    }
    const fila = [entrada.x*4*coluna+entrada.z*4];
    assert.ok(livres.delete(fila[0]));
    for (const p of fila) {
      for (const delta of [1,-1,coluna,-coluna]) {
        if (livres.delete(p+delta)) fila.push(p+delta);
      }
    }
    assert.equal(livres.size,0);
  }
});
