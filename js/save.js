import { progressoOgum, checkpointValido, retornoOgum } from './ogum.js';
import { aberta, inicio, regiaoEm, regioes } from './mapa.js';
import { livre } from './movimento.js';
import { vidaMaxima } from './combate.js';

const chave = 'jogo-orixas-save';

export function apagarSave() {
  localStorage.removeItem(chave);
}

function dadosHub(dados) {
  const nivelEspada = Number.isSafeInteger(dados.nivelEspada) && dados.nivelEspada > 0
    ? dados.nivelEspada : 1;
  const ids = Array.isArray(dados.desbloqueios) ? dados.desbloqueios : [];
  const desbloqueios = [...new Set(ids.filter(id => typeof id === 'string' && id.trim() === id && id))];
  const progresso = { nivelEspada, desbloqueios };
  if (dados.miniChefeOgumDerrotado === true) progresso.miniChefeOgumDerrotado = true;
  const puzzles = progressoOgum(dados.puzzlesOgum);
  if (puzzles.etapaForja || puzzles.armadilhasCortadas.length) progresso.puzzlesOgum = puzzles;
  return progresso;
}

// A conexão é a única marca de vitória. Saves antigos com Ogum restaurado
// continuam válidos, sem depender de outra flag que possa ficar divergente.
function conexoesValidas(ids,poderes) {
  return regioes.map(r => r.id).filter(id =>
    Array.isArray(ids) && ids.includes(id) && (id !== 'ogum' || poderes.includes('corte')));
}

export function carregar() {
  try {
    const dados = JSON.parse(localStorage.getItem(chave));
    // Os saves da estrada usavam outra origem e guardavam só x e z.
    if (dados?.versao !== 2 && dados?.versao !== 3) return null;
    const poderes = Array.isArray(dados.poderes) && dados.poderes.includes('corte') ? ['corte'] : [];
    const conexoes = conexoesValidas(dados.conexoes,poderes);
    const vivo = Number.isFinite(dados.vida) && dados.vida > 0;
    const fase = regiaoEm(dados);
    const acessivel = !fase || aberta(fase, conexoes);
    const hub = dadosHub(dados.versao === 3 ? dados : {});
    const ponto = dados.versao === 3 && checkpointValido(dados.checkpointOgum, poderes);
    if (ponto) hub.checkpointOgum = ponto.id;
    // A marca de fase permite recuperar até uma coordenada X corrompida.
    const ogum = fase === regioes[0] || (dados.versao === 3 && dados.fase === 'ogum');
    const valido = vivo && acessivel && (!ogum || fase === regioes[0])
      && livre({ x:dados.x, z:dados.z, ...hub, conexoes }, poderes, hub.desbloqueios);
    const { x, z } = valido ? dados : ogum
      ? retornoOgum({ ...hub, poderes }, regioes[0].entrada) : inicio;
    return { x, z, poderes, conexoes, ...hub, vida: vivo ? Math.min(vidaMaxima, dados.vida) : vidaMaxima };
  } catch {
    return null;
  }
}

export function salvar(jogo) {
  const { x, z, vida, poderes, conexoes } = jogo;
  try {
    const dados = { versao: 3, x, z, vida, poderes, conexoes:conexoesValidas(conexoes,poderes), ...dadosHub(jogo) };
    if (regiaoEm(jogo) === regioes[0]) dados.fase = 'ogum';
    const ponto = checkpointValido(jogo.checkpointOgum, poderes);
    if (ponto) dados.checkpointOgum = ponto.id;
    localStorage.setItem(chave, JSON.stringify(dados));
  } catch { /* O navegador permite jogar sem armazenamento. */ }
}
