import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atacar, combater, ferir } from '../js/combate.js';
import { iniciarJornada, atualizarJogo } from '../js/jornada.js';
import { forja } from '../js/mapa.js';
import { duracaoCombo, folhas, pose } from '../js/protagonista.js';

test('as quatro folhas aprovadas têm células de 40 × 69 px', () => {
  for (const [arquivo, colunas, linhas] of Object.values(folhas)) {
    const png = readFileSync(new URL('../assets/sprites/protagonista/' + arquivo, import.meta.url));
    assert.equal(png.readUInt32BE(16), 40 * colunas);
    assert.equal(png.readUInt32BE(20), 69 * linhas);
    assert.equal(png[25], 6); // RGBA
  }
});

test('caminha em oito direções e mantém a orientação ao parar, com e sem espada', () => {
  const j = iniciarJornada();
  const direcoes = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  for (const armado of [false, true]) {
    if (armado) j.poderes.push('corte');
    direcoes.forEach(([x, z], linha) => {
      j.frente = { x, z };
      for (let quadro = 0; quadro < 8; quadro++) {
        assert.deepEqual(pose(j, 0, quadro + 0.1), {
          folha: armado ? 'caminhada' : 'desarmado', linha, quadro,
        });
      }
      const repouso = pose(j, 0, 0);
      assert.equal(repouso.linha, linha);
      assert.equal(repouso.folha, armado ? 'guarda' : 'desarmado');
    });
  }
});

test('forjar durante um empurrão inicia a guarda sem disparar cortes', () => {
  const j = iniciarJornada();
  atacar(j);
  Object.assign(j, forja);
  atualizarJogo(j, { x: 0, z: 0 }, true, 0.05);
  assert.equal(j.golpe, 0);
  assert.deepEqual([0, 0.6, 0.7, 1.2, 1.24].map(t => pose(j, t, 0).quadro), [0, 1, 2, 3, 0]);
  assert.equal(pose(j, 0, 0).folha, 'guarda');
});

test('combo usa 12 quadros por direção, sem mudar de folha ao receber dano', () => {
  const j = iniciarJornada();
  j.poderes.push('corte');
  for (let linha = 0; linha < 4; linha++) {
    j.frente = { x: Math.sin(linha * Math.PI / 2), z: Math.cos(linha * Math.PI / 2) };
    atacar(j);
    ferir(j, 10);
    const quadros = new Set();
    while (j.golpe > 0) {
      const p = pose(j, 0, 0.2);
      assert.equal(p.folha, 'combo');
      assert.equal(p.linha, linha);
      quadros.add(p.quadro);
      combater(j, 0.04);
    }
    assert.deepEqual([...quadros], Array.from({ length: 12 }, (_, i) => i));
  }
});

function duelo() {
  const j = iniciarJornada();
  j.poderes.push('corte');
  const e = j.inimigos.find(e => e.id === 'campo');
  Object.assign(j, { x: e.x - 1.5, z: e.z });
  e.vida = 150; // alvo de teste que resiste à sequência inteira
  atacar(j);
  return { j, e };
}

test('um comando aplica um impacto por corte, sem duplicar ao insistir no botão', () => {
  const { j, e } = duelo();
  for (const [tempo, vida] of [[0.1, 150], [0.1, 114], [0.29, 114], [0.07, 78], [0.48, 78], [0.1, 42]]) {
    atacar(j);
    combater(j, tempo);
    assert.equal(e.vida, vida);
  }
  combater(j, 0.31);
  assert.equal(e.vida, 42);
  assert.equal(pose(j, 0, 0).folha, 'guarda');
});

test('os cortes conferem alcance e frente no impacto e a morte cancela o combo', () => {
  const { j, e } = duelo();
  j.x = e.x - 5;
  combater(j, 0.2);
  j.x = e.x + 1;
  combater(j, 0.4);
  assert.equal(e.vida, 150);
  j.x = e.x - 1;
  ferir(j, 100);
  assert.equal(pose(j, 0, 0).folha, 'guarda');
  combater(j, duracaoCombo + 1);
  assert.equal(j.golpe, 0);
  assert.equal(e.vida, 150);
});
