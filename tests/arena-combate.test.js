import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ATOS,
  TEMPO_RESPAWN,
  VIDA_CONSTRUCTO,
  VIDA_PROTAGONISTA,
  atualizarArena,
  criarArenaEstado,
  ferirProtagonista,
  pedirAtaque,
  poseArena,
} from '../js/combate-v2.js';

const parado = { x: 0, z: 0 };

function lerCabecalhoPng(caminho) {
  const buf = readFileSync(caminho);
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return { largura: buf.readUInt32BE(16), altura: buf.readUInt32BE(20) };
}

test('folhas v2 têm célula 160x160 e dimensões coerentes com o manifesto', () => {
  const base = new URL('../assets/sprites/espada-v2/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8'));
  assert.deepEqual(manifest.celula, [160, 160]);
  assert.deepEqual(manifest.ancora, [80, 146]);
  for (const info of Object.values(manifest.folhas)) {
    const dim = lerCabecalhoPng(new URL(info.arquivo, base));
    assert.equal(dim.largura, info.colunas * 160, info.arquivo);
    assert.equal(dim.altura, info.linhas * 160, info.arquivo);
  }
});

test('combo encadeia Ato 1 -> Ato 2 -> Ato 3 na janela e volta à guarda sem novo comando', () => {
  const e = criarArenaEstado();
  // Afasta inimigos para testar só a cadência do combo
  e.inimigos.forEach(i => { i.x = 9.5; i.z = -9.5; });

  assert.equal(pedirAtaque(e), true);
  assert.equal(e.ato, 1);

  // Bufferiza Ato 2 antes da janela de encadeamento
  atualizarArena(e, parado, false, 0.10);
  assert.equal(pedirAtaque(e), true);
  assert.equal(e.filaCombo, true);

  // Avança até passar do instante de encadeamento do Ato 1
  for (let i = 0; i < 6; i++) atualizarArena(e, parado, false, 0.04);
  assert.equal(e.ato, 2);
  assert.equal(e.ultimoArco.ato, 1);

  // Pressiona de novo já na janela do Ato 2 -> entra no Ato 3
  for (let i = 0; i < 7; i++) atualizarArena(e, parado, false, 0.04);
  assert.equal(e.ato, 2);
  atualizarArena(e, parado, true, 0.02);
  assert.equal(e.ato, 3);

  // Deixa o Ato 3 concluir e confirma retorno à guarda
  for (let i = 0; i < 20; i++) atualizarArena(e, parado, false, 0.04);
  assert.equal(e.ato, 0);
  assert.equal(poseArena(e, 0).folha, 'guarda');
});

test('sem encadear, Ato 1 volta à guarda após a janela extra', () => {
  const e = criarArenaEstado();
  e.inimigos.forEach(i => { i.x = 9.5; i.z = -9.5; });
  atualizarArena(e, parado, true, 0.02);
  assert.equal(e.ato, 1);
  for (let i = 0; i < 24; i++) atualizarArena(e, parado, false, 0.04);
  assert.equal(e.ato, 0);
});

test('corte avança o corpo, acerta só quem está na frente e 3 golpes derrubam e renascem o constructo', () => {
  const e = criarArenaEstado();
  e.x = 0;
  e.z = 0;
  e.frente = { x: 1, z: 0 };

  const frente = e.inimigos[0];
  frente.x = 2.1;
  frente.z = 0;
  const atras = e.inimigos[1];
  atras.x = -2.4;
  atras.z = 0;
  e.inimigos[2].x = 0;
  e.inimigos[2].z = -9;

  // Ato 1
  const xInicial = e.x;
  atualizarArena(e, parado, true, 0.01);
  let eventos = [];
  for (let i = 0; i < 6; i++) {
    eventos.push(...atualizarArena(e, parado, false, 0.04));
  }
  assert.ok(e.x > xInicial + 0.15, 'protagonista deve avançar no corte');
  assert.equal(frente.vida, VIDA_CONSTRUCTO - ATOS[1].dano);
  assert.equal(atras.vida, VIDA_CONSTRUCTO, 'inimigo atrás não deve ser atingido');
  assert.ok(frente.flashBranco > 0);
  assert.ok(frente.x > 2.1, 'inimigo deve sofrer empurrão');
  assert.ok(eventos.some(ev => ev.tipo === 'acerto' && ev.ato === 1));

  // Ato 2 (forma X)
  frente.x = e.x + 2.0;
  atualizarArena(e, parado, true, 0.02);
  for (let i = 0; i < 8; i++) atualizarArena(e, parado, false, 0.04);
  assert.equal(frente.vida, VIDA_CONSTRUCTO - ATOS[1].dano - ATOS[2].dano);

  // Ato 3 (corte vertical central fecha o X e derruba o constructo)
  frente.x = e.x + 2.1;
  atualizarArena(e, parado, true, 0.02);
  for (let i = 0; i < 12; i++) atualizarArena(e, parado, false, 0.04);
  assert.equal(frente.vivo, false);
  assert.equal(e.abates, 1);

  // Aguarda respawn automático
  for (let i = 0; i < Math.ceil((TEMPO_RESPAWN + 0.3) / 0.1); i++) {
    atualizarArena(e, parado, false, 0.1);
  }
  assert.equal(frente.vivo, true);
  assert.equal(frente.vida, VIDA_CONSTRUCTO);
});

test('protagonista recebe dano com invulnerabilidade breve e recupera ao chegar a 0', () => {
  const e = criarArenaEstado();
  assert.equal(ferirProtagonista(e, 20), true);
  assert.equal(e.vida, VIDA_PROTAGONISTA - 20);
  assert.equal(ferirProtagonista(e, 20), false, 'deve ignorar golpe durante invulnerabilidade');

  e.invulneravel = 0;
  ferirProtagonista(e, 200);
  assert.equal(e.vida, 0);
  assert.ok(e.retorno > 0);
  for (let i = 0; i < 15; i++) atualizarArena(e, parado, false, 0.1);
  assert.equal(e.vida, VIDA_PROTAGONISTA);
  assert.equal(e.retorno, 0);
});
