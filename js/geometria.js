import * as T from 'three';
import { radial } from './materiais.js';

// Agrupa objetos estáticos com a mesma malha e material em uma chamada de desenho.
export function construtor(cena, m) {
  const grupos = new Map();
  const formas = {
    bloco: new T.BoxGeometry(), rocha: new T.DodecahedronGeometry(0.5),
    tronco: new T.CylinderGeometry(0.35, 0.5, 1, 9),
    plano: new T.PlaneGeometry(), elo: new T.TorusGeometry(0.4, 0.095, 5, 12),
  };
  const objeto = new T.Object3D();
  let semente = 2026;
  function sorte(a = 0, b = 1) {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return a + (b - a) * semente / 4294967296;
  }
  function por(forma, mat, pos, tam, cor = 0xffffff, rot = [0, 0, 0]) {
    const chave = forma + mat.id;
    if (!grupos.has(chave)) grupos.set(chave, { forma, mat, itens: [] });
    objeto.position.set(...pos);
    objeto.scale.set(...tam);
    objeto.rotation.set(...rot);
    objeto.updateMatrix();
    grupos.get(chave).itens.push([objeto.matrix.clone(), new T.Color(cor)]);
  }
  function ramo(a, b, largura, cor = 0xffffff) {
    const vetor = new T.Vector3(...b).sub(new T.Vector3(...a));
    const centro = a.map((v, i) => (v + b[i]) / 2);
    const rot = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0), vetor.clone().normalize(),
    ));
    por('tronco', m.casca, centro, [largura, vetor.length(), largura], cor, rot.toArray());
  }
  const sombra = new T.MeshBasicMaterial({
    map: radial([[0, 0.92], [0.42, 0.6], [1, 0]]), color: 0x160d16,
    transparent: true, depthWrite: false,
  });
  function escurecer(x, z, largura, tamanho, y = 0.018) {
    por('plano', sombra, [x, y, z], [largura, tamanho, 1], 0xffffff, [-Math.PI / 2, 0, 0]);
  }
  function montar() {
    for (const { forma, mat, itens } of grupos.values()) {
      const malha = new T.InstancedMesh(formas[forma], mat, itens.length);
      itens.forEach(([matriz, cor], i) => {
        malha.setMatrixAt(i, matriz);
        malha.setColorAt(i, cor);
      });
      malha.castShadow = malha.receiveShadow = mat !== sombra && mat !== m.luz;
      cena.add(malha);
    }
    grupos.clear();
  }
  return { cena, m, sorte, por, ramo, sombra, escurecer, montar };
}
