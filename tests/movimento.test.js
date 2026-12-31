import test from 'node:test';
import assert from 'node:assert/strict';
import { bloqueado, livre, mover } from '../js/movimento.js';
import { cancela, construcoes, distancia, estradas, forjaAntiga, inicio, pontes, praca } from '../js/mapa.js';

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

test('todas as rotas são contínuas e o ramal antigo é acessível antes do corte', () => {
  for (const [i, rota] of estradas.entries()) {
    for (let j = 1; j < rota.length; j++) {
      const [x, z] = rota[j - 1], [a, b] = rota[j];
      const destino = mover({ x, z }, { x: a - x, z: b - z }, Math.hypot(a - x, b - z) / 5.4, i ? [] : ['corte']);
      assert.ok(distancia(destino, { x: a, z: b }) < 0.001, 'trecho até ' + [a, b]);
    }
  }
  assert.ok(livre(forjaAntiga));
  for (const ponte of pontes) assert.ok(livre(ponte));
  assert.ok(!livre({ x: 15.5, z: 5 }));
});

test('diagonal e eixo têm a mesma velocidade, toque parcial é mais lento', () => {
  const passo = (x, z) => distancia(inicio, mover(inicio, { x, z }, 0.25));
  assert.ok(Math.abs(passo(1, 1) - passo(1, 0)) < 1e-8);
  assert.equal(passo(0.5, 0), passo(1, 0) / 2);
});

test('pedestal, oficina, barraca e cercas impedem atravessar, mas permitem recuar', () => {
  for (const poderes of [[], ['corte']]) {
    assert.ok(livre(inicio, poderes));
    for (const local of [praca, ...construcoes]) {
      assert.ok(!livre(local, poderes));
      const frente = { x: local.x, z: local.z + (local.fundo ?? 2) / 2 + 0.8 };
      assert.ok(livre(frente, poderes));
      const p = mover(frente, { x: 0, z: -1 }, 1, poderes);
      assert.ok(p.z > local.z && p.z < frente.z);
      assert.ok(livre(p, poderes));
      assert.ok(mover(p, { x: 0, z: 1 }, 0.1, poderes).z > p.z);
    }
  }
});

test('do nascimento chega-se à praça, aos serviços e a todas as saídas sem corte', () => {
  // Busca no plano em passos de 25 cm a partir da posição de nascimento.
  const fila = [inicio], vistos = new Set();
  const alvos = [
    { x: praca.x, z: praca.z + 1.6 },
    ...construcoes.map(c => ({ x: c.x, z: c.z + c.fundo / 2 + 0.6 })),
    ...estradas.map(r => ({ x: r[1][0], z: r[1][1] })),
    { x: 9, z: -3 }, forjaAntiga, { x: cancela.x, z: cancela.z + 1.3 },
  ];
  for (const p of fila) {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x + dx / 4, z = p.z + dz / 4;
      const id = [Math.round(x * 4), Math.round(z * 4)].join(',');
      if (vistos.has(id)) continue;
      vistos.add(id);
      if (livre({ x, z })) fila.push({ x, z });
    }
  }
  for (const alvo of alvos) assert.ok(fila.some(p => distancia(p, alvo) < 0.24), JSON.stringify(alvo));
  assert.ok(!fila.some(p => cancela.protege(p)));
});
