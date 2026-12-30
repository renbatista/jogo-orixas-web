import { PerspectiveCamera } from 'three';

export const inclinacaoCamera = -0.67;

export function criarCamera() {
  const camera = new PerspectiveCamera(38, 1, 0.25, 130);
  camera.rotation.x = inclinacaoCamera;
  function ajustar() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect >= 1
      ? 38
      : Math.min(52, 38 * Math.max(1, 1.15 / camera.aspect));
    camera.updateProjectionMatrix();
  }
  function seguir({ x, z }) {
    const escala = camera.aspect < 0.85 ? 1.18 : camera.aspect > 1.28 ? 1.0 : 1.05;
    camera.position.set(x, 18.8 * escala, z + 21.8 * escala);
  }
  ajustar();
  return { camera, ajustar, seguir };
}
