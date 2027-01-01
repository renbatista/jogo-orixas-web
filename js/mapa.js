// A encruzilhada tem seu próprio plano. Cada fase ocupa um intervalo separado
// de X, sem continuidade física com a praça nem com as demais fases.
export const inicio = { x: 0, z: 5.1 };
export const praca = { x: 0, z: 0, raio: 3.85 };
export const arvore = { x: 0, z: -7.35 };
export const forja = { x: -8.35, z: 0.35, largura: 5.3, fundo: 3.8, angulo: 0.32 };
export const loja = { x: 8.35, z: 0.35, largura: 4.45, fundo: 3.7, angulo: -0.35 };
export const lotes = [-1, 1].map(s => ({
  x: s * 5.55, z: 7.35, largura: 4.4, fundo: 3.15, angulo: -s * 0.38,
}));
export const postesHub = [-1,1].flatMap(s =>
  [[4.65,-2.1],[3.38,4.35],[9.45,6.4],[2.1,12.6],[8.9,-6.25]]
    .map(([x,z]) => ({ x:s*x, z })));
export const construcoes = [forja, loja, ...lotes];

export function distancia(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// A mesma rotação vale para a geometria, a colisão e o alcance da interação.
export function distanciaBorda(p, local) {
  const dx = p.x - local.x, dz = p.z - local.z;
  const c = Math.cos(local.angulo), s = Math.sin(local.angulo);
  return Math.hypot(Math.max(0, Math.abs(dx*c - dz*s) - local.largura/2),
    Math.max(0, Math.abs(dx*s + dz*c) - local.fundo/2));
}

// Os identificadores das conexões existentes continuam válidos nos saves v2 e v3.
const destinos = [
  ['ogum', 'Estrada de Ogum', [[-2, -2], [-8, -8], [-13, -13]], 0x1e6b4f],
  ['mata', 'Oxóssi', [[2, -2], [10, -10]], 0x1f8a8c],
  ['rio', 'Oxum', [[2, 2], [7, 3.9], [15, 4.5]], 0xd99a16],
  ['pedreira', 'Xangô', [[10, 4.125], [13.8, 11.6]], 0xa61c1c],
  ['campo', 'Iansã', [[0, 10], [6, 15.5]], 0x7a1e2b],
  ['obaluae', 'Obaluaê', [[0, 3], [0, 17]], 0xd9b36a],
  ['praia', 'Iemanjá', [[0, 10], [-6, 15.5]], 0x7fb3d5],
  ['nana', 'Nanã', [[-10, 4.125], [-13.8, 11.6]], 0x8e739e],
  ['oxala', 'Oxalá', [[-2, 2], [-7, 3.9], [-15, 4.5]], 0xfaf7f0],
];

export const regioes = destinos.map(([id, nome, caminho, cor], i) => {
  const [x, z] = caminho.at(-1), [a, b] = caminho.at(-2);
  const centro = 80 * (i + 1);
  return {
    id, nome, cor, caminho, anterior: destinos[i-1]?.[0],
    saida: { x, z, angulo: Math.atan2(x - a, z - b) },
    entrada: { x: centro, z: 0 }, inimigo: id === 'ogum' ? null : [centro, -14],
  };
});

export function aberta(regiao, conexoes) {
  return !regiao.anterior || conexoes.includes(regiao.anterior) || conexoes.includes(regiao.id);
}

export function regiaoEm(p) {
  return regioes.find(r => Math.abs(p.x - r.entrada.x) < 30);
}

export function saidaProxima(p) {
  return regioes.find(r => distancia(p, r.saida) <= 2.6);
}

export const cancela = {
  x: regioes[0].entrada.x, z: -22, poder: 'corte',
  protege: p => regiaoEm(p) === regioes[0] && p.z < -21.4,
};
export const forjaAntiga = { x: 72, z: -237 };

// Piso da ponte de entrada das fases. Os sprites usam a mesma cota.
export function sobrePonte(x, z) {
  const fase = regiaoEm({ x });
  return !!fase && Math.abs(x - fase.entrada.x) <= 2 && z <= -4 && z >= -8;
}

export function distanciaEstrada(x, z) {
  let menor = Infinity;
  for (const { caminho } of regioes) {
    for (let i = 1; i < caminho.length; i++) {
      const [a, b] = caminho[i-1], [u, v] = caminho[i];
      const dx = u-a, dz = v-b;
      const t = Math.max(0, Math.min(1, ((x-a)*dx + (z-b)*dz) / (dx*dx + dz*dz)));
      menor = Math.min(menor, (x-a-dx*t)**2 + (z-b-dz*t)**2);
    }
  }
  return Math.sqrt(menor);
}
