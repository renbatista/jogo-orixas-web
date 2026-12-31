// Lógica pura do combate v2 da espada de Ogum (combo encadeável em 3 atos em X).

export const RAIO_ARENA = 10.6;
export const VIDA_PROTAGONISTA = 100;
export const VIDA_CONSTRUCTO = 90;
export const TEMPO_RESPAWN = 2.6;

// Timing variável por ato (ms): prepara devagar, corta rápido em 1-2 quadros, segura pose final.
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

const SPAWNS_TREINO = [
  { id: 'treino-1', x: 4.1, z: -1.4 },
  { id: 'treino-2', x: -4.2, z: -2.0 },
  { id: 'treino-3', x: 0.2, z: -5.2 },
];

export function distancia2D(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function limitarArena(x, z, margem = 0) {
  const max = Math.max(0.5, RAIO_ARENA - margem);
  const r = Math.hypot(x, z);
  if (r <= max) return { x, z };
  return { x: (x / r) * max, z: (z / r) * max };
}

export function criarArenaEstado() {
  return {
    x: 0,
    z: 2.2,
    frente: { x: 1, z: 0 },
    vida: VIDA_PROTAGONISTA,
    invulneravel: 0,
    retorno: 0,
    ato: 0,
    tempoAto: 0,
    impactoAplicado: false,
    filaCombo: false,
    hitstop: 0,
    passo: 0,
    abates: 0,
    ultimoArco: { ato: 0, tempo: 99, dir: { x: 1, z: 0 } },
    arcoAnteriorX: { ativo: false, tempo: 99, dir: { x: 1, z: 0 } },
    inimigos: SPAWNS_TREINO.map(s => criarInimigo(s)),
  };
}

function criarInimigo({ id, x, z }) {
  return {
    id,
    x,
    z,
    origem: { x, z },
    vida: VIDA_CONSTRUCTO,
    vidaMax: VIDA_CONSTRUCTO,
    vivo: true,
    respawn: 0,
    preparo: 0,
    espera: 0.9,
    impacto: 0,
    flashBranco: 0,
    andando: false,
  };
}

function normalizar(x, z) {
  const m = Math.hypot(x, z);
  return m > 1e-5 ? { x: x / m, z: z / m } : null;
}

function iniciarAto(estado, numAto) {
  estado.ato = numAto;
  estado.tempoAto = 0;
  estado.impactoAplicado = false;
  estado.filaCombo = false;

  // Assistência suave de mira para o inimigo vivo mais próximo dentro do alcance estendido.
  const cfg = ATOS[numAto];
  const candidatos = estado.inimigos
    .filter(e => e.vivo && distancia2D(estado, e) <= cfg.alcance + 1.3)
    .sort((a, b) => distancia2D(estado, a) - distancia2D(estado, b));
  if (candidatos.length) {
    const alvo = candidatos[0];
    const dir = normalizar(alvo.x - estado.x, alvo.z - estado.z);
    if (dir) estado.frente = dir;
  }
}

export function pedirAtaque(estado) {
  if (estado.retorno > 0) return false;
  if (estado.ato === 0) {
    iniciarAto(estado, 1);
    return true;
  }
  if (estado.ato === 1 || estado.ato === 2) {
    const cfg = ATOS[estado.ato];
    if (estado.tempoAto >= cfg.inicioEncadeamento) {
      iniciarAto(estado, estado.ato + 1);
    } else {
      estado.filaCombo = true;
    }
    return true;
  }
  return false;
}

export function ferirProtagonista(estado, dano) {
  if (estado.invulneravel > 0 || estado.retorno > 0) return false;
  estado.vida = Math.max(0, estado.vida - dano);
  estado.invulneravel = 0.9;
  if (estado.vida === 0) {
    estado.retorno = 1.2;
    estado.ato = 0;
    estado.filaCombo = false;
  }
  return true;
}

function quadroLocalNoAto(cfg, tempoAto) {
  let acumulado = 0;
  const ms = tempoAto * 1000;
  for (let i = 0; i < cfg.temposMs.length; i++) {
    acumulado += cfg.temposMs[i];
    if (ms < acumulado) return i;
  }
  return cfg.temposMs.length - 1;
}

function aplicarImpacto(estado, cfg, eventos) {
  estado.impactoAplicado = true;
  if (cfg.ato === 2 && estado.ultimoArco.ato === 1 && estado.ultimoArco.tempo < 0.7) {
    estado.arcoAnteriorX = { ativo: true, tempo: 0, dir: { ...estado.ultimoArco.dir } };
  } else {
    estado.arcoAnteriorX.ativo = false;
  }
  estado.ultimoArco = { ato: cfg.ato, tempo: 0, dir: { ...estado.frente } };

  let acertou = false;
  for (const e of estado.inimigos) {
    if (!e.vivo) continue;
    const d = distancia2D(estado, e);
    if (d > cfg.alcance) continue;
    // Área de acerto na frente do protagonista coerente com o arco (ou colado ao corpo).
    const dx = e.x - estado.x;
    const dz = e.z - estado.z;
    const proj = d > 1e-5 ? (dx * estado.frente.x + dz * estado.frente.z) / d : 1;
    if (d > 1.15 && proj < 0.12) continue;

    acertou = true;
    e.vida = Math.max(0, e.vida - cfg.dano);
    e.preparo = 0;
    e.impacto = 0.28;
    e.flashBranco = 0.16;

    const dirEmp = normalizar(dx, dz) ?? estado.frente;
    const dest = limitarArena(e.x + dirEmp.x * cfg.empurrao, e.z + dirEmp.z * cfg.empurrao, 0.7);
    e.x = dest.x;
    e.z = dest.z;

    let morreu = false;
    if (e.vida === 0) {
      e.vivo = false;
      e.respawn = TEMPO_RESPAWN;
      estado.abates += 1;
      morreu = true;
    }
    eventos.push({ tipo: 'acerto', x: e.x, z: e.z, ato: cfg.ato, dano: cfg.dano, morreu });
  }
  if (acertou) {
    estado.hitstop = cfg.ato === 3 ? 0.065 : 0.04;
  }
}

export function atualizarArena(estado, direcao, atacarAgora, dt) {
  const eventos = [];
  if (atacarAgora) pedirAtaque(estado);

  if (estado.hitstop > 0) {
    estado.hitstop = Math.max(0, estado.hitstop - dt);
    return eventos;
  }

  estado.ultimoArco.tempo += dt;
  if (estado.arcoAnteriorX.ativo) {
    estado.arcoAnteriorX.tempo += dt;
    if (estado.arcoAnteriorX.tempo > 0.22) estado.arcoAnteriorX.ativo = false;
  }

  if (estado.retorno > 0) {
    estado.retorno = Math.max(0, estado.retorno - dt);
    if (estado.retorno === 0) {
      estado.x = 0;
      estado.z = 2.2;
      estado.vida = VIDA_PROTAGONISTA;
      estado.invulneravel = 1.2;
      estado.ato = 0;
    }
    return eventos;
  }

  estado.invulneravel = Math.max(0, estado.invulneravel - dt);

  if (estado.ato > 0) {
    const cfg = ATOS[estado.ato];
    const tempoAntes = estado.tempoAto;
    estado.tempoAto += dt;

    // Avanço do corpo durante os quadros rápidos de corte (quadros locais 1 e 2).
    const qLocal = quadroLocalNoAto(cfg, estado.tempoAto);
    if (qLocal === 1 || qLocal === 2) {
      const durCorte = (cfg.temposMs[1] + cfg.temposMs[2]) / 1000;
      const vel = cfg.avanco / durCorte;
      const p = limitarArena(estado.x + estado.frente.x * vel * dt, estado.z + estado.frente.z * vel * dt, 0.5);
      estado.x = p.x;
      estado.z = p.z;
    }

    if (!estado.impactoAplicado && tempoAntes < cfg.instanteImpacto && estado.tempoAto >= cfg.instanteImpacto) {
      aplicarImpacto(estado, cfg, eventos);
    }

    if (estado.filaCombo && estado.ato < 3 && estado.tempoAto >= cfg.inicioEncadeamento) {
      iniciarAto(estado, estado.ato + 1);
    } else if (estado.tempoAto >= cfg.duracao + cfg.janelaExtra) {
      estado.ato = 0;
      estado.tempoAto = 0;
      estado.filaCombo = false;
    } else if (estado.tempoAto >= cfg.duracao && (Math.hypot(direcao.x, direcao.z) > 0.25)) {
      // Cancelar janela extra andando de volta à guarda
      estado.ato = 0;
      estado.tempoAto = 0;
      estado.filaCombo = false;
    }
    estado.passo = 0;
  } else {
    const mag = Math.hypot(direcao.x, direcao.z);
    if (mag > 0.05) {
      const nx = direcao.x / Math.max(1, mag);
      const nz = direcao.z / Math.max(1, mag);
      const vel = 5.6;
      const dest = limitarArena(estado.x + nx * vel * dt, estado.z + nz * vel * dt, 0.5);
      const andou = distancia2D(estado, dest);
      estado.x = dest.x;
      estado.z = dest.z;
      const dir = normalizar(direcao.x, direcao.z);
      if (dir) estado.frente = dir;
      estado.passo += andou * 1.9;
    } else {
      estado.passo = 0;
    }
  }

  // Atualiza os 3 constructos de treino
  for (const e of estado.inimigos) {
    if (!e.vivo) {
      e.respawn = Math.max(0, e.respawn - dt);
      if (e.respawn === 0) {
        e.vivo = true;
        e.vida = e.vidaMax;
        e.x = e.origem.x;
        e.z = e.origem.z;
        e.preparo = 0;
        e.impacto = 0;
        e.flashBranco = 0.14;
        e.espera = 0.8;
        eventos.push({ tipo: 'respawn', x: e.x, z: e.z });
      }
      continue;
    }

    e.andando = false;
    e.impacto = Math.max(0, e.impacto - dt);
    e.flashBranco = Math.max(0, e.flashBranco - dt);
    e.espera = Math.max(0, e.espera - dt);
    if (e.impacto > 0) continue;

    const d = distancia2D(estado, e);
    if (e.preparo > 0) {
      e.preparo = Math.max(0, e.preparo - dt);
      if (e.preparo === 0) {
        if (d < 2.25) {
          if (ferirProtagonista(estado, 15)) {
            eventos.push({ tipo: 'dano-jogador', x: estado.x, z: estado.z });
          }
        }
        e.espera = 1.35;
      }
    } else if (d < 1.95 && e.espera === 0) {
      e.preparo = 0.72;
    } else if (d < 9.5 && d > 1.75) {
      const passo = Math.min(1, (dt * 1.95) / d);
      const nx = e.x + (estado.x - e.x) * passo;
      const nz = e.z + (estado.z - e.z) * passo;
      const dest = limitarArena(nx, nz, 0.7);
      e.andando = distancia2D(e, dest) > 0.001;
      e.x = dest.x;
      e.z = dest.z;
    }
  }

  return eventos;
}

// Mapeia frente {x, z} para as 4 linhas das folhas: south(0), east(1), north(2), west(3).
export function linhaDirecao4({ x, z }) {
  if (Math.abs(x) >= Math.abs(z)) return x >= 0 ? 1 : 3;
  return z >= 0 ? 0 : 2;
}

export function poseArena(estado, t) {
  const linha = linhaDirecao4(estado.frente);
  if (estado.ato > 0) {
    const cfg = ATOS[estado.ato];
    const qLocal = quadroLocalNoAto(cfg, Math.min(estado.tempoAto, cfg.duracao - 0.001));
    return {
      folha: 'combo',
      linha,
      quadro: cfg.quadrosBase + qLocal,
    };
  }
  if (estado.passo > 0) {
    return {
      folha: 'andando',
      linha,
      quadro: Math.floor(estado.passo) % 6,
    };
  }
  return {
    folha: 'guarda',
    linha,
    quadro: Math.floor(t * 4.5) % 4,
  };
}
