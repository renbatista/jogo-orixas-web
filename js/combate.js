import { retornoOgum } from './ogum.js';
import { distancia, inicio, regiaoEm, regioes } from './mapa.js';
import { deslocar } from './movimento.js';
import { ATOS, DURACAO_RETORNO, quadroLocalNoAto } from './protagonista.js';

export const vidaMaxima = 100;
export const vidaConstructo = 90;

function normalizar(x, z) {
  const m = Math.hypot(x, z);
  return m > 1e-5 ? { x: x / m, z: z / m } : null;
}

export function criarConstructos(conexoes) {
  return regioes.filter(r => r.inimigo && !conexoes.includes(r.id)).map(r => ({
    id: r.id,
    x: r.inimigo[0],
    z: r.inimigo[1],
    origem: { x: r.inimigo[0], z: r.inimigo[1] },
    vida: vidaConstructo,
    vidaMax: vidaConstructo,
    preparo: 0,
    golpeVisual: 0,
    espera: 0,
    impacto: 0,
    flashBranco: 0,
    tempoMorte: 0,
    andando: false,
    passo: 0,
    olharX: -1, // folha base do constructo é perfil para a esquerda (-X)
  }));
}

export function poseConstructo(e) {
  const espelho = (e.olharX ?? -1) > 0;
  if (!e.vida) {
    const t = e.tempoMorte ?? 0;
    const quadro = t < 0.22 ? 5 : t < 0.48 ? 6 : 7;
    return { folha: 'ataqueMorte', quadro, espelho };
  }
  if (e.impacto > 0) {
    return { folha: 'ataqueMorte', quadro: e.impacto > 0.14 ? 3 : 4, espelho };
  }
  if ((e.golpeVisual ?? 0) > 0) {
    return { folha: 'ataqueMorte', quadro: 2, espelho };
  }
  if (e.preparo > 0) {
    return { folha: 'ataqueMorte', quadro: e.preparo > 0.22 ? 0 : 1, espelho };
  }
  if (e.andando) {
    return { folha: 'andando', quadro: Math.floor(e.passo ?? 0) % 6, espelho };
  }
  return { folha: 'andando', quadro: 0, espelho };
}

export function ferir(jogo, dano) {
  if (jogo.invulneravel > 0 || jogo.retorno > 0) return false;
  jogo.vida = Math.max(0, jogo.vida - dano);
  jogo.invulneravel = 0.82;
  jogo.danoVisual = 0.26;
  jogo.eventos?.push({ tipo: 'dano-jogador', x: jogo.x, z: jogo.z });
  if (!jogo.vida) {
    jogo.retorno = DURACAO_RETORNO;
    jogo.ato = 0;
    jogo.tempoAto = 0;
    jogo.golpe = 0;
    jogo.filaCombo = false;
  }
  return true;
}

function iniciarAto(jogo, numAto) {
  const cfg = ATOS[numAto];
  jogo.ato = numAto;
  jogo.tempoAto = 0;
  jogo.impactoAplicado = false;
  jogo.filaCombo = false;
  jogo.golpe = cfg.duracao;
  jogo.espera = 0;

  // Assistência suave de mira para o constructo vivo mais próximo dentro do alcance estendido.
  const candidatos = jogo.inimigos
    .filter(e => e.vida > 0 && distancia(jogo, e) <= cfg.alcance + 1.1)
    .sort((a, b) => distancia(jogo, a) - distancia(jogo, b));
  if (candidatos.length) {
    const alvo = candidatos[0];
    const dir = normalizar(alvo.x - jogo.x, alvo.z - jogo.z);
    if (dir) jogo.frente = dir;
  }
}

export function atacar(jogo) {
  if (jogo.retorno > 0) return false;
  const espada = jogo.poderes.includes('corte');

  if (espada) {
    if (!jogo.ato) {
      iniciarAto(jogo, 1);
      return true;
    }
    if (jogo.ato === 1 || jogo.ato === 2) {
      const cfg = ATOS[jogo.ato];
      if ((jogo.tempoAto ?? 0) >= cfg.inicioEncadeamento) {
        iniciarAto(jogo, jogo.ato + 1);
      } else {
        jogo.filaCombo = true;
      }
      return true;
    }
    return false;
  }

  if (jogo.espera > 0) return false;
  jogo.golpe = 0.28;
  jogo.espera = 0.48;
  const alvos = jogo.inimigos
    .filter(e => e.vida > 0 && distancia(jogo, e) <= 2.4)
    .sort((a, b) => distancia(jogo, a) - distancia(jogo, b));
  if (!alvos.length) return true;
  const alvo = alvos[0];
  const dir = normalizar(alvo.x - jogo.x, alvo.z - jogo.z);
  if (dir) jogo.frente = dir;
  for (const e of alvos) {
    e.vida = Math.max(0, e.vida - 20);
    e.preparo = 0;
    e.golpeVisual = 0;
    e.impacto = 0.25;
    e.flashBranco = 0.12;
    const recuo = 0.86 / (distancia(jogo, e) || 1);
    Object.assign(e, deslocar(e, (e.x - jogo.x) * recuo, (e.z - jogo.z) * recuo, jogo.poderes));
    jogo.eventos?.push({ tipo: 'acerto', x: e.x, z: e.z, ato: 0, dano: 20, morreu: e.vida === 0 });
  }
  return true;
}

function aplicarImpactoAto(jogo, cfg) {
  jogo.impactoAplicado = true;
  if (!jogo.ultimoArco) jogo.ultimoArco = { ato: 0, tempo: 99, dir: { ...jogo.frente } };
  if (!jogo.arcoAnteriorX) jogo.arcoAnteriorX = { ativo: false, tempo: 99, dir: { ...jogo.frente } };

  if (cfg.ato === 2 && jogo.ultimoArco.ato === 1 && jogo.ultimoArco.tempo < 0.7) {
    jogo.arcoAnteriorX = { ativo: true, tempo: 0, dir: { ...jogo.ultimoArco.dir } };
  } else {
    jogo.arcoAnteriorX.ativo = false;
  }
  jogo.ultimoArco = { ato: cfg.ato, tempo: 0, dir: { ...jogo.frente } };

  let acertou = false;
  for (const e of jogo.inimigos) {
    if (!e.vida) continue;
    const d = distancia(jogo, e);
    if (d > cfg.alcance) continue;
    const dx = e.x - jogo.x;
    const dz = e.z - jogo.z;
    const proj = d > 1e-5 ? (dx * jogo.frente.x + dz * jogo.frente.z) / d : 1;
    if (d > 1.15 && proj < 0.12) continue;

    acertou = true;
    e.vida = Math.max(0, e.vida - cfg.dano);
    e.preparo = 0;
    e.golpeVisual = 0;
    e.impacto = 0.28;
    e.flashBranco = 0.16;

    const dirEmp = normalizar(dx, dz) ?? jogo.frente;
    Object.assign(e, deslocar(e, dirEmp.x * cfg.empurrao, dirEmp.z * cfg.empurrao, jogo.poderes));

    const morreu = e.vida === 0;
    if (morreu) e.tempoMorte = 0;
    jogo.eventos?.push({ tipo: 'acerto', x: e.x, z: e.z, ato: cfg.ato, dano: cfg.dano, morreu });
  }
  if (acertou) {
    jogo.hitstop = cfg.ato === 3 ? 0.065 : 0.04;
  }
}

export function combater(jogo, dt, direcao = null) {
  if ((jogo.hitstop ?? 0) > 0) {
    jogo.hitstop = Math.max(0, jogo.hitstop - dt);
    return;
  }

  if (jogo.ultimoArco) jogo.ultimoArco.tempo += dt;
  if (jogo.arcoAnteriorX?.ativo) {
    jogo.arcoAnteriorX.tempo += dt;
    if (jogo.arcoAnteriorX.tempo > 0.22) jogo.arcoAnteriorX.ativo = false;
  }

  if (jogo.retorno > 0) {
    jogo.retorno = Math.max(0, jogo.retorno - dt);
    if (!jogo.retorno) {
      const destino = regiaoEm(jogo) === regioes[0] ? retornoOgum(jogo, regioes[0].entrada) : inicio;
      Object.assign(jogo, destino, {
        vida: vidaMaxima,
        invulneravel: 1.5,
        danoVisual: 0,
        golpe: 0,
        espera: 0,
        ato: 0,
        tempoAto: 0,
        impactoAplicado: false,
        filaCombo: false,
        hitstop: 0,
      });
      jogo.inimigos = [];
    }
    return;
  }

  jogo.invulneravel = Math.max(0, jogo.invulneravel - dt);
  jogo.danoVisual = Math.max(0, (jogo.danoVisual ?? 0) - dt);
  jogo.espera = Math.max(0, jogo.espera - dt);

  if (jogo.ato > 0 && jogo.poderes.includes('corte')) {
    const cfg = ATOS[jogo.ato];
    const tempoAntes = jogo.tempoAto ?? 0;
    jogo.tempoAto = tempoAntes + dt;
    jogo.golpe = Math.max(0, cfg.duracao - jogo.tempoAto);

    // Avanço do corpo durante os quadros rápidos de corte (quadros locais 1 e 2).
    const qLocal = quadroLocalNoAto(cfg, jogo.tempoAto);
    if (qLocal === 1 || qLocal === 2) {
      const durCorte = (cfg.temposMs[1] + cfg.temposMs[2]) / 1000;
      const vel = cfg.avanco / durCorte;
      Object.assign(jogo, deslocar(jogo, jogo.frente.x * vel * dt, jogo.frente.z * vel * dt, jogo.poderes));
    }

    if (!jogo.impactoAplicado && tempoAntes < cfg.instanteImpacto && jogo.tempoAto >= cfg.instanteImpacto) {
      aplicarImpactoAto(jogo, cfg);
    }

    const querAndar = direcao && Math.hypot(direcao.x, direcao.z) > 0.25;
    if (jogo.filaCombo && jogo.ato < 3 && jogo.tempoAto >= cfg.inicioEncadeamento) {
      iniciarAto(jogo, jogo.ato + 1);
    } else if (jogo.tempoAto >= cfg.duracao + cfg.janelaExtra || (jogo.tempoAto >= cfg.duracao && querAndar)) {
      jogo.ato = 0;
      jogo.tempoAto = 0;
      jogo.golpe = 0;
      jogo.filaCombo = false;
    }
  } else {
    jogo.golpe = Math.max(0, jogo.golpe - dt);
  }

  for (const e of jogo.inimigos) {
    if (!e.vida) {
      e.tempoMorte = (e.tempoMorte ?? 0) + dt;
      e.andando = false;
      e.preparo = 0;
      e.golpeVisual = 0;
      e.impacto = 0;
      e.flashBranco = Math.max(0, (e.flashBranco ?? 0) - dt);
      continue;
    }

    e.andando = false;
    e.impacto = Math.max(0, e.impacto - dt);
    e.flashBranco = Math.max(0, (e.flashBranco ?? 0) - dt);
    e.golpeVisual = Math.max(0, (e.golpeVisual ?? 0) - dt);
    e.espera = Math.max(0, e.espera - dt);
    if (e.impacto) continue;

    const d = distancia(jogo, e);
    if (e.preparo > 0) {
      const dxAlvo = jogo.x - e.x;
      if (Math.abs(dxAlvo) > 0.05) e.olharX = dxAlvo > 0 ? 1 : -1;
      e.preparo = Math.max(0, e.preparo - dt);
      if (!e.preparo) {
        e.golpeVisual = 0.28;
        if (d < 2.25) ferir(jogo, 20);
        e.espera = 1.05;
      }
    } else if (d < 1.85 && !e.espera) {
      const dxAlvo = jogo.x - e.x;
      if (Math.abs(dxAlvo) > 0.05) e.olharX = dxAlvo > 0 ? 1 : -1;
      e.preparo = 0.62;
    } else if (!e.golpeVisual) {
      const perseguir = d < 7.8 && distancia(jogo, e.origem) < 9 && distancia(jogo, inicio) > 5.4;
      const alvo = perseguir ? jogo : e.origem;
      const longe = distancia(e, alvo);
      if (longe < (perseguir ? 1.45 : 0.15)) continue;
      const passo = Math.min(1, dt * 2.45 / longe);
      const dx = (alvo.x - e.x) * passo;
      const dz = (alvo.z - e.z) * passo;
      const destino = deslocar(e, dx, dz, jogo.poderes);
      const andou = distancia(destino, e);
      e.andando = andou > 0;
      if (andou > 0) {
        e.passo = (e.passo ?? 0) + andou * 1.9;
        if (Math.abs(destino.x - e.x) > 0.002) {
          e.olharX = destino.x > e.x ? 1 : -1;
        }
      }
      Object.assign(e, destino);
    }
  }
}
