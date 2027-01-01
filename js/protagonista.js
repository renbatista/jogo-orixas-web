// Células de 160 × 160 px. Os pés ficam em (80, 146) nas folhas do protagonista.
export const CELULA_PX = 160;
export const ANCORA_X = 80;
export const ANCORA_Y = 146;
export const ALTURA_CORPO_PX = 92;
export const DURACAO_RETORNO = 1.65;
export const DURACAO_DANO = 0.26;

const GUARDA = [0,1,2,3,2,1];
const QUADRO_GUARDA_MS = 190;
const CICLO_GUARDA_MS = GUARDA.length * QUADRO_GUARDA_MS;
const RESPIRACAO_Y = 0.008;
const ELEVACAO_REPOUSO = 0.01;

export const BASE_SPRITES = './assets/sprites/personagens/';

export const folhas = {
  desarmadoParado: ['protagonista-sem-arma-parado-4dir.png', 4, 1],
  desarmadoAndando: ['protagonista-sem-arma-andando-3dir.png', 6, 3],
  guarda: ['protagonista-espada-guarda-4dir.png', 4, 4],
  andando: ['protagonista-espada-andando-5dir.png', 8, 5],
  combo: ['protagonista-espada-combo-5dir.png', 18, 5],
  dano: ['protagonista-dano-4dir.png', 3, 4],
  quedaMorte: ['protagonista-queda-morte.png', 6, 1],
  arcos: ['arco-corte-ogum.png', 3, 4],
};

// Timing variável por ato (ms): 6 quadros por ato — preparo (0–1), corte (2–3), pose final (4) e retorno (5).
export const timingComboMs = [
  75, 80, 60, 70, 115, 120,
  70, 80, 60, 70, 120, 120,
  90, 95, 65, 80, 160, 140,
];
export const impactosLocais = [2, 8, 14];

export const ATOS = [
  null,
  {
    ato: 1,
    nome: 'Corte cruzado',
    quadrosBase: 0,
    temposMs: [75, 80, 60, 70, 115, 120],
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
    quadrosBase: 6,
    temposMs: [70, 80, 60, 70, 120, 120],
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
    quadrosBase: 12,
    temposMs: [90, 95, 65, 80, 160, 140],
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

// Acumulado em ms para leitura contínua dos 18 quadros do combo.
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
export function resolver5Dir(frente, saida = {}) {
  const d8 = direcao8(frente);
  saida.linha = d8 <= 4 ? d8 : 8 - d8;
  saida.espelho = d8 > 4;
  return saida;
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

export function fimPoseMs(cfg) {
  return Math.round(cfg.duracao * 1000);
}

export function respirar(corpo, t) {
  const onda = -Math.cos(t * 1000 * 2 * Math.PI / CICLO_GUARDA_MS);
  corpo.escalaY = 1 + RESPIRACAO_Y * onda;
  corpo.y = ELEVACAO_REPOUSO * (1 + onda) / 2;
}

function definir(saida, folha, quadro, linha = 0, espelho = false) {
  saida.folha = folha;
  saida.quadro = quadro;
  saida.linha = linha;
  saida.espelho = espelho;
  return saida;
}

function guarda(saida, frente, t) {
  const indice = Math.floor(t * 1000 / QUADRO_GUARDA_MS) % GUARDA.length;
  return definir(saida, 'guarda', GUARDA[indice], direcao4(frente));
}

// O renderizador reutiliza a saída. A pose não decide quando o ato termina.
export function pose(jogo, t, passo, saida = {}) {
  const armado = jogo.poderes.includes('corte');
  const frente = jogo.frente;
  if (jogo.retorno > 0) {
    const progresso = Math.max(0, Math.min(1, 1 - jogo.retorno / DURACAO_RETORNO));
    return definir(saida, 'quedaMorte', Math.min(5, Math.floor(progresso * 8.5)), 0, frente.x < 0);
  }

  if (armado && jogo.ato > 0) {
    const cfg = ATOS[jogo.ato];
    const tempo = jogo.tempoAto ?? 0;
    if (tempo * 1000 >= fimPoseMs(cfg)) return guarda(saida, frente, t);
    definir(saida, 'combo', cfg.quadrosBase + quadroLocalNoAto(cfg,tempo));
    return resolver5Dir(frente,saida);
  }

  if (armado && jogo.golpe > 0) {
    const ms = tempoCombo(jogo.golpe);
    let quadro = inicioQuadro.length - 1;
    while (quadro > 0 && inicioQuadro[quadro] > ms) quadro--;
    const cfg = ATOS[1 + Math.floor(quadro/6)];
    if (ms - inicioQuadro[cfg.quadrosBase] >= fimPoseMs(cfg)) return guarda(saida, frente, t);
    definir(saida,'combo',quadro);
    return resolver5Dir(frente,saida);
  }

  const danoAtivo = (jogo.danoVisual ?? 0) > 0 || (jogo.invulneravel > 0.56 && jogo.vida > 0 && jogo.vida < 100);
  if (armado && danoAtivo) {
    const restante = (jogo.danoVisual ?? 0) > 0 ? jogo.danoVisual : jogo.invulneravel - 0.56;
    const idade = Math.max(0, DURACAO_DANO - restante);
    return definir(saida, 'dano', Math.min(2, Math.floor((idade / DURACAO_DANO) * 3)), direcao4(frente));
  }

  if (passo > 0 || (!armado && jogo.golpe > 0)) {
    if (armado) {
      definir(saida, 'andando', Math.floor(passo) % 8);
      return resolver5Dir(frente, saida);
    }
    const quadro = jogo.golpe > 0 ? (jogo.golpe > 0.14 ? 2 : 3) : Math.floor(passo * 6 / 8) % 6;
    const d4 = direcao4(frente);
    return definir(saida, 'desarmadoAndando', quadro, d4 === 3 ? 1 : d4, d4 === 3);
  }
  return armado ? guarda(saida, frente, t) : definir(saida, 'desarmadoParado', direcao4(frente));
}
