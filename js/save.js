import { inicio, regioes } from './mapa.js';
import { livre } from './movimento.js';
import { vidaMaxima } from './combate.js';

const chave = 'jogo-orixas-save';

export function apagarSave() {
  localStorage.removeItem(chave);
}

export function carregar() {
  try {
    const dados = JSON.parse(localStorage.getItem(chave));
    // Os saves da estrada usavam outra origem e guardavam só x e z.
    if (dados?.versao !== 2) return null;
    const poderes = Array.isArray(dados.poderes) && dados.poderes.includes('corte') ? ['corte'] : [];
    const conexoes = regioes.map(r => r.id).filter(id =>
      Array.isArray(dados.conexoes) && dados.conexoes.includes(id) && (id !== 'ogum' || poderes.length));
    const vivo = Number.isFinite(dados.vida) && dados.vida > 0;
    const { x, z } = vivo && livre(dados, poderes) ? dados : inicio;
    return { x, z, poderes, conexoes, vida: vivo ? Math.min(vidaMaxima, dados.vida) : vidaMaxima };
  } catch {
    return null;
  }
}

export function salvar({ x, z, vida, poderes, conexoes }) {
  try {
    localStorage.setItem(chave, JSON.stringify({ versao: 2, x, z, vida, poderes, conexoes }));
  } catch { /* O navegador permite jogar sem armazenamento. */ }
}
