export function comparacao(prepararPolyHaven, aplicar) {
  const painel = document.querySelector('#comparacao');
  const original = painel.querySelector('#original');
  const polyHaven = painel.querySelector('#polyhaven');
  const hdri = painel.querySelector('#hdri');
  const estado = painel.querySelector('#estado');
  painel.hidden = false;

  let ativo = false;
  let solicitado = false;
  let carregando = false;

  function exibir(usarPolyHaven) {
    ativo = usarPolyHaven;
    aplicar(ativo, hdri.checked);
    original.setAttribute('aria-pressed', String(!ativo));
    polyHaven.setAttribute('aria-pressed', String(ativo));
    hdri.parentElement.hidden = !ativo;
    estado.textContent = '';
  }

  original.onclick = () => {
    solicitado = false;
    exibir(false);
  };
  polyHaven.onclick = async () => {
    solicitado = true;
    if (ativo) return;
    estado.textContent = 'Carregando Poly Haven…';
    if (carregando) return;
    carregando = true;
    polyHaven.setAttribute('aria-busy', 'true');
    try {
      await prepararPolyHaven();
      if (solicitado) exibir(true);
    } catch (erro) {
      console.error('Falha ao carregar Poly Haven', erro);
      if (solicitado) estado.textContent = 'Falha no download. Toque em B para tentar de novo.';
    } finally {
      carregando = false;
      polyHaven.removeAttribute('aria-busy');
    }
  };
  hdri.onchange = () => aplicar(ativo, hdri.checked);
  window.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === '1') original.click();
    if (e.key === '2') polyHaven.click();
  });
}
