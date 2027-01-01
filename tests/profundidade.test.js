import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshBasicMaterial, ShaderLib, SpriteMaterial, Vector3 } from '../js/vendor/three.module.min.js';
import { ancorarNosPes, suavizarOclusao } from '../js/profundidade.js';
import { construcoes, distanciaBorda, postesHub, arvore, praca } from '../js/mapa.js';
import { estruturasOgum, carga, atalhoOgum } from '../js/ogum.js';
import { livre, mover } from '../js/movimento.js';

test('o shader de sprite ativa o teste Z e ancora o plano vertical nos pés antes da projeção', () => {
  const m = new SpriteMaterial({ depthTest:false });
  ancorarNosPes(m);
  const shader = { ...ShaderLib.sprite };
  m.onBeforeCompile(shader);
  assert.equal(m.depthTest,true);
  assert.match(shader.vertexShader,/mvPosition.y - rotatedPosition.y/);
  assert.match(shader.vertexShader,/gl_Position.z -= projectionMatrix\[3\].z .* \/ basePe/);
  assert.equal(shader.vertexShader.split('gl_Position = projectionMatrix').length,2);
});

test('a oclusão só afeta fragmentos à frente e mantém o recorte alfa da folhagem', () => {
  const pe = { value:new Vector3(0,0,0) };
  for (const tipo of ['basic','lambert','standard']) {
    const m = new MeshBasicMaterial({ depthWrite:false, alphaTest:0.42 });
    suavizarOclusao(m,pe);
    const shader = { ...ShaderLib[tipo], uniforms:{} };
    m.onBeforeCompile(shader);
    assert.equal(m.depthWrite,true);
    assert.equal(m.alphaTest,0.42);
    assert.equal(shader.uniforms.peDoJogador,pe);
    assert.match(shader.vertexShader,/pontoVista = mvPosition.xyz/);
    assert.match(shader.fragmentShader,/#include <alphatest_fragment>[^]*frente > 0.0[^]*smoothstep[^]*discard/);
  }
});

const armado = ['corte'];
test('bases de Ogum são sólidas mesmo com portões liberados e carga caída', () => {
  for (const o of [...estruturasOgum,carga]) {
    for (const lado of [-0.48,0,0.48]) {
      const p = { x:o.x+lado*o.largura, z:o.z+lado*o.fundo, cargaCaida:true, miniChefeOgumDerrotado:true };
      assert.equal(livre(p,armado,[atalhoOgum.flag]),false,JSON.stringify(o));
    }
  }
  for (const base of [arvore,praca,...postesHub,...construcoes]) assert.equal(livre(base,armado),false);
});

test('a diagonal desliza na lateral de cada construção girada sem entrar nem recuar', () => {
  for (const c of construcoes) {
    const s = Math.sin(c.angulo), k = Math.cos(c.angulo);
    const offset = c.fundo/2+0.34;
    let p = { x:c.x+s*offset, z:c.z+k*offset };
    assert.ok(livre(p));
    for (let i=0; i<8; i++) {
      const q = mover(p,{ x:k-s, z:-k-s },0.025);
      assert.ok((q.x-p.x)*k-(q.z-p.z)*s>0.08);
      assert.ok(distanciaBorda(q,c)>=0.32);
      p = q;
    }
  }
});

test('jogador e inimigo deslizam em diagonal pela quina da fornalha sem furar o piso da arena', () => {
  for (const lado of [1,-1]) for (const ator of [{arena:'arena',miniChefeOgumDerrotado:true},{area:'arena'}]) {
    let p = {x:80,z:-430.92,...ator};
    for (let i=0; i<28; i++) {
      const q = mover(p,{x:lado,z:-1},0.05,armado);
      assert.ok((q.x-p.x)*lado>0);
      assert.ok(livre({...q,miniChefeOgumDerrotado:true},armado));
      Object.assign(p,q);
    }
    assert.ok(p.z < -433);
  }
});
