import { cancela, distancia, forja, regioes, regiaoEm } from './mapa.js';
import { orientacao, podeForjar } from './jornada.js';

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
  let ultimoToque = 0;
  const botaoAcao = obter('acao');
  botaoAcao.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') {
      e.preventDefault();
      ultimoToque = performance.now();
      pendente = true;
    }
  });
  botaoAcao.onclick = () => {
    if (performance.now() - ultimoToque < 400) return;
    pendente = true;
  };
  window.addEventListener('keydown', e => {
    if (obter('confirmar-novo').open || (e.code === 'Space' && e.target === obter('novo-jogo'))) return;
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
  if (!jogo.poderes.includes('corte')) {
    const ramal = jogo.x > -5 && jogo.z > -3 ? { x: -5, z: -3 } : forja;
    return [ramal, 'Encontre a forja de Ogum'];
  }
  if (!jogo.conexoes.includes('ogum')) return [cancela, 'Atravesse a cancela'];
  const destino = regioes.filter(r => !jogo.conexoes.includes(r.id))
    .sort((a, b) => distancia(a, jogo) - distancia(b, jogo))[0];
  return [destino, destino?.nome ?? 'Caminhos restaurados'];
}

function indicarObjetivo(jogo) {
  const [destino, texto] = objetivo(jogo);
  escrever('missao', texto);
  const seta = obter('seta');
  seta.style.display = destino ? '' : 'none';
  if (destino) {
    const angulo = Math.atan2(destino.z - jogo.z, destino.x - jogo.x);
    seta.style.transform = 'rotate(' + angulo + 'rad)';
  }
}

export function atualizarInterface(jogo) {
  const nome = jogo.x > 5.6 && jogo.x < 12.9 && jogo.z < 0.4 && jogo.z > -9
    ? 'Terreiro' : regiaoEm(jogo)?.nome ?? 'Encruzilhada';
  escrever('lugar', nome);
  const acao = podeForjar(jogo) ? 'Forjar' : 'Atacar';
  escrever('acao', acao);
  const rotuloEspada = jogo.ato ? `Ato ${jogo.ato} · Espada de Ogum` : 'Espada de Ogum';
  escrever('golpe', acao === 'Forjar' ? acao : jogo.poderes.includes('corte') ? rotuloEspada : 'Empurrão');
  if (obter('vida').value !== jogo.vida) obter('vida').value = jogo.vida;
  escrever('numero', jogo.vida + ' / 100');
  escrever('progresso', 'Conexões ' + jogo.conexoes.length + ' / ' + regioes.length);
  indicarObjetivo(jogo);
  escrever('aviso', orientacao(jogo, toque));
  document.body.classList.toggle('ferido', jogo.invulneravel > 0.53 && jogo.vida < 100);
  document.body.classList.toggle('retorno', jogo.retorno > 0);
}
