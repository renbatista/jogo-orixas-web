import { cancela, distancia, distanciaBorda, forja, inicio, loja, lotes, praca, regioes, regiaoEm } from './mapa.js';
import { mover } from './movimento.js';
import { atacar, combater, criarConstructos, vidaMaxima } from './combate.js';

export function iniciarJornada(salvo) {
  const estado = salvo ?? { ...inicio, poderes: [], conexoes: [], vida: vidaMaxima };
  return {
    nivelEspada: 1, desbloqueios: [],
    ...estado,
    inimigos: criarConstructos(estado.conexoes),
    frente: { x: 0, z: -1 },
    espera: 0,
    golpe: 0,
    ato: 0,
    tempoAto: 0,
    impactoAplicado: false,
    filaCombo: false,
    hitstop: 0,
    invulneravel: 0,
    danoVisual: 0,
    retorno: 0,
    ultimoArco: { ato: 0, tempo: 99, dir: { x: 0, z: 1 } },
    arcoAnteriorX: { ativo: false, tempo: 99, dir: { x: 0, z: 1 } },
    eventos: [],
    mensagem: '',
    tempoMensagem: 0,
    caminhou: !!salvo,
  };
}

export function podePegarEspada(jogo) {
  return !jogo.retorno && !jogo.poderes.includes('corte') && distancia(jogo, praca) <= 2.45;
}

// O HUD e a ação usam o mesmo alcance. As bancadas atendem pelo lado da frente.
export function interacao(jogo) {
  if (jogo.retorno || jogo.ato) return null;
  if (podePegarEspada(jogo)) return 'Pegar espada';
  if (jogo.z >= forja.z && distanciaBorda(jogo, forja) <= 1.25) return 'Ver forja';
  if (jogo.z >= loja.z && distanciaBorda(jogo, loja) <= 1.25) return 'Loja';
  if (lotes.some(l => distanciaBorda(jogo, l) <= 1.1)) return 'Terreno';
  return null;
}

function avisar(jogo, texto) {
  jogo.mensagem = texto;
  jogo.tempoMensagem = 3;
}

function restaurar(jogo, regiao) {
  jogo.conexoes.push(regiao.id);
  jogo.inimigos = jogo.inimigos.filter(e => e.id !== regiao.id);
  jogo.vida = vidaMaxima;
  avisar(jogo, 'Conexão restaurada · ' + regiao.nome);
}

export function atualizarJogo(jogo, direcao, acao, dt) {
  jogo.tempoMensagem = Math.max(0, jogo.tempoMensagem - dt);
  if (acao) {
    switch (interacao(jogo)) {
      case 'Pegar espada':
        jogo.golpe = jogo.espera = 0;
        jogo.poderes.push('corte');
        avisar(jogo, 'Espada de Ogum adquirida · Corte');
        break;
      case 'Ver forja':
        return 'forja';
      case 'Loja':
        avisar(jogo, jogo.conexoes.includes('ogum')
          ? 'Loja aberta — o estoque chega em breve'
          : 'Loja fechada — restaure a primeira conexão');
        break;
      case 'Terreno':
        avisar(jogo, 'Terreno vazio — um lugar novo vai nascer aqui');
        break;
      default:
        atacar(jogo);
    }
  }
  combater(jogo, dt, direcao);
  if (jogo.retorno || jogo.hitstop > 0) return;

  if (!jogo.ato) {
    const destino = mover(jogo, direcao, dt, jogo.poderes);
    if (distancia(destino, jogo) > 0) {
      if (!jogo.golpe) jogo.frente = direcao;
      if (distancia(destino, inicio) > 1.5) jogo.caminhou = true;
      Object.assign(jogo, destino);
    }
  }

  for (const inimigo of jogo.inimigos) {
    if (!inimigo.vida && inimigo.id !== 'ogum' && !jogo.conexoes.includes(inimigo.id)) {
      restaurar(jogo, regioes.find(r => r.id === inimigo.id));
    }
  }
  if (jogo.poderes.includes('corte') && !jogo.conexoes.includes('ogum') && cancela.protege(jogo) && jogo.z < cancela.z - 1) {
    restaurar(jogo, regioes[0]);
  }
}

export function orientacao(jogo, toque) {
  if (jogo.retorno) return 'Você caiu. Voltando à encruzilhada…';
  if (jogo.tempoMensagem > 0) return jogo.mensagem;
  const local = interacao(jogo);
  if (local) return toque ? 'Toque em ' + local : 'Espaço ou J · ' + local;
  if (!jogo.caminhou) return toque ? 'Arraste o controle para caminhar' : 'Use WASD ou as setas para caminhar';
  if (!jogo.poderes.includes('corte') && distancia(jogo, cancela) < 2.2) {
    return 'Ferrugem bloqueia a passagem · Falta o corte';
  }
  const alvo = jogo.inimigos.some(e => e.vida && distancia(jogo, e) < 5);
  if (alvo) return toque ? 'Toque em Atacar perto do constructo' : 'Espaço · Atacar de perto';
  if (regiaoEm(jogo)?.id === 'ogum') {
    if (!jogo.poderes.includes('corte')) {
      return 'Volte à encruzilhada para pegar a espada de Ogum';
    }
    if (!jogo.conexoes.includes('ogum')) return 'Atravesse a cancela de ferrugem';
  }
  return '';
}
