import test from 'node:test';
import assert from 'node:assert/strict';
import { atacar, combater, ferir, vidaMaxima } from '../js/combate.js';
import { atualizarJogo, iniciarJornada, interacao, orientacao } from '../js/jornada.js';
import { cancela, distancia, forja, forjaAntiga, inicio, loja, lotes, praca } from '../js/mapa.js';
import { apagarSave, carregar, salvar } from '../js/save.js';

const parado = { x: 0, z: 0 };

test('empurra com a mão, recebe a espada na praça e abre a cancela', () => {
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
  Object.assign(j, { x: praca.x, z: praca.z + 2 });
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
  const estado = { x: -12, z: -14, vida: 60, poderes: ['corte'], conexoes: ['ogum', 'praia'], nivelEspada: 1, desbloqueios: [] };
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

test('nasce ao sul, olha para a espada e pega o corte uma única vez', () => {
  const j = iniciarJornada();
  assert.ok(j.z > praca.z + praca.raio);
  assert.equal(j.x, praca.x);
  assert.deepEqual(j.frente, { x: 0, z: -1 });
  assert.deepEqual(j.desbloqueios, []);
  assert.equal(j.nivelEspada, 1);
  assert.equal(interacao(j), null);
  for (let i = 0; i < 5; i++) atualizarJogo(j, j.frente, false, 0.1);
  assert.equal(interacao(j), 'Pegar espada');
  assert.deepEqual(j.poderes, []);
  atualizarJogo(j, parado, true, 0.05);
  assert.equal(orientacao(j, true), 'Espada de Ogum adquirida · Corte');
  assert.equal(interacao(j), null);
  assert.equal(j.ato, 0);
  atualizarJogo(j, parado, true, 0.05);
  assert.deepEqual(j.poderes, ['corte']);
  assert.equal(j.ato, 1);
});

function aproximar(j, local) {
  j.x = local.x;
  j.z = local.z + local.fundo / 2 + 0.6;
}

test('ramal apagado só permite empurrar e a forja do hub só abre o painel', () => {
  const j = iniciarJornada();
  Object.assign(j, forjaAntiga);
  assert.equal(interacao(j), null);
  atualizarJogo(j, parado, true, 0.05);
  assert.ok(j.golpe > 0);
  aproximar(j, forja);
  assert.equal(atualizarJogo(j, parado, true, 0.05), 'forja');
  assert.deepEqual(j.poderes, []);
  j.poderes.push('corte');
  assert.equal(atualizarJogo(j, parado, true, 0.05), 'forja');
  assert.equal(j.nivelEspada, 1);
});

test('só a conexão com Ogum abre a loja e os lotes não concedem desbloqueios', () => {
  const j = iniciarJornada();
  j.poderes.push('corte');
  j.conexoes.push('praia');
  aproximar(j, loja);
  atualizarJogo(j, parado, true, 0.05);
  assert.equal(orientacao(j, true), 'Loja fechada — restaure a primeira conexão');
  Object.assign(j, { x: cancela.x, z: cancela.z - 2 });
  atualizarJogo(j, parado, false, 0.05);
  aproximar(j, loja);
  atualizarJogo(j, parado, true, 0.05);
  assert.equal(orientacao(j, false), 'Loja aberta — o estoque chega em breve');
  for (const lote of lotes) {
    aproximar(j, lote);
    atualizarJogo(j, parado, true, 0.05);
    assert.equal(orientacao(j, true), 'Terreno vazio — um lugar novo vai nascer aqui');
  }
  assert.equal(j.ato, 0);
  assert.deepEqual(j.desbloqueios, []);
});

test('migra v2 no local original e salva v3 preservando posição válida e progresso', t => {
  const dados = simularStorage(t);
  const antigo = { x: -12, z: -14, vida: 40, poderes: ['corte'], conexoes: ['ogum', 'mata'] };
  dados.set('jogo-orixas-save', JSON.stringify({ versao: 2, ...antigo }));
  const migrado = { ...antigo, nivelEspada: 1, desbloqueios: [] };
  assert.deepEqual(carregar(), migrado);
  salvar(iniciarJornada(carregar()));
  assert.deepEqual(JSON.parse(dados.get('jogo-orixas-save')), { versao: 3, ...migrado });
  assert.deepEqual(carregar(), migrado);
});

test('save corrige posições agora ocupadas e filtra dados inválidos da versão 3', t => {
  const dados = simularStorage(t);
  for (const local of [praca, loja, forja, ...lotes]) {
    dados.set('jogo-orixas-save', JSON.stringify({
      versao: 2, x: local.x, z: local.z, poderes: ['corte'], conexoes: ['ogum'], vida: 60,
    }));
    assert.deepEqual(carregar(), { ...inicio, poderes: ['corte'], conexoes: ['ogum'], vida: 60,
      nivelEspada: 1, desbloqueios: [] });
  }
  const corrompido = { versao: 3, ...inicio, nivelEspada: -2, desbloqueios: [null, '', 4, {}],
    vida: 200, poderes: ['inexistente'], conexoes: ['ogum', 'mata', 'mata'] };
  dados.set('jogo-orixas-save', JSON.stringify(corrompido));
  assert.deepEqual(carregar(), { ...inicio, nivelEspada: 1, desbloqueios: [], vida: 100,
    poderes: [], conexoes: ['mata'] });
  salvar({ ...carregar(), nivelEspada: 3, desbloqueios: ['teste'] });
  assert.equal(carregar().nivelEspada, 3);
  assert.deepEqual(carregar().desbloqueios, ['teste']);
});
