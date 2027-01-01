import { objetivoFerreiro, blindado } from './ferreiro.js';
import { acaoForja, faixa, objetivoPuzzle } from './puzzles-ogum.js';
import { areaOgum, objetivoOgum } from './ogum.js';
import { aberta, praca, regioes, regiaoEm } from './mapa.js';
import { interacao, orientacao } from './jornada.js';

const obter = id => document.getElementById(id);
const toque = matchMedia('(any-pointer: coarse)').matches;
function escrever(id, valor) {
  const el = obter(id);
  if (el.textContent !== valor) el.textContent = valor;
}

export function abrirIntroducao(novo) {
  obter('intro').hidden = !novo;
  if (novo) escrever('aviso', '');
}

export function prepararInterface(novo, aoComecar) {
  const intro = obter('intro'), atravessar = obter('atravessar'), dialogo = obter('dialogo');
  const partir = obter('partir');
  escrever('aviso', '');
  function comecar() {
    dialogo.hidden = true;
    obter('jogo').hidden = false;
    aoComecar();
  }
  if (novo) {
    atravessar.disabled = false;
    atravessar.textContent = 'Atravessar →';
    atravessar.onclick = () => {
      intro.hidden = true;
      dialogo.hidden = false;
      partir.focus({ preventScroll: true });
    };
    partir.onclick = comecar;
    atravessar.focus({ preventScroll: true });
  } else comecar();

  let pendente = false;
  const botaoAcao = obter('acao');
  botaoAcao.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault();
    pendente = true;
  });
  botaoAcao.onclick = e => {
    if (e.detail !== 0) return;
    pendente = true;
  };
  window.addEventListener('keydown', e => {
    if (obter('painel-forja').open || obter('confirmar-novo').open || (e.code === 'Space' && e.target === obter('novo-jogo'))) return;
    if (obter('jogo').hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' || e.code === 'KeyJ') {
      e.preventDefault();
      pendente = true;
    }
  });
  return () => {
    const acao = pendente;
    pendente = false;
    return acao;
  };
}

function objetivo(jogo) {
  const fase = regiaoEm(jogo);
  const corte = jogo.poderes.includes('corte');
  if (jogo.ferreiro) return objetivoFerreiro(jogo);
  if (jogo.arena) {
    const alvo = jogo.inimigos.find(e => e.vida && e.area === jogo.arena);
    const texto = jogo.arena === 'patio' ? 'Onda ' + jogo.ondas.patio + ' de 3' : 'Derrote o Constructo Maior';
    return [alvo, texto];
  }
  if (fase === regioes[0]) return objetivoPuzzle(jogo) ?? objetivoOgum(jogo, fase.entrada);
  if (fase) {
    if (jogo.conexoes.includes(fase.id)) {
      return [fase.entrada, 'Volte à encruzilhada'];
    }
    return [jogo.inimigos[0], 'Derrote o constructo'];
  }
  if (!corte) return [praca, 'Pegue a espada de Ogum'];
  const destino = regioes.find(r => aberta(r, jogo.conexoes) && !jogo.conexoes.includes(r.id));
  return [destino?.saida, destino?.nome ?? 'Caminhos restaurados'];
}

function indicarObjetivo(jogo) {
  const [destino, texto] = jogo.vista ? [null, 'Mirante'] : objetivo(jogo);
  escrever('missao', texto);
  const seta = obter('seta');
  seta.style.display = destino ? '' : 'none';
  if (destino) {
    const angulo = Math.atan2(destino.z - jogo.z, destino.x - jogo.x);
    seta.style.transform = 'rotate(' + angulo + 'rad)';
  }
}

export function atualizarInterface(jogo) {
  const fase = regiaoEm(jogo);
  obter('jogo').classList.toggle('estrada-ogum', fase === regioes[0]);
  const area = fase === regioes[0] && areaOgum(jogo);
  const acesa = area?.id === 'forja' && jogo.puzzlesOgum.etapaForja === 3;
  escrever('lugar', acesa ? 'Forja reacendida' : area?.nome ?? fase?.nome ?? 'Encruzilhada · zona segura');
  const medidor = obter('folego');
  medidor.hidden = !area || acaoForja(jogo) !== 'Bombear';
  if (!medidor.hidden) {
    medidor.style.setProperty('--min', faixa.min + '%');
    medidor.style.setProperty('--max', faixa.max + '%');
    obter('agulha').style.left = jogo.folego + '%';
    escrever('ritmo', 'Fôlego · ' + jogo.tempoFole.toFixed(1) + ' / ' + faixa.segundos + ' s');
  }
  const maior = jogo.ferreiro || (jogo.arena === 'ramal' && jogo.inimigos.find(e => e.tipo === 'maior' && e.vida));
  obter('mini-chefe').hidden = !maior;
  if (maior) {
    escrever('nome-chefe', maior.parametros.nome);
    const barra = obter('vida-maior');
    barra.classList.toggle('blindado',maior === jogo.ferreiro && blindado(maior));
    barra.max = maior.vidaMax;
    barra.value = maior.vida;
    escrever('vida-maior-texto', maior.vida + ' / ' + maior.vidaMax);
  }
  const acao = interacao(jogo) ?? (fase && !jogo.carregandoCarvao ? 'Atacar' : '');
  obter('acao').hidden = !acao;
  obter('atalho-acao').hidden = !acao;
  escrever('acao', acao);
  const rotuloEspada = jogo.ato ? `Ato ${jogo.ato} · Espada de Ogum` : 'Espada de Ogum';
  escrever('golpe', acao !== 'Atacar' ? acao : jogo.poderes.includes('corte') ? rotuloEspada : 'Empurrão');
  if (obter('vida').value !== jogo.vida) obter('vida').value = jogo.vida;
  escrever('numero', jogo.vida + ' / 100');
  escrever('progresso', 'Conexões ' + jogo.conexoes.length + ' / ' + regioes.length);
  indicarObjetivo(jogo);
  escrever('aviso', orientacao(jogo, toque));
  obter('aviso').classList.toggle('tutorial', !jogo.caminhou && !jogo.tempoMensagem);
  document.body.classList.toggle('ferido', jogo.invulneravel > 0.53 && jogo.vida < 100);
  document.body.classList.toggle('retorno', jogo.retorno > 0);
}
