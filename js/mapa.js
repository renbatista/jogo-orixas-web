// Metros no plano XZ. As estradas, arenas e obstáculos também orientam a cena.
export const praca = { x: 0, z: 0, raio: 2.85 };
export const inicio = { x: 0, z: 4.8 };
export const arvoreCentral = { x: -2.4, z: -7 };
export const cancela = {
  x: -12, z: -12, largura: 5.7, poder: 'corte',
  // Inclui a passagem e a área protegida para validar também posições salvas.
  protege: p => p.x < -6 && p.z < cancela.z + 0.63,
};
export const bloqueios = [cancela];
export const forjaAntiga = { x: -20, z: -6 };
export const forja = { x: -5.1, z: 0.6, largura: 4.2, fundo: 2.8 };
export const loja = { x: 4.15, z: -0.15, largura: 2.9, fundo: 2.55 };
export const lotes = [-3.45, 3.45].map(x => ({ x, z: 7.05, largura: 3.2, fundo: 2.5 }));
export const construcoes = [forja, loja, ...lotes];

// Distância até a borda, compartilhada pela colisão e pelo alcance da interação.
export function distanciaBorda({ x, z }, local) {
  return Math.hypot(Math.max(0, Math.abs(x - local.x) - local.largura / 2),
    Math.max(0, Math.abs(z - local.z) - local.fundo / 2));
}

export const casas = [
  { x: -15.1, z: -1.1, cor: 0x779aa6 },
  { x: -10.45, z: 0.65, cor: 0xe6ac52 },
];
export const regioes = [
  { id: 'ogum', nome: 'Estrada de Ogum', x: -12, z: -21, raio: 5, inimigo: [-9.8, -7.35] },
  { id: 'mata', nome: 'Mata e rio', x: 10, z: -21, raio: 5.4, inimigo: [11, -21] },
  { id: 'praia', nome: 'Praia', x: -14, z: 12, raio: 5, inimigo: [-15, 12] },
  { id: 'pedreira', nome: 'Pedreira', x: 0, z: 15, raio: 5.5, inimigo: [1, 16] },
  { id: 'rio', nome: 'Rio dourado', x: 22, z: 3, raio: 5, inimigo: [22, 2] },
  { id: 'campo', nome: 'Campo', x: 14, z: 16, raio: 6, inimigo: [14, 16] },
];

// O primeiro trecho de cada rota parte da encruzilhada.
export const estradas = [
  [[-1.8, -1.15], [-5, -3], [-12, -7], [-12, -21]],
  [[-12, -7], [-16, -6], [-20, -6]],
  [[1.35, -1.65], [3.7, -5], [4.2, -10], [8, -12], [8, -17], [10, -21]],
  [[-1.8, 2.6], [-5, 5], [-10, 7], [-14, 12]],
  [[0, 2], [0, 8], [0, 15]],
  [[1.75, 2], [7, 3], [13, 3], [22, 3]],
  [[1.5, 2.5], [6, 6], [11, 11], [14, 16]],
];
export const pontes = [
  { x: 8, z: -14.5, largura: 4.1, comprimento: 6.5, angulo: 0 },
  { x: 15.5, z: 3, largura: 4.1, comprimento: 6.5, angulo: Math.PI / 2 },
];

export function distancia(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function distanciaEstrada(x, z) {
  let menor = Infinity;
  for (const rota of estradas) {
    for (let i = 1; i < rota.length; i++) {
      const [ax, az] = rota[i - 1], [bx, bz] = rota[i];
      const dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      menor = Math.min(menor, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2);
    }
  }
  return Math.sqrt(menor);
}

export function margemMar(z) {
  return -19.2 + 0.105 * (z - 8) + 0.6 * Math.sin(z * 0.55);
}

export function eixoDourado(z) {
  return 15.5 + Math.sin((z - 3) * 0.36) * 1.12 + Math.max(0, z - 6) * 1.55;
}

export function eixoMata(x) {
  return -14.5 + Math.sin((x - 8) * 0.47) * 1.1;
}

export function agua(x, z) {
  if (x < margemMar(z) && z > 0) return 'mar';
  if (x > 1 && Math.abs(z - eixoMata(x)) < 1.95) return 'mata';
  if (z > -12 && Math.abs(x - eixoDourado(z)) < 1.95) return 'rio';
  return null;
}

export function sobrePonte(x, z) {
  return pontes.some(p => {
    const dx = Math.abs(x - p.x), dz = Math.abs(z - p.z);
    return (p.angulo ? dz : dx) < 1.62 && (p.angulo ? dx : dz) < 3.25;
  });
}

export function regiaoEm(p) {
  if (p.x < -4 && p.z < -2.6) return regioes[0];
  if (p.z < -9) return regioes[1];
  if (p.x < -5 && p.z > 4) return regioes[2];
  if (p.z > 7 && p.x < 5) return regioes[3];
  if (p.x > 12 && p.z < 9) return regioes[4];
  if (p.x > 5 && p.z > 6) return regioes[5];
  return null;
}
