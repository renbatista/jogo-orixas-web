import { distancia, inicio, regioes } from './mapa.js';
import { deslocar } from './movimento.js';
import { duracaoCombo, impactos, tempoCombo } from './protagonista.js';

export const vidaMaxima = 100;

export function criarConstructos(conexoes) {
  return regioes.filter(r => !conexoes.includes(r.id)).map(r => ({
    id: r.id, x: r.inimigo[0], z: r.inimigo[1], origem: { x: r.inimigo[0], z: r.inimigo[1] },
    vida: 60, preparo: 0, espera: 0, impacto: 0, andando: false,
  }));
}

export function ferir(jogo, dano) {
  if (jogo.invulneravel > 0 || jogo.retorno > 0) return;
  jogo.vida = Math.max(0, jogo.vida - dano);
  jogo.invulneravel = 0.82;
  if (!jogo.vida) jogo.retorno = 1.65;
}

export function atacar(jogo) {
  if (jogo.espera > 0 || jogo.retorno > 0) return;
  const espada = jogo.poderes.includes('corte');
  jogo.golpe = espada ? duracaoCombo : 0.28;
  jogo.espera = espada ? duracaoCombo : 0.48;
  // Assistência de mira para toque e teclado. A direção se fixa no alvo mais próximo ao iniciar o golpe.
  const alvos = aoAlcance(jogo, espada);
  alvos.sort((a, b) => distancia(jogo, a) - distancia(jogo, b));
  if (!alvos.length) return;
  const alvo = alvos[0];
  const d = distancia(jogo, alvo);
  if (d) jogo.frente = { x: (alvo.x - jogo.x) / d, z: (alvo.z - jogo.z) / d };
  if (!espada) atingir(jogo, alvos, false);
}

function aoAlcance(jogo, espada) {
  const alcance = espada ? 3.25 : 2.4;
  return jogo.inimigos.filter(e => e.vida && distancia(jogo, e) <= alcance);
}

function atingir(jogo, alvos, espada) {
  for (const e of alvos) {
    if (espada && (e.x - jogo.x) * jogo.frente.x + (e.z - jogo.z) * jogo.frente.z < 0) continue;
    e.vida = Math.max(0, e.vida - (espada ? 36 : 20));
    e.preparo = 0;
    e.impacto = 0.25;
    const recuo = (espada ? 0.5 : 0.86) / (distancia(jogo, e) || 1);
    Object.assign(e, deslocar(e, (e.x - jogo.x) * recuo, (e.z - jogo.z) * recuo, jogo.poderes));
  }
}

export function combater(jogo, dt) {
  if (jogo.retorno > 0) {
    jogo.retorno = Math.max(0, jogo.retorno - dt);
    if (!jogo.retorno) {
      Object.assign(jogo, inicio, { vida: vidaMaxima, invulneravel: 1.5, golpe: 0, espera: 0 });
      jogo.inimigos = criarConstructos(jogo.conexoes);
    }
    return;
  }
  const anterior = jogo.golpe;
  for (const chave of ['golpe', 'espera', 'invulneravel']) jogo[chave] = Math.max(0, jogo[chave] - dt);
  if (anterior > 0 && jogo.poderes.includes('corte')) {
    // Verificar a travessia do instante do corte também em quadros lentos.
    for (const ms of impactos) {
      if (tempoCombo(anterior) < ms && tempoCombo(jogo.golpe) >= ms) {
        atingir(jogo, aoAlcance(jogo, true), true);
      }
    }
  }
  for (const e of jogo.inimigos) {
    if (!e.vida) continue;
    e.andando = false;
    e.impacto = Math.max(0, e.impacto - dt);
    e.espera = Math.max(0, e.espera - dt);
    if (e.impacto) continue;
    const d = distancia(jogo, e);
    if (e.preparo > 0) {
      e.preparo = Math.max(0, e.preparo - dt);
      if (!e.preparo) {
        if (d < 2.25) ferir(jogo, 20);
        e.espera = 1.05;
      }
    } else if (d < 1.78 && !e.espera) {
      e.preparo = 0.62;
    } else {
      const perseguir = d < 7.8 && distancia(jogo, e.origem) < 9 && distancia(jogo, inicio) > 5.4;
      const alvo = perseguir ? jogo : e.origem;
      const longe = distancia(e, alvo);
      if (longe < (perseguir ? 1.35 : 0.15)) continue;
      const passo = Math.min(1, dt * 2.45 / longe);
      const destino = deslocar(e, (alvo.x - e.x) * passo, (alvo.z - e.z) * passo, jogo.poderes);
      e.andando = distancia(destino, e) > 0;
      Object.assign(e, destino);
    }
  }
}
