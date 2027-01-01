export function controles(joystick) {
  const teclas = new Set();
  const eixos = {
    KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
    KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  };
  const toque = { x: 0, z: 0 };
  let dedo = null;

  window.addEventListener('keydown', e => {
    if (e.target.closest?.('dialog')) return;
    if (!(e.code in eixos) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    teclas.add(e.code);
  });
  window.addEventListener('keyup', e => teclas.delete(e.code));

  function deslocar(x, z) {
    toque.x = x;
    toque.z = z;
    joystick.firstElementChild.style.transform = `translate(${x * 36}px, ${z * 36}px)`;
  }
  function apontar(e) {
    if (dedo !== e.pointerId) return;
    const { left, top, width, height } = joystick.getBoundingClientRect();
    const x = e.clientX - left - width / 2;
    const z = e.clientY - top - height / 2;
    if (Math.hypot(x, z) < 5) return deslocar(0, 0);
    const raio = Math.max(36, Math.hypot(x, z));
    deslocar(x / raio, z / raio);
  }
  joystick.addEventListener('pointerdown', e => {
    if (dedo !== null) return;
    dedo = e.pointerId;
    joystick.setPointerCapture(dedo);
    apontar(e);
  });
  joystick.addEventListener('pointermove', apontar);
  function soltar() {
    dedo = null;
    deslocar(0, 0);
  }
  joystick.addEventListener('lostpointercapture', e => {
    if (dedo === e.pointerId) soltar();
  });
  window.addEventListener('blur', () => { teclas.clear(); soltar(); });

  const vetor = { x:0, z:0 };
  return () => {
    vetor.x = toque.x;
    vetor.z = toque.z;
    for (const tecla of teclas) {
      const [x, z] = eixos[tecla];
      vetor.x += x;
      vetor.z += z;
    }
    return vetor;
  };
}
