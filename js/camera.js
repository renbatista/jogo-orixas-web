import { PerspectiveCamera } from 'three';

export function criarCamera() {
  const camera = new PerspectiveCamera(37, 1, 0.12, 70);
  camera.rotation.x = -0.235;
  function ajustar() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = Math.min(61, 37 * Math.max(1, 1.15 / camera.aspect));
    camera.updateProjectionMatrix();
  }
  function seguir({ x, z }) {
    camera.position.set(x * 0.79, 4.66, z + 9.75);
  }
  ajustar();
  return { camera, ajustar, seguir };
}
