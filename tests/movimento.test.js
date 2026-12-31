import test from 'node:test';
import assert from 'node:assert/strict';
import { bloqueado, livre, mover } from '../js/movimento.js';
import { cancela, construcoes, distancia, regioes, sobrePonte, arvore, forjaAntiga, inicio, praca } from '../js/mapa.js';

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
  assert.ok(mover(p, frente, 3, ['corte']).z < cancela.z);
});

test('rotas do hub e pontes são contínuas e a forja apagada fica depois da cancela', () => {
  for (const { caminho, saida } of regioes) {
    const rota = [...caminho.slice(0,-1), [saida.x-Math.sin(saida.angulo), saida.z-Math.cos(saida.angulo)]];
    for (let j = 1; j < rota.length; j++) {
      const [x, z] = rota[j - 1], [a, b] = rota[j];
      const destino = mover({ x, z }, { x: a - x, z: b - z }, Math.hypot(a - x, b - z) / 5.4);
      assert.ok(distancia(destino, { x: a, z: b }) < 0.001, 'trecho até ' + [a, b]);
    }
  }
  assert.ok(!livre(forjaAntiga));
  assert.ok(livre(forjaAntiga, ['corte']));
  for (const { entrada, saida } of regioes) {
    assert.ok(!livre(saida));
    const ponte = { x: entrada.x, z: -6 };
    assert.ok(livre(ponte));
    assert.ok(sobrePonte(ponte.x, ponte.z));
    assert.ok(!livre({ ...ponte, x: ponte.x + 3 }));
    assert.equal(mover(entrada, { x: 0, z: -1 }, 2).z.toFixed(1), '-10.8');
  }
  assert.ok(!livre(arvore));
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
    ...regioes.map(({ saida: s }) => ({ x: s.x - Math.sin(s.angulo), z: s.z - Math.cos(s.angulo) })),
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
  for (const { entrada } of regioes) assert.ok(!fila.some(p => distancia(p, entrada) < 30));
  const ramal = mover({ x: 80, z: -237 }, { x: -1, z: 0 }, 8/5.4, ['corte']);
  assert.ok(distancia(ramal, forjaAntiga) < 0.01);
});
