import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atacar, combater, ferir } from '../js/combate.js';
import { iniciarJornada, atualizarJogo } from '../js/jornada.js';
import { praca, regioes } from '../js/mapa.js';
import { ATOS, CELULA_PX, duracaoCombo, folhas, pose, resolver5Dir } from '../js/protagonista.js';

test('as folhas definitivas do protagonista têm células de 160 × 160 px em RGBA', () => {
  for (const [arquivo, colunas, linhas] of Object.values(folhas)) {
    const png = readFileSync(new URL('../assets/sprites/personagens/' + arquivo, import.meta.url));
    assert.equal(png.readUInt32BE(16), CELULA_PX * colunas, arquivo);
    assert.equal(png.readUInt32BE(20), CELULA_PX * linhas, arquivo);
    assert.equal(png[25], 6, arquivo); // RGBA
  }
});

test('caminha em oito direções e mantém a orientação ao parar, com e sem espada', () => {
  const j = iniciarJornada();
  const direcoes = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  for (const armado of [false, true]) {
    if (armado) j.poderes.push('corte');
    direcoes.forEach(([x, z]) => {
      j.frente = { x, z };
      for (let quadro = 0; quadro < 6; quadro++) {
        const p = pose(j, 0, quadro + 0.1);
        assert.equal(p.folha, armado ? 'andando' : 'desarmadoAndando');
        assert.equal(p.quadro, quadro);
        if (armado) {
          const esperado = resolver5Dir(j.frente);
          assert.equal(p.linha, esperado.linha);
          assert.equal(p.espelho, esperado.espelho);
        }
      }
      const repouso = pose(j, 0, 0);
      assert.equal(repouso.folha, armado ? 'guarda' : 'desarmadoParado');
    });
  }
});

test('pegar a espada durante um empurrão inicia a guarda sem disparar cortes', () => {
  const j = iniciarJornada();
  atacar(j);
  Object.assign(j, { x: praca.x, z: praca.z + 2 });
  atualizarJogo(j, { x: 0, z: 0 }, true, 0.05);
  assert.equal(j.golpe, 0);
  assert.equal(j.ato, 0);
  assert.deepEqual([0, 0.6, 0.7, 1.2, 1.24].map(t => pose(j, t, 0).quadro), [0, 1, 2, 3, 0]);
  assert.equal(pose(j, 0, 0).folha, 'guarda');
});

test('combo usa 12 quadros nas 8 direções com espelho, sem mudar de folha ao receber dano', () => {
  const j = iniciarJornada({ ...regioes[0].entrada, z: -12, vida: 100, poderes: ['corte'], conexoes: [] });
  j.inimigos = []; // isola apenas a sequência visual nas 8 direções
  const direcoes = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  for (const [x, z] of direcoes) {
    j.frente = { x, z };
    j.invulneravel = 0;
    j.vida = 100;
    const esperado = resolver5Dir(j.frente);
    const quadros = new Set();

    atacar(j); // Ato 1
    ferir(j, 10);
    for (let i = 0; i < 12; i++) {
      const p = pose(j, 0, 0.2);
      assert.equal(p.folha, 'combo');
      assert.equal(p.linha, esperado.linha);
      assert.equal(p.espelho, esperado.espelho);
      quadros.add(p.quadro);
      if (i === 10) atacar(j); // encadeia Ato 2 após completar os 4 quadros do Ato 1
      combater(j, 0.05);
    }

    for (let i = 0; i < 12; i++) {
      const p = pose(j, 0, 0.2);
      assert.equal(p.folha, 'combo');
      assert.equal(p.linha, esperado.linha);
      assert.equal(p.espelho, esperado.espelho);
      quadros.add(p.quadro);
      if (i === 10) atacar(j); // encadeia Ato 3 após completar os 4 quadros do Ato 2
      combater(j, 0.05);
    }

    while (j.ato > 0) {
      const p = pose(j, 0, 0.2);
      assert.equal(p.folha, 'combo');
      assert.equal(p.linha, esperado.linha);
      assert.equal(p.espelho, esperado.espelho);
      quadros.add(p.quadro);
      combater(j, 0.04);
    }

    assert.deepEqual([...quadros].sort((a, b) => a - b), Array.from({ length: 12 }, (_, i) => i));
  }
});

function duelo() {
  const j = iniciarJornada({ ...regioes[1].entrada, z: -12, vida: 100, poderes: ['corte'], conexoes: ['ogum'] });
  const e = j.inimigos[0];
  Object.assign(j, { x: e.x - 1.5, z: e.z });
  e.vida = 150; // alvo de teste que resiste à sequência inteira
  e.vidaMax = 150;
  atacar(j);
  return { j, e };
}

test('um comando aplica um impacto por corte, sem duplicar ao insistir no botão', () => {
  const { j, e } = duelo();
  // Antes do impacto do Ato 1
  combater(j, 0.10);
  assert.equal(e.vida, 150);
  // Insistir no botão bufferiza o Ato 2 sem duplicar impacto do Ato 1
  atacar(j);
  atacar(j);
  combater(j, 0.08);
  assert.equal(e.vida, 150 - ATOS[1].dano);

  // Hitstop + transição para Ato 2
  for (let i = 0; i < 6; i++) combater(j, 0.04);
  assert.equal(j.ato, 2);
  e.x = j.x + 1.8;
  // Avança até impacto do Ato 2
  for (let i = 0; i < 5; i++) combater(j, 0.04);
  assert.equal(e.vida, 150 - ATOS[1].dano - ATOS[2].dano);

  // Encadeia Ato 3
  for (let i = 0; i < 4; i++) combater(j, 0.04);
  atacar(j);
  assert.equal(j.ato, 3);
  e.x = j.x + 1.8;
  for (let i = 0; i < 18; i++) combater(j, 0.04);
  assert.equal(e.vida, 150 - ATOS[1].dano - ATOS[2].dano - ATOS[3].dano);
  assert.equal(j.ato, 0);
  assert.equal(pose(j, 0, 0).folha, 'guarda');
});

test('os cortes conferem alcance e frente no impacto e a morte cancela o combo', () => {
  const { j, e } = duelo();
  j.x = e.x - 5;
  combater(j, 0.2);
  assert.equal(e.vida, 150);

  // Inicia Ato 2 com o inimigo atrás da direção do golpe
  j.ato = 0;
  j.frente = { x: 1, z: 0 };
  j.x = e.x + 1.8;
  atacar(j);
  j.frente = { x: 1, z: 0 }; // força costas para o inimigo
  combater(j, 0.2);
  assert.equal(e.vida, 150);

  // Morte cancela combo e entra em queda/morte
  j.x = e.x - 1;
  atacar(j);
  ferir(j, 100);
  assert.equal(j.ato, 0);
  assert.equal(pose(j, 0, 0).folha, 'quedaMorte');
  combater(j, duracaoCombo + 1);
  assert.equal(j.golpe, 0);
  assert.equal(e.vida, 150);
});
