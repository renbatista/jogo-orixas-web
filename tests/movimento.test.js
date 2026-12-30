import test from 'node:test';
import assert from 'node:assert/strict';
import { mover, inicio, frenteCancela, limiteLateral } from '../js/movimento.js';
import { carregar, salvar } from '../js/save.js';

test('a cancela impede atravessar e permite deslizar e voltar', () => {
  const p = mover(inicio, { x: 0, z: -1 }, 10);
  assert.equal(p.z, frenteCancela);
  assert.ok(p.z > 0);
  const lado = mover(p, { x: 1, z: -1 }, 0.25);
  assert.ok(lado.x > p.x);
  assert.equal(lado.z, p.z);
  assert.ok(mover(lado, { x: 0, z: 1 }, 0.5).z > p.z);
  assert.deepEqual(mover(lado, { x: 1, z: -1 }, 10), { x: limiteLateral, z: frenteCancela });
});

test('diagonal e eixo têm a mesma velocidade, toque parcial é mais lento', () => {
  const distancia = (x, z) => {
    const p = mover(inicio, { x, z }, 0.4);
    return Math.hypot(p.x - inicio.x, p.z - inicio.z);
  };
  assert.ok(Math.abs(distancia(1, 1) - distancia(1, 0)) < 1e-8);
  assert.equal(distancia(0.5, 0), distancia(1, 0) / 2);
});

test('save isolado, posição limitada e recuperação de dados danificados', () => {
  const dados = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    setItem: (k, v) => dados.set(k, v), getItem: k => dados.get(k),
  }});
  try {
    salvar({ x: 2, z: 4 });
    assert.deepEqual([...dados.keys()], ['jogo-orixas-save']);
    assert.deepEqual(carregar(), { x: 2, z: 4 });
    dados.set('jogo-orixas-save', '{"x":2,"z":-50}');
    assert.equal(carregar().z, frenteCancela);
    dados.set('jogo-orixas-save', '{');
    assert.deepEqual(carregar(), inicio);
  } finally {
    delete globalThis.localStorage;
  }
});
