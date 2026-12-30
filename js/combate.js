import { distancia, inicio, regioes } from './mapa.js';
import { deslocar } from './movimento.js';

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
  const alcance = espada ? 3.25 : 2.4;
  jogo.golpe = 0.28;
  jogo.espera = espada ? 0.39 : 0.48;
  // Assistência de mira para toque e teclado. O golpe acompanha o alvo próximo.
  const alvos = jogo.inimigos.filter(e => e.vida && distancia(jogo, e) <= alcance);
  alvos.sort((a, b) => distancia(jogo, a) - distancia(jogo, b));
  if (!alvos.length) return;
  const alvo = alvos[0];
  const d = distancia(jogo, alvo) || 1;
  jogo.frente = { x: (alvo.x - jogo.x) / d, z: (alvo.z - jogo.z) / d };
  for (const e of alvos) {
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
  for (const chave of ['golpe', 'espera', 'invulneravel']) jogo[chave] = Math.max(0, jogo[chave] - dt);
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
