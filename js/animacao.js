import { VELOCIDADE_MAXIMA } from './movimento.js';
import { ATOS, DURACAO_DANO, fimPoseMs, quadroLocalNoAto, resolver5Dir, respirar } from './protagonista.js';

const QUADROS_POR_METRO = 1.85;
const QUADROS_POR_APOIO = 3;
const ALTURA_PASSO = 0.035;
const APOIO_Y = 0.985;
const APOIO_X = 1.01;
const INCLINACAO_PASSO = 4 * Math.PI/180;
const SUAVIZACAO_PASSO = 0.06;

export const FANTASMAS = 12;
export const INTERVALO_RASTRO = 0.035;
export const VIDA_RASTRO = 0.140;
export const OPACIDADE_RASTRO = 0.32;
export const COR_RASTRO = 0xa0ffca;
const RECUO_PREPARO = 0.04;
const ESCALA_PREPARO = 0.97;
const INCLINACAO_CORTE = 4 * Math.PI/180;
export { DURACAO_DANO };
const RECUO_DANO = 0.12;
const TEMPO_RECUO = 0.18;
const INCLINACAO_DANO = 3.5 * Math.PI/180;

function progressoCorte(cfg, tempo) {
  const duracao = (cfg.temposMs[2]+cfg.temposMs[3])/1000;
  return Math.min(1,Math.max(0,(tempo-cfg.instanteImpacto)/duracao));
}

// Deslocamento absoluto. A diferença entre duas amostras preserva o total
// mesmo quando o quadro atravessa o começo ou o fim do corte.
export function avancoAte(cfg, tempo) {
  const p = progressoCorte(cfg,tempo);
  return cfg.avanco * p * (2-p);
}

function neutro(c) {
  c.x = c.y = c.z = c.rotacao = 0;
  c.escalaX = c.escalaY = 1;
}

function golpe(c, cfg, tempo, frente) {
  const x = frente.x, z = frente.z;
  const norma = Math.hypot(x,z) || 1;
  const inicio = cfg.instanteImpacto;
  const fim = inicio + (cfg.temposMs[2]+cfg.temposMs[3])/1000;
  const preparo = Math.min(1,tempo/inicio) * (1-progressoCorte(cfg,tempo));
  const volta = Math.max(0,(tempo-fim)/(fimPoseMs(cfg)/1000-fim));
  const peso = Math.sin(progressoCorte(cfg,tempo)*Math.PI/2) * Math.cos(Math.min(1,volta)*Math.PI/2);
  c.x = -x/norma * RECUO_PREPARO * preparo;
  c.z = -z/norma * RECUO_PREPARO * preparo;
  c.escalaY = 1 - (1-ESCALA_PREPARO) * (x ? preparo : Math.max(preparo,peso));
  c.rotacao = -x/norma * INCLINACAO_CORTE * peso;
}

// A fase é distância acumulada. Zero só sinaliza repouso para a escolha da folha.
export function atualizarPasso(c, jogo, distancia, dt) {
  const anda = distancia > 0 && dt > 0 && !jogo.ato && !jogo.golpe && !jogo.retorno;
  c.intensidade = anda ? Math.min(1,distancia/(dt*VELOCIDADE_MAXIMA)) : 0;
  const alvo = -jogo.frente.x * INCLINACAO_PASSO * c.intensidade;
  c.inclinacao += (alvo-c.inclinacao) * (1-Math.exp(-dt/SUAVIZACAO_PASSO));
  if (!anda) return 0;
  c.passo += distancia*QUADROS_POR_METRO;
  return c.passo;
}

function andar(c) {
  const elevacao = (1-Math.cos(c.passo*2*Math.PI/QUADROS_POR_APOIO))/2;
  const apoio = (1-elevacao)*c.intensidade;
  c.y = ALTURA_PASSO*elevacao*c.intensidade;
  c.escalaY = 1-(1-APOIO_Y)*apoio;
  c.escalaX = 1+(APOIO_X-1)*apoio;
}

export function animarCorpo(c, jogo, folha, t) {
  neutro(c);
  if (folha === 'guarda' || folha === 'desarmadoParado') respirar(c,t);
  if (!jogo.ato && !jogo.golpe && !jogo.retorno) {
    c.rotacao = c.inclinacao ?? 0;
    if (c.intensidade && (folha === 'andando' || folha === 'desarmadoAndando')) andar(c);
  }
  if (folha === 'combo' && jogo.ato) golpe(c, ATOS[jogo.ato], jogo.tempoAto, jogo.frente);
  recuar(c,jogo,0);
}

// Se o dano chegou depois da amostra, o fantasma conserva a postura anterior.
function recuar(c,jogo,idade) {
  const tempo = DURACAO_DANO-jogo.danoVisual-idade;
  if (!jogo.danoVisual || jogo.retorno || tempo < 0 || tempo >= TEMPO_RECUO) return;
  const peso = (1-tempo/TEMPO_RECUO)**2;
  c.x -= jogo.danoX * RECUO_DANO * peso;
  c.z -= jogo.danoZ * RECUO_DANO * peso;
  c.rotacao += (Math.sign(jogo.danoX) || 1) * INCLINACAO_DANO * peso;
}

export function criarRastro() {
  const copias = Array.from({length:FANTASMAS}, () => ({
    folha:'combo', quadro:0, linha:0, espelho:false, opacidade:0, idade:VIDA_RASTRO,
    x:0, y:0, z:0, escalaX:1, escalaY:1, rotacao:0,
  }));
  return { copias, cursor:0, ato:0, tempo:0, proximo:0, x:0, y:0, z:0 };
}

export function atualizarRastro(r, jogo, dt, alturaPe) {
  for (let i=0; i<FANTASMAS; i++) {
    const f = r.copias[i];
    if (f.opacidade <= 0) continue;
    f.idade += dt;
    f.opacidade = OPACIDADE_RASTRO * Math.max(0,1-f.idade/VIDA_RASTRO);
  }
  const cfg = ATOS[jogo.ato];
  if (!cfg || jogo.retorno) {
    r.ato = 0;
    return;
  }
  const tempo = jogo.tempoAto;
  if (r.ato !== jogo.ato || tempo < r.tempo) {
    r.ato = jogo.ato;
    r.proximo = cfg.instanteImpacto;
    r.tempo = 0;
    r.x = jogo.x;
    r.z = jogo.z;
    r.y = alturaPe;
  }

  // Recupera amostras entre frames lentos, sem repetir emissões no hitstop.
  // A posição acompanha o trecho realmente percorrido, inclusive em colisões.
  const antes = avancoAte(cfg,r.tempo);
  const trecho = avancoAte(cfg,tempo)-antes;
  while (r.proximo <= tempo && quadroLocalNoAto(cfg,r.proximo) < 4) {
    const instante = r.proximo;
    r.proximo += INTERVALO_RASTRO;
    const idade = tempo-instante;
    if (idade >= VIDA_RASTRO) continue;
    const f = r.copias[r.cursor];
    r.cursor = (r.cursor+1)%FANTASMAS;
    f.quadro = cfg.quadrosBase + quadroLocalNoAto(cfg,instante);
    resolver5Dir(jogo.frente,f);
    neutro(f);
    golpe(f,cfg,instante,jogo.frente);
    recuar(f,jogo,idade);
    const p = trecho > 0 ? (avancoAte(cfg,instante)-antes)/trecho : 1;
    f.x += r.x + (jogo.x-r.x)*p;
    f.y += r.y + (alturaPe-r.y)*p;
    f.z += r.z + (jogo.z-r.z)*p;
    f.idade = idade;
    f.opacidade = OPACIDADE_RASTRO * (1-idade/VIDA_RASTRO);
  }
  r.tempo = tempo;
  r.x = jogo.x;
  r.y = alturaPe;
  r.z = jogo.z;
}
