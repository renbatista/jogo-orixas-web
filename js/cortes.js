import { distancia } from './mapa.js';

// Mesmo arco para inimigos e cenário, na posição do corpo no instante do impacto.
export function noArco(jogo, alvo, ato) {
  const d = distancia(jogo, alvo);
  if (d > ato.alcance) return false;
  const dx = alvo.x - jogo.x, dz = alvo.z - jogo.z;
  return d <= 1.15 || (dx*jogo.frente.x + dz*jogo.frente.z)/d >= 0.12;
}

// Um único objeto por impacto evita acionar duas correntes vizinhas sem querer.
export function alvoDoCorte(jogo, ato) {
  let alvo;
  for (const obj of jogo.cortaveis) {
    if (ato.ato < obj.atoMinimo || !noArco(jogo,obj,ato) || !obj.disponivel(jogo,obj)) continue;
    if (!alvo || distancia(jogo,obj) < distancia(jogo,alvo)) alvo = obj;
  }
  return alvo;
}

export function cortarCenario(jogo, ato) {
  const alvo = alvoDoCorte(jogo,ato);
  if (!alvo) return false;
  alvo.cortar(jogo,alvo);
  return true;
}
