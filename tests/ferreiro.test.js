import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ferir } from '../js/combate.js';
import { atualizarJogo, iniciarJornada, orientacao } from '../js/jornada.js';
import { aberta, distancia, inicio, loja, regioes } from '../js/mapa.js';
import { livre, mover } from '../js/movimento.js';
import { acessoArena, checkpoints, objetivoOgum } from '../js/ogum.js';
import {
  alvoNaArena,
  blindado,
  criarEstadoVisualFerreiro,
  folhasFerreiro,
  golpearFerreiro,
  objetivoFerreiro,
  poseFerreiro,
  protegido,
  travasArena,
} from '../js/ferreiro.js';
import { carregar, salvar } from '../js/save.js';

const parado = { x:0, z:0 }, norte = { x:0, z:-1 }, sul = { x:0, z:1 };
const vivos = j => j.inimigos.filter(e => e.area === 'arena' && e.tipo === 'menor' && e.vida);
const partida = (x=80,z=-426,mini=true) => iniciarJornada({
  x,z, miniChefeOgumDerrotado:mini, poderes:['corte'], vida:100, conexoes:[],
});
function andar(j,n=1,dir=parado) {
  for (let i=0; i<n; i++) atualizarJogo(j,dir,false,0.05);
}
function cortar(j) {
  atualizarJogo(j,parado,true,0.05);
  andar(j,18);
}
function aquecer(j) {
  j.ferreiro.vida = 522;
  golpearFerreiro(j,40);
  assert.ok(blindado(j.ferreiro));
}
function cortarFole(j,i) {
  const c = travasArena[i];
  Object.assign(j,{ x:c.x, z:c.z+3, frente:norte });
  cortar(j);
}
function discoFake(t) {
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

test('portão selado antes do mini-chefe, passagem livre depois e luta sem saída', () => {
  const j = partida(80,-416,false);
  andar(j,30,norte);
  assert.ok(j.z > -420);
  assert.equal(orientacao(j,false),'Ferrugem selou o portão');
  assert.equal(j.ferreiro,null);
  j.miniChefeOgumDerrotado = true;
  andar(j,16,norte);
  assert.equal(j.ferreiro.vida,800);
  assert.equal(j.arena,'arena');
  assert.equal(j.checkpointOgum,'portao');
  assert.ok(mover(j,sul,4,j.poderes).z <= -420.8);
  assert.equal(j.inimigos.filter(e => e.area === 'arena').length,1);
  assert.deepEqual(j.conexoes,[]);
});

test('martelada fixa o alvo no preparo, onda alcança o anel e correr permite escapar de ambos', () => {
  for (const [passos,vida] of [[0,81],[12,92],[22,100]]) {
    const j = partida(80,-426.4);
    const e = j.ferreiro;
    e.espera = 0;
    andar(j);
    assert.equal(e.ataque.tipo,'martelo');
    assert.ok(e.preparo*5.4>4.7);
    andar(j,passos,{x:1,z:0});
    assert.equal(e.ataque.x,80);
    assert.equal(j.vida,100);
    andar(j,54-passos);
    assert.equal(j.vida,vida);
    assert.ok(e.espera > 0);
  }
});

test('varredura dá 13, pode ser evitada por distância e o fole protege atrás da base', () => {
  for (const [x,z,vida] of [[74,-433,87],[74,-426,100],[67.85,-433,100]]) {
    const j = partida(74,-433);
    const e = j.ferreiro;
    Object.assign(e,{ x:72.7,z:-433,espera:0,proximo:'corrente' });
    andar(j);
    assert.equal(e.ataque.tipo,'corrente');
    Object.assign(j,{x,z});
    assert.ok(livre(j,j.poderes));
    assert.equal(protegido(e,j),x===67.85);
    andar(j,43);
    assert.equal(j.vida,vida);
  }
});

test('os foles exigem fase 2, cada elo apaga uma vez e o núcleo libera dano direto', () => {
  const j = partida();
  const e = j.ferreiro;
  assert.ok(travasArena.every(c => !c.disponivel(j)));
  aquecer(j);
  assert.equal(golpearFerreiro(j,40),1);
  assert.match(objetivoFerreiro(j)[1],/0\/2/);
  cortarFole(j,0);
  assert.deepEqual(e.foles,[0]);
  assert.equal(golpearFerreiro(j,40),2);
  assert.equal(vivos(j).length,1);
  cortarFole(j,0);
  assert.equal(vivos(j).length,1);
  assert.deepEqual(e.foles,[0]);
  cortarFole(j,1);
  assert.equal(blindado(e),false);
  assert.equal(e.preparo,0);
  assert.ok(e.espera>2);
  assert.equal(golpearFerreiro(j,40),30);
  assert.match(objetivoFerreiro(j)[1],/núcleo/);
  e.vida = 241;
  golpearFerreiro(j,40);
  assert.equal(e.fase,3);
  assert.equal(vivos(j).length,3);
  for (let i=0; i<10; i++) golpearFerreiro(j,24);
  assert.equal(vivos(j).length,3);
  assert.equal(new Set(vivos(j).map(e => e.id)).size,3);
});

test('insistir na blindagem não pula as correntes nem concede vitória', () => {
  const j = partida();
  aquecer(j);
  for (let i=0; i<1000; i++) golpearFerreiro(j,40);
  assert.equal(j.ferreiro.fase,2);
  assert.ok(j.ferreiro.vida>240);
  assert.deepEqual(j.conexoes,[]);
});

test('fase 3 prepara duas marteladas separadas e uma varredura maior com tempo de fuga', () => {
  const j = partida();
  const e = j.ferreiro;
  Object.assign(e,{ fase:3, foles:[0,1], espera:0 });
  const sequencia = [];
  let anterior;
  for (let i=0; i<200 && sequencia.length<3; i++) {
    andar(j);
    if (!e.ataque || e.ataque===anterior) continue;
    anterior = e.ataque;
    sequencia.push(anterior.tipo);
    assert.ok(e.preparo*5.4 > Math.max(4.7,anterior.raio));
    if (sequencia.length === 2) assert.ok(anterior.segunda);
  }
  assert.deepEqual(sequencia,['martelo','martelo','corrente']);
  assert.equal(anterior.raio,5.4);
});

test('o Ferreiro abre a guarda na recuperação, sem abrir entre as duas marteladas', () => {
  const j = partida();
  const e = j.ferreiro;
  Object.assign(e,{ espera:0, preparo:1 });
  assert.equal(golpearFerreiro(j,40),8);
  Object.assign(e,{ espera:3, preparo:0 });
  assert.equal(golpearFerreiro(j,40),30);
  e.repetir = true;
  assert.equal(golpearFerreiro(j,40),8);
});

test('o Ferreiro contorna a fornalha e não atravessa a base', () => {
  const j = partida(80,-440);
  const e = j.ferreiro;
  Object.assign(e,{ x:80,z:-429 });
  for (let i=0; i<180 && !e.preparo; i++) {
    andar(j);
    assert.ok(livre({...e,miniChefeOgumDerrotado:true},j.poderes));
  }
  assert.ok(e.preparo>0);
});

test('morrer no combate apaga reforços e restaura os dois foles e o chefe no próximo ingresso', () => {
  const j = partida();
  aquecer(j);
  cortarFole(j,1);
  assert.equal(vivos(j).length,1);
  ferir(j,100);
  andar(j,38);
  assert.equal(distancia(j,checkpoints[2]),0);
  assert.equal(j.vida,100);
  assert.equal(j.ferreiro,null);
  assert.equal(vivos(j).length,0);
  assert.ok(acessoArena(j));
  andar(j,25,norte);
  assert.equal(j.ferreiro.fase,1);
  assert.equal(j.ferreiro.vida,800);
  assert.deepEqual(j.ferreiro.foles,[]);
  assert.equal(j.cortaveis.filter(c => travasArena.includes(c)).length,2);
});

test('corte fatal restaura uma vez, abre a loja e Oxóssi, não dá item e persiste no save v3', t => {
  const disco = discoFake(t);
  const j = partida(78.5,-427.5);
  Object.assign(j.ferreiro,{ vida:1, fase:3, foles:[0,1] });
  cortar(j);
  assert.deepEqual(j.conexoes,['ogum']);
  assert.equal(j.arena,null);
  assert.equal(j.ferreiro,null);
  assert.ok(j.desmonte);
  assert.equal(j.nivelEspada,1);
  assert.deepEqual(j.desbloqueios,[]);
  assert.ok(aberta(regioes[1],j.conexoes));
  assert.equal(objetivoOgum(j,regioes[0].entrada)[1],'Volte à encruzilhada');
  salvar(j);
  assert.equal(disco.dados.versao,3);
  disco.dados.conexoes.push('ogum',7,'ferreiro');
  const k = iniciarJornada(carregar());
  assert.equal(distancia(k,j),0);
  andar(k,40,sul);
  assert.ok(k.z > -420);
  andar(k,42,norte);
  assert.equal(k.ferreiro,null);
  assert.deepEqual(k.conexoes,['ogum']);
  assert.equal(k.inimigos.length,0);
  Object.assign(k,regioes[0].entrada);
  atualizarJogo(k,parado,true,0.05);
  assert.equal(distancia(k,inicio),0);
  Object.assign(k,{ x:loja.x,z:loja.z+loja.fundo/2+0.8 });
  atualizarJogo(k,parado,true,0.05);
  assert.match(k.mensagem,/Loja aberta/);
  assert.equal(ferir(k,100),false);
  Object.assign(k,{x:-12,z:-12});
  atualizarJogo(k,parado,true,0.05);
  Object.assign(k,{x:80,z:-424});
  andar(k);
  assert.equal(k.ferreiro,null);
  assert.deepEqual(k.conexoes,['ogum']);
});

test('save inválido não burla o portão e recarregar uma luta restaura o chefe', t => {
  const disco = discoFake(t);
  const j = partida();
  aquecer(j);
  salvar(j);
  assert.equal(iniciarJornada(carregar()).ferreiro.vida,800);
  disco.dados.miniChefeOgumDerrotado = 'true';
  disco.dados.conexoes = 'ogum';
  assert.equal(distancia(carregar(),checkpoints[2]),0);
});

// Sem alterar posições, vida ou fases depois da partida. A cada 300 ms o
// jogador simulado pode atacar. Ao ver a marca, corre para uma saída livre.
test('do checkpoint à vitória, apenas com direção e ação, sem morrer nem pular fases', () => {
  const j = partida(80,-416);
  const fases = new Set(), reforcos = new Set();
  const direcoes = Array.from({length:16},(_,i) => ({ x:Math.sin(i*Math.PI/8), z:Math.cos(i*Math.PI/8) }));
  let anterior, fuga;
  for (let i=0; i<6000 && !j.conexoes.length; i++) {
    const e = j.ferreiro;
    let dir = norte, acao = false;
    if (e) {
      fases.add(e.fase);
      const menores = vivos(j).sort((a,b) => distancia(j,a)-distancia(j,b));
      menores.forEach(m => reforcos.add(m.id));
      const alvo = menores.length && distancia(j,menores[0])<5 ? menores[0] : objetivoFerreiro(j)[0];
      if (e.preparo || e.onda) {
        const marca = e.ataque;
        if (marca !== anterior) {
          anterior = marca;
          let melhor = -Infinity;
          for (const v of direcoes) {
            const p = mover(j,v,1.27,j.poderes);
            const nota = distancia(marca,p)-0.1*distancia(p,alvo);
            if (nota>melhor) { melhor = nota; fuga = v; }
          }
        }
        const margem = marca.tipo === 'martelo' ? 5.45 : marca.raio+0.45;
        dir = distancia(j,marca)<margem ? fuga : parado;
      } else {
        const fole = travasArena.includes(alvo);
        const p = fole ? alvo : alvoNaArena(j,alvo);
        dir = { x:p.x-j.x, z:p.z-j.z };
        const mira = fole ? dir.x*j.frente.x+dir.z*j.frente.z>0.2 : !protegido(j,alvo);
        acao = i%6===0 && distancia(j,alvo)<=3.1 && mira;
      }
    }
    atualizarJogo(j,dir,acao,0.05);
    assert.equal(j.retorno,0);
    assert.ok(livre(j,j.poderes));
  }
  assert.deepEqual([...fases],[1,2,3]);
  assert.equal(reforcos.size,3);
  assert.deepEqual(j.conexoes,['ogum']);
});

test('as 6 folhas 256x256 do Ferreiro batem com o manifesto em RGBA', () => {
  const base = new URL('../assets/sprites/personagens/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8'));
  const f = manifest.ferreiro;
  assert.deepEqual(f.celula, [256, 256]);
  assert.deepEqual(f.ancora, [128, 236]);
  assert.equal(Object.keys(f.folhas).length, 6);
  for (const [chave, [arquivo, colunas, linhas]] of Object.entries(folhasFerreiro)) {
    assert.equal(f.folhas[chave].arquivo, arquivo);
    assert.equal(f.folhas[chave].colunas, colunas);
    assert.equal(f.folhas[chave].linhas, linhas);
    const buf = readFileSync(new URL(arquivo, base));
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(buf.readUInt32BE(16), 256 * colunas, arquivo);
    assert.equal(buf.readUInt32BE(20), 256 * linhas, arquivo);
    assert.equal(buf[25], 6, arquivo);
  }
});

test('poseFerreiro liga entrada, martelo, corrente, blindagem, núcleo, dano, morte e espelho', () => {
  const j = partida();
  const e = j.ferreiro;
  const v = criarEstadoVisualFerreiro(e);

  // Entrada ao nascer na arena
  e.olharX = -1;
  assert.deepEqual(poseFerreiro(e, v, 0.05), { folha: 'entrada', quadro: 0, espelho: false });
  assert.deepEqual(poseFerreiro(e, v, 0.80), { folha: 'entrada', quadro: 5, espelho: false });
  assert.deepEqual(poseFerreiro(e, v, 0.20), { folha: 'martelo', quadro: 0, espelho: false });

  // Martelo: preparo 1,8s (quadros 0..4), impacto no quadro 6 (índice 5) e recuperação (6..7)
  e.ataque = { tipo: 'martelo', preparo: 1.8, pausa: 2.45 };
  e.preparo = 1.75;
  assert.equal(poseFerreiro(e, v, 0.01).quadro, 0);
  e.preparo = 0.7;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'martelo', quadro: 2, espelho: false });
  e.preparo = 0.35;
  assert.equal(poseFerreiro(e, v, 0.01).quadro, 3);
  e.preparo = 0.1;
  assert.equal(poseFerreiro(e, v, 0.01).quadro, 4);
  e.preparo = 0;
  e.golpeVisual = 0.30;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'martelo', quadro: 5, espelho: false });
  e.golpeVisual = 0;
  e.espera = 2.0;
  assert.equal(poseFerreiro(e, v, 0.01).quadro, 6);
  e.espera = 0.4;
  assert.equal(poseFerreiro(e, v, 0.01).quadro, 7);

  // Corrente giratória espelhada para a direita
  e.olharX = 2.5;
  e.ataque = { tipo: 'corrente', preparo: 1.9, pausa: 2.25 };
  e.preparo = 0.3;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'corrente', quadro: 3, espelho: true });
  e.preparo = 0;
  e.golpeVisual = 0.25;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'corrente', quadro: 4, espelho: true });
  e.golpeVisual = 0.10;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'corrente', quadro: 5, espelho: true });
  e.golpeVisual = 0;
  e.espera = 1.8;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'corrente', quadro: 6, espelho: true });

  // Transição para fase 2 (blindagem quente) e guarda incandescente
  e.ataque = null;
  e.espera = 0;
  e.fase = 2;
  e.foles = [];
  assert.equal(poseFerreiro(e, v, 0.1).folha, 'blindagem');
  assert.deepEqual(poseFerreiro(e, v, 1.1), { folha: 'blindagem', quadro: 5, espelho: true });

  // Dano ao receber golpe fora de preparo/impacto
  e.vida -= 10;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'danoMorte', quadro: 0, espelho: true });
  assert.deepEqual(poseFerreiro(e, v, 0.18), { folha: 'danoMorte', quadro: 1, espelho: true });
  poseFerreiro(e, v, 0.20);

  // Fase 3 (núcleo exposto) e guarda com núcleo visível
  e.foles = [0, 1];
  e.fase = 3;
  assert.equal(poseFerreiro(e, v, 0.1).folha, 'nucleo');
  assert.deepEqual(poseFerreiro(e, v, 1.1), { folha: 'nucleo', quadro: 5, espelho: true });

  // Morte desmoronando (quadros 2..7)
  e.vida = 0;
  e.tempoMorte = 0.05;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'danoMorte', quadro: 2, espelho: true });
  e.tempoMorte = 1.4;
  assert.deepEqual(poseFerreiro(e, v, 0.01), { folha: 'danoMorte', quadro: 7, espelho: true });
});
