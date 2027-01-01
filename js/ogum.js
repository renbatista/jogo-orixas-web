// Coordenadas mundiais. Cada seção [x, z, meia largura] define o eixo e as
// duas margens na mesma cota de Z. Os extremos coincidem entre áreas.
function area(id, nome, secoes, reservas = {}) {
  return { id, nome, secoes, inicio: secoes[0][1], fim: secoes.at(-1)[1], reservas };
}

export const areasOgum = [
  area('cancela', 'Cancela de ferrugem', [
    [80, 1, 3.1], [80, -4, 2], [80, -8, 2], [80, -11, 5.5],
    [80, -19, 5.5], [80, -22, 2.45], [80, -28, 4.5],
  ]),
  area('trilhos', 'Estrada dos trilhos', [
    [80, -28, 4.5], [80, -45, 4.5], [87, -58, 6.5], [87, -69, 6.5],
    [70, -88, 4], [70, -94, 4],
  ], { encontro: [80, -39] }),
  area('roca', 'Roça sem ferramentas', [
    [70, -94, 4], [70, -100, 10], [70, -115, 10], [78, -121, 6],
    [94, -133, 5], [94, -140, 5],
  ], { npc: [64, -104] }),
  area('patio', 'Pátio das ferramentas possuídas', [
    [94, -140, 5], [94, -148, 4], [76, -161, 4], [76, -165, 2],
    [70, -167, 10], [70, -185, 10], [70, -187, 2], [70, -194, 4],
  ], { encontro: [70, -176], corrente: [74, -187] }),
  area('forja', 'Forja apagada', [
    [70, -194, 4], [70, -205, 5], [80, -223, 5], [80, -230, 13],
    [80, -248, 13], [90, -260, 3.5],
  ], { fole: [77, -241] }),
  area('ramal', 'Ramal das correntes', [
    [90, -260, 3.5], [90, -279, 3], [84, -291, 3], [84, -308, 3],
    [84, -313, 9], [84, -327, 9], [84, -332, 3],
  ], { miniChefe: [84, -320] }),
  area('alta', 'Estrada alta', [
    [84, -332, 3], [84, -343, 7], [73, -363, 8], [73, -379, 8],
    [80, -397, 7], [80, -412, 7], [80, -420, 3],
  ], { carga: [73, -373] }),
];

export const mirante = { x: 84, z: -394 };
export const portaoChefe = { x: 80, z: -420 };
export const arenaOgum = {
  id: 'arena', nome: 'Arena do Ferreiro de Ferrugem', x: 80, z: -433, raio: 13.5,
  reservas: { chefe: [80, -433], foles: [[70, -433], [90, -433]] },
};
export const atalhoOgum = { flag: 'atalho-ogum', x: 69, inicio: -110, fim: -172, largura: 4, portao: -164 };
export const checkpoints = [
  { id: 'roca', x: 70, z: -108 },
  { id: 'forja', x: 80, z: -238 },
  { id: 'portao', x: 80, z: -416 },
];
export const rotaOgum = areasOgum.flatMap(a => a.secoes.slice(1).map(([x, z]) => ({ x, z })));

function noAtalho({ x, z }) {
  const a = atalhoOgum;
  return z < -118 && z > -166 && Math.abs(x-a.x) <= a.largura/2;
}

export function areaOgum({ x, z }) {
  if (noAtalho({ x, z })) return areasOgum[z > atalhoOgum.portao ? 2 : 3];
  if (z < portaoChefe.z) return arenaOgum;
  return areasOgum.find(a => z <= a.inicio && z > a.fim) ?? areasOgum.at(-1);
}

export function perfil(z) {
  const { secoes } = areaOgum({ z });
  const i = secoes.findIndex((p, i) => i > 0 && z >= p[1]);
  const [x, a, largura] = secoes[i-1], [u, b, l] = secoes[i];
  const t = (z-a)/(b-a);
  return { x: x + (u-x)*t, meia: largura + (l-largura)*t };
}

// Distância com sinal até a margem. Valores negativos ficam dentro do caminho.
export function margemOgum(x, z) {
  if (z > 1) return Math.hypot(x-80, z-1);
  if (z < portaoChefe.z) return Math.hypot(x-arenaOgum.x, z-arenaOgum.z) - arenaOgum.raio;
  const eixo = perfil(z);
  const d = Math.abs(x-eixo.x) - eixo.meia;
  const a = atalhoOgum;
  if (z > a.inicio || z < a.fim) return d;
  return Math.min(d, Math.abs(x-a.x) - a.largura/2);
}

export function alturaOgum(z) {
  return Math.max(0, Math.min(10, (-z-334)/7));
}

// As mesmas bases orientam a construção e a colisão.
function base(tipo, x, z, largura, fundo) {
  return { tipo, x, z, largura, fundo };
}
export const estruturasOgum = [
  ...checkpoints.flatMap(p => [-1,1].map(s => base('lanterna',p.x+s*2.5,p.z,0.65,0.65))),
  ...[-313,-327].flatMap(z => [-1,1].map(s => base('muro',84+s*6.5,z,5,0.36))),
  ...[[60,67], [71,74], [78,80]].map(([a,b]) => base('muro',(a+b)/2,-165,b-a,0.25)),
  ...[64,76].map(x => base('muro',x,-187,8,0.25)),
  ...[60,80].map(x => base('muro',x,-176,0.28,18.5)),
  ...[75,93].map(x => base('muro',x,-320,0.28,14.3)),
  ...[67,71].map(x => base('muro',x,-164,0.68,0.68)),
  ...[67.45,72.55].map(x => base('muro',x,-187,0.68,0.68)),
  ...[79.55,88.45].flatMap(x => [-313,-327].map(z => base('muro',x,z,0.68,0.68))),
  ...[76.65,83.35].map(x => base('muro',x,-22,0.88,0.9)),
  ...[77.8,82.2].map(x => base('muro',x,-6,0.16,4.35)),
  ...[76.45,83.55].map(x => base('muro',x,-420,0.68,0.68)),
  base('foleOficina',77.35,-241,2,1.8),
  base('fornalha',80,-433,3.6,3.2),
  base('mirante', mirante.x, mirante.z, 0.42, 0.42),
  base('vagao', 91, -64, 3.4, 7),
  base('canteiros', 76, -107, 5, 11),
  base('cerca', 62, -108, 0.35, 13),
  base('cerca', 78.8, -107, 0.35, 14),
  base('contrapeso', 75, -185, 2.4, 2.6),
  base('forja', 72, -242, 8.6, 8.2),
  base('carvao', 88, -241, 5, 5),
  ...[270, 278, 295, 304, 330, 373].flatMap(d => {
    const { x } = perfil(-d);
    const deslocamento = d === 373 ? 5.5 : 2.35;
    return [-1, 1].map(s => base('pilar', x+s*deslocamento, -d, 0.66, 0.7));
  }),
  ...arenaOgum.reservas.foles.map(([x,z]) => base('fole', x,z,3.4,4)),
];

export function checkpointValido(id, poderes) {
  return poderes.includes('corte') && checkpoints.find(p => p.id === id);
}

export function retornoOgum(jogo, entrada) {
  const ponto = checkpointValido(jogo.checkpointOgum, jogo.poderes);
  return ponto ? { x: ponto.x, z: ponto.z } : entrada;
}

export function pertoDoPortao(p) {
  return Math.abs(p.x-portaoChefe.x) <= 4 && Math.abs(p.z-portaoChefe.z) <= 2;
}

export function objetivoOgum(jogo, entrada) {
  const volta = jogo.conexoes.includes('ogum') || !jogo.poderes.includes('corte');
  const area = areaOgum(jogo);
  const proxima = area === arenaOgum ? null : areasOgum[areasOgum.indexOf(area)+1];
  if (!volta && acessoArena(jogo) && jogo.z <= -415) return [{ x:80,z:-424 }, 'Entre na arena do Ferreiro'];
  const texto = volta ? 'Volte à encruzilhada' : proxima?.nome ?? 'Portão do Ferreiro';
  // A seta segue as curvas do laço em vez de apontar através da mata.
  const a = atalhoOgum;
  if (noAtalho(jogo)) {
    const recuar = jogo.desbloqueios.includes(a.flag) ? volta : jogo.z > a.portao;
    return [{ x: a.x, z: recuar ? a.inicio : a.fim }, texto];
  }
  const alvo = volta ? rotaOgum.findLast(p => p.z > jogo.z+1) ?? entrada
    : rotaOgum.find(p => p.z < jogo.z-1) ?? portaoChefe;
  return [alvo, texto];
}

// Limites internos dos portões. A entrada e a saída têm o mesmo bloqueio.
export const arenasOgum = {
  patio: { sul: -165, norte: -187, portoes: [[76,-165,2], [70,-187,2]] },
  ramal: { sul: -313, norte: -327, portoes: [[84,-313,4], [84,-327,4]] },
};

export function dentroDaArena(id, z) {
  if (id === 'arena') return z <= portaoChefe.z-0.8;
  const arena = arenasOgum[id];
  return !arena || (z <= arena.sul-0.8 && z >= arena.norte+0.8);
}

// O elo cortável fica junto ao eixo da corrente. Os IDs são estáveis no save v3.
export const armadilhasOgum = [
  { id: 'ramal-sul', x: 90, z: -270 },
  { id: 'ramal-meio', x: 84, z: -295 },
  { id: 'ramal-norte', x: 84, z: -330 },
];

export function progressoOgum(dados) {
  const etapa = dados?.etapaForja;
  const ids = dados?.armadilhasCortadas;
  return {
    etapaForja: Number.isInteger(etapa) && etapa >= 0 && etapa <= 3 ? etapa : 0,
    armadilhasCortadas: armadilhasOgum.map(a => a.id).filter(id => Array.isArray(ids) && ids.includes(id)),
  };
}

const [cargaX,cargaZ] = areasOgum.find(a => a.id === 'alta').reservas.carga;
export const carga = base('carga', cargaX, cargaZ, 5.2, 3);
export function sobCarga(p) {
  return Math.abs(p.x-carga.x) < carga.largura/2+0.32 &&
    Math.abs(p.z-carga.z) < carga.fundo/2+0.32;
}

export function acessoArena(jogo) {
  return jogo.miniChefeOgumDerrotado === true || jogo.conexoes?.includes('ogum') === true;
}

export function portaoSelado(jogo) {
  return pertoDoPortao(jogo) && !acessoArena(jogo);
}

export function pisoArena(x,z) {
  if (z > -422) return Math.abs(x-arenaOgum.x) < 2.88;
  return Math.hypot(x-arenaOgum.x,z-arenaOgum.z) <= arenaOgum.raio-1.04;
}
