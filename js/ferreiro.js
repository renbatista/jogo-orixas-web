import { criarInimigo } from './inimigos.js';
import { distancia } from './mapa.js';
import { deslocar } from './movimento.js';
import { acessoArena, estruturasOgum, portaoChefe } from './ogum.js';

export const golpes = {
  martelo: { preparo:1.8, raio:2.3, dano:30, pausa:2.45 },
  onda: { raio:4.7, dano:12, duracao:0.72 },
  corrente: { preparo:1.9, raio:5.6, dano:18, pausa:2.25 },
};

export function entrarNaArena(jogo) {
  if (jogo.ferreiro || !acessoArena(jogo) || jogo.z > portaoChefe.z-0.9 ||
      jogo.conexoes.includes('ogum')) return;
  jogo.checkpointOgum = 'portao';
  jogo.arena = 'arena';
  const chefe = criarInimigo('ferreiro',78.5,-430.1,'ferreiro','arena');
  Object.assign(chefe,{ fase:1, espera:1, proximo:'martelo', ataque:null });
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
    const p = { x:parede.x+sx*(parede.largura/2+0.54), z:parede.z+sz*(parede.fundo/2+0.54) };
    if (distancia(e,p)<0.17 || cruza(e,p,parede,0.31)) continue;
    opcoes.push({ ...p, custo:distancia(e,p)+distancia(p,jogo)+(cruza(p,jogo,parede,0.31)?5:0) });
  }
  return opcoes.sort((a,b) => a.custo-b.custo)[0] ?? jogo;
}

function preparar(e,jogo,tipo) {
  const golpe = golpes[tipo];
  const alvo = tipo === 'martelo' ? jogo : e;
  e.ataque = { tipo, x:alvo.x, z:alvo.z, ...golpe };
  e.preparo = golpe.preparo;
  e.proximo = tipo === 'martelo' ? 'corrente' : 'martelo';
}

function impacto(e,jogo,ferir) {
  const a = e.ataque;
  if (distancia(jogo,a) <= a.raio && !protegido(a,jogo)) ferir(jogo,a.dano);
  e.espera = a.pausa;
  e.golpeVisual = 0.36;
  if (a.tipo === 'martelo') {
    e.onda = { x:a.x, z:a.z, tempo:0, raio:a.raio };
  }
}

export function golpearFerreiro(e,dano) {
  // O martelo não perde o preparo por receber cortes. A recuperação abre a guarda.
  const recebido = Math.max(1,Math.round(dano*(e.espera>0 ? 0.38 : 0.12)));
  e.vida = Math.max(0,e.vida-recebido);
  e.flashBranco = 0.12;
  return recebido;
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
  e.ataque = null;
  e.olharX = jogo.x-e.x;
  if (distancia(jogo,e) <= 4.5 && !protegido(e,jogo)) {
    preparar(e,jogo,e.proximo);
    return;
  }
  const alvo = alvoNaArena(e,jogo);
  const passo = dt*e.parametros.velocidade/Math.max(0.01,distancia(e,alvo));
  const destino = deslocar(e,(alvo.x-e.x)*passo,(alvo.z-e.z)*passo,jogo.poderes);
  const d = distancia(e,destino);
  Object.assign(e,destino,{ andando:d>0, passo:e.passo+d*1.9 });
}
