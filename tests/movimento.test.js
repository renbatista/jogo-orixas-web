import test from 'node:test';
import assert from 'node:assert/strict';
import { bloqueado, livre, mover } from '../js/movimento.js';
import { cancela, distancia, estradas, forja, inicio, pontes } from '../js/mapa.js';

test('bloqueio aceita o poder específico e pode ser usado em outra região', () => {
  assert.equal(bloqueado(cancela, []), true);
  assert.equal(bloqueado(cancela, ['outro']), true);
  assert.equal(bloqueado({ poder: 'outro' }, ['outro']), false);
  const p = { x: cancela.x, z: -8 };
  const frente = { x: 0, z: -1 };
  const parado = mover(p, frente, 4);
  assert.ok(parado.z > cancela.z && parado.z < cancela.z + 1);
  assert.ok(mover(parado, { x: 1, z: -1 }, 0.2).x > p.x);
  assert.ok(mover(parado, { x: 0, z: 1 }, 0.2).z > parado.z);
  assert.ok(mover(p, frente, 2, ['corte']).z < cancela.z);
});

test('todas as rotas são contínuas e a forja é acessível antes do corte', () => {
  for (const [i, rota] of estradas.entries()) {
    for (let j = 1; j < rota.length; j++) {
      const [x, z] = rota[j - 1], [a, b] = rota[j];
      const destino = mover({ x, z }, { x: a - x, z: b - z }, Math.hypot(a - x, b - z) / 5.4, i ? [] : ['corte']);
      assert.ok(distancia(destino, { x: a, z: b }) < 0.001, 'trecho até ' + [a, b]);
    }
  }
  assert.ok(livre(forja));
  for (const ponte of pontes) assert.ok(livre(ponte));
  assert.ok(!livre({ x: 15.5, z: 5 }));
});

test('diagonal e eixo têm a mesma velocidade, toque parcial é mais lento', () => {
  const passo = (x, z) => distancia(inicio, mover(inicio, { x, z }, 0.25));
  assert.ok(Math.abs(passo(1, 1) - passo(1, 0)) < 1e-8);
  assert.equal(passo(0.5, 0), passo(1, 0) / 2);
});
