import { atualizarPerigos, dicaPerigo, pendulos, suporte } from './perigos-ogum.js';
import { acaoForja, atualizarOficina, avisar, cortaveisOgum, usarForja } from './puzzles-ogum.js';
import { anterioresAoCheckpoint, atualizarEncontros } from './encontros.js';
import { progressoOgum, areaOgum, checkpoints, mirante, portaoSelado } from './ogum.js';
import { aberta, cancela, distancia, distanciaBorda, forja, inicio, loja, lotes, praca, regioes, regiaoEm, saidaProxima } from './mapa.js';
import { caminhar, criarMarcha, parar } from './movimento.js';
import { atacar, combater, criarConstructos, vidaMaxima } from './combate.js';

function habitantes(fase, conexoes) {
  if (!fase?.inimigo || conexoes.includes(fase.id)) return [];
  // A fábrica de combate exclui as regiões da lista. Só a fase atual pode nascer.
  return criarConstructos(regioes.filter(r => r !== fase).map(r => r.id));
}

export function iniciarJornada(salvo) {
  const estado = salvo ?? { ...inicio, poderes: [], conexoes: [], vida: vidaMaxima };
  const fase = regiaoEm(estado);
  const jogo = {
    miniChefeOgumDerrotado: false, nivelEspada: 1, desbloqueios: [], ...estado,
    puzzlesOgum: progressoOgum(estado.puzzlesOgum), cortaveis: fase === regioes[0] ? [...cortaveisOgum, ...pendulos, suporte] : [],
    tempoOgum: 0, quedaCarga: 0, cargaCaida: false,
    correnteSolta: null, carregandoCarvao: false, carvaoCaido: null, folego: 0, tempoFole: 0,
    ondas: {}, arena: null, ferreiro: null, desmonte: null, inimigos: habitantes(fase, estado.conexoes),
    frente: { x: 0, z: -1 }, marcha: criarMarcha(),
    vista: false, sobreCheckpoint: false, espera: 0, golpe: 0, ato: 0, tempoAto: 0,
    impactoAplicado: false, filaCombo: false, hitstop: 0,
    // No hub o relógio de combate fica parado. A proteção permanece ativa
    // abaixo do limiar visual de dano até iniciar uma fase.
    invulneravel: fase ? 0 : 0.5, danoVisual: 0, retorno: 0,
    ultimoArco: { ato: 0, tempo: 99, dir: { x: 0, z: 1 } },
    arcoAnteriorX: { ativo: false, tempo: 99, dir: { x: 0, z: 1 } },
    eventos: [], mensagem: '', tempoMensagem: 0, caminhou: !!salvo,
  };
  if (fase === regioes[0]) atualizarEncontros(jogo);
  return jogo;
}

// Trocar de mapa descarta perseguição, ataques pendentes, impactos e efeitos.
function viajar(jogo, destino) {
  const { vida, poderes, conexoes, nivelEspada, desbloqueios, checkpointOgum } = jogo;
  Object.assign(jogo, iniciarJornada({
    miniChefeOgumDerrotado: jogo.miniChefeOgumDerrotado, puzzlesOgum: jogo.puzzlesOgum,
    x: destino.x, z: destino.z, vida, poderes, conexoes, nivelEspada, desbloqueios, checkpointOgum,
  }));
}

export function podePegarEspada(jogo) {
  return !jogo.retorno && !jogo.poderes.includes('corte') && distancia(jogo, praca) <= 2.55;
}

export function interacao(jogo) {
  if (jogo.retorno || jogo.ato) return null;
  const fase = regiaoEm(jogo);
  if (fase === regioes[0] && distancia(jogo, mirante) <= 2.6) return jogo.vista ? 'Fechar' : 'Olhar';
  if (fase === regioes[0] && portaoSelado(jogo)) return 'Examinar';
  if (fase === regioes[0]) {
    const acao = acaoForja(jogo);
    if (acao) return acao;
  }
  if (fase) return distancia(jogo, fase.entrada) <= 2.6 ? 'Voltar' : null;
  if (podePegarEspada(jogo)) return 'Pegar espada';
  if (distanciaBorda(jogo, forja) <= 1.35) return 'Ver forja';
  if (distanciaBorda(jogo, loja) <= 1.35) return 'Loja';
  if (lotes.some(l => distanciaBorda(jogo, l) <= 1.05)) return 'Terreno';
  const saida = saidaProxima(jogo);
  return saida && aberta(saida, jogo.conexoes) ? 'Entrar' : null;
}

function restaurar(jogo, regiao) {
  jogo.conexoes.push(regiao.id);
  jogo.inimigos = [];
  jogo.vida = vidaMaxima;
  avisar(jogo, 'Conexão restaurada · ' + regiao.nome);
}

function concluirOgum(jogo) {
  const { x,z } = jogo.ferreiro;
  jogo.desmonte = { x,z,tempo:0 };
  jogo.ferreiro = null;
  jogo.arena = null;
  jogo.correnteSolta = null;
  jogo.cortaveis = jogo.cortaveis.filter(c => !c.id.startsWith('fole-arena-'));
  restaurar(jogo,regioes[0]);
  avisar(jogo,'Conexão com Ogum restaurada · A ferrugem se desfez');
}

function agirNoHub(jogo) {
  switch (interacao(jogo)) {
    case 'Pegar espada':
      jogo.golpe = jogo.espera = 0;
      jogo.poderes.push('corte');
      avisar(jogo, 'Espada de Ogum adquirida · Corte');
      break;
    case 'Ver forja':
      parar(jogo);
      return 'forja';
    case 'Loja':
      avisar(jogo, jogo.conexoes.includes('ogum')
        ? 'Loja aberta — o estoque chega em breve'
        : 'Loja fechada — restaure a primeira conexão');
      break;
    case 'Terreno':
      avisar(jogo, 'Terreno vazio — um lugar novo vai nascer aqui');
      break;
    case 'Entrar':
      viajar(jogo, saidaProxima(jogo).entrada);
      break;
  }
}

const selo = 'Ferrugem selou o portão';

function verificarCheckpoint(jogo) {
  const ponto = checkpoints.find(p => distancia(jogo, p) <= 2.6);
  if (ponto && !jogo.sobreCheckpoint) {
    parar(jogo);
    jogo.checkpointOgum = ponto.id;
    jogo.vida = vidaMaxima;
    avisar(jogo, 'Checkpoint ativado · Vida restaurada');
  }
  if (ponto?.id === 'forja' && jogo.puzzlesOgum.etapaForja === 3) jogo.vida = vidaMaxima;
  jogo.sobreCheckpoint = !!ponto;
}

export function atualizarJogo(jogo, direcao, acao, dt) {
  jogo.marcha.distancia = 0;
  const zAnterior = jogo.z;
  const emPausa = jogo.hitstop > 0;
  if (jogo.desmonte) {
    jogo.desmonte.tempo += dt;
    if (jogo.desmonte.tempo >= 1.4) jogo.desmonte = null;
  }
  jogo.tempoMensagem = Math.max(0, jogo.tempoMensagem - dt);
  const fase = regiaoEm(jogo);
  if (!fase) {
    // Zona segura. Nem o ciclo de combate nem a assistência de mira rodam aqui.
    jogo.inimigos.length = 0;
    if (acao) return agirNoHub(jogo);
  } else {
    // A vista é fixa e opcional. Mover volta à câmera de jogo antes de andar.
    if (jogo.vista) {
      parar(jogo);
      if (acao || direcao.x || direcao.z || jogo.retorno) jogo.vista = false;
      return;
    }
    if (acao && interacao(jogo) === 'Olhar') {
      parar(jogo);
      jogo.vista = true;
      return;
    }
    if (acao && interacao(jogo) === 'Voltar') {
      viajar(jogo, inicio);
      return;
    }
    if (acao && interacao(jogo) === 'Examinar') {
      avisar(jogo, selo);
      return;
    }
    const caido = jogo.retorno > 0;
    const visita = caido && fase === regioes[0] ? jogo.inimigos : null;
    const usouForja = acao && !caido && !jogo.ato && fase === regioes[0] && usarForja(jogo);
    if (acao && !usouForja) atacar(jogo);
    combater(jogo, dt, direcao);
    if (jogo.ferreiro?.vida === 0 && !jogo.conexoes.includes('ogum')) {
      concluirOgum(jogo);
      return;
    }
    if (caido && !jogo.retorno) {
      const manter = visita && anterioresAoCheckpoint({ ...jogo, inimigos: visita });
      if (manter) manter.cargaCaida = jogo.cargaCaida || jogo.quedaCarga > 0;
      viajar(jogo, jogo);
      if (manter) Object.assign(jogo, manter);
      return;
    }
    if (jogo.retorno) return;
    if (emPausa || jogo.hitstop > 0) parar(jogo);
    if (jogo.hitstop > 0) {
      if (fase === regioes[0]) atualizarEncontros(jogo);
      return;
    }
  }

  if (!jogo.ato && !emPausa) {
    caminhar(jogo, direcao, dt);
    if (jogo.marcha.distancia && distancia(jogo, inicio) > 1.5) jogo.caminhou = true;
  }
  if (fase === regioes[0]) {
    atualizarEncontros(jogo);
    verificarCheckpoint(jogo);
    atualizarOficina(jogo, dt);
    atualizarPerigos(jogo, dt, zAnterior);
  } else if (fase && !jogo.conexoes.includes(fase.id) && jogo.inimigos.some(e => !e.vida)) {
    restaurar(jogo, fase);
  }
}

export function orientacao(jogo, toque) {
  if (jogo.retorno) {
    if (regiaoEm(jogo) === regioes[0]) return jogo.checkpointOgum
      ? 'Você caiu. Voltando ao checkpoint…' : 'Você caiu. Voltando à entrada…';
    return 'Você caiu. Voltando à encruzilhada…';
  }
  if (portaoSelado(jogo)) return selo;
  if (jogo.ferreiro?.preparo) {
    if (jogo.ferreiro.ataque.segunda) return 'Segunda martelada · Saia da marca';
    return jogo.ferreiro.ataque.tipo === 'martelo' ? 'Martelo · Saia da marca e da onda'
      : 'Corrente · Afaste-se ou use os foles como abrigo';
  }
  if (jogo.ferreiro?.ataque && jogo.ferreiro.espera > 0 && !jogo.ferreiro.repetir &&
      !jogo.ferreiro.onda && (jogo.ferreiro.fase !== 2 || jogo.ferreiro.foles.length === 2)) {
    return 'Ferreiro se recuperando · Hora de atacar';
  }
  if (jogo.vista) return 'Vista da estrada · Mova-se para voltar';
  if (interacao(jogo) === 'Olhar') return toque ? 'Toque em Olhar · Mirante' : 'Espaço ou J · Olhar a estrada';
  if (jogo.tempoMensagem > 0) return jogo.mensagem;
  const local = interacao(jogo);
  const saida = saidaProxima(jogo);
  if (saida && !aberta(saida, jogo.conexoes)) {
    const anterior = regioes.find(r => r.id === saida.anterior);
    return saida.nome + ' · Restaure a conexão com ' + (anterior.id === 'ogum' ? 'Ogum' : anterior.nome);
  }
  if (local) {
    const alvo = saida ? ' · ' + saida.nome : local === 'Voltar' ? ' · Encruzilhada' : '';
    return (toque ? 'Toque em ' : 'Espaço ou J · ') + local + alvo;
  }
  if (regiaoEm(jogo) === regioes[0]) {
    const area = areaOgum(jogo).id;
    const sentinela = jogo.inimigos.find(e =>
      e.area === area && e.vida && !e.emPausa && e.parametros?.firme &&
      distancia(jogo,e) < e.parametros.alcance + 1.4);
    if (sentinela?.preparo > 0) return 'Golpe pesado · Saia do círculo';
    if (sentinela?.espera > 0) return 'Agora · Acerte o combo na recuperação';
    if (area === 'trilhos' && jogo.inimigos.some(e => e.area === area && !e.emPausa && e.vida && distancia(jogo,e)<13)) {
      return toque ? 'Toque em Atacar em sequência para combinar golpes' : 'Espaço ou J em sequência · Combine os cortes';
    }
    const dica = dicaPerigo(jogo);
    if (dica) return dica;
  }
  if (!jogo.caminhou) return toque ? 'Arraste o controle para caminhar' : 'Use WASD ou as setas para caminhar';
  if (!jogo.poderes.includes('corte') && distancia(jogo, cancela) < 2.2) {
    return 'Ferrugem bloqueia a passagem · Falta o corte';
  }
  if (!jogo.arena && jogo.inimigos.some(e => e.vida && !e.emPausa && (!e.area || e.area === areaOgum(jogo).id) && distancia(jogo, e) < 5)) {
    return toque ? 'Toque em Atacar perto do constructo' : 'Espaço · Atacar de perto';
  }
  return '';
}
