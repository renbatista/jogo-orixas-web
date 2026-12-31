import { arvore, cancela, construcoes, distancia, distanciaBorda, distanciaEstrada, praca, regiaoEm, regioes, sobrePonte } from './mapa.js';

export function bloqueado(portao, poderes) {
  return !poderes.includes(portao.poder);
}

export function livre(p, poderes = []) {
  const { x, z } = p;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  const fase = regiaoEm(p);
  if (fase) {
    const lateral = Math.abs(x - fase.entrada.x);
    if (z > 1 || z < -30) return false;
    if (z <= -4 && z >= -8) return sobrePonte(x, z);
    if (fase === regioes[0]) {
      if (cancela.protege(p) && bloqueado(cancela, poderes)) return false;
      if (Math.abs(z - cancela.z) < 0.8 && lateral > 2.45) return false;
      if (z < -17.5 && x < cancela.x - 2.7) return false;
    }
    return lateral <= (z < -9 && z > -21 ? 5.5 : 3.1);
  }
  if (distancia(p, praca) < 1.17 || distancia(p, arvore) < 2.22) return false;
  if (construcoes.some(c => distanciaBorda(p, c) < 0.32)) return false;
  if ((x / 10.8)**2 + (z / 10.2)**2 <= 1) return true;
  // Os caminhos terminam diante dos portais. A travessia exige uma ação explícita.
  return distanciaEstrada(x, z) <= 1.52 && regioes.every(({ saida: s }) =>
    distancia(p, s) > 2.5 || (x-s.x)*Math.sin(s.angulo) + (z-s.z)*Math.cos(s.angulo) <= -0.4);
}

// Divide deslocamentos longos para impedir que um empurrão atravesse um muro.
export function deslocar(posicao, dx, dz, poderes) {
  const p = { x: posicao.x, z: posicao.z };
  const passos = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
  for (let i = 0; i < passos; i++) {
    if (livre({ x: p.x + dx / passos, z: p.z }, poderes)) p.x += dx / passos;
    if (livre({ x: p.x, z: p.z + dz / passos }, poderes)) p.z += dz / passos;
  }
  return p;
}

export function mover(posicao, direcao, segundos, poderes = []) {
  const passo = 5.4 * segundos / Math.max(1, Math.hypot(direcao.x, direcao.z));
  return deslocar(posicao, direcao.x * passo, direcao.z * passo, poderes);
}
