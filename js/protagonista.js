// Células de 40 × 69 px. Os pés ficam em (20, 64) nas quatro folhas.
export const folhas = {
  desarmado: ['protagonista-andando-8dir.png', 8, 8],
  caminhada: ['protagonista-espada-andando-8dir.png', 8, 8],
  guarda: ['protagonista-espada-parado-8dir.png', 4, 8],
  combo: ['protagonista-espada-combo-4dir.png', 12, 4],
};

// Início de cada quadro em ms, seguindo a prévia aprovada.
const inicioQuadro = [0, 140, 200, 270, 370, 500, 560, 630, 740, 860, 1050, 1190];
export const duracaoCombo = 1.43;
export const impactos = [inicioQuadro[1], inicioQuadro[5], inicioQuadro[10]];
export const tempoCombo = restante => Math.round((duracaoCombo - restante) * 1000);

// A câmera vê +Z ao sul. As linhas começam no sul e avançam para leste.
function linha({ x, z }, total) {
  return (Math.round(Math.atan2(x, z) * total / (2 * Math.PI)) + total) % total;
}

export function pose(jogo, t, passo) {
  const armado = jogo.poderes.includes('corte');
  const atacando = jogo.golpe > 0 && !jogo.retorno;
  const andando = passo > 0 && !jogo.retorno;
  let folha, quadro;
  if (armado && atacando) {
    folha = 'combo';
    const ms = tempoCombo(jogo.golpe);
    quadro = inicioQuadro.findLastIndex(inicio => inicio <= ms);
  } else if (andando && !atacando) {
    folha = armado ? 'caminhada' : 'desarmado';
    quadro = Math.floor(passo) % 8;
  } else if (armado) {
    folha = 'guarda';
    const ms = (t * 1000) % 1230;
    quadro = ms < 570 ? 0 : ms < 650 ? 1 : ms < 1150 ? 2 : 3;
  } else {
    // Sem folha de repouso desarmado, usar o apoio do passo e avançar no empurrão.
    folha = 'desarmado';
    quadro = atacando ? (jogo.golpe > 0.18 ? 4 : 5) : 3;
  }
  return { folha, quadro, linha: linha(jogo.frente, folhas[folha][2]) };
}
