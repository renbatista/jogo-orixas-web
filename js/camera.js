import { alturaOgum } from './ogum.js';
import { regiaoEm } from './mapa.js';
import { PerspectiveCamera } from 'three';

export const inclinacaoCamera = -0.60;

export function criarCamera() {
  const camera = new PerspectiveCamera(36, 1, 0.25, 130);
  camera.rotation.x = inclinacaoCamera;
  function ajustar() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect >= 1
      ? 36
      : Math.min(48, 36 * Math.max(1, 1.15 / camera.aspect));
    camera.updateProjectionMatrix();
  }
  function seguir({ x, z, vista }, shakeX = 0, shakeY = 0) {
    const fase = regiaoEm({ x });
    // Dá espaço para ler a onda inteira ao entrar no recinto.
    const abertura = fase?.id === 'ogum' ? Math.max(0,Math.min(1,(-z-412)/12)) : 0;
    const escala = (camera.aspect < 0.85 ? 1.15 : camera.aspect > 1.28 ? 1.0 : 1.05)
      * (1+0.32*abertura);
    const piso = fase?.id === 'ogum' ? alturaOgum(z) : 0;
    const giro = vista ? Math.PI - 0.42 : 0;
    camera.rotation.set(inclinacaoCamera, giro, 0, 'YXZ');
    if (vista) {
      camera.position.set(x + Math.sin(giro)*17, piso + 14.5, z + Math.cos(giro)*17);
      return;
    }
    camera.position.set(x + shakeX, piso + (fase ? 12.6 : 15.9) * escala + shakeY, z + (fase ? 16.2 : 18.1) * escala);
  }
  ajustar();
  return { camera, ajustar, seguir };
}
