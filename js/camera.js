import { PerspectiveCamera } from 'three';

export function criarCamera() {
  const camera = new PerspectiveCamera(39, 1, 0.25, 112);
  camera.rotation.x = -0.715;
  function ajustar() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = Math.min(49, 39 * Math.max(1, 1.05 / camera.aspect));
    camera.updateProjectionMatrix();
  }
  function seguir({ x, z }) {
    const escala = camera.aspect > 1.28 ? 1.13 : 1;
    camera.position.set(x, 19.25 * escala, z + 19.3 * escala);
  }
  ajustar();
  return { camera, ajustar, seguir };
}
