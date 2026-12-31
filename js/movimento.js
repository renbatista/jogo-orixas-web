import { agua, arvoreCentral, bloqueios, cancela, casas, construcoes, distancia, distanciaBorda, distanciaEstrada, praca, regioes, sobrePonte } from './mapa.js';

export function bloqueado(portao, poderes) {
  return !poderes.includes(portao.poder);
}

export function livre(p, poderes = []) {
  const { x, z } = p;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (agua(x, z) && !sobrePonte(x, z)) return false;
  if (distancia(p, praca) < 1.08 || construcoes.some(c => distanciaBorda(p, c) < 0.28)) return false;
  if (distancia(p, arvoreCentral) < 1.76) return false;
  if (casas.some(c => Math.abs(x - c.x) < 2.35 && Math.abs(z - c.z) < 2.04)) return false;
  if (z < -6.6 && x < -15.7) return false; // varanda da forja
  if (x > 5.6 && x < 12.8 && z < -5.2 && z > -10) return false;
  if (x > 5.55 && x < 12.9 && Math.abs(z - 0.2) < 0.46 && Math.abs(x - 9) > 1.25) return false;
  if (Math.abs(x - 12.5) < 0.47 && z > -8 && z < 0.5) return false;
  if (Math.abs(x - 5.8) < 0.46 && z > -6 && z < 0.5) return false;
  if (bloqueios.some(b => bloqueado(b, poderes) && b.protege(p))) return false;
  // Os pilares e as cercas ficam no lugar depois que a grade se abre.
  if (cancela.protege(p) && z > cancela.z - 0.75
      && Math.abs(x - cancela.x) > cancela.largura / 2 - 0.32) return false;
  return (x * x + z * z < 45) || (Math.abs(x) < 5.6 && z > 4 && z < 9.2) || (x > 6 && x < 12.4 && z >= -5.2 && z <= 2.5)
    || distanciaEstrada(x, z) <= 2.55 || regioes.some(r => distancia(p, r) < r.raio);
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
