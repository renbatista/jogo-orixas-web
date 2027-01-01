import { ferir } from './combate.js';
import { distancia } from './mapa.js';
import { deslocar, parar } from './movimento.js';
import { armadilhasOgum, carga, sobCarga } from './ogum.js';
import { avisar } from './puzzles-ogum.js';

export const comprimento = 3.55;
export const duracaoQueda = 0.44;

// A pausa nos extremos e a posição de contato usam o mesmo ângulo da cena.
export function anguloCorrente(tempo) {
  return 0.8*Math.max(-1,Math.min(1,1.18*Math.sin(tempo*2.1)));
}

export const pendulos = armadilhasOgum.map(a => ({
  ...a, atoMinimo: 3,
  disponivel: jogo => !jogo.puzzlesOgum.armadilhasCortadas.includes(a.id),
  cortar(jogo) {
    const ids = jogo.puzzlesOgum.armadilhasCortadas;
    jogo.puzzlesOgum = { ...jogo.puzzlesOgum, armadilhasCortadas: [...ids,a.id] };
    avisar(jogo, 'Corrente cortada · Passagem segura');
  },
}));

export const suporte = {
  id: 'suporte', x: carga.x+5.5, z: carga.z, atoMinimo: 1,
  disponivel: jogo => !jogo.quedaCarga && !jogo.cargaCaida,
  cortar(jogo) {
    jogo.quedaCarga = duracaoQueda;
  },
};

function pousarCarga(jogo) {
  jogo.cargaCaida = true;
  if (sobCarga(jogo)) {
    // Reposiciona no lado mais próximo antes de tornar o piso sólido.
    parar(jogo);
    jogo.z = carga.z + (jogo.z < carga.z ? -1 : 1)*(carga.fundo/2+0.5);
  }
  for (const e of jogo.inimigos) {
    if (e.area !== 'alta' || !e.vida || !sobCarga(e)) continue;
    jogo.eventos.push({ tipo: 'acerto', x: e.x, z: e.z, ato: 3, dano: e.vida, morreu: true });
    e.vida = e.tempoMorte = e.preparo = 0;
  }
  avisar(jogo, 'Carga caída · Use como cobertura');
}

export function atualizarPerigos(jogo, dt, zAnterior) {
  if (jogo.quedaCarga) {
    jogo.quedaCarga = Math.max(0,jogo.quedaCarga-dt);
    if (!jogo.quedaCarga) pousarCarga(jogo);
  }
  jogo.tempoOgum += dt;
  if (jogo.invulneravel > 0) return;
  const angulo = anguloCorrente(jogo.tempoOgum);
  for (const a of pendulos) {
    if (!a.disponivel(jogo) || Math.abs(a.z-jogo.z) > 1) continue;
    const ponta = { x: a.x + comprimento*Math.sin(angulo), z: a.z };
    if (distancia(jogo,ponta) > 0.96) continue;
    const sentido = zAnterior < a.z ? -1 : 1;
    if (ferir(jogo,Math.max(0, Math.min(6,jogo.vida-1)))) {
      parar(jogo);
      Object.assign(jogo,deslocar(jogo,0,sentido*1.85,jogo.poderes));
      avisar(jogo, 'Espere o balanço ou corte o elo com o Ato 3');
    }
    break;
  }
}

export function dicaPerigo(jogo) {
  if (pendulos.some(a => a.disponivel(jogo) && distancia(jogo,a) < 7))
    return 'Passe no intervalo ou corte o elo com o Ato 3';
  if (suporte.disponivel(jogo) && distancia(jogo,carga) < 10)
    return 'Atraia os inimigos para baixo da carga e corte o suporte rachado';
}
