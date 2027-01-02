import { criarInimigo, tiposOgum } from './inimigos.js';
import { distancia } from './mapa.js';
import { deslocar } from './movimento.js';
import { avisar } from './puzzles-ogum.js';
import { arenaOgum, pisoArena, acessoArena, estruturasOgum, portaoChefe } from './ogum.js';

export const golpes = {
  martelo: { preparo:tiposOgum.ferreiro.preparo, raio:2.3, dano:19, pausa:3.0 },
  onda: { raio:4.4, dano:8, duracao:0.85 },
  corrente: { preparo:2.05, raio:4.8, dano:13, pausa:2.85 },
};

const desfecho = {
  velocidade: 3.1,
  raioCorrente: 5.4,
  preparoMartelo: 1.85,
  preparoSegundoMartelo: 1.6,
  intervaloMartelos: 0.9,
};

const danoNaGuarda = 0.20;
const danoNaRecuperacao = 0.75;

export function entrarNaArena(jogo) {
  if (jogo.ferreiro || !acessoArena(jogo) || jogo.z > portaoChefe.z-0.9 ||
      jogo.conexoes.includes('ogum')) return;
  jogo.checkpointOgum = 'portao';
  jogo.arena = 'arena';
  const chefe = criarInimigo('ferreiro',78.5,-430.1,'ferreiro','arena');
  Object.assign(chefe,{ fase:1, espera:1, proximo:'martelo', ataque:null });
  chefe.foles = [];
  jogo.cortaveis.push(...travasArena);
  jogo.ferreiro = chefe;
  jogo.inimigos.push(chefe);
  jogo.tempoMensagem = 0;
}

const obstaculos = estruturasOgum.filter(o => o.tipo === 'fole' || o.tipo === 'fornalha');

// Interseção do segmento com as bases sólidas do recinto, em XZ.
function cruza(a,b,o,folga) {
  let inicio = 0, fim = 1;
  for (const eixo of ['x','z']) {
    const r = (eixo === 'x' ? o.largura : o.fundo)/2 + folga;
    const d = b[eixo]-a[eixo], centro = o[eixo]-a[eixo];
    if (Math.abs(d)<1e-6) {
      if (Math.abs(centro)>r) return false;
    } else {
      const u = (centro-r)/d, v = (centro+r)/d;
      inicio = Math.max(inicio,Math.min(u,v));
      fim = Math.min(fim,Math.max(u,v));
    }
  }
  return inicio <= fim;
}

export function protegido(a,b) {
  return obstaculos.some(o => cruza(a,b,o,0));
}

// Desvia pela quina livre que menos alonga o percurso até o jogador.
export function alvoNaArena(e,jogo) {
  const parede = obstaculos.find(o => cruza(e,jogo,o,0.31));
  if (!parede) return jogo;
  const opcoes = [];
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const p = { x:parede.x+sx*(parede.largura/2+0.42), z:parede.z+sz*(parede.fundo/2+0.54) };
    if (!pisoArena(p.x,p.z) || distancia(e,p)<0.015 || cruza(e,p,parede,0.31)) continue;
    opcoes.push({ ...p, custo:distancia(e,p)+distancia(p,jogo)+(cruza(p,jogo,parede,0.31)?5:0) });
  }
  return opcoes.sort((a,b) => a.custo-b.custo)[0] ?? jogo;
}

function chamar(jogo,quantidade) {
  const pontos = [[74,-438],[86,-438],[74,-428],[86,-428]].map(([x,z]) => ({x,z}));
  const livres = pontos.filter(p => !jogo.inimigos.some(e => e.area === 'arena' && e.vida && distancia(p,e)<1.5));
  livres.sort((a,b) => distancia(b,jogo)-distancia(a,jogo));
  for (const [i,p] of livres.slice(0,quantidade).entries()) {
    jogo.inimigos.push(criarInimigo('reforco-'+jogo.ferreiro.fase+'-'+i,p.x,p.z,'menor','arena','reforco'));
  }
}

export function blindado(e) {
  return e.fase === 2 && e.foles.length < 2;
}

export const travasArena = arenaOgum.reservas.foles.map(([x,z],i) => ({
  id: 'fole-arena-'+i, x, z, atoMinimo:1,
  disponivel: jogo => jogo.ferreiro?.fase === 2 && !jogo.ferreiro.foles.includes(i),
  cortar(jogo) {
    const e = jogo.ferreiro;
    e.foles.push(i);
    if (e.foles.length === 1) {
      chamar(jogo,1);
      avisar(jogo,'Blindagem pela metade · Um constructo se soltou');
    } else {
      // O último fole interrompe o ataque e abre uma janela para chegar ao núcleo.
      e.preparo = 0;
      e.repetir = false;
      e.onda = null;
      e.espera = golpes.martelo.pausa;
      avisar(jogo,'Forja apagada · Núcleo exposto');
    }
  },
}));

export function objetivoFerreiro(jogo) {
  const e = jogo.ferreiro;
  if (blindado(e)) {
    const alvos = travasArena.filter(c => c.disponivel(jogo));
    alvos.sort((a,b) => distancia(jogo,a)-distancia(jogo,b));
    return [alvos[0], 'Corte as correntes · '+e.foles.length+'/2'];
  }
  return [e, e.fase === 1 ? 'Derrote o Ferreiro' : 'Ataque o núcleo exposto'];
}

function preparar(e,jogo,tipo,segunda = false) {
  const golpe = golpes[tipo];
  const alvo = tipo === 'martelo' ? jogo : e;
  e.ataque = { tipo, x:alvo.x, z:alvo.z, ...golpe };
  if (e.fase === 3) {
    if (tipo === 'corrente') e.ataque.raio = desfecho.raioCorrente;
    else {
      e.ataque.preparo = segunda ? desfecho.preparoSegundoMartelo : desfecho.preparoMartelo;
      e.ataque.segunda = segunda;
    }
  }
  e.preparo = e.ataque.preparo;
  e.proximo = tipo === 'martelo' ? 'corrente' : 'martelo';
}

function impacto(e,jogo,ferir) {
  const a = e.ataque;
  if (distancia(jogo,a) <= a.raio && !protegido(a,jogo)) ferir(jogo,a.dano);
  e.repetir = a.tipo === 'martelo' && e.fase === 3 && !a.segunda;
  e.espera = e.repetir ? desfecho.intervaloMartelos : a.pausa;
  e.golpeVisual = 0.36;
  if (a.tipo === 'martelo') {
    e.onda = { x:a.x, z:a.z, tempo:0, raio:a.raio };
  }
}

export function golpearFerreiro(jogo,dano) {
  const e = jogo.ferreiro;
  const antes = e.vida;
  // A guarda abre na recuperação. A blindagem não se rompe por força bruta.
  const recebido = blindado(e) ? 1+e.foles.length : Math.round(dano * (e.espera > 0 && !e.repetir ? danoNaRecuperacao : danoNaGuarda));
  const limiar = e.vidaMax*0.3;
  e.vida = Math.max(blindado(e) ? limiar+1 : 0, antes-recebido);
  e.flashBranco = 0.12;
  if (e.fase === 1 && e.vida <= e.vidaMax*0.65) {
    e.fase = 2;
    e.proximo = 'corrente';
    avisar(jogo,'Blindagem quente · Corte as correntes dos foles');
  } else if (e.fase === 2 && e.vida <= limiar && !blindado(e)) {
    e.fase = 3;
    e.proximo = 'martelo';
    chamar(jogo,2);
    avisar(jogo,'Núcleo exposto · Cuidado com o martelo duplo');
  }
  return antes-e.vida;
}

export function atualizarFerreiro(e,jogo,dt,ferir) {
  if (e.onda) {
    const onda = e.onda;
    onda.tempo += dt;
    const t = Math.min(1,onda.tempo/golpes.onda.duracao);
    onda.raio = golpes.martelo.raio + (golpes.onda.raio-golpes.martelo.raio)*t;
    if (Math.abs(distancia(jogo,onda)-onda.raio)<0.42 && !protegido(onda,jogo))
      ferir(jogo,golpes.onda.dano);
    if (t === 1) e.onda = null;
  }
  if (e.preparo>0) {
    e.preparo = Math.max(0,e.preparo-dt);
    if (!e.preparo) impacto(e,jogo,ferir);
    return;
  }
  if (e.espera>0) return;
  if (e.repetir) {
    e.repetir = false;
    preparar(e,jogo,'martelo',true);
    return;
  }
  e.ataque = null;
  e.olharX = jogo.x-e.x;
  if (distancia(jogo,e) <= e.parametros.alcance && !protegido(e,jogo)) {
    preparar(e,jogo,blindado(e) ? 'corrente' : e.proximo);
    return;
  }
  const alvo = alvoNaArena(e,jogo);
  const passo = Math.min(1,dt*(e.fase === 3 ? desfecho.velocidade : e.parametros.velocidade)/Math.max(0.01,distancia(e,alvo)));
  const destino = deslocar(e,(alvo.x-e.x)*passo,(alvo.z-e.z)*passo,jogo.poderes);
  const d = distancia(e,destino);
  Object.assign(e,destino,{ andando:d>0, passo:e.passo+d*1.9 });
}

// Folhas dedicadas 256×256 do Ferreiro de Ferrugem (âncora nos pés em 128, 236; perfil para a esquerda).
export const folhasFerreiro = {
  martelo: ['ferreiro-martelo.png', 8, 1],
  corrente: ['ferreiro-corrente.png', 8, 1],
  blindagem: ['ferreiro-blindagem.png', 6, 1],
  nucleo: ['ferreiro-nucleo.png', 6, 1],
  danoMorte: ['ferreiro-dano-morte.png', 8, 1],
  entrada: ['ferreiro-entrada.png', 6, 1],
};

export function criarEstadoVisualFerreiro(e) {
  return {
    tempoEntrada: 0,
    tempoFase2: null,
    tempoFase3: null,
    tempoDano: 0,
    faseAnterior: e?.fase ?? 1,
    nucleoAnterior: e ? (e.fase >= 2 && !blindado(e)) : false,
    vidaAnterior: e?.vida ?? tiposOgum.ferreiro.vida,
  };
}

export function poseFerreiro(e, visual, dt = 0) {
  const espelho = (e.olharX ?? -1) > 0;

  if (!e.vida) {
    const t = e.tempoMorte ?? 0;
    const quadro = t < 0.20 ? 2 : t < 0.42 ? 3 : t < 0.66 ? 4 : t < 0.92 ? 5 : t < 1.25 ? 6 : 7;
    return { folha: 'danoMorte', quadro, espelho };
  }

  if (visual) {
    visual.tempoEntrada += dt;
    if (e.vida < visual.vidaAnterior) visual.tempoDano = 0.28;
    else visual.tempoDano = Math.max(0, visual.tempoDano - dt);
    visual.vidaAnterior = e.vida;

    if (e.fase === 2 && visual.faseAnterior < 2 && visual.tempoFase2 === null) {
      visual.tempoFase2 = 0;
    }
    const nucleoAberto = e.fase === 3 || (e.fase >= 2 && !blindado(e));
    if (nucleoAberto && !visual.nucleoAnterior && visual.tempoFase3 === null) {
      visual.tempoFase3 = 0;
    }
    visual.faseAnterior = e.fase;
    visual.nucleoAnterior = nucleoAberto;

    if (visual.tempoFase2 !== null && visual.tempoFase2 < 1.05) visual.tempoFase2 += dt;
    if (visual.tempoFase3 !== null && visual.tempoFase3 < 1.05) visual.tempoFase3 += dt;
  }

  const a = e.ataque;

  if (visual && visual.tempoEntrada < 0.95 && !a && !e.andando && e.fase === 1) {
    const quadro = Math.min(5, Math.floor((visual.tempoEntrada / 0.95) * 6));
    return { folha: 'entrada', quadro, espelho };
  }

  if (a?.tipo === 'martelo' && (e.preparo > 0 || (e.golpeVisual ?? 0) > 0)) {
    if (e.preparo > 0) {
      const p = Math.max(0, Math.min(1, 1 - e.preparo / a.preparo));
      const quadro = p < 0.14 ? 0 : p < 0.34 ? 1 : p < 0.62 ? 2 : p < 0.88 ? 3 : 4;
      return { folha: 'martelo', quadro, espelho };
    }
    // Impacto no quadro 6 (índice 5).
    return { folha: 'martelo', quadro: 5, espelho };
  }

  if (a?.tipo === 'corrente' && (e.preparo > 0 || (e.golpeVisual ?? 0) > 0)) {
    if (e.preparo > 0) {
      const p = Math.max(0, Math.min(1, 1 - e.preparo / a.preparo));
      const quadro = p < 0.20 ? 0 : p < 0.45 ? 1 : p < 0.72 ? 2 : 3;
      return { folha: 'corrente', quadro, espelho };
    }
    return { folha: 'corrente', quadro: e.golpeVisual > 0.18 ? 4 : 5, espelho };
  }

  if (visual && visual.tempoFase3 !== null && visual.tempoFase3 < 1.05) {
    const quadro = Math.min(5, Math.floor((visual.tempoFase3 / 1.05) * 6));
    return { folha: 'nucleo', quadro, espelho };
  }

  if (visual && visual.tempoFase2 !== null && visual.tempoFase2 < 1.05) {
    const quadro = Math.min(5, Math.floor((visual.tempoFase2 / 1.05) * 6));
    return { folha: 'blindagem', quadro, espelho };
  }

  if ((visual?.tempoDano ?? 0) > 0) {
    return { folha: 'danoMorte', quadro: visual.tempoDano > 0.14 ? 0 : 1, espelho };
  }

  if (a?.tipo === 'martelo' && e.espera > 0) {
    const pausa = e.repetir ? desfecho.intervaloMartelos : a.pausa;
    return { folha: 'martelo', quadro: e.espera > pausa * 0.45 ? 6 : 7, espelho };
  }

  if (a?.tipo === 'corrente' && e.espera > 0) {
    return { folha: 'corrente', quadro: e.espera > a.pausa * 0.45 ? 6 : 7, espelho };
  }

  if (e.fase === 3 || (e.fase >= 2 && !blindado(e))) {
    return { folha: 'nucleo', quadro: 5, espelho };
  }
  if (e.fase === 2 && blindado(e)) {
    return { folha: 'blindagem', quadro: 5, espelho };
  }
  return { folha: 'martelo', quadro: 0, espelho };
}

