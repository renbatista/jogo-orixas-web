export function comparacao(aplicar) {
  const painel = document.querySelector('#comparacao');
  const original = painel.querySelector('#original');
  const polyHaven = painel.querySelector('#polyhaven');
  const hdri = painel.querySelector('#hdri');
  painel.hidden = false;

  let ativo = true;
  hdri.parentElement.hidden = false;

  function exibir(usarPolyHaven) {
    ativo = usarPolyHaven;
    aplicar(ativo, hdri.checked);
    original.setAttribute('aria-pressed', String(!ativo));
    polyHaven.setAttribute('aria-pressed', String(ativo));
    hdri.parentElement.hidden = !ativo;
  }

  original.onclick = () => exibir(false);
  polyHaven.onclick = () => exibir(true);
  hdri.onchange = () => aplicar(ativo, hdri.checked);
  window.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === '1') original.click();
    if (e.key === '2') polyHaven.click();
  });
}
