// Células de 160 × 160 px. Os pés ficam em (80, 146) nas folhas do protagonista.
export const CELULA_PX = 160;
export const ANCORA_X = 80;
export const ANCORA_Y = 146;
export const ALTURA_CORPO_PX = 92;
export const DURACAO_RETORNO = 1.65;

export const BASE_SPRITES = './assets/sprites/personagens/';

export const folhas = {
  desarmadoParado: ['protagonista-sem-arma-parado-4dir.png', 4, 1],
  desarmadoAndando: ['protagonista-sem-arma-andando-3dir.png', 6, 3],
  guarda: ['protagonista-espada-guarda-4dir.png', 4, 4],
  andando: ['protagonista-espada-andando-5dir.png', 6, 5],
  combo: ['protagonista-espada-combo-5dir.png', 12, 5],
  dano: ['protagonista-dano-4dir.png', 4, 1],
  quedaMorte: ['protagonista-queda-morte.png', 6, 1],
  arcos: ['arco-corte-ogum.png', 3, 4],
};

// Timing variável por ato (ms): prepara devagar, corta rápido em 1–2 quadros, segura pose final.
export const timingComboMs = [155, 65, 90, 210, 150, 65, 90, 215, 185, 70, 105, 270];
export const impactosLocais = [1, 5, 9];

export const ATOS = [
  null,
  {
    ato: 1,
    nome: 'Corte cruzado',
    quadrosBase: 0,
    temposMs: [155, 65, 90, 210],
    duracao: 0.52,
    instanteImpacto: 0.155,
    inicioEncadeamento: 0.25,
    janelaExtra: 0.24,
    alcance: 3.35,
    dano: 24,
    empurrao: 0.85,
    avanco: 0.65,
  },
  {
    ato: 2,
    nome: 'Corte em X',
    quadrosBase: 4,
    temposMs: [150, 65, 90, 215],
    duracao: 0.52,
    instanteImpacto: 0.15,
    inicioEncadeamento: 0.24,
    janelaExtra: 0.24,
    alcance: 3.6,
    dano: 28,
    empurrao: 1.05,
    avanco: 0.8,
  },
  {
    ato: 3,
    nome: 'Corte central',
    quadrosBase: 8,
    temposMs: [185, 70, 105, 270],
    duracao: 0.63,
    instanteImpacto: 0.185,
    inicioEncadeamento: 0.63,
    janelaExtra: 0,
    alcance: 4.05,
    dano: 40,
    empurrao: 1.55,
    avanco: 1.05,
  },
];

// Acumulado em ms para leitura contínua dos 12 quadros do combo.
const inicioQuadro = timingComboMs.reduce((acc, ms, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + timingComboMs[i - 1]);
  return acc;
}, []);
export const duracaoCombo = timingComboMs.reduce((s, ms) => s + ms, 0) / 1000;
export const impactos = impactosLocais.map(i => inicioQuadro[i]);
export const tempoCombo = restante => Math.round((duracaoCombo - restante) * 1000);

// A câmera vê +Z ao sul e +X ao leste.
// 8 direções: 0:south, 1:southeast, 2:east, 3:northeast, 4:north, 5:northwest, 6:west, 7:southwest.
export function direcao8({ x, z }) {
  if (!x && !z) return 0;
  return (Math.round(Math.atan2(x, z) * 4 / Math.PI) + 8) % 8;
}

// 4 direções principais: 0:south, 1:east, 2:north, 3:west.
export function direcao4({ x, z }) {
  if (Math.abs(x) >= Math.abs(z) && x !== 0) return x > 0 ? 1 : 3;
  return z >= 0 ? 0 : 2;
}

// 5 linhas desenhadas (south, southeast, east, northeast, north) + espelho horizontal (northwest, west, southwest).
export function resolver5Dir(frente) {
  const d8 = direcao8(frente);
  return d8 <= 4
    ? { linha: d8, espelho: false }
    : { linha: 8 - d8, espelho: true };
}

export function quadroLocalNoAto(cfg, tempoAto) {
  let acumulado = 0;
  const ms = Math.max(0, tempoAto) * 1000;
  for (let i = 0; i < cfg.temposMs.length; i++) {
    acumulado += cfg.temposMs[i];
    if (ms < acumulado) return i;
  }
  return cfg.temposMs.length - 1;
}

export function pose(jogo, t, passo) {
  const armado = jogo.poderes.includes('corte');

  if (jogo.retorno > 0) {
    const progresso = Math.max(0, Math.min(1, 1 - jogo.retorno / DURACAO_RETORNO));
    const quadro = Math.min(5, Math.floor(progresso * 8.5));
    return { folha: 'quedaMorte', quadro, linha: 0, espelho: jogo.frente.x < 0 };
  }

  const atacandoAto = armado && jogo.ato > 0;
  const atacandoLegado = armado && !jogo.ato && jogo.golpe > 0;
  const atacandoDesarmado = !armado && jogo.golpe > 0;

  if (atacandoAto) {
    const cfg = ATOS[jogo.ato];
    const qLocal = quadroLocalNoAto(cfg, Math.min(jogo.tempoAto ?? 0, cfg.duracao - 0.001));
    const { linha, espelho } = resolver5Dir(jogo.frente);
    return { folha: 'combo', quadro: cfg.quadrosBase + qLocal, linha, espelho };
  }

  if (atacandoLegado) {
    const ms = tempoCombo(jogo.golpe);
    const quadro = Math.max(0, inicioQuadro.findLastIndex(inicio => inicio <= ms));
    const { linha, espelho } = resolver5Dir(jogo.frente);
    return { folha: 'combo', quadro, linha, espelho };
  }

  const danoAtivo = (jogo.danoVisual ?? 0) > 0 || (jogo.invulneravel > 0.56 && jogo.vida > 0 && jogo.vida < 100);
  if (armado && danoAtivo) {
    return { folha: 'dano', quadro: direcao4(jogo.frente), linha: 0, espelho: false };
  }

  if (atacandoDesarmado) {
    const d4 = direcao4(jogo.frente);
    const espelho = d4 === 3;
    const linha = espelho ? 1 : d4;
    return { folha: 'desarmadoAndando', quadro: jogo.golpe > 0.14 ? 2 : 3, linha, espelho };
  }

  const andando = passo > 0;
  if (andando) {
    const quadro = Math.floor(passo) % 6;
    if (armado) {
      const { linha, espelho } = resolver5Dir(jogo.frente);
      return { folha: 'andando', quadro, linha, espelho };
    }
    const d4 = direcao4(jogo.frente);
    const espelho = d4 === 3;
    const linha = espelho ? 1 : d4;
    return { folha: 'desarmadoAndando', quadro, linha, espelho };
  }

  if (armado) {
    const ms = (t * 1000) % 1230;
    const quadro = ms < 570 ? 0 : ms < 650 ? 1 : ms < 1150 ? 2 : 3;
    return { folha: 'guarda', quadro, linha: direcao4(jogo.frente), espelho: false };
  }

  return { folha: 'desarmadoParado', quadro: direcao4(jogo.frente), linha: 0, espelho: false };
}
