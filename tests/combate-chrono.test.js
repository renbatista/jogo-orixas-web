import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atacar, combater, ferir, poseConstructo, vidaConstructo, vidaMaxima } from '../js/combate.js';
import { atualizarJogo, iniciarJornada } from '../js/jornada.js';
import { ATOS, pose } from '../js/protagonista.js';
import { regioes } from '../js/mapa.js';

function naMata() {
  return iniciarJornada({ ...regioes[1].entrada, z: -12, vida: 100, poderes: [], conexoes: ['ogum'] });
}

const parado = { x: 0, z: 0 };

function lerCabecalhoPng(caminho) {
  const buf = readFileSync(caminho);
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return { largura: buf.readUInt32BE(16), altura: buf.readUInt32BE(20), cor: buf[25] };
}

test('manifesto definitivo valida 160x160 do protagonista, 192x192 do constructo e sem fallback norte', () => {
  const base = new URL('../assets/sprites/personagens/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8'));
  assert.deepEqual(manifest.celula, [160, 160]);
  assert.deepEqual(manifest.ancora, [80, 146]);
  assert.deepEqual(manifest.combo.impactos, [2, 8, 14]);
  assert.equal(manifest.notas, undefined);

  for (const info of Object.values(manifest.folhas)) {
    const dim = lerCabecalhoPng(new URL(info.arquivo, base));
    assert.equal(dim.largura, info.colunas * info.celula[0], info.arquivo);
    assert.equal(dim.altura, info.linhas * info.celula[1], info.arquivo);
    assert.equal(dim.cor, 6, info.arquivo);
  }

  const c = manifest.constructo;
  assert.deepEqual(c.celula, [192, 192]);
  assert.deepEqual(c.ancora, [96, 178]);
  for (const info of Object.values(c.folhas)) {
    const dim = lerCabecalhoPng(new URL(info.arquivo, base));
    assert.equal(dim.largura, info.colunas * 192, info.arquivo);
    assert.equal(dim.altura, info.linhas * 192, info.arquivo);
    assert.equal(dim.cor, 6, info.arquivo);
  }
});

test('combo em X encadeia Ato 1 -> Ato 2 (rastro X) -> Ato 3 e volta à guarda sem novo comando', () => {
  const j = naMata();
  j.poderes.push('corte');
  j.inimigos = [];

  assert.equal(atacar(j), true);
  assert.equal(j.ato, 1);

  // Bufferiza Ato 2 antes da janela de encadeamento
  combater(j, 0.10);
  assert.equal(atacar(j), true);
  assert.equal(j.filaCombo, true);

  for (let i = 0; i < 6; i++) combater(j, 0.04);
  assert.equal(j.ato, 2);
  assert.equal(j.ultimoArco.ato, 1);

  // Passa pelo impacto do Ato 2 -> ativa rastro em X do Ato 1
  for (let i = 0; i < 5; i++) combater(j, 0.04);
  assert.equal(j.ultimoArco.ato, 2);
  assert.equal(j.arcoAnteriorX.ativo, true);

  // Encadeia Ato 3 na janela
  for (let i = 0; i < 2; i++) combater(j, 0.04);
  assert.equal(atacar(j), true);
  assert.equal(j.ato, 3);

  // Conclui Ato 3 e volta à guarda
  for (let i = 0; i < 20; i++) combater(j, 0.04);
  assert.equal(j.ato, 0);
  assert.equal(pose(j, 0, 0).folha, 'guarda');
});

test('sem encadear, Ato 1 volta à guarda após a janela extra ou ao caminhar', () => {
  const j = naMata();
  j.poderes.push('corte');
  j.inimigos = [];

  atacar(j);
  assert.equal(j.ato, 1);
  for (let i = 0; i < 24; i++) combater(j, 0.04);
  assert.equal(j.ato, 0);

  // Cancelar janela extra caminhando após duração do Ato 1
  atacar(j);
  for (let i = 0; i < 14; i++) combater(j, 0.04, parado);
  assert.equal(j.ato, 1);
  combater(j, 0.04, { x: 1, z: 0 });
  assert.equal(j.ato, 0);
});

test('corte avança o corpo, acerta só quem está na frente e 3 atos derrubam o constructo da mata', () => {
  const j = naMata();
  j.poderes.push('corte');
  const alvo = j.inimigos.find(e => e.id === 'mata');
  Object.assign(j, { x: alvo.x - 2.1, z: alvo.z, frente: { x: 1, z: 0 } });

  const xInicial = j.x;
  atualizarJogo(j, parado, true, 0.01);
  for (let i = 0; i < 6; i++) atualizarJogo(j, parado, false, 0.04);

  assert.ok(j.x > xInicial + 0.15, 'protagonista deve avançar no corte');
  assert.equal(alvo.vida, vidaConstructo - ATOS[1].dano);
  assert.ok(alvo.flashBranco > 0);
  assert.ok(alvo.impacto > 0);
  assert.ok(j.eventos.some(ev => ev.tipo === 'acerto' && ev.ato === 1));

  // Ato 2
  alvo.x = j.x + 2.0;
  atualizarJogo(j, parado, true, 0.02);
  for (let i = 0; i < 8; i++) atualizarJogo(j, parado, false, 0.04);
  assert.equal(alvo.vida, vidaConstructo - ATOS[1].dano - ATOS[2].dano);

  // Ato 3 derruba o constructo e inicia desmoronamento
  alvo.x = j.x + 2.1;
  atualizarJogo(j, parado, true, 0.02);
  for (let i = 0; i < 12; i++) atualizarJogo(j, parado, false, 0.04);
  assert.equal(alvo.vida, 0);
  assert.ok(j.eventos.some(ev => ev.tipo === 'acerto' && ev.ato === 3 && ev.morreu));
});

test('dano em 4 direções, queda/morte em 6 quadros e estados/espelho do constructo 192x192', () => {
  const j = naMata();
  j.poderes.push('corte');
  j.frente = { x: 0, z: -1 }; // norte
  assert.equal(ferir(j, 20), true);
  assert.equal(j.vida, vidaMaxima - 20);
  assert.deepEqual(pose(j, 0, 0), { folha: 'dano', quadro: 0, linha: 2, espelho: false });
  combater(j, 0.09);
  assert.deepEqual(pose(j, 0, 0), { folha: 'dano', quadro: 1, linha: 2, espelho: false });
  combater(j, 0.09);
  assert.deepEqual(pose(j, 0, 0), { folha: 'dano', quadro: 2, linha: 2, espelho: false });

  // Queda/morte espelha quando olha para a esquerda
  j.invulneravel = 0;
  j.frente = { x: -1, z: 0 };
  ferir(j, 200);
  assert.equal(j.vida, 0);
  const inicioQueda = pose(j, 0, 0);
  assert.equal(inicioQueda.folha, 'quedaMorte');
  assert.equal(inicioQueda.quadro, 0);
  assert.equal(inicioQueda.espelho, true);
  combater(j, 1.2);
  assert.equal(pose(j, 0, 0).quadro, 5);

  // Constructo: andando (espelho direita), ataque (0..2), dano (3..4) e desmoronamento (5..7)
  const c = { vida: 90, andando: true, passo: 3.2, olharX: 1, preparo: 0, golpeVisual: 0, impacto: 0, tempoMorte: 0 };
  assert.deepEqual(poseConstructo(c), { folha: 'andando', quadro: 3, espelho: true });

  c.olharX = -1;
  c.preparo = 0.5;
  assert.deepEqual(poseConstructo(c), { folha: 'ataqueMorte', quadro: 0, espelho: false });
  c.preparo = 0.1;
  assert.deepEqual(poseConstructo(c), { folha: 'ataqueMorte', quadro: 1, espelho: false });
  c.preparo = 0;
  c.golpeVisual = 0.2;
  assert.deepEqual(poseConstructo(c), { folha: 'ataqueMorte', quadro: 2, espelho: false });

  c.impacto = 0.22;
  assert.deepEqual(poseConstructo(c), { folha: 'ataqueMorte', quadro: 3, espelho: false });
  c.impacto = 0.08;
  assert.deepEqual(poseConstructo(c), { folha: 'ataqueMorte', quadro: 4, espelho: false });

  c.vida = 0;
  c.tempoMorte = 0.05;
  assert.deepEqual(poseConstructo(c), { folha: 'ataqueMorte', quadro: 5, espelho: false });
  c.tempoMorte = 0.30;
  assert.deepEqual(poseConstructo(c), { folha: 'ataqueMorte', quadro: 6, espelho: false });
  c.tempoMorte = 0.65;
  assert.deepEqual(poseConstructo(c), { folha: 'ataqueMorte', quadro: 7, espelho: false });
});
