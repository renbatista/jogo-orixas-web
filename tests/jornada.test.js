import test from 'node:test';
import assert from 'node:assert/strict';
import { atacar, combater, ferir, vidaMaxima } from '../js/combate.js';
import { atualizarJogo, iniciarJornada, interacao, orientacao } from '../js/jornada.js';
import { aberta, regioes, regiaoEm, cancela, distancia, forja, forjaAntiga, inicio, loja, lotes, praca } from '../js/mapa.js';
import { apagarSave, carregar, salvar } from '../js/save.js';

const parado = { x: 0, z: 0 };

function aproximarSaida(j, { saida }) {
  j.x = saida.x - Math.sin(saida.angulo);
  j.z = saida.z - Math.cos(saida.angulo);
}

function entrar(j, fase = regioes[0]) {
  aproximarSaida(j, fase);
  assert.equal(interacao(j), 'Entrar');
  atualizarJogo(j, parado, true, 0.05);
  assert.equal(regiaoEm(j), fase);
}

function voltar(j) {
  Object.assign(j, regiaoEm(j).entrada);
  assert.equal(interacao(j), 'Voltar');
  atualizarJogo(j, parado, true, 0.05);
  assert.equal(distancia(j, inicio), 0);
  assert.deepEqual(j.inimigos, []);
}

test('empurra com a mão, recebe a espada na praça e acerta com o corte', () => {
  const j = iniciarJornada();
  j.conexoes.push('ogum');
  entrar(j, regioes[1]);
  const e = j.inimigos[0];
  assert.deepEqual(j.poderes, []);
  j.x = e.x + 1;
  j.z = e.z;
  atacar(j);
  assert.equal(e.vida, 70);
  assert.ok(distancia(j, e) > 1);
  atacar(j);
  assert.equal(e.vida, 70);
  voltar(j);
  Object.assign(j, { x: praca.x, z: praca.z + 2 });
  atualizarJogo(j, parado, true, 0.5);
  assert.deepEqual(j.poderes, ['corte']);
  entrar(j, regioes[1]);
  const alvo = j.inimigos[0];
  Object.assign(j, { x: alvo.x + 1, z: alvo.z });
  atacar(j);
  assert.equal(alvo.vida, 90); // preparação antes do corte
  combater(j, 0.16);
  assert.equal(alvo.vida, 66);
  assert.equal(j.ato, 1);
});

test('constructo persegue, anuncia o golpe e só causa dano se alcançar o jogador', () => {
  const j = iniciarJornada();
  j.conexoes.push('ogum');
  entrar(j, regioes[1]);
  const e = j.inimigos[0];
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
  j.conexoes.push('ogum');
  entrar(j, regioes[1]);
  Object.assign(j, { z: -12, poderes: ['corte'], conexoes: ['ogum'] });
  ferir(j, 150);
  assert.equal(j.vida, 0);
  assert.ok(j.retorno > 0);
  atualizarJogo(j, parado, false, 2);
  assert.equal(distancia(j, inicio), 0);
  assert.equal(j.vida, vidaMaxima);
  assert.deepEqual(j.poderes, ['corte']);
  assert.deepEqual(j.conexoes, ['ogum']);
  assert.deepEqual(j.inimigos, []);
  assert.equal(ferir(j, 20), false);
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
  const estado = { x: cancela.x, z: cancela.z - 2, vida: 60, poderes: ['corte'], conexoes: ['ogum', 'praia'], nivelEspada: 1, desbloqueios: [] };
  salvar(estado);
  assert.deepEqual([...dados.keys()], ['jogo-orixas-save']);
  assert.deepEqual(carregar(), estado);
  salvar({ ...estado, poderes: [] });
  assert.equal(distancia(carregar(), regioes[0].entrada), 0);
  assert.deepEqual(carregar().conexoes, ['praia']);
  salvar({ ...estado, vida: 0 });
  assert.deepEqual(carregar(), { ...estado, ...regioes[0].entrada, vida: vidaMaxima });
  dados.set('jogo-orixas-save', '{"x":0,"z":7}');
  assert.equal(carregar(), null);
  dados.set('jogo-orixas-save', '{');
  assert.equal(carregar(), null);
});

test('cada conexão abre a próxima saída e persiste uma única vez após derrotar o constructo', () => {
  const j = iniciarJornada();
  j.poderes.push('corte');
  j.conexoes.push('ogum');
  for (const fase of regioes.slice(1)) {
    entrar(j, fase);
    assert.deepEqual(j.inimigos.map(e => e.id), [fase.id]);
    const [e] = j.inimigos;
    Object.assign(j, { x: e.x - 1, z: e.z });
    for (let i = 0; i < 30; i++) atualizarJogo(j, parado, true, 0.1);
    assert.equal(e.vida, 0);
    assert.deepEqual(j.conexoes.filter(id => id === e.id), [e.id]);
    assert.ok(!j.inimigos.includes(e));
    while (j.ato) atualizarJogo(j, parado, false, 0.1);
    voltar(j);
    entrar(j, fase);
    assert.deepEqual(j.inimigos, []);
    voltar(j);
  }
  assert.deepEqual(j.conexoes, regioes.map(r => r.id));
  const retomada = iniciarJornada({ ...inicio, vida: 100, poderes: [], conexoes: j.conexoes.slice(1) });
  assert.deepEqual(retomada.inimigos, []);
  entrar(retomada);
  assert.deepEqual(retomada.inimigos, []);
});

test('nasce ao sul, olha para a espada e pega o corte uma única vez', () => {
  const j = iniciarJornada();
  assert.ok(j.z > praca.z + praca.raio);
  assert.equal(j.x, praca.x);
  assert.deepEqual(j.frente, { x: 0, z: -1 });
  assert.deepEqual(j.desbloqueios, []);
  assert.equal(j.nivelEspada, 1);
  assert.equal(interacao(j), null);
  for (let i = 0; i < 6; i++) atualizarJogo(j, j.frente, false, 0.1);
  assert.equal(interacao(j), 'Pegar espada');
  assert.deepEqual(j.poderes, []);
  atualizarJogo(j, parado, true, 0.05);
  assert.equal(orientacao(j, true), 'Espada de Ogum adquirida · Corte');
  assert.equal(interacao(j), null);
  assert.equal(j.ato, 0);
  atualizarJogo(j, parado, true, 0.05);
  assert.deepEqual(j.poderes, ['corte']);
  assert.equal(j.ato, 0);
  entrar(j);
  j.z = -4;
  atualizarJogo(j, parado, true, 0.05);
  assert.equal(j.ato, 1);
});

function aproximar(j, local) {
  j.x = local.x;
  j.z = local.z + local.fundo / 2 + 0.6;
}

test('ramal apagado só permite empurrar e a forja do hub só abre o painel', () => {
  const j = iniciarJornada();
  entrar(j);
  Object.assign(j, forjaAntiga);
  assert.equal(interacao(j), null);
  atualizarJogo(j, parado, true, 0.05);
  assert.ok(j.golpe > 0);
  voltar(j);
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
  entrar(j);
  Object.assign(j, { x: cancela.x, z: cancela.z - 2 });
  atualizarJogo(j, parado, false, 0.05);
  voltar(j);
  assert.deepEqual(j.conexoes, ['praia']);
  j.conexoes.push('ogum'); // Partida com vitória já registrada.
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
  const antigo = { x: 0, z: 2, vida: 40, poderes: ['corte'], conexoes: ['ogum', 'mata'] };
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

test('a praça e todas as saídas são seguras, sem ataque, dano ou constructos', () => {
  const j = iniciarJornada();
  assert.deepEqual(j.inimigos, []);
  assert.equal(ferir(j, 100), false);
  for (const poderes of [[], ['corte']]) {
    j.poderes = poderes;
    atualizarJogo(j, parado, true, 0.1);
    assert.equal(j.golpe, 0);
    assert.equal(j.ato, 0);
    for (const fase of regioes) {
      aproximarSaida(j, fase);
      assert.equal(regiaoEm(j), undefined);
      atualizarJogo(j, parado, false, 10);
      assert.deepEqual(j.inimigos, []);
      assert.equal(ferir(j, 100), false);
      assert.equal(j.vida, 100);
    }
    Object.assign(j, inicio);
  }
});

test('apenas Ogum começa aberto e nem o corte nem um save abrem uma saída trancada', t => {
  simularStorage(t);
  const j = iniciarJornada();
  j.poderes.push('corte');
  assert.deepEqual(regioes.filter(r => aberta(r, [])).map(r => r.id), ['ogum']);
  for (const fase of regioes.slice(1)) {
    aproximarSaida(j, fase);
    assert.equal(interacao(j), null);
    assert.match(orientacao(j, false), /Restaure a conexão/);
    atualizarJogo(j, parado, true, 0.1);
    assert.equal(regiaoEm(j), undefined);
    salvar({ ...j, ...fase.entrada });
    assert.equal(distancia(carregar(), inicio), 0);
  }
});

test('voltar descarta perseguição e golpe iminente, inclusive após recarregar o save', t => {
  simularStorage(t);
  const j = iniciarJornada();
  j.poderes.push('corte');
  j.conexoes.push('ogum');
  entrar(j, regioes[1]);
  j.z = -8;
  atualizarJogo(j, parado, false, 0.1);
  const [e] = j.inimigos;
  assert.ok(e.andando);
  salvar(j);
  assert.deepEqual(iniciarJornada(carregar()).inimigos.map(e => e.id), ['mata']);
  Object.assign(e, regioes[1].entrada, { preparo: 0.01 });
  voltar(j);
  for (let i = 0; i < 80; i++) atualizarJogo(j, parado, true, 0.1);
  assert.equal(j.vida, 100);
  assert.equal(j.golpe, 0);
  salvar(j);
  const retomada = iniciarJornada(carregar());
  assert.deepEqual(retomada.inimigos, []);
  entrar(retomada, regioes[1]);
  assert.equal(distancia(retomada.inimigos[0], retomada.inimigos[0].origem), 0);
});

test('trajeto jogável do nascimento a Ogum e de volta, só por movimento e interação', () => {
  const j = iniciarJornada();
  function andar(x, z, passos) {
    for (let i = 0; i < passos; i++) atualizarJogo(j, { x, z }, false, 0.1);
  }
  function agir(rotulo) {
    assert.equal(interacao(j), rotulo);
    atualizarJogo(j, parado, true, 0.1);
  }
  andar(0, -1, 6);
  agir('Pegar espada');
  andar(-1, 0, 6);
  andar(0, -1, 10);
  andar(-1, -1, 23);
  assert.deepEqual(j.inimigos, []);
  agir('Entrar');
  assert.equal(regiaoEm(j), regioes[0]);
  assert.deepEqual(j.inimigos, []);
  andar(0, -1, 46);
  assert.ok(j.z < cancela.z);
  assert.deepEqual(j.conexoes, []);
  andar(0, 1, 46);
  agir('Voltar');
  assert.equal(distancia(j, inicio), 0);
  assert.deepEqual(j.inimigos, []);
  assert.ok(!aberta(regioes[1], j.conexoes));
});
