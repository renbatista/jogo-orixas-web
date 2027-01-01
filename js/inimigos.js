// Distâncias em metros, velocidade em m/s e tempos em segundos.
export const tiposOgum = {
  ferreiro: { nome:'Ferreiro de Ferrugem', vida:900, velocidade:2.6, alcance:4.5, preparo:1.8 },
  menor: { nome: 'Constructo menor', vida: 42, velocidade: 3.6, alcance: 1.8, dano: 10, preparo: 0.48, recuperacao: 0.95 },
  automato: { nome: 'Autômato de forja', vida: 150, velocidade: 1.55, alcance: 3, dano: 32, preparo: 1.5, recuperacao: 1.9 },
  maior: { nome: 'Constructo Maior', vida: 320, velocidade: 2.65, alcance: 2.7, dano: 25, preparo: 0.95, recuperacao: 1.35 },
};

// Parâmetros originais das outras regiões.
export const padrao = { vida: 90, velocidade: 2.45, alcance: 2.25, dano: 20, preparo: 0.62, recuperacao: 1.05 };

export function criarInimigo(id, x, z, tipo, area) {
  const parametros = tiposOgum[tipo] ?? padrao;
  return {
    id, tipo, area, parametros, x, z, origem: { x, z },
    vida: parametros.vida, vidaMax: parametros.vida,
    preparo: 0, golpeVisual: 0, espera: 0, impacto: 0,
    flashBranco: 0, tempoMorte: 0, andando: false, passo: 0, olharX: -1,
  };
}
