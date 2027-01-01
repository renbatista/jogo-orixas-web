import { acessoArena, pisoArena, areaOgum, dentroDaArena, atalhoOgum, estruturasOgum, margemOgum, portaoChefe, sobCarga } from './ogum.js';
import { arvore, cancela, construcoes, distancia, distanciaBorda, distanciaEstrada, postesHub, praca, regiaoEm, regioes, sobrePonte } from './mapa.js';

export const VELOCIDADE_MAXIMA = 5.4;
const FATOR_CARVAO = 0.58;
const ACELERACAO = 0.10;
const FREIO = 0.12;

export function bloqueado(portao, poderes) {
  return !poderes.includes(portao.poder);
}

function livreOgum(p, poderes, desbloqueios) {
  const { x, z } = p;
  if (z < portaoChefe.z + 0.65) {
    if (!acessoArena(p) || !pisoArena(x,z)) return false;
  } else if (z > 1 || margemOgum(x,z)>0) return false;
  if (p.cargaCaida && sobCarga(p)) return false;
  if (cancela.protege(p) && bloqueado(cancela, poderes)) return false;
  if (Math.abs(z - cancela.z) < 0.8 && Math.abs(x - cancela.x) > 2.45) return false;
  const a = atalhoOgum;
  if (Math.abs(x-a.x) <= a.largura/2 && Math.abs(z-a.portao) < 0.65 &&
      !desbloqueios.includes(a.flag)) return false;
  return !estruturasOgum.some(o => Math.abs(x-o.x) < o.largura/2+0.32 &&
    Math.abs(z-o.z) < o.fundo/2+0.32);
}

export function livre(p, poderes = [], desbloqueios = []) {
  const { x, z } = p;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  const fase = regiaoEm(p);
  if (fase) {
    if (fase === regioes[0]) return livreOgum(p, poderes, desbloqueios);
    const lateral = Math.abs(x - fase.entrada.x);
    if (z > 1 || z < -30) return false;
    if (z <= -4 && z >= -8) return sobrePonte(x, z);
    return lateral <= (z < -9 && z > -21 ? 5.5 : 3.1);
  }
  if (distancia(p, praca) < 1.17 || distancia(p, arvore) < 2.22) return false;
  if (postesHub.some(o => distancia(p,o) < 0.5)) return false;
  if (construcoes.some(c => distanciaBorda(p, c) < 0.32)) return false;
  if ((x / 10.8)**2 + (z / 12.2)**2 <= 1) return true;
  // Os caminhos terminam diante dos portais. A travessia exige uma ação explícita.
  return distanciaEstrada(x, z) <= 1.52 && regioes.every(({ saida: s }) =>
    distancia(p, s) > 2.5 || (x-s.x)*Math.sin(s.angulo) + (z-s.z)*Math.cos(s.angulo) <= -0.4);
}

// Divide deslocamentos longos para impedir que um empurrão atravesse um muro.
export function deslocar(posicao, dx, dz, poderes, desbloqueios = posicao.desbloqueios, cargaCaida = posicao.cargaCaida, p = {}, teste = {}) {
  p.x = posicao.x;
  p.z = posicao.z;
  teste.cargaCaida = cargaCaida;
  teste.miniChefeOgumDerrotado = posicao.area === 'arena' || acessoArena(posicao);
  // O mesmo limite vale para passos, avanços do combo e empurrões.
  function permitido(x,z) {
    teste.x = x;
    teste.z = z;
    if (posicao.area && areaOgum(teste).id !== posicao.area) return false;
    if (!dentroDaArena(posicao.arena ?? posicao.area, z)) return false;
    return livre(teste, poderes, desbloqueios);
  }
  const passos = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
  for (let i = 0; i < passos; i++) {
    const u = dx/passos, v = dz/passos;
    if (permitido(p.x+u,p.z+v)) {
      p.x += u;
      p.z += v;
      continue;
    }
    // Projeta o passo sobre a lateral da parede, inclusive em prédios girados.
    const casa = construcoes.find(c => distanciaBorda(teste,c) < 0.32);
    if (casa) {
      const c = Math.cos(casa.angulo), s = Math.sin(casa.angulo);
      const x = p.x-casa.x, z = p.z-casa.z;
      const lateral = Math.abs(x*c-z*s)-casa.largura/2 > Math.abs(x*s+z*c)-casa.fundo/2;
      const tx = lateral ? s : c, tz = lateral ? c : -s;
      const passo = u*tx+v*tz;
      if (permitido(p.x+tx*passo,p.z+tz*passo)) {
        p.x += tx*passo;
        p.z += tz*passo;
        continue;
      }
    }
    if (permitido(p.x+u,p.z)) p.x += u;
    if (permitido(p.x,p.z+v)) p.z += v;
  }
  return p;
}

export function mover(posicao, direcao, segundos, poderes = [], desbloqueios = posicao.desbloqueios) {
  const passo = VELOCIDADE_MAXIMA * segundos / Math.max(1, Math.hypot(direcao.x, direcao.z));
  return deslocar(posicao, direcao.x * passo, direcao.z * passo, poderes, desbloqueios);
}

export function criarMarcha() {
  return {
    velocidade: { x:0, z:0 }, alvo: { x:0, z:0 }, restante:0,
    destino: {}, teste: {}, direcao: { x:0, z:0 }, distancia:0,
  };
}

export function parar(jogo) {
  const m = jogo.marcha;
  if (!m) return;
  m.velocidade.x = m.velocidade.z = m.alvo.x = m.alvo.z = m.restante = m.distancia = 0;
}

export function caminhar(jogo, direcao, dt) {
  const m = jogo.marcha;
  const { velocidade:v, alvo } = m;
  const limite = VELOCIDADE_MAXIMA * (jogo.carregandoCarvao ? FATOR_CARVAO : 1);
  const fator = limite / Math.max(1,Math.hypot(direcao.x,direcao.z));
  const x = direcao.x*fator, z = direcao.z*fator;
  const atual = Math.hypot(v.x,v.z);
  if (atual > limite) {
    v.x *= limite/atual;
    v.z *= limite/atual;
  }
  if (x !== alvo.x || z !== alvo.z) {
    alvo.x = x;
    alvo.z = z;
    m.restante = x || z ? ACELERACAO : FREIO;
    if (jogo.golpe) m.restante = 0;
  }
  m.distancia = 0;
  if (!dt || (!atual && !x && !z)) return;

  // Integra a rampa linear e o trecho em velocidade constante separadamente.
  const rampa = Math.min(dt,m.restante);
  const p = m.restante-rampa < Number.EPSILON ? 1 : rampa/m.restante;
  const vx = v.x, vz = v.z;
  v.x = p === 1 ? x : vx+(x-vx)*p;
  v.z = p === 1 ? z : vz+(z-vz)*p;
  m.restante = p === 1 ? 0 : m.restante-rampa;
  const dx = (vx+v.x)*rampa/2 + x*(dt-rampa);
  const dz = (vz+v.z)*rampa/2 + z*(dt-rampa);
  const fim = deslocar(jogo,dx,dz,jogo.poderes,jogo.desbloqueios,jogo.cargaCaida,m.destino,m.teste);
  const realX = fim.x-jogo.x, realZ = fim.z-jogo.z;
  m.distancia = Math.hypot(realX,realZ);
  if (!m.distancia) {
    if (dx || dz) parar(jogo);
    return;
  }
  jogo.x = fim.x;
  jogo.z = fim.z;
  if (!jogo.golpe) {
    m.direcao.x = realX/m.distancia;
    m.direcao.z = realZ/m.distancia;
    jogo.frente = m.direcao;
  } else {
    // O empurrão desarmado ainda permite andar, mas não guarda impulso.
    parar(jogo);
  }
}
