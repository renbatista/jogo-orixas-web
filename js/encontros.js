import { entrarNaArena } from './ferreiro.js';
import { arenasOgum, areasOgum, areaOgum, dentroDaArena } from './ogum.js';
import { criarInimigo } from './inimigos.js';

// Cada grupo usa deslocamentos relativos ao marco já reservado no mapa.
const grupos = {
  trilhos: [
    [['menor', 0, 0]],
    [['menor', 6, -18, 'sentinela']],
  ],
  patio: [
    [['menor', -3, 1], ['menor', 4, -3]],
    [['menor', -5, -4], ['menor', 5, 2, 'sentinela'], ['menor', 0, -6, 'sentinela']],
    [['menor', -5, 2], ['menor', 5, -3, 'sentinela'], ['automato', 0, -5]],
  ],
  ramal: [[['maior', 0, 0]]],
  alta: [[['menor', -2, 5, 'sentinela'], ['menor', 3, 1, 'sentinela'], ['automato', 0, -4]]],
};

export function criarGrupo(area, onda = 1) {
  const r = area.reservas;
  const [x,z] = r.encontro ?? r.miniChefe ?? r.carga;
  return grupos[area.id][onda-1].map(([tipo,dx,dz,perfil],i) =>
    criarInimigo(ogumId(area.id,onda,i), x+dx, z+dz, tipo, area.id, perfil));
}

function ogumId(area, onda, i) {
  return 'ogum-' + area + '-' + onda + '-' + i;
}

function nascer(jogo, area, onda) {
  jogo.ondas[area.id] = onda;
  jogo.inimigos.push(...criarGrupo(area, onda));
}

function tutorial(jogo, area) {
  const primeiro = jogo.inimigos.find(e => e.id === ogumId('trilhos', 1, 0));
  const avancou = jogo.z < primeiro.origem.z - 6;
  if (jogo.ondas.trilhos === 1 && (!primeiro.vida || avancou)) nascer(jogo, area, 2);
  const segundo = jogo.inimigos.find(e => e.id === ogumId('trilhos', 2, 0));
  if (!segundo) return;
  // Se o jogador passar correndo, o primeiro recua. Nunca há dois perseguidores.
  primeiro.emPausa = avancou;
  segundo.emPausa = !avancou && primeiro.vida > 0;
}

export function atualizarEncontros(jogo) {
  const area = areaOgum(jogo);
  const id = area.id;
  if (jogo.conexoes.includes('ogum')) {
    // Sem ondas no retorno. A corrente do atalho ainda pode ser examinada e cortada.
    if (id === 'patio') jogo.ondas.patio = 3;
    return;
  }
  if (id === 'arena') return entrarNaArena(jogo);
  if (!grupos[id] || !dentroDaArena(id, jogo.z)) return;
  if (id === 'ramal' && jogo.miniChefeOgumDerrotado) return;

  if (!jogo.ondas[id]) nascer(jogo, area, 1);
  if (id === 'trilhos') tutorial(jogo, area);
  if (!arenasOgum[id]) return;
  if (jogo.inimigos.some(e => e.area === id && !e.corrente && e.vida > 0)) {
    jogo.arena = id;
    return;
  }
  const onda = jogo.ondas[id];
  if (onda < grupos[id].length) {
    nascer(jogo,area,onda+1);
  } else if (jogo.arena === id) {
    jogo.arena = null;
    if (id === 'ramal') jogo.miniChefeOgumDerrotado = true;
    jogo.mensagem = id === 'ramal' ? 'Constructo Maior derrotado · Caminho livre' : 'Pátio livre · Portões abertos';
    jogo.tempoMensagem = 2.5;
  }
}

// Somente a morte mantém os encontros anteriores da visita atual. Guardar a
// onda mesmo quando todos morreram impede que um pátio limpo recomece.
export function anterioresAoCheckpoint(jogo) {
  const ponto = areaOgum(jogo);
  const anteriores = areasOgum.slice(0,areasOgum.indexOf(ponto)).map(a => a.id);
  const inimigos = jogo.inimigos.filter(e => anteriores.includes(e.area));
  return {
    correnteSolta: inimigos.find(e => e.corrente && e.vida)?.corrente ?? null,
    ondas: Object.fromEntries(Object.entries(jogo.ondas).filter(([id]) => anteriores.includes(id))),
    inimigos,
  };
}
