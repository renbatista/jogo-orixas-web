import { criarInimigo } from './inimigos.js';
import { distancia } from './mapa.js';
import { areaOgum, areasOgum, atalhoOgum, estruturasOgum } from './ogum.js';

export function avisar(jogo, texto) {
  jogo.mensagem = texto;
  jogo.tempoMensagem = 3;
}

export function patioLivre(jogo) {
  return jogo.ondas.patio === 3 && !jogo.arena && !jogo.desbloqueios.includes(atalhoOgum.flag);
}

function cortarNoPatio(jogo, corrente) {
  if (corrente.tensa) {
    jogo.desbloqueios.push(atalhoOgum.flag);
    avisar(jogo, 'Atalho aberto · Volte à roça pelo portão lateral');
    return;
  }
  if (jogo.conexoes.includes('ogum')) {
    avisar(jogo,'Corrente frouxa · Observe o contrapeso');
    return;
  }
  const preso = criarInimigo('preso-patio', corrente.x, corrente.z - 1, 'menor', 'patio');
  preso.corrente = corrente.id;
  jogo.inimigos = jogo.inimigos.filter(e => !e.corrente);
  jogo.inimigos.push(preso);
  jogo.correnteSolta = corrente.id;
  avisar(jogo, 'Um constructo se soltou!');
}

export const correntesPatio = [65.4, 70, 74.6].map((x,i) => ({
  id: 'patio-' + i, x, z: -179, tensa: i === 1, atoMinimo: 1,
  disponivel: jogo => patioLivre(jogo) && !jogo.correnteSolta,
  cortar: cortarNoPatio,
}));

export const pilha = estruturasOgum.find(o => o.tipo === 'carvao');
export const boca = { x: 72, z: -237.1 };
const [x,z] = areasOgum.find(a => a.id === 'forja').reservas.fole;
export const fole = {
  id: 'fole', x, z, atoMinimo: 1,
  disponivel: jogo => jogo.puzzlesOgum.etapaForja === 1,
  cortar: jogo => avancarForja(jogo, 2, 'Fole livre · Mantenha o fôlego na faixa verde'),
};
export const cortaveisOgum = [...correntesPatio, fole];
export const faixa = { min: 35, max: 85, segundos: 3 };

function avancarForja(jogo, etapaForja, mensagem) {
  jogo.puzzlesOgum = { ...jogo.puzzlesOgum, etapaForja };
  avisar(jogo, mensagem);
}

export function objetivoPuzzle(jogo) {
  if (!jogo.poderes.includes('corte') || jogo.conexoes.includes('ogum')) return;
  const area = areaOgum(jogo).id;
  if (area === 'patio' && patioLivre(jogo) && jogo.z <= -166 && jogo.z > -184) {
    const preso = jogo.inimigos.find(e => e.corrente && e.vida);
    return preso ? [preso, 'Derrote o constructo solto'] : [null, 'Atalho · Observe o contrapeso'];
  }
  if (area !== 'forja') return;
  switch (jogo.puzzlesOgum.etapaForja) {
    case 0: return jogo.carregandoCarvao ? [boca, 'Leve o carvão à boca da forja']
      : [jogo.carvaoCaido ?? pilha, 'Busque carvão'];
    case 1: return [fole, 'Corte a corrente do fole'];
    case 2: return [fole, 'Bombeie o fole na faixa verde'];
  }
}

export function acaoForja(jogo) {
  if (jogo.carregandoCarvao || !jogo.poderes.includes('corte')) return;
  const etapa = jogo.puzzlesOgum.etapaForja;
  if (!etapa && (jogo.carvaoCaido ? distancia(jogo,jogo.carvaoCaido) <= 1.8 :
    distancia(jogo,pilha) <= 4.5)) return 'Pegar carvão';
  if (etapa === 2 && distancia(jogo,fole) <= 2.8) return 'Bombear';
}

export function usarForja(jogo) {
  switch (acaoForja(jogo)) {
    case 'Pegar carvão':
      jogo.carregandoCarvao = true;
      jogo.carvaoCaido = null;
      return true;
    case 'Bombear':
      jogo.folego = Math.min(100, jogo.folego + 22);
      return true;
  }
  return false;
}

export function soltarCarvao(jogo) {
  if (!jogo.carregandoCarvao) return;
  jogo.carregandoCarvao = false;
  jogo.carvaoCaido = { x: jogo.x, z: jogo.z };
  avisar(jogo, 'O carvão caiu · Pegue de novo');
}

export function atualizarOficina(jogo, dt) {
  // Aguarda o fim do combo que matou o constructo para não cortar de novo.
  if (jogo.correnteSolta && !jogo.ato && !jogo.inimigos.some(e => e.corrente && e.vida)) {
    jogo.correnteSolta = null;
    avisar(jogo, 'Corrente refeita · Observe a tensão dos elos');
  }
  if (jogo.carregandoCarvao) {
    if (areaOgum(jogo).id !== 'forja') {
      jogo.carregandoCarvao = false;
      avisar(jogo, 'Carvão devolvido à pilha');
    } else if (distancia(jogo,boca) <= 1.95) {
      jogo.carregandoCarvao = false;
      avancarForja(jogo, 1, 'Carvão entregue · Solte a corrente do fole');
    }
  }
  if (jogo.puzzlesOgum.etapaForja !== 2) return;
  jogo.folego = Math.max(0, jogo.folego - 10*dt);
  const naFaixa = jogo.folego >= faixa.min && jogo.folego <= faixa.max;
  jogo.tempoFole = naFaixa && distancia(jogo,fole) <= 2.8 ? jogo.tempoFole + dt : 0;
  if (jogo.tempoFole >= faixa.segundos) {
    avancarForja(jogo, 3, 'Forja reacendida · Cura contínua no checkpoint');
  }
}
