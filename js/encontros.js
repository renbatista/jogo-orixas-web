import { areasOgum, areaOgum, dentroDaArena } from './ogum.js';
import { criarInimigo } from './inimigos.js';

// Cada grupo usa deslocamentos relativos ao marco já reservado no mapa.
const grupos = {
  trilhos: [
    [['menor', 0, 0]],
    [['menor', 6, -18]],
  ],
  patio: [
    [['menor', -3, 1], ['menor', 4, -3]],
    [['menor', -5, -4], ['menor', 5, 2], ['menor', 0, -6]],
    [['menor', -5, 2], ['menor', 5, -3], ['automato', 0, -5]],
  ],
  ramal: [[['maior', 0, 0]]],
  alta: [[['menor', -2, 5], ['menor', 3, 1], ['automato', 0, -4]]],
};

export function criarGrupo(area, onda = 1) {
  const r = area.reservas;
  const [x,z] = r.encontro ?? r.miniChefe ?? r.carga;
  return grupos[area.id][onda-1].map(([tipo,dx,dz],i) =>
    criarInimigo(ogumId(area.id,onda,i), x+dx, z+dz, tipo, area.id));
}

function ogumId(area, onda, i) {
  return 'ogum-' + area + '-' + onda + '-' + i;
}

export function iniciarEncontro(jogo) {
  const area = areaOgum(jogo);
  const id = area.id;
  if (!grupos[id] || jogo.ondas[id] || !dentroDaArena(id, jogo.z)) return;
  if (id === 'ramal' && jogo.miniChefeOgumDerrotado) return;
  jogo.ondas[id] = 1;
  jogo.inimigos.push(...criarGrupo(area));
}
