import test from 'node:test';
import assert from 'node:assert/strict';
import { atacar, combater, ferir, vidaMaxima } from '../js/combate.js';
import { atualizarJogo, iniciarJornada } from '../js/jornada.js';
import { distancia, forja, inicio } from '../js/mapa.js';
import { apagarSave, carregar, salvar } from '../js/save.js';

const parado = { x: 0, z: 0 };

test('começa desarmado, empurra com a mão e só recebe a espada na forja', () => {
  const j = iniciarJornada();
  const e = j.inimigos[0];
  assert.deepEqual(j.poderes, []);
  j.x = e.x + 1;
  j.z = e.z;
  atacar(j);
  assert.equal(e.vida, 70);
  assert.ok(distancia(j, e) > 1);
  atacar(j);
  assert.equal(e.vida, 70);
  Object.assign(j, forja);
  atualizarJogo(j, parado, true, 0.5);
  assert.deepEqual(j.poderes, ['corte']);
  Object.assign(j, { x: e.x + 1, z: e.z });
  atacar(j);
  assert.equal(e.vida, 70); // preparação antes do corte
  combater(j, 0.16);
  assert.equal(e.vida, 46);
  Object.assign(j, { x: -12, z: -14 });
  atualizarJogo(j, parado, false, 0.1);
  assert.deepEqual(j.conexoes, ['ogum']);
  assert.ok(!j.inimigos.some(e => e.id === 'ogum'));
});

test('constructo persegue, anuncia o golpe e só causa dano se alcançar o jogador', () => {
  const j = iniciarJornada();
  const e = j.inimigos.find(e => e.id === 'campo');
  Object.assign(j, { x: e.x - 4, z: e.z });
  for (let i = 0; i < 12; i++) combater(j, 0.1);
  assert.ok(distancia(j, e) < 2 && e.preparo > 0);
  assert.equal(j.vida, 100);
  j.x -= 2;
  for (let i = 0; i < 7; i++) combater(j, 0.1);
  assert.equal(j.vida, 100);
  for (let i = 0; i < 24; i++) combater(j, 0.1);
  assert.equal(j.vida, 80);
  ferir(j, 100);
  assert.equal(j.vida, 80);
});

test('morte retorna ao hub com vida cheia, poderes e conexões restauradas', () => {
  const j = iniciarJornada();
  Object.assign(j, { x: 14, z: 16, poderes: ['corte'], conexoes: ['mata'] });
  ferir(j, 150);
  assert.equal(j.vida, 0);
  assert.ok(j.retorno > 0);
  combater(j, 2);
  assert.equal(distancia(j, inicio), 0);
  assert.equal(j.vida, vidaMaxima);
  assert.deepEqual(j.poderes, ['corte']);
  assert.deepEqual(j.conexoes, ['mata']);
  assert.ok(!j.inimigos.some(e => e.id === 'mata'));
});

function simularStorage(t) {
  const dados = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    setItem: (k, v) => dados.set(k, v), getItem: k => dados.get(k), removeItem: k => dados.delete(k),
  }});
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  return dados;
}

test('novo jogo apaga o save e volta ao prólogo', t => {
  const dados = simularStorage(t);
  salvar({ ...inicio, vida: 60, poderes: ['corte'], conexoes: ['ogum'] });
  assert.ok(carregar());
  apagarSave();
  assert.equal(dados.size, 0);
  assert.equal(carregar(), null);
});

test('save recupera posição e progresso, valida o limite da cancela e ignora o mapa antigo', t => {
  const dados = simularStorage(t);
  const estado = { x: -12, z: -14, vida: 60, poderes: ['corte'], conexoes: ['ogum', 'praia'] };
  salvar(estado);
  assert.deepEqual([...dados.keys()], ['jogo-orixas-save']);
  assert.deepEqual(carregar(), estado);
  salvar({ ...estado, poderes: [] });
  assert.equal(distancia(carregar(), inicio), 0);
  assert.deepEqual(carregar().conexoes, ['praia']);
  salvar({ ...estado, vida: 0 });
  assert.deepEqual(carregar(), { ...estado, ...inicio, vida: vidaMaxima });
  dados.set('jogo-orixas-save', '{"x":0,"z":7}');
  assert.equal(carregar(), null);
  dados.set('jogo-orixas-save', '{');
  assert.equal(carregar(), null);
});

test('após vencer os constructos vizinhos, a conexão de cada caminho persiste uma só vez', () => {
  const j = iniciarJornada();
  for (const e of [...j.inimigos]) {
    if (e.id === 'ogum') continue;
    Object.assign(j, { x: e.x - 1, z: e.z });
    for (let i = 0; i < 30; i++) atualizarJogo(j, parado, true, 0.1);
    assert.equal(e.vida, 0);
    assert.deepEqual(j.conexoes.filter(id => id === e.id), [e.id]);
    assert.ok(!j.inimigos.includes(e));
  }
  assert.equal(j.conexoes.length, 5);
  const retomada = iniciarJornada({ ...inicio, vida: 100, poderes: [], conexoes: j.conexoes });
  assert.deepEqual(retomada.inimigos.map(e => e.id), ['ogum']);
});
