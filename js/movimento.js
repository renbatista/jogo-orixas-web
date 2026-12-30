export const inicio = { x: 0, z: 7 };
export const limiteLateral = 2.85;
export const frenteCancela = 0.62; // espessura da trave + raio do personagem
const velocidade = 3.7;

export function restringir({ x, z }) {
  return {
    x: Math.max(-limiteLateral, Math.min(limiteLateral, x)),
    z: Math.max(frenteCancela, Math.min(14, z)),
  };
}

export function mover(posicao, direcao, segundos) {
  const passo = velocidade * segundos / Math.max(1, Math.hypot(direcao.x, direcao.z));
  return restringir({
    x: posicao.x + direcao.x * passo,
    z: posicao.z + direcao.z * passo,
  });
}
