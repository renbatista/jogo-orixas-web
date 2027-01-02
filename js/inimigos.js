// Distâncias em metros, velocidade em m/s e tempos em segundos.
export const tiposOgum = {
  ferreiro: { nome:'Ferreiro de Ferrugem', vida:800, velocidade:2.45, alcance:4.25, preparo:1.95 },
  menor: { nome: 'Constructo menor', vida: 70, velocidade: 3.8, alcance: 2, dano: 12, preparo: 0.64, recuperacao: 1.15, perseguicao: 14 },
  automato: { nome: 'Autômato de forja', vida: 205, velocidade: 1.95, alcance: 3.5, dano: 21, preparo: 1.4, recuperacao: 2.15, perseguicao: 16, firme: true },
  maior: { nome: 'Constructo Maior', vida: 370, velocidade: 3, alcance: 3.65, dano: 19, preparo: 1.25, recuperacao: 2.05, perseguicao: 16, firme: true },
};

// Parâmetros originais das outras regiões.
export const padrao = { vida: 90, velocidade: 2.45, alcance: 2.25, dano: 20, preparo: 0.62, recuperacao: 1.05 };

const perfisOgum = {
  sentinela: { vida: 105, firme: true, preparo: 1.05, alcance: 3.05, recuperacao: 1.85 },
  reforco: { vida: 42, velocidade: 3.6, alcance: 1.8, dano: 9, preparo: 0.65, recuperacao: 1.4 },
};

export function criarInimigo(id, x, z, tipo, area, perfil) {
  const base = tiposOgum[tipo] ?? padrao;
  const parametros = perfil ? { ...base, ...perfisOgum[perfil] } : base;
  return {
    id, tipo, area, parametros, x, z, origem: { x, z },
    vida: parametros.vida, vidaMax: parametros.vida,
    preparo: 0, golpeVisual: 0, espera: 0, impacto: 0,
    flashBranco: 0, tempoMorte: 0, andando: false, passo: 0, olharX: -1,
  };
}
