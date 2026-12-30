import { inicio, restringir } from './movimento.js';

const chave = 'jogo-orixas-save';

export function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(chave));
    if (Number.isFinite(salvo?.x) && Number.isFinite(salvo?.z)) return restringir(salvo);
  } catch { /* JSON inválido ou armazenamento bloqueado */ }
  return { ...inicio };
}

export function salvar({ x, z }) {
  try {
    localStorage.setItem(chave, JSON.stringify({ x, z }));
  } catch { /* O movimento continua em modo privado. */ }
}
