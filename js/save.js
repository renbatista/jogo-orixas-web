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
  return { nivelEspada, desbloqueios };
}

export function carregar() {
  try {
    const dados = JSON.parse(localStorage.getItem(chave));
    // Os saves da estrada usavam outra origem e guardavam só x e z.
    if (dados?.versao !== 2 && dados?.versao !== 3) return null;
    const poderes = Array.isArray(dados.poderes) && dados.poderes.includes('corte') ? ['corte'] : [];
    const conexoes = regioes.map(r => r.id).filter(id =>
      Array.isArray(dados.conexoes) && dados.conexoes.includes(id) && (id !== 'ogum' || poderes.length));
    const vivo = Number.isFinite(dados.vida) && dados.vida > 0;
    const fase = regiaoEm(dados);
    const acessivel = !fase || aberta(fase, conexoes);
    const { x, z } = vivo && acessivel && livre(dados, poderes) ? dados : inicio;
    const hub = dadosHub(dados.versao === 3 ? dados : {});
    return { x, z, poderes, conexoes, ...hub, vida: vivo ? Math.min(vidaMaxima, dados.vida) : vidaMaxima };
  } catch {
    return null;
  }
}

export function salvar(jogo) {
  const { x, z, vida, poderes, conexoes } = jogo;
  try {
    localStorage.setItem(chave, JSON.stringify({ versao: 3, x, z, vida, poderes, conexoes, ...dadosHub(jogo) }));
  } catch { /* O navegador permite jogar sem armazenamento. */ }
}
