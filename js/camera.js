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
  function seguir({ x, z }, shakeX = 0, shakeY = 0) {
    const escala = camera.aspect < 0.85 ? 1.15 : camera.aspect > 1.28 ? 1.0 : 1.05;
    const fase = regiaoEm({ x });
    camera.position.set(x + shakeX, (fase ? 12.6 : 15.9) * escala + shakeY, z + (fase ? 16.2 : 18.1) * escala);
  }
  ajustar();
  return { camera, ajustar, seguir };
}
